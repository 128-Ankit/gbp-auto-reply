const axios = require('axios')
const qs = require('querystring')
const logger = require('./logger')

const TOKEN_URL = 'https://oauth2.googleapis.com/token'

async function postForm(url, data) {
    const resp = await axios.post(url, qs.stringify(data), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000
    })
    return resp.data
}

async function exchangeCodeForTokens(code) {
    return postForm(TOKEN_URL, {
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_CALLBACK_URL,
        grant_type: 'authorization_code'
    })
}

async function refreshAccessToken(refreshToken) {
    if (!refreshToken) throw new Error('No refresh token available')
    try {
        return await postForm(TOKEN_URL, {
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            refresh_token: refreshToken,
            grant_type: 'refresh_token'
        })
    } catch (err) {
        logger.warn('refreshAccessToken failed', err.message)
        throw err
    }
}

async function callGbpApi({ accessToken, refreshToken, method = 'get', url, data, retry = true }) {
    try {
        const headers = { Authorization: `Bearer ${accessToken}` }
        const resp = await axios({ method, url, headers, data, timeout: 15000 })
        return resp.data
    } catch (err) {
        if (err.response && err.response.status === 401 && refreshToken && retry) {
            // try refresh token
            const t = await refreshAccessToken(refreshToken)
            const newAccessToken = t.access_token
            const headers = { Authorization: `Bearer ${newAccessToken}` }
            const retryResp = await axios({ method, url, headers, data, timeout: 15000 })
            return retryResp.data
        }
        throw err
    }
}

module.exports = { exchangeCodeForTokens, refreshAccessToken, callGbpApi }
