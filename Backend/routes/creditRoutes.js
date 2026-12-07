const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { csrfProtection } = require('../middlewares/csrfProtection');
const { validateObjectIdParam } = require('../utils/securityValidation');
const { getCreditsOverview, activateService, getMyActiveAds } = require('../controllers/creditServiceController');

// Kredit xidmətləri (subscription → permanent xərcləmə qaydası ilə)
router.use(protect);
router.get('/overview', getCreditsOverview);
router.get('/my-active-ads', getMyActiveAds);
router.post('/ads/:adId/activate', csrfProtection, validateObjectIdParam('adId'), activateService);

module.exports = router;
