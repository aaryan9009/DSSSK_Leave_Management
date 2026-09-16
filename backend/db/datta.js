// ============================================================================
<<<<<<< HEAD
const { withConnection } = require('./oracleConnection');
const { EMPLOYEE_MASTER, DEPARTMENT_MASTER } = require('../config/schema');

=======
// Reads against the DATTA schema (employee/HR master). This is intentionally
// read-only from the leave app's point of view — employees, departments and
// HOD assignments are owned by the HR system, not by us.
// ============================================================================
const { withConnection } = require('./oracleConnection');
const { EMPLOYEE_MASTER, DEPARTMENT_MASTER } = require('../config/schema');

// NOTE on HOD flag: the column is treated as truthy for either a numeric 1
// or the string 'Y' (case-insensitive), and falsy for everything else
// (0, 'N', NULL). This is intentionally lenient because raw JS truthiness on
// the column (e.g. `!!row.HOD`) would incorrectly treat a 'N' string as
// truthy — that was a real bug in an earlier version of this file.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
function isHodTruthy(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'number') return value === 1;
  const s = String(value).trim().toUpperCase();
  return s === '1' || s === 'Y';
}

function mapEmployeeRow(r) {
  if (!r) return null;
  return {
    employeeId: r.EMPLOYEE_CODE,
    employeeName: r.EMPLOYEE_NAME,
    deptCode: r.DEPT_CODE,
<<<<<<< HEAD
    department: r.DEPT_NAME || r.DEPT_CODE,
=======
    department: r.DEPT_NAME || r.DEPT_CODE, // display name from DEPARTMENT_MASTER; falls back to the raw code if unmatched
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    designation: r.DESIGNATION,
    isHod: isHodTruthy(r.HOD),
    status: r.STATUS,
  };
}

// Columns pulled from EMPLOYEE_MASTER, joined to DEPARTMENT_MASTER for the
// human-readable department name. LEFT JOIN so an employee is never dropped
// just because their dept code doesn't (yet) resolve.
<<<<<<< HEAD
=======
// IMPORTANT: DO NOT filter by STATUS — DATTA.EMPLOYEE_MASTER.STATUS is NULL
// for every row in this environment, so a STATUS=1 filter would return zero
// employees.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
const EMPLOYEE_SELECT = `
  SELECT e.EMPLOYEE_CODE, e.EMPLOYEE_NAME, e.DEPT_CODE, d.DEPT_NAME,
         e.DESIGNATION, e.HOD, e.STATUS
  FROM ${EMPLOYEE_MASTER} e
  LEFT JOIN ${DEPARTMENT_MASTER} d ON e.DEPT_CODE = d.DEPT_CODE
`;

// Single employee by code.
async function getEmployeeByCode(employeeCode) {
  const result = await withConnection((conn) => conn.execute(
    `${EMPLOYEE_SELECT} WHERE TO_CHAR(e.EMPLOYEE_CODE) = :employeeCode`,
    { employeeCode: String(employeeCode)},
  ));
  return mapEmployeeRow(result.rows[0]);
}

<<<<<<< HEAD
// All employees (used by admin summary). 
=======
// All employees (used by admin summary). No STATUS filter — see note above.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
async function getActiveEmployees() {
  const result = await withConnection((conn) => conn.execute(
    `${EMPLOYEE_SELECT} ORDER BY e.DEPT_CODE, e.EMPLOYEE_NAME`,
  ));
  return result.rows.map(mapEmployeeRow);
}

// All employees within one department code (used by HOD dashboard).
async function getActiveEmployeesByDept(deptCode) {
  const result = await withConnection((conn) => conn.execute(
    `${EMPLOYEE_SELECT} WHERE e.DEPT_CODE = :deptCode ORDER BY e.EMPLOYEE_NAME`,
    { deptCode },
  ));
  return result.rows.map(mapEmployeeRow);
}

// The HOD(s) of one department — used to route "new leave request" push
<<<<<<< HEAD
// notifications to the right person. 
=======
// notifications to the right person. Usually a single row, but this doesn't
// assume that.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
async function getHodsByDept(deptCode) {
  const emps = await getActiveEmployeesByDept(deptCode);
  return emps.filter((e) => e.isHod);
}

module.exports = {
  getEmployeeByCode,
  getActiveEmployees,
  getActiveEmployeesByDept,
  getHodsByDept,
  mapEmployeeRow,
  isHodTruthy,
};
