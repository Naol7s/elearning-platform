
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const {
  sendVerificationEmail,
} = require('./emailVerification.controller');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_i_am';

const signToken = (user) =>
  jwt.sign(
    {
      UserID: user.UserID,
      RoleID: user.RoleID,
      RoleName: user.RoleName,
    },
    JWT_SECRET,
    { expiresIn: '1d' }
  );

// ---------------------------------------------
// VALIDATION HELPERS
// ---------------------------------------------

const isStrongPassword = (password) => {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
};

const isValidEmail = (email) => {
  return (
    typeof email === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
};

const passwordError = {
  success: false,
  message:
    'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character.',
};

const emailError = {
  success: false,
  message: 'Please provide a valid email address.',
};

const existingEmailError = {
  success: false,
  message: 'An account with this email already exists.',
};

// ---------------------------------------------
// 1. STUDENT REGISTRATION
// ---------------------------------------------

const registerStudent = async (req, res) => {
  try {
    const { FullName, Email, Password, ProfileImage } = req.body;

    if (!isValidEmail(Email)) {
      return res.status(400).json(emailError);
    }

    if (!isStrongPassword(Password)) {
      return res.status(400).json(passwordError);
    }

    const normalizedEmail = Email.trim().toLowerCase();

    const [existingUsers] = await db.query(
      'SELECT UserID FROM Users WHERE Email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json(existingEmailError);
    }

    const [roles] = await db.query(
      'SELECT RoleID, RoleName FROM Role WHERE RoleName = ?',
      ['Student']
    );

    if (roles.length === 0) {
      return res.status(500).json({
        success: false,
        message: 'Student role is not configured in the Role table.',
      });
    }

    const studentRole = roles[0];
    const passwordHash = await bcrypt.hash(Password, 10);

    const [result] = await db.query(
      `INSERT INTO Users
        (FullName, Email, PasswordHash, ProfileImage,
         IsActive, EmailVerified, RoleID)
       VALUES (?, ?, ?, ?, TRUE, FALSE, ?)`,
      [
        FullName,
        normalizedEmail,
        passwordHash,
        ProfileImage || null,
        studentRole.RoleID,
      ]
    );

    const userPayload = {
      UserID: result.insertId,
      FullName,
      Email: normalizedEmail,
      ProfileImage: ProfileImage || null,
      IsActive: true,
      EmailVerified: false,
      RoleID: studentRole.RoleID,
      RoleName: studentRole.RoleName,
    };

    // Send verification email after account creation.
    let emailSent = true;

    try {
      await sendVerificationEmail(userPayload);
    } catch (emailError) {
      emailSent = false;
      console.error('Student verification email error:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? 'Registration successful. Please check your email and verify your account before logging in.'
        : 'Your account was created, but the verification email could not be sent. Please contact support.',
      emailSent,
      user: userPayload,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json(existingEmailError);
    }

    console.error('registerStudent error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error during student registration.',
    });
  }
};

// ---------------------------------------------
// 2. INSTRUCTOR REGISTRATION
// ---------------------------------------------

const registerInstructor = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const {
      FullName,
      Email,
      Password,
      ProfileImage,
      CategoriesFormatted,
      ProposedCourse,
      ExperienceYears,
      ExperienceBio,
    } = req.body;

    if (!isValidEmail(Email)) {
      return res.status(400).json(emailError);
    }

    if (!isStrongPassword(Password)) {
      return res.status(400).json(passwordError);
    }

    const normalizedEmail = Email.trim().toLowerCase();

    connection = await db.getConnection();

    const [existingUsers] = await connection.query(
      'SELECT UserID FROM Users WHERE Email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json(existingEmailError);
    }

    const [roles] = await connection.query(
      'SELECT RoleID, RoleName FROM Role WHERE RoleName = ?',
      ['Instructor']
    );

    if (roles.length === 0) {
      return res.status(500).json({
        success: false,
        message: 'Instructor role is not configured in the Role table.',
      });
    }

    const instructorRole = roles[0];
    const passwordHash = await bcrypt.hash(Password, 10);

    await connection.beginTransaction();
    transactionStarted = true;

    const [userResult] = await connection.query(
      `INSERT INTO Users
        (FullName, Email, PasswordHash, ProfileImage,
         IsActive, EmailVerified, RoleID)
       VALUES (?, ?, ?, ?, FALSE, FALSE, ?)`,
      [
        FullName,
        normalizedEmail,
        passwordHash,
        ProfileImage || null,
        instructorRole.RoleID,
      ]
    );

    const newUserId = userResult.insertId;

    const [appResult] = await connection.query(
      `INSERT INTO Instructor_Application
        (UserID, Categories, ProposedCourse, ExperienceYears,
         ExperienceBio, Status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [
        newUserId,
        CategoriesFormatted,
        ProposedCourse,
        ExperienceYears,
        ExperienceBio,
      ]
    );

    await connection.commit();
    transactionStarted = false;

    const userPayload = {
      UserID: newUserId,
      FullName,
      Email: normalizedEmail,
      ProfileImage: ProfileImage || null,
      IsActive: false,
      EmailVerified: false,
      RoleID: instructorRole.RoleID,
      RoleName: instructorRole.RoleName,
    };

    // Send verification email after the transaction commits.
    let emailSent = true;

    try {
      await sendVerificationEmail(userPayload);
    } catch (emailError) {
      emailSent = false;
      console.error('Instructor verification email error:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? 'Instructor application submitted. Please verify your email. Your account will also require administrator approval.'
        : 'Your application was created, but the verification email could not be sent. Please contact support.',
      emailSent,
      application: {
        ApplicationID: appResult.insertId,
        UserID: newUserId,
        FullName,
        Email: normalizedEmail,
        Categories: CategoriesFormatted,
        ProposedCourse,
        ExperienceYears,
        ExperienceBio,
        Status: 'Pending',
        IsActive: false,
        EmailVerified: false,
        RoleName: instructorRole.RoleName,
      },
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          'Instructor registration rollback error:',
          rollbackError
        );
      }
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json(existingEmailError);
    }

    console.error('registerInstructor error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error during instructor registration.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ---------------------------------------------
// 3. ADMINISTRATOR REGISTRATION
// ---------------------------------------------

const registerAdmin = async (req, res) => {
  try {
    const { FullName, Email, Password, ProfileImage } = req.body;

    if (!isValidEmail(Email)) {
      return res.status(400).json(emailError);
    }

    if (!isStrongPassword(Password)) {
      return res.status(400).json(passwordError);
    }

    const normalizedEmail = Email.trim().toLowerCase();

    const [existingUsers] = await db.query(
      'SELECT UserID FROM Users WHERE Email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json(existingEmailError);
    }

    const [roles] = await db.query(
      'SELECT RoleID, RoleName FROM Role WHERE RoleName = ?',
      ['Administrator']
    );

    if (roles.length === 0) {
      return res.status(500).json({
        success: false,
        message: 'Administrator role is not configured in the Role table.',
      });
    }

    const adminRole = roles[0];
    const passwordHash = await bcrypt.hash(Password, 10);

    const [result] = await db.query(
      `INSERT INTO Users
        (FullName, Email, PasswordHash, ProfileImage,
         IsActive, EmailVerified, RoleID)
       VALUES (?, ?, ?, ?, TRUE, FALSE, ?)`,
      [
        FullName,
        normalizedEmail,
        passwordHash,
        ProfileImage || null,
        adminRole.RoleID,
      ]
    );

    const userPayload = {
      UserID: result.insertId,
      FullName,
      Email: normalizedEmail,
      ProfileImage: ProfileImage || null,
      IsActive: true,
      EmailVerified: false,
      RoleID: adminRole.RoleID,
      RoleName: adminRole.RoleName,
    };

    let emailSent = true;

    try {
      await sendVerificationEmail(userPayload);
    } catch (emailError) {
      emailSent = false;
      console.error('Administrator verification email error:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? 'Administrator account created. Please verify your email before logging in.'
        : 'Your account was created, but the verification email could not be sent. Please contact support.',
      emailSent,
      user: userPayload,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json(existingEmailError);
    }

    console.error('registerAdmin error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error during administrator registration.',
    });
  }
};

// ---------------------------------------------
// 4. UNIFIED LOGIN
// ---------------------------------------------

const login = async (req, res) => {
  try {
    const { Email, Password } = req.body;

    if (!isValidEmail(Email) || !Password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address and password.',
      });
    }

    const normalizedEmail = Email.trim().toLowerCase();

    const [rows] = await db.query(
      `SELECT u.UserID, u.FullName, u.Email, u.PasswordHash,
              u.ProfileImage, u.IsActive, u.EmailVerified,
              u.RoleID, r.RoleName
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       WHERE u.Email = ?`,
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(
      Password,
      user.PasswordHash
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Email verification must happen before login.
    if (!user.EmailVerified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message:
          'Please verify your email address before logging in. Check your inbox for the verification link.',
      });
    }

    // Instructor approval remains a separate requirement.
    if (!user.IsActive) {
      return res.status(403).json({
        success: false,
        message:
          user.RoleName === 'Instructor'
            ? 'Your email is verified, but your instructor application is pending administrator approval.'
            : 'This account is inactive.',
      });
    }

    const userPayload = {
      UserID: user.UserID,
      FullName: user.FullName,
      Email: user.Email,
      ProfileImage: user.ProfileImage,
      IsActive: Boolean(user.IsActive),
      EmailVerified: Boolean(user.EmailVerified),
      RoleID: user.RoleID,
      RoleName: user.RoleName,
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token: signToken(userPayload),
      user: userPayload,
    });
  } catch (error) {
    console.error('login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error during login.',
    });
  }
};

module.exports = {
  registerStudent,
  registerInstructor,
  registerAdmin,
  login,
};
