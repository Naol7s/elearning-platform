
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

// Load and validate the authenticated user
const loadAuthenticatedUser = async (req) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      errorStatus: 401,
      message: 'Access denied. No token provided.',
    };
  }

  const token = authHeader.split(' ')[1];

  const decoded = jwt.verify(token, JWT_SECRET);

  const [rows] = await db.query(
    `SELECT u.UserID, u.FullName, u.Email, u.IsActive,
            u.RoleID, r.RoleName
     FROM Users u
     JOIN Role r ON u.RoleID = r.RoleID
     WHERE u.UserID = ?`,
    [decoded.UserID]
  );

  if (rows.length === 0) {
    return {
      errorStatus: 401,
      message: 'User account not found.',
    };
  }

  if (!rows[0].IsActive) {
    return {
      errorStatus: 403,
      message: 'Account is inactive.',
    };
  }

  return {
    user: {
      UserID: rows[0].UserID,
      FullName: rows[0].FullName,
      Email: rows[0].Email,
      IsActive: Boolean(rows[0].IsActive),
      RoleID: rows[0].RoleID,
      RoleName: rows[0].RoleName,
    },
  };
};

// Required authentication
const authorization = async (req, res, next) => {
  try {
    const result = await loadAuthenticatedUser(req);

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        success: false,
        message: result.message,
      });
    }

    req.user = result.user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your token has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid token. Authentication failed.',
    });
  }
};

// Optional authentication
// Visitors can continue without a token.
// Authenticated users get req.user populated.
const optionalAuthorization = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const result = await loadAuthenticatedUser(req);

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        success: false,
        message: result.message,
      });
    }

    req.user = result.user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your token has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid token. Authentication failed.',
    });
  }
};

// Administrator-only authentication
const adminOnly = async (req, res, next) => {
  try {
    const result = await loadAuthenticatedUser(req);

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        success: false,
        message: result.message,
      });
    }

    req.user = result.user;

    const roleName = String(req.user.RoleName).toLowerCase();

    if (roleName !== 'administrator' && roleName !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden. Administrators only.',
      });
    }

    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your token has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid token. Authentication failed.',
    });
  }
};

module.exports = {
  authorization,
  optionalAuthorization,
  adminOnly,
};
