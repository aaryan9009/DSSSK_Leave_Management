// ============================================================================
const { withConnection } = require('./oracleConnection');
const { EMPLOYEE_MASTER, DEPARTMENT_MASTER } = require('../config/schema');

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
    department: r.DEPT_NAME || r.DEPT_CODE,
    designation: r.DESIGNATION,
    isHod: isHodTruthy(r.HOD),
    status: r.STATUS,
  };
}

// Columns pulled from EMPLOYEE_MASTER, joined to DEPARTMENT_MASTER for the
// human-readable department name. LEFT JOIN so an employee is never dropped
// just because their dept code doesn't (yet) resolve.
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

// All employees (used by admin summary). 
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
// notifications to the right person. 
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
