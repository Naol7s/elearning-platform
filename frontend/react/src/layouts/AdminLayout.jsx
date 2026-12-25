import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/PageHeader";

export default function AdminLayout({
  children = null,
  title = "Admin Console",
  description = "Manage platform users, role assignments, course catalog, categories, and system reports.",
  badgeText = "Admin",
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
        role="admin"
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