const express = require('express')
const router = express.Router()
const { listBusinesses, toggleAutoReply, getReviews }
 = require('../controllers/reviewController')

// GET /api/reviews/businesses -> List all businesses
router.get('/businesses', listBusinesses)

// POST /api/reviews/businesses/:id/auto-reply -> Toggle auto-reply for a business
router.post('/businesses/:id/auto-reply', toggleAutoReply)

// GET /api/reviews/businesses/:id/reviews -> Get reviews for a business
router.get('/businesses/:id/reviews', getReviews)

module.exports = router
