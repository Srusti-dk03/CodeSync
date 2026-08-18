"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, UserPlus, ArrowRight, CheckCircle, Search, Globe, Lock, Loader2 } from "lucide-react";
import { CreateTeamDialog } from "@/components/teams/create-team-dialog";
import { JoinTeamDialog } from "@/components/teams/join-team-dialog";
import { api, ApiError } from "@/lib/api/client";
import { TeamDto } from "@/server/services/team.service";

export default function TeamsPage() {
  const { getToken } = useAuth();
  const [tab, setTab] = useState<"MY_TEAMS" | "DISCOVER">("MY_TEAMS");
  const [teams, setTeams] = useState<TeamDto[]>([]);
  const [publicTeams, setPublicTeams] = useState<TeamDto[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [publicLoading, setPublicLoading] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const loadMyTeams = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.teams.getUserTeams(getToken);
      setTeams(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load teams";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  const loadPublicTeams = useCallback(async (query?: string) => {
    try {
      setPublicLoading(true);
      const data = await api.teams.getPublic(query, getToken);
      setPublicTeams(data);
    } catch (err: unknown) {
      console.error("Failed to load public teams:", err);
    } finally {
      setPublicLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadMyTeams();
  }, [loadMyTeams]);

  useEffect(() => {
    if (tab === "DISCOVER") {
      loadPublicTeams(searchQuery);
    }
  }, [tab, searchQuery, loadPublicTeams]);

  const handleTeamCreatedOrJoined = (newTeam: TeamDto) => {
    setTeams((prev) => [newTeam, ...prev.filter((t) => t.id !== newTeam.id)]);
  };

  const handleJoinPublicTeam = async (team: TeamDto) => {
    try {
      setJoiningId(team.id);
      const joinedTeam = await api.teams.joinPublic(team.id, getToken);
      handleTeamCreatedOrJoined(joinedTeam);
      setPublicTeams((prev) =>
        prev.map((t) => (t.id === team.id ? { ...t, isMember: true, memberCount: t.memberCount + 1 } : t))
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to join team");
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Teams & Peer Accountability
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Collaborate, compete on team leaderboards, and stay accountable with study groups.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setJoinOpen(true)}
            className="gap-2 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Join with Code
          </Button>
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Team
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("MY_TEAMS")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === "MY_TEAMS"
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
            }`}
          >
            My Teams ({teams.length})
          </button>
          <button
            onClick={() => setTab("DISCOVER")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === "DISCOVER"
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Discover Public Teams
          </button>
        </div>

        {tab === "DISCOVER" && (
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search public teams..."
              className="pl-8 text-xs h-8"
            />
          </div>
        )}
      </div>

      {/* Tab Contents */}
      {tab === "MY_TEAMS" ? (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
            {error}
          </div>
        ) : !teams.length ? (
          <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center p-8 sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 mb-4">
              <Users className="h-6 w-6" />
            </div>
            <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              No Teams Joined Yet
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto mb-6">
              Create a team or discover public teams to start tracking group stats!
            </CardDescription>
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTab("DISCOVER")}
              >
                Discover Public Teams
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                Create First Team
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {teams.map((team) => (
              <Card
                key={team.id}
                className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col justify-between hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
              >
                <CardHeader className="p-6 pb-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                        {team.name}
                      </CardTitle>
                      <Badge variant="outline" className="text-[10px] gap-1">
                        {team.visibility === "PUBLIC" ? (
                          <>
                            <Globe className="h-3 w-3 text-blue-500" />
                            Public
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3 text-neutral-400" />
                            Private
                          </>
                        )}
                      </Badge>
                    </div>
                    {team.myRole && (
                      <Badge variant={team.myRole === "OWNER" ? "default" : "secondary"} className="text-[10px]">
                        {team.myRole}
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                    {team.description || "Peer accountability group."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-6 py-2">
                  <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-b border-neutral-100 dark:border-neutral-800">
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Members</span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        {team.memberCount} members
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Total Problems</span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                        {team.stats.totalSolved} solved
                      </span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-6 pt-3">
                  <Button asChild variant="outline" size="sm" className="w-full justify-between">
                    <Link href={`/app/teams/${team.id}`}>
                      <span>View Team Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )
      ) : (
        /* Discover Public Teams Tab */
        publicLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        ) : !publicTeams.length ? (
          <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center p-8 sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 mb-4">
              <Globe className="h-6 w-6" />
            </div>
            <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              No Public Teams Available Yet
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto mb-6">
              Be the first to create a public team for everyone to join!
            </CardDescription>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create a Public Team
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publicTeams.map((team) => {
              const isJoined = teams.some((t) => t.id === team.id) || team.isMember;
              return (
                <Card
                  key={team.id}
                  className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col justify-between hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
                >
                  <CardHeader className="p-6 pb-3">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                        {team.name}
                      </CardTitle>
                      <Badge variant="outline" className="text-[10px] gap-1 text-blue-600 border-blue-300">
                        <Globe className="h-3 w-3" />
                        Public Team
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {team.description || "Public accountability group open to all members."}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="px-6 py-2">
                    <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-b border-neutral-100 dark:border-neutral-800">
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Members</span>
                        <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                          {team.memberCount} members
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block text-[11px]">Total Problems</span>
                        <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1">
                          <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                          {team.stats.totalSolved} solved
                        </span>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="p-6 pt-3 flex items-center justify-between gap-2">
                    {isJoined ? (
                      <Button asChild variant="outline" size="sm" className="w-full justify-between">
                        <Link href={`/app/teams/${team.id}`}>
                          <span>View Team Dashboard</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleJoinPublicTeam(team)}
                        disabled={joiningId === team.id}
                        className="w-full gap-2 cursor-pointer"
                      >
                        {joiningId === team.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UserPlus className="h-3.5 w-3.5" />
                        )}
                        {joiningId === team.id ? "Joining..." : "Join Team"}
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* Dialog Modals */}
      <CreateTeamDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={handleTeamCreatedOrJoined}
      />
      <JoinTeamDialog
        open={joinOpen}
        onOpenChange={setJoinOpen}
        onSuccess={handleTeamCreatedOrJoined}
      />
    </div>
  );
}
