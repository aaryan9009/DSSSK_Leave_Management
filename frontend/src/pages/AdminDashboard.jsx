import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Navbar from "../components/Navbar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { LEAVE_POLICY, getAllLeaveRequests } from "../services/api.js";
import { IconInbox, IconCalendar } from "../components/Icons.jsx";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";

import { Capacitor } from "@capacitor/core";
import { Printer } from "@capgo/capacitor-printer";

// HR Admin is now READ-ONLY: it only ever sees leave requests that have
// already been APPROVED by the respective department HOD (the backend
// already filters the /admin/leave-requests endpoints to APPROVED-only).
// Approve/reject authority now lives on each HOD's own dashboard, scoped
// to their department — see HodDashboard.jsx.
const initials = (name = "") =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function dayTypeLabel(t, r) {
  if (r.dayType !== "HALF") return t("common.fullDay");
  const half =
    r.halfType === "SECOND" ? t("common.secondHalf") : t("common.firstHalf");
  return `${t("common.halfDay")} (${half})`;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const dateInputRef = useRef(null);

<<<<<<< HEAD
  const inFlight = useRef(false);
  const load = useCallback(async (showLoading = false) => {
    // See the matching comment in HodDashboard.jsx: skip a poll tick if the
    // previous one hasn't finished yet, so a slow response can't cause
    // overlapping requests to pile up and exhaust the Oracle pool.
    if (inFlight.current) return;
    inFlight.current = true;
=======
  const load = useCallback(async (showLoading = false) => {
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    if (showLoading) {
      setLoading(true);
    }

    try {
      const reqs = await getAllLeaveRequests();

      setRequests(reqs);
    } catch (error) {
      console.error("Failed to load admin leave history:", error);
    } finally {
      setLoading(false);
<<<<<<< HEAD
      inFlight.current = false;
=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
    }
  }, []);

  // Initial load ONLY
  useEffect(() => {
    load(true);
  }, [load]);

<<<<<<< HEAD
  // Background refresh — does NOT show skeleton/loading. Every 15 seconds
  // (was 5s — too aggressive; see the matching comment in
  // HodDashboard.jsx).
=======
  // Background refresh — does NOT show skeleton/loading
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        load(false);
      }
<<<<<<< HEAD
    }, 15000);
=======
    }, 5000);
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9

    return () => clearInterval(interval);
  }, [load]);

  // Refresh when returning to the app/window
  useEffect(() => {
    const handleFocus = () => {
      load(false);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [load]);

  const dateRequests = useMemo(
    () =>
      selectedDate
        ? requests.filter(
            (r) => selectedDate >= r.startDate && selectedDate <= r.endDate,
          )
        : [],
    [requests, selectedDate],
  );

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
          Leave History Report (Approved by HODs)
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
          Total Employees On Leave: ${dateRequests.length}
        </div>
      </body>
    </html>
  `;

  try {
    if (Capacitor.isNativePlatform()) {
      // Android / iOS native print dialog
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
    console.error("Print failed:", error);
  }
};

  const openDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === "function") el.showPicker();
    else el.focus();
  };

  const listToShow = selectedDate ? dateRequests : requests;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-area">
        <div className="container">
          <div className="page-header anim-fade-up">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <h1>{t("adminDashboard.title")}</h1>
                <p>{t("adminDashboard.subtitle")}</p>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate("/admin/reset-password")}
                >
                  {t("navbar.resetPassword")}
                </button>
              </div>
            </div>
          </div>

          <div
            className="rings-grid stagger"
            style={{
              gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
            }}
          >
            <StatCard
              label={t("adminDashboard.totalApprovedLeaves")}
              value={requests.length}
              tone="ok"
            />
          </div>

          <div className="section-title">
            <h2>
              {selectedDate
                ? t("adminDashboard.leaveHistoryOn", {
                    date: formatDate(selectedDate),
                  })
                : t("adminDashboard.approvedLeaveHistory")}
            </h2>
            <div className="row" style={{ gap: 8 }}>
              <span className="count-chip">
                {listToShow.length} {t("common.shown")}
              </span>
              <div className="date-picker-wrap">
                <button
                  type="button"
                  className="icon-btn"
                  title={t("common.pickDate")}
                  onClick={openDatePicker}
                >
                  <IconCalendar width={17} height={17} />
                </button>
                <input
                  ref={dateInputRef}
                  type="date"
                  className="date-picker-hidden-input"
                  value={selectedDate || ""}
                  onChange={(e) => setSelectedDate(e.target.value || null)}
                  aria-label={t("common.selectDateAria")}
                />
              </div>
              {selectedDate && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedDate(null)}
                >
                  {t("common.clear")}
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handlePrint}
              disabled={!selectedDate}
            >
              {t("common.print")}
            </button>
          </div>

          {loading ? (
            <div className="stack" style={{ gap: 12 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 120 }} />
              ))}
            </div>
          ) : listToShow.length === 0 ? (
            <div className="card empty-state">
              <IconInbox />
              <h4>
                {selectedDate
                  ? t("adminDashboard.noRecordsOnDate")
                  : t("adminDashboard.noApprovedYet")}
              </h4>
              <p>
                {selectedDate
                  ? t("adminDashboard.tryDifferentDate")
                  : t("adminDashboard.approvedShowUpHere")}
              </p>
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
                          {r.empName}{" "}
                          <span
                            style={{ color: "var(--ink-300)", fontWeight: 500 }}
                          >
                            · {r.empId}
                          </span>
                        </div>
                        <div className="ec-sub">{r.department}</div>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>

                  <div className="hi-dates">
                    <strong style={{ color: "var(--cane-900)" }}>
                      {LEAVE_POLICY[r.leaveType]
                        ? t(`leaveTypes.${r.leaveType}`)
                        : r.leaveType || t("hodDashboard.unknownLeave")}
                    </strong>{" "}
                    · {dayTypeLabel(t, r)} · {r.days}{" "}
                    {r.days !== 1 ? t("common.days") : t("common.day")}
                    <br />
                    {r.startDate === r.endDate
                      ? formatDate(r.startDate)
                      : `${formatDate(r.startDate)} – ${formatDate(r.endDate)}`}
                    &nbsp;·&nbsp;{t("common.applied")}{" "}
                    {formatDateTime(r.appliedOn)}
                  </div>
                  <div className="hi-reason">{r.reason}</div>

                  <div className="hi-meta-row">
                    <span>
                      {r.actionBy
                        ? t("adminDashboard.approvedByHod", {
                            name: r.actionBy,
                            date: formatDateTime(r.actionOn),
                          })
                        : ""}
                    </span>
                    {r.remarks && (
                      <span>
                        {t("common.note")}: {r.remarks}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const toneColor = {
    warn: "var(--warn-600)",
    ok: "var(--ok-600)",
    danger: "var(--danger-600)",
    info: "var(--info-600)",
  }[tone];
  return (
    <div className="card" style={{ padding: "18px 16px" }}>
      <div
        style={{
          fontSize: 26,
          fontWeight: 800,
          fontFamily: "var(--font-display)",
          color: toneColor,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 12.5,
          color: "var(--ink-500)",
          fontWeight: 600,
          marginTop: 4,
        }}
      >
        {label}
      </div>
    </div>
  );
}
