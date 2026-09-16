<<<<<<< HEAD
require('dotenv').config();
const oracledb = require('oracledb');

if (process.env.ORACLE_CLIENT_LIB_DIR) {
  // Thick mode: required for Oracle 11g.
  oracledb.initOracleClient({
    libDir: process.env.ORACLE_CLIENT_LIB_DIR
  });
} else {
  console.warn(
    '[oracle] ORACLE_CLIENT_LIB_DIR is not set. This app targets Oracle 11g, ' +
    'which requires thick-mode (a real Instant Client on disk) — thin mode ' +
    'only works against Oracle 12.1+. Set ORACLE_CLIENT_LIB_DIR in backend/.env ' +
    'to your 64-bit Instant Client folder, or the connection will fail.'
  );
}
=======
// ============================================================================
// Oracle DB connection pool
// Requires Oracle Instant Client for "thick mode" if connecting to Oracle 11g,
// or works in pure "thin mode" (no client install needed) for Oracle 12.1+.
// ============================================================================
// require('dotenv').config();
// const oracledb = require('oracledb');

// oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
// oracledb.autoCommit = true;


require('dotenv').config();
const oracledb = require('oracledb');

oracledb.initOracleClient({
  libDir: 'C:\\oracle\\instantclient_23_0'
});
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = true;

let pool;

async function initPool() {
  if (pool) return pool;
  pool = await oracledb.createPool({
    user: process.env.ORACLE_USER,
    password: process.env.ORACLE_PASSWORD,
    connectString: process.env.ORACLE_CONNECT_STRING,
    poolMin: Number(process.env.ORACLE_POOL_MIN || 2),
    poolMax: Number(process.env.ORACLE_POOL_MAX || 10),
    poolIncrement: 1,
<<<<<<< HEAD

    // --- Stale-connection protection ------------------------------------
    // A firewall, VPN, or the Oracle server itself will often silently drop
    // a connection that's been idle for a while (this is very common and is
    // the #1 cause of "it works, then randomly stops working until I
    // restart the app"). These settings make the pool actively detect and
    // replace dead connections instead of quietly handing them out:
    //
    // poolPingInterval: if a pooled connection has been idle for at least
    // this many seconds, oracledb pings it before handing it to your code.
    // A dead connection is transparently discarded and swapped for a fresh
    // one. Lower than the 60s default so drops are caught sooner.
    poolPingInterval: 10,

    // poolTimeout: idle connections above poolMin are closed and recreated
    // after this many seconds, so long-idle connections don't sit around
    // long enough to go stale in the first place.
    poolTimeout: 60,

    // If the pool is exhausted (all poolMax connections busy), queue new
    // requests instead of failing immediately, but give up after 60s so a
    // stuck request can't hang forever.
    queueTimeout: 60000,
    queueMax: 500,
=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  });
  console.log('[oracle] connection pool created');
  return pool;
}

<<<<<<< HEAD
// Oracle/network error codes that mean "this specific connection is dead",
// not "the query was wrong" — safe to silently retry once on a fresh
// connection rather than failing the caller's request.
const RETRYABLE_ERROR_CODES = new Set([
  'NJS-003', // invalid connection
  'NJS-024', // pool timeout / connection request timeout
  'NJS-500', // connection not open
  'NJS-501', // connection is being closed
  'DPI-1010', // not connected
  'DPI-1080', // connection was closed by ORA error
  'ORA-03113', // end-of-file on communication channel
  'ORA-03114', // not connected to Oracle
  'ORA-03135', // connection lost contact
  'ORA-12571', // TNS packet writer failure
  'ORA-25408', // can not safely replay call (session recovery)
]);

function isRetryableError(err) {
  const code = err && (err.code || (err.message || '').slice(0, 9));
  return [...RETRYABLE_ERROR_CODES].some((c) => (err.message || '').includes(c) || code === c);
}

async function withConnection(fn, _isRetry = false) {
  const p = await initPool();
  const conn = await p.getConnection();
 
  try {
    conn.callTimeout = 20000; // 20s
  } catch (e) {
    // Expected on Oracle Client < 18.1 (e.g. this app's 11.2 client) —
    // just means individual hung queries won't be auto-aborted here.
  }
  try {
    return await fn(conn);
  } catch (err) {
    if (!_isRetry && isRetryableError(err)) {
      console.warn('[oracle] stale/dropped connection detected, retrying once:', err.message);
      return withConnection(fn, true);
    }
    throw err;
=======
async function withConnection(fn) {
  const p = await initPool();
  const conn = await p.getConnection();
  try {
    return await fn(conn);
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
  } finally {
    try { await conn.close(); } catch (e) { console.error('[oracle] close error', e); }
  }
}

async function closePool() {
  if (pool) await pool.close(0);
}

module.exports = { initPool, withConnection, closePool, oracledb };
<<<<<<< HEAD

=======
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
