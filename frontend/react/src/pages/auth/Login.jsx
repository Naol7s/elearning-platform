
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Code2, Lock, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const ROLE_DASHBOARDS = {
  student: "/student",
  instructor: "/instructor",
  administrator: "/admin",
  admin: "/admin",
};

function normalizeRole(roleName) {
  const role = String(roleName || "").trim().toLowerCase();

  if (role === "student") return "student";
  if (role === "instructor") return "instructor";

  if (role === "administrator" || role === "admin") {
    return "administrator";
  }

  return "";
}

export default function Login({ onLogin = null }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    Email: "",
    Password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!formData.Email.trim() || !formData.Password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          Email: formData.Email.trim(),
          Password: formData.Password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Invalid email or password.");
      }

      if (!data.token || !data.user) {
        throw new Error(
          "The server did not return a valid login session."
        );
      }

      const role = normalizeRole(data.user.RoleName);

      if (!role) {
        throw new Error(
          "Your account role is missing or invalid. Please contact the administrator."
        );
      }

      const activeUser = {
        ...data.user,
        role,
      };

      // Save authentication information.
      localStorage.setItem("syntaxcraft_token", data.token);
      localStorage.setItem(
        "syntaxcraft_user",
        JSON.stringify(activeUser)
      );

      // Update global application authentication state.
      if (onLogin) {
        onLogin(activeUser, data.token);
      }

      // Redirect according to the user's role.
      const requestedPath = location.state?.from?.pathname;
      const dashboard = ROLE_DASHBOARDS[role];

      const destination =
        requestedPath && requestedPath !== "/login"
          ? requestedPath
          : dashboard;

      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(
        error.message || "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900 text-white">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600">
            <Code2 className="h-8 w-8 text-white" />
          </div>

          <CardTitle className="text-2xl font-bold">
            Welcome Back
          </CardTitle>

          <p className="text-sm text-slate-400">
            Log in to continue learning with LearnTech.
          </p>
        </CardHeader>

        <CardContent>
          {errorMessage && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <Input
                  name="Email"
                  type="email"
                  value={formData.Email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="border-slate-700 bg-slate-800 pl-10 text-white"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <Input
                  name="Password"
                  type="password"
                  value={formData.Password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="border-slate-700 bg-slate-800 pl-10 text-white"
                />
              </div>

              {/* Forgot Password Link */}
              <div className="mt-2 flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-blue-400 transition-colors hover:text-blue-300"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full"
            >
              {loading ? "Logging in..." : "Log In"}
            </Button>
          </form>

          {/* Registration Link */}
          <p className="mt-6 text-center text-sm text-slate-400">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-blue-400 hover:text-blue-300"
            >
              Get Started
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
