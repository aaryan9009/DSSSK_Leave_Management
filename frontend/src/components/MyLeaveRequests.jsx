<<<<<<< HEAD
import { useEffect, useState, useCallback, useRef } from 'react';
=======
import { useEffect, useState, useCallback } from 'react';
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
import StatusBadge from './StatusBadge.jsx';
import LeaveBalanceRing from './LeaveBalanceRing.jsx';
import { getMyLeaveRequests, cancelMyLeaveRequest, getLeaveBalances, LEAVE_POLICY } from '../services/api.js';
import { IconInbox, IconX, IconClock } from './Icons.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const TABS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
const TAB_KEYS = { ALL: 'common.all', PENDING: 'common.pending', APPROVED: 'common.approved', REJECTED: 'common.rejected', CANCELLED: 'common.cancelled' };

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Full Day / Half Day (First Half) / Half Day (Second Half) — translated.
function dayTypeLabel(t, r) {
  if (r.dayType !== 'HALF') return t('common.fullDay');
  const half = r.halfType === 'SECOND' ? t('common.secondHalf') : t('common.firstHalf');
  return `${t('common.halfDay')} (${half})`;
}

// Shows the signed-in person's OWN leave request history — same shape as
// EmployeeDashboard's "My Leave History" section — but reusable for an HOD
// or MD, whose own requests no longer show up in their approval list (an
// HOD's leave is approved by the MD, and the MD's own leave doesn't belong
// in "requests I need to approve" either — see hodRoutes.js/mdRoutes.js on
// the backend). Without this, an HOD/MD would have no way to see whether
// their own request is still pending, approved, rejected or cancelled.
//
// showBalances (optional): also renders the PL/SL/CL remaining-leave rings
// above the tabs, exactly like EmployeeDashboard's "Leave Balance" section —
// so switching PENDING/APPROVED/REJECTED here updates alongside the same
// remaining-count rings an employee sees, not just a bare list.
export default function MyLeaveRequests({ empId, title, subtitle, showBalances = false }) {
  const { t } = useLanguage();
  const resolvedTitle = title || t('myLeaveRequests.title');
  const [requests, setRequests] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL');
  const [toast, setToast] = useState(null);

<<<<<<< HEAD
  const inFlight = useRef(false);
  const load = useCallback(async () => {
    // See the matching comment in HodDashboard.jsx: skip a poll tick if the
    // previous one hasn't finished yet. This component is also nested
    // inside the HOD/MD dashboards (their "My Requests" tab), so without
    // this guard it adds its own overlapping polling on top of theirs.
    if (inFlight.current) return;
    inFlight.current = true;
=======
  const load = useCallback(async () => {
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    try {
      const [reqs, bal] = await Promise.all([
        getMyLeaveRequests(empId),
        showBalances ? getLeaveBalances(empId) : Promise.resolve(null),
      ]);
      setRequests(reqs);
      if (showBalances) setBalances(bal);
    } catch (error) {
      console.error('Failed to load my leave requests:', error);
    } finally {
      setLoading(false);
<<<<<<< HEAD
      inFlight.current = false;
=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    }
  }, [empId, showBalances]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') load();
<<<<<<< HEAD
    }, 15000);
=======
    }, 10000);
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    return () => clearInterval(interval);
  }, [load]);

  const handleCancel = async (requestId) => {
    const res = await cancelMyLeaveRequest(requestId, empId);
    if (res.ok) {
      setToast({ type: 'ok', msg: t('myLeaveRequests.withdrawn') });
      load();
    } else {
      setToast({ type: 'err', msg: res.error });
    }
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = tab === 'ALL' ? requests : requests.filter((r) => r.status === tab);

  return (
    <div style={{ marginTop: 8 }}>
      {showBalances && (
        <>
          <div className="section-title">
            <h2>{t('employeeDashboard.leaveBalance')}</h2>
          </div>
          <div className="rings-grid">
            {loading || !balances
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 190, borderRadius: 14 }} />
                ))
              : Object.keys(LEAVE_POLICY).map((key) => (
                  <LeaveBalanceRing
                    key={key}
                    label={t(`leaveTypes.${key}`)}
                    color={LEAVE_POLICY[key].color}
                    total={balances?.[key]?.total || 0}
                    used={balances?.[key]?.used || 0}
                    remaining={balances?.[key]?.remaining || 0}
                  />
                ))}
          </div>
        </>
      )}

      <div className="section-title">
        <h2>{resolvedTitle}</h2>
        <span className="count-chip">{requests.length} {t('common.total')}</span>
      </div>
      {subtitle && <p style={{ color: 'var(--ink-500)', fontSize: 13.5, marginTop: -10, marginBottom: 14 }}>{subtitle}</p>}

      <div className="filter-tabs">
        {TABS.map((tabKey) => (
          <button key={tabKey} className={tab === tabKey ? 'active' : ''} onClick={() => setTab(tabKey)}>
            {t(TAB_KEYS[tabKey])}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="stack" style={{ gap: 12 }}>
          {Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 90 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <IconInbox />
          <h4>{t('myLeaveRequests.noRequestsTitle')}</h4>
          <p>{t('myLeaveRequests.noRequestsBody')}</p>
        </div>
      ) : (
        <div className="history-list stagger">
          {filtered.map((r) => (
            <div className="card history-item" key={r.requestId}>
              <div className="hi-top">
                <div>
                  <div className="hi-type">
                    {t(`leaveTypes.${r.leaveType}`)} · {dayTypeLabel(t, r)}
                  </div>
                  <div className="hi-dates">
                    {r.startDate === r.endDate
                      ? formatDate(r.startDate)
                      : `${formatDate(r.startDate)} – ${formatDate(r.endDate)}`}
                    &nbsp;·&nbsp;{r.days} {r.days !== 1 ? t('common.days') : t('common.day')}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="hi-reason">{r.reason}</div>
              <div className="hi-meta-row">
                <span>
                  <IconClock width={12} height={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {t('common.applied')} {formatDate(r.appliedOn)}
                </span>
                {r.status === 'PENDING' && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleCancel(r.requestId)}>
                    <IconX width={13} height={13} /> {t('myLeaveRequests.withdraw')}
                  </button>
                )}
                {r.remarks && r.status !== 'PENDING' && <span>{t('common.note')}: {r.remarks}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
