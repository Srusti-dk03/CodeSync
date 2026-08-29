"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ChallengeDto } from "@/server/services/challenge.service";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Trophy,
  Users,
  Calendar,
  Search,
  ArrowRight,
  Flame,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  RotateCw,
} from "lucide-react";

interface CommunityChallengesSectionProps {
  challenges: ChallengeDto[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function CommunityChallengesSection({
  challenges,
  loading,
  error,
  onRetry,
}: CommunityChallengesSectionProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("ANY");

  const filteredChallenges = useMemo(() => {
    return challenges.filter((c) => {
      // Status Filter
      if (statusFilter !== "ALL" && c.status !== statusFilter) {
        return false;
      }

      // Difficulty Filter
      if (difficultyFilter !== "ANY") {
        if (!c.difficulty || c.difficulty.toLowerCase() !== difficultyFilter.toLowerCase()) {
          return false;
        }
      }

      // Search Filter
      if (search.trim()) {
        const query = search.toLowerCase().trim();
        const titleMatch = c.title ? c.title.toLowerCase().includes(query) : false;
        const descMatch = c.description ? c.description.toLowerCase().includes(query) : false;
        const topicMatch = c.topic ? c.topic.toLowerCase().includes(query) : false;
        const creatorMatch = c.creatorName ? c.creatorName.toLowerCase().includes(query) : false;
        return titleMatch || descMatch || topicMatch || creatorMatch;
      }

      return true;
    });
  }, [challenges, search, statusFilter, difficultyFilter]);

  const formatDate = (dateVal: Date | string) => {
    const d = new Date(dateVal);
    return isNaN(d.getTime())
      ? ""
      : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>Community Challenges</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discover active coding sprints and test your skills with fellow developers.
          </p>
        </div>

        <Button asChild variant="ghost" size="sm" className="text-xs h-8 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 self-start sm:self-auto p-0 sm:px-2.5">
          <Link href="/app/challenges" className="flex items-center gap-1">
            <span>View all challenges</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search challenges by title, topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Tabs */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs">
            {["ALL", "ACTIVE", "UPCOMING", "COMPLETED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  statusFilter === st
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Difficulty Filter */}
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            aria-label="Filter by difficulty"
          >
            <option value="ANY">Any Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <CardHeader className="pb-2 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent className="space-y-2 pb-3">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </CardContent>
              <CardFooter className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <Skeleton className="h-7 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="border-red-200 dark:border-red-900/40 bg-red-50/40 dark:bg-red-950/20 p-6 text-center">
          <div className="flex flex-col items-center space-y-2.5 max-w-sm mx-auto">
            <AlertCircle className="h-6 w-6 text-red-500" />
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-red-900 dark:text-red-200">
                Couldn&apos;t load community challenges
              </h3>
              <p className="text-[11px] text-red-700/80 dark:text-red-300/80">
                {error}
              </p>
            </div>
            <Button
              onClick={onRetry}
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100/50"
            >
              <RotateCw className="h-3 w-3" />
              <span>Try Again</span>
            </Button>
          </div>
        </Card>
      ) : filteredChallenges.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-8 text-center">
          <div className="flex flex-col items-center space-y-2.5 max-w-sm mx-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {search || statusFilter !== "ALL" || difficultyFilter !== "ANY"
                  ? "No matching challenges found"
                  : "No community challenges yet"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {search || statusFilter !== "ALL" || difficultyFilter !== "ANY"
                  ? "Try adjusting your search terms or filter criteria."
                  : "Create the first challenge from the Challenges hub to get started."}
              </p>
            </div>
            {!search && statusFilter === "ALL" && difficultyFilter === "ANY" && (
              <Button asChild size="sm" className="h-7 text-xs mt-1">
                <Link href="/app/challenges">Go to Challenges</Link>
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredChallenges.slice(0, 6).map((c) => {
            const isCompleted = c.status === "COMPLETED";
            const isActive = c.status === "ACTIVE";
            const isUpcoming = c.status === "UPCOMING";

            return (
              <Card
                key={c.id}
                className="flex flex-col justify-between border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <CardHeader className="p-4 pb-2 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {c.title}
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className={`shrink-0 text-[10px] font-medium py-0 px-2 ${
                        isActive
                          ? "border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : isUpcoming
                          ? "border-blue-500/30 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                          : "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {isActive && <Flame className="h-2.5 w-2.5 mr-1 text-emerald-500 fill-emerald-500" />}
                      {isUpcoming && <Clock className="h-2.5 w-2.5 mr-1 text-blue-500" />}
                      {isCompleted && <CheckCircle2 className="h-2.5 w-2.5 mr-1 text-slate-400" />}
                      {c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                    </Badge>
                  </div>

                  {c.description && (
                    <CardDescription className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {c.description}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="p-4 pt-1 pb-3 space-y-2.5 text-xs">
                  {/* Metadata Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {c.difficulty && (
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                          c.difficulty === "Easy"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40"
                            : c.difficulty === "Medium"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40"
                            : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800/40"
                        }`}
                      >
                        {c.difficulty}
                      </span>
                    )}

                    {c.topic && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {c.topic}
                      </span>
                    )}

                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40">
                      {c.target} {c.targetMode === "DAYS" ? "Days" : "Problems"}
                    </span>
                  </div>

                  {/* Date, Creator & Participants */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80 flex-wrap gap-1">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span>
                        {formatDate(c.startDate)} – {formatDate(c.endDate)}
                      </span>
                    </div>

                    {c.creatorName && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        by{" "}
                        <Link
                          href={`/u/${c.creatorUsername || c.creatorName}`}
                          className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                        >
                          {c.creatorName}
                        </Link>
                      </span>
                    )}

                    <div className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <Users className="h-3 w-3 text-slate-400" />
                      <span>{c.participantCount} {c.participantCount === 1 ? "participant" : "participants"}</span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-4 pt-0">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full h-8 text-xs font-medium border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Link href={`/app/challenges/${c.id}`}>View Challenge</Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
