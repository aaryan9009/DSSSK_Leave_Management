<<<<<<< HEAD
import { useEffect, useState, useCallback, useRef } from "react";
=======
import { useEffect, useState, useCallback } from "react";
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import LeaveBalanceRing from "../components/LeaveBalanceRing.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  getLeaveBalances,
  getMyLeaveRequests,
  cancelMyLeaveRequest,
  LEAVE_POLICY,
} from "../services/api.js";
import { IconPlus, IconInbox, IconX, IconClock } from "../components/Icons.jsx";

const TABS = ["ALL", "PENDING", "APPROVED", "CANCELLED"];
const TAB_KEYS = {
  ALL: "common.all",
  PENDING: "common.pending",
  APPROVED: "common.approved",
  CANCELLED: "common.cancelled",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function dayTypeLabel(t, r) {
  if (r.dayType !== "HALF") return t("common.fullDay");
  const half =
    r.halfType === "SECOND" ? t("common.secondHalf") : t("common.firstHalf");
  return `${t("common.halfDay")} (${half})`;
}

export default function EmployeeDashboard() {
  const { session } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const empId = session.user.empId;

  const [balances, setBalances] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState("ALL");
  const [toast, setToast] = useState(null);

<<<<<<< HEAD
  const inFlight = useRef(false);
  const load = useCallback(
    async (showLoader = false) => {
      // See the matching comment in HodDashboard.jsx: skip a poll tick if
      // the previous one hasn't finished yet, so a slow response can't
      // cause overlapping requests to pile up and exhaust the Oracle pool.
      if (inFlight.current) return;
      inFlight.current = true;
=======
  const load = useCallback(
    async (showLoader = false) => {
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
      try {
        if (showLoader) {
          setLoading(true);
        }

        const [bal, reqs] = await Promise.all([
          getLeaveBalances(empId),
          getMyLeaveRequests(empId),
        ]);

        setBalances(bal);
        setRequests(reqs);
      } catch (error) {
        console.error("Employee dashboard load error:", error);
      } finally {
        setLoading(false);
<<<<<<< HEAD
        inFlight.current = false;
=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
      }
    },
    [empId],
  );

  // Initial load only
  useEffect(() => {
    load(true);
  }, [load]);

  // Refresh silently when app/window becomes active
  useEffect(() => {
    const handleFocus = () => {
      load(false);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [load]);

<<<<<<< HEAD
  // Silent background refresh, every 15 seconds (was 10s — see the
  // matching comment in HodDashboard.jsx for why the polling was too
  // aggressive across all the dashboards combined).
=======
  // Silent background refresh
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        load(false);
      }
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
      setToast({ type: "ok", msg: t("employeeDashboard.withdrawn") });
      load();
    } else {
      setToast({ type: "err", msg: res.error });
    }
    setTimeout(() => setToast(null), 3000);
  };

  const filtered =
    tab === "ALL" ? requests : requests.filter((r) => r.status === tab);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-area">
        <div className="container">
          <div className="page-header anim-fade-up">
            <h1>
              {t("employeeDashboard.welcomeBack")},{" "}
              {session.user.name.split(" ")[0]}
            </h1>
            <p>
              {session.user.designation} · {session.user.department} · {empId}
            </p>
          </div>

          <div className="section-title">
            <h2>{t("employeeDashboard.leaveBalance")}</h2>
          </div>

          <div className="rings-grid">
            {loading || !balances
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="skeleton"
                    style={{ height: 190, borderRadius: 14 }}
                  />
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

          <div className="section-title">
            <h2>{t("employeeDashboard.myLeaveHistory")}</h2>
            <span className="count-chip">
              {requests.length} {t("common.total")}
            </span>
          </div>

          <div className="filter-tabs">
            {TABS.map((tabKey) => (
              <button
                key={tabKey}
                className={tab === tabKey ? "active" : ""}
                onClick={() => setTab(tabKey)}
              >
                {t(TAB_KEYS[tabKey])}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="stack" style={{ gap: 12 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 90 }} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card empty-state">
              <IconInbox />
              <h4>{t("employeeDashboard.noRequestsTitle")}</h4>
              <p>{t("employeeDashboard.noRequestsBody")}</p>
            </div>
          ) : (
            <div className="history-list stagger">
              {filtered.map((r) => (
                <div className="card history-item" key={r.requestId}>
                  <div className="hi-top">
                    <div>
                      <div className="hi-type">
                        {LEAVE_POLICY?.[r.leaveType]
                          ? t(`leaveTypes.${r.leaveType}`)
                          : r.leaveType}{" "}
                        · {dayTypeLabel(t, r)}
                        {dayTypeLabel(t, r)}
                      </div>
                      <div className="hi-dates">
                        {r.startDate === r.endDate
                          ? formatDate(r.startDate)
                          : `${formatDate(r.startDate)} – ${formatDate(
                              r.endDate,
                            )}`}
                        &nbsp;·&nbsp;{r.days}{" "}
                        {r.days !== 1 ? t("common.days") : t("common.day")}
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="hi-reason">{r.reason}</div>
                  <div className="hi-meta-row">
                    <span>
                      <IconClock
                        width={12}
                        height={12}
                        style={{ verticalAlign: "-2px", marginRight: 4 }}
                      />
                      {t("common.applied")} {formatDate(r.appliedOn)}
                    </span>
                    {r.status === "PENDING" && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleCancel(r.requestId)}
                      >
                        <IconX width={13} height={13} />{" "}
                        {t("employeeDashboard.withdraw")}
                      </button>
                    )}
                    {r.remarks && r.status !== "PENDING" && (
                      <span>
                        {t("employeeDashboard.hrNote")}: {r.remarks}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
