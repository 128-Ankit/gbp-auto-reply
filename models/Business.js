const mongoose = require('mongoose')


const BusinessSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    accountId: { type: String, required: true },
    locationId: { type: String, required: true },
    name: { type: String },
    autoReplyEnabled: { type: Boolean, default: false },
    lastPolledAt: { type: Date },
    createdAt: { type: Date, default: Date.now }
})


module.exports = mongoose.model('Business', BusinessSchema)