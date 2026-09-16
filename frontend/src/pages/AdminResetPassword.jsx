import { useState } from "react";
import Navbar from "../components/Navbar.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  findUserById,
  resetEmployeePassword,
  resetHodPassword,
  resetMdPassword,
} from "../services/api.js";

const initials = (name = "") =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function AdminResetPassword() {
  const { t } = useLanguage();
  const [empId, setEmpId] = useState("");
  const [employee, setEmployee] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isHod = employee?.type === "HOD";
  const isMd = employee?.type === "MD";
  const idLabel = isMd ? t('profile.mdId') : isHod ? t('profile.hodId') : t('profile.employeeId');

  const searchEmployee = async () => {
    setMessage("");
    setError("");
    setEmployee(null);

    if (!empId.trim()) {
      setError(t('adminResetPassword.enterIdError'));
      return;
    }

    setLoading(true);

    const data = await findUserById(empId.trim());

    setLoading(false);

    if (!data || data.type === "ADMIN") {
      setError(t('adminResetPassword.notFound'));
      return;
    }

    setEmployee(data);
  };

  const handleReset = async () => {
    setMessage("");
    setError("");

    const id = employee?.id || empId.trim();
    const res = isMd
      ? await resetMdPassword(id)
      : isHod
      ? await resetHodPassword(id)
      : await resetEmployeePassword(id);

    if (res.ok) {
      setMessage(t('adminResetPassword.resetSuccess', { idLabel, id }));
    } else {
      setError(res.error || t('adminResetPassword.resetFailed'));
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-area">
        <div className="container">
          <div className="page-header anim-fade-up">
            <h1>{t('adminResetPassword.title')}</h1>
            <p>{t('adminResetPassword.subtitle')}</p>
          </div>

          <div
            className="card"
            style={{
              maxWidth: "700px",
              margin: "0 auto",
              padding: "24px",
            }}
          >
            <div style={{ marginBottom: "20px" }}>
              <h3 style={{ marginBottom: "6px" }}>
                {t('adminResetPassword.searchHeading')}
              </h3>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <input
                className="input"
                placeholder={t('adminResetPassword.searchPlaceholder')}
                value={empId}
                onChange={(e) =>
                  setEmpId(
                    e.target.value.toUpperCase()
                  )
                }
                style={{
                  height: "48px",
                  fontSize: "15px",
                }}
              />

              <button
                className="btn btn-primary"
                onClick={searchEmployee}
                disabled={loading}
                style={{
                  width: "160px",
                }}
              >
                {loading
                  ? t('common.searching')
                  : t('common.search')}
              </button>
            </div>

            {employee && (
              <div
                className="card"
                style={{
                  marginTop: "24px",
                  padding: "20px",
                  background: "#f8fafc",
                  border: "1px solid #e5e7eb",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "16px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      background: "#2563eb",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "700",
                      fontSize: "18px",
                    }}
                  >
                    {initials(employee.name)}
                  </div>

                  <div>
                    <h3
                      style={{
                        margin: 0,
                      }}
                    >
                      {employee.name}
                    </h3>

                    <div
                      style={{
                        color: "#64748b",
                        marginTop: "4px",
                      }}
                    >
                      {employee.id || empId}
                      {" · "}
                      <span
                        style={{
                          fontWeight: 600,
                          color: isMd ? "#6b2fb5" : isHod ? "#7c3aed" : "#2563eb",
                        }}
                      >
                        {isMd ? t('profile.roleMd') : isHod ? t('profile.roleHod') : t('adminResetPassword.employee')}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "18px",
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit,minmax(180px,1fr))",
                    gap: "12px",
                  }}
                >
                  <div>
                    <strong>{t('adminResetPassword.department')}</strong>
                    <div>{employee.department}</div>
                  </div>

                  <div>
                    <strong>{t('adminResetPassword.designation')}</strong>
                    <div>{employee.designation}</div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "24px",
                  }}
                >
                  <button
                    className="btn btn-danger"
                    onClick={handleReset}
                  >
                    {t('adminResetPassword.resetPasswordBtn')}
                  </button>
                </div>
              </div>
            )}

            {message && (
              <div
                className="alert alert-success"
                style={{
                  marginTop: "20px",
                }}
              >
                {message}
              </div>
            )}

            {error && (
              <div
                className="alert alert-error"
                style={{
                  marginTop: "20px",
                }}
              >
                {error}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
