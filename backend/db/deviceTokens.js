<<<<<<< HEAD
=======
// // ============================================================================
// // LEAVE_APP.DEVICE_TOKENS — push-notification device registrations.
// // See backend/sql/schema.sql for the table definition.
// // ============================================================================
// const { withConnection } = require('./oracleConnection');
// const { DEVICE_TOKENS } = require('../config/schema');

// // Upsert one (employee_code, fcm_token) pair. Called whenever the app
// // registers/refreshes its FCM token (see routes/notificationRoutes.js).
// async function saveToken(employeeCode, fcmToken, platform) {
//   await withConnection((conn) => conn.execute(
//     `MERGE INTO ${DEVICE_TOKENS} t
//      USING (SELECT :employeeCode AS employee_code, :fcmToken AS fcm_token FROM dual) src
//      ON (t.employee_code = src.employee_code AND t.fcm_token = src.fcm_token)
//      WHEN MATCHED THEN UPDATE SET platform = :platform
//      WHEN NOT MATCHED THEN INSERT (employee_code, fcm_token, platform)
//        VALUES (:employeeCode, :fcmToken, :platform)`,
//     { employeeCode: String(employeeCode), fcmToken, platform: platform || null },
//     { autoCommit: true },
//   ));
// }

// // Remove one token — called on explicit logout so a signed-out device stops
// // receiving pushes for that account.
// async function removeToken(employeeCode, fcmToken) {
//   await withConnection((conn) => conn.execute(
//     `DELETE FROM ${DEVICE_TOKENS} WHERE employee_code = :employeeCode AND fcm_token = :fcmToken`,
//     { employeeCode: String(employeeCode), fcmToken },
//     { autoCommit: true },
//   ));
// }

// // All tokens for one employee (may be several devices).
// async function getTokensForEmployee(employeeCode) {
//   const result = await withConnection((conn) => conn.execute(
//     `SELECT fcm_token FROM ${DEVICE_TOKENS} WHERE employee_code = :employeeCode`,
//     { employeeCode: String(employeeCode) },
//   ));
//   return result.rows.map((r) => r.FCM_TOKEN || r.fcm_token);
// }

// // All tokens for a set of employees, e.g. every HOD of a department. Returns
// // a flat, deduplicated list of tokens.
// async function getTokensForEmployees(employeeCodes) {
//   if (!employeeCodes || employeeCodes.length === 0) return [];
//   const lists = await Promise.all(employeeCodes.map((code) => getTokensForEmployee(code)));
//   return [...new Set(lists.flat())];
// }

// // Called when FCM reports a token as no-longer-valid (app uninstalled,
// // token rotated, etc.) so we stop trying to send to it.
// async function deleteTokens(fcmTokens) {
//   if (!fcmTokens || fcmTokens.length === 0) return;
//   await withConnection((conn) => conn.execute(
//     `DELETE FROM ${DEVICE_TOKENS} WHERE fcm_token IN (${fcmTokens.map((_, i) => `:t${i}`).join(',')})`,
//     Object.fromEntries(fcmTokens.map((t, i) => [`t${i}`, t])),
//     { autoCommit: true },
//   ));
// }

// module.exports = { saveToken, removeToken, getTokensForEmployee, getTokensForEmployees, deleteTokens };



>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
// ============================================================================
// LEAVE_APP.DEVICE_TOKENS
// Push-notification device registrations
// ============================================================================

const { withConnection } = require('./oracleConnection');
const { DEVICE_TOKENS } = require('../config/schema');

async function saveToken(userId, userRole, fcmToken, platform) {
  console.log('=== SAVE FCM TOKEN ===');
  console.log('userId:', userId);
  console.log('userRole:', userRole);
  console.log('token exists:', !!fcmToken);
  console.log('token length:', fcmToken ? fcmToken.length : 0);
  console.log('platform:', platform);

  if (!userId || !userRole || !fcmToken) {
    throw new Error('Missing userId, userRole or fcmToken');
  }

  await withConnection((conn) =>
    conn.execute(
      `
      MERGE INTO ${DEVICE_TOKENS} t
      USING (
        SELECT
          :userId AS user_id,
          :userRole AS user_role,
          :fcmToken AS fcm_token
        FROM dual
      ) src
      ON (
        t.user_id = src.user_id
        AND t.fcm_token = src.fcm_token
      )
      WHEN MATCHED THEN
        UPDATE SET
          t.user_role = src.user_role,
          t.updated_at = CURRENT_TIMESTAMP
      WHEN NOT MATCHED THEN
        INSERT (
          user_id,
          user_role,
          fcm_token,
          created_at,
          updated_at
        )
        VALUES (
          src.user_id,
          src.user_role,
          src.fcm_token,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        )
      `,
      {
        userId: String(userId),
        userRole: String(userRole).substring(0, 20),
        fcmToken: String(fcmToken)
      },
      {
        autoCommit: true
      }
    )
  );

  console.log('FCM TOKEN SAVED SUCCESSFULLY');
}


async function removeToken(userId, fcmToken) {
  await withConnection((conn) =>
    conn.execute(
      `
      DELETE FROM ${DEVICE_TOKENS}
      WHERE user_id = :userId
      AND fcm_token = :fcmToken
      `,
      {
        userId: String(userId),
        fcmToken: String(fcmToken)
      },
      {
        autoCommit: true
      }
    )
  );
}


async function getTokensForUser(userId) {
  const result = await withConnection((conn) =>
    conn.execute(
      `
      SELECT FCM_TOKEN
      FROM ${DEVICE_TOKENS}
      WHERE USER_ID = :userId
      `,
      {
        userId: String(userId)
      }
    )
  );

  return result.rows.map(
  row => row.FCM_TOKEN || row.fcm_token
);
}


async function getTokensForUsers(userIds) {
  if (!userIds || userIds.length === 0) {
    return [];
  }

  const lists = await Promise.all(
    userIds.map(id => getTokensForUser(id))
  );

  return [...new Set(lists.flat())];
}


async function deleteTokens(fcmTokens) {
  if (!fcmTokens || fcmTokens.length === 0) {
    return;
  }

  await withConnection((conn) =>
    conn.execute(
      `
      DELETE FROM ${DEVICE_TOKENS}
      WHERE FCM_TOKEN IN (
        ${fcmTokens.map((_, i) => `:t${i}`).join(',')}
      )
      `,
      Object.fromEntries(
        fcmTokens.map((token, i) => [`t${i}`, token])
      ),
      {
        autoCommit: true
      }
    )
  );
}


module.exports = {
  saveToken,
  removeToken,
  getTokensForUser,
  getTokensForUsers,
  getTokensForEmployees: getTokensForUsers,
  deleteTokens
};