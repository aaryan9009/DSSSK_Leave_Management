import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import MyLeaveRequests from '../components/MyLeaveRequests.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { getMdLeaveRequests, mdActionLeaveRequest } from '../services/api.js';
import { IconCheck, IconX, IconInbox, IconCalendar, IconPlus } from '../components/Icons.jsx';

import { Capacitor } from "@capacitor/core";
import { Printer } from "@capgo/capacitor-printer";

const TABS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
const TAB_KEYS = { ALL: 'common.all', PENDING: 'common.pending', APPROVED: 'common.approved', REJECTED: 'common.rejected', CANCELLED: 'common.cancelled' };
const initials = (name = '') => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function dayTypeLabel(t, r) {
  if (r.dayType !== 'HALF') return t('common.fullDay');
  const half = r.halfType === 'SECOND' ? t('common.secondHalf') : t('common.firstHalf');
  return `${t('common.halfDay')} (${half})`;
}
const KNOWN_LEAVE_TYPE_IDS = [1, 2, 3];
function leaveTypeLabel(t, id) {
  return KNOWN_LEAVE_TYPE_IDS.includes(Number(id)) ? t(`leaveTypes.${Number(id)}`) : t('hodDashboard.unknownLeave');
}

export default function MdDashboard() {
  const { session } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('PENDING');
  const [selectedDate, setSelectedDate] = useState(null);
  const [remarksDraft, setRemarksDraft] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  const [view, setView] = useState('APPROVALS'); // 'APPROVALS' | 'MINE'
  const dateInputRef = useRef(null);

<<<<<<< HEAD
  const inFlight = useRef(false);
  const load = useCallback(async () => {
    // See the matching comment in HodDashboard.jsx: skip a poll tick if the
    // previous one hasn't finished yet, so a slow response can't cause
    // overlapping requests to pile up and exhaust the Oracle pool.
    if (inFlight.current) return;
    inFlight.current = true;
=======
  const load = useCallback(async () => {
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    try {
      const all = await getMdLeaveRequests();
      if (Array.isArray(all)) {
        setRequests(all);
        setLoadError('');
      } else {
        // getMdLeaveRequests() swallows errors and returns [] on failure —
        // this branch only fires if the shape ever changes, but keep it
        // defensive so a bad response doesn't just look like "no requests".
        setRequests([]);
        setLoadError(t('mdDashboard.loadError'));
      }
    } catch (error) {
      console.error('Failed to load MD leave requests:', error);
      setLoadError(t('mdDashboard.loadError'));
    } finally {
      setLoading(false);
<<<<<<< HEAD
      inFlight.current = false;
=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    }
  }, [t]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        load();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [load]);

  useEffect(() => { load(); }, [load]);
<<<<<<< HEAD
  // Refresh every 15 seconds (was 5s — see the matching comment in
  // HodDashboard.jsx for why that was too aggressive).
=======
  // Automatically refresh dashboard every 5 seconds
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        load();
      }
<<<<<<< HEAD
    }, 15000);
=======
    }, 5000);
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9

    return () => clearInterval(interval);
  }, [load]);

  const handlePrint = async () => {
  if (!selectedDate) return;

  const rows = dateRequests
    .map(
      (r) => `
        <tr>
          <td>${r.empId ?? ""}</td>
          <td>${r.empName ?? ""}</td>
          <td>${r.department ?? ""}</td>
        </tr>
      `,
    )
    .join("");

  const printHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Leave History Report</title>

        <style>
          @page {
            size: A4 portrait;
            margin: 15mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            color: #000;
            background: #fff;
          }

          h2 {
            text-align: center;
            margin-bottom: 5px;
          }

          h3 {
            text-align: center;
            margin-top: 5px;
            margin-bottom: 15px;
          }

          .date {
            text-align: center;
            margin-bottom: 20px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th,
          td {
            border: 1px solid #000;
            padding: 8px;
            text-align: left;
          }

          th {
            background: #f2f2f2;
          }

          .footer {
            margin-top: 15px;
            font-weight: bold;
          }
        </style>
      </head>

      <body>
        <h2>Shree Datta SSSK</h2>

        <h3>
          Managing Director — Leave History Report
        </h3>

        <div class="date">
          Leave Date: ${selectedDate}
        </div>

        <table>
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Employee Name</th>
              <th>Department</th>
            </tr>
          </thead>

          <tbody>
            ${rows}
          </tbody>
        </table>

        <div class="footer">
          Total On Leave: ${dateRequests.length}
        </div>
      </body>
    </html>
  `;

  try {
    if (Capacitor.isNativePlatform()) {
      // Android native print dialog
      await Printer.printHtml({
        html: printHtml,
        name: `Leave History - ${selectedDate}`,
      });
    } else {
      // Normal browser printing
      const printWindow = window.open("", "_blank");

      if (!printWindow) {
        alert("Please allow pop-ups to print this report.");
        return;
      }

      printWindow.document.open();
      printWindow.document.write(printHtml);
      printWindow.document.close();

      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
    }
  } catch (error) {
    console.error("MD print failed:", error);
  }
};

  const stats = useMemo(() => ({
    pending: requests.filter((r) => r.status === 'PENDING').length,
    approved: requests.filter((r) => r.status === 'APPROVED').length,
    cancelled: requests.filter((r) => r.status === 'CANCELLED' || r.status === 'REJECTED').length,
    total: requests.length,
  }), [requests]);

  const filtered = tab === 'ALL' ? requests : requests.filter((r) => r.status === tab);

  // Leave history is a record of who WAS on leave, so it only ever shows
  // already-approved requests — pending/rejected/cancelled ones don't belong
  // in a history report.
  const dateRequests = useMemo(
    () => (selectedDate
      ? requests.filter((r) => r.status === 'APPROVED' && selectedDate >= r.startDate && selectedDate <= r.endDate)
      : []),
    [requests, selectedDate],
  );

  const handleAction = async (requestId, action) => {
    setBusyId(requestId + action);
    const res = await mdActionLeaveRequest(requestId, action, remarksDraft[requestId] || '');
    setBusyId(null);
    if (res.ok) {
      setToast({
        type: 'ok',
        msg: action === 'APPROVED'
          ? t('hodDashboard.requestApproved')
          : action === 'REJECTED'
            ? t('hodDashboard.requestRejected')
            : t('hodDashboard.leaveCancelled')
      });

      // Immediately reload dashboard data
      await load();
    } else {
      setToast({ type: 'err', msg: res.error });
    }
    setTimeout(() => setToast(null), 2600);
  };

  const openDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') el.showPicker();
    else el.focus();
  };

  const renderActions = (r) => {
    if (r.status === 'PENDING') {
      return (
        <>
          <input
            className="input" placeholder={t('hodDashboard.remarkPlaceholder')}
            value={remarksDraft[r.requestId] || ''}
            onChange={(e) => setRemarksDraft((p) => ({ ...p, [r.requestId]: e.target.value }))}
          />
          <div className="admin-actions">
            <button className="btn btn-primary btn-sm" disabled={busyId === r.requestId + 'APPROVED'} onClick={() => handleAction(r.requestId, 'APPROVED')}>
              {busyId === r.requestId + 'APPROVED' ? <span className="spinner" /> : <IconCheck width={14} height={14} />} {t('hodDashboard.approve')}
            </button>
            <button className="btn btn-danger btn-sm" disabled={busyId === r.requestId + 'REJECTED'} onClick={() => handleAction(r.requestId, 'REJECTED')}>
              {busyId === r.requestId + 'REJECTED' ? <span className="spinner" /> : <IconX width={14} height={14} />} {t('hodDashboard.reject')}
            </button>
          </div>
        </>
      );
    }
    if (r.status === 'APPROVED') {
      return (
        <div className="hi-meta-row">
          <span>{r.actionBy ? t('hodDashboard.approvedBy', { name: r.actionBy, date: formatDateTime(r.actionOn) }) : ''}</span>
          <button className="btn btn-danger btn-sm" disabled={busyId === r.requestId + 'CANCELLED'} onClick={() => handleAction(r.requestId, 'CANCELLED')}>
            {busyId === r.requestId + 'CANCELLED' ? <span className="spinner" /> : <IconX width={14} height={14} />} {t('hodDashboard.cancelLeave')}
          </button>
        </div>
      );
    }
    return (
      <div className="hi-meta-row">
        <span>{r.actionBy ? t('hodDashboard.actionedBy', { name: r.actionBy, date: formatDateTime(r.actionOn) }) : ''}</span>
        {r.remarks && <span>{t('common.note')}: {r.remarks}</span>}
      </div>
    );
  };

  const listToShow = selectedDate ? dateRequests : filtered;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-area">
        <div className="container">
          <div className="page-header anim-fade-up" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1>{t('mdDashboard.title')}</h1>
              <p>{t('mdDashboard.subtitle')}</p>
            </div>
            <div className="filter-tabs" style={{ marginBottom: 4 }}>
            <button className={view === 'APPROVALS' ? 'active' : ''} onClick={() => setView('APPROVALS')}>
              {t('hodDashboard.requestsToApprove')}
            </button>
            <button className={view === 'MINE' ? 'active' : ''} onClick={() => setView('MINE')}>
              {t('hodDashboard.myLeaveRequests')}
            </button>
          </div>
          </div>

          {loadError && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              {loadError}
            </div>
          )}

          {view === 'APPROVALS' && (
            <div className="rings-grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
              <StatCard label={t('hodDashboard.pendingRequests')} value={stats.pending} tone="warn" />
              <StatCard label={t('hodDashboard.approved')} value={stats.approved} tone="ok" />
              <StatCard label={t('hodDashboard.cancelledRejected')} value={stats.cancelled} tone="danger" />
              <StatCard label={t('hodDashboard.totalRequests')} value={stats.total} tone="info" />
            </div>
          )}

          

          {view === 'MINE' ? (
            <MyLeaveRequests
              empId={session?.user?.mdId || session?.user?.empId}
              title={t('hodDashboard.myLeaveRequests')}
              subtitle={t('mdDashboard.mineSubtitle')}
              showBalances
            />
          ) : (
          <>
          <div className="section-title">
            <h2>{selectedDate ? t('hodDashboard.leaveHistoryOn', { date: formatDate(selectedDate) }) : t('hodDashboard.leaveRequests')}</h2>
            <div className="row" style={{ gap: 8 }}>
              <span className="count-chip">{listToShow.length} {t('common.shown')}</span>
              <div className="date-picker-wrap">
                <button type="button" className="icon-btn" title={t('common.pickDate')} onClick={openDatePicker}>
                  <IconCalendar width={17} height={17} />
                </button>
                <input
                  ref={dateInputRef}
                  type="date"
                  className="date-picker-hidden-input"
                  value={selectedDate || ''}
                  onChange={(e) => setSelectedDate(e.target.value || null)}
                  aria-label={t('common.selectDateAria')}
                />
              </div>
              {selectedDate && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedDate(null)}>
                  {t('common.clear')}
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handlePrint}
              disabled={!selectedDate}
            >
              {t('common.print')}
            </button>
          </div>

          {!selectedDate && (
            <div className="filter-tabs">
              {TABS.map((tabKey) => (
                <button key={tabKey} className={tab === tabKey ? 'active' : ''} onClick={() => setTab(tabKey)}>
                  {t(TAB_KEYS[tabKey])}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="stack" style={{ gap: 12 }}>
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
            </div>
          ) : listToShow.length === 0 ? (
            <div className="card empty-state">
              <IconInbox />
              <h4>{selectedDate ? t('hodDashboard.noRecordsOnDate') : t('hodDashboard.noRequestsInFilter')}</h4>
              <p>{selectedDate ? t('hodDashboard.tryDifferentDate') : t('hodDashboard.trySwitchTab')}</p>
            </div>
          ) : (
            <div className="history-list stagger">
              {listToShow.map((r) => (
                <div className="card history-item" key={r.requestId}>
                  <div className="hi-top">
                    <div className="emp-cell">
                      <div className="avatar">{initials(r.empName)}</div>
                      <div>
                        <div className="ec-name">
                          {r.empName} <span style={{ color: 'var(--ink-300)', fontWeight: 500 }}>· {r.empId}</span>
                          {String(r.empId) === String(session?.user?.mdId) && (
                            <span className="badge" style={{ marginLeft: 6 }}>{t('mdDashboard.you')}</span>
                          )}
                        </div>
                        <div className="ec-sub">{r.department || t('hodDashboard.headOfDepartment')}</div>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>

                  <div className="hi-dates">
                    <strong style={{ color: 'var(--cane-900)' }}>
                      {leaveTypeLabel(t, r.leaveType)}
                    </strong>
                    {' · '}
                    {dayTypeLabel(t, r)}
                    {' · '}
                    {r.days} {r.days !== 1 ? t('common.days') : t('common.day')}
                    <br />
                    {r.startDate === r.endDate
                      ? formatDate(r.startDate)
                      : `${formatDate(r.startDate)} – ${formatDate(r.endDate)}`}
                    &nbsp;·&nbsp;{t('common.applied')} {formatDateTime(r.appliedOn)}
                  </div>

                  <div className="hi-reason">{r.reason}</div>

                  {renderActions(r)}
                </div>
              ))}
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const toneColor = { warn: 'var(--warn-600)', ok: 'var(--ok-600)', danger: 'var(--danger-600)', info: 'var(--info-600)' }[tone];
  return (
    <div className="card" style={{ padding: '18px 16px' }}>
      <div style={{ fontSize: 26, fontWeight: 800, fontFamily: 'var(--font-display)', color: toneColor }}>{value}</div>
      <div style={{ fontSize: 12.5, color: 'var(--ink-500)', fontWeight: 600, marginTop: 4 }}>{label}</div>
    </div>
  );
}
