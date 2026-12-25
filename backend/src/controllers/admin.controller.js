
const db = require('../config/db');

// 1. List all users (with role info)
const getAllUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.UserID, u.FullName, u.Email, u.ProfileImage,
              u.IsActive, u.RoleID, r.RoleName
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       ORDER BY u.UserID DESC`
    );

    const users = rows.map((user) => ({
      ...user,
      IsActive: Boolean(user.IsActive),
    }));

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    console.error('getAllUsers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching users.',
    });
  }
};

// 2. Activate or deactivate a user account
const setUserActiveStatus = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { IsActive } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId parameter is required.',
      });
    }

    if (typeof IsActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'IsActive must be a boolean.',
      });
    }

    const [users] = await db.query(
      'SELECT UserID, FullName, Email, IsActive, RoleID FROM Users WHERE UserID = ?',
      [userId]
    );
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    await db.query('UPDATE Users SET IsActive = ? WHERE UserID = ?', [
      IsActive,
      userId,
    ]);

    return res.status(200).json({
      success: true,
      message: IsActive ? 'User account activated.' : 'User account deactivated.',
      user: {
        ...users[0],
        IsActive,
      },
    });
  } catch (error) {
    console.error('setUserActiveStatus error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while updating user status.',
    });
  }
};

// 3. List instructor applications (defaults to 'Pending' if Status query is omitted)
const getInstructorApplications = async (req, res) => {
  try {
    const statusFilter = req.query.status || 'Pending';

    const [rows] = await db.query(
      `SELECT ia.ApplicationID, ia.UserID, ia.Categories, ia.ProposedCourse,
              ia.ExperienceYears, ia.ExperienceBio, ia.Status,
              u.FullName, u.Email, u.ProfileImage, u.IsActive
       FROM Instructor_Application ia
       JOIN Users u ON ia.UserID = u.UserID
       WHERE ia.Status = ?
       ORDER BY ia.ApplicationID DESC`,
      [statusFilter]
    );

    const applications = rows.map((app) => ({
      ...app,
      IsActive: Boolean(app.IsActive),
    }));

    return res.status(200).json({
      success: true,
      applications,
    });
  } catch (error) {
    console.error('getInstructorApplications error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching instructor applications.',
    });
  }
};

// Review a single instructor application with applicant details
const reviewInstructorApplication = async (req, res) => {
  try {
    const applicationId = Number(req.params.applicationId);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid applicationId parameter is required.',
      });
    }

    const [rows] = await db.query(
      `SELECT ia.ApplicationID, ia.UserID, ia.Categories, ia.ProposedCourse,
              ia.ExperienceYears, ia.ExperienceBio, ia.Status,
              u.FullName, u.Email, u.ProfileImage, u.IsActive
       FROM Instructor_Application ia
       JOIN Users u ON ia.UserID = u.UserID
       WHERE ia.ApplicationID = ?`,
      [applicationId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Instructor application not found.',
      });
    }

    const application = {
      ...rows[0],
      IsActive: Boolean(rows[0].IsActive),
    };

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    console.error('reviewInstructorApplication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while reviewing instructor application.',
    });
  }
};

// Approve an instructor application and activate the instructor account
const approveInstructorApplication = async (req, res) => {
  const connection = await db.getConnection();
  let inTransaction = false;

  try {
    const applicationId = Number(req.params.applicationId);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid applicationId parameter is required.',
      });
    }

    const [apps] = await connection.query(
      `SELECT ApplicationID, UserID, Status
       FROM Instructor_Application
       WHERE ApplicationID = ?`,
      [applicationId]
    );

    if (apps.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Instructor application not found.',
      });
    }

    const application = apps[0];

    await connection.beginTransaction();
    inTransaction = true;

    await connection.query(
      `UPDATE Instructor_Application
       SET Status = 'Approved'
       WHERE ApplicationID = ?`,
      [applicationId]
    );

    await connection.query(
      `UPDATE Users
       SET IsActive = TRUE
       WHERE UserID = ?`,
      [application.UserID]
    );

    await connection.commit();
    inTransaction = false;

    return res.status(200).json({
      success: true,
      message: 'Instructor application approved and user account activated.',
      application: {
        ApplicationID: applicationId,
        UserID: application.UserID,
        Status: 'Approved',
        IsActive: true,
      },
    });
  } catch (error) {
    if (inTransaction) {
      await connection.rollback();
    }
    console.error('approveInstructorApplication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while approving instructor application.',
    });
  } finally {
    connection.release();
  }
};

// Reject an instructor application without activating the user account
const rejectInstructorApplication = async (req, res) => {
  const connection = await db.getConnection();
  let inTransaction = false;

  try {
    const applicationId = Number(req.params.applicationId);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid applicationId parameter is required.',
      });
    }

    const [apps] = await connection.query(
      `SELECT ApplicationID, UserID, Status
       FROM Instructor_Application
       WHERE ApplicationID = ?`,
      [applicationId]
    );

    if (apps.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Instructor application not found.',
      });
    }

    const application = apps[0];

    await connection.beginTransaction();
    inTransaction = true;

    await connection.query(
      `UPDATE Instructor_Application
       SET Status = 'Rejected'
       WHERE ApplicationID = ?`,
      [applicationId]
    );

    await connection.commit();
    inTransaction = false;

    return res.status(200).json({
      success: true,
      message: 'Instructor application rejected.',
      application: {
        ApplicationID: applicationId,
        UserID: application.UserID,
        Status: 'Rejected',
      },
    });
  } catch (error) {
    if (inTransaction) {
      await connection.rollback();
    }
    console.error('rejectInstructorApplication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while rejecting instructor application.',
    });
  } finally {
    connection.release();
  }
};
module.exports = {
  getAllUsers,
  setUserActiveStatus,
  getInstructorApplications,
  reviewInstructorApplication,
  approveInstructorApplication,
  rejectInstructorApplication,
};