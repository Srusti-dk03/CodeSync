"use client";

import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Mail, Shield, Calendar, Edit2, CheckCircle2, AlertCircle, Loader2, ExternalLink, Code2 } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { UserResponseDto } from "@/server/services/user.service";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

export default function ProfilePage() {
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const [profile, setProfile] = useState<UserResponseDto | null>(null);
  const [leetcode, setLeetcode] = useState<LeetCodeProfileResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Mode state
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const userData = await api.users.getCurrentUser(getToken);
        setProfile(userData);
        setNameInput(userData.name || "");

        const lcData = await api.leetcode.getProfile(getToken);
        if ("syncStatus" in lcData && lcData.syncStatus !== "NOT_CONNECTED") {
          setLeetcode(lcData as LeetCodeProfileResponseDto);
        }
      } catch (err: unknown) {
        const message =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Failed to load user profile";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [getToken]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setSaveError("Name cannot be empty");
      return;
    }

    try {
      setSaving(true);
      setSaveError(null);
      setSaveSuccess(false);

      const updated = await api.users.updateProfile(
        { name: nameInput.trim() },
        getToken
      );

      setProfile(updated);
      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to update profile";
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl space-y-4">
        <Card className="border-red-200 dark:border-red-900/50 bg-red-50/20 dark:bg-red-950/10">
          <CardHeader className="p-6 text-center space-y-3">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <CardTitle className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Failed to load profile
            </CardTitle>
            <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400">
              {error}. Make sure the Express backend service is running on port 5000.
            </CardDescription>
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Retry Request
              </Button>
            </div>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const displayName = profile?.name || clerkUser?.fullName || "Developer";
  const email = profile?.email || clerkUser?.primaryEmailAddress?.emailAddress || "N/A";
  const avatarUrl = profile?.profileImage || clerkUser?.imageUrl || "";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            User Profile
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Manage your CodeSync identity and account credentials.
          </p>
        </div>

        {!isEditing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setNameInput(displayName);
              setIsEditing(true);
              setSaveError(null);
            }}
            className="gap-2"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit Profile
          </Button>
        )}
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile updated successfully in MongoDB Atlas!</span>
        </div>
      )}

      {saveError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <Card className="border-neutral-200 dark:border-neutral-800">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar
              src={avatarUrl}
              fallback={displayName.substring(0, 2)}
              className="h-16 w-16 border-2 border-neutral-200 dark:border-neutral-800"
            />
            <div>
              <CardTitle className="text-lg font-bold">{displayName}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {email}
              </CardDescription>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="text-[10px]">
                  Clerk Verified
                </Badge>
                <Badge variant="accent" className="text-[10px]">
                  MongoDB Persisted
                </Badge>
              </div>
            </div>
          </div>
        </CardHeader>

        {isEditing ? (
          <form onSubmit={handleSaveProfile}>
            <CardContent className="space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Display Name
                </label>
                <Input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your display name"
                  disabled={saving}
                  maxLength={100}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-500">
                  Email (Managed via Clerk)
                </label>
                <Input value={email} disabled className="bg-neutral-100 dark:bg-neutral-900 opacity-70" />
              </div>
            </CardContent>

            <CardFooter className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <CardContent className="space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-md bg-neutral-50 dark:bg-neutral-900 p-3 space-y-1">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  Display Name
                </span>
                <p className="text-sm font-medium">{displayName}</p>
              </div>

              <div className="rounded-md bg-neutral-50 dark:bg-neutral-900 p-3 space-y-1">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Primary Email
                </span>
                <p className="text-sm font-medium">{email}</p>
              </div>

              <div className="rounded-md bg-neutral-50 dark:bg-neutral-900 p-3 space-y-1">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5" />
                  LeetCode Account
                </span>
                {leetcode ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium font-mono text-neutral-900 dark:text-neutral-100">
                      @{leetcode.username}
                    </span>
                    <a
                      href={`https://leetcode.com/u/${leetcode.username}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 italic">Not connected</p>
                )}
              </div>

              <div className="rounded-md bg-neutral-50 dark:bg-neutral-900 p-3 space-y-1">
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Account Created
                </span>
                <p className="text-sm font-medium">
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString()
                    : "N/A"}
                </p>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
