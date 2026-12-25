// import { useState } from "react";
// import { Outlet } from "react-router-dom";
// import Sidebar from "../components/common/Sidebar";
// import Header from "../components/common/PageHeader";

// export default function StudentLayout({
//   children = null,
//   title = "Student Dashboard",
//   description = "Track your enrolled courses, coding practice, and quiz scores.",
//   badgeText = "Student",
//   user = null,
//   actionLabel = "",
//   onAction = null,
//   actionIcon = undefined,
//   rightContent = null,
//   onLogout = () => {},
// }) {
//   const [sidebarOpen, setSidebarOpen] = useState(false);
//   const pageContent = children ?? <Outlet />;

//   return (
//     <div className="flex min-h-screen bg-background text-foreground">
//       <Sidebar
//         role="student"
//         user={user}
//         isOpen={sidebarOpen}
//         onClose={() => setSidebarOpen(false)}
//         onLogout={onLogout}
//       />

//       <div className="flex min-w-0 flex-1 flex-col">
//         <Header
//           title={title}
//           description={description}
//           badgeText={badgeText}
//           onOpenSidebar={() => setSidebarOpen(true)}
//           actionLabel={actionLabel}
//           onAction={onAction}
//           actionIcon={actionIcon}
//           rightContent={rightContent}
//         />

//         <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
//           {pageContent}
//         </main>
//       </div>
//     </div>
//   );
// }

import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/PageHeader";

export default function InstructorLayout({
  children = null,
  title = "Instructor Dashboard",
  description = "Manage your courses, lessons, quizzes, and students.",
  badgeText = "Instructor",
  user = null,
  actionLabel = "",
  onAction = null,
  actionIcon = undefined,
  rightContent = null,
  onLogout = () => {},
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageContent = children ?? <Outlet />;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        role="instructor"
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          description={description}
          badgeText={badgeText}
          onOpenSidebar={() => setSidebarOpen(true)}
          actionLabel={actionLabel}
          onAction={onAction}
          actionIcon={actionIcon}
          rightContent={rightContent}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {pageContent}
        </main>
      </div>
    </div>
  );
}
