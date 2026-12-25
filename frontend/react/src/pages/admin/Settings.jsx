
import { useCallback, useEffect, useState } from "react";
import {
  User,
  Lock,
  ShieldCheck,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getAuthHeaders() {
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
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

export default function Settings() {
  const [profile, setProfile] = useState(null);

  const [fullName, setFullName] = useState("");
  const [profileImage, setProfileImage] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/profile/me");

      const user = data.profile;

      setProfile(user);
      setFullName(user.FullName || "");
      setProfileImage(user.ProfileImage || "");
    } catch (err) {
      setError(err.message || "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    setSavingProfile(true);

    try {
      const data = await apiRequest("/profile/me", {
        method: "PUT",
        body: JSON.stringify({
          FullName: fullName.trim(),
          ProfileImage: profileImage.trim(),
        }),
      });

      setProfile(data.profile);
      setFullName(data.profile.FullName || "");
      setProfileImage(data.profile.ProfileImage || "");

      // Keep the locally stored user information in sync.
      const storedUser = localStorage.getItem("syntaxcraft_user");

      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);

          localStorage.setItem(
            "syntaxcraft_user",
            JSON.stringify({
              ...user,
              FullName: data.profile.FullName,
              ProfileImage: data.profile.ProfileImage,
            })
          );
        } catch {
          // Profile update succeeded; malformed local data is ignored.
        }
      }

      setSuccess(data.message || "Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);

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

      setSuccess(data.message || "Password updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-muted-foreground">
          Loading account settings...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Account Settings</h1>
          <p className="text-muted-foreground">
            Manage your administrator profile and security.
          </p>
        </div>

        <Button variant="outline" onClick={loadProfile}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {(error || success) && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            error
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-green-300 bg-green-50 text-green-700"
          }`}
        >
          {error || success}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary/10">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-primary" />
              )}
            </div>

            <h2 className="text-lg font-semibold">
              {profile?.FullName}
            </h2>

            <p className="mt-1 break-all text-sm text-muted-foreground">
              {profile?.Email}
            </p>

            <Badge className="mt-3">
              {profile?.RoleName || "Administrator"}
            </Badge>

            <Badge
              variant={profile?.IsActive ? "default" : "destructive"}
              className="mt-2"
            >
              {profile?.IsActive ? "Active Account" : "Inactive Account"}
            </Badge>

            <div className="mt-6 w-full border-t pt-4 text-left">
              <p className="text-xs text-muted-foreground">
                User ID
              </p>
              <p className="mt-1 font-medium">
                {profile?.UserID}
              </p>

              <p className="mt-4 text-xs text-muted-foreground">
                Member Since
              </p>
              <p className="mt-1 font-medium">
                {profile?.CreatedAt
                  ? new Date(profile.CreatedAt).toLocaleDateString()
                  : "Not available"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Settings Management</CardTitle>
            <CardDescription>
              Update your profile information and password.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Tabs defaultValue="profile">
              <TabsList className="mb-6 grid w-full grid-cols-2">
                <TabsTrigger value="profile">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </TabsTrigger>

                <TabsTrigger value="security">
                  <Lock className="mr-2 h-4 w-4" />
                  Security
                </TabsTrigger>
              </TabsList>

              <TabsContent value="profile">
                <form
                  onSubmit={handleProfileUpdate}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">
                      Personal Information
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(event) =>
                        setFullName(event.target.value)
                      }
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      value={profile?.Email || ""}
                      disabled
                    />
                    <p className="text-xs text-muted-foreground">
                      Email editing is not currently supported by your backend.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profileImage">
                      Profile Image URL
                    </Label>
                    <Input
                      id="profileImage"
                      value={profileImage}
                      onChange={(event) =>
                        setProfileImage(event.target.value)
                      }
                      placeholder="https://example.com/profile.jpg"
                    />
                  </div>

                  <Button type="submit" disabled={savingProfile}>
                    <Save className="mr-2 h-4 w-4" />
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="security">
                <form
                  onSubmit={handlePasswordUpdate}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">
                      Change Password
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">
                      Current Password
                    </Label>

                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={
                          showCurrentPassword ? "text" : "password"
                        }
                        value={currentPassword}
                        onChange={(event) =>
                          setCurrentPassword(event.target.value)
                        }
                        placeholder="Enter current password"
                        className="pr-10"
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowCurrentPassword((value) => !value)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        aria-label="Toggle current password visibility"
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>

                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(event) =>
                          setNewPassword(event.target.value)
                        }
                        placeholder="Enter new password"
                        className="pr-10"
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowNewPassword((value) => !value)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        aria-label="Toggle new password visibility"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Minimum 6 characters.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">
                      Confirm New Password
                    </Label>

                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      placeholder="Confirm new password"
                      required
                    />
                  </div>

                  <Button type="submit" disabled={savingPassword}>
                    <Lock className="mr-2 h-4 w-4" />
                    {savingPassword
                      ? "Updating..."
                      : "Update Password"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
