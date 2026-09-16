// const express = require('express');
const { requireAuth } = require('../middleware/auth');
const deviceTokens = require('../db/deviceTokens');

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