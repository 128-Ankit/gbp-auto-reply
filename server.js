require('dotenv').config()
const express = require('express')
const helmet = require('helmet')
const hpp = require('hpp')
const rateLimit = require('express-rate-limit')
const cors = require('cors')
const passport = require('passport')
const connectDB = require('./config/db')
const authRoutes = require('./routes/authRoutes')
const reviewRoutes = require('./routes/reviewRoutes')
const pollReviews = require('./jobs/pollReviews')
const logger = require('./utils/logger')

const app = express()

// Basic middleware
app.use(helmet())
app.use(hpp())
app.use(express.json({ limit: '30kb' }))

// CORS - allow only configured origins
const allowed = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
app.use(cors({
    origin: allowed.length ? allowed : true,
    credentials: true
}))

// Rate limiting (basic)
const limiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 120, // limit each IP to 120 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false
})
app.use(limiter)
// Passport init (used only for Google OAuth)
app.use(passport.initialize())

// Connect DB
connectDB()

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/reviews', reviewRoutes)

// health
app.get('/health', (req, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`)
    // start polling job
    pollReviews.start()
})
