"use client";

import { useEffect, useState } from "react";
import { useAuth, useUser } from "@/context/auth-context";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  User,
  Mail,
  Calendar,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Code2,
  Flame,
  Trophy,
  Brain,
  ShieldCheck,
  Layers,
  Sparkles,
  Check,
  Clock,
  Globe,
  Copy,
  Lock,
} from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import type { UserResponseDto } from "@/server/services/user.service";
import type { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";
import type { MasteryScoreDto } from "@/server/services/mastery.service";
import type { AnalyticsSummaryDto } from "@/server/services/analytics.service";

export default function ProfilePage() {
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const [profile, setProfile] = useState<UserResponseDto | null>(null);
  const [leetcode, setLeetcode] = useState<LeetCodeProfileResponseDto | null>(null);
  const [mastery, setMastery] = useState<MasteryScoreDto | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Mode state
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [visibilityInput, setVisibilityInput] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [githubInput, setGithubInput] = useState("");
  const [linkedinInput, setLinkedinInput] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const [userRes, lcRes, masteryRes, analyticsRes] = await Promise.allSettled([
          api.users.getCurrentUser(getToken),
          api.leetcode.getProfile(getToken),
          api.mastery.getScore(getToken),
          api.analytics.getSummary(getToken),
        ]);

        if (userRes.status === "fulfilled") {
          const u = userRes.value;
          setProfile(u);
          setNameInput(u.name || "");
          setUsernameInput(u.username || "");
          setBioInput(u.bio || "");
          setVisibilityInput(u.profileVisibility || "PUBLIC");
          setGithubInput(u.githubUrl || "");
          setLinkedinInput(u.linkedinUrl || "");
          setWebsiteInput(u.websiteUrl || "");
        }

        if (lcRes.status === "fulfilled") {
          const lcData = lcRes.value;
          if ("syncStatus" in lcData && lcData.syncStatus !== "NOT_CONNECTED") {
            setLeetcode(lcData as LeetCodeProfileResponseDto);
          }
        }

        if (masteryRes.status === "fulfilled") {
          setMastery(masteryRes.value);
        }

        if (analyticsRes.status === "fulfilled") {
          setAnalytics(analyticsRes.value);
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
        {
          name: nameInput.trim(),
          username: usernameInput.trim() || undefined,
          bio: bioInput.trim(),
          profileVisibility: visibilityInput,
          githubUrl: githubInput.trim(),
          linkedinUrl: linkedinInput.trim(),
          websiteUrl: websiteInput.trim(),
        },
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

  const handleToggleVisibility = async (newVisibility: "PUBLIC" | "PRIVATE") => {
    try {
      setVisibilityInput(newVisibility);
      const updated = await api.users.updateProfile(
        { profileVisibility: newVisibility },
        getToken
      );
      setProfile(updated);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update visibility");
    }
  };

  const handleCopyPublicLink = () => {
    if (!profile?.username) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/u/${profile.username}`;
    navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 3000);
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl pb-10">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <Skeleton className="h-40 w-full rounded-xl" />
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
  const username = profile?.username || "developer";
  const bio = profile?.bio || "";
  const profileVisibility = profile?.profileVisibility || "PUBLIC";
  const email = profile?.email || clerkUser?.primaryEmailAddress?.emailAddress || "N/A";
  const avatarUrl = profile?.profileImage || clerkUser?.imageUrl || "";

  const lcUsername = leetcode?.username || profile?.leetcodeUsername || "";
  const isVerified = leetcode?.isVerified || false;

  // Metric values
  const totalSolved = leetcode?.problemsSolved?.total ?? analytics?.totalSolved ?? 0;
  const easySolved = leetcode?.problemsSolved?.easy ?? analytics?.easySolved ?? 0;
  const mediumSolved = leetcode?.problemsSolved?.medium ?? analytics?.mediumSolved ?? 0;
  const hardSolved = leetcode?.problemsSolved?.hard ?? analytics?.hardSolved ?? 0;

  const streakDays = leetcode?.streak ?? analytics?.currentStreak ?? 0;
  const masteryScore = mastery?.hasEnoughData ? mastery.score : (mastery?.score || 0);
  const understandingScore =
    mastery?.understandingScore && mastery.understandingScore > 0
      ? mastery.understandingScore
      : analytics?.averageUnderstandingScore
      ? Math.round(analytics.averageUnderstandingScore)
      : 0;

  // Topics list: prefer leetcode.topics or analytics.topTopics
  const topicsList =
    leetcode?.topics && leetcode.topics.length > 0
      ? leetcode.topics
      : (analytics?.topTopics || []).map((t) => ({
          name: t.topic,
          solvedCount: t.solvedCount,
        }));

  const maxTopicSolved = Math.max(...topicsList.map((t) => t.solvedCount), 1);

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      {/* ==================================================== */}
      {/* 1. TOP HEADER / IDENTITY CARD                       */}
      {/* ==================================================== */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <CardHeader className="p-5 sm:p-6 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Private Profile Settings
            </h2>

            {!isEditing && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="gap-1.5 text-xs h-8"
                >
                  <Link href={`/u/${username}`} target="_blank">
                    <ExternalLink className="h-3.5 w-3.5" />
                    View Public Profile
                  </Link>
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setNameInput(displayName);
                    setUsernameInput(username);
                    setBioInput(bio);
                    setVisibilityInput(profileVisibility);
                    setGithubInput(profile?.githubUrl || "");
                    setLinkedinInput(profile?.linkedinUrl || "");
                    setWebsiteInput(profile?.websiteUrl || "");
                    setIsEditing(true);
                    setSaveError(null);
                  }}
                  className="gap-1.5 text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit Profile
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        {isEditing ? (
          <form onSubmit={handleSaveProfile}>
            <CardContent className="space-y-4 p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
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

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Public Username Slug (/u/{usernameInput || "username"})
                  </label>
                  <Input
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="e.g. srusti_dk"
                    disabled={saving}
                    maxLength={30}
                    className="h-9 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Developer Bio (Max 200 chars)
                </label>
                <Input
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Software engineer practicing DSA and system design..."
                  disabled={saving}
                  maxLength={200}
                  className="h-9"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    GitHub Profile URL
                  </label>
                  <Input
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    placeholder="https://github.com/..."
                    disabled={saving}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    LinkedIn Profile URL
                  </label>
                  <Input
                    value={linkedinInput}
                    onChange={(e) => setLinkedinInput(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    disabled={saving}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Personal Website URL
                  </label>
                  <Input
                    value={websiteInput}
                    onChange={(e) => setWebsiteInput(e.target.value)}
                    placeholder="https://..."
                    disabled={saving}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Profile Visibility
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div
                    onClick={() => setVisibilityInput("PUBLIC")}
                    className={`cursor-pointer rounded-lg border p-3 flex items-start gap-2.5 transition-colors ${
                      visibilityInput === "PUBLIC"
                        ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      checked={visibilityInput === "PUBLIC"}
                      onChange={() => setVisibilityInput("PUBLIC")}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Public Profile
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Anyone with your link can view your coding stats, badges, and progress.
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={() => setVisibilityInput("PRIVATE")}
                    className={`cursor-pointer rounded-lg border p-3 flex items-start gap-2.5 transition-colors ${
                      visibilityInput === "PRIVATE"
                        ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      checked={visibilityInput === "PRIVATE"}
                      onChange={() => setVisibilityInput("PRIVATE")}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Private Profile
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Only you can see your coding statistics and achievements.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Primary Email (Private & Managed via Supabase / Clerk)
                </label>
                <Input
                  value={email}
                  disabled
                  className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 opacity-80 h-9"
                />
              </div>

              {saveError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex items-center justify-end gap-2 p-5 sm:p-6 pt-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  setSaveError(null);
                }}
                disabled={saving}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving} className="gap-2 text-xs bg-blue-600 hover:bg-blue-700 text-white">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              <Avatar
                src={avatarUrl}
                fallback={displayName.substring(0, 2).toUpperCase()}
                className="h-18 w-18 sm:h-20 sm:w-20 border-2 border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
              />

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                    {displayName}
                  </h1>
                  <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                    @{username}
                  </span>
                </div>

                {bio ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {bio}
                  </p>
                ) : null}

                <div className="flex items-center gap-2 pt-1.5 flex-wrap">
                  {profileVisibility === "PUBLIC" ? (
                    <Badge variant="success" className="gap-1 py-0.5 px-2 text-[11px] font-semibold">
                      <Globe className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      Public Profile
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1 py-0.5 px-2 text-[11px] text-slate-600 dark:text-slate-400">
                      <Lock className="h-3 w-3" />
                      Private Profile
                    </Badge>
                  )}

                  {isVerified ? (
                    <Badge variant="success" className="gap-1 py-0.5 px-2 text-[11px] font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ✓ Verified · LeetCode Connected
                    </Badge>
                  ) : lcUsername ? (
                    <Badge variant="warning" className="gap-1 py-0.5 px-2 text-[11px]">
                      <Clock className="h-3.5 w-3.5" />
                      Pending Verification
                    </Badge>
                  ) : null}
                </div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile updated successfully!</span>
        </div>
      )}

      {/* ==================================================== */}
      {/* 2. PUBLIC PROFILE SHARING & VISIBILITY CONTROL CARD  */}
      {/* ==================================================== */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <CardHeader className="p-5 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Public Developer Portfolio Link
            </CardTitle>
            <Badge
              variant={profileVisibility === "PUBLIC" ? "success" : "outline"}
              className="text-[10px]"
            >
              {profileVisibility === "PUBLIC" ? "Live" : "Hidden"}
            </Badge>
          </div>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
            Share your verified coding portfolio with recruiters, peers, and the CodeSync community.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 pt-1 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="space-y-0.5 min-w-0 flex-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Public URL
              </span>
              <p className="text-xs font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                /u/{username}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyPublicLink}
                className="gap-1.5 text-xs h-8"
              >
                {linkCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </Button>
              <Button asChild size="sm" className="gap-1.5 text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white">
                <Link href={`/u/${username}`} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ==================================================== */}
      {/* 2. 4-METRIC STATS OVERVIEW GRID                     */}
      {/* ==================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* Solved Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-medium uppercase tracking-wider">Solved</span>
              <Code2 className="h-4 w-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {totalSolved}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              {easySolved}E · {mediumSolved}M · {hardSolved}H
            </p>
          </CardContent>
        </Card>

        {/* Streak Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-medium uppercase tracking-wider">Streak</span>
              <Flame className="h-4 w-4 text-amber-500 fill-amber-500" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {streakDays} {streakDays === 1 ? "day" : "days"}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              Current practice run
            </p>
          </CardContent>
        </Card>

        {/* Mastery Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-medium uppercase tracking-wider">Mastery</span>
              <Trophy className="h-4 w-4 text-purple-500" />
            </div>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {masteryScore}%
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
              {mastery?.interpretation || "Skill index"}
            </p>
          </CardContent>
        </Card>

        {/* Understanding Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-medium uppercase tracking-wider">Understanding</span>
              <Brain className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {understandingScore > 0 ? `${understandingScore}%` : "—"}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              AI Check Average
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ==================================================== */}
      {/* 3. MIDDLE SECTION: LEETCODE ACCOUNT + TOP TOPICS    */}
      {/* ==================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Left: LeetCode Account Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 font-mono text-xs font-bold">
                  LC
                </div>
                LeetCode Account
              </CardTitle>

              {isVerified && (
                <Badge variant="success" className="gap-1 py-0.5 px-2 text-[10px] font-semibold">
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  Verified
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-5 pt-1 space-y-4 flex-1">
            {lcUsername ? (
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100">
                    @{lcUsername}
                  </h3>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                    {totalSolved} solved
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {easySolved} Easy
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    {mediumSolved} Medium
                  </span>

                  {hardSolved > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                      {hardSolved} Hard
                    </span>
                  )}
                </div>

                {leetcode?.ranking ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Global Ranking: <span className="font-semibold text-slate-700 dark:text-slate-300">#{leetcode.ranking.toLocaleString()}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="text-center py-6 space-y-2">
                <Code2 className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No LeetCode profile linked yet.
                </p>
                <Button asChild size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white mt-1">
                  <Link href="/app">Connect LeetCode Account</Link>
                </Button>
              </div>
            )}
          </CardContent>

          {lcUsername && (
            <CardFooter className="p-5 pt-0">
              <Button asChild variant="outline" size="sm" className="w-full text-xs gap-1.5 h-8">
                <a
                  href={`https://leetcode.com/u/${lcUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Profile
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </CardFooter>
          )}
        </Card>

        {/* Right: Top Topics Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-500" />
              Top Topics
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
              Most practiced problem categories
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5 pt-2 flex-1">
            {topicsList && topicsList.length > 0 ? (
              <div className="space-y-3">
                {topicsList.slice(0, 5).map((topic, idx) => {
                  const percentage = Math.round((topic.solvedCount / maxTopicSolved) * 100);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {topic.name}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                          {topic.solvedCount}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-8 text-center space-y-1.5 text-slate-400 dark:text-slate-500">
                <Layers className="h-8 w-8 stroke-1 text-slate-300 dark:text-slate-600" />
                <p className="text-xs">No topic data available yet.</p>
                <p className="text-[11px]">Solve and sync problems on LeetCode to populate topics.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ==================================================== */}
      {/* 4. ACCOUNT DETAILS CARD                             */}
      {/* ==================================================== */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <CardHeader className="p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Account Details
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
            Personal credentials and system account information.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email */}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium uppercase tracking-wider">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Email
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">
                {email}
              </p>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block pt-0.5">
                Authentication managed securely via Clerk
              </span>
            </div>

            {/* Member Since */}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium uppercase tracking-wider">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Member Since
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Recently Joined"}
              </p>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block pt-0.5">
                MongoDB Atlas account registered
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

