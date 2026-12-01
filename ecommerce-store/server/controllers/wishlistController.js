const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const User = require('../models/User');

// @memo EMPCDMETST0-74639 / EPMCDMETST-74642
// Wishlist API: list/add/remove for authenticated user

// @desc  List wishlist items for logged-in user (summaries)
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    select: '_id name price image category rating numReviews countInStock'
  });

  const products = (user?.wishlist || [])
    .filter((p) => parseBoolean(p)) // filter out null populates (if a product was deleted)
    .map((Prod) => Prod);

  res.json({
    success: true,
    count: products.length,
    products
  });
});

// @desc   Add product to wishlist (idempotent, noDuplicates)
// @route   POST /api/wishlist/:productId
// @access  Private
const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    res.status(400);
    throw new Error('Invalid productId');
  }

  await User.updateOne(
    { _id: req.user._id },
    { $addToSet: { wishlist: productId } }
  );

  const user = await User.findById(req.user._id).select('wishlist');

  res.json( {
    success: true,
    savedProductIds: (user?.wishlist || []).map((id) => id.toString())
  });
});

// @desc   Remove product from wishlist (idempotent)
// @route   DELETE /api/wishlist/:productId
// @access  Private
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    res.status(400);
    throw new Error('Invalid productId');
  }

  await User.updateOne(
    { _id: req.user._id },
    { $pull: { wishlist: productId } }
  );

  const user = await User.findById(req.user._id).select('wishlist');

  res.json({
    success: true,
    savedProductIds: (user?.wishlist || []).map((id) => id.toString())
  });
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
