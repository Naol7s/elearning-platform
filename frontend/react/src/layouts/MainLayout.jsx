
import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

export default function MainLayout({
  children = null,
  currentUser = null,
  onLogout = () => {},
  searchQuery = "",
  onSearchChange = () => {},
  selectedSubject = "All",
  onSelectSubject = () => {},
  showFooter = true,
  fullWidth = false,
}) {
  const content = children ?? <Outlet />;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar
        currentUser={currentUser}
        onLogout={onLogout}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        selectedSubject={selectedSubject}
        onSelectSubject={onSelectSubject}
      />

      <div className="flex-1">
        {fullWidth ? (
          content
        ) : (
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {content}
          </div>
        )}
      </div>

      {showFooter && <Footer />}
    </div>
  );
}