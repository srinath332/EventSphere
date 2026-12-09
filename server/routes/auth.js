const express = require('express');
const router = express.Router();
const { registerUser, loginUser, verifyOtp, requestPasswordReset, verifyPasswordResetOtp, resetPassword, getCurrentUser } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.get('/me', protect, getCurrentUser);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/verify-otp', verifyOtp);
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-password-reset-otp', verifyPasswordResetOtp);
router.post('/reset-password', resetPassword);

module.exports = router;