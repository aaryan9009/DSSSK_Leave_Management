// ============================================================================
// Schema-qualified table names for the live DATTA / DATTA26 / LEAVE_APP
// databases.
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
  // EMPLOYEE_CREDENTIALS: 'LEAVE_APP.EMPLOYEE_CREDENTIALS',
  // ADMIN_USERS: 'LEAVE_APP.ADMIN_USERS',
  EMPLOYEE_CREDENTIALS: 'EMPLOYEE_CREDENTIALS',
  ADMIN_USERS: 'ADMIN_USERS',
  DEVICE_TOKENS: 'DEVICE_TOKENS',
  MD_USERS: 'MD_USERS',
};
