const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist
} = require('../controllers/wishlistController');

const router = express.Router();

router.route('/').get(protect, getWishlist);

router.route('/:productId').post(protect, addToWishlist).delete(protect, removeFromWishlist);

module.exports = router;
