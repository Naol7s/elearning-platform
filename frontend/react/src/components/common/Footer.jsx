
import { Link } from "react-router-dom";
import { Code2, BookOpen, Info, Mail } from "lucide-react";

const footerLinks = [
  { label: "Home", to: "/", icon: Code2 },
  { label: "Courses", to: "/courses", icon: BookOpen },
  { label: "About", to: "/about", icon: Info },
  { label: "Contact", to: "/contact", icon: Mail },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30 text-muted-foreground">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              {/* <Code2 className="h-5 w-5" /> */}
            </div>

            <div>
              <p className="font-bold text-foreground">LearnTech</p>
              <p className="text-xs">
                Interactive Coding & Assessment LMS
              </p>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {footerLinks.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-1.5 text-sm transition-colors hover:text-emerald-600"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 border-t border-border pt-5 text-center">
          <p className="text-xs">
            &copy; {new Date().getFullYear()}Learntech. All rights reserved.
          </p>
          <p className="mt-2 text-xs">
            Learn, practice, and build your coding skills.
          </p>
        </div>
      </div>
    </footer>
  );
}
