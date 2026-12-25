
const crypto = require('crypto');
const db = require('../config/db');
const transporter = require('../config/mailer');

const FRONTEND_URL =
  process.env.FRONTEND_URL || 'http://localhost:5173';

const escapeHTML = (value = '') => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
};

// --------------------------------------------------
// SEND VERIFICATION EMAIL
// --------------------------------------------------

const sendVerificationEmail = async (user) => {
  const { UserID, FullName, Email } = user;

  const rawToken = crypto.randomBytes(32).toString('hex');

  const hashedToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');

  // Invalidate previous unused tokens.
  await db.query(
    `UPDATE Email_Verification_Token
     SET IsUsed = TRUE
     WHERE UserID = ? AND IsUsed = FALSE`,
    [UserID]
  );

  // Save the new token with a 24-hour expiry.
  await db.query(
    `INSERT INTO Email_Verification_Token
      (Token, ExpiresAt, IsUsed, UserID)
     VALUES (?, DATE_ADD(NOW(), INTERVAL 24 HOUR), FALSE, ?)`,
    [hashedToken, UserID]
  );

  const verificationLink =
    `${FRONTEND_URL}/verify-email?token=${rawToken}`;

  const safeName = escapeHTML(FullName || 'User');

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: Email,
      subject: 'Verify Your SyntaxCraft Email Address',

      text: `
Hello ${FullName || 'User'},

Thank you for registering with SyntaxCraft.

Please verify your email address using this link:

${verificationLink}

This link expires in 24 hours.

If you did not create this account, you can ignore this email.

SyntaxCraft Team
      `,

      html: `
        <div style="
          max-width: 600px;
          margin: 20px auto;
          padding: 30px;
          font-family: Arial, sans-serif;
          color: #1e293b;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
        ">
          <h2 style="color: #2563eb;">
            Welcome to SyntaxCraft!
          </h2>

          <p>Hello ${safeName},</p>

          <p>
            Thank you for creating your SyntaxCraft account.
            Please verify your email address to activate your account.
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a
              href="${verificationLink}"
              style="
                display: inline-block;
                padding: 14px 28px;
                background-color: #2563eb;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
              "
            >
              Verify My Email
            </a>
          </div>

          <p>
            This verification link expires in 24 hours.
          </p>

          <p style="font-size: 13px; color: #64748b;">
            If the button does not work, copy and paste this link
            into your browser:
            <br />
            ${verificationLink}
          </p>

          <hr style="border: 0; border-top: 1px solid #e2e8f0;" />

          <p style="font-size: 13px; color: #64748b;">
            SyntaxCraft Team
          </p>
        </div>
      `,
    });

    return true;
  } catch (error) {
    // Invalidate the token if email delivery fails.
    await db.query(
      `UPDATE Email_Verification_Token
       SET IsUsed = TRUE
       WHERE Token = ?`,
      [hashedToken]
    );

    throw error;
  }
};

// --------------------------------------------------
// VERIFY EMAIL
// --------------------------------------------------

const verifyEmail = async (req, res) => {
  let connection;

  try {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'A valid verification token is required.',
      });
    }

    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [tokens] = await connection.query(
      `SELECT TokenID, UserID
       FROM Email_Verification_Token
       WHERE Token = ?
         AND IsUsed = FALSE
         AND ExpiresAt > NOW()
       LIMIT 1
       FOR UPDATE`,
      [hashedToken]
    );

    if (tokens.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          'This verification link is invalid, expired, or already used.',
      });
    }

    const verification = tokens[0];

    await connection.query(
      `UPDATE Users
       SET EmailVerified = TRUE
       WHERE UserID = ?`,
      [verification.UserID]
    );

    await connection.query(
      `UPDATE Email_Verification_Token
       SET IsUsed = TRUE
       WHERE UserID = ?`,
      [verification.UserID]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message:
        'Your email address has been verified successfully. You can now log in.',
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          'Email verification rollback error:',
          rollbackError
        );
      }
    }

    console.error('verifyEmail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to verify your email address.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// --------------------------------------------------
// RESEND VERIFICATION EMAIL
// --------------------------------------------------

const resendVerificationEmail = async (req, res) => {
  try {
    const { Email } = req.body;

    if (
      !Email ||
      typeof Email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(Email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const normalizedEmail = Email.trim().toLowerCase();

    const [users] = await db.query(
      `SELECT UserID, FullName, Email
       FROM Users
       WHERE LOWER(Email) = ?
         AND EmailVerified = FALSE
       LIMIT 1`,
      [normalizedEmail]
    );

    // Use the same response whether the account exists,
    // is already verified, or has no matching email.
    if (users.length > 0) {
      try {
        await sendVerificationEmail(users[0]);
      } catch (emailError) {
        console.error(
          'Resend verification email error:',
          emailError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message:
        'If an unverified account exists with that email address, a new verification link will be sent.',
    });
  } catch (error) {
    console.error('resendVerificationEmail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to process your request. Please try again later.',
    });
  }
};

module.exports = {
  sendVerificationEmail,
  verifyEmail,
  resendVerificationEmail,
};
