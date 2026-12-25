const db = require('../config/db');

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const serverError = (res, error, label) => {
  console.error(`${label} error:`, error);
  return fail(res, 500, `Failed to ${label}.`);
};

const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const pickString = (body, ...keys) => {
  for (const key of keys) {
    if (typeof body?.[key] === 'string') return body[key].trim();
  }
  return '';
};

const hasKey = (body, ...keys) =>
  keys.some(
    (key) =>
      body &&
      Object.prototype.hasOwnProperty.call(body, key) &&
      body[key] !== undefined
  );

// GET /api/categories
const listCategories = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT CategoryID, Name, Description
       FROM Category
       ORDER BY Name ASC, CategoryID ASC`
    );
    return res.status(200).json({
      success: true,
      count: rows.length,
      categories: rows,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve categories');
  }
};

// GET /api/categories/:categoryId
const getCategoryById = async (req, res) => {
  try {
    const categoryId = toId(req.params.categoryId);
    if (!categoryId) {
      return fail(res, 400, 'Valid numeric categoryId is required.');
    }

    const [rows] = await db.query(
      `SELECT CategoryID, Name, Description
       FROM Category
       WHERE CategoryID = ?`,
      [categoryId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Category not found.');
    }

    return res.status(200).json({
      success: true,
      category: rows[0],
    });
  } catch (error) {
    return serverError(res, error, 'retrieve category');
  }
};

// POST /api/categories
const createCategory = async (req, res) => {
  try {
    const name = pickString(req.body, 'Name', 'name', 'Title', 'title');
    if (!name) {
      return fail(res, 400, 'Category Name is required.');
    }
    const description =
      pickString(req.body, 'Description', 'description') || null;

    const [result] = await db.query(
      'INSERT INTO Category (Name, Description) VALUES (?, ?)',
      [name, description]
    );

    const [rows] = await db.query(
      'SELECT CategoryID, Name, Description FROM Category WHERE CategoryID = ?',
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category: rows[0],
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(res, 409, 'A category with this Name already exists.');
    }
    return serverError(res, error, 'create category');
  }
};

// PUT /api/categories/:categoryId
const updateCategory = async (req, res) => {
  try {
    const categoryId = toId(req.params.categoryId);
    if (!categoryId) {
      return fail(res, 400, 'Valid numeric categoryId is required.');
    }

    const [rows] = await db.query(
      'SELECT CategoryID, Name, Description FROM Category WHERE CategoryID = ?',
      [categoryId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Category not found.');
    }

    const existing = rows[0];
    const name = hasKey(req.body, 'Name', 'name', 'Title', 'title')
      ? pickString(req.body, 'Name', 'name', 'Title', 'title')
      : existing.Name;
    if (!name) {
      return fail(res, 400, 'Category Name cannot be empty.');
    }

    const description = hasKey(req.body, 'Description', 'description')
      ? pickString(req.body, 'Description', 'description') || null
      : existing.Description;

    await db.query(
      'UPDATE Category SET Name = ?, Description = ? WHERE CategoryID = ?',
      [name, description, categoryId]
    );

    const [updated] = await db.query(
      'SELECT CategoryID, Name, Description FROM Category WHERE CategoryID = ?',
      [categoryId]
    );

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      category: updated[0],
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(res, 409, 'A category with this Name already exists.');
    }
    return serverError(res, error, 'update category');
  }
};

// DELETE /api/categories/:categoryId
const deleteCategory = async (req, res) => {
  try {
    const categoryId = toId(req.params.categoryId);
    if (!categoryId) {
      return fail(res, 400, 'Valid numeric categoryId is required.');
    }

    const [existing] = await db.query(
      'SELECT CategoryID FROM Category WHERE CategoryID = ?',
      [categoryId]
    );
    if (existing.length === 0) {
      return fail(res, 404, 'Category not found.');
    }

    await db.query('DELETE FROM Category WHERE CategoryID = ?', [categoryId]);

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    if (error?.code === 'ER_ROW_IS_REFERENCED_2') {
      return fail(
        res,
        409,
        'Cannot delete category because courses still reference it.'
      );
    }
    return serverError(res, error, 'delete category');
  }
};

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};