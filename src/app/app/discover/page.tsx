"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { api, ApiError } from "@/lib/api/client";
import { ChallengeDto } from "@/server/services/challenge.service";
import { TeamDto } from "@/server/services/team.service";
import { LeaderboardEntryDto } from "@/server/services/leaderboard.service";
import { DiscoverHero } from "@/components/discover/discover-hero";
import { HowItWorks } from "@/components/discover/how-it-works";
import { FeatureOverview } from "@/components/discover/feature-overview";
import { CommunityChallengesSection } from "@/components/discover/community-challenges-section";
import { PublicTeamsSection } from "@/components/discover/public-teams-section";
import { DevelopersSection } from "@/components/discover/developers-section";

export default function DiscoverPage() {
  const { getToken } = useAuth();

  // Community Challenges State
  const [challenges, setChallenges] = useState<ChallengeDto[]>([]);
  const [challengesLoading, setChallengesLoading] = useState(true);
  const [challengesError, setChallengesError] = useState<string | null>(null);

  // Public Teams State
  const [teams, setTeams] = useState<TeamDto[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [teamsError, setTeamsError] = useState<string | null>(null);

  // Developers State
  const [developers, setDevelopers] = useState<LeaderboardEntryDto[]>([]);
  const [developerMetric, setDeveloperMetric] = useState<string>("masteryScore");
  const [developersLoading, setDevelopersLoading] = useState(true);
  const [developersError, setDevelopersError] = useState<string | null>(null);

  // Fetch Challenges
  const fetchChallenges = useCallback(async () => {
    try {
      setChallengesLoading(true);
      setChallengesError(null);
      const data = await api.challenges.getAll(undefined, "community", undefined, getToken);
      setChallenges(data || []);
    } catch (err: unknown) {
      setChallengesError(
        err instanceof ApiError ? err.message : "Failed to load community challenges."
      );
    } finally {
      setChallengesLoading(false);
    }
  }, [getToken]);

  // Fetch Public Teams
  const fetchTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);
      setTeamsError(null);
      const data = await api.teams.getPublic(undefined, getToken);
      setTeams(data || []);
    } catch (err: unknown) {
      setTeamsError(
        err instanceof ApiError ? err.message : "Failed to load public teams."
      );
    } finally {
      setTeamsLoading(false);
    }
  }, [getToken]);

  // Fetch Developers Leaderboard
  const fetchDevelopers = useCallback(async () => {
    try {
      setDevelopersLoading(true);
      setDevelopersError(null);
      const data = await api.leaderboard.getGlobal(developerMetric, 1, getToken);
      setDevelopers(data?.entries || []);
    } catch (err: unknown) {
      setDevelopersError(
        err instanceof ApiError ? err.message : "Failed to load active developers."
      );
    } finally {
      setDevelopersLoading(false);
    }
  }, [developerMetric, getToken]);

  // Join Team Handler
  const handleJoinTeam = async (teamId: string) => {
    await api.teams.joinPublic(teamId, getToken);
    await fetchTeams();
  };

  useEffect(() => {
    fetchChallenges();
  }, [fetchChallenges]);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  useEffect(() => {
    fetchDevelopers();
  }, [fetchDevelopers]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-16">
      {/* 1. Discover Hero */}
      <DiscoverHero />

      {/* 2. How CodeSync Works */}
      <HowItWorks />

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 3. Feature Overview */}
      <FeatureOverview />

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 4. Community Challenges Section */}
      <CommunityChallengesSection
        challenges={challenges}
        loading={challengesLoading}
        error={challengesError}
        onRetry={fetchChallenges}
      />

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 5. Public Teams Section */}
      <PublicTeamsSection
        teams={teams}
        loading={teamsLoading}
        error={teamsError}
        onRetry={fetchTeams}
        onJoinTeam={handleJoinTeam}
      />

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* 6. Active Developers Section */}
      <DevelopersSection
        developers={developers}
        loading={developersLoading}
        error={developersError}
        metric={developerMetric}
        onMetricChange={setDeveloperMetric}
        onRetry={fetchDevelopers}
      />
    </div>
  );
}
