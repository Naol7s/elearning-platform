const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const { allowRoles } = require('../middlewares/roles.middleware');
const {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');

router.get('/', listCategories);
router.get('/:categoryId', getCategoryById);

router.post(
  '/',
  authorization,
  allowRoles('Administrator'),
  createCategory
);

router.put(
  '/:categoryId',
  authorization,
  allowRoles('Administrator'),
  updateCategory
);

router.delete(
  '/:categoryId',
  authorization,
  allowRoles('Administrator'),
  deleteCategory
);

module.exports = router;