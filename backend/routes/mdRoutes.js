// ============================================================================
// Managing Director dashboard — mirrors hodRoutes.js, but instead of being
// scoped to one department, it's scoped to:
//   - every HOD's own leave requests (across all departments), since an
//     HOD's leave is approved by the MD, not by the HOD dashboard itself
//     (see hodRoutes.js), and
//   - the MD's own leave requests, since there's no one above the MD —
//     "MD leave request to himself".
// ============================================================================
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const datta = require('../db/datta');
const datta26 = require('../db/datta26');
const { mapRequestRow } = require('./leaveRoutes');
const { sendPush } = require('../services/push');

const router = express.Router();

// Every HOD (any department) plus the MD themself — this is the full set of
// people whose leave the MD dashboard shows and can act on.
async function loadApprovableEmployees(mdId) {
  const allEmps = await datta.getActiveEmployees();
  const byId = Object.fromEntries(allEmps.map((e) => [e.employeeId, e]));
  const emps = allEmps.filter((e) => e.isHod || String(e.employeeId) === String(mdId));
  return { emps, byId };
}

// GET /api/md/leave-requests  (every HOD's requests, plus the MD's own)
router.get('/leave-requests', requireAuth('MD'), async (req, res) => {
  const { mdId } = req.auth;
  try {
    const { emps, byId } = await loadApprovableEmployees(mdId);
    console.log(
      '[md] mdId =', mdId,
      '| approvable employees (HODs + self) =', emps.map((e) => `${e.employeeId}${e.isHod ? '(HOD)' : ''}`),
    );
    const apps = await datta26.getApplicationsForEmployees(emps.map((e) => e.employeeId));
    console.log('[md] applications found =', apps.length, apps.map((a) => `${a.empId}:${a.status}`));
    res.json(apps.map((app) => ({
      ...mapRequestRow(app),
      empId: app.empId,
      empName: byId[app.empId]?.employeeName || app.empId,
      department: byId[app.empId]?.department || '',
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load leave requests.' });
  }
});

// GET /api/md/leave-requests/by-date?date=YYYY-MM-DD
router.get('/leave-requests/by-date', requireAuth('MD'), async (req, res) => {
  const { mdId } = req.auth;
  const { date } = req.query;
  if (!date) return res.status(400).json({ ok: false, error: 'date query param is required.' });
  try {
    const { emps, byId } = await loadApprovableEmployees(mdId);
    const apps = await datta26.getApplicationsForEmployees(emps.map((e) => e.employeeId));
    const target = new Date(date).toISOString().slice(0, 10);
    const filtered = apps.filter((app) => {
      const start = app.startDate ? new Date(app.startDate).toISOString().slice(0, 10) : null;
      const end = app.endDate ? new Date(app.endDate).toISOString().slice(0, 10) : null;
      return start && end && target >= start && target <= end;
    });
    res.json(filtered.map((app) => ({
      ...mapRequestRow(app),
      empId: app.empId,
      empName: byId[app.empId]?.employeeName || app.empId,
      department: byId[app.empId]?.department || '',
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load day-wise leave records.' });
  }
});

// PATCH /api/md/leave-requests/:id  { action: 'APPROVED' | 'REJECTED' | 'CANCELLED', remarks }
// Restricted to requests raised by an HOD (any department) or by the MD
// themself — anyone else's request isn't the MD's to act on.
router.patch('/leave-requests/:id', requireAuth('MD'), async (req, res) => {
  const { id } = req.params;
  const { mdId } = req.auth;
  const { action } = req.body;
  if (!['APPROVED', 'CANCELLED', 'REJECTED'].includes(action)) {
    return res.status(400).json({ ok: false, error: 'Invalid action.' });
  }
  try {
    const app = await datta26.getApplicationById(id);
    if (!app) return res.status(404).json({ ok: false, error: 'Request not found.' });

    const emp = await datta.getEmployeeByCode(app.empId);
    const isOwnRequest = String(app.empId) === String(mdId);
    if (!emp || !(emp.isHod || isOwnRequest)) {
      return res.status(403).json({ ok: false, error: 'You can only act on HOD requests or your own.' });
    }

    await datta26.actOnApplication(id, action, mdId);
    res.json({ ok: true });

    // Notify the HOD whose request this was — fire-and-forget (see the
    // matching note in leaveRoutes.js/hodRoutes.js). Not sent for the MD's
    // own request, and only APPROVED/REJECTED are meaningful to push.
    if (!isOwnRequest && (action === 'APPROVED' || action === 'REJECTED')) {
      (async () => {
        try {
          await sendPush(app.empId, {
            title: action === 'APPROVED' ? 'Leave request approved' : 'Leave request rejected',
            body: action === 'APPROVED'
              ? 'Your leave request has been approved by the Managing Director.'
              : 'Your leave request has been rejected by the Managing Director.',
            data: { type: 'LEAVE_DECISION', requestId: String(id), action },
          });
        } catch (e) {
          console.error('[push] failed to notify HOD of leave decision:', e.message);
        }
      })();
    }
  } catch (e) {
    if (e.message === 'NOT_FOUND') return res.status(404).json({ ok: false, error: 'Request not found.' });
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update leave request.' });
  }
});

// GET /api/md/employees/summary  (every HOD, plus the MD)
router.get('/employees/summary', requireAuth('MD'), async (req, res) => {
  const { mdId } = req.auth;
  try {
    const { emps } = await loadApprovableEmployees(mdId);
    const balances = await datta26.getLeaveBalancesForDept(emps.map((e) => e.employeeId));
    const { keyForId } = require('../config/leaveTypes');

    const byEmp = {};
    balances.forEach((b) => {
      byEmp[b.employeeId] = byEmp[b.employeeId] || {};
      byEmp[b.employeeId][keyForId(b.leaveId)] = {
        used: b.consumed + b.encash, total: b.ob + b.credit, remaining: b.available,
      };
    });

    res.json(emps.map((e) => ({
      empId: e.employeeId, name: e.employeeName, department: e.department, designation: e.designation,
      balances: byEmp[e.employeeId] || {},
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load HOD summary.' });
  }
});

module.exports = router;
