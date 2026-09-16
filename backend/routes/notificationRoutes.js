// const express = require('express');
const { requireAuth } = require('../middleware/auth');
const deviceTokens = require('../db/deviceTokens');

<<<<<<< HEAD
=======
// const router = express.Router();

// // ---------------------------------------------------------------------------
// // POST /api/notifications/register-token  { token, platform }
// // EMPLOYEE / HOD only. Admin accounts are never registered for push — the
// // requireAuth(['EMPLOYEE', 'HOD']) restriction below is what enforces that,
// // not a separate check, so there is no path for an ADMIN token to get in.
// // ---------------------------------------------------------------------------
// router.post('/register-token', requireAuth(['EMPLOYEE', 'HOD']), async (req, res) => {
//   const { token, platform } = req.body;
//   if (!token) return res.status(400).json({ ok: false, error: 'token is required.' });
//   const empId = req.auth.empId;
//   try {
//     await deviceTokens.saveToken(empId, token, platform);
//     res.json({ ok: true });
//   } catch (e) {
//     console.error(e);
//     res.status(500).json({ ok: false, error: 'Could not register device.' });
//   }
// });

// // ---------------------------------------------------------------------------
// // POST /api/notifications/unregister-token  { token }
// // Called on explicit logout so a signed-out device stops receiving pushes
// // for that account.
// // ---------------------------------------------------------------------------
// router.post('/unregister-token', requireAuth(['EMPLOYEE', 'HOD']), async (req, res) => {
//   const { token } = req.body;
//   if (!token) return res.status(400).json({ ok: false, error: 'token is required.' });
//   const empId = req.auth.empId;
//   try {
//     await deviceTokens.removeToken(empId, token);
//     res.json({ ok: true });
//   } catch (e) {
//     console.error(e);
//     res.status(500).json({ ok: false, error: 'Could not unregister device.' });
//   }
// });

// module.exports = router;

>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
const express = require('express');
const router = express.Router();

const {
  saveToken,
  removeToken
} = require('../db/deviceTokens');

router.post('/register-token', async (req, res) => {
  try {
    console.log('====================================');
    console.log('=== REGISTER TOKEN ROUTE HIT ===');
    console.log('BODY:', req.body);
    console.log('====================================');

    const {
      userId,
      userRole,
      fcmToken,
      platform
    } = req.body;

    if (!userId || !userRole || !fcmToken) {
      return res.status(400).json({
        ok: false,
        error:
          'userId, userRole and fcmToken are required'
      });
    }

    await saveToken(
      userId,
      userRole,
      fcmToken,
      platform
    );

    console.log(
      '[notifications] Token saved for:',
      userId,
      userRole
    );

    res.json({
      ok: true,
      message: 'FCM token registered'
    });

  } catch (err) {
    console.error(
      'REGISTER TOKEN ERROR:',
      err
    );

    res.status(500).json({
      ok: false,
      error: err.message
    });
  }
});


router.post('/remove-token', async (req, res) => {
  try {
    const {
      userId,
      fcmToken
    } = req.body;

    if (!userId || !fcmToken) {
      return res.status(400).json({
        ok: false,
        error:
          'userId and fcmToken are required'
      });
    }

    await removeToken(
      userId,
      fcmToken
    );

    res.json({
      ok: true
    });

  } catch (err) {
    console.error(
      'REMOVE TOKEN ERROR:',
      err
    );

    res.status(500).json({
      ok: false,
      error: err.message
    });
  }
});


module.exports = router;