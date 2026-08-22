import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  applyForLeave,
  getLeaveBalances,
  LEAVE_POLICY,
} from "../services/api.js";
import {
  IconChevronLeft,
  IconCheck,
  IconSparkle,
} from "../components/Icons.jsx";
import MyLeaveRequests from "../components/MyLeaveRequests.jsx";

const todayISO = new Date().toISOString().slice(0, 10);

function daysBetween(start, end) {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (e < s) return 0;
  return Math.round((e - s) / 86400000) + 1;
}

export default function ApplyLeave() {
  const { session } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isHod = session.role === "HOD";
  const isMd = session.role === "MD";
  // Apply Leave is shared across EMPLOYEE/HOD/MD (see App.jsx) — the "back to
  // dashboard" and post-submit redirect need to land on the right one, or an
  // MD who just applied for leave gets sent to the plain Employee dashboard
  // instead of back to /md.
  const homePath = isMd ? "/md" : isHod ? "/hod" : "/dashboard";
  const [balances, setBalances] = useState(null);

  const [leaveType, setLeaveType] = useState("personal");
  const [dayType, setDayType] = useState("FULL");
  // Which half of the day, only used when dayType === 'HALF'.
  // Sent to the backend as halfType: 'FIRST' | 'SECOND', which datta26.js
  // maps to DATTA26.EMPLEAVE.I_HALF = 1 (first half) / 2 (second half).
  const [halfType, setHalfType] = useState("FIRST");
  const [startDate, setStartDate] = useState(todayISO);
  const [endDate, setEndDate] = useState(todayISO);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    getLeaveBalances(session.user.empId).then(setBalances);
  }, [session.user.empId]);
  useEffect(() => {
    if (dayType === "HALF") setEndDate(startDate);
  }, [dayType, startDate]);

  const days = useMemo(
    () => (dayType === "HALF" ? 0.5 : daysBetween(startDate, endDate)),
    [dayType, startDate, endDate],
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!reason.trim()) {
      setError(t("applyLeave.reasonRequired"));
      return;
    }
    if (days <= 0) {
      setError(t("applyLeave.invalidDateRange"));
      return;
    }

    setSubmitting(true);
    const res = await applyForLeave({
      empId: session.user.empId,
      empName: session.user.name,
      department: session.user.department,
      leaveType,
      startDate,
      endDate,
      dayType,
      halfType: dayType === "HALF" ? halfType : undefined,
      reason: reason.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccess(true);
    setRefreshKey((k) => k + 1);
    setTimeout(() => navigate(homePath), 1400);
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-area">
        <div className="container" style={{ maxWidth: 680 }}>
          <button
            className="link-back"
            onClick={() => navigate(homePath)}
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <IconChevronLeft width={15} height={15} />{" "}
            {t("common.backToDashboard")}
          </button>

          <div className="page-header anim-fade-up">
            <h1>{t("applyLeave.title")}</h1>
            <p>{t("applyLeave.subtitle")}</p>
          </div>

          <form
            className="card anim-fade-up"
            style={{ padding: 24 }}
            onSubmit={handleSubmit}
          >
            {error && (
              <div className="alert alert-error">
                <IconSparkle width={16} height={16} />
                {error}
              </div>
            )}
            {success && (
              <div className="alert alert-success">
                <IconCheck width={16} height={16} />
                {t("applyLeave.successMessage")}
              </div>
            )}

            <div className="field">
              <label>{t("applyLeave.leaveType")}</label>
              <div className="leave-type-grid">
                {Object.keys(LEAVE_POLICY).map((key) => (
                  <button
                    type="button"
                    key={key}
                    className={`type-pill${leaveType === key ? " active" : ""}`}
                    onClick={() => setLeaveType(key)}
                  >
                    <div className="tp-label">{t(`leaveTypes.${key}`)}</div>
                    <div className="tp-remaining">
                      {balances
                        ? t("applyLeave.remainingOf", {
                            remaining: balances[key].remaining,
                            total: balances[key].total,
                          })
                        : "—"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>{t("applyLeave.dayType")}</label>
              <div className="daytype-toggle">
                <button
                  type="button"
                  className={dayType === "FULL" ? "active" : ""}
                  onClick={() => setDayType("FULL")}
                >
                  {t("common.fullDay")}
                </button>
                <button
                  type="button"
                  className={dayType === "HALF" ? "active" : ""}
                  onClick={() => setDayType("HALF")}
                >
                  {t("common.halfDay")}
                </button>
              </div>
            </div>

            {dayType === "HALF" && (
              <div className="field">
                <label>{t("applyLeave.whichHalf")}</label>
                <div className="daytype-toggle">
                  <button
                    type="button"
                    className={halfType === "FIRST" ? "active" : ""}
                    onClick={() => setHalfType("FIRST")}
                  >
                    {t("common.firstHalf")}
                  </button>
                  <button
                    type="button"
                    className={halfType === "SECOND" ? "active" : ""}
                    onClick={() => setHalfType("SECOND")}
                  >
                    {t("common.secondHalf")}
                  </button>
                </div>
              </div>
            )}

            <div className="date-row">
              <div className="field">
                <label htmlFor="start">{t("applyLeave.startDate")}</label>
                <input
                  id="start"
                  type="date"
                  className="input"
                  value={startDate}
                  min={todayISO}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (dayType === "FULL" && e.target.value > endDate)
                      setEndDate(e.target.value);
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="end">{t("applyLeave.endDate")}</label>
                <input
                  id="end"
                  type="date"
                  className="input"
                  value={endDate}
                  min={startDate}
                  disabled={dayType === "HALF"}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="days-preview">
              <IconSparkle width={16} height={16} />
              {days > 0
                ? t("applyLeave.coversDays", {
                    count: days,
                    plural: days !== 1 ? "s" : "",
                  })
                : t("applyLeave.selectValidDates")}
            </div>

            <div className="field">
              <label htmlFor="reason">{t("applyLeave.reason")}</label>
              <textarea
                id="reason"
                className="textarea"
                placeholder={t("applyLeave.reasonPlaceholder")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting || success}
            >
              {submitting ? (
                <span className="spinner" />
              ) : (
                <IconCheck width={16} height={16} />
              )}
              {submitting
                ? t("applyLeave.submitting")
                : t("applyLeave.submitRequest")}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
