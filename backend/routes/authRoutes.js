const express = require('express');
const bcrypt = require('bcryptjs');
const { withConnection } = require('../db/oracleConnection');
const { sign, requireAuth } = require('../middleware/auth');
const { EMPLOYEE_CREDENTIALS, ADMIN_USERS } = require('../config/schema');
const datta = require('../db/datta');
const { isMdEmployee, setMdStatus, listMdUsers } = require('../db/mdUsers');

const router = express.Router();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
// Builds the "user" object + role for an employee row, splitting into
// EMPLOYEE vs HOD vs MD. MD takes priority over HOD if both happen to be set
// (an MD who is also flagged HOD on DATTA.EMPLOYEE_MASTER still logs in and
// operates as MD — MD is the top of the approval chain; see mdRoutes.js).
function userFromEmployee(emp, mustChangePassword, isMd = false) {
  const role = isMd ? 'MD' : emp.isHod ? 'HOD' : 'EMPLOYEE';
  return {
    role,
    user: {
      empId: emp.employeeId,
      hodId: emp.isHod ? emp.employeeId : undefined,
      mdId: isMd ? emp.employeeId : undefined,
      name: emp.employeeName,
      department: isMd ? 'Management' : emp.department, // display name (DATTA.DEPARTMENT_MASTER.DEPT_NAME)
      designation: isMd ? 'Managing Director' : emp.isHod ? 'Head of Department' : emp.designation,
      mustChangePassword,
    },
  };
}

// Scoping/auth token payload should always key off the stable DEPT_CODE, not
// the human-readable department name, since names can be edited without
// changing the underlying code.
function tokenForEmployee(role, emp) {
  if (role === 'MD') {
    return { role: 'MD', mdId: String(emp.employeeId), empId: String(emp.employeeId), deptCode: String(emp.deptCode), department: emp.department };
  }
  if (role === 'HOD') {
    return { role: 'HOD',  hodId: String(emp.employeeId),  empId: String(emp.employeeId),deptCode: String(emp.deptCode), department: emp.department };
  }
  return { role: 'EMPLOYEE', empId: String(emp.employeeId), deptCode: String(emp.deptCode) };
}

// LEAVE_APP.EMPLOYEE_CREDENTIALS(employee_code, password_hash, must_change_pw)
// — see backend/sql/schema.sql. Login credentials live ONLY here; employee
// identity (name/department/designation) is NEVER read from this table.
async function createCredential(
  employeeCode,
  passwordHash
) {
  return withConnection(async (connection) => {
    await connection.execute(
      `
      INSERT INTO EMPLOYEE_CREDENTIALS
      (
        EMPLOYEE_CODE,
        PASSWORD_HASH,
        MUST_CHANGE_PW
      )
      VALUES
      (
        :employeeCode,
        :passwordHash,
        0
      )
      `,
      {
        employeeCode,
        passwordHash
      },
      { autoCommit: true }
    );
  });
}

async function getCredentials(employeeCode) {
  const result = await withConnection((conn) => conn.execute(
    `SELECT employee_code, password_hash, must_change_pw
     FROM ${EMPLOYEE_CREDENTIALS}
     WHERE UPPER(employee_code) = UPPER(:employeeCode)`,
    { employeeCode: String(employeeCode) },
  ));
  return result.rows[0] || null;
}



router.get('/test', (req, res) => {
  res.json({
    ok: true,
    message: 'Auth route is working'
  });
});

// ---------------------------------------------------------------------------
// POST /api/auth/employee/lookup { empId } -> { empId, name, department, designation } | null
// ---------------------------------------------------------------------------
router.post('/employee/lookup', async (req, res) => {
  const { empId } = req.body;
  if (!empId) return res.status(400).json({ ok: false, error: 'empId is required.' });
  try {
    const emp = await datta.getEmployeeByCode(empId);
    if (!emp) return res.json(null);
    res.json({ empId: emp.employeeId, name: emp.employeeName, department: emp.department, designation: emp.designation });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Lookup failed.' });
  }
});

// ---------------------------------------------------------------------------
// Unified lookup — used by the single-box login screen to figure out who a
// typed ID belongs to (employee, HOD, or HR admin) before/along with login.
// Shows Employee Name, Department Name (from DATTA.DEPARTMENT_MASTER) and
// Designation.
// POST /api/auth/user/lookup { userId }
// ---------------------------------------------------------------------------
router.post('/user/lookup', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ ok: false, error: 'User ID required.' });

  try {
    const emp = await datta.getEmployeeByCode(userId);
    if (emp) {
      const isMd = await isMdEmployee(emp.employeeId);
      return res.json({
        type: isMd ? 'MD' : emp.isHod ? 'HOD' : 'EMPLOYEE',
        id: emp.employeeId,
        name: emp.employeeName,
        department: isMd ? 'Management' : emp.department,
        designation: isMd ? 'Managing Director' : emp.isHod ? 'Head of Department' : emp.designation,
      });
    }

    const admin = await withConnection((conn) => conn.execute(
      `SELECT username, full_name FROM ${ADMIN_USERS} WHERE LOWER(username) = LOWER(:userId) AND is_active = 1`,
      { userId },
    ));
    if (admin.rows.length > 0) {
      const r = admin.rows[0];
      return res.json({ type: 'ADMIN', id: r.USERNAME, name: r.FULL_NAME, department: 'Administration', designation: 'HR Admin' });
    }

    return res.json(null);
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Lookup failed.' });
  }
});

// ---------------------------------------------------------------------------
// Unified login — POST /api/auth/login { userId, password }
// Tries employee/HOD (live DATTA.EMPLOYEE_MASTER + LEAVE_APP credentials),
// then HR admin (LEAVE_APP.ADMIN_USERS). Admin username/password is seeded
// from ADMIN_USERNAME / ADMIN_DEFAULT_PASSWORD in .env (admin / Datta@123).
// ---------------------------------------------------------------------------
router.post('/login', async (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password) return res.status(400).json({ ok: false, error: 'User ID and password are required.' });

  try {
    const emp = await datta.getEmployeeByCode(userId);

if (emp) {

  let credential = await getCredentials(
    String(emp.employeeId)
  );

  if (!credential) {

    const passwordHash = await bcrypt.hash(
      String(emp.employeeId),
      10
    );

    await createCredential(
      String(emp.employeeId),
      passwordHash
    );

    credential = await getCredentials(
      String(emp.employeeId)
    );
  }

  const match = await bcrypt.compare(
  password,
  credential.password_hash || credential.PASSWORD_HASH
);

  if (!match) {
    return res.status(401).json({
      ok: false,
      error: 'Incorrect password.'
    });
  }

  const isMd = await isMdEmployee(emp.employeeId);
  console.log('[login] employeeId =', emp.employeeId, '| isHod =', emp.isHod, '| isMd =', isMd);

  const { role, user } = userFromEmployee(
    emp,
    (credential.must_change_pw || credential.MUST_CHANGE_PW) === 1,
    isMd
  );

  const token = sign(
    tokenForEmployee(role, emp)
  );

  return res.json({
    ok: true,
    token,
    user: {
      ...user,
      role
    }
  });
}
<<<<<<< HEAD
    
=======
    //   const match = await bcrypt.compare(password, creds.PASSWORD_HASH);
    //   if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });

    //   const { role, user } = userFromEmployee(emp, creds.MUST_CHANGE_PW === 1);
    //   const token = sign(tokenForEmployee(role, emp));
    //   return res.json({ ok: true, token, user: { ...user, role } });
    // }
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9

    const admin = await withConnection((conn) => conn.execute(
      `SELECT username, password_hash, full_name FROM ${ADMIN_USERS}
       WHERE LOWER(username) = LOWER(:userId) AND is_active = 1`,
      { userId },
    ));
    if (admin.rows.length > 0) {
      const a = admin.rows[0];
      const match = await bcrypt.compare(password, a.PASSWORD_HASH);
      if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });
      const user = { username: a.USERNAME, name: a.FULL_NAME, role: 'ADMIN' };
      const token = sign({ role: 'ADMIN', username: a.USERNAME });
      return res.json({ ok: true, token, user });
    }

    return res.status(401).json({ ok: false, error: 'User not found.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/employee/login { empId, password }  (kept for the dedicated
// employee login screen; HOD accounts also flow through here transparently)
// ---------------------------------------------------------------------------
router.post('/employee/login', async (req, res) => {
  const { empId, password } = req.body;
  if (!empId || !password) return res.status(400).json({ ok: false, error: 'Employee ID and password are required.' });
  try {
    const emp = await datta.getEmployeeByCode(empId);
    if (!emp) return res.status(401).json({ ok: false, error: 'Employee ID not found.' });
    let creds = await getCredentials(
  String(emp.employeeId)
);

if (!creds) {

  const passwordHash = await bcrypt.hash(
    String(emp.employeeId),
    10
  );

  await createCredential(
    String(emp.employeeId),
    passwordHash
  );

  creds = await getCredentials(
    String(emp.employeeId)
  );
}
    const match = await bcrypt.compare(password, creds.PASSWORD_HASH);
    if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });

    const { role, user } = userFromEmployee(emp, creds.MUST_CHANGE_PW === 1);
    const token = sign(tokenForEmployee(role, emp));
    res.json({ ok: true, token, user: { ...user, role } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/hod/login { hodId, password }  (kept for the dedicated HOD
// login screen; hodId is just the employee's EMPLOYEE_CODE)
// ---------------------------------------------------------------------------
router.post('/hod/login', async (req, res) => {
  const { hodId, password } = req.body;
  if (!hodId || !password) return res.status(400).json({ ok: false, error: 'HOD ID and password are required.' });
  try {
    const emp = await datta.getEmployeeByCode(hodId);
    if (!emp || !emp.isHod) return res.status(401).json({ ok: false, error: 'Invalid HOD ID.' });
    let creds = await getCredentials(
  String(emp.employeeId)
);

if (!creds) {

  const passwordHash = await bcrypt.hash(
    String(emp.employeeId),
    10
  );

  await createCredential(
    String(emp.employeeId),
    passwordHash
  );

  creds = await getCredentials(
    String(emp.employeeId)
  );
}
    const match = await bcrypt.compare(password, creds.PASSWORD_HASH);
    if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });

    const user = {
      hodId: emp.employeeId, empId: emp.employeeId, department: emp.department, name: emp.employeeName, role: 'HOD',
      mustChangePassword: creds.MUST_CHANGE_PW === 1,
    };
    const token = sign(tokenForEmployee('HOD', emp));
    res.json({ ok: true, token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/md/login { mdId, password }  (kept for the dedicated MD
// login screen; mdId is the employee's EMPLOYEE_CODE, exactly like hodId —
// see db/mdUsers.js for how the MD designation itself is stored.)
// ---------------------------------------------------------------------------
router.post('/md/login', async (req, res) => {
  const { mdId, password } = req.body;
  if (!mdId || !password) return res.status(400).json({ ok: false, error: 'MD ID and password are required.' });
  try {
    const emp = await datta.getEmployeeByCode(mdId);
    if (!emp) return res.status(401).json({ ok: false, error: 'Invalid MD ID.' });
    const isMd = await isMdEmployee(emp.employeeId);
    if (!isMd) return res.status(401).json({ ok: false, error: 'Invalid MD ID.' });

    let creds = await getCredentials(String(emp.employeeId));
    if (!creds) {
      const passwordHash = await bcrypt.hash(String(emp.employeeId), 10);
      await createCredential(String(emp.employeeId), passwordHash);
      creds = await getCredentials(String(emp.employeeId));
    }
    const match = await bcrypt.compare(password, creds.PASSWORD_HASH || creds.password_hash);
    if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });

    const user = {
      mdId: emp.employeeId, empId: emp.employeeId, department: 'Management', name: emp.employeeName,
      designation: 'Managing Director', role: 'MD',
      mustChangePassword: (creds.MUST_CHANGE_PW ?? creds.must_change_pw) === 1,
    };
    const token = sign(tokenForEmployee('MD', emp));
    res.json({ ok: true, token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/admin/login { username, password }
// ---------------------------------------------------------------------------
router.post('/admin/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ ok: false, error: 'Username and password are required.' });
  try {
    const result = await withConnection((conn) => conn.execute(
      `SELECT admin_id, username, password_hash, full_name, role
       FROM ${ADMIN_USERS} WHERE LOWER(username) = LOWER(:username) AND is_active = 1`,
      { username },
    ));
    if (result.rows.length === 0) return res.status(401).json({ ok: false, error: 'Invalid admin username.' });
    const admin = result.rows[0];
    const match = await bcrypt.compare(password, admin.PASSWORD_HASH);
    if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });

    const user = { username: admin.USERNAME, name: admin.FULL_NAME, role: admin.ROLE };
    const token = sign({ role: 'ADMIN', username: admin.USERNAME });
    res.json({ ok: true, token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Login failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/employee/change-password  (auth required — EMPLOYEE or HOD,
// since HOD accounts are just employees with the HOD flag set)
// ---------------------------------------------------------------------------
router.post('/employee/change-password', requireAuth(['EMPLOYEE', 'HOD', 'MD']), async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const empId = req.auth.empId;
  if (!currentPassword || !newPassword) return res.status(400).json({ ok: false, error: 'Both current and new password are required.' });
  if (newPassword.length < 6) return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });

  try {
    const creds = await getCredentials(empId);
    if (!creds) return res.status(404).json({ ok: false, error: 'Employee not found.' });
    const match = await bcrypt.compare(currentPassword, creds.PASSWORD_HASH);
    if (!match) return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await withConnection((conn) => conn.execute(
      `UPDATE ${EMPLOYEE_CREDENTIALS} SET password_hash = :newHash, must_change_pw = 0 WHERE UPPER(employee_code) = UPPER(:empId)`,
      { newHash, empId },
      { autoCommit: true },
    ));
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update password.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/hod/change-password  (auth required)
// ---------------------------------------------------------------------------
router.post('/hod/change-password', requireAuth('HOD'), async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const hodId = req.auth.hodId;
  if (!currentPassword || !newPassword) return res.status(400).json({ ok: false, error: 'Both current and new password are required.' });
  if (newPassword.length < 6) return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });

  try {
    const creds = await getCredentials(hodId);
    if (!creds) return res.status(404).json({ ok: false, error: 'HOD not found.' });
    const match = await bcrypt.compare(currentPassword, creds.PASSWORD_HASH);
    if (!match) return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await withConnection((conn) => conn.execute(
      `UPDATE ${EMPLOYEE_CREDENTIALS} SET password_hash = :newHash, must_change_pw = 0 WHERE UPPER(employee_code) = UPPER(:hodId)`,
      { newHash, hodId },
      { autoCommit: true },
    ));
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update password.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/md/change-password  (auth required)
// ---------------------------------------------------------------------------
router.post('/md/change-password', requireAuth('MD'), async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const mdId = req.auth.mdId;
  if (!currentPassword || !newPassword) return res.status(400).json({ ok: false, error: 'Both current and new password are required.' });
  if (newPassword.length < 6) return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });

  try {
    const creds = await getCredentials(mdId);
    if (!creds) return res.status(404).json({ ok: false, error: 'MD not found.' });
    const match = await bcrypt.compare(currentPassword, creds.PASSWORD_HASH || creds.password_hash);
    if (!match) return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await withConnection((conn) => conn.execute(
      `UPDATE ${EMPLOYEE_CREDENTIALS} SET password_hash = :newHash, must_change_pw = 0 WHERE UPPER(employee_code) = UPPER(:mdId)`,
      { newHash, mdId },
      { autoCommit: true },
    ));
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update password.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/admin/reset-password { empId }  (auth required — ADMIN)
// Resets an employee's password back to the default (hash of their own code).
// Creates the credentials row if the employee has never logged in before.
// ---------------------------------------------------------------------------
router.post('/admin/reset-password', requireAuth('ADMIN'), async (req, res) => {
  const { empId } = req.body;
  if (!empId) return res.status(400).json({ ok: false, error: 'Employee ID is required.' });

  try {
    const emp = await datta.getEmployeeByCode(empId);
    if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found.' });

    const hash = await bcrypt.hash(String(emp.employeeId), 10);
    await withConnection((conn) => conn.execute(
      `MERGE INTO ${EMPLOYEE_CREDENTIALS} c
       USING (SELECT :empId AS employee_code FROM dual) src
       ON (c.employee_code = src.employee_code)
       WHEN MATCHED THEN UPDATE SET password_hash = :hash, must_change_pw = 1
       WHEN NOT MATCHED THEN INSERT (employee_code, password_hash, must_change_pw)
         VALUES (:empId, :hash, 1)`,
      { empId: emp.employeeId, hash },
      { autoCommit: true },
    ));
    res.json({ ok: true, message: 'Password reset successfully.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Password reset failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/admin/reset-hod-password { hodId }  (auth required — ADMIN)
// ---------------------------------------------------------------------------
router.post('/admin/reset-hod-password', requireAuth('ADMIN'), async (req, res) => {
  const { hodId } = req.body;
  if (!hodId) return res.status(400).json({ ok: false, error: 'HOD ID is required.' });

  try {
    const emp = await datta.getEmployeeByCode(hodId);
    if (!emp || !emp.isHod) return res.status(404).json({ ok: false, error: 'HOD not found.' });

    const hash = await bcrypt.hash(String(emp.employeeId), 10);
    await withConnection((conn) => conn.execute(
      `MERGE INTO ${EMPLOYEE_CREDENTIALS} c
       USING (SELECT :hodId AS employee_code FROM dual) src
       ON (c.employee_code = src.employee_code)
       WHEN MATCHED THEN UPDATE SET password_hash = :hash, must_change_pw = 1
       WHEN NOT MATCHED THEN INSERT (employee_code, password_hash, must_change_pw)
         VALUES (:hodId, :hash, 1)`,
      { hodId: emp.employeeId, hash },
      { autoCommit: true },
    ));
    res.json({ ok: true, message: 'Password reset successfully.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Password reset failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/admin/reset-md-password { mdId }  (auth required — ADMIN)
// ---------------------------------------------------------------------------
router.post('/admin/reset-md-password', requireAuth('ADMIN'), async (req, res) => {
  const { mdId } = req.body;
  if (!mdId) return res.status(400).json({ ok: false, error: 'MD ID is required.' });

  try {
    const emp = await datta.getEmployeeByCode(mdId);
    const isMd = emp && await isMdEmployee(emp.employeeId);
    if (!emp || !isMd) return res.status(404).json({ ok: false, error: 'MD not found.' });

    const hash = await bcrypt.hash(String(emp.employeeId), 10);
    await withConnection((conn) => conn.execute(
      `MERGE INTO ${EMPLOYEE_CREDENTIALS} c
       USING (SELECT :mdId AS employee_code FROM dual) src
       ON (c.employee_code = src.employee_code)
       WHEN MATCHED THEN UPDATE SET password_hash = :hash, must_change_pw = 1
       WHEN NOT MATCHED THEN INSERT (employee_code, password_hash, must_change_pw)
         VALUES (:mdId, :hash, 1)`,
      { mdId: emp.employeeId, hash },
      { autoCommit: true },
    ));
    res.json({ ok: true, message: 'Password reset successfully.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Password reset failed.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/admin/set-md { empId, isMd }  (auth required — ADMIN)
// Grants or revokes the Managing Director designation for an employee_code.
// See db/mdUsers.js — this is what makes /md/login and the MD dashboard work
// for that employee_code, the same way DATTA.EMPLOYEE_MASTER.HOD does for
// an HOD (except MD is a LEAVE_APP-local flag, since DATTA has no MD flag).
// ---------------------------------------------------------------------------
router.post('/admin/set-md', requireAuth('ADMIN'), async (req, res) => {
  const { empId, isMd } = req.body;
  if (!empId) return res.status(400).json({ ok: false, error: 'Employee ID is required.' });
  try {
    const emp = await datta.getEmployeeByCode(empId);
    if (!emp) return res.status(404).json({ ok: false, error: 'Employee not found.' });
    await setMdStatus(emp.employeeId, isMd !== false);
    res.json({ ok: true, message: isMd !== false ? 'Employee granted Managing Director access.' : 'Managing Director access revoked.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update MD designation.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/auth/admin/md-list  (auth required — ADMIN)
// Lets an admin see, without touching SQL directly, exactly which employee
// codes are currently designated MD — the #1 thing to check if "MD login
// works like an employee login": this list must contain that employee_code
// with isActive true.
// ---------------------------------------------------------------------------
router.get('/admin/md-list', requireAuth('ADMIN'), async (req, res) => {
  try {
    const rows = await listMdUsers();
    const withNames = await Promise.all(rows.map(async (r) => {
      const emp = await datta.getEmployeeByCode(r.employeeCode).catch(() => null);
      return { ...r, name: emp?.employeeName || null, department: emp?.department || null };
    }));
    res.json({ ok: true, mds: withNames });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load MD list.' });
  }
});

module.exports = router;
