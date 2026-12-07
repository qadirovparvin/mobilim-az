'use strict';

/**
 * CreditHistory — hər kredit hərəkətinin qeydi (audit log).
 *
 * Növlər:
 *  - deduction : xidmət üçün kredit xərclənməsi (Flash Boost, VIP vitrin və s.)
 *  - addition  : paket alışı / hədiyyə kreditləri
 *  - rollover  : müddəti bitən abunəlik kreditinin daimi balansa keçirilməsi
 *
 * Bu kolleksiya YALNIZ audit üçündür — silinmir, dəyişdirilmir.
 */
const mongoose = require('mongoose');

const creditHistorySchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        type: { type: String, enum: ['deduction', 'addition', 'rollover'], required: true, index: true },
        // Neçə kredit hərəkət etdi (müsbət = gəlir, mənfi = xərc)
        amount: { type: Number, required: true, min: -100000, max: 100000 },
        // Xidmətin kredit qiyməti (deduction üçün)
        cost: { type: Number, default: 0, min: 0 },
        // Bütöv dəyişiklik (distribusiya: subscription/permanent bölgüsü)
        subscriptionDelta: { type: Number, default: 0 },
        permanentDelta: { type: Number, default: 0 },
        before: {
            subscriptionCredits: { type: Number, default: 0 },
            permanentCredits: { type: Number, default: 0 }
        },
        after: {
            subscriptionCredits: { type: Number, default: 0 },
            permanentCredits: { type: Number, default: 0 }
        },
        ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', default: null },
        serviceKey: { type: String, default: null, trim: true },
        description: { type: String, default: '', maxLength: 300 },
        source: { type: String, default: '', maxLength: 60 } // consumeCredits / package_purchase / expiry_transfer
    },
    { timestamps: true }
);

creditHistorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('CreditHistory', creditHistorySchema);
