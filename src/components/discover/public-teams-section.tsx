"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { TeamDto } from "@/server/services/team.service";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Users,
  Search,
  ArrowRight,
  Globe,
  Code,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Loader2,
} from "lucide-react";

interface PublicTeamsSectionProps {
  teams: TeamDto[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onJoinTeam?: (teamId: string) => Promise<void>;
}

export function PublicTeamsSection({
  teams,
  loading,
  error,
  onRetry,
  onJoinTeam,
}: PublicTeamsSectionProps) {
  const [search, setSearch] = useState("");
  const [joiningTeamId, setJoiningTeamId] = useState<string | null>(null);

  const filteredTeams = useMemo(() => {
    if (!search.trim()) return teams;
    const query = search.toLowerCase().trim();
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
    );
  }, [teams, search]);

  const handleJoin = async (teamId: string) => {
    if (!onJoinTeam) return;
    try {
      setJoiningTeamId(teamId);
      await onJoinTeam(teamId);
    } finally {
      setJoiningTeamId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-500" />
            <span>Public Teams</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Join public developer squads to solve problems and compete on team leaderboards.
          </p>
        </div>

        <Button asChild variant="ghost" size="sm" className="text-xs h-8 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 self-start sm:self-auto p-0 sm:px-2.5">
          <Link href="/app/teams" className="flex items-center gap-1">
            <span>Discover more teams</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Search Input */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search public teams by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <CardHeader className="pb-2 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </CardHeader>
              <CardContent className="space-y-2 pb-3">
                <Skeleton className="h-3 w-full" />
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
                Couldn&apos;t load public teams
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
      ) : filteredTeams.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-8 text-center">
          <div className="flex flex-col items-center space-y-2.5 max-w-sm mx-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
              <Users className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {search ? "No matching public teams found" : "No public teams available yet"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {search
                  ? "Try searching for a different team name."
                  : "Create a public team to invite other developers and collaborate."}
              </p>
            </div>
            {!search && (
              <Button asChild size="sm" className="h-7 text-xs mt-1">
                <Link href="/app/teams">Create a Team</Link>
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredTeams.slice(0, 6).map((t) => {
            const isMember = t.isMember;
            const totalSolved = t.stats?.totalSolved || 0;

            return (
              <Card
                key={t.id}
                className="flex flex-col justify-between border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <CardHeader className="p-4 pb-2 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {t.name}
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className="shrink-0 text-[10px] font-medium py-0 px-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      <Globe className="h-2.5 w-2.5 mr-1 text-slate-400" />
                      Public
                    </Badge>
                  </div>

                  <CardDescription className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-8">
                    {t.description || "A public coding community on CodeSync."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 pt-1 pb-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <Users className="h-3 w-3 text-slate-400" />
                      <span>{t.memberCount} {t.memberCount === 1 ? "member" : "members"}</span>
                    </div>

                    {totalSolved > 0 && (
                      <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <Code className="h-3 w-3 text-blue-500" />
                        <span>{totalSolved} solved</span>
                      </div>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="p-4 pt-0 flex gap-2">
                  {isMember ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="w-full h-8 text-xs font-medium border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Link href={`/app/teams/${t.id}`}>View Team</Link>
                    </Button>
                  ) : (
                    <>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="flex-1 h-8 text-xs font-medium border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Link href={`/app/teams/${t.id}`}>View</Link>
                      </Button>
                      <Button
                        size="sm"
                        disabled={joiningTeamId === t.id}
                        onClick={() => handleJoin(t.id)}
                        className="flex-1 h-8 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
                      >
                        {joiningTeamId === t.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Join Team"
                        )}
                      </Button>
                    </>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
