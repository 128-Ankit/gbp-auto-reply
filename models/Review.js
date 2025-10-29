const mongoose = require('mongoose')


const ReviewSchema = new mongoose.Schema({
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    reviewId: { type: String, required: true },
    reviewerName: { type: String },
    rating: { type: Number },
    comment: { type: String },
    replied: { type: Boolean, default: false },
    replyText: { type: String },
    raw: { type: Object },
    createdAt: { type: Date }
})


ReviewSchema.index({ business: 1, reviewId: 1 }, { unique: true })
module.exports = mongoose.model('Review', ReviewSchema)