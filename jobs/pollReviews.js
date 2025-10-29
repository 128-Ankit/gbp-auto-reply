const cron = require('node-cron')
const Business = require('../models/Business')
const User = require('../models/User')
const Review = require('../models/Review')
const { refreshAccessToken, callGbpApi } = require('../utils/googleOAuth')
const { generateReply } = require('../utils/openaiClient')
const logger = require('../utils/logger')

const POLL_CRON = process.env.POLL_CRON || '*/5 * * * *'

const task = cron.schedule(POLL_CRON, async () => {
  logger.info('[pollReviews] start')
  try {
    const businesses = await Business.find({ autoReplyEnabled: true })
    for (const b of businesses) {
      try {
        const user = await User.findById(b.user)
        const refreshToken = user && user.getRefreshToken()
        if (!refreshToken) {
          logger.warn('No refresh token for user', b.user)
          continue
        }
        const tokenResp = await refreshAccessToken(refreshToken)
        const accessToken = tokenResp.access_token

        const url = `https://mybusiness.googleapis.com/v4/accounts/${b.accountId}/locations/${b.locationId}/reviews`
        const reviewsResp = await callGbpApi({ accessToken, refreshToken, method: 'get', url })
        const reviews = reviewsResp.reviews || []
        for (const r of reviews) {
          const reviewId = r.name.split('/').pop()
          const existing = await Review.findOne({ business: b._id, reviewId })
          if (existing && existing.replied) continue
          if (r.reply) {
            await Review.updateOne({ business: b._id, reviewId }, { $set: { replied: true, replyText: r.reply.comment } }, { upsert: true })
            continue
          }

          // Generate reply
          let replyText = null
          try {
            replyText = await generateReply(r.comment || '')
          } catch (e) {
            logger.warn('OpenAI generateReply failed', e.message)
            continue
          }

          // Post reply
          const postUrl = `https://mybusiness.googleapis.com/v4/accounts/${b.accountId}/locations/${b.locationId}/reviews/${reviewId}/reply`
          try {
            await callGbpApi({ accessToken, refreshToken, method: 'post', url: postUrl, data: { comment: replyText } })
            await Review.updateOne({ business: b._id, reviewId }, { $set: {
              business: b._id,
              reviewId,
              reviewerName: r.reviewer && r.reviewer.displayName,
              rating: r.starRating ? parseInt(r.starRating) : undefined,
              comment: r.comment,
              replied: true,
              replyText,
              raw: r,
              createdAt: r.createTime ? new Date(r.createTime) : new Date()
            }}, { upsert: true })
            logger.info(`[pollReviews] Replied to review ${reviewId} for biz ${b._id}`)
          } catch (e) {
            logger.warn('Failed to post reply', e.message)
          }
        }
        b.lastPolledAt = new Date()
        await b.save()
      } catch (e) {
        logger.warn('Error polling business', b._id, e.message)
      }
    }
  } catch (err) {
    logger.error('[pollReviews] error', err.message)
  }
})

module.exports = task
