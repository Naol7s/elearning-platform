const express = require('express');
const router = express.Router();

const { authorization } = require('../middlewares/auth.middleware');
const {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} = require('../controllers/profile.controller');

router.get('/me', authorization, getMyProfile);
router.put('/me', authorization, updateMyProfile);
router.put('/password', authorization, changeMyPassword);

module.exports = router;