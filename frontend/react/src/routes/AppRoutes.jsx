
    // // import {
    // //   Link,
    // //   Navigate,
    // //   Outlet,
    // //   Route,
    // //   Routes,
    // //   useLocation,
    // // } from "react-router-dom";

    // // import { Clock, ShieldAlert } from "lucide-react";

    // // import { Button } from "../components/ui/button";
    // // import { Badge } from "../components/ui/badge";
    // // import {
    // //   Card,
    // //   CardDescription,
    // //   CardFooter,
    // //   CardHeader,
    // //   CardTitle,
    // //   CardContent,
    // // } from "../components/ui/card";

    // // // Layouts
    // // import MainLayout from "../layouts/MainLayout";
    // // import AuthLayout from "../layouts/AuthLayout";
    // // import StudentLayout from "../layouts/StudentLayout";
    // // import InstructorLayout from "../layouts/InstructorLayout";
    // // import AdminLayout from "../layouts/AdminLayout";

    // // // Authentication pages
    // // import Login from "../pages/auth/Login";
    // // import Register from "../pages/auth/Register";
    // // import ForgotPassword from "../pages/auth/ForgotPassword";
    // // import ResetPassword from "../pages/auth/ResetPassword";
    // // import VerifyEmail from "../pages/auth/VerifyEmail";

    // // // Public pages
    // // import Home from "../pages/public/Home";
    // // import Courses from "../pages/public/Courses";
    // // import CourseDetails from "../pages/public/CourseDetails";
    // // import VerifyCertificate from "../pages/public/VerifyCertificate";
    // // import About from "../pages/public/About";
    // // import Contact from "../pages/public/Contact";

    // // // Student pages
    // // import StudentDashboard from "../pages/student/Dashboard";
    // // import MyCourses from "../pages/student/MyCourses";
    // // import LearnCourse from "../pages/student/LearnCourse";
    // // import TakeQuiz from "../pages/student/TakeQuiz";
    // // import QuizAttemptHistory from "../pages/student/QuizAttemptHistory";
    // // import QuizAttemptDetails from "../pages/student/QuizAttemptDetails";
    // // import MyCertificates from "../pages/student/MyCertificates";
    // // import MyProgress from "../pages/student/MyProgress";
    // // import Profile from "../pages/student/Profile";

    // // // Instructor pages
    // // import InstructorDashboard from "../pages/instructor/Dashboard";
    // // import CreateCourse from "../pages/instructor/CreateCourse";
    // // import EditCourse from "../pages/instructor/EditCourse";
    // // import MyCourse from "../pages/instructor/MyCourse";
    // // import ManageCourses from "../pages/instructor/ManageCourses";
    // // import ManageModules from "../pages/instructor/ManageModules";
    // // import ManageLessons from "../pages/instructor/ManageLessons";
    // // import ManageExercises from "../pages/instructor/ManageExercises";
    // // import ReviewSubmissions from "../pages/instructor/ReviewSubmissions";
    // // import ManageQuizzes from "../pages/instructor/ManageQuizzes";
    // // import ManageQuizQuestions from "../pages/instructor/ManageQuizQuestions";
    // // import StudentProgress from "../pages/instructor/StudentProgress";
    // // import InstructorSettings from "../pages/instructor/InstructorSettings";

    // // // Administrator pages
    // // import AdminDashboard from "../pages/admin/Dashboard";
    // // import ManageUsers from "../pages/admin/ManageUsers";
    // // import AdminManageCourses from "../pages/admin/ManageCourses";
    // // import ManageCategories from "../pages/admin/ManageCategories";
    // // import ManageInstructors from "../pages/admin/ManageInstructors";
    // // import Reports from "../pages/admin/Reports";
    // // import Settings from "../pages/admin/Settings";

    // // // --------------------------------------------------
    // // // ROLE HELPERS
    // // // --------------------------------------------------

    // // export function normalizeRole(user) {
    // //   const role = String(
    // //     user?.RoleName ??
    // //       user?.roleName ??
    // //       user?.role ??
    // //       user?.Role ??
    // //       ""
    // //   )
    // //     .trim()
    // //     .toLowerCase();

    // //   if (role === "student") return "student";
    // //   if (role === "instructor") return "instructor";

    // //   if (role === "admin" || role === "administrator") {
    // //     return "admin";
    // //   }

    // //   return "";
    // // }

    // // export function getDashboardPathForUser(user) {
    // //   const role = normalizeRole(user);

    // //   switch (role) {
    // //     case "student":
    // //       return "/student";

    // //     case "instructor":
    // //       return "/instructor";

    // //     case "admin":
    // //       return "/admin";

    // //     default:
    // //       return "/login";
    // //   }
    // // }

    // // // --------------------------------------------------
    // // // PENDING INSTRUCTOR APPROVAL
    // // // --------------------------------------------------

    // // function PendingApprovalScreen({ currentUser, onLogout }) {
    // //   return (
    // //     <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center p-4">
    // //       <Card className="w-full shadow-sm">
    // //         <CardHeader className="space-y-3">
    // //           <div className="flex items-center justify-between">
    // //             <Badge className="bg-amber-600 text-white">
    // //               <Clock className="mr-1 h-3 w-3" />
    // //               Pending Approval
    // //             </Badge>

    // //             <span className="text-xs text-muted-foreground">
    // //               Instructor
    // //             </span>
    // //           </div>

    // //           <CardTitle className="text-xl">
    // //             Account Awaiting Administrator Approval
    // //           </CardTitle>

    // //           <CardDescription>
    // //             {currentUser?.FullName
    // //               ? `Hi ${currentUser.FullName}, your instructor account is awaiting administrator approval.`
    // //               : "Your instructor account is awaiting administrator approval."}
    // //           </CardDescription>
    // //         </CardHeader>

    // //         <CardContent className="text-sm text-muted-foreground">
    // //           Once your application is approved, you will have access to the
    // //           SyntaxCraft Instructor Studio.
    // //         </CardContent>

    // //         <CardFooter className="flex justify-between border-t pt-4">
    // //           <Button
    // //             variant="outline"
    // //             onClick={() => window.location.reload()}
    // //           >
    // //             Refresh Status
    // //           </Button>

    // //           <Button
    // //             onClick={onLogout}
    // //             className="bg-emerald-600 text-white hover:bg-emerald-700"
    // //           >
    // //             Sign Out
    // //           </Button>
    // //         </CardFooter>
    // //       </Card>
    // //     </div>
    // //   );
    // // }

    // // // --------------------------------------------------
    // // // ACCESS DENIED
    // // // --------------------------------------------------

    // // function AccessDeniedScreen({ currentUser }) {
    // //   return (
    // //     <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center p-4">
    // //       <Card className="w-full shadow-sm">
    // //         <CardHeader className="space-y-3">
    // //           <Badge variant="destructive" className="w-fit">
    // //             <ShieldAlert className="mr-1 h-3 w-3" />
    // //             Access Restricted
    // //           </Badge>

    // //           <CardTitle className="text-xl">
    // //             Insufficient Permissions
    // //           </CardTitle>

    // //           <CardDescription>
    // //             Your account does not have permission to access this page.
    // //           </CardDescription>
    // //         </CardHeader>

    // //         <CardFooter className="border-t pt-4">
    // //           <Button asChild>
    // //             <Link to={getDashboardPathForUser(currentUser)}>
    // //               Go to My Dashboard
    // //             </Link>
    // //           </Button>
    // //         </CardFooter>
    // //       </Card>
    // //     </div>
    // //   );
    // // }

    // // // --------------------------------------------------
    // // // PROTECTED ROUTE
    // // // --------------------------------------------------

    // // function ProtectedRoute({
    // //   currentUser,
    // //   allowedRoles = [],
    // //   onLogout,
    // //   children,
    // // }) {
    // //   const location = useLocation();
    // //   const token = localStorage.getItem("syntaxcraft_token");
    // //   const role = normalizeRole(currentUser);

    // //   if (!token || !currentUser) {
    // //     return (
    // //       <Navigate
    // //         to="/login"
    // //         state={{ from: location }}
    // //         replace
    // //       />
    // //     );
    // //   }

    // //   if (!role) {
    // //     return <Navigate to="/login" replace />;
    // //   }

    // //   const isActive =
    // //     currentUser.IsActive === undefined
    // //       ? true
    // //       : Boolean(currentUser.IsActive);

    // //   if (role === "instructor" && !isActive) {
    // //     return (
    // //       <PendingApprovalScreen
    // //         currentUser={currentUser}
    // //         onLogout={onLogout}
    // //       />
    // //     );
    // //   }

    // //   if (
    // //     allowedRoles.length > 0 &&
    // //     !allowedRoles.includes(role)
    // //   ) {
    // //     return <AccessDeniedScreen currentUser={currentUser} />;
    // //   }

    // //   return children || <Outlet />;
    // // }

    // // // --------------------------------------------------
    // // // MAIN APPLICATION ROUTES
    // // // --------------------------------------------------

    // // export function AppRoutes({
    // //   currentUser = null,
    // //   onUpdateUser = null,
    // //   onLogout = () => {},
    // //   searchQuery = "",
    // //   onSearchChange = null,
    // //   selectedSubject = "All",
    // //   onSelectSubject = null,
    // //   courses = undefined,
    // //   categories = undefined,
    // //   coursesById = undefined,
    // //   isLoadingCatalog = false,
    // //   onCourseCreated = null,
    // //   onToggleLessonComplete = null,
    // // }) {
    // //   const role = normalizeRole(currentUser);

    // //   const isAuthenticated = Boolean(
    // //     currentUser &&
    // //       localStorage.getItem("syntaxcraft_token") &&
    // //       role
    // //   );

    // //   const dashboard = getDashboardPathForUser(currentUser);

    // //   const authRedirect = (element) =>
    // //     isAuthenticated ? (
    // //       <Navigate to={dashboard} replace />
    // //     ) : (
    // //       element
    // //     );

    // //   return (
    // //     <Routes>
    // //       {/* =========================================
    // //           PUBLIC ROUTES
    // //       ========================================= */}

    // //       <Route
    // //         element={
    // //           <MainLayout
    // //             searchQuery={searchQuery}
    // //             onSearchChange={onSearchChange || (() => {})}
    // //             selectedSubject={selectedSubject}
    // //             onSelectSubject={onSelectSubject || (() => {})}
    // //             fullWidth
    // //           />
    // //         }
    // //       >
    // //         {/* Home */}
    // //         <Route
    // //           index
    // //           element={
    // //             <Home
    // //               courses={courses}
    // //               categories={categories}
    // //               searchQuery={searchQuery}
    // //               onSearchChange={onSearchChange}
    // //               selectedSubject={selectedSubject}
    // //               onSelectSubject={onSelectSubject}
    // //               isLoading={isLoadingCatalog}
    // //             />
    // //           }
    // //         />

    // //         {/* Courses */}
    // //         <Route
    // //           path="courses"
    // //           element={
    // //             <Courses
    // //               courses={courses}
    // //               categories={categories}
    // //               searchQuery={searchQuery}
    // //               onSearchChange={onSearchChange}
    // //               selectedSubject={selectedSubject}
    // //               onSelectSubject={onSelectSubject}
    // //               isLoading={isLoadingCatalog}
    // //             />
    // //           }
    // //         />

    // //         {/* Course Details */}
    // //         <Route
    // //           path="courses/:courseId"
    // //           element={
    // //             <CourseDetails
    // //               coursesById={coursesById}
    // //               onToggleLessonComplete={onToggleLessonComplete}
    // //             />
    // //           }
    // //         />

    // //         {/* Certificate Verification */}
    // //         <Route
    // //           path="verify-certificate"
    // //           element={<VerifyCertificate />}
    // //         />

    // //         {/* About */}
    // //         <Route
    // //           path="about"
    // //           element={<About />}
    // //         />

    // //         {/* Contact */}
    // //         <Route
    // //           path="contact"
    // //           element={<Contact />}
    // //         />
    // //       </Route>

    // //       {/* =========================================
    // //           AUTHENTICATION ROUTES
    // //       ========================================= */}

    // //       {/* Login */}
    // //       <Route
    // //         path="/login"
    // //         element={authRedirect(
    // //           <AuthLayout
    // //             title="Welcome Back"
    // //             subtitle="Sign in to continue your learning journey."
    // //             backTo="/"
    // //             backLabel="Back to SyntaxCraft"
    // //           >
    // //             <Login onLogin={onUpdateUser} />
    // //           </AuthLayout>
    // //         )}
    // //       />

    // //       {/* Register */}
    // //       <Route
    // //         path="/register"
    // //         element={authRedirect(
    // //           <AuthLayout
    // //             title="Create Your Account"
    // //             subtitle="Join SyntaxCraft as a student or apply as an instructor."
    // //             backTo="/login"
    // //             backLabel="Back to Sign In"
    // //           >
    // //             <Register
    // //               onLogin={onUpdateUser}
    // //               currentUser={currentUser}
    // //             />
    // //           </AuthLayout>
    // //         )}
    // //       />

    // //       {/* Forgot Password */}
    // //       <Route
    // //         path="/forgot-password"
    // //         element={
    // //           <AuthLayout
    // //             title="Forgot Password"
    // //             subtitle="Recover access to your SyntaxCraft account."
    // //             backTo="/login"
    // //             backLabel="Back to Sign In"
    // //           >
    // //             <ForgotPassword />
    // //           </AuthLayout>
    // //         }
    // //       />

    // //       {/* Reset Password */}
    // //       <Route
    // //         path="/reset-password"
    // //         element={
    // //           <AuthLayout
    // //             title="Reset Password"
    // //             subtitle="Create a new password for your account."
    // //             backTo="/login"
    // //             backLabel="Back to Sign In"
    // //           >
    // //             <ResetPassword />
    // //           </AuthLayout>
    // //         }
    // //       />

    // //       {/* Email Verification */}
    // //       <Route
    // //         path="/verify-email"
    // //         element={
    // //           <AuthLayout
    // //             title="Verify Your Email"
    // //             subtitle="Confirm your email address to activate your account."
    // //             backTo="/login"
    // //             backLabel="Back to Sign In"
    // //           >
    // //             <VerifyEmail />
    // //           </AuthLayout>
    // //         }
    // //       />

    // //       {/* =========================================
    // //           STUDENT ROUTES
    // //       ========================================= */}

    // //       <Route
    // //         path="/student"
    // //         element={
    // //           <ProtectedRoute
    // //             currentUser={currentUser}
    // //             allowedRoles={["student"]}
    // //             onLogout={onLogout}
    // //           >
    // //             <StudentLayout
    // //               user={currentUser}
    // //               onLogout={onLogout}
    // //             />
    // //           </ProtectedRoute>
    // //         }
    // //       >
    // //         <Route
    // //           index
    // //           element={<StudentDashboard currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="my-courses"
    // //           element={<MyCourses currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="progress"
    // //           element={<MyProgress currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId"
    // //           element={<LearnCourse currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="quizzes/:quizId"
    // //           element={<TakeQuiz currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="quizzes/:quizId/history"
    // //           element={<QuizAttemptHistory />}
    // //         />

    // //         <Route
    // //           path="quiz-attempts/:attemptId"
    // //           element={<QuizAttemptDetails />}
    // //         />

    // //         <Route
    // //           path="certificates"
    // //           element={<MyCertificates currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="profile"
    // //           element={
    // //             <Profile
    // //               currentUser={currentUser}
    // //               onUpdateUser={onUpdateUser}
    // //             />
    // //           }
    // //         />
    // //       </Route>

    // //       {/* =========================================
    // //           INSTRUCTOR ROUTES
    // //       ========================================= */}

    // //       <Route
    // //         path="/instructor"
    // //         element={
    // //           <ProtectedRoute
    // //             currentUser={currentUser}
    // //             allowedRoles={["instructor"]}
    // //             onLogout={onLogout}
    // //           >
    // //             <InstructorLayout
    // //               user={currentUser}
    // //               onLogout={onLogout}
    // //             />
    // //           </ProtectedRoute>
    // //         }
    // //       >
    // //         <Route
    // //           index
    // //           element={<InstructorDashboard currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="create-course"
    // //           element={
    // //             <CreateCourse
    // //               currentUser={currentUser}
    // //               onCourseCreated={onCourseCreated}
    // //             />
    // //           }
    // //         />

    // //         <Route
    // //           path="my-courses"
    // //           element={<MyCourse currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses"
    // //           element={<ManageCourses currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId/edit"
    // //           element={<EditCourse currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId/modules"
    // //           element={<ManageModules currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId/lessons"
    // //           element={<ManageLessons currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId/modules/:moduleId/lessons"
    // //           element={<ManageLessons currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="lessons"
    // //           element={<ManageLessons currentUser={currentUser} />}
    // //         />

    // //         {/* Coding Exercise Management */}
    // //         <Route
    // //           path="lessons/:lessonId/exercises"
    // //           element={<ManageExercises currentUser={currentUser} />}
    // //         />

    // //         {/* Quiz Management */}
    // //         <Route
    // //           path="courses/:courseId/quizzes"
    // //           element={<ManageQuizzes />}
    // //         />

    // //         <Route
    // //           path="quizzes/:quizId/questions"
    // //           element={<ManageQuizQuestions />}
    // //         />

    // //         {/* Student Progress */}
    // //         <Route
    // //           path="students"
    // //           element={<StudentProgress currentUser={currentUser} />}
    // //         />

    // //         {/* Coding Exercise Submission Review */}
    // //         <Route
    // //           path="exercises/:exerciseId/submissions"
    // //           element={<ReviewSubmissions currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses/:courseId/students"
    // //           element={<StudentProgress currentUser={currentUser} />}
    // //         />

    // //         {/* Instructor Settings */}
    // //         <Route
    // //           path="settings"
    // //           element={
    // //             <InstructorSettings
    // //               currentUser={currentUser}
    // //               onUpdateUser={onUpdateUser}
    // //             />
    // //           }
    // //         />
    // //       </Route>

    // //       {/* =========================================
    // //           ADMINISTRATOR ROUTES
    // //       ========================================= */}

    // //       <Route
    // //         path="/admin"
    // //         element={
    // //           <ProtectedRoute
    // //             currentUser={currentUser}
    // //             allowedRoles={["admin"]}
    // //             onLogout={onLogout}
    // //           >
    // //             <AdminLayout
    // //               user={currentUser}
    // //               onLogout={onLogout}
    // //             />
    // //           </ProtectedRoute>
    // //         }
    // //       >
    // //         <Route
    // //           index
    // //           element={<AdminDashboard currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="users"
    // //           element={<ManageUsers currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="courses"
    // //           element={<AdminManageCourses currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="categories"
    // //           element={<ManageCategories currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="instructors"
    // //           element={<ManageInstructors currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="reports"
    // //           element={<Reports currentUser={currentUser} />}
    // //         />

    // //         <Route
    // //           path="settings"
    // //           element={<Settings currentUser={currentUser} />}
    // //         />
    // //       </Route>

    // //       {/* =========================================
    // //           FALLBACK ROUTE
    // //       ========================================= */}

    // //       <Route
    // //         path="*"
    // //         element={
    // //           isAuthenticated ? (
    // //             <Navigate to={dashboard} replace />
    // //           ) : (
    // //             <Navigate to="/" replace />
    // //           )
    // //         }
    // //       />
    // //     </Routes>
    // //   );
    // // }

    // // export const AppRoute = AppRoutes;

    // // export default AppRoutes;

    // // // import {
    // // //   Link,
    // // //   Navigate,
    // // //   Outlet,
    // // //   Route,
    // // //   Routes,
    // // //   useLocation,
    // // // } from "react-router-dom";

    // // // import { Clock, ShieldAlert } from "lucide-react";

    // // // import { Button } from "../components/ui/button";
    // // // import { Badge } from "../components/ui/badge";
    // // // import {
    // // //   Card,
    // // //   CardDescription,
    // // //   CardFooter,
    // // //   CardHeader,
    // // //   CardTitle,
    // // //   CardContent,
    // // // } from "../components/ui/card";

    // // // // Layouts
    // // // import MainLayout from "../layouts/MainLayout";
    // // // import AuthLayout from "../layouts/AuthLayout";
    // // // import StudentLayout from "../layouts/StudentLayout";
    // // // import InstructorLayout from "../layouts/InstructorLayout";
    // // // import AdminLayout from "../layouts/AdminLayout";

    // // // // Authentication pages
    // // // import Login from "../pages/auth/Login";
    // // // import Register from "../pages/auth/Register";
    // // // import ForgotPassword from "../pages/auth/ForgotPassword";
    // // // import ResetPassword from "../pages/auth/ResetPassword";
    // // // import VerifyEmail from "../pages/auth/VerifyEmail";

    // // // // Public pages
    // // // import Home from "../pages/public/Home";
    // // // import Courses from "../pages/public/Courses";
    // // // import CourseDetails from "../pages/public/CourseDetails";
    // // // import VerifyCertificate from "../pages/public/VerifyCertificate";
    // // // import About from "../pages/public/About";
    // // // import Contact from "../pages/public/Contact";

    // // // // Student pages
    // // // import StudentDashboard from "../pages/student/Dashboard";
    // // // import MyCourses from "../pages/student/MyCourses";
    // // // import LearnCourse from "../pages/student/LearnCourse";
    // // // import TakeQuiz from "../pages/student/TakeQuiz";
    // // // import QuizAttemptHistory from "../pages/student/QuizAttemptHistory";
    // // // import QuizAttemptDetails from "../pages/student/QuizAttemptDetails";
    // // // import MyCertificates from "../pages/student/MyCertificates";
    // // // import MyProgress from "../pages/student/MyProgress";
    // // // import Profile from "../pages/student/Profile";

    // // // // Instructor pages
    // // // import InstructorDashboard from "../pages/instructor/Dashboard";
    // // // import CreateCourse from "../pages/instructor/CreateCourse";
    // // // import EditCourse from "../pages/instructor/EditCourse";
    // // // import MyCourse from "../pages/instructor/MyCourse";
    // // // import ManageCourses from "../pages/instructor/ManageCourses";
    // // // import ManageModules from "../pages/instructor/ManageModules";
    // // // import ManageLessons from "../pages/instructor/ManageLessons";
    // // // import ManageExercises from "../pages/instructor/ManageExercises";
    // // // import ReviewSubmissions from "../pages/instructor/ReviewSubmissions";
    // // // import ManageQuizzes from "../pages/instructor/ManageQuizzes";
    // // // import ManageQuizQuestions from "../pages/instructor/ManageQuizQuestions";
    // // // import StudentProgress from "../pages/instructor/StudentProgress";
    // // // import InstructorSettings from "../pages/instructor/InstructorSettings";

    // // // // Administrator pages
    // // // import AdminDashboard from "../pages/admin/Dashboard";
    // // // import ManageUsers from "../pages/admin/ManageUsers";
    // // // import AdminManageCourses from "../pages/admin/ManageCourses";
    // // // import ManageCategories from "../pages/admin/ManageCategories";
    // // // import ManageInstructors from "../pages/admin/ManageInstructors";
    // // // import Reports from "../pages/admin/Reports";
    // // // import Settings from "../pages/admin/Settings";

    // // // // --------------------------------------------------
    // // // // ROLE HELPERS
    // // // // --------------------------------------------------

    // // // export function normalizeRole(user) {
    // // //   const role = String(
    // // //     user?.RoleName ??
    // // //       user?.roleName ??
    // // //       user?.role ??
    // // //       user?.Role ??
    // // //       ""
    // // //   )
    // // //     .trim()
    // // //     .toLowerCase();

    // // //   if (role === "student") return "student";
    // // //   if (role === "instructor") return "instructor";

    // // //   if (role === "admin" || role === "administrator") {
    // // //     return "admin";
    // // //   }

    // // //   return "";
    // // // }

    // // // export function getDashboardPathForUser(user) {
    // // //   const role = normalizeRole(user);

    // // //   switch (role) {
    // // //     case "student":
    // // //       return "/student";

    // // //     case "instructor":
    // // //       return "/instructor";

    // // //     case "admin":
    // // //       return "/admin";

    // // //     default:
    // // //       return "/login";
    // // //   }
    // // // }

    // // // // --------------------------------------------------
    // // // // PENDING INSTRUCTOR APPROVAL
    // // // // --------------------------------------------------

    // // // function PendingApprovalScreen({ currentUser, onLogout }) {
    // // //   return (
    // // //     <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center p-4">
    // // //       <Card className="w-full shadow-sm">
    // // //         <CardHeader className="space-y-3">
    // // //           <div className="flex items-center justify-between">
    // // //             <Badge className="bg-amber-600 text-white">
    // // //               <Clock className="mr-1 h-3 w-3" />
    // // //               Pending Approval
    // // //             </Badge>

    // // //             <span className="text-xs text-muted-foreground">
    // // //               Instructor
    // // //             </span>
    // // //           </div>

    // // //           <CardTitle className="text-xl">
    // // //             Account Awaiting Administrator Approval
    // // //           </CardTitle>

    // // //           <CardDescription>
    // // //             {currentUser?.FullName
    // // //               ? `Hi ${currentUser.FullName}, your instructor account is awaiting administrator approval.`
    // // //               : "Your instructor account is awaiting administrator approval."}
    // // //           </CardDescription>
    // // //         </CardHeader>

    // // //         <CardContent className="text-sm text-muted-foreground">
    // // //           Once your application is approved, you will have access to the
    // // //           SyntaxCraft Instructor Studio.
    // // //         </CardContent>

    // // //         <CardFooter className="flex justify-between border-t pt-4">
    // // //           <Button
    // // //             variant="outline"
    // // //             onClick={() => window.location.reload()}
    // // //           >
    // // //             Refresh Status
    // // //           </Button>

    // // //           <Button
    // // //             onClick={onLogout}
    // // //             className="bg-emerald-600 text-white hover:bg-emerald-700"
    // // //           >
    // // //             Sign Out
    // // //           </Button>
    // // //         </CardFooter>
    // // //       </Card>
    // // //     </div>
    // // //   );
    // // // }

    // // // // --------------------------------------------------
    // // // // ACCESS DENIED
    // // // // --------------------------------------------------

    // // // function AccessDeniedScreen({ currentUser }) {
    // // //   return (
    // // //     <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center p-4">
    // // //       <Card className="w-full shadow-sm">
    // // //         <CardHeader className="space-y-3">
    // // //           <Badge variant="destructive" className="w-fit">
    // // //             <ShieldAlert className="mr-1 h-3 w-3" />
    // // //             Access Restricted
    // // //           </Badge>

    // // //           <CardTitle className="text-xl">
    // // //             Insufficient Permissions
    // // //           </CardTitle>

    // // //           <CardDescription>
    // // //             Your account does not have permission to access this page.
    // // //           </CardDescription>
    // // //         </CardHeader>

    // // //         <CardFooter className="border-t pt-4">
    // // //           <Button asChild>
    // // //             <Link to={getDashboardPathForUser(currentUser)}>
    // // //               Go to My Dashboard
    // // //             </Link>
    // // //           </Button>
    // // //         </CardFooter>
    // // //       </Card>
    // // //     </div>
    // // //   );
    // // // }

    // // // // --------------------------------------------------
    // // // // PROTECTED ROUTE
    // // // // --------------------------------------------------

    // // // function ProtectedRoute({
    // // //   currentUser,
    // // //   allowedRoles = [],
    // // //   onLogout,
    // // //   children,
    // // // }) {
    // // //   const location = useLocation();
    // // //   const token = localStorage.getItem("syntaxcraft_token");
    // // //   const role = normalizeRole(currentUser);

    // // //   if (!token || !currentUser) {
    // // //     return (
    // // //       <Navigate
    // // //         to="/login"
    // // //         state={{ from: location }}
    // // //         replace
    // // //       />
    // // //     );
    // // //   }

    // // //   if (!role) {
    // // //     return <Navigate to="/login" replace />;
    // // //   }

    // // //   const isActive =
    // // //     currentUser.IsActive === undefined
    // // //       ? true
    // // //       : Boolean(currentUser.IsActive);

    // // //   if (role === "instructor" && !isActive) {
    // // //     return (
    // // //       <PendingApprovalScreen
    // // //         currentUser={currentUser}
    // // //         onLogout={onLogout}
    // // //       />
    // // //     );
    // // //   }

    // // //   if (
    // // //     allowedRoles.length > 0 &&
    // // //     !allowedRoles.includes(role)
    // // //   ) {
    // // //     return <AccessDeniedScreen currentUser={currentUser} />;
    // // //   }

    // // //   return children || <Outlet />;
    // // // }

    // // // // --------------------------------------------------
    // // // // MAIN APPLICATION ROUTES
    // // // // --------------------------------------------------

    // // // export function AppRoutes({
    // // //   currentUser = null,
    // // //   onUpdateUser = null,
    // // //   onLogout = () => {},
    // // //   searchQuery = "",
    // // //   onSearchChange = null,
    // // //   selectedSubject = "All",
    // // //   onSelectSubject = null,
    // // //   courses = undefined,
    // // //   categories = undefined,
    // // //   coursesById = undefined,
    // // //   isLoadingCatalog = false,
    // // //   onCourseCreated = null,
    // // //   onToggleLessonComplete = null,
    // // // }) {
    // // //   const role = normalizeRole(currentUser);

    // // //   const isAuthenticated = Boolean(
    // // //     currentUser &&
    // // //       localStorage.getItem("syntaxcraft_token") &&
    // // //       role
    // // //   );

    // // //   const dashboard = getDashboardPathForUser(currentUser);

    // // //   const authRedirect = (element) =>
    // // //     isAuthenticated ? (
    // // //       <Navigate to={dashboard} replace />
    // // //     ) : (
    // // //       element
    // // //     );

    // // //   return (
    // // //     <Routes>
    // // //       {/* =========================================
    // // //           PUBLIC ROUTES
    // // //       ========================================= */}

    // // //       <Route
    // // //         element={
    // // //           <MainLayout
    // // //             currentUser={currentUser}
    // // //             onLogout={onLogout}
    // // //             searchQuery={searchQuery}
    // // //             onSearchChange={onSearchChange || (() => {})}
    // // //             selectedSubject={selectedSubject}
    // // //             onSelectSubject={onSelectSubject || (() => {})}
    // // //             fullWidth
    // // //           />
    // // //         }
    // // //       >
    // // //         <Route
    // // //           index
    // // //           element={
    // // //             <Home
    // // //               courses={courses}
    // // //               categories={categories}
    // // //               searchQuery={searchQuery}
    // // //               onSearchChange={onSearchChange}
    // // //               selectedSubject={selectedSubject}
    // // //               onSelectSubject={onSelectSubject}
    // // //               isLoading={isLoadingCatalog}
    // // //             />
    // // //           }
    // // //         />

    // // //         <Route
    // // //           path="courses"
    // // //           element={
    // // //             <Courses
    // // //               courses={courses}
    // // //               categories={categories}
    // // //               searchQuery={searchQuery}
    // // //               onSearchChange={onSearchChange}
    // // //               selectedSubject={selectedSubject}
    // // //               onSelectSubject={onSelectSubject}
    // // //               isLoading={isLoadingCatalog}
    // // //             />
    // // //           }
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId"
    // // //           element={
    // // //             <CourseDetails
    // // //               coursesById={coursesById}
    // // //               onToggleLessonComplete={onToggleLessonComplete}
    // // //             />
    // // //           }
    // // //         />

    // // //         <Route
    // // //           path="verify-certificate"
    // // //           element={<VerifyCertificate />}
    // // //         />

    // // //         <Route
    // // //           path="about"
    // // //           element={<About />}
    // // //         />

    // // //         <Route
    // // //           path="contact"
    // // //           element={<Contact />}
    // // //         />
    // // //       </Route>

    // // //       {/* =========================================
    // // //           AUTHENTICATION ROUTES
    // // //       ========================================= */}

    // // //       <Route
    // // //         path="/login"
    // // //         element={authRedirect(
    // // //           <AuthLayout
    // // //             title="Welcome Back"
    // // //             subtitle="Sign in to continue your learning journey."
    // // //             backTo="/"
    // // //             backLabel="Back to SyntaxCraft"
    // // //           >
    // // //             <Login onLogin={onUpdateUser} />
    // // //           </AuthLayout>
    // // //         )}
    // // //       />

    // // //       <Route
    // // //         path="/register"
    // // //         element={authRedirect(
    // // //           <AuthLayout
    // // //             title="Create Your Account"
    // // //             subtitle="Join SyntaxCraft as a student or apply as an instructor."
    // // //             backTo="/login"
    // // //             backLabel="Back to Sign In"
    // // //           >
    // // //             <Register
    // // //               onLogin={onUpdateUser}
    // // //               currentUser={currentUser}
    // // //             />
    // // //           </AuthLayout>
    // // //         )}
    // // //       />

    // // //       <Route
    // // //         path="/forgot-password"
    // // //         element={
    // // //           <AuthLayout
    // // //             title="Forgot Password"
    // // //             subtitle="Recover access to your SyntaxCraft account."
    // // //             backTo="/login"
    // // //             backLabel="Back to Sign In"
    // // //           >
    // // //             <ForgotPassword />
    // // //           </AuthLayout>
    // // //         }
    // // //       />

    // // //       <Route
    // // //         path="/reset-password"
    // // //         element={
    // // //           <AuthLayout
    // // //             title="Reset Password"
    // // //             subtitle="Create a new password for your account."
    // // //             backTo="/login"
    // // //             backLabel="Back to Sign In"
    // // //           >
    // // //             <ResetPassword />
    // // //           </AuthLayout>
    // // //         }
    // // //       />

    // // //       <Route
    // // //         path="/verify-email"
    // // //         element={
    // // //           <AuthLayout
    // // //             title="Verify Your Email"
    // // //             subtitle="Confirm your email address to activate your account."
    // // //             backTo="/login"
    // // //             backLabel="Back to Sign In"
    // // //           >
    // // //             <VerifyEmail />
    // // //           </AuthLayout>
    // // //         }
    // // //       />

    // // //       {/* =========================================
    // // //           STUDENT ROUTES
    // // //       ========================================= */}

    // // //       <Route
    // // //         path="/student"
    // // //         element={
    // // //           <ProtectedRoute
    // // //             currentUser={currentUser}
    // // //             allowedRoles={["student"]}
    // // //             onLogout={onLogout}
    // // //           >
    // // //             <StudentLayout
    // // //               user={currentUser}
    // // //               onLogout={onLogout}
    // // //             />
    // // //           </ProtectedRoute>
    // // //         }
    // // //       >
    // // //         <Route
    // // //           index
    // // //           element={<StudentDashboard currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="my-courses"
    // // //           element={<MyCourses currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="progress"
    // // //           element={<MyProgress currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId"
    // // //           element={<LearnCourse currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="quizzes/:quizId"
    // // //           element={<TakeQuiz currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="quizzes/:quizId/history"
    // // //           element={<QuizAttemptHistory />}
    // // //         />

    // // //         <Route
    // // //           path="quiz-attempts/:attemptId"
    // // //           element={<QuizAttemptDetails />}
    // // //         />

    // // //         <Route
    // // //           path="certificates"
    // // //           element={<MyCertificates currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="profile"
    // // //           element={
    // // //             <Profile
    // // //               currentUser={currentUser}
    // // //               onUpdateUser={onUpdateUser}
    // // //             />
    // // //           }
    // // //         />
    // // //       </Route>

    // // //       {/* =========================================
    // // //           INSTRUCTOR ROUTES
    // // //       ========================================= */}

    // // //       <Route
    // // //         path="/instructor"
    // // //         element={
    // // //           <ProtectedRoute
    // // //             currentUser={currentUser}
    // // //             allowedRoles={["instructor"]}
    // // //             onLogout={onLogout}
    // // //           >
    // // //             <InstructorLayout
    // // //               user={currentUser}
    // // //               onLogout={onLogout}
    // // //             />
    // // //           </ProtectedRoute>
    // // //         }
    // // //       >
    // // //         <Route
    // // //           index
    // // //           element={<InstructorDashboard currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="create-course"
    // // //           element={
    // // //             <CreateCourse
    // // //               currentUser={currentUser}
    // // //               onCourseCreated={onCourseCreated}
    // // //             />
    // // //           }
    // // //         />

    // // //         <Route
    // // //           path="my-courses"
    // // //           element={<MyCourse currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses"
    // // //           element={<ManageCourses currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/edit"
    // // //           element={<EditCourse currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/modules"
    // // //           element={<ManageModules currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/lessons"
    // // //           element={<ManageLessons currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/modules/:moduleId/lessons"
    // // //           element={<ManageLessons currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="lessons"
    // // //           element={<ManageLessons currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="lessons/:lessonId/exercises"
    // // //           element={<ManageExercises currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/quizzes"
    // // //           element={<ManageQuizzes />}
    // // //         />

    // // //         <Route
    // // //           path="quizzes/:quizId/questions"
    // // //           element={<ManageQuizQuestions />}
    // // //         />

    // // //         <Route
    // // //           path="students"
    // // //           element={<StudentProgress currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="exercises/:exerciseId/submissions"
    // // //           element={<ReviewSubmissions currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses/:courseId/students"
    // // //           element={<StudentProgress currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="settings"
    // // //           element={
    // // //             <InstructorSettings
    // // //               currentUser={currentUser}
    // // //               onUpdateUser={onUpdateUser}
    // // //             />
    // // //           }
    // // //         />
    // // //       </Route>

    // // //       {/* =========================================
    // // //           ADMINISTRATOR ROUTES
    // // //       ========================================= */}

    // // //       <Route
    // // //         path="/admin"
    // // //         element={
    // // //           <ProtectedRoute
    // // //             currentUser={currentUser}
    // // //             allowedRoles={["admin"]}
    // // //             onLogout={onLogout}
    // // //           >
    // // //             <AdminLayout
    // // //               user={currentUser}
    // // //               onLogout={onLogout}
    // // //             />
    // // //           </ProtectedRoute>
    // // //         }
    // // //       >
    // // //         <Route
    // // //           index
    // // //           element={<AdminDashboard currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="users"
    // // //           element={<ManageUsers currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="courses"
    // // //           element={<AdminManageCourses currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="categories"
    // // //           element={<ManageCategories currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="instructors"
    // // //           element={<ManageInstructors currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="reports"
    // // //           element={<Reports currentUser={currentUser} />}
    // // //         />

    // // //         <Route
    // // //           path="settings"
    // // //           element={<Settings currentUser={currentUser} />}
    // // //         />
    // // //       </Route>

    // // //       {/* =========================================
    // // //           FALLBACK ROUTE
    // // //       ========================================= */}

    // // //       <Route
    // // //         path="*"
    // // //         element={
    // // //           isAuthenticated ? (
    // // //             <Navigate to={dashboard} replace />
    // // //           ) : (
    // // //             <Navigate to="/" replace />
    // // //           )
    // // //         }
    // // //       />
    // // //     </Routes>
    // // //   );
    // // // }

    // // // export const AppRoute = AppRoutes;

    // // // export default AppRoutes;
    // ```jsx
    // import {
    //   Link,
    //   Navigate,
    //   Outlet,
    //   Route,
    //   Routes,
    //   useLocation,
    // } from "react-router-dom";

    // import { Clock, ShieldAlert } from "lucide-react";

    // import { Button } from "../components/ui/button";
    // import { Badge } from "../components/ui/badge";
    // import {
    //   Card,
    //   CardDescription,
    //   CardFooter,
    //   CardHeader,
    //   CardTitle,
    //   CardContent,
    // } from "../components/ui/card";

    // // Layouts
    // import MainLayout from "../layouts/MainLayout";
    // import AuthLayout from "../layouts/AuthLayout";
    // import StudentLayout from "../layouts/StudentLayout";
    // import InstructorLayout from "../layouts/InstructorLayout";
    // import AdminLayout from "../layouts/AdminLayout";

    // // Authentication pages
    // import Login from "../pages/auth/Login";
    // import Register from "../pages/auth/Register";
    // import ForgotPassword from "../pages/auth/ForgotPassword";
    // import ResetPassword from "../pages/auth/ResetPassword";
    // import VerifyEmail from "../pages/auth/VerifyEmail";

    // // Public pages
    // import Home from "../pages/public/Home";
    // import Courses from "../pages/public/Courses";
    // import CourseDetails from "../pages/public/CourseDetails";
    // import VerifyCertificate from "../pages/public/VerifyCertificate";
    // import About from "../pages/public/About";
    // import Contact from "../pages/public/Contact";

    // // Student pages
    // import StudentDashboard from "../pages/student/Dashboard";
    // import MyCourses from "../pages/student/MyCourses";
    // import LearnCourse from "../pages/student/LearnCourse";
    // import TakeQuiz from "../pages/student/TakeQuiz";
    // import QuizAttemptHistory from "../pages/student/QuizAttemptHistory";
    // import QuizAttemptDetails from "../pages/student/QuizAttemptDetails";
    // import MyCertificates from "../pages/student/MyCertificates";
    // import MyProgress from "../pages/student/MyProgress";
    // import Profile from "../pages/student/Profile";

    // // Instructor pages
    // import InstructorDashboard from "../pages/instructor/Dashboard";
    // import CreateCourse from "../pages/instructor/CreateCourse";
    // import EditCourse from "../pages/instructor/EditCourse";
    // import MyCourse from "../pages/instructor/MyCourse";
    // import ManageCourses from "../pages/instructor/ManageCourses";
    // import ManageModules from "../pages/instructor/ManageModules";
    // import ManageLessons from "../pages/instructor/ManageLessons";
    // import ManageExercises from "../pages/instructor/ManageExercises";
    // import ReviewSubmissions from "../pages/instructor/ReviewSubmissions";
    // import ManageQuizzes from "../pages/instructor/ManageQuizzes";
    // import ManageQuizQuestions from "../pages/instructor/ManageQuizQuestions";
    // import StudentProgress from "../pages/instructor/StudentProgress";
    // import InstructorSettings from "../pages/instructor/InstructorSettings";

    // // Admin pages
    // import AdminDashboard from "../pages/admin/Dashboard";
    // import ManageUsers from "../pages/admin/ManageUsers";
    // import AdminManageCourses from "../pages/admin/ManageCourses";
    // import ManageCategories from "../pages/admin/ManageCategories";
    // import ManageInstructors from "../pages/admin/ManageInstructors";
    // import Reports from "../pages/admin/Reports";
    // import Settings from "../pages/admin/Settings";

    // // --------------------------------------------------
    // // ROLE HELPERS
    // // --------------------------------------------------

    // export function normalizeRole(user) {
    //   const role = String(
    //     user?.RoleName ??
    //       user?.roleName ??
    //       user?.role ??
    //       user?.Role ??
    //       ""
    //   )
    //     .trim()
    //     .toLowerCase();

    //   if (role === "student") return "student";
    //   if (role === "instructor") return "instructor";

    //   if (role === "admin" || role === "administrator") {
    //     return "admin";
    //   }

    //   return "";
    // }

    // export function getDashboardPathForUser(user) {
    //   const role = normalizeRole(user);

    //   switch (role) {
    //     case "student":
    //       return "/student";

    //     case "instructor":
    //       return "/instructor";

    //     case "admin":
    //       return "/admin";

    //     default:
    //       return "/login";
    //   }
    // }

    // // --------------------------------------------------
    // // PENDING INSTRUCTOR APPROVAL
    // // --------------------------------------------------

    // function PendingApprovalScreen({ currentUser, onLogout }) {
    //   return (
    //     <div className="flex min-h-[60vh] items-center justify-center bg-white p-4">
    //       <Card className="w-full max-w-lg border border-gray-200 bg-white text-gray-900 shadow-sm">
    //         <CardHeader className="space-y-3">
    //           <div className="flex items-center justify-between">
    //             <Badge className="bg-amber-100 text-amber-800">
    //               <Clock className="mr-1 h-3 w-3" />
    //               Pending Approval
    //             </Badge>

    //             <span className="text-xs text-gray-500">
    //               Instructor
    //             </span>
    //           </div>

    //           <CardTitle className="text-xl text-gray-900">
    //             Account Awaiting Administrator Approval
    //           </CardTitle>

    //           <CardDescription className="text-gray-600">
    //             {currentUser?.FullName
    //               ? `Hi ${currentUser.FullName}, your instructor account is awaiting administrator approval.`
    //               : "Your instructor account is awaiting administrator approval."}
    //           </CardDescription>
    //         </CardHeader>

    //         <CardContent className="text-sm text-gray-600">
    //           Once your application is approved, you will have access to the
    //           SyntaxCraft Instructor Studio.
    //         </CardContent>

    //         <CardFooter className="flex justify-between border-t border-gray-200 pt-4">
    //           <Button
    //             variant="outline"
    //             onClick={() => window.location.reload()}
    //           >
    //             Refresh Status
    //           </Button>

    //           <Button
    //             onClick={onLogout}
    //             className="bg-emerald-600 text-white hover:bg-emerald-700"
    //           >
    //             Sign Out
    //           </Button>
    //         </CardFooter>
    //       </Card>
    //     </div>
    //   );
    // }

    // // --------------------------------------------------
    // // ACCESS DENIED
    // // --------------------------------------------------

    // function AccessDeniedScreen({ currentUser }) {
    //   return (
    //     <div className="flex min-h-[60vh] items-center justify-center bg-white p-4">
    //       <Card className="w-full max-w-lg border border-gray-200 bg-white text-gray-900 shadow-sm">
    //         <CardHeader className="space-y-3">
    //           <Badge className="w-fit bg-red-100 text-red-700">
    //             <ShieldAlert className="mr-1 h-3 w-3" />
    //             Access Restricted
    //           </Badge>

    //           <CardTitle className="text-xl text-gray-900">
    //             Insufficient Permissions
    //           </CardTitle>

    //           <CardDescription className="text-gray-600">
    //             Your account does not have permission to access this page.
    //           </CardDescription>
    //         </CardHeader>

    //         <CardFooter className="border-t border-gray-200 pt-4">
    //           <Button asChild>
    //             <Link to={getDashboardPathForUser(currentUser)}>
    //               Go to My Dashboard
    //             </Link>
    //           </Button>
    //         </CardFooter>
    //       </Card>
    //     </div>
    //   );
    // }

    // // --------------------------------------------------
    // // PROTECTED ROUTE
    // // --------------------------------------------------

    // function ProtectedRoute({
    //   currentUser,
    //   allowedRoles = [],
    //   onLogout,
    //   children,
    // }) {
    //   const location = useLocation();
    //   const token = localStorage.getItem("syntaxcraft_token");
    //   const role = normalizeRole(currentUser);

    //   if (!token || !currentUser) {
    //     return (
    //       <Navigate
    //         to="/login"
    //         state={{ from: location }}
    //         replace
    //       />
    //     );
    //   }

    //   if (!role) {
    //     return <Navigate to="/login" replace />;
    //   }

    //   const isActive =
    //     currentUser.IsActive === undefined
    //       ? true
    //       : Boolean(currentUser.IsActive);

    //   if (role === "instructor" && !isActive) {
    //     return (
    //       <PendingApprovalScreen
    //         currentUser={currentUser}
    //         onLogout={onLogout}
    //       />
    //     );
    //   }

    //   if (
    //     allowedRoles.length > 0 &&
    //     !allowedRoles.includes(role)
    //   ) {
    //     return <AccessDeniedScreen currentUser={currentUser} />;
    //   }

    //   return children || <Outlet />;
    // }

    // // --------------------------------------------------
    // // MAIN APPLICATION ROUTES
    // // --------------------------------------------------

    // export function AppRoutes({
    //   currentUser = null,
    //   onUpdateUser = null,
    //   onLogout = () => {},
    //   searchQuery = "",
    //   onSearchChange = null,
    //   selectedSubject = "All",
    //   onSelectSubject = null,
    //   courses = undefined,
    //   categories = undefined,
    //   coursesById = undefined,
    //   isLoadingCatalog = false,
    //   onCourseCreated = null,
    //   onToggleLessonComplete = null,
    // }) {
    //   const role = normalizeRole(currentUser);

    //   const isAuthenticated = Boolean(
    //     currentUser &&
    //       localStorage.getItem("syntaxcraft_token") &&
    //       role
    //   );

    //   const dashboard = getDashboardPathForUser(currentUser);

    //   const authRedirect = (element) =>
    //     isAuthenticated ? (
    //       <Navigate to={dashboard} replace />
    //     ) : (
    //       element
    //     );

    //   return (
    //     <Routes>

    //       {/* PUBLIC ROUTES */}

    //       <Route
    //         element={
    //           <MainLayout
    //             currentUser={currentUser}
    //             onLogout={onLogout}
    //             searchQuery={searchQuery}
    //             onSearchChange={onSearchChange || (() => {})}
    //             selectedSubject={selectedSubject}
    //             onSelectSubject={onSelectSubject || (() => {})}
    //             fullWidth
    //           />
    //         }
    //       >
    //         <Route
    //           index
    //           element={
    //             <Home
    //               courses={courses}
    //               categories={categories}
    //               searchQuery={searchQuery}
    //               onSearchChange={onSearchChange}
    //               selectedSubject={selectedSubject}
    //               onSelectSubject={onSelectSubject}
    //               isLoading={isLoadingCatalog}
    //             />
    //           }
    //         />

    //         <Route
    //           path="courses"
    //           element={
    //             <Courses
    //               courses={courses}
    //               categories={categories}
    //               searchQuery={searchQuery}
    //               onSearchChange={onSearchChange}
    //               selectedSubject={selectedSubject}
    //               onSelectSubject={onSelectSubject}
    //               isLoading={isLoadingCatalog}
    //             />
    //           }
    //         />

    //         <Route
    //           path="courses/:courseId"
    //           element={
    //             <CourseDetails
    //               coursesById={coursesById}
    //               onToggleLessonComplete={onToggleLessonComplete}
    //             />
    //           }
    //         />

    //         <Route
    //           path="verify-certificate"
    //           element={<VerifyCertificate />}
    //         />

    //         <Route path="about" element={<About />} />

    //         <Route path="contact" element={<Contact />} />
    //       </Route>

    //       {/* AUTHENTICATION ROUTES */}

    //       <Route
    //         path="/login"
    //         element={authRedirect(
    //           <AuthLayout
    //             title="Welcome Back"
    //             subtitle="Sign in to continue your learning journey."
    //             backTo="/"
    //             backLabel="Back to SyntaxCraft"
    //           >
    //             <Login onLogin={onUpdateUser} />
    //           </AuthLayout>
    //         )}
    //       />

    //       <Route
    //         path="/register"
    //         element={authRedirect(
    //           <AuthLayout
    //             title="Create Your Account"
    //             subtitle="Join SyntaxCraft as a student or apply as an instructor."
    //             backTo="/login"
    //             backLabel="Back to Sign In"
    //           >
    //             <Register
    //               onLogin={onUpdateUser}
    //               currentUser={currentUser}
    //             />
    //           </AuthLayout>
    //         )}
    //       />

    //       <Route
    //         path="/forgot-password"
    //         element={
    //           <AuthLayout
    //             title="Forgot Password"
    //             subtitle="Recover access to your SyntaxCraft account."
    //             backTo="/login"
    //             backLabel="Back to Sign In"
    //           >
    //             <ForgotPassword />
    //           </AuthLayout>
    //         }
    //       />

    //       <Route
    //         path="/reset-password"
    //         element={
    //           <AuthLayout
    //             title="Reset Password"
    //             subtitle="Create a new password for your SyntaxCraft account."
    //             backTo="/login"
    //             backLabel="Back to Sign In"
    //           >
    //             <ResetPassword />
    //           </AuthLayout>
    //         }
    //       />

    //       <Route
    //         path="/verify-email"
    //         element={
    //           <AuthLayout
    //             title="Verify Your Email"
    //             subtitle="Confirm your email address to activate your account."
    //             backTo="/login"
    //             backLabel="Back to Sign In"
    //           >
    //             <VerifyEmail />
    //           </AuthLayout>
    //         }
    //       />

    //       {/* STUDENT ROUTES */}

    //       <Route
    //         path="/student"
    //         element={
    //           <ProtectedRoute
    //             currentUser={currentUser}
    //             allowedRoles={["student"]}
    //             onLogout={onLogout}
    //           >
    //             <StudentLayout
    //               user={currentUser}
    //               onLogout={onLogout}
    //             />
    //           </ProtectedRoute>
    //         }
    //       >
    //         <Route
    //           index
    //           element={<StudentDashboard currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="my-courses"
    //           element={<MyCourses currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="progress"
    //           element={<MyProgress currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId"
    //           element={<LearnCourse currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="quizzes/:quizId"
    //           element={<TakeQuiz currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="quizzes/:quizId/history"
    //           element={<QuizAttemptHistory />}
    //         />

    //         <Route
    //           path="quiz-attempts/:attemptId"
    //           element={<QuizAttemptDetails />}
    //         />

    //         <Route
    //           path="certificates"
    //           element={<MyCertificates currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="profile"
    //           element={
    //             <Profile
    //               currentUser={currentUser}
    //               onUpdateUser={onUpdateUser}
    //             />
    //           }
    //         />
    //       </Route>

    //       {/* INSTRUCTOR ROUTES */}

    //       <Route
    //         path="/instructor"
    //         element={
    //           <ProtectedRoute
    //             currentUser={currentUser}
    //             allowedRoles={["instructor"]}
    //             onLogout={onLogout}
    //           >
    //             <InstructorLayout
    //               user={currentUser}
    //               onLogout={onLogout}
    //             />
    //           </ProtectedRoute>
    //         }
    //       >
    //         <Route
    //           index
    //           element={<InstructorDashboard currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="create-course"
    //           element={
    //             <CreateCourse
    //               currentUser={currentUser}
    //               onCourseCreated={onCourseCreated}
    //             />
    //           }
    //         />

    //         <Route
    //           path="my-courses"
    //           element={<MyCourse currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses"
    //           element={<ManageCourses currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/edit"
    //           element={<EditCourse currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/modules"
    //           element={<ManageModules currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/lessons"
    //           element={<ManageLessons currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/modules/:moduleId/lessons"
    //           element={<ManageLessons currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="lessons"
    //           element={<ManageLessons currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="lessons/:lessonId/exercises"
    //           element={<ManageExercises currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/quizzes"
    //           element={<ManageQuizzes />}
    //         />

    //         <Route
    //           path="quizzes/:quizId/questions"
    //           element={<ManageQuizQuestions />}
    //         />

    //         <Route
    //           path="students"
    //           element={<StudentProgress currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="exercises/:exerciseId/submissions"
    //           element={<ReviewSubmissions currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses/:courseId/students"
    //           element={<StudentProgress currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="settings"
    //           element={
    //             <InstructorSettings
    //               currentUser={currentUser}
    //               onUpdateUser={onUpdateUser}
    //             />
    //           }
    //         />
    //       </Route>

    //       {/* ADMIN ROUTES */}

    //       <Route
    //         path="/admin"
    //         element={
    //           <ProtectedRoute
    //             currentUser={currentUser}
    //             allowedRoles={["admin"]}
    //             onLogout={onLogout}
    //           >
    //             <AdminLayout
    //               user={currentUser}
    //               onLogout={onLogout}
    //             />
    //           </ProtectedRoute>
    //         }
    //       >
    //         <Route
    //           index
    //           element={<AdminDashboard currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="users"
    //           element={<ManageUsers currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="courses"
    //           element={<AdminManageCourses currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="categories"
    //           element={<ManageCategories currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="instructors"
    //           element={<ManageInstructors currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="reports"
    //           element={<Reports currentUser={currentUser} />}
    //         />

    //         <Route
    //           path="settings"
    //           element={<Settings currentUser={currentUser} />}
    //         />
    //       </Route>

    //       {/* FALLBACK ROUTE */}

    //       <Route
    //         path="*"
    //         element={
    //           isAuthenticated ? (
    //             <Navigate to={dashboard} replace />
    //           ) : (
    //             <Navigate to="/" replace />
    //           )
    //         }
    //       />

    //     </Routes>
    //   );
    // }

    // export const AppRoute = AppRoutes;

    // export default AppRoutes;
    // ```
    import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { Clock, ShieldAlert } from "lucide-react";

import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CardContent,
} from "../components/ui/card";

// Layouts
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import StudentLayout from "../layouts/StudentLayout";
import InstructorLayout from "../layouts/InstructorLayout";
import AdminLayout from "../layouts/AdminLayout";

// Authentication pages
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import VerifyEmail from "../pages/auth/VerifyEmail";

// Public pages
import Home from "../pages/public/Home";
import Courses from "../pages/public/Courses";
import CourseDetails from "../pages/public/CourseDetails";
import VerifyCertificate from "../pages/public/VerifyCertificate";
import About from "../pages/public/About";
import Contact from "../pages/public/Contact";

// Student pages
import StudentDashboard from "../pages/student/Dashboard";
import MyCourses from "../pages/student/MyCourses";
import LearnCourse from "../pages/student/LearnCourse";
import TakeQuiz from "../pages/student/TakeQuiz";
import QuizAttemptHistory from "../pages/student/QuizAttemptHistory";
import QuizAttemptDetails from "../pages/student/QuizAttemptDetails";
import MyCertificates from "../pages/student/MyCertificates";
import MyProgress from "../pages/student/MyProgress";
import Profile from "../pages/student/profile";

// Instructor pages
import InstructorDashboard from "../pages/instructor/Dashboard";
import CreateCourse from "../pages/instructor/CreateCourse";
import EditCourse from "../pages/instructor/EditCourse";
import MyCourse from "../pages/instructor/MyCourse";
import ManageCourses from "../pages/instructor/ManageCourses";
import ManageModules from "../pages/instructor/ManageModules";
import ManageLessons from "../pages/instructor/ManageLessons";
import ManageExercises from "../pages/instructor/ManageExercises";
import ReviewSubmissions from "../pages/instructor/ReviewSubmissions";
import ManageQuizzes from "../pages/instructor/ManageQuizzes";
import ManageQuizQuestions from "../pages/instructor/ManageQuizQuestions";
import StudentProgress from "../pages/instructor/StudentProgress";
import InstructorSettings from "../pages/instructor/InstructorSettings";

// Admin pages
import AdminDashboard from "../pages/admin/Dashboard";
import ManageUsers from "../pages/admin/ManageUsers";
import AdminManageCourses from "../pages/admin/ManageCourses";
import ManageCategories from "../pages/admin/ManageCategories";
import ManageInstructors from "../pages/admin/ManageInstructors";
import Reports from "../pages/admin/Reports";
import Settings from "../pages/admin/Settings";

// --------------------------------------------------
// ROLE HELPERS
// --------------------------------------------------

export function normalizeRole(user) {
  const role = String(
    user?.RoleName ??
      user?.roleName ??
      user?.role ??
      user?.Role ??
      ""
  )
    .trim()
    .toLowerCase();

  if (role === "student") return "student";
  if (role === "instructor") return "instructor";

  if (role === "admin" || role === "administrator") {
    return "admin";
  }

  return "";
}

export function getDashboardPathForUser(user) {
  const role = normalizeRole(user);

  switch (role) {
    case "student":
      return "/student";

    case "instructor":
      return "/instructor";

    case "admin":
      return "/admin";

    default:
      return "/login";
  }
}

// --------------------------------------------------
// PENDING INSTRUCTOR APPROVAL
// --------------------------------------------------

function PendingApprovalScreen({ currentUser, onLogout }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white p-4">
      <Card className="w-full max-w-lg border border-gray-200 bg-white text-gray-900 shadow-sm">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between">
            <Badge className="bg-amber-100 text-amber-800">
              <Clock className="mr-1 h-3 w-3" />
              Pending Approval
            </Badge>

            <span className="text-xs text-gray-500">
              Instructor
            </span>
          </div>

          <CardTitle className="text-xl text-gray-900">
            Account Awaiting Administrator Approval
          </CardTitle>

          <CardDescription className="text-gray-600">
            {currentUser?.FullName
              ? `Hi ${currentUser.FullName}, your instructor account is awaiting administrator approval.`
              : "Your instructor account is awaiting administrator approval."}
          </CardDescription>
        </CardHeader>

        <CardContent className="text-sm text-gray-600">
          Once your application is approved, you will have access to the
          SyntaxCraft Instructor Studio.
        </CardContent>

        <CardFooter className="flex justify-between border-t border-gray-200 pt-4">
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Refresh Status
          </Button>

          <Button
            onClick={onLogout}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Sign Out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// --------------------------------------------------
// ACCESS DENIED
// --------------------------------------------------

function AccessDeniedScreen({ currentUser }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white p-4">
      <Card className="w-full max-w-lg border border-gray-200 bg-white text-gray-900 shadow-sm">
        <CardHeader className="space-y-3">
          <Badge className="w-fit bg-red-100 text-red-700">
            <ShieldAlert className="mr-1 h-3 w-3" />
            Access Restricted
          </Badge>

          <CardTitle className="text-xl text-gray-900">
            Insufficient Permissions
          </CardTitle>

          <CardDescription className="text-gray-600">
            Your account does not have permission to access this page.
          </CardDescription>
        </CardHeader>

        <CardFooter className="border-t border-gray-200 pt-4">
          <Button asChild>
            <Link to={getDashboardPathForUser(currentUser)}>
              Go to My Dashboard
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// --------------------------------------------------
// PROTECTED ROUTE
// --------------------------------------------------

function ProtectedRoute({
  currentUser,
  allowedRoles = [],
  onLogout,
  children,
}) {
  const location = useLocation();
  const token = localStorage.getItem("syntaxcraft_token");
  const role = normalizeRole(currentUser);

  if (!token || !currentUser) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  const isActive =
    currentUser.IsActive === undefined
      ? true
      : Boolean(currentUser.IsActive);

  if (role === "instructor" && !isActive) {
    return (
      <PendingApprovalScreen
        currentUser={currentUser}
        onLogout={onLogout}
      />
    );
  }

  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(role)
  ) {
    return <AccessDeniedScreen currentUser={currentUser} />;
  }

  return children || <Outlet />;
}

// --------------------------------------------------
// MAIN APPLICATION ROUTES
// --------------------------------------------------

export function AppRoutes({
  currentUser = null,
  onUpdateUser = null,
  onLogout = () => {},
  searchQuery = "",
  onSearchChange = null,
  selectedSubject = "All",
  onSelectSubject = null,
  courses = undefined,
  categories = undefined,
  coursesById = undefined,
  isLoadingCatalog = false,
  onCourseCreated = null,
  onToggleLessonComplete = null,
}) {
  const role = normalizeRole(currentUser);

  const isAuthenticated = Boolean(
    currentUser &&
      localStorage.getItem("syntaxcraft_token") &&
      role
  );

  const dashboard = getDashboardPathForUser(currentUser);

  const authRedirect = (element) =>
    isAuthenticated ? (
      <Navigate to={dashboard} replace />
    ) : (
      element
    );

  return (
    <Routes>

      {/* PUBLIC ROUTES */}

      <Route
        element={
          <MainLayout
            currentUser={currentUser}
            onLogout={onLogout}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange || (() => {})}
            selectedSubject={selectedSubject}
            onSelectSubject={onSelectSubject || (() => {})}
            fullWidth
          />
        }
      >
        <Route
          index
          element={
            <Home
              courses={courses}
              categories={categories}
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
              selectedSubject={selectedSubject}
              onSelectSubject={onSelectSubject}
              isLoading={isLoadingCatalog}
            />
          }
        />

        <Route
          path="courses"
          element={
            <Courses
              courses={courses}
              categories={categories}
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
              selectedSubject={selectedSubject}
              onSelectSubject={onSelectSubject}
              isLoading={isLoadingCatalog}
            />
          }
        />

        <Route
          path="courses/:courseId"
          element={
            <CourseDetails
              coursesById={coursesById}
              onToggleLessonComplete={onToggleLessonComplete}
            />
          }
        />

        <Route
          path="verify-certificate"
          element={<VerifyCertificate />}
        />

        <Route path="about" element={<About />} />

        <Route path="contact" element={<Contact />} />
      </Route>

      {/* AUTHENTICATION ROUTES */}

      <Route
        path="/login"
        element={authRedirect(
          <AuthLayout
            title="Welcome Back"
            subtitle="Sign in to continue your learning journey."
            backTo="/"
            backLabel="Back to SyntaxCraft"
          >
            <Login onLogin={onUpdateUser} />
          </AuthLayout>
        )}
      />

      <Route
        path="/register"
        element={authRedirect(
          <AuthLayout
            title="Create Your Account"
            subtitle="Join SyntaxCraft as a student or apply as an instructor."
            backTo="/login"
            backLabel="Back to Sign In"
          >
            <Register
              onLogin={onUpdateUser}
              currentUser={currentUser}
            />
          </AuthLayout>
        )}
      />

      <Route
        path="/forgot-password"
        element={
          <AuthLayout
            title="Forgot Password"
            subtitle="Recover access to your SyntaxCraft account."
            backTo="/login"
            backLabel="Back to Sign In"
          >
            <ForgotPassword />
          </AuthLayout>
        }
      />

      <Route
        path="/reset-password"
        element={
          <AuthLayout
            title="Reset Password"
            subtitle="Create a new password for your SyntaxCraft account."
            backTo="/login"
            backLabel="Back to Sign In"
          >
            <ResetPassword />
          </AuthLayout>
        }
      />

      <Route
        path="/verify-email"
        element={
          <AuthLayout
            title="Verify Your Email"
            subtitle="Confirm your email address to activate your account."
            backTo="/login"
            backLabel="Back to Sign In"
          >
            <VerifyEmail />
          </AuthLayout>
        }
      />

      {/* STUDENT ROUTES */}

      <Route
        path="/student"
        element={
          <ProtectedRoute
            currentUser={currentUser}
            allowedRoles={["student"]}
            onLogout={onLogout}
          >
            <StudentLayout
              user={currentUser}
              onLogout={onLogout}
            />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<StudentDashboard currentUser={currentUser} />}
        />

        <Route
          path="my-courses"
          element={<MyCourses currentUser={currentUser} />}
        />

        <Route
          path="progress"
          element={<MyProgress currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId"
          element={<LearnCourse currentUser={currentUser} />}
        />

        <Route
          path="quizzes/:quizId"
          element={<TakeQuiz currentUser={currentUser} />}
        />

        <Route
          path="quizzes/:quizId/history"
          element={<QuizAttemptHistory />}
        />

        <Route
          path="quiz-attempts/:attemptId"
          element={<QuizAttemptDetails />}
        />

        <Route
          path="certificates"
          element={<MyCertificates currentUser={currentUser} />}
        />

        <Route
          path="profile"
          element={
            <Profile
              currentUser={currentUser}
              onUpdateUser={onUpdateUser}
            />
          }
        />
      </Route>

      {/* INSTRUCTOR ROUTES */}

      <Route
        path="/instructor"
        element={
          <ProtectedRoute
            currentUser={currentUser}
            allowedRoles={["instructor"]}
            onLogout={onLogout}
          >
            <InstructorLayout
              user={currentUser}
              onLogout={onLogout}
            />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<InstructorDashboard currentUser={currentUser} />}
        />

        <Route
          path="create-course"
          element={
            <CreateCourse
              currentUser={currentUser}
              onCourseCreated={onCourseCreated}
            />
          }
        />

        <Route
          path="my-courses"
          element={<MyCourse currentUser={currentUser} />}
        />

        <Route
          path="courses"
          element={<ManageCourses currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/edit"
          element={<EditCourse currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/modules"
          element={<ManageModules currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/lessons"
          element={<ManageLessons currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/modules/:moduleId/lessons"
          element={<ManageLessons currentUser={currentUser} />}
        />

        <Route
          path="lessons"
          element={<ManageLessons currentUser={currentUser} />}
        />

        <Route
          path="lessons/:lessonId/exercises"
          element={<ManageExercises currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/quizzes"
          element={<ManageQuizzes />}
        />

        <Route
          path="quizzes/:quizId/questions"
          element={<ManageQuizQuestions />}
        />

        <Route
          path="students"
          element={<StudentProgress currentUser={currentUser} />}
        />

        <Route
          path="exercises/:exerciseId/submissions"
          element={<ReviewSubmissions currentUser={currentUser} />}
        />

        <Route
          path="courses/:courseId/students"
          element={<StudentProgress currentUser={currentUser} />}
        />

        <Route
          path="settings"
          element={
            <InstructorSettings
              currentUser={currentUser}
              onUpdateUser={onUpdateUser}
            />
          }
        />
      </Route>

      {/* ADMIN ROUTES */}

      <Route
        path="/admin"
        element={
          <ProtectedRoute
            currentUser={currentUser}
            allowedRoles={["admin"]}
            onLogout={onLogout}
          >
            <AdminLayout
              user={currentUser}
              onLogout={onLogout}
            />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<AdminDashboard currentUser={currentUser} />}
        />

        <Route
          path="users"
          element={<ManageUsers currentUser={currentUser} />}
        />

        <Route
          path="courses"
          element={<AdminManageCourses currentUser={currentUser} />}
        />

        <Route
          path="categories"
          element={<ManageCategories currentUser={currentUser} />}
        />

        <Route
          path="instructors"
          element={<ManageInstructors currentUser={currentUser} />}
        />

        <Route
          path="reports"
          element={<Reports currentUser={currentUser} />}
        />

        <Route
          path="settings"
          element={<Settings currentUser={currentUser} />}
        />
      </Route>

      {/* FALLBACK ROUTE */}

      <Route
        path="*"
        element={
          isAuthenticated ? (
            <Navigate to={dashboard} replace />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

    </Routes>
  );
}

export const AppRoute = AppRoutes;

export default AppRoutes;