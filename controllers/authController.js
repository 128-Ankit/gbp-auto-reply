const jwt = require('jsonwebtoken')
const passport = require('../auth/passport')
const logger = require('../utils/logger')

// Initiates OAuth (frontend can call this to redirect)
const googleAuthRedirect = (req, res, next) => {
  passport.authenticate('google', { scope: [
    'https://www.googleapis.com/auth/business.manage',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/userinfo.email'
  ], accessType: 'offline', prompt: 'consent' })(req, res, next)
}

// Callback handler — passport will call strategy and attach user
const googleAuthCallback = (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user) => {
    if (err || !user) {
      logger.warn('Google auth failed', err)
      return res.status(401).json({ error: 'Authentication failed' })
    }
    // issue JWT for API usage
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })
    // You can redirect to frontend with token in query or return JSON (we return JSON)
    res.json({ token })
  })(req, res, next)
}

module.exports = { googleAuthRedirect, googleAuthCallback }
