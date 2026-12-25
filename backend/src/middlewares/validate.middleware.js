const validateRegisterStudent = (req, res, next) => {
  const { FullName, Email, Password } = req.body;

  if (!FullName || !Email || !Password) {
    return res.status(400).json({
      success: false,
      message: 'FullName, Email, and Password are required.',
    });
  }

  req.body.FullName = FullName.trim();
  req.body.Email = Email.trim().toLowerCase();
  return next();
};

const validateRegisterInstructor = (req, res, next) => {
  const {
    FullName,
    Email,
    Password,
    Categories,
    ProposedCourse,
    ExperienceYears,
    ExperienceBio,
  } = req.body;

  if (
    !FullName ||
    !Email ||
    !Password ||
    !Categories ||
    !ProposedCourse ||
    ExperienceYears === undefined ||
    ExperienceYears === null ||
    !ExperienceBio
  ) {
    return res.status(400).json({
      success: false,
      message:
        'FullName, Email, Password, Categories, ProposedCourse, ExperienceYears, and ExperienceBio are required.',
    });
  }

  const years = Number(ExperienceYears);
  if (Number.isNaN(years) || years < 0) {
    return res.status(400).json({
      success: false,
      message: 'ExperienceYears must be a non-negative number.',
    });
  }

  const categoriesFormatted = Array.isArray(Categories)
    ? Categories.join(', ')
    : String(Categories).trim();

  if (!categoriesFormatted) {
    return res.status(400).json({
      success: false,
      message: 'At least one category must be provided.',
    });
  }

  req.body.FullName = FullName.trim();
  req.body.Email = Email.trim().toLowerCase();
  req.body.CategoriesFormatted = categoriesFormatted;
  req.body.ProposedCourse = String(ProposedCourse).trim();
  req.body.ExperienceYears = years;
  req.body.ExperienceBio = String(ExperienceBio).trim();
  return next();
};

const validateRegisterAdmin = (req, res, next) => {
  const { FullName, Email, Password, setupkey } = req.body;

  const isAuthenticatedAdmin = req.user && req.user.RoleName === 'Administrator';
  const hasValidSetupKey =
    Boolean(process.env.ADMIN_SETUP_KEY) &&
    setupkey === process.env.ADMIN_SETUP_KEY;

  if (!isAuthenticatedAdmin && !hasValidSetupKey) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Administrator token or valid setupkey required.',
    });
  }

  if (!FullName || !Email || !Password) {
    return res.status(400).json({
      success: false,
      message: 'FullName, Email, and Password are required.',
    });
  }

  req.body.FullName = FullName.trim();
  req.body.Email = Email.trim().toLowerCase();
  return next();
};

const validateLogin = (req, res, next) => {
  const { Email, Password } = req.body;

  if (!Email || !Password) {
    return res.status(400).json({
      success: false,
      message: 'Email and Password are required.',
    });
  }

  req.body.Email = Email.trim().toLowerCase();
  return next();
};

module.exports = {
  validateRegisterStudent,
  validateRegisterInstructor,
  validateRegisterAdmin,
  validateLogin,
};