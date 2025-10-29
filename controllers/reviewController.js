const User = require('../models/User')
const Business = require('../models/Business')
const Review = require('../models/Review')
const { refreshAccessToken, callGbpApi } = require('../utils/googleOAuth')
const logger = require('../utils/logger')

// List businesses: fetch accounts & locations and upsert Business documents
const listBusinesses = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found' })

    const refreshToken = user.getRefreshToken()
    if (!refreshToken) return res.status(400).json({ error: 'No refresh token, please re-connect your Google account' })

    const tokenResp = await refreshAccessToken(refreshToken)
    const accessToken = tokenResp.access_token

    const accountsResp = await callGbpApi({ accessToken, refreshToken, method: 'get', url: 'https://mybusinessaccountmanagement.googleapis.com/v1/accounts' })
    const accounts = accountsResp.accounts || []
    const businesses = []

    for (const acc of accounts) {
      const accountName = acc.name // accounts/123
      // fetch locations for account via businessinformation API
      const locsUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations`
      try {
        const locsResp = await callGbpApi({ accessToken, refreshToken, method: 'get', url: locsUrl })
        const locs = locsResp.locations || []
        for (const l of locs) {
          const accountId = accountName.split('/').pop()
          const locationId = l.name.split('/').pop()
          let b = await Business.findOne({ user: user._id, accountId, locationId })
          if (!b) {
            b = new Business({ user: user._id, accountId, locationId, name: l.title })
            await b.save()
          } else {
            // update name if changed
            if (b.name !== l.title) { b.name = l.title; await b.save() }
          }
          businesses.push(b)
        }
      } catch (err) {
        logger.warn('Failed to fetch locations for account', accountName, err.message)
      }
    }

    res.json({ businesses })
  } catch (err) {
    logger.error('listBusinesses error', err)
    res.status(500).json({ error: 'Failed to list businesses' })
  }
}

const toggleAutoReply = async (req, res) => {
  try {
    const { businessId, enabled } = req.body
    const b = await Business.findOne({ _id: businessId, user: req.userId })
    if (!b) return res.status(404).json({ error: 'Business not found' })
    b.autoReplyEnabled = !!enabled
    await b.save()
    res.json({ success: true, business: b })
  } catch (err) {
    logger.error('toggleAutoReply error', err.message)
    res.status(500).json({ error: 'Failed to toggle auto reply' })
  }
}

const getReviews = async (req, res) => {
  try {
    const { businessId } = req.params
    const b = await Business.findOne({ _id: businessId, user: req.userId })
    if (!b) return res.status(404).json({ error: 'Business not found' })

    const user = await User.findById(req.userId)
    const refreshToken = user.getRefreshToken()
    if (!refreshToken) return res.status(400).json({ error: 'No refresh token' })

    const tokenResp = await refreshAccessToken(refreshToken)
    const accessToken = tokenResp.access_token

    const url = `https://mybusiness.googleapis.com/v4/accounts/${b.accountId}/locations/${b.locationId}/reviews`
    try {
      const resp = await callGbpApi({ accessToken, refreshToken, method: 'get', url })
      const reviews = resp.reviews || []
      // Upsert into DB
      for (const r of reviews) {
        const doc = {
          business: b._id,
          reviewId: r.name.split('/').pop(),
          reviewerName: r.reviewer && r.reviewer.displayName,
          rating: r.starRating ? parseInt(r.starRating) : undefined,
          comment: r.comment,
          replied: !!r.reply,
          replyText: r.reply && r.reply.comment,
          raw: r,
          createdAt: r.createTime ? new Date(r.createTime) : new Date()
        }
        await Review.updateOne({ business: b._id, reviewId: doc.reviewId }, { $set: doc }, { upsert: true })
      }
    } catch (err) {
      logger.warn('Failed to fetch reviews from GBP', err.message)
    }

    const stored = await Review.find({ business: b._id }).sort({ createdAt: -1 })
    res.json({ reviews: stored })
  } catch (err) {
    logger.error('getReviews error', err)
    res.status(500).json({ error: 'Failed to get reviews' })
  }
}

module.exports = { listBusinesses, toggleAutoReply, getReviews }
