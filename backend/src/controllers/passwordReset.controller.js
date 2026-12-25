
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const transporter = require('../config/mailer');

const RESET_TOKEN_EXPIRY_MINUTES = 15;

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

const genericResponse = {
    success: true,
    message: 'If an account exists with that email, a password reset link has been sent.',
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
    const { Email } = req.body;

    if (typeof Email !== 'string' || !Email.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Please provide your email address.',
        });
    }

    try {
        const [users] = await db.query(
            `SELECT UserID, FullName, Email
             FROM Users
             WHERE Email = ? AND IsActive = TRUE
             LIMIT 1`,
            [Email.trim()]
        );

        // Always return the same response if the account does not exist.
        if (users.length === 0) {
            return res.status(200).json(genericResponse);
        }

        const user = users[0];

        // Generate a secure random token.
        const rawToken = crypto.randomBytes(32).toString('hex');

        // Store only the token hash in the database.
        const hashedToken = crypto
            .createHash('sha256')
            .update(rawToken)
            .digest('hex');

        const expiresAt = new Date(
            Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
        );

        // Invalidate previous unused reset tokens.
        await db.query(
            `UPDATE Password_Reset_Token
             SET IsUsed = TRUE
             WHERE UserID = ? AND IsUsed = FALSE`,
            [user.UserID]
        );

        // Save the new hashed token.
        await db.query(
            `INSERT INTO Password_Reset_Token
             (Token, ExpiresAt, IsUsed, UserID)
             VALUES (?, ?, FALSE, ?)`,
            [hashedToken, expiresAt, user.UserID]
        );

        const frontendUrl = process.env.FRONTEND_URL;

        if (!frontendUrl) {
            throw new Error('FRONTEND_URL is not configured.');
        }

        const resetUrl =
            `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

        try {
            await transporter.sendMail({
                from: `"SyntaxCraft" <${process.env.EMAIL_USER}>`,
                to: user.Email,
                subject: 'Reset your SyntaxCraft password',
                text: `Hello ${user.FullName},

We received a request to reset your SyntaxCraft password.

Use the following link to reset your password:

${resetUrl}

This link expires in 15 minutes and can only be used once.

If you did not request a password reset, you can ignore this email.

SyntaxCraft Team`,
                html: `
                    <h2>Password Reset Request</h2>
                    <p>Hello ${user.FullName},</p>
                    <p>We received a request to reset your SyntaxCraft password.</p>
                    <p>
                        <a href="${resetUrl}">Reset My Password</a>
                    </p>
                    <p>This link expires in 15 minutes and can only be used once.</p>
                    <p>If you did not request this, you can ignore this email.</p>
                    <p>SyntaxCraft Team</p>
                `,
            });
        } catch (emailError) {
            // Invalidate the token if the email could not be sent.
            await db.query(
                `UPDATE Password_Reset_Token
                 SET IsUsed = TRUE
                 WHERE Token = ?`,
                [hashedToken]
            );

            throw emailError;
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.error('Forgot password error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to process your password reset request. Please try again.',
        });
    }
};


// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
    const { token, Password } = req.body;

    if (!token || typeof token !== 'string') {
        return res.status(400).json({
            success: false,
            message: 'A valid reset token is required.',
        });
    }

    if (!isStrongPassword(Password)) {
        return res.status(400).json({
            success: false,
            message: 'Password must contain at least 8 characters, including uppercase, lowercase, a number, and a special character.',
        });
    }

    let connection;

    try {
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Find a valid, unused, unexpired token and lock its row.
        const [tokens] = await connection.query(
            `SELECT TokenID, UserID
             FROM Password_Reset_Token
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
                message: 'This password reset link is invalid, expired, or already used.',
            });
        }

        const resetRecord = tokens[0];

        const passwordHash = await bcrypt.hash(Password, 10);

        // Update the user's password.
        await connection.query(
            `UPDATE Users
             SET PasswordHash = ?
             WHERE UserID = ?`,
            [passwordHash, resetRecord.UserID]
        );

        // Mark all unused reset tokens for this user as used.
        await connection.query(
            `UPDATE Password_Reset_Token
             SET IsUsed = TRUE
             WHERE UserID = ? AND IsUsed = FALSE`,
            [resetRecord.UserID]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: 'Your password has been reset successfully. You can now log in.',
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Reset password error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to reset your password. Please try again.',
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


module.exports = {
    forgotPassword,
    resetPassword,
};
