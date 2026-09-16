const express = require('express');
const { requireAuth } = require('../middleware/auth');
const datta = require('../db/datta');
const datta26 = require('../db/datta26');
const { LEAVE_TYPES, idForKey, keyForId, labelForId } = require('../config/leaveTypes');
const { sendPush } = require('../services/push');
const { isMdEmployee, getAllMdEmployeeCodes } = require('../db/mdUsers');

const router = express.Router();

function daysBetween(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
}

function toIsoDate(d) {
  if (!d) return null;
  return d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
}

// Shared mapper: DATTA26 application row -> the shape the frontend expects
// (kept identical to the previous LEAVE_REQUESTS-backed shape).
function mapRequestRow(app) {
  console.log(
    'leaveId =', app.leaveId,
    'mapped =', keyForId(app.leaveId),
    'empId =', app.empId
  );

  return {
    requestId: app.requestId,
    appNo: app.appNo,

    // Employee information
    empId: app.empId,
    empName: app.empName || '',
    department: app.department || '',

    // Leave information
    leaveId: app.leaveId,
    leaveType: app.leaveTypeKey || keyForId(app.leaveId),
    leaveTypeKey: app.leaveTypeKey || keyForId(app.leaveId),
    leaveTypeLabel: app.leaveTypeLabel || labelForId(app.leaveId),

    startDate: toIsoDate(app.startDate),
    endDate: toIsoDate(app.endDate),

    dayType: app.dayType || 'FULL',
    // 'FIRST' | 'SECOND' | null — only meaningful when dayType is 'HALF'.
    // See db/datta26.js for the I_HALF <-> dayType/halfType mapping.
    halfType: app.halfType || null,
    days: Number(app.days || 0),

    reason: app.reason || '',
    status: app.status || 'PENDING',

    appliedOn: app.appliedOn,
    actionBy: app.actionBy,
    actionOn: app.actionOn,
    remarks: app.remarks || null,
  };
}

// GET /api/employees/:empId/leave-balances
router.get('/employees/:empId/leave-balances',
requireAuth(['EMPLOYEE', 'HOD', 'MD']),
async (req, res) => {

  console.log('TOKEN empId =', req.auth.empId);
  console.log('PARAM empId =', req.params.empId);
  console.log('TOKEN TYPE =', typeof req.auth.empId);
  console.log('PARAM TYPE =', typeof req.params.empId);

  const { empId } = req.params;

  if (String(req.auth.empId) !== String(empId)) {
    return res.status(403).json({
      ok: false,
      error: 'Forbidden.'
    });
  }
  try {
    const rows = await datta26.getLeaveBalancesForEmployee(empId);
    const byLeaveId = Object.fromEntries(rows.map((r) => [r.leaveId, r]));

    const balances = {};
    LEAVE_TYPES.forEach((t) => {
      const b = byLeaveId[t.id];
      const total = b ? b.ob + b.credit : 0;
      const used = b ? b.consumed + b.encash : 0;
      balances[t.key] = { total, used, remaining: b ? b.available : 0, label: t.label };
    });
    res.json(balances);
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load leave balances.' });
  }
});




// GET /api/employees/:empId/leave-requests
router.get(
  '/employees/:empId/leave-requests',
  requireAuth(['EMPLOYEE', 'HOD', 'MD']),
  async (req, res) => {
    console.log('leave-requests route hit');

    const { empId } = req.params;

    console.log('TOKEN empId =', req.auth.empId);
    console.log('PARAM empId =', empId);
    console.log('TOKEN TYPE =', typeof req.auth.empId);
    console.log('PARAM TYPE =', typeof empId);

    // Employee can only access their own leave history.
    if (String(req.auth.empId) !== String(empId)) {
      return res.status(403).json({
        ok: false,
        error: 'Forbidden.'
      });
    }

    try {
      const apps = await datta26.getApplicationsForEmployee(empId);

      console.log('Applications found =', apps.length);

      return res.json(apps.map(mapRequestRow));

    } catch (e) {
      console.error('LEAVE HISTORY ERROR');
      console.error(e);

      return res.status(500).json({
        ok: false,
        error: e.message
      });
    }
  }
);

// POST /api/leave-requests  { leaveType, startDate, endDate, dayType, halfType, reason }
// halfType is only required/used when dayType === 'HALF': 'FIRST' or 'SECOND'.
// It maps to DATTA26.EMPLEAVE.I_HALF as 1 (first half) / 2 (second half) —
// see db/datta26.js.
router.post('/leave-requests', requireAuth(['EMPLOYEE', 'HOD', 'MD']), async (req, res) => {
  const { leaveType, startDate, endDate, dayType, halfType, reason } = req.body;
  const empId = req.auth.empId;
  if (!leaveType || !startDate || !endDate || !dayType || !reason) {
    return res.status(400).json({ ok: false, error: 'All fields are required.' });
  }
  if (dayType === 'HALF' && halfType !== 'FIRST' && halfType !== 'SECOND') {
    return res.status(400).json({ ok: false, error: 'Please select First Half or Second Half.' });
  }
  const leaveId = idForKey(leaveType);
  if (!leaveId) return res.status(400).json({ ok: false, error: 'Unknown leave type.' });

  const finalEndDate = dayType === 'HALF' ? startDate : endDate;
  const days = dayType === 'HALF' ? 0.5 : daysBetween(startDate, finalEndDate);
  if (days <= 0) return res.status(400).json({ ok: false, error: 'Invalid date range.' });

  try {
    const balances = await datta26.getLeaveBalancesForEmployee(empId);
    const bal = balances.find((b) => b.leaveId === leaveId);
    const remaining = bal ? bal.available : 0;
    if (days > remaining) {
      return res.status(400).json({ ok: false, error: `Insufficient balance. Only ${remaining} day(s) remaining.` });
    }

    const inserted = await datta26.insertApplication({
      employeeId: empId, leaveId, startDate, endDate: finalEndDate, days, reason, dayType, halfType,
    });
    res.json({ ok: true, request: { requestId: inserted.srno, appNo: inserted.appNo } });

<<<<<<< HEAD
    
=======
    // Notify whoever approves this request — fire-and-forget, after the
    // response has already gone out, so a slow/failed push never delays or
    // breaks the leave submission itself.
    //   EMPLOYEE -> their department's HOD(s) (unchanged)
    //   HOD      -> the Managing Director (an HOD no longer approves their
    //               own leave from their own dashboard — see hodRoutes.js)
    //   MD       -> no one above the MD to notify; the MD approves their own
    //               leave from the MD dashboard itself.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    (async () => {
      try {
        const emp = await datta.getEmployeeByCode(empId);
        if (!emp) return;

        const applicantIsMd = await isMdEmployee(empId);
        let targets = [];

        if (applicantIsMd) {
          targets = [];
        } else if (emp.isHod) {
          targets = (await getAllMdEmployeeCodes()).filter((id) => String(id) !== String(empId));
        } else {
          const hods = await datta.getHodsByDept(emp.deptCode);
          // An HOD applying for their own leave shouldn't get a push about it.
          targets = hods.map((h) => h.employeeId).filter((id) => String(id) !== String(empId));
        }

        if (targets.length === 0) return;
        await sendPush(targets, {
          title: 'New leave request',
          body: `${emp.employeeName} requested ${days} day(s) of ${labelForId(leaveId)}.`,
          data: { type: 'LEAVE_REQUEST', requestId: String(inserted.srno) },
        });
      } catch (e) {
        console.error('[push] failed to notify approver of new leave request:', e.message);
      }
    })();
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not submit leave request.' });
  }
});

// PATCH /api/leave-requests/:id/withdraw
router.patch('/leave-requests/:id/withdraw', requireAuth(['EMPLOYEE', 'HOD', 'MD']), async (req, res) => {
  const { id } = req.params;
  const empId = req.auth.empId;
  try {
    const result = await datta26.withdrawApplication(id, empId);
    if (result.rowsAffected === 0) return res.status(400).json({ ok: false, error: 'Only pending requests can be withdrawn.' });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not withdraw request.' });
  }
});

module.exports = { router, mapRequestRow };
