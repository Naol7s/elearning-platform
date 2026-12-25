
import { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Lock,
  Mail,
  Save,
  Shield,
  User,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);

  if (!parts.length) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export default function InstructorSettings({
  currentUser = null,
  onUpdateUser = null,
}) {
  const [fullName, setFullName] = useState(
    currentUser?.FullName || currentUser?.name || ""
  );
  const [email, setEmail] = useState(
    currentUser?.Email || currentUser?.email || ""
  );
  const [profileImage, setProfileImage] = useState(
    currentUser?.ProfileImage || ""
  );
  const [isActive, setIsActive] = useState(
    currentUser?.IsActive !== undefined
      ? Boolean(currentUser.IsActive)
      : true
  );
  const [userId, setUserId] = useState(
    currentUser?.UserID ?? currentUser?.id ?? null
  );

  const [profileStatus, setProfileStatus] = useState({
    type: "",
    message: "",
  });
  const [passwordStatus, setPasswordStatus] = useState({
    type: "",
    message: "",
  });

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await apiRequest("/profile/me");
        const profile = data.profile;

        if (!active || !profile) return;

        setFullName(profile.FullName || "");
        setEmail(profile.Email || "");
        setProfileImage(profile.ProfileImage || "");
        setIsActive(Boolean(profile.IsActive));
        setUserId(profile.UserID ?? null);
      } catch (error) {
        if (active) {
          setProfileStatus({
            type: "error",
            message: error.message || "Could not load your profile.",
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(event) {
    event.preventDefault();

    setProfileStatus({ type: "", message: "" });

    const trimmedName = fullName.trim();
    const trimmedImage = profileImage.trim() || null;

    if (!trimmedName) {
      setProfileStatus({
        type: "error",
        message: "Full name cannot be empty.",
      });
      return;
    }

    setIsSavingProfile(true);

    try {
      const data = await apiRequest("/profile/me", {
        method: "PUT",
        body: JSON.stringify({
          FullName: trimmedName,
          ProfileImage: trimmedImage,
        }),
      });

      const updatedProfile = data.profile || {
        ...currentUser,
        FullName: trimmedName,
        ProfileImage: trimmedImage,
      };

      setFullName(updatedProfile.FullName || trimmedName);
      setProfileImage(updatedProfile.ProfileImage || "");

      if (updatedProfile.Email) {
        setEmail(updatedProfile.Email);
      }

      if (updatedProfile.IsActive !== undefined) {
        setIsActive(Boolean(updatedProfile.IsActive));
      }

      if (typeof onUpdateUser === "function") {
        onUpdateUser({
          ...currentUser,
          ...updatedProfile,
          RoleName: updatedProfile.RoleName || "Instructor",
        });
      }

      setProfileStatus({
        type: "success",
        message: data.message || "Profile updated successfully.",
      });
    } catch (error) {
      setProfileStatus({
        type: "error",
        message: error.message || "Failed to update profile.",
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();

    setPasswordStatus({ type: "", message: "" });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordStatus({
        type: "error",
        message: "Please fill in all password fields.",
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordStatus({
        type: "error",
        message: "Password must contain at least 6 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        message: "New passwords do not match.",
      });
      return;
    }

    setIsSavingPassword(true);

    try {
      const data = await apiRequest("/profile/password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordStatus({
        type: "success",
        message: data.message || "Password changed successfully.",
      });
    } catch (error) {
      setPasswordStatus({
        type: "error",
        message: error.message || "Failed to change password.",
      });
    } finally {
      setIsSavingPassword(false);
    }
  }

  function StatusMessage({ status }) {
    if (!status.message) return null;

    return (
      <div
        role="status"
        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
          status.type === "success"
            ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            : "border-destructive/40 bg-destructive/10 text-destructive"
        }`}
      >
        {status.type === "success" && (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        )}
        {status.message}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Instructor Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your instructor profile and account security.
        </p>
      </div>

      {/* Instructor Summary */}
      <Card className="shadow-sm">
        <CardContent className="flex flex-wrap items-center gap-4 pt-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-emerald-600/10 text-lg font-bold text-emerald-700">
            {profileImage ? (
              <img
                src={profileImage}
                alt={fullName || "Instructor"}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(fullName || email)
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">
                {fullName || "Instructor"}
              </h2>

              <Badge variant="secondary">Instructor</Badge>

              <Badge
                className={
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-600 text-white"
                }
              >
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground">
              {email || "No email available"}
            </p>

            {userId && (
              <p className="mt-1 text-xs text-muted-foreground">
                Instructor ID: #{userId}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Settings Tabs */}
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:w-auto">
          <TabsTrigger value="general" className="gap-1.5">
            <User className="h-4 w-4" />
            General
          </TabsTrigger>

          <TabsTrigger value="security" className="gap-1.5">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card className="shadow-sm">
            <form onSubmit={handleSaveProfile}>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your instructor name and profile image.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <StatusMessage status={profileStatus} />

                <div className="space-y-1.5">
                  <label htmlFor="instructor-name" className="text-sm font-medium">
                    Full Name
                  </label>

                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="instructor-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="instructor-email" className="text-sm font-medium">
                    Email Address
                  </label>

                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="instructor-email"
                      type="email"
                      value={email}
                      disabled
                      className="pl-9 opacity-75"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="instructor-image" className="text-sm font-medium">
                    Profile Image URL
                  </label>

                  <div className="relative">
                    <ImageIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="instructor-image"
                      type="url"
                      value={profileImage}
                      onChange={(e) => setProfileImage(e.target.value)}
                      placeholder="https://example.com/profile.png"
                      className="pl-9"
                    />
                  </div>

                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Camera className="h-3 w-3" />
                    Enter a direct image URL to update your profile picture.
                  </p>
                </div>
              </CardContent>

              <CardFooter className="border-t pt-4">
                <Button
                  type="submit"
                  disabled={isSavingProfile}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {isSavingProfile ? "Saving..." : "Save Changes"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security">
          <Card className="shadow-sm">
            <form onSubmit={handleChangePassword}>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Update your password to protect your instructor account.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <StatusMessage status={passwordStatus} />

                <div className="space-y-1.5">
                  <label htmlFor="current-password" className="text-sm font-medium">
                    Current Password
                  </label>

                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="new-password" className="text-sm font-medium">
                    New Password
                  </label>

                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="text-sm font-medium">
                    Confirm New Password
                  </label>

                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              </CardContent>

              <CardFooter className="border-t pt-4">
                <Button
                  type="submit"
                  disabled={isSavingPassword}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Lock className="mr-2 h-4 w-4" />
                  {isSavingPassword ? "Updating..." : "Update Password"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
