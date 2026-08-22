// ============================================================================
// Schema-qualified table names for the live DATTA / DATTA26 / LEAVE_APP
// databases.
//
// IMPORTANT: keep every cross-schema table reference in the app funnelled
// through this file. If a table gets renamed, this is the only file that
// needs to change.
// ============================================================================

module.exports = {
  // ---- DATTA schema — employee / HR master -------------------------------
  EMPLOYEE_MASTER: 'DATTA.EMPLOYEE_MASTER',
  DEPARTMENT_MASTER: 'DATTA.DEPARTMENT_MASTER',

  // ---- DATTA26 schema — attendance / leave --------------------------------
  EMPMASTER: 'DATTA26.EMPMASTER',
  LEAVEMASTER: 'DATTA26.LEAVEMASTER',
  LEAVEBAL: 'DATTA26.LEAVEBAL',
  EMPLEAVE: 'DATTA26.EMPLEAVE',
  LEAVECREDIT: 'DATTA26.LEAVECREDIT',

  // ---- LEAVE_APP schema — login credentials + application users ----------
  // Only credentials/session-related tables live here. Everything that is
  // "master data" (who exists, what department, who's HOD, leave types,
  // balances, applications) is read live from DATTA / DATTA26 — never a
  // local copy.
  // EMPLOYEE_CREDENTIALS: 'LEAVE_APP.EMPLOYEE_CREDENTIALS',
  // ADMIN_USERS: 'LEAVE_APP.ADMIN_USERS',
  EMPLOYEE_CREDENTIALS: 'EMPLOYEE_CREDENTIALS',
  ADMIN_USERS: 'ADMIN_USERS',
  DEVICE_TOKENS: 'DEVICE_TOKENS',
  // Marks an employee_code as the Managing Director — see backend/sql/schema.sql
  // table 2b. Login credentials for that employee_code still live in
  // EMPLOYEE_CREDENTIALS, exactly like an HOD.
  MD_USERS: 'MD_USERS',
};
