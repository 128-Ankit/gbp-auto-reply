const express = require('express')
const router = express.Router()
const { googleAuthRedirect, googleAuthCallback } = require('../controllers/authController')

// GET /api/auth/google -> Redirect to Google
router.get('/google', googleAuthRedirect)

// GET /api/auth/google/callback -> Google redirects here
router.get('/google/callback', googleAuthCallback)

module.exports = router
