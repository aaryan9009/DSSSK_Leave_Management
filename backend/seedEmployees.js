// ============================================================================
// Run once (or whenever a batch of employees needs default logins created)
// to populate EMPLOYEE_CREDENTIALS with bcrypt-hashed default passwords
// (default password = the employee's own EMPLOYEE_CODE) for every active
// employee found in DATTA.EMPLOYEE_MASTER, and to seed/refresh the HR admin
// account.
//
// This no longer maintains a hardcoded employee list — employees, their
// names, departments and HOD status all come live from DATTA.EMPLOYEE_MASTER.
// This script only ever touches the local EMPLOYEE_CREDENTIALS / ADMIN_USERS
// tables.
//
// Usage:  node scripts/seedEmployees.js
// ============================================================================
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { withConnection, closePool } = require('../db/oracleConnection');
const { getActiveEmployees } = require('../db/datta');
const { EMPLOYEE_CREDENTIALS, ADMIN_USERS } = require('../config/schema');

async function run() {
  const employees = await getActiveEmployees();
  console.log(`Found ${employees.length} active employees in DATTA.EMPLOYEE_MASTER.`);

  for (const emp of employees) {
    const hash = await bcrypt.hash(String(emp.employeeId), 10);// default password = employee code
    await withConnection((conn) => conn.execute(
      `MERGE INTO ${EMPLOYEE_CREDENTIALS} c
       USING (SELECT :employeeCode AS employee_code FROM dual) src
       ON (c.employee_code = src.employee_code)
       WHEN NOT MATCHED THEN
         INSERT (employee_code, password_hash, must_change_pw)
         VALUES (:employeeCode, :hash, 1)`,
      { employeeCode: emp.employeeId, hash },
      { autoCommit: true },
    ));
    console.log(`Seeded credentials for ${emp.employeeId} — ${emp.employeeName}${emp.isHod ? ' (HOD)' : ''}`);
  }

  const adminHash = await bcrypt.hash(process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123', 10);
  await withConnection((conn) => conn.execute(
    `MERGE INTO ${ADMIN_USERS} a
     USING (SELECT :username AS username FROM dual) src
     ON (a.username = src.username)
     WHEN MATCHED THEN
       UPDATE SET password_hash = :hash
     WHEN NOT MATCHED THEN
       INSERT (admin_id, username, password_hash, full_name, role)
       VALUES ('ADM001', :username, :hash, 'HR Manager', 'ADMIN')`,
    { username: process.env.ADMIN_USERNAME || 'admin', hash: adminHash },
    { autoCommit: true },
  ));
  console.log('Seeded admin user.');

  await closePool();
}

run().catch((e) => { console.error(e); process.exit(1); });
