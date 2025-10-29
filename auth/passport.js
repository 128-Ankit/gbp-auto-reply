const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const User = require('../models/User')
const logger = require('../utils/logger')

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL,
  scope: [
    'https://www.googleapis.com/auth/business.manage',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/userinfo.email'
  ],
  passReqToCallback: true
}, async (req, accessToken, refreshToken, params, profile, done) => {
  // params contains token response fields (expires_in, scope etc)
  try {
    let user = await User.findOne({ googleId: profile.id })
    if (!user) {
      user = new User({
        googleId: profile.id,
        email: profile.emails && profile.emails[0] && profile.emails[0].value,
        name: profile.displayName,
        picture: profile.photos && profile.photos[0] && profile.photos[0].value
      })
    } else {
      user.email = profile.emails && profile.emails[0] && profile.emails[0].value
      user.name = profile.displayName
      user.picture = profile.photos && profile.photos[0] && profile.photos[0].value
    }

    // refreshToken may be provided first time only; always update if present
    if (refreshToken) user.setRefreshToken(refreshToken)
    await user.save()
    done(null, user)
  } catch (err) {
    logger.error('Passport Google strategy error', err)
    done(err, null)
  }
}))

module.exports = passport
