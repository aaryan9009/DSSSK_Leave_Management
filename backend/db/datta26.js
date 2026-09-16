<<<<<<< HEAD

// ============================================================================
// Reads/writes against the DATTA26 schema (attendance system's leave module).
=======
// ============================================================================
// Reads/writes against the DATTA26 schema (attendance system's leave module).
// This schema is the system of record for leave types, balances and leave
// applications — LEAVE_APP no longer keeps its own copies of any of these.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
// ============================================================================
const { withConnection, oracledb } = require('./oracleConnection');
const { EMPMASTER, LEAVEMASTER, LEAVEBAL, EMPLEAVE, LEAVECREDIT } = require('../config/schema');
const {
  LEAVE_TYPES,
  idForKey,
  keyForId,
  labelForId
} = require('../config/leaveTypes');



const ACTIVE_LEAVE_TYPE_IDS = [1, 2, 3]; // PL, SL, CL — see config/leaveTypes.js
<<<<<<< HEAD
// (NOTE: getEmployeeSrno used to be declared twice in this file — a stray
// earlier version padded the code to 6 digits and compared it as a string,
// but it was dead code: the second declaration further down silently
// replaced it, since JS lets a later `function` declaration in the same
// scope overwrite an earlier one of the same name. Removed here to avoid
// confusion; the real, active implementation is the TO_NUMBER(...) version
// below.)
=======
async function getEmployeeSrno(empCode) {
  const paddedCode = String(empCode).padStart(6, '0');

  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT I_SRNO
      FROM DATTA26.EMPMASTER
      WHERE C_CODE = :code
      `,
      { code: paddedCode }
    )
  );

  return result.rows.length
    ? result.rows[0].I_SRNO
    : null;
}
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
// ---------------------------------------------------------------------------
// Leave types
// ---------------------------------------------------------------------------
async function getLeaveTypes() {
  const result = await withConnection((conn) => conn.execute(
    `SELECT I_SRNO, C_NAME
     FROM ${LEAVEMASTER}
     WHERE I_SRNO IN (${ACTIVE_LEAVE_TYPE_IDS.join(',')})
     ORDER BY I_SRNO`,
  ));
  return result.rows.map((r) => ({ id: r.I_SRNO, legacyName: r.C_NAME }));
}

// ---------------------------------------------------------------------------
// Leave balances
// ---------------------------------------------------------------------------
// Available = N_OB + N_CREDIT - N_CONSUMED - N_ENCASH
function availableBalance(row) {
  const ob = Number(row.N_OB || 0);
  const credit = Number(row.N_CREDIT || 0);
  const consumed = Number(row.N_CONSUMED || 0);
  const encash = Number(row.N_ENCASH || 0);
  return ob + credit - consumed - encash;
}

async function getLeaveBalancesForEmployee(employeeId) {
  const srno = await getEmployeeSrno(employeeId);

  if (!srno) {
    console.log('No DATTA26 employee found for', employeeId);
    return [];
  }

  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT B.I_EMPLOYEEID,
             B.I_LEAVEID,
             M.C_NAME,
             B.N_OB,
             B.N_CREDIT,
             B.N_CONSUMED,
             B.N_ENCASH
      FROM ${LEAVEBAL} B
      JOIN ${LEAVEMASTER} M
        ON B.I_LEAVEID = M.I_SRNO
      WHERE B.I_EMPLOYEEID = :srno
        AND B.I_LEAVEID IN (${ACTIVE_LEAVE_TYPE_IDS.join(',')})
      `,
      { srno }
    )
  );

  return result.rows.map((r) => ({
    employeeId: r.I_EMPLOYEEID,
    leaveId: r.I_LEAVEID,
    legacyName: r.C_NAME,
    ob: Number(r.N_OB || 0),
    credit: Number(r.N_CREDIT || 0),
    consumed: Number(r.N_CONSUMED || 0),
    encash: Number(r.N_ENCASH || 0),
    available: availableBalance(r),
  }));
}

async function getLeaveBalancesForDept(employeeIds) {
  if (!employeeIds.length) return [];
  const binds = {};
  const placeholders = employeeIds.map((id, i) => {
    const key = `emp${i}`;
    binds[key] = id;
    return `:${key}`;
  });
  const result = await withConnection((conn) => conn.execute(
    `SELECT B.I_EMPLOYEEID, B.I_LEAVEID, B.N_OB, B.N_CREDIT, B.N_CONSUMED, B.N_ENCASH
     FROM ${LEAVEBAL} B
     WHERE B.I_EMPLOYEEID IN (${placeholders.join(',')})
       AND B.I_LEAVEID IN (${ACTIVE_LEAVE_TYPE_IDS.join(',')})`,
    binds,
  ));
  return result.rows.map((r) => ({
    employeeId: r.I_EMPLOYEEID,
    leaveId: r.I_LEAVEID,
    ob: Number(r.N_OB || 0),
    credit: Number(r.N_CREDIT || 0),
    consumed: Number(r.N_CONSUMED || 0),
    encash: Number(r.N_ENCASH || 0),
    available: availableBalance(r),
  }));
}

// Applies an approved leave against the balance. Increments N_CONSUMED.
// Runs inside the caller's transaction (pass the open connection through).
<<<<<<< HEAD
=======
// NOTE: srno here must already be the DATTA26 EMPMASTER.I_SRNO (e.g.
// EMPLEAVE.I_EMPLOYEEID) — NOT the employee's C_CODE. The only caller
// (actOnApplication) already has the srno from the EMPLEAVE row, so no
// code->srno lookup happens here.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
async function incrementConsumed(conn, srno, leaveId, days) {
if (!srno) {
throw new Error(`EMPLOYEE_NOT_FOUND_IN_DATTA26: ${srno}`);
}

const upd = await conn.execute(
`UPDATE ${LEAVEBAL}
     SET N_CONSUMED = N_CONSUMED + :days
     WHERE I_EMPLOYEEID = :srno
       AND I_LEAVEID = :leaveId`,
{
days,
srno,
leaveId,
}
);

if (upd.rowsAffected === 0) {
await conn.execute(
`INSERT INTO ${LEAVEBAL}
       (
         I_EMPLOYEEID,
         I_LEAVEID,
         N_OB,
         N_CREDIT,
         N_CONSUMED,
         N_ENCASH
       )
       VALUES (
         :srno,
         :leaveId,
         0,
         0,
         :days,
         0
       )`,
{
srno,
leaveId,
days,
}
);
}
}


// Reverses a previously-consumed leave (e.g. HOD cancels an already-approved
// application). Decrements N_CONSUMED, floored at 0.
<<<<<<< HEAD
=======
// NOTE: srno must already be the DATTA26 EMPMASTER.I_SRNO — see
// incrementConsumed above.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
async function decrementConsumed(conn, srno, leaveId, days) {
  if (!srno) {
    throw new Error(`EMPLOYEE_NOT_FOUND_IN_DATTA26: ${srno}`);
  }

  await conn.execute(
    `UPDATE ${LEAVEBAL}
     SET N_CONSUMED = GREATEST(N_CONSUMED - :days, 0)
     WHERE I_EMPLOYEEID = :srno
       AND I_LEAVEID = :leaveId`,
    {
      days,
      srno,
      leaveId,
    }
  );
}

// ---------------------------------------------------------------------------
// Leave applications (EMPLEAVE)
// ---------------------------------------------------------------------------
<<<<<<< HEAD
=======
// ASSUMPTION (flagged for confirmation — see MIGRATION_NOTES.md):
// C_GRANTED is treated as a 1-char status flag with these values:
//   'N' = pending, 'Y' = approved, 'R' = rejected, 'C' = cancelled/withdrawn
// The spec only confirmed 'N' (on submit) and 'Y' (on approval); 'R' and 'C'
// are our extension so the existing 4-state UI (Pending/Approved/Rejected/
// Cancelled) keeps working. Confirm against the real column's check
// constraint / legacy app before going live.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
const GRANTED_TO_STATUS = {
  N: 'PENDING',
  Y: 'APPROVED',
  R: 'REJECTED',
  C: 'CANCELLED',
};

const STATUS_TO_GRANTED = {
  PENDING: 'N',
  APPROVED: 'Y',
  REJECTED: 'R',
  CANCELLED: 'C',
};

// TODO: EMPLEAVE also needs to persist "reason" and "day type" (full/half)
<<<<<<< HEAD
// I_HALF encoding (as requested): 0 = full day, 1 = half day / first half,
// 2 = half day / second half. 
=======
// for the existing Apply Leave form to keep working end to end. The spec's
// INSERT list didn't include them, so we write to C_REASON / C_DAYTYPE below
// as a best guess — confirm the real column names (or add them) before
// go-live; until then these two writes may need to be removed.
//
// I_HALF encoding (as requested): 0 = full day, 1 = half day / first half,
// 2 = half day / second half. dayType/halfType below are derived from it so
// the frontend can show "Half Day (First Half)" / "Half Day (Second Half)"
// without knowing about the raw I_HALF values.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
function halfFlagToDayType(iHalf) {
  const n = Number(iHalf);
  if (n === 1) return { dayType: 'HALF', halfType: 'FIRST' };
  if (n === 2) return { dayType: 'HALF', halfType: 'SECOND' };
  return { dayType: 'FULL', halfType: null };
}

function mapEmpLeaveRow(r) {
  const leaveId = Number(r.I_LEAVEID);
  const { dayType, halfType } = halfFlagToDayType(r.I_HALF);

  return {
    requestId: r.I_SRNO,
    appNo: r.I_APPNO,

    // Employee code shown to the application, e.g. 2522
    empId: r.C_CODE ? Number(r.C_CODE) : r.I_EMPLOYEEID,

    // DATTA26 internal employee SRNO, e.g. 603
    employeeSrno: r.I_EMPLOYEEID,

    leaveId,
    leaveTypeKey: keyForId(leaveId),
    leaveTypeLabel: labelForId(leaveId),

    startDate: r.D_FROM,
    endDate: r.D_TO,
    days: Number(r.N_DAYS || 0),

    status: GRANTED_TO_STATUS[r.C_GRANTED] || 'PENDING',

    dayType,
    // 'FIRST' | 'SECOND' | null (null when dayType is FULL)
    halfType,

    reason: '',

    appliedOn: r.D_APPDATE,
    actionOn: r.D_GRDATE,
    actionBy: r.I_SBYID,

    remarks: r.REMARKS || null,
  };
}

const SELECT_EMPLEAVE_COLUMNS = `
  E.I_SRNO,
  E.I_APPNO,
  E.D_APPDATE,
  E.I_EMPLOYEEID,
  E.I_LEAVEID,
  E.D_FROM,
  E.D_TO,
  E.N_DAYS,
  E.C_GRANTED,
  E.D_GRDATE,
  E.I_SBYID,
  E.I_REASONID,
  E.I_HALF,
  M.C_CODE,
  M.C_NAME
`;


async function getEmployeeSrno(empCode) {
  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT I_SRNO
      FROM DATTA26.EMPMASTER
      WHERE TO_NUMBER(C_CODE) = :employeeCode
      `,
      {
        employeeCode: Number(empCode),
      }
    )
  );

  return result.rows.length ? result.rows[0].I_SRNO : null;
}

async function getApplicationsForEmployees(employeeIds) {
  if (!employeeIds.length) return [];

  const binds = {};

  const placeholders = employeeIds.map((id, i) => {
    const key = `code${i}`;
    binds[key] = String(id).padStart(6, '0');
    return `:${key}`;
  });

  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT ${SELECT_EMPLEAVE_COLUMNS}
      FROM ${EMPLEAVE} E
      JOIN DATTA26.EMPMASTER M
        ON M.I_SRNO = E.I_EMPLOYEEID
      WHERE M.C_CODE IN (${placeholders.join(',')})
      ORDER BY E.D_APPDATE DESC
      `,
      binds
    )
  );

  return result.rows.map(mapEmpLeaveRow);
}

async function getAllApprovedApplications() {
  const result = await withConnection((conn) => conn.execute(
    `SELECT ${SELECT_EMPLEAVE_COLUMNS}
     FROM ${EMPLEAVE} E
     JOIN DATTA26.EMPMASTER M
       ON M.I_SRNO = E.I_EMPLOYEEID
     WHERE E.C_GRANTED = 'Y'
     ORDER BY E.D_APPDATE DESC`,
  ));
  return result.rows.map(mapEmpLeaveRow);
}

async function getApplicationsForDepartment(departmentId) {
  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT
          L.I_SRNO,
          L.I_APPNO,
          L.D_APPDATE,
          L.I_EMPLOYEEID,
          L.I_LEAVEID,
          L.D_FROM,
          L.D_TO,
          L.N_DAYS,
          L.C_GRANTED,
          L.D_GRDATE,
          L.I_SBYID,
          L.I_REASONID,
          L.I_HALF,
          M.C_CODE,
          M.C_NAME,
          D.DEPT_CODE
      FROM DATTA26.EMPLEAVE L
      JOIN DATTA26.EMPMASTER M
          ON M.I_SRNO = L.I_EMPLOYEEID
      JOIN DATTA.EMPLOYEE_MASTER D
          ON TO_NUMBER(M.C_CODE) = D.EMPLOYEE_CODE
      WHERE D.DEPT_CODE = :departmentId
      ORDER BY L.D_APPDATE DESC
      `,
      {
        departmentId: Number(departmentId),
      }
    )
  );

  return result.rows.map(mapEmpLeaveRow);
}

async function getApplicationById(id) {
  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT ${SELECT_EMPLEAVE_COLUMNS}
      FROM ${EMPLEAVE} E
      JOIN DATTA26.EMPMASTER M
        ON M.I_SRNO = E.I_EMPLOYEEID
      WHERE E.I_SRNO = :id
      `,
      { id }
    )
  );

  return result.rows[0]
    ? mapEmpLeaveRow(result.rows[0])
    : null;
}

// dayType: 'FULL' | 'HALF'. halfType (only meaningful when dayType is
// 'HALF'): 'FIRST' | 'SECOND'. Maps to I_HALF as: 0 = full day, 1 = half
// day/first half, 2 = half day/second half.
function dayTypeToHalfFlag(dayType, halfType) {
  if (dayType !== 'HALF') return 0;
  return halfType === 'SECOND' ? 2 : 1; // default to first half if unspecified
}

// TODO: confirm the real sequence name backing I_APPNO in DATTA26; using a
// placeholder name here (EMPLEAVE_SEQ) that must exist in that schema.
async function insertApplication({
  employeeId,
  leaveId,
  startDate,
  endDate,
  days,
  reason,
  dayType,
  halfType,
}) {
  const srno = await getEmployeeSrno(employeeId);

  if (!srno) {
    throw new Error('EMPLOYEE_NOT_FOUND_IN_DATTA26');
  }

  return withConnection(async (conn) => {

    const nextResult = await conn.execute(`
      SELECT
        NVL(MAX(I_SRNO),0)+1 AS NEXT_SRNO,
        NVL(MAX(I_APPNO),0)+1 AS NEXT_APPNO
      FROM ${EMPLEAVE}
    `);

    const nextSrno = nextResult.rows[0].NEXT_SRNO;
    const nextAppNo = nextResult.rows[0].NEXT_APPNO;

    const result = await conn.execute(
      `
      INSERT INTO ${EMPLEAVE}
      (
        I_SRNO,
        I_APPNO,
        D_APPDATE,
        I_EMPLOYEEID,
        I_LEAVEID,
        D_FROM,
        D_TO,
        N_DAYS,
        I_HALF,
        C_GRANTED,
        I_REASONID
      )
      VALUES
      (
        :nextSrno,
        :nextAppNo,
        SYSDATE,
        :srno,
        :leaveId,
        TO_DATE(:startDate,'YYYY-MM-DD'),
        TO_DATE(:endDate,'YYYY-MM-DD'),
        :days,
        :halfFlag,
        'N',
        4
      )
      RETURNING I_SRNO, I_APPNO
      INTO :outSrno, :outAppNo
      `,
      {
        nextSrno,
        nextAppNo,
        srno,
        leaveId,
        startDate,
        endDate,
        days,
        halfFlag: dayTypeToHalfFlag(dayType, halfType),

        outSrno: {
          dir: oracledb.BIND_OUT,
          type: oracledb.NUMBER,
        },

        outAppNo: {
          dir: oracledb.BIND_OUT,
          type: oracledb.NUMBER,
        },
      },
      { autoCommit: true }
    );

    return {
      srno: result.outBinds.outSrno[0],
      appNo: result.outBinds.outAppNo[0],
    };
  });
}


async function withdrawApplication(id, employeeId) {
  const srno = await getEmployeeSrno(employeeId);

  if (!srno) {
    return { rowsAffected: 0 };
  }

  return withConnection((conn) =>
    conn.execute(
      `
      UPDATE ${EMPLEAVE}
      SET C_GRANTED = :cancelled
      WHERE I_SRNO = :id
        AND I_EMPLOYEEID = :srno
        AND C_GRANTED = :pending
      `,
      {
        id,
        srno,
        cancelled: STATUS_TO_GRANTED.CANCELLED,
        pending: STATUS_TO_GRANTED.PENDING,
      },
      { autoCommit: true }
    )
  );
}

// action: 'APPROVED' | 'REJECTED' | 'CANCELLED'. Handles the balance
// adjustment (consume on approve, release on cancel-after-approval) inside
// one transaction.
async function actOnApplication(id, action, actorId) {
  const granted = STATUS_TO_GRANTED[action];
  if (!granted) throw new Error('INVALID_ACTION');

  return withConnection(async (conn) => {
    const existing = await conn.execute(
      `SELECT I_EMPLOYEEID, I_LEAVEID, N_DAYS, C_GRANTED FROM ${EMPLEAVE} WHERE I_SRNO = :id`,
      { id },
    );
    if (existing.rows.length === 0) throw new Error('NOT_FOUND');
    const row = existing.rows[0];
<<<<<<< HEAD
=======
    // I_EMPLOYEEID on EMPLEAVE is DATTA26.EMPMASTER.I_SRNO, not the
    // employee's C_CODE — pass it straight to increment/decrementConsumed.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    const employeeSrno = row.I_EMPLOYEEID;
    const leaveId = row.I_LEAVEID;
    const days = Number(row.N_DAYS);
    const wasApproved = row.C_GRANTED === STATUS_TO_GRANTED.APPROVED;

    await conn.execute(
      `UPDATE ${EMPLEAVE}
       SET C_GRANTED = :granted, D_GRDATE = SYSDATE, I_SBYID = :actorId
       WHERE I_SRNO = :id`,
      { granted, actorId, id },
    );

    if (action === 'APPROVED' && !wasApproved) {
      await incrementConsumed(conn, employeeSrno, leaveId, days);
    } else if (action !== 'APPROVED' && wasApproved) {
<<<<<<< HEAD
=======
      // Approved leave is being cancelled/rejected after the fact — release it.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
      await decrementConsumed(conn, employeeSrno, leaveId, days);
    }

    await conn.commit();
    return { employeeId: employeeSrno, leaveId, days };
  });
}

// ---------------------------------------------------------------------------
<<<<<<< HEAD
// Leave credits (LEAVECREDIT) 
=======
// Leave credits (LEAVECREDIT) — surfaced read-only for now. Not yet wired
// into any UI; exposed here so a "credit history" view can be added later.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
// ---------------------------------------------------------------------------
async function getCreditHistoryForEmployee(employeeId) {
  const result = await withConnection((conn) => conn.execute(
    `SELECT * FROM ${LEAVECREDIT} WHERE I_EMPLOYEEID = :employeeId ORDER BY 1 DESC`,
    { employeeId },
  ));
  return result.rows;
}

async function getApplicationsForEmployee(employeeId) {
  return withConnection(async (conn) => {
    const result = await conn.execute(
      `
      SELECT
        E.I_SRNO,
        E.I_APPNO,
        E.I_EMPLOYEEID,
        E.I_LEAVEID,
        E.D_APPDATE,
        E.D_FROM,
        E.D_TO,
        E.N_DAYS,
        E.I_HALF,
        E.C_GRANTED,
        E.D_GRDATE,
        E.I_SBYID,
        E.I_REASONID,
        M.C_CODE,
        M.C_NAME
      FROM ${EMPLEAVE} E
      JOIN ${EMPMASTER} M
        ON M.I_SRNO = E.I_EMPLOYEEID
      WHERE TO_NUMBER(M.C_CODE) = TO_NUMBER(:employeeId)
      ORDER BY E.D_APPDATE DESC
      `,
      { employeeId: String(employeeId) }
    );

    return result.rows.map(mapEmpLeaveRow);
  });
}

module.exports = {
  getLeaveTypes,
  getLeaveBalancesForEmployee,
  getLeaveBalancesForDept,
  getApplicationsForEmployees,
  getApplicationsForDepartment,
  getAllApprovedApplications,
  getApplicationById,
  insertApplication,
  withdrawApplication,
  actOnApplication,
  getCreditHistoryForEmployee,
  availableBalance,
  GRANTED_TO_STATUS,
  STATUS_TO_GRANTED,
  getEmployeeSrno,
  getApplicationsForEmployee,
<<<<<<< HEAD
};
=======
};

>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
