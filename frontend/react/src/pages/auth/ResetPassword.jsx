
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Code2,
  Lock,
  ArrowLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";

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

function validatePassword(password) {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

function PasswordRequirement({ passed, children }) {
  return (
    <div
      className={`flex items-center gap-2 text-xs ${
        passed ? "text-green-400" : "text-slate-400"
      }`}
    >
      {passed ? (
        <CheckCircle2 className="h-4 w-4" />
      ) : (
        <XCircle className="h-4 w-4" />
      )}
      {children}
    </div>
  );
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [formData, setFormData] = useState({
    Password: "",
    ConfirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const checks = validatePassword(formData.Password);

  const isPasswordStrong = Object.values(checks).every(Boolean);

  const passwordsMatch =
    formData.Password === formData.ConfirmPassword &&
    formData.ConfirmPassword.length > 0;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrorMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!token) {
      setErrorMessage("The password reset link is invalid.");
      return;
    }

    if (!isPasswordStrong) {
      setErrorMessage("Please meet all password requirements.");
      return;
    }

    if (formData.Password !== formData.ConfirmPassword) {
      setErrorMessage("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            Password: formData.Password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to reset your password."
        );
      }

      setSuccessMessage(data.message);

      setFormData({
        Password: "",
        ConfirmPassword: "",
      });
    } catch (error) {
      setErrorMessage(
        error.message || "Something went wrong. Please try again."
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
            Reset Your Password
          </CardTitle>

          <p className="text-sm text-slate-400">
            Create a new strong password for your SyntaxCraft account.
          </p>
        </CardHeader>

        <CardContent>
          {!token && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              The reset token is missing. Please request a new password
              reset link.
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
              {successMessage}
            </div>
          )}

          {!successMessage && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  New Password
                </label>

                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <Input
                    name="Password"
                    type="password"
                    value={formData.Password}
                    onChange={handleChange}
                    placeholder="Enter your new password"
                    autoComplete="new-password"
                    required
                    disabled={!token}
                    className="border-slate-700 bg-slate-800 pl-10 text-white"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-3 space-y-2">
                <p className="mb-2 text-sm font-medium text-slate-300">
                  Password requirements
                </p>

                <PasswordRequirement passed={checks.length}>
                  At least 8 characters
                </PasswordRequirement>

                <PasswordRequirement passed={checks.uppercase}>
                  At least one uppercase letter
                </PasswordRequirement>

                <PasswordRequirement passed={checks.lowercase}>
                  At least one lowercase letter
                </PasswordRequirement>

                <PasswordRequirement passed={checks.number}>
                  At least one number
                </PasswordRequirement>

                <PasswordRequirement passed={checks.special}>
                  At least one special character
                </PasswordRequirement>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Confirm New Password
                </label>

                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <Input
                    name="ConfirmPassword"
                    type="password"
                    value={formData.ConfirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your new password"
                    autoComplete="new-password"
                    required
                    disabled={!token}
                    className="border-slate-700 bg-slate-800 pl-10 text-white"
                  />
                </div>

                {formData.ConfirmPassword && (
                  <p
                    className={`mt-2 text-xs ${
                      passwordsMatch
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {passwordsMatch
                      ? "Passwords match."
                      : "Passwords do not match."}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || !token}
                className="w-full"
              >
                {loading ? "Resetting Password..." : "Reset Password"}
              </Button>
            </form>
          )}

          <Link
            to="/login"
            className="mt-6 flex items-center justify-center gap-2 text-sm text-blue-400 hover:text-blue-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
