const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({

    // ── Ownership ──────────────────────────────────────────
    author:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    store:      { type: mongoose.Schema.Types.ObjectId, ref: 'Store', default: null },
    sellerType: { type: String, enum: ['personal', 'store'], default: 'personal' },

    // ── Core Info ─────────────────────────────────────────
    adNumber: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        default: () => `MOB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
    },
    title:       { type: String, default: '' },
    category:    { type: String, required: true },
    brand:       { type: String, required: true },
    modelName:   { type: String, required: true },
    price:       { type: Number, required: true },
    condition:   { type: String, required: false, default: null },
    yaddas:      { type: String, required: false, default: null },
    ram:         { type: String, required: false, default: null },
    description: { type: String, default: '' },
    images:      [{ type: String }],
    // Şəkil itqisi markeri (PART D): /uploads/ URL-ləri diskdə də image_assets
    // DB-sində də tapılmayıbsa admin panelda "Şəkil itkin" badge göstərilir.
    imagesLost:  { type: Boolean, default: false },
    // Şikayət sayğacı: hər yeni şikayətdə +1 (admin panel "Şikayətlər" badge-i üçün)
    reportCount: { type: Number, default: 0, min: 0 },

    // ── Location ──────────────────────────────────────────
    city:   { type: String, required: true },
    region: { type: String, default: '' },

    // ── Contact ───────────────────────────────────────────
    contactPhone: { type: String, default: '' },

    // ── Status ────────────────────────────────────────────
    status: {
        type: String,
        enum: ['pending', 'active', 'rejected', 'sold', 'archived', 'expired', 'deleted'],
        default: 'pending'
    },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    deletionReason: { type: String, default: '' },
    
    // ── Publication & Expiration ─────────────────────────
    publishedAt: { type: Date, default: null },
    expiresAt:   { type: Date, default: null },
    expiredAt:   { type: Date, default: null },

    // ── Promotion ─────────────────────────────────────────
    promotionType: {
        type: String,
        enum: ['none', 'BumpUp', 'VIP', 'PRO', 'Urgent', 'Premium'],
        default: 'none'
    },
    promotionRequest: {
        type: String,
        enum: ['none', 'VIP', 'PRO', 'Urgent', 'Premium', 'BumpUp'],
        default: 'none'
    },
    promotionRequestStatus: {
        type: String,
        enum: ['none', 'pending', 'approved', 'rejected'],
        default: 'none'
    },
    promotionRequestedAt: { type: Date, default: null },
    promotionRequestNote: { type: String, default: '' },
    isBoosted: { type: Boolean, default: false },
    boostedAt: { type: Date, default: null },
    boostCount: { type: Number, default: 0 },
    // Kredit xidmətləri
    scheduledBumps: { type: [Date], default: [] },          // Flash Boost qalan irəli çəkmələri
    urgentSaleUntil: { type: Date, default: null },          // Təcili Satış nişanı (3 gün)
    dominanceUntil: { type: Date, default: null },           // Dominance 24h Top 3
    promotionStartedAt: { type: Date, default: null },
    promotionExpiresAt: { type: Date, default: null },

    // ── Specs (Electronics & Accessories) ─────────────────
    specs: {
        memory:         { type: String, default: null, required: false },
        ram:            { type: String, default: null, required: false },
        screenSize:     { type: String, default: null, required: false },
        battery:        { type: String, default: null, required: false },
        color:          { type: String, default: null, required: false },
        material:       { type: String, default: null, required: false },
        connectionType: { type: String, default: null, required: false },
        headphoneType:  { type: String, default: null, required: false },
        power:          { type: String, default: null, required: false },
        portType:       { type: String, default: null, required: false },
        cableType:      { type: String, default: null, required: false },
        cableLength:    { type: String, default: null, required: false },
        glassType:      { type: String, default: null, required: false },
        features: {
            nfc:            { type: Boolean, default: false },
            waterproof:     { type: Boolean, default: false },
            shockproof:     { type: Boolean, default: false },
            fingerprint:    { type: Boolean, default: false },
            expandable:     { type: Boolean, default: false },
            delivery:       { type: Boolean, default: false },
            magsafe:        { type: Boolean, default: false },
            microphone:     { type: Boolean, default: false },
            anc:            { type: Boolean, default: false },
            fastCharge:     { type: Boolean, default: false },
            wirelessCharge: { type: Boolean, default: false },
            oleophobic:     { type: Boolean, default: false },
            stylus:         { type: Boolean, default: false },
            simCard:        { type: Boolean, default: false }
        }
    },

    // ── Engagement ────────────────────────────────────────
    views:     { type: Number, default: 0 },
    favorites: { type: Number, default: 0 }  // denormalized count for fast sorting

}, { timestamps: true });

// Text search and marketplace indexes. Keep filter/sort fields together for common list pages.
adSchema.index(
    {
        brand: 'text',
        modelName: 'text',
        description: 'text',
        category: 'text',
        city: 'text',
        region: 'text'
    },
    {
        name: 'ad_search_text',
        weights: { brand: 8, modelName: 8, category: 5, city: 3, region: 2, description: 1 },
        default_language: 'none'
    }
);
adSchema.index({ status: 1, category: 1, city: 1, promotionType: 1, createdAt: -1 });
adSchema.index({ status: 1, category: 1, price: 1 });
adSchema.index({ status: 1, price: 1 });
adSchema.index({ promotionType: 1, status: 1, promotionExpiresAt: 1 });
adSchema.index({ status: 1, expiresAt: 1, expiredAt: 1 }); // For listing expiry checker
adSchema.index({ status: 1, createdAt: -1 });
adSchema.index({ author: 1, status: 1, createdAt: -1 });
adSchema.index({ store: 1, status: 1, createdAt: -1 });
adSchema.index({ deletedAt: 1 });

module.exports = mongoose.model('Ad', adSchema);
