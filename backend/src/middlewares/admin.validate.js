const validateUserIdParam = (req, res, next) => {
  const userId = Number(req.params.userId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid userId parameter is required.',
    });
  }

  req.params.userId = userId;
  return next();
};

const validateSetUserActiveStatus = (req, res, next) => {
  const { IsActive } = req.body;

  if (typeof IsActive !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'IsActive must be a boolean.',
    });
  }

  return next();
};

const validateApplicationIdParam = (req, res, next) => {
  const applicationId = Number(req.params.applicationId);

  if (!Number.isInteger(applicationId) || applicationId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid applicationId parameter is required.',
    });
  }

  req.params.applicationId = applicationId;
  return next();
};

module.exports = {
  validateUserIdParam,
  validateSetUserActiveStatus,
  validateApplicationIdParam,
};