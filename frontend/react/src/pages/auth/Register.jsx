
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Briefcase,
  Code2,
  GraduationCap,
  ShieldCheck,
  MailCheck,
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

function normalizeRole(roleName) {
  const role = String(roleName || "").trim().toLowerCase();

  if (role === "student") return "student";
  if (role === "instructor") return "instructor";

  if (role === "admin" || role === "administrator") {
    return "administrator";
  }

  return "";
}

function isAdminUser(user) {
  const role = normalizeRole(
    user?.role ??
      user?.RoleName ??
      user?.roleName ??
      user?.Role
  );

  return role === "administrator";
}

function validatePassword(password) {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

const passwordRequirements = [
  ["length", "At least 8 characters"],
  ["uppercase", "One uppercase letter (A-Z)"],
  ["lowercase", "One lowercase letter (a-z)"],
  ["number", "One number (0-9)"],
  ["special", "One special character (@, #, !, etc.)"],
];

export default function Register({
  currentUser = null,
}) {
  const [accountType, setAccountType] = useState("student");

  const [formData, setFormData] = useState({
    FullName: "",
    Email: "",
    Password: "",
    ConfirmPassword: "",
    ProfileImage: "",
    Categories: "",
    ProposedCourse: "",
    ExperienceYears: "",
    ExperienceBio: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [registrationComplete, setRegistrationComplete] =
    useState(false);

  const canRegisterAdmin = isAdminUser(currentUser);

  const passwordChecks = validatePassword(formData.Password);

  const isPasswordStrong =
    Object.values(passwordChecks).every(Boolean);

  const visibleAccountType =
    accountType === "admin" && !canRegisterAdmin
      ? "student"
      : accountType;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrorMessage("");
  };

  const resetForm = () => {
    setFormData({
      FullName: "",
      Email: "",
      Password: "",
      ConfirmPassword: "",
      ProfileImage: "",
      Categories: "",
      ProposedCourse: "",
      ExperienceYears: "",
      ExperienceBio: "",
    });
  };

  const handleAccountTypeChange = (type) => {
    setAccountType(type);
    setErrorMessage("");
    setSuccessMessage("");
    setRegistrationComplete(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (
      !formData.FullName.trim() ||
      !formData.Email.trim() ||
      !formData.Password ||
      !formData.ConfirmPassword
    ) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.Email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!isPasswordStrong) {
      setErrorMessage(
        "Your password does not meet all the security requirements."
      );
      return;
    }

    if (formData.Password !== formData.ConfirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (
      visibleAccountType === "instructor" &&
      (
        !formData.Categories.trim() ||
        !formData.ProposedCourse.trim() ||
        !formData.ExperienceBio.trim()
      )
    ) {
      setErrorMessage(
        "Please complete all instructor application fields."
      );
      return;
    }

    if (
      visibleAccountType === "admin" &&
      !canRegisterAdmin
    ) {
      setErrorMessage(
        "You are not authorized to register an administrator."
      );
      return;
    }

    let endpoint = "";
    let payload = {};

    const basicPayload = {
      FullName: formData.FullName.trim(),
      Email: formData.Email.trim().toLowerCase(),
      Password: formData.Password,
      ProfileImage: formData.ProfileImage.trim() || null,
    };

    if (visibleAccountType === "student") {
      endpoint = "/auth/registerStudent";
      payload = basicPayload;
    } else if (visibleAccountType === "instructor") {
      endpoint = "/auth/registerInstructor";

      payload = {
        ...basicPayload,
        Categories: formData.Categories
          .split(",")
          .map((category) => category.trim())
          .filter(Boolean),
        ProposedCourse: formData.ProposedCourse.trim(),
        ExperienceYears:
          Number(formData.ExperienceYears) || 0,
        ExperienceBio: formData.ExperienceBio.trim(),
      };
    } else {
      endpoint = "/auth/registerAdmin";
      payload = basicPayload;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("syntaxcraft_token");

      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(visibleAccountType === "admin" && token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Registration failed."
        );
      }

      setRegistrationComplete(true);
      resetForm();

      if (visibleAccountType === "student") {
        if (data.emailSent === false) {
          setSuccessMessage(
            "Your student account was created, but we could not send the verification email. Please contact support for assistance."
          );
        } else {
          setSuccessMessage(
            "Your student account was created successfully! Please check your email and click the verification link before logging in."
          );
        }
      } else if (visibleAccountType === "instructor") {
        if (data.emailSent === false) {
          setSuccessMessage(
            "Your instructor application was submitted, but the verification email could not be sent. Please contact support."
          );
        } else {
          setSuccessMessage(
            "Your instructor application was submitted! Please verify your email address. Your instructor account will also require administrator approval."
          );
        }
      } else {
        if (data.emailSent === false) {
          setSuccessMessage(
            "The administrator account was created, but the verification email could not be sent. Please contact support."
          );
        } else {
          setSuccessMessage(
            "Administrator account created successfully! Please check your email and verify your address before logging in."
          );
        }
      }
    } catch (error) {
      setErrorMessage(
        error.message || "Something went wrong during registration."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <Card className="w-full max-w-xl border-slate-800 bg-slate-900 text-white">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600">
            <Code2 className="h-8 w-8 text-white" />
          </div>

          <CardTitle className="text-2xl font-bold">
            Create Your SyntaxCraft Account
          </CardTitle>

          <p className="text-sm text-slate-400">
            Join SyntaxCraft and start your learning journey.
          </p>
        </CardHeader>

        <CardContent>
          {registrationComplete ? (
            <div className="space-y-5 py-6 text-center">
              <MailCheck className="mx-auto h-16 w-16 text-green-400" />

              <h2 className="text-xl font-semibold text-white">
                Registration Successful!
              </h2>

              <p className="text-sm leading-6 text-slate-300">
                {successMessage}
              </p>

              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-blue-200">
                Check your inbox and spam folder for the
                SyntaxCraft verification email.
              </div>

              <Button asChild className="w-full">
                <Link to="/login">Continue to Login</Link>
              </Button>

              <button
                type="button"
                onClick={() => {
                  setRegistrationComplete(false);
                  setSuccessMessage("");
                }}
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Register another account
              </button>
            </div>
          ) : (
            <>
              {/* ACCOUNT TYPE */}
              <div className="mb-6 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={
                    visibleAccountType === "student"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    handleAccountTypeChange("student")
                  }
                  className="gap-2"
                >
                  <GraduationCap className="h-4 w-4" />
                  Student
                </Button>

                <Button
                  type="button"
                  variant={
                    visibleAccountType === "instructor"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    handleAccountTypeChange("instructor")
                  }
                  className="gap-2"
                >
                  <Briefcase className="h-4 w-4" />
                  Instructor
                </Button>

                {canRegisterAdmin && (
                  <Button
                    type="button"
                    variant={
                      visibleAccountType === "admin"
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      handleAccountTypeChange("admin")
                    }
                    className="col-span-2 gap-2"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Administrator
                  </Button>
                )}
              </div>

              {/* ERROR MESSAGE */}
              {errorMessage && (
                <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {errorMessage}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                {/* FULL NAME */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Full Name *
                  </label>

                  <Input
                    name="FullName"
                    value={formData.FullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                    autoComplete="name"
                    className="border-slate-700 bg-slate-800 text-white"
                  />
                </div>

                {/* EMAIL */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Email Address *
                  </label>

                  <Input
                    name="Email"
                    type="email"
                    value={formData.Email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="border-slate-700 bg-slate-800 text-white"
                  />
                </div>

                {/* PASSWORD */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Password *
                  </label>

                  <Input
                    name="Password"
                    type="password"
                    value={formData.Password}
                    onChange={handleChange}
                    placeholder="Create a strong password"
                    required
                    autoComplete="new-password"
                    className="border-slate-700 bg-slate-800 text-white"
                  />

                  <div className="mt-3 rounded-lg border border-slate-700 bg-slate-800/60 p-3">
                    <p className="mb-3 text-xs font-semibold text-slate-300">
                      Password requirements
                    </p>

                    <div className="space-y-2">
                      {passwordRequirements.map(
                        ([key, label]) => (
                          <div
                            key={key}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span
                              className={
                                passwordChecks[key]
                                  ? "font-bold text-green-400"
                                  : "text-slate-500"
                              }
                            >
                              {passwordChecks[key] ? "✓" : "○"}
                            </span>

                            <span
                              className={
                                passwordChecks[key]
                                  ? "text-green-400"
                                  : "text-slate-400"
                              }
                            >
                              {label}
                            </span>
                          </div>
                        )
                      )}
                    </div>

                    {formData.Password && (
                      <p
                        className={`mt-3 text-xs font-semibold ${
                          isPasswordStrong
                            ? "text-green-400"
                            : "text-yellow-400"
                        }`}
                      >
                        {isPasswordStrong
                          ? "Strong password"
                          : "Your password needs improvement."}
                      </p>
                    )}
                  </div>
                </div>

                {/* CONFIRM PASSWORD */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Confirm Password *
                  </label>

                  <Input
                    name="ConfirmPassword"
                    type="password"
                    value={formData.ConfirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    required
                    autoComplete="new-password"
                    className="border-slate-700 bg-slate-800 text-white"
                  />

                  {formData.ConfirmPassword && (
                    <p
                      className={`mt-2 text-xs ${
                        formData.Password ===
                        formData.ConfirmPassword
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {formData.Password ===
                      formData.ConfirmPassword
                        ? "Passwords match."
                        : "Passwords do not match."}
                    </p>
                  )}
                </div>

                {/* PROFILE IMAGE */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Profile Image URL (optional)
                  </label>

                  <Input
                    name="ProfileImage"
                    type="url"
                    value={formData.ProfileImage}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className="border-slate-700 bg-slate-800 text-white"
                  />
                </div>

                {/* INSTRUCTOR APPLICATION */}
                {visibleAccountType === "instructor" && (
                  <div className="space-y-4 rounded-lg border border-slate-700 p-4">
                    <div className="flex items-center gap-2 text-blue-400">
                      <BookOpen className="h-5 w-5" />
                      <h3 className="font-semibold">
                        Instructor Application
                      </h3>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Teaching Categories *
                      </label>

                      <Input
                        name="Categories"
                        value={formData.Categories}
                        onChange={handleChange}
                        placeholder="fullstack development"
                        required
                        className="border-slate-700 bg-slate-800 text-white"
                      />

                      {/* <p className="mt-1 text-xs text-slate-400">
                        Separate multiple categories with commas.
                      </p> */}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Proposed Course *
                      </label>

                      <Input
                        name="ProposedCourse"
                        value={formData.ProposedCourse}
                        onChange={handleChange}
                        placeholder="e.g. Python, java"
                        required
                        className="border-slate-700 bg-slate-800 text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Years of Experience
                      </label>

                      <Input
                        name="ExperienceYears"
                        type="number"
                        min="0"
                        value={formData.ExperienceYears}
                        onChange={handleChange}
                        placeholder="e.g. 3"
                        className="border-slate-700 bg-slate-800 text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Experience and Background *
                      </label>

                      <textarea
                        name="ExperienceBio"
                        value={formData.ExperienceBio}
                        onChange={handleChange}
                        placeholder="Describe your teaching and professional experience..."
                        required
                        rows={4}
                        className="w-full rounded-md border border-slate-700 bg-slate-800 p-3 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <p className="text-xs text-slate-400">
                      Instructor accounts require email verification
                      and administrator approval before access is granted.
                    </p>
                  </div>
                )}

                {/* SUBMIT */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full"
                >
                  {loading
                    ? "Please wait..."
                    : visibleAccountType === "instructor"
                      ? "Submit Instructor Application"
                      : visibleAccountType === "admin"
                        ? "Create Administrator Account"
                        : "Create Student Account"}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-400">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-blue-400 hover:text-blue-300"
                >
                  Log in
                </Link>
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
