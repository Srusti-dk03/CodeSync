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
        <Card className="border-red-200 bg-red-50/40 p-8 text-center space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertCircle className="h-5 w-5" />
          </div>
          <CardTitle className="text-base font-semibold text-slate-900">
            Failed to load profile
          </CardTitle>
          <CardDescription className="text-xs text-slate-600">
            {error}. Make sure the Express backend service is running on port 5000.
          </CardDescription>
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="text-xs"
            >
              Retry Request
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const displayName = profile?.name || clerkUser?.fullName || "Developer";
  const email = profile?.email || clerkUser?.primaryEmailAddress?.emailAddress || "N/A";
  const avatarUrl = profile?.profileImage || clerkUser?.imageUrl || "";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            User Profile
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
            className="gap-1.5 text-xs h-8"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit Profile
          </Button>
        )}
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile updated successfully in MongoDB Atlas!</span>
        </div>
      )}

      {saveError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <CardHeader className="p-5 sm:p-6 pb-4">
          <div className="flex items-center gap-4">
            <Avatar
              src={avatarUrl}
              fallback={displayName.substring(0, 2)}
              className="h-16 w-16 border-2 border-slate-200 dark:border-slate-700"
            />
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">{displayName}</CardTitle>
              <CardDescription className="text-xs mt-0.5 text-slate-500 dark:text-slate-400">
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
            <CardContent className="space-y-4 p-5 sm:p-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display Name
                </label>
                <Input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your display name"
                  disabled={saving}
                  maxLength={100}
                  className="h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Email (Managed via Clerk)
                </label>
                <Input value={email} disabled className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 opacity-80 h-9" />
              </div>
            </CardContent>

            <CardFooter className="flex items-center justify-end gap-2 p-5 sm:p-6 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(false)}
                disabled={saving}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="gap-2 text-xs">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <CardContent className="p-5 sm:p-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  Display Name
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{displayName}</p>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  Primary Email
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{email}</p>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                  <Code2 className="h-3.5 w-3.5 text-slate-400" />
                  LeetCode Account
                </span>
                {leetcode ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium font-mono text-slate-900 dark:text-slate-100">
                      @{leetcode.username}
                    </span>
                    <a
                      href={`https://leetcode.com/u/${leetcode.username}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">Not connected</p>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Account Created
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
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
