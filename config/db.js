const mongoose = require('mongoose')
const logger = require('../utils/logger')

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI
        if (!uri) throw new Error('MONGO_URI not set')
        await mongoose.connect(uri, {
            dbName: 'gbp-autoreply',
            autoIndex: true,
            maxPoolSize: 10
        })
        logger.info('MongoDB connected')
    } catch (err) {
        logger.error('MongoDB connection error', err)
        process.exit(1)
    }
}

module.exports = connectDB
