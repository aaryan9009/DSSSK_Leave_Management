const express = require('express');
const { requireAuth } = require('../middleware/auth');
const datta = require('../db/datta');
const datta26 = require('../db/datta26');
const { keyForId } = require('../config/leaveTypes');
const { mapRequestRow } = require('./leaveRoutes');

const router = express.Router();

// GET /api/admin/leave-requests  (READ-ONLY leave history — only requests already
// approved by the respective department HOD. HR admin has no approve/reject authority
// any more; that decision belongs to each department's HOD.)
router.get('/leave-requests', requireAuth('ADMIN'), async (req, res) => {
  try {
    const [apps, emps] = await Promise.all([
      datta26.getAllApprovedApplications(),
      datta.getActiveEmployees(),
    ]);
    const byId = Object.fromEntries(emps.map((e) => [e.employeeId, e]));
    res.json(apps.map((app) => ({
      ...mapRequestRow(app),
      empId: app.empId,
      empName: byId[app.empId]?.employeeName || app.empId,
      department: byId[app.empId]?.department || null,
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load leave requests.' });
  }
});

// GET /api/admin/leave-requests/by-date?date=YYYY-MM-DD  (approved leaves only)
router.get('/leave-requests/by-date', requireAuth('ADMIN'), async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ ok: false, error: 'date query param is required.' });
  try {
    const [apps, emps] = await Promise.all([
      datta26.getAllApprovedApplications(),
      datta.getActiveEmployees(),
    ]);
    const byId = Object.fromEntries(emps.map((e) => [e.employeeId, e]));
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
      department: byId[app.empId]?.department || null,
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Could not load day-wise leave records.' });
  }
});

// NOTE: HR Admin no longer has approve/reject authority over leave requests.
// That PATCH endpoint lives at /api/hod/leave-requests/:id and is scoped
// to each HOD's own department. Intentionally not exposed here.

// GET /api/admin/employees/summary
router.get('/employees/summary', requireAuth('ADMIN'), async (req, res) => {
  try {
    const emps = await datta.getActiveEmployees();
    const balances = await datta26.getLeaveBalancesForDept(emps.map((e) => e.employeeId));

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
