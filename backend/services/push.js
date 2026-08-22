// ============================================================================
// Push notifications via Firebase Cloud Messaging (FCM), using firebase-admin.
//
// SETUP REQUIRED (not something code alone can do — see project README):
//   1. Create a Firebase project and add the Android app with package name
//      com.dsssk.leavemanagement (matches frontend/capacitor.config.json).
//   2. Download the generated google-services.json and place it at
//      frontend/android/app/google-services.json.
//   3. In Firebase console -> Project settings -> Service accounts, generate
//      a new private key (a JSON file). On the SERVER, set one of:
//        FIREBASE_SERVICE_ACCOUNT_JSON = <the full JSON, as one line>
//        FIREBASE_SERVICE_ACCOUNT_PATH = /path/to/serviceAccountKey.json
//      Never commit that JSON file to source control.
//
// Until that's done, sendPush() below silently no-ops (logs a warning) so
// the rest of the app keeps working without push configured.
// ============================================================================
let admin;
let initialized = false;
let initError = null;

function init() {
  if (initialized || initError) return;
  try {
    admin = require('firebase-admin');
    let credential;
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      credential = admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      credential = admin.credential.cert(require(process.env.FIREBASE_SERVICE_ACCOUNT_PATH));
    } else {
      throw new Error('Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH in .env');
    }
    admin.initializeApp({ credential });
    initialized = true;
    console.log('[push] Firebase Admin initialized');
  } catch (e) {
    initError = e;
    console.warn('[push] Push notifications disabled —', e.message);
  }
}

const deviceTokens = require('../db/deviceTokens');

// Sends { title, body, data } to every device registered for the given
// employee code(s). `employeeCodes` can be a single code or an array (e.g.
// all HODs of a department). Silently no-ops if Firebase isn't configured,
// or if the employee(s) have no registered devices.
async function sendPush(employeeCodes, { title, body, data = {} }) {
  init();
  if (!initialized) return;

  const codes = Array.isArray(employeeCodes) ? employeeCodes : [employeeCodes];
  const tokens = await deviceTokens.getTokensForEmployees(codes);
  if (tokens.length === 0) return;

  try {
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      // FCM data payload values must all be strings.
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    });

    // Clean up tokens FCM reports as dead (uninstalled app, expired token,
    // etc.) so future sends don't keep retrying them.
    const deadTokens = [];
    res.responses.forEach((r, i) => {
      if (!r.success) {
        const code = r.error?.code || '';
        if (code.includes('registration-token-not-registered') || code.includes('invalid-argument')) {
          deadTokens.push(tokens[i]);
        }
      }
    });
    if (deadTokens.length > 0) await deviceTokens.deleteTokens(deadTokens);
  } catch (e) {
    console.error('[push] send failed:', e.message);
  }
}

module.exports = { sendPush };
