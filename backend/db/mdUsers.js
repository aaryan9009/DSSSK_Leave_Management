// ============================================================================
// LEAVE_APP.MD_USERS
//
// MD_ID stores the employee code of the Managing Director.
// Example:
// MD_ID = '704'
// FULL_NAME = 'Managing Director Name'
// IS_ACTIVE = 1
// ============================================================================

const { withConnection } = require('./oracleConnection');
const { MD_USERS } = require('../config/schema');

// True if this employee is currently an active MD.
async function isMdEmployee(employeeCode) {
  const result = await withConnection((conn) =>
    conn.execute(
      `SELECT MD_ID
         FROM ${MD_USERS}
        WHERE UPPER(MD_ID) = UPPER(:employeeCode)
          AND IS_ACTIVE = 1`,
      {
        employeeCode: String(employeeCode),
      }
    )
  );

  return result.rows.length > 0;
}

// Get all active MD employee codes.
async function getAllMdEmployeeCodes() {
  const result = await withConnection((conn) =>
    conn.execute(
      `SELECT MD_ID
         FROM ${MD_USERS}
        WHERE IS_ACTIVE = 1`
    )
  );

  return result.rows.map((r) => r.MD_ID);
}

<<<<<<< HEAD
// Every row in MD_USERS (active or not) 
=======
// Every row in MD_USERS (active or not) — used by the admin "Manage MD" UI
// so an admin can see who currently has the designation, and revoke it.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
async function listMdUsers() {
  const result = await withConnection((conn) =>
    conn.execute(
      `SELECT MD_ID, IS_ACTIVE, CREATED_AT FROM ${MD_USERS} ORDER BY CREATED_AT DESC`
    )
  );
  return result.rows.map((r) => ({
    employeeCode: r.MD_ID,
    isActive: r.IS_ACTIVE === 1,
    createdAt: r.CREATED_AT,
  }));
}

// Grant/revoke MD status.
// MD_ID = employee code.
async function setMdStatus(employeeCode, isMd) {
  return withConnection((conn) =>
    conn.execute(
      `MERGE INTO ${MD_USERS} m
       USING (
         SELECT :employeeCode AS MD_ID
         FROM dual
       ) src
       ON (m.MD_ID = src.MD_ID)

       WHEN MATCHED THEN
         UPDATE SET IS_ACTIVE = :active

       WHEN NOT MATCHED THEN
         INSERT (
           MD_ID,
           IS_ACTIVE
         )
         VALUES (
           :employeeCode,
           :active
         )`,
      {
        employeeCode: String(employeeCode),
        active: isMd ? 1 : 0,
      },
      {
        autoCommit: true,
      }
    )
  );
}

module.exports = {
  isMdEmployee,
  getAllMdEmployeeCodes,
  setMdStatus,
  listMdUsers,
};