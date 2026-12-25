
// const express = require('express');
// const router = express.Router();

// // Authentication controllers
// const {
//   registerStudent,
//   registerInstructor,
//   registerAdmin,
//   login,
// } = require('../controllers/auth.controller');

// // Password reset controllers
// const {
//   forgotPassword,
//   resetPassword,
// } = require('../controllers/passwordReset.controller');

// // Email verification controllers
// const {
//   verifyEmail,
//   resendVerificationEmail,
// } = require('../controllers/emailVerification.controller');

// // Validation middleware
// const {
//   validateRegisterStudent,
//   validateRegisterInstructor,
//   validateRegisterAdmin,
//   validateLogin,
// } = require('../middlewares/validate.middleware');

// // Authentication and authorization middleware
// const { adminOnly } = require('../middlewares/auth.middleware');

// // Student registration
// router.post(
//   '/registerStudent',
//   validateRegisterStudent,
//   registerStudent
// );

// // Instructor registration
// router.post(
//   '/registerInstructor',
//   validateRegisterInstructor,
//   registerInstructor
// );

// // Administrator registration
// router.post(
//   '/registerAdmin',
//   adminOnly,
//   validateRegisterAdmin,
//   registerAdmin
// );

// // User login
// router.post('/login', validateLogin, login);

// // Forgot password
// router.post('/forgot-password', forgotPassword);

// // Reset password
// router.post('/reset-password', resetPassword);

// // Verify email
// router.get('/verify-email', verifyEmail);

// // Resend verification email
// router.post(
//   '/resend-verification',
//   resendVerificationEmail
// );

// module.exports = router;

const express = require('express');
const router = express.Router();

const {
    registerStudent,
    registerInstructor,
    registerAdmin,
    login,
} = require('../controllers/auth.controller');

const {
    forgotPassword,
    resetPassword,
} = require('../controllers/passwordReset.controller');

const {
    validateRegisterStudent,
    validateRegisterInstructor,
    validateRegisterAdmin,
    validateLogin,
} = require('../middlewares/validate.middleware');

const { adminOnly } = require('../middlewares/auth.middleware');

router.post('/registerStudent', validateRegisterStudent, registerStudent);
router.post('/registerInstructor', validateRegisterInstructor, registerInstructor);
router.post('/registerAdmin', adminOnly, validateRegisterAdmin, registerAdmin);
router.post('/login', validateLogin, login);

// Password reset routes
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
