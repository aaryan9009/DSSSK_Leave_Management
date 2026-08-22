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
  });
  console.log('[oracle] connection pool created');
  return pool;
}

async function withConnection(fn) {
  const p = await initPool();
  const conn = await p.getConnection();
  try {
    return await fn(conn);
  } finally {
    try { await conn.close(); } catch (e) { console.error('[oracle] close error', e); }
  }
}

async function closePool() {
  if (pool) await pool.close(0);
}

module.exports = { initPool, withConnection, closePool, oracledb };
