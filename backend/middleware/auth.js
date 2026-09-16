const jwt = require('jsonwebtoken');

<<<<<<< HEAD
=======
// The mobile app keeps the person signed in until they explicitly log out
// (session is stored in native persistent storage — see
// frontend/src/context/AuthContext.jsx), so the token itself needs a long
// life to match; otherwise the app would still look "logged in" but every
// API call would start failing with 401 after the old 12h expiry.
// Override with JWT_EXPIRES_IN in .env if a shorter/longer window is wanted.
>>>>>>> 27ea50c72374747b2e9b0835a81989e45fe7dee9
function sign(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '180d',
  });
}

// role can be a single role string ('ADMIN'), an array of allowed roles
// (['EMPLOYEE', 'HOD']), or omitted to allow any authenticated role.
function requireAuth(role) {
  const allowed = Array.isArray(role) ? role : role ? [role] : null;
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ ok: false, error: 'Missing auth token.' });
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (allowed && !allowed.includes(decoded.role)) {
        return res.status(403).json({ ok: false, error: 'Forbidden.' });
      }
      req.auth = decoded;
      next();
    } catch (e) {
      return res.status(401).json({ ok: false, error: 'Invalid or expired session.' });
    }
  };
}

module.exports = { sign, requireAuth };
