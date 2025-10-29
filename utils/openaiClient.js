const axios = require('axios')
const logger = require('./logger')

const generateReply = async (reviewText) => {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY not set')
    const prompt = `You are a polite business owner replying to a Google review. Keep reply short (max ~50 words), professional and personalized. Review: "${reviewText}"\nReply:`
    try {
        const resp = await axios.post('https://api.openai.com/v1/chat/completions', {
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 120,
            temperature: 0.45
        }, {
            headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
            timeout: 15000
        })
        return resp.data.choices[0].message.content.trim()
    } catch (err) {
        logger.warn('OpenAI call failed', err.message)
        throw err
    }
}

module.exports = { generateReply }
