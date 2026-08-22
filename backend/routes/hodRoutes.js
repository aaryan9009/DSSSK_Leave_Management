const express = require('express');
const { requireAuth } = require('../middleware/auth');
const datta = require('../db/datta');
const datta26 = require('../db/datta26');
const { mapRequestRow } = require('./leaveRoutes');
const { sendPush } = require('../services/push');

const router = express.Router();

// Loads every employee in the HOD's department (scoped by the stable
// DEPT_CODE, not the display name) and returns them keyed by employee code,
// plus the plain list.
async function loadDeptEmployees(deptCode) {
  const emps = await datta.getActiveEmployeesByDept(deptCode);
  const byId = Object.fromEntries(emps.map((e) => [e.employeeId, e]));
  return { emps, byId };
}

// The HOD's own leave requests (and any other HOD's, if a department ever
// had more than one) are approved by the Managing Director, not by the HOD
// dashboard itself — see mdRoutes.js and the note in leaveRoutes.js. So the
// "requests to approve" list here is scoped to the HOD's regular (non-HOD)
// department employees only.
function approvableDeptEmployees(emps) {
  return emps.filter((e) => !e.isHod);
}

// GET /api/hod/leave-requests  (only requests from employees in the HOD's own department)
router.get('/leave-requests', requireAuth('HOD'), async (req, res) => {
  const { deptCode, department } = req.auth;
  try {
    const { emps: allEmps, byId } = await loadDeptEmployees(deptCode);
    const emps = approvableDeptEmployees(allEmps);
    const apps = await datta26.getApplicationsForEmployees(emps.map((e) => e.employeeId));
    res.json(apps.map((app) => ({
      ...mapRequestRow(app),
      empId: app.empId,
      empName: byId[app.empId]?.employeeName || app.empId,
      department,
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load leave requests.' });
  }
});

// GET /api/hod/leave-requests/by-date?date=YYYY-MM-DD  (own department only)
router.get('/leave-requests/by-date', requireAuth('HOD'), async (req, res) => {
  const { deptCode, department } = req.auth;
  const { date } = req.query;
  if (!date) return res.status(400).json({ ok: false, error: 'date query param is required.' });
  try {
    const { emps: allEmps, byId } = await loadDeptEmployees(deptCode);
    const emps = approvableDeptEmployees(allEmps);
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
      department,
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load day-wise leave records.' });
  }
});

// PATCH /api/hod/leave-requests/:id  { action: 'APPROVED' | 'REJECTED' | 'CANCELLED', remarks }
// Restricted to requests raised by employees within the HOD's own department.
router.patch('/leave-requests/:id', requireAuth('HOD'), async (req, res) => {
  const { id } = req.params;
  const { deptCode, hodId } = req.auth;
  const { action } = req.body;
  if (!['APPROVED', 'CANCELLED', 'REJECTED'].includes(action)) {
    return res.status(400).json({ ok: false, error: 'Invalid action.' });
  }
  try {
    const app = await datta26.getApplicationById(id);
    if (!app) return res.status(404).json({ ok: false, error: 'Request not found.' });

    const emp = await datta.getEmployeeByCode(app.empId);
    // deptCode from the JWT is always a string (see tokenForEmployee), but
    // emp.deptCode comes straight from the Oracle row and may be a number —
    // compare as strings so a matching department isn't rejected.
    if (!emp || String(emp.deptCode) !== String(deptCode)) {
      return res.status(403).json({ ok: false, error: 'You can only act on requests from your own department.' });
    }
    if (emp.isHod) {
      return res.status(403).json({ ok: false, error: 'HOD leave requests are approved by the Managing Director.' });
    }

    await datta26.actOnApplication(id, action, hodId);
    res.json({ ok: true });

    // Notify the employee whose request this was — fire-and-forget, after
    // the response has gone out (see the matching note in leaveRoutes.js).
    // Only APPROVED/REJECTED are meaningful to push; a CANCELLED action here
    // is the HOD withdrawing it on the employee's behalf and isn't part of
    // the requested "approve/reject" notification.
    if (action === 'APPROVED' || action === 'REJECTED') {
      (async () => {
        try {
          await sendPush(app.empId, {
            title: action === 'APPROVED' ? 'Leave request approved' : 'Leave request rejected',
            body: action === 'APPROVED'
              ? 'Your leave request has been approved.'
              : 'Your leave request has been rejected.',
            data: { type: 'LEAVE_DECISION', requestId: String(id), action },
          });
        } catch (e) {
          console.error('[push] failed to notify employee of leave decision:', e.message);
        }
      })();
    }
  } catch (e) {
    if (e.message === 'NOT_FOUND') return res.status(404).json({ ok: false, error: 'Request not found.' });
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not update leave request.' });
  }
});

// GET /api/hod/employees/summary  (own department only)
router.get('/employees/summary', requireAuth('HOD'), async (req, res) => {
  const { deptCode } = req.auth;
  try {
    const { emps } = await loadDeptEmployees(deptCode);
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
    res.status(500).json({ ok: false, error: 'Could not load employee summary.' });
  }
});

module.exports = router;
