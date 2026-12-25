const bcrypt = require('bcryptjs');
const db = require('../config/db');

/* ------------------------------ helpers ------------------------------ */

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

const getUserId = (user) =>
  toId(user?.UserID ?? user?.userId ?? user?.id);

const formatProfile = (row) => ({
  UserID: row.UserID,
  FullName: row.FullName,
  Email: row.Email,
  ProfileImage: row.ProfileImage ?? null,
  Bio: row.Bio ?? null,
  IsActive: Boolean(row.IsActive),
  RoleID: row.RoleID,
  RoleName: row.RoleName,
  CreatedAt: row.CreatedAt,
});

/* ------------------------------ handlers ------------------------------ */

// GET /api/profile/me
const getMyProfile = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const [rows] = await db.query(
      `SELECT u.UserID,
              u.FullName,
              u.Email,
              u.ProfileImage,
              u.IsActive,
              u.RoleID,
              r.RoleName,
              u.CreatedAt
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       WHERE u.UserID = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'User profile not found.');
    }

    return res.status(200).json({
      success: true,
      profile: formatProfile(rows[0]),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve profile');
  }
};

// PUT /api/profile/me
const updateMyProfile = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const [existingRows] = await db.query(
      'SELECT UserID, FullName, ProfileImage FROM Users WHERE UserID = ?',
      [userId]
    );

    if (existingRows.length === 0) {
      return fail(res, 404, 'User profile not found.');
    }

    const existing = existingRows[0];

    const rawName = req.body.FullName ?? req.body.fullName;
    const rawImage = req.body.ProfileImage ?? req.body.profileImage;

    const nextFullName =
      rawName !== undefined ? String(rawName).trim() : existing.FullName;

    if (!nextFullName) {
      return fail(res, 400, 'Full name cannot be empty.');
    }

    const nextProfileImage =
      rawImage !== undefined
        ? String(rawImage).trim() || null
        : existing.ProfileImage;

    await db.query(
      `UPDATE Users
       SET FullName = ?, ProfileImage = ?
       WHERE UserID = ?`,
      [nextFullName, nextProfileImage, userId]
    );

    const [updatedRows] = await db.query(
      `SELECT u.UserID,
              u.FullName,
              u.Email,
              u.ProfileImage,
              u.IsActive,
              u.RoleID,
              r.RoleName,
              u.CreatedAt
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       WHERE u.UserID = ?`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: formatProfile(updatedRows[0]),
    });
  } catch (error) {
    return serverError(res, error, 'update profile');
  }
};

// PUT /api/profile/password
const changeMyPassword = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const currentPassword =
      req.body.currentPassword ?? req.body.CurrentPassword ?? '';
    const newPassword = req.body.newPassword ?? req.body.NewPassword ?? '';

    if (!currentPassword || !newPassword) {
      return fail(
        res,
        400,
        'Both currentPassword and newPassword are required.'
      );
    }

    if (String(newPassword).length < 6) {
      return fail(
        res,
        400,
        'New password must be at least 6 characters long.'
      );
    }

    const [rows] = await db.query(
      'SELECT UserID, PasswordHash FROM Users WHERE UserID = ?',
      [userId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'User not found.');
    }

    const isMatch = await bcrypt.compare(
      String(currentPassword),
      rows[0].PasswordHash
    );
    if (!isMatch) {
      return fail(res, 401, 'Current password is incorrect.');
    }

    const hashedPassword = await bcrypt.hash(String(newPassword), 10);

    await db.query('UPDATE Users SET PasswordHash = ? WHERE UserID = ?', [
      hashedPassword,
      userId,
    ]);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'change password');
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
};