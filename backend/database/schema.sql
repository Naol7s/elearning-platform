
-- CREATE DATABASE IF NOT EXISTS elearning
--   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE elearning;

-- -- ============================================================
-- -- GROUP 1: USERS AND ACCESS

-- 1. ROLE
CREATE TABLE Role (
  RoleID    INT AUTO_INCREMENT PRIMARY KEY,
  RoleName  VARCHAR(30) NOT NULL UNIQUE
);

-- 2. USERS (named Users because USER is a reserved word in MySQL)
CREATE TABLE Users (
  UserID        INT AUTO_INCREMENT PRIMARY KEY,
  FullName      VARCHAR(100) NOT NULL,
  Email         VARCHAR(100) NOT NULL UNIQUE,
  PasswordHash  VARCHAR(255) NOT NULL,          -- bcrypt hash, never plain text
  ProfileImage  VARCHAR(255) NULL,
  IsActive      BOOLEAN NOT NULL DEFAULT TRUE,  -- soft delete keeps history
  CreatedAt     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  RoleID        INT NOT NULL,
  FOREIGN KEY (RoleID) REFERENCES Role(RoleID)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- INSTRUCTOR APPLICATION
CREATE TABLE Instructor_Application (
  ApplicationID    INT AUTO_INCREMENT PRIMARY KEY,
  Categories       VARCHAR(255) NOT NULL,
  ProposedCourse   VARCHAR(150) NOT NULL,
  ExperienceYears  INT NOT NULL,
  ExperienceBio    TEXT NOT NULL,
  Status           VARCHAR(20) NOT NULL DEFAULT 'Pending',
  SubmittedAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ReviewedAt       DATETIME NULL,
  ReviewedBy       INT NULL,
  UserID           INT NOT NULL,
  CONSTRAINT chk_app_status CHECK (Status IN ('Pending','Approved','Rejected')),
  CONSTRAINT chk_app_years  CHECK (ExperienceYears >= 0),
  FOREIGN KEY (UserID)     REFERENCES Users(UserID) ON DELETE CASCADE,
  FOREIGN KEY (ReviewedBy) REFERENCES Users(UserID) ON DELETE SET NULL
);

-- 3. PASSWORD_RESET_TOKEN
CREATE TABLE Password_Reset_Token (
  TokenID    INT AUTO_INCREMENT PRIMARY KEY,
  Token      VARCHAR(255) NOT NULL UNIQUE,
  ExpiresAt  DATETIME NOT NULL,
  IsUsed     BOOLEAN NOT NULL DEFAULT FALSE,
  UserID     INT NOT NULL,
  FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
);

-- ============================================================
-- GROUP 2: COURSE CONTENT
-- ============================================================

-- 4. CATEGORY
CREATE TABLE Category (
  CategoryID   INT AUTO_INCREMENT PRIMARY KEY,
  Name         VARCHAR(80) NOT NULL UNIQUE,
  Description  TEXT NULL
);

-- 5. COURSE
CREATE TABLE Course (
  CourseID           INT AUTO_INCREMENT PRIMARY KEY,
  Title              VARCHAR(150) NOT NULL,
  Description        TEXT,
  Thumbnail          VARCHAR(255) NULL,
  Objectives         TEXT,
  Difficulty         VARCHAR(20) NOT NULL DEFAULT 'Beginner',
  EstimatedDuration  INT NULL,                  -- hours
  IsPublished        BOOLEAN NOT NULL DEFAULT FALSE,
  IsFeatured         BOOLEAN NOT NULL DEFAULT FALSE,
  CreatedAt          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CategoryID         INT NOT NULL,
  InstructorID       INT NOT NULL,
  CONSTRAINT chk_course_difficulty
    CHECK (Difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  CONSTRAINT chk_course_duration
    CHECK (EstimatedDuration IS NULL OR EstimatedDuration > 0),
  FOREIGN KEY (CategoryID)   REFERENCES Category(CategoryID) ON DELETE RESTRICT,
  FOREIGN KEY (InstructorID) REFERENCES Users(UserID)        ON DELETE RESTRICT,
  FULLTEXT INDEX ft_course_search (Title, Description)   -- supports course search
);

-- 6. MODULE
CREATE TABLE Module (
  ModuleID  INT AUTO_INCREMENT PRIMARY KEY,
  Title     VARCHAR(150) NOT NULL,
  OrderNo   INT NOT NULL,
  CourseID  INT NOT NULL,
  CONSTRAINT uq_module_order UNIQUE (CourseID, OrderNo),
  FOREIGN KEY (CourseID) REFERENCES Course(CourseID) ON DELETE CASCADE
);

-- 7. LESSON
CREATE TABLE Lesson (
  LessonID     INT AUTO_INCREMENT PRIMARY KEY,
  Title        VARCHAR(150) NOT NULL,
  Content      LONGTEXT,
  CodeExample  TEXT NULL,
  OrderNo      INT NOT NULL,
  ModuleID     INT NOT NULL,
  CONSTRAINT uq_lesson_order UNIQUE (ModuleID, OrderNo),
  FOREIGN KEY (ModuleID) REFERENCES Module(ModuleID) ON DELETE CASCADE,
  FULLTEXT INDEX ft_lesson_search (Title, Content)       -- supports lesson search
);

-- 8. LEARNING_MATERIAL
CREATE TABLE Learning_Material (
  MaterialID  INT AUTO_INCREMENT PRIMARY KEY,
  FileName    VARCHAR(150) NOT NULL,
  FileURL     VARCHAR(255) NOT NULL,            -- file itself is in cloud storage
  UploadedAt  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LessonID    INT NOT NULL,
  FOREIGN KEY (LessonID) REFERENCES Lesson(LessonID) ON DELETE CASCADE
);

-- ============================================================
-- GROUP 3: STUDENT ACTIVITY
-- ============================================================

-- 9. ENROLLMENT  (resolves User M:N Course)
CREATE TABLE Enrollment (
  EnrollmentID  INT AUTO_INCREMENT PRIMARY KEY,
  EnrolledAt    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Status        VARCHAR(20) NOT NULL DEFAULT 'Active',
  UserID        INT NOT NULL,
  CourseID      INT NOT NULL,
  CONSTRAINT chk_enrollment_status
    CHECK (Status IN ('Active', 'Completed', 'Dropped')),
  CONSTRAINT uq_enrollment UNIQUE (UserID, CourseID),   -- one enrollment per course
  FOREIGN KEY (UserID)   REFERENCES Users(UserID)   ON DELETE RESTRICT,
  FOREIGN KEY (CourseID) REFERENCES Course(CourseID) ON DELETE CASCADE
);

-- 10. LESSON_PROGRESS  (resolves User M:N Lesson)
CREATE TABLE Lesson_Progress (
  ProgressID     INT AUTO_INCREMENT PRIMARY KEY,
  IsCompleted    BOOLEAN NOT NULL DEFAULT FALSE,
  CompletedAt    DATETIME NULL,
  LastVisitedAt  DATETIME NULL,                 -- powers "Continue learning"
  UserID         INT NOT NULL,
  LessonID       INT NOT NULL,
  CONSTRAINT uq_progress UNIQUE (UserID, LessonID),
  FOREIGN KEY (UserID)   REFERENCES Users(UserID)   ON DELETE RESTRICT,
  FOREIGN KEY (LessonID) REFERENCES Lesson(LessonID) ON DELETE CASCADE
);

-- ============================================================
-- GROUP 4: EXERCISES
-- ============================================================

-- 11. EXERCISE
CREATE TABLE Exercise (
  ExerciseID    INT AUTO_INCREMENT PRIMARY KEY,
  Title         VARCHAR(150) NOT NULL,
  Instructions  TEXT NOT NULL,
  StarterCode   TEXT NULL,
  ExerciseType  VARCHAR(20) NOT NULL,
  LessonID      INT NOT NULL,
  CONSTRAINT chk_exercise_type
    CHECK (ExerciseType IN ('HTML', 'CSS', 'JavaScript')),
  FOREIGN KEY (LessonID) REFERENCES Lesson(LessonID) ON DELETE CASCADE
);

-- 12. EXERCISE_TEST_CASE  (rules used for automatic checking)
CREATE TABLE Exercise_Test_Case (
  TestCaseID     INT AUTO_INCREMENT PRIMARY KEY,
  RuleType       VARCHAR(30) NOT NULL,          -- e.g. contains_tag, output_equals
  ExpectedValue  TEXT NOT NULL,
  ErrorMessage   VARCHAR(255) NULL,             -- hint shown when the rule fails
  ExerciseID     INT NOT NULL,
  FOREIGN KEY (ExerciseID) REFERENCES Exercise(ExerciseID) ON DELETE CASCADE
);

-- 13. EXERCISE_SUBMISSION  (resolves User M:N Exercise; retries allowed)
CREATE TABLE Exercise_Submission (
  SubmissionID   INT AUTO_INCREMENT PRIMARY KEY,
  SubmittedCode  TEXT NOT NULL,
  IsCorrect      BOOLEAN NOT NULL,
  Feedback       TEXT NULL,
  SubmittedAt    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UserID         INT NOT NULL,
  ExerciseID     INT NOT NULL,
  FOREIGN KEY (UserID)     REFERENCES Users(UserID)       ON DELETE RESTRICT,
  FOREIGN KEY (ExerciseID) REFERENCES Exercise(ExerciseID) ON DELETE CASCADE
);

-- ============================================================
-- GROUP 5: QUIZZES
-- ============================================================

-- 14. QUIZ
CREATE TABLE Quiz (
  QuizID            INT AUTO_INCREMENT PRIMARY KEY,
  Title             VARCHAR(150) NOT NULL,
  PassMark          INT NOT NULL DEFAULT 50,    -- percent
  TimeLimitMinutes  INT NULL,                   -- NULL = no time limit
  CourseID          INT NOT NULL,
  CONSTRAINT chk_quiz_passmark CHECK (PassMark BETWEEN 0 AND 100),
  CONSTRAINT chk_quiz_time CHECK (TimeLimitMinutes IS NULL OR TimeLimitMinutes > 0),
  FOREIGN KEY (CourseID) REFERENCES Course(CourseID) ON DELETE CASCADE
);

-- 15. QUESTION
CREATE TABLE Question (
  QuestionID     INT AUTO_INCREMENT PRIMARY KEY,
  QuestionText   TEXT NOT NULL,
  QuestionType   VARCHAR(20) NOT NULL,
  CorrectAnswer  VARCHAR(255) NULL,             -- TrueFalse / ShortAnswer only
  Points         INT NOT NULL DEFAULT 1,
  QuizID         INT NOT NULL,
  CONSTRAINT chk_question_type
    CHECK (QuestionType IN ('MultipleChoice', 'TrueFalse', 'ShortAnswer')),
  CONSTRAINT chk_question_points CHECK (Points > 0),
  FOREIGN KEY (QuizID) REFERENCES Quiz(QuizID) ON DELETE CASCADE
);

-- 16. QUESTION_OPTION  (choices for multiple-choice questions)
CREATE TABLE Question_Option (
  OptionID     INT AUTO_INCREMENT PRIMARY KEY,
  OptionText   VARCHAR(255) NOT NULL,
  IsCorrect    BOOLEAN NOT NULL DEFAULT FALSE,
  QuestionID   INT NOT NULL,
  FOREIGN KEY (QuestionID) REFERENCES Question(QuestionID) ON DELETE CASCADE
);

-- 17. QUIZ_ATTEMPT  (resolves User M:N Quiz; retries allowed)
CREATE TABLE Quiz_Attempt (
  AttemptID    INT AUTO_INCREMENT PRIMARY KEY,
  Score        DECIMAL(5,2) NULL,
  IsPassed     BOOLEAN NULL,
  StartedAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  SubmittedAt  DATETIME NULL,
  UserID       INT NOT NULL,
  QuizID       INT NOT NULL,
  CONSTRAINT chk_attempt_score CHECK (Score IS NULL OR Score BETWEEN 0 AND 100),
  FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE RESTRICT,
  FOREIGN KEY (QuizID) REFERENCES Quiz(QuizID)  ON DELETE CASCADE
);

-- 18. QUIZ_ANSWER
CREATE TABLE Quiz_Answer (
  AnswerID          INT AUTO_INCREMENT PRIMARY KEY,
  AnswerText        VARCHAR(255) NULL,          -- short-answer / true-false text
  IsCorrect         BOOLEAN NULL,
  PointsEarned      INT NOT NULL DEFAULT 0,
  AttemptID         INT NOT NULL,
  QuestionID        INT NOT NULL,
  SelectedOptionID  INT NULL,                   -- NULL for non multiple-choice
  CONSTRAINT uq_answer UNIQUE (AttemptID, QuestionID),  -- one answer per question
  FOREIGN KEY (AttemptID)        REFERENCES Quiz_Attempt(AttemptID)     ON DELETE CASCADE,
  FOREIGN KEY (QuestionID)       REFERENCES Question(QuestionID)        ON DELETE CASCADE,
  FOREIGN KEY (SelectedOptionID) REFERENCES Question_Option(OptionID)   ON DELETE SET NULL
);

-- ============================================================
-- GROUP 6: CERTIFICATES, REVIEWS, REPORTS
-- ============================================================

-- 19. CERTIFICATE
CREATE TABLE Certificate (
  CertificateID    INT AUTO_INCREMENT PRIMARY KEY,
  CertificateCode  VARCHAR(40) NOT NULL UNIQUE,  -- used by verification page / QR
  IssuedAt         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UserID           INT NOT NULL,
  CourseID         INT NOT NULL,
  CONSTRAINT uq_certificate UNIQUE (UserID, CourseID),
  FOREIGN KEY (UserID)   REFERENCES Users(UserID)    ON DELETE RESTRICT,
  FOREIGN KEY (CourseID) REFERENCES Course(CourseID) ON DELETE RESTRICT
);

-- 20. COURSE_REVIEW
CREATE TABLE Course_Review (
  ReviewID   INT AUTO_INCREMENT PRIMARY KEY,
  Rating     INT NOT NULL,
  Comment    TEXT NULL,
  CreatedAt  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UserID     INT NOT NULL,
  CourseID   INT NOT NULL,
  CONSTRAINT chk_review_rating CHECK (Rating BETWEEN 1 AND 5),
  CONSTRAINT uq_review UNIQUE (UserID, CourseID),
  FOREIGN KEY (UserID)   REFERENCES Users(UserID)    ON DELETE RESTRICT,
  FOREIGN KEY (CourseID) REFERENCES Course(CourseID) ON DELETE CASCADE
);

-- 21. REPORTED_CONTENT
CREATE TABLE Reported_Content (
  ReportID    INT AUTO_INCREMENT PRIMARY KEY,
  Reason      TEXT NOT NULL,
  Status      VARCHAR(20) NOT NULL DEFAULT 'Open',
  ReportedAt  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ReportedBy  INT NOT NULL,
  LessonID    INT NOT NULL,
  CONSTRAINT chk_report_status CHECK (Status IN ('Open', 'Reviewed', 'Dismissed')),
  FOREIGN KEY (ReportedBy) REFERENCES Users(UserID)   ON DELETE RESTRICT,
  FOREIGN KEY (LessonID)   REFERENCES Lesson(LessonID) ON DELETE CASCADE
);

-- ============================================================
-- INDEXES FOR COMMON QUERIES
-- (MySQL already indexes every foreign key automatically)
-- ============================================================
CREATE INDEX idx_course_published ON Course (IsPublished, IsFeatured);
CREATE INDEX idx_progress_lastvisit ON Lesson_Progress (UserID, LastVisitedAt);
CREATE INDEX idx_submission_user_ex ON Exercise_Submission (UserID, ExerciseID);
CREATE INDEX idx_attempt_user_quiz ON Quiz_Attempt (UserID, QuizID);

-- ============================================================
-- SEED DATA (required lookup values)
-- ============================================================
INSERT INTO Role (RoleName) VALUES ('Administrator'), ('Instructor'), ('Student');

-- INSERT INTO Category (Name, Description) VALUES
--   ('HTML', 'Structure of web pages'),
--   ('CSS', 'Styling and layout'),
--   ('JavaScript', 'Programming for the web'),
--   ('React', 'Building user interfaces'),
--   ('Node.js', 'Server-side JavaScript'),
--   ('Python', 'General-purpose programming'),
--   ('PHP', 'Server-side scripting'),
--   ('MySQL', 'Relational databases'),
--   ('Git/GitHub', 'Version control'),
--   ('Data Structures', 'Organizing and storing data');

-- Add email verification status to existing users.
-- Existing accounts remain verified to avoid locking them out.
ALTER TABLE Users
ADD COLUMN EmailVerified BOOLEAN NOT NULL DEFAULT TRUE;

-- Store email verification tokens.
CREATE TABLE Email_Verification_Token (
    TokenID INT AUTO_INCREMENT PRIMARY KEY,
    Token VARCHAR(255) NOT NULL UNIQUE,
    ExpiresAt DATETIME NOT NULL,
    IsUsed BOOLEAN NOT NULL DEFAULT FALSE,
    UserID INT NOT NULL,

    FOREIGN KEY (UserID)
        REFERENCES Users(UserID)
        ON DELETE CASCADE
);
