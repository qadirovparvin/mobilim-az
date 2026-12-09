const mongoose = require('mongoose');

// ── Şəkil aktivləri (persistent fallback) ────────────────────────────────
// Cloudinary konfiqurasiya olunmadıqda şəkillər Render-in MÜVƏQQƏTİ diskində
// saxlanılırdı və hər deploy/restart-da silinirdi (DB-də URL qalır, fayl 404).
// Bu kolleksiya həmin faylları MongoDB-də saxlayır → restart-da itmir.
const imageAssetSchema = new mongoose.Schema({
    filename: { type: String, required: true, unique: true, index: true },
    contentType: { type: String, default: 'image/webp' },
    size: { type: Number, default: 0 },
    data: { type: Buffer, required: true },
    createdAt: { type: Date, default: Date.now }
}, { collection: 'image_assets' });

// Bir şəkil 16MB BSON limitindən kiçik olmalıdır (sharp 1200px webp ≈ 100-400KB)
imageAssetSchema.index({ createdAt: 1 });

module.exports = mongoose.model('ImageAsset', imageAssetSchema);
