
import { useCallback, useEffect, useState } from "react";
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

  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export default function Profile({
  currentUser = null,
  onUpdateUser = null,
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [roleName, setRoleName] = useState("Student");
  const [isActive, setIsActive] = useState(true);
  const [userId, setUserId] = useState(null);

  const [profileStatus, setProfileStatus] = useState({
    type: "",
    message: "",
  });

  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordStatus, setPasswordStatus] = useState({
    type: "",
    message: "",
  });

  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const applyProfile = useCallback((profile) => {
    setFullName(profile.FullName || "");
    setEmail(profile.Email || "");
    setProfileImage(profile.ProfileImage || "");
    setRoleName(profile.RoleName || "Student");
    setIsActive(
      profile.IsActive === undefined
        ? true
        : Boolean(profile.IsActive)
    );
    setUserId(profile.UserID ?? null);
  }, []);

  // Initialize from authenticated user
  useEffect(() => {
    if (currentUser) {
      applyProfile(currentUser);
    }
  }, [currentUser, applyProfile]);

  // Load latest profile from backend
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const token = localStorage.getItem("syntaxcraft_token");

      if (!token) {
        setProfileStatus({
          type: "error",
          message: "Please sign in to view your profile.",
        });
        setIsLoadingProfile(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/profile/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await parseResponse(response);
        const profile = data.profile;

        if (!profile) {
          throw new Error("Profile information was not returned.");
        }

        if (active) {
          applyProfile(profile);

          if (typeof onUpdateUser === "function") {
            onUpdateUser({
              ...currentUser,
              ...profile,
              name: profile.FullName,
              email: profile.Email,
            });
          }
        }
      } catch (error) {
        if (active) {
          setProfileStatus({
            type: "error",
            message: error.message || "Unable to load your profile.",
          });
        }
      } finally {
        if (active) setIsLoadingProfile(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [applyProfile]);

  // Save profile
  const handleSaveProfile = async (event) => {
    event.preventDefault();

    setProfileStatus({ type: "", message: "" });

    const token = localStorage.getItem("syntaxcraft_token");
    const trimmedName = fullName.trim();
    const trimmedImage = profileImage.trim() || null;

    if (!token) {
      setProfileStatus({
        type: "error",
        message: "Please sign in again.",
      });
      return;
    }

    if (!trimmedName) {
      setProfileStatus({
        type: "error",
        message: "Full name cannot be empty.",
      });
      return;
    }

    setIsSavingProfile(true);

    try {
      const response = await fetch(`${API_BASE_URL}/profile/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          FullName: trimmedName,
          ProfileImage: trimmedImage,
        }),
      });

      const data = await parseResponse(response);

      const updatedProfile = {
        ...currentUser,
        ...(data.profile || {}),
        FullName: data.profile?.FullName || trimmedName,
        ProfileImage:
          data.profile?.ProfileImage ?? trimmedImage,
        Email: data.profile?.Email || email,
      };

      applyProfile(updatedProfile);

      if (typeof onUpdateUser === "function") {
        onUpdateUser({
          ...updatedProfile,
          name: updatedProfile.FullName,
          email: updatedProfile.Email,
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
  };

  // Change password
  const handleChangePassword = async (event) => {
    event.preventDefault();

    setPasswordStatus({ type: "", message: "" });

    const token = localStorage.getItem("syntaxcraft_token");

    if (!token) {
      setPasswordStatus({
        type: "error",
        message: "Please sign in again.",
      });
      return;
    }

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
        message: "New password must contain at least 6 characters.",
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
      const response = await fetch(`${API_BASE_URL}/profile/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await parseResponse(response);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordStatus({
        type: "success",
        message: data.message || "Password updated successfully.",
      });
    } catch (error) {
      setPasswordStatus({
        type: "error",
        message: error.message || "Could not update password.",
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Profile Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your SyntaxCraft student details and account security.
        </p>
      </div>

      {/* Profile summary */}
      <Card className="shadow-sm">
        <CardContent className="flex flex-wrap items-center gap-4 pt-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-emerald-600/10 text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {profileImage ? (
              <img
                src={profileImage}
                alt={fullName || "Student avatar"}
                className="h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <span>{getInitials(fullName || email)}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold">
                {fullName || "Student"}
              </h2>

              <Badge variant="secondary" className="capitalize">
                {roleName}
              </Badge>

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

            <p className="truncate text-sm text-muted-foreground">
              {email || "No email set"}
            </p>

            {userId && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                User ID: #{userId}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoadingProfile && (
        <p className="text-sm text-muted-foreground">
          Loading profile information...
        </p>
      )}

      {/* Profile tabs */}
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:inline-grid">
          <TabsTrigger value="general" className="gap-1.5">
            <User className="h-4 w-4" />
            General
          </TabsTrigger>

          <TabsTrigger value="security" className="gap-1.5">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        {/* General information */}
        <TabsContent value="general">
          <Card className="shadow-sm">
            <form onSubmit={handleSaveProfile}>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your name and profile image.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {profileStatus.message && (
                  <div
                    role="alert"
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      profileStatus.type === "success"
                        ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    {profileStatus.message}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="profile-fullname" className="text-sm font-medium">
                    Full Name
                  </label>

                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="profile-fullname"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder="Your full name"
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="text-sm font-medium">
                    Email Address
                  </label>

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="profile-email"
                      type="email"
                      value={email}
                      disabled
                      className="pl-9 opacity-75"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-image" className="text-sm font-medium">
                    Profile Image URL (optional)
                  </label>

                  <div className="relative">
                    <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="profile-image"
                      type="url"
                      value={profileImage}
                      onChange={(event) => setProfileImage(event.target.value)}
                      placeholder="https://example.com/avatar.png"
                      className="pl-9"
                    />
                  </div>

                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Camera className="h-3 w-3" />
                    Enter a direct image URL for your profile picture.
                  </p>
                </div>
              </CardContent>

              <CardFooter className="border-t pt-4">
                <Button
                  type="submit"
                  disabled={isSavingProfile || isLoadingProfile}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {isSavingProfile ? "Saving..." : "Save Changes"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* Password security */}
        <TabsContent value="security">
          <Card className="shadow-sm">
            <form onSubmit={handleChangePassword}>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Update your password to keep your account secure.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {passwordStatus.message && (
                  <div
                    role="alert"
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      passwordStatus.type === "success"
                        ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    {passwordStatus.message}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="current-password" className="text-sm font-medium">
                    Current Password
                  </label>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      placeholder="Enter current password"
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="new-password" className="text-sm font-medium">
                    New Password
                  </label>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="At least 6 characters"
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="text-sm font-medium">
                    Confirm New Password
                  </label>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Confirm new password"
                      required
                      className="pl-9"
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
