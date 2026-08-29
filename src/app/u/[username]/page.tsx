"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  User as UserIcon,
  Code2,
  Flame,
  Trophy,
  Brain,
  ShieldCheck,
  Layers,
  Award,
  ExternalLink,
  Share2,
  Check,
  Copy,
  Lock,
  UserX,
  AlertCircle,
  Calendar,
  Globe,
  Compass,
  ArrowRight,
} from "lucide-react";
import { getSiteUrl } from "@/lib/utils/url";
import { api, ApiError } from "@/lib/api/client";
import type { PublicProfileDto } from "@/server/services/public-profile.service";

function GithubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

function LinkedinIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

interface PageProps {
  params: Promise<{ username: string }>;
}

export default function PublicProfilePage({ params }: PageProps) {
  const resolvedParams = use(params);
  const rawUsername = resolvedParams.username;

  const [profile, setProfile] = useState<PublicProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      setNotFound(false);

      const data = await api.users.getPublicProfile(rawUsername);
      setProfile(data);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      } else {
        const message =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Failed to load developer profile";
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (rawUsername) {
      loadProfile();
    }
  }, [rawUsername]);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" && window.location?.href
      ? window.location.href
      : getSiteUrl(`/u/${rawUsername}`);
    const shareTitle = profile ? `${profile.user.displayName} on CodeSync` : "CodeSync Developer Profile";
    const shareText = profile
      ? `Check out ${profile.user.displayName}'s (@${profile.user.username}) coding profile on CodeSync!`
      : "Check out this developer profile on CodeSync!";

    if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // User cancelled share or failed, fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      // Fallback
      prompt("Copy profile link:", shareUrl);
    }
  };

  // ========================================================
  // 1. LOADING SKELETON
  // ========================================================
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/50">
        {/* Navigation bar */}
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-mono">
                CS
              </div>
              <span className="text-sm tracking-tight">CodeSync</span>
            </div>
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </main>
      </div>
    );
  }

  // ========================================================
  // 2. NOT FOUND STATE (404)
  // ========================================================
  if (notFound) {
    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/50 flex flex-col">
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-mono">
                CS
              </div>
              <span className="text-sm tracking-tight">CodeSync</span>
            </Link>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 sm:p-10 border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500">
              <UserX className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Developer Not Found
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                The developer profile <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">@{rawUsername}</span> doesn&apos;t exist or is no longer available.
              </CardDescription>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <Button asChild variant="outline" size="sm" className="text-xs">
                <Link href="/">Return Home</Link>
              </Button>
              <Button asChild size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                <Link href="/app/discover">
                  <Compass className="h-3.5 w-3.5" />
                  Explore Community
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ========================================================
  // 3. ERROR / NETWORK FAILURE STATE
  // ========================================================
  if (error || !profile) {
    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/50 flex flex-col">
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-mono">
                CS
              </div>
              <span className="text-sm tracking-tight">CodeSync</span>
            </Link>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                Unable to Load Profile
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                {error || "An unexpected error occurred while fetching developer data."}
              </CardDescription>
            </div>
            <Button size="sm" onClick={loadProfile} className="text-xs">
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // ========================================================
  // 4. PRIVATE PROFILE STATE
  // ========================================================
  if (profile.isPrivate) {
    const initials = profile.user.displayName.substring(0, 2).toUpperCase() || "DV";
    const joinedYear = new Date(profile.user.memberSince).getFullYear();

    return (
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/50 flex flex-col">
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-mono">
                CS
              </div>
              <span className="text-sm tracking-tight">CodeSync</span>
            </Link>
            <Button asChild size="sm" variant="outline" className="text-xs">
              <Link href="/app">Go to App</Link>
            </Button>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-8 text-center border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 space-y-5">
            <div className="relative mx-auto w-fit">
              <Avatar
                src={profile.user.profileImage}
                fallback={initials}
                className="h-20 w-20 border-2 border-slate-200 dark:border-slate-700 shadow-2xs mx-auto"
              />
              <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-white border-2 border-white dark:border-slate-900 shadow-2xs">
                <Lock className="h-3 w-3" />
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {profile.user.displayName}
              </h1>
              <p className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
                @{profile.user.username}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                Profile Private
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                This developer has chosen to keep their coding statistics, problem counts, and achievements private.
              </p>
            </div>

            <div className="pt-1 text-[11px] text-slate-400 dark:text-slate-500">
              CodeSync Developer since {joinedYear}
            </div>

            <Button asChild size="sm" variant="outline" className="w-full text-xs">
              <Link href="/app/discover">Discover Other Developers</Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // ========================================================
  // 5. PUBLIC DEVELOPER PROFILE DISPLAY
  // ========================================================
  const user = profile.user;
  const stats = profile.stats;
  const leetcode = profile.leetcode;
  const topics = profile.topics || [];
  const badges = profile.badges || [];
  const challenges = profile.challenges;

  const initials = user.displayName.substring(0, 2).toUpperCase() || "DV";
  const joinedDateStr = new Date(user.memberSince).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const maxTopicSolved = Math.max(...topics.map((t) => t.solvedCount), 1);

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950/60 flex flex-col text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 hover:opacity-90 transition-opacity">
            <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-mono shadow-2xs">
              CS
            </div>
            <span className="text-sm tracking-tight">CodeSync</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost" className="text-xs hidden sm:inline-flex">
              <Link href="/app/discover">Discover</Link>
            </Button>
            <Button asChild size="sm" className="text-xs bg-blue-600 hover:bg-blue-700 text-white shadow-2xs">
              <Link href="/app">Open App</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        {/* ==================================================== */}
        {/* 1. DEVELOPER IDENTITY HERO HEADER                    */}
        {/* ==================================================== */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
          <CardContent className="p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
              {/* Left Identity Column */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
                <Avatar
                  src={user.profileImage}
                  fallback={initials}
                  className="h-18 w-18 sm:h-22 sm:w-22 border-2 border-slate-200 dark:border-slate-700 shadow-2xs shrink-0"
                />

                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      {user.displayName}
                    </h1>
                    <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                      @{user.username}
                    </span>
                  </div>

                  {user.bio ? (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl line-clamp-3">
                      {user.bio}
                    </p>
                  ) : null}

                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {leetcode?.isVerified ? (
                      <Badge variant="success" className="gap-1 py-0.5 px-2 text-[11px] font-semibold">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ✓ Verified · LeetCode Connected
                      </Badge>
                    ) : leetcode?.isConnected ? (
                      <Badge variant="outline" className="gap-1 py-0.5 px-2 text-[11px] text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900">
                        <Code2 className="h-3.5 w-3.5" />
                        LeetCode Connected
                      </Badge>
                    ) : null}

                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                      <Calendar className="h-3 w-3" />
                      Joined {joinedDateStr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Action Column */}
              <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
                <Button
                  size="sm"
                  onClick={handleShare}
                  className="gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 shadow-2xs w-full sm:w-auto"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" />
                      Share Profile
                    </>
                  )}
                </Button>

                {/* Social Links */}
                {(user.githubUrl || user.linkedinUrl || user.websiteUrl) && (
                  <div className="flex items-center gap-1.5 pt-1">
                    {user.githubUrl && (
                      <a
                        href={user.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="GitHub Profile"
                      >
                        <GithubIcon className="h-4 w-4" />
                      </a>
                    )}
                    {user.linkedinUrl && (
                      <a
                        href={user.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="LinkedIn Profile"
                      >
                        <LinkedinIcon className="h-4 w-4" />
                      </a>
                    )}
                    {user.websiteUrl && (
                      <a
                        href={user.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Personal Website"
                      >
                        <Globe className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ==================================================== */}
        {/* 2. 4-METRIC KEY HIGHLIGHTS OVERVIEW                 */}
        {/* ==================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {/* Solved Problems */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-medium uppercase tracking-wider">Solved</span>
                <Code2 className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.totalSolved ?? 0}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                {stats?.easySolved ?? 0}E · {stats?.mediumSolved ?? 0}M · {stats?.hardSolved ?? 0}H
              </p>
            </CardContent>
          </Card>

          {/* Current Practice Streak */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-medium uppercase tracking-wider">Streak</span>
                <Flame className="h-4 w-4 text-amber-500 fill-amber-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats?.streak ?? 0} {(stats?.streak ?? 0) === 1 ? "day" : "days"}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                Active practice run
              </p>
            </CardContent>
          </Card>

          {/* Mastery Score */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-medium uppercase tracking-wider">Mastery</span>
                <Trophy className="h-4 w-4 text-purple-500" />
              </div>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {stats?.masteryScore ? `${stats.masteryScore}%` : "—"}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                {stats?.masteryInterpretation || "Skill index"}
              </p>
            </CardContent>
          </Card>

          {/* Understanding Score */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-medium uppercase tracking-wider">Understanding</span>
                <Brain className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats?.understandingScore && stats.understandingScore > 0
                  ? `${stats.understandingScore}%`
                  : "—"}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                {stats?.completedChecks ? `${stats.completedChecks} checks verified` : "AI Check Average"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ==================================================== */}
        {/* 3. MIDDLE SECTION: LEETCODE BREAKDOWN & GROWTH      */}
        {/* ==================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Left: LeetCode Verification Card */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 font-mono text-xs font-bold">
                    LC
                  </div>
                  LeetCode Activity
                </CardTitle>

                {leetcode?.isVerified && (
                  <Badge variant="success" className="gap-1 py-0.5 px-2 text-[10px] font-semibold">
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    Verified
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-5 pt-1 space-y-4 flex-1">
              {leetcode ? (
                <div className="space-y-3.5">
                  <div>
                    <h3 className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100">
                      @{leetcode.username}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {stats?.totalSolved ?? 0} total solved problems
                    </p>
                  </div>

                  {/* Difficulty Badges */}
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {stats?.easySolved ?? 0} Easy
                    </span>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      {stats?.mediumSolved ?? 0} Medium
                    </span>

                    {(stats?.hardSolved ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 font-medium">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        {stats?.hardSolved} Hard
                      </span>
                    )}
                  </div>

                  {leetcode.ranking ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Global Rank: <span className="font-semibold text-slate-700 dark:text-slate-300">#{leetcode.ranking.toLocaleString()}</span>
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="text-center py-8 space-y-2 text-slate-400 dark:text-slate-500">
                  <Code2 className="h-8 w-8 mx-auto stroke-1" />
                  <p className="text-xs">LeetCode account not linked.</p>
                </div>
              )}
            </CardContent>

            {leetcode?.profileUrl && (
              <CardFooter className="p-5 pt-0">
                <Button asChild variant="outline" size="sm" className="w-full text-xs gap-1.5 h-8">
                  <a
                    href={leetcode.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View LeetCode Profile
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </CardFooter>
            )}
          </Card>

          {/* Right: Coding Growth & Verification Summary */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Brain className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Coding Growth & Depth
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                Deterministic skill indices computed from synced submissions and solution checks
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 pt-1 space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-3">
                {/* Mastery Block */}
                <div className="rounded-xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/50 dark:bg-purple-950/20 p-3.5 space-y-1">
                  <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wider block">
                    Mastery Index
                  </span>
                  <p className="text-xl font-bold text-purple-700 dark:text-purple-300">
                    {stats?.masteryScore ? `${stats.masteryScore}%` : "—"}
                  </p>
                  <p className="text-[10px] text-purple-600/80 dark:text-purple-400/80">
                    {stats?.masteryInterpretation || "Practice evaluation"}
                  </p>
                </div>

                {/* Understanding Block */}
                <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-1">
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                    AI Understanding
                  </span>
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    {stats?.understandingScore && stats.understandingScore > 0
                      ? `${stats.understandingScore}%`
                      : "—"}
                  </p>
                  <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80">
                    {stats?.completedChecks ? `${stats.completedChecks} verified checks` : "Comprehensive checks"}
                  </p>
                </div>
              </div>

              {/* Challenges Summary */}
              {challenges && (
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Community Coding Sprints
                    </span>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      Structured challenges participated on CodeSync
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded text-[11px]">
                      {challenges.completedCount} Completed
                    </span>
                    {challenges.activeCount > 0 && (
                      <span className="font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded text-[11px]">
                        {challenges.activeCount} Active
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ==================================================== */}
        {/* 4. BOTTOM SECTION: TOP TOPICS & EARNED BADGES       */}
        {/* ==================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Top Topics Card */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="h-4 w-4 text-blue-500" />
                Top Problem Topics
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                Most practiced algorithm and data structure categories
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 pt-2 flex-1">
              {topics.length > 0 ? (
                <div className="space-y-3">
                  {topics.map((topic, idx) => {
                    const percentage = Math.min(100, Math.round((topic.solvedCount / maxTopicSolved) * 100));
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
                  <p className="text-xs">No topics recorded yet.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Earned Badges Card */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                Earned Badges
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
                Milestones achieved across problems, consistency, and comprehension
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 pt-2 flex-1">
              {badges.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {badges.map((badge, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-3 flex flex-col items-center text-center space-y-1.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
                        <Award className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {badge.name}
                      </span>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                        {badge.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-8 text-center space-y-1.5 text-slate-400 dark:text-slate-500">
                  <Award className="h-8 w-8 stroke-1 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs">No badges unlocked yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} CodeSync. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-slate-900 dark:hover:text-slate-200">
              Home
            </Link>
            <Link href="/app/discover" className="hover:text-slate-900 dark:hover:text-slate-200">
              Discover
            </Link>
            <Link href="/app/challenges" className="hover:text-slate-900 dark:hover:text-slate-200">
              Challenges
            </Link>
            <Link href="/app/leaderboard" className="hover:text-slate-900 dark:hover:text-slate-200">
              Leaderboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
