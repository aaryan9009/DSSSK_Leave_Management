-- ============================================================================
-- Shree Datta Shetkari Sahakari Sakhar Karkhana, Shirol
-- Employee Leave Management System — local schema
-- ============================================================================
-- This app no longer owns employee, department, leave-type, leave-balance or
-- leave-application data — those now live in (and are read/written directly
-- against) the existing DATTA and DATTA26 schemas:
--
--   DATTA.EMPLOYEE_MASTER    employee master (name, dept code, designation, HOD flag)
--   DATTA.DEPARTMENT_MASTER  department code -> display name lookup
--   DATTA26.EMPMASTER        attendance employee master
--   DATTA26.LEAVEMASTER      leave types (only I_SRNO 1/2/3 — PL/SL/CL — are used)
--   DATTA26.LEAVEBAL         leave balances
--   DATTA26.EMPLEAVE         leave applications
--   DATTA26.LEAVECREDIT      leave credits
--
-- Run this file as the app's own schema owner, LEAVE_APP. It only creates
-- what genuinely still needs to be local: login credentials for employees
-- (and HODs, who are just employees with the HOD flag set), and HR admin
-- accounts. Everything else — employee identity, department names, leave
-- types, balances and applications — is read live from DATTA / DATTA26; see
-- backend/db/datta.js and backend/db/datta26.js.
--
-- The app's DB user (LEAVE_APP) additionally needs SELECT (and, for leave
-- apply/approve, INSERT/UPDATE) grants on the DATTA / DATTA26 tables above:
--   GRANT SELECT ON DATTA.EMPLOYEE_MASTER TO LEAVE_APP;
--   GRANT SELECT ON DATTA.DEPARTMENT_MASTER TO LEAVE_APP;
--   GRANT SELECT ON DATTA26.LEAVEMASTER TO LEAVE_APP;
--   GRANT SELECT, INSERT, UPDATE ON DATTA26.LEAVEBAL TO LEAVE_APP;
--   GRANT SELECT, INSERT, UPDATE ON DATTA26.EMPLEAVE TO LEAVE_APP;
--   GRANT SELECT, UPDATE ON DATTA26.LEAVECREDIT TO LEAVE_APP;
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. EMPLOYEE_CREDENTIALS  (login only — NOT a copy of employee master data)
--    Keyed by DATTA.EMPLOYEE_MASTER.EMPLOYEE_CODE. One row per employee who
--    has ever logged in; created on first login / by an admin action, not
--    synced in bulk, so there is nothing to keep in step with HR.
--    A row's owner is also an HOD login if DATTA.EMPLOYEE_MASTER.HOD = 1 for
--    that EMPLOYEE_CODE — there is no separate HOD table any more.
-- ---------------------------------------------------------------------------
CREATE TABLE employee_credentials (
  employee_code     VARCHAR2(15)   NOT NULL PRIMARY KEY,  -- = DATTA.EMPLOYEE_MASTER.EMPLOYEE_CODE
  password_hash     VARCHAR2(255)  NOT NULL,              -- bcrypt hash; default seed = hash(employee_code)
  must_change_pw    NUMBER(1)      DEFAULT 1 CHECK (must_change_pw IN (0,1)),
  created_at        TIMESTAMP      DEFAULT SYSTIMESTAMP,
  updated_at        TIMESTAMP      DEFAULT SYSTIMESTAMP
);

CREATE OR REPLACE TRIGGER trg_employee_credentials_updated
BEFORE UPDATE ON employee_credentials
FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

-- ---------------------------------------------------------------------------
-- 2. ADMIN_USERS  (HR Manager / admin logins — unrelated to employee master,
--    unchanged from the previous design)
-- ---------------------------------------------------------------------------
CREATE TABLE admin_users (
  admin_id          VARCHAR2(15)   NOT NULL PRIMARY KEY,
  username          VARCHAR2(50)   NOT NULL UNIQUE,
  password_hash     VARCHAR2(255)  NOT NULL,     -- bcrypt hash of ADMIN_DEFAULT_PASSWORD on first run
  full_name         VARCHAR2(120),
  role              VARCHAR2(20)   DEFAULT 'ADMIN',
  is_active         NUMBER(1)      DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at        TIMESTAMP      DEFAULT SYSTIMESTAMP
);

COMMIT;

-- ---------------------------------------------------------------------------
-- 2b. MD_USERS  (Managing Director designation — LEAVE_APP-owned, since
--    DATTA.EMPLOYEE_MASTER has no MD flag the way it has an HOD flag).
--    Keyed by DATTA.EMPLOYEE_MASTER.EMPLOYEE_CODE, exactly like an HOD row
--    is just an employee with HOD = 1. Login credentials for an MD still
--    live in EMPLOYEE_CREDENTIALS (table 1 above) — this table only marks
--    "this employee_code is also the/an MD" so the backend can grant the MD
--    role and route HOD leave requests to them for approval.
--    A row's owner logs in exactly like an HOD (employee_code + password),
--    can apply for their own leave, and approves/rejects leave requests
--    raised by HODs (and, for their own leave, by themselves).
-- ---------------------------------------------------------------------------
CREATE TABLE md_users (
  md_id             VARCHAR2(15)   NOT NULL PRIMARY KEY,  -- = DATTA.EMPLOYEE_MASTER.EMPLOYEE_CODE
  full_name         VARCHAR2(120),
  designation       VARCHAR2(120)  DEFAULT 'Managing Director',
  is_active         NUMBER(1)      DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at        TIMESTAMP      DEFAULT SYSTIMESTAMP
);

COMMIT;

-- Example seed row — replace '704' with the real MD's DATTA.EMPLOYEE_MASTER
-- employee_code (same account that logs in as HOD/EMPLOYEE today):
--   INSERT INTO md_users (md_id, full_name, is_active) VALUES ('704', 'Managing Director Name', 1);
--   COMMIT;
-- Until a row exists here for that employee_code (is_active = 1), that
-- account will log in as EMPLOYEE or HOD as usual — never as MD.

-- ---------------------------------------------------------------------------
-- 3. DEVICE_TOKENS  (push-notification registrations)
--    Keyed by employee_code (works for both EMPLOYEE and HOD logins, since an
--    HOD row is just an employee with the HOD flag set — see note above).
--    Admin accounts are never written here; notifications are intentionally
--    not sent to ADMIN (see backend/routes/notificationRoutes.js).
--    One row per (employee_code, fcm_token) so a person logged in on more
--    than one device still gets pushes on all of them.
-- ---------------------------------------------------------------------------
CREATE TABLE device_tokens (
  employee_code     VARCHAR2(15)   NOT NULL,   -- = DATTA.EMPLOYEE_MASTER.EMPLOYEE_CODE
  fcm_token         VARCHAR2(500)  NOT NULL,
  platform          VARCHAR2(20),              -- 'android' | 'ios' | 'web'
  created_at        TIMESTAMP      DEFAULT SYSTIMESTAMP,
  updated_at        TIMESTAMP      DEFAULT SYSTIMESTAMP,
  CONSTRAINT pk_device_tokens PRIMARY KEY (employee_code, fcm_token)
);

CREATE OR REPLACE TRIGGER trg_device_tokens_updated
BEFORE UPDATE ON device_tokens
FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

COMMIT;

-- ============================================================================
-- NOT created here — superseded by the DATTA / DATTA26 tables listed above:
--   employees, hod_users, leave_policy, leave_balances, leave_requests
-- ============================================================================

-- ============================================================================
-- Approval routing summary (see backend/routes/hodRoutes.js and mdRoutes.js):
--   EMPLOYEE (not HOD, not MD)  -> approved by their department's HOD
--   HOD (in MD_USERS? no)       -> approved by the MD
--   MD (in MD_USERS)            -> approves their own leave (no one above MD)
-- ============================================================================
