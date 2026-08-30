import type { UserResponseDto } from "@/server/services/user.service";
import type { PublicProfileDto } from "@/server/services/public-profile.service";
import type {
  LeetCodeProfileResponseDto,
  SyncSummaryDto,
  VerificationSessionStatusDto,
} from "@/server/services/leetcode.service";
import type { TeamDto } from "@/server/services/team.service";
import type { LeaderboardResponseDto, LeaderboardEntryDto } from "@/server/services/leaderboard.service";
import type { ChallengeDto } from "@/server/services/challenge.service";
import type { BadgeDto } from "@/server/services/badge.service";
import type { ActivityDto } from "@/server/services/activity.service";
import type { NotificationDto } from "@/server/services/notification.service";
import type { VerificationDto, AnswerSubmissionResultDto } from "@/server/services/verification.service";
import type { MasteryScoreDto, MasterySnapshotDto } from "@/server/services/mastery.service";
import type { AnalyticsSummaryDto } from "@/server/services/analytics.service";
import type { AIInsightDto } from "@/server/services/ai-insights.service";
import type {
  ChallengeReportDto,
  ModerationStatsDto,
} from "@/server/services/moderation.service";

/**
 * Safely resolves the API base URL.
 * - In Production / Unified Vercel Deployment: returns "" for same-origin relative requests (/api/...).
 * - Custom Override: if NEXT_PUBLIC_API_URL is explicitly configured, normalizes and uses it.
 * - Local Development: uses NEXT_PUBLIC_API_URL or defaults to localhost if configured.
 */
export function getApiBaseUrl(): string {
  const customUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (customUrl) {
    let formatted = customUrl;
    if (!formatted.startsWith("http://") && !formatted.startsWith("https://")) {
      formatted = `https://${formatted}`;
    }
    return formatted.replace(/\/+$/, "");
  }

  // In browser runtime (same-origin Vercel deployment): use relative paths
  if (typeof window !== "undefined") {
    return "";
  }

  // Server-side / local development fallback
  if (process.env.NODE_ENV === "development") {
    return "http://localhost:5000";
  }

  return "";
}

// Development-only diagnostic log (safe, no secrets)
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const activeBase = getApiBaseUrl();
  console.log(`[CodeSync API] Active base URL: ${activeBase || "(same-origin relative)"}`);
}

export class ApiError extends Error {
  public status: number;

  constructor(message: string, status: number = 500) {
    super(message);
    this.status = status;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  getToken?: () => Promise<string | null>
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const fullUrl = `${baseUrl}${cleanEndpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (getToken) {
    const token = await getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage =
      data?.error?.message || data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(errorMessage, response.status);
  }

  return data as T;
}

export const api = {
  users: {
    getCurrentUser: (getToken: () => Promise<string | null>): Promise<UserResponseDto> => {
      return request<UserResponseDto>("/api/users/me", { method: "GET" }, getToken);
    },
    getPublicProfile: (username: string): Promise<PublicProfileDto> => {
      return request<PublicProfileDto>(`/api/users/public/${encodeURIComponent(username)}`, {
        method: "GET",
      });
    },
    updateProfile: (
      data: {
        name?: string;
        username?: string;
        bio?: string;
        profileVisibility?: "PUBLIC" | "PRIVATE";
        githubUrl?: string;
        linkedinUrl?: string;
        websiteUrl?: string;
        profileImage?: string;
      },
      getToken: () => Promise<string | null>
    ): Promise<UserResponseDto> => {
      return request<UserResponseDto>(
        "/api/users/me",
        {
          method: "PATCH",
          body: JSON.stringify(data),
        },
        getToken
      );
    },
  },
  leetcode: {
    startVerification: (
      username: string,
      getToken: () => Promise<string | null>
    ): Promise<VerificationSessionStatusDto> => {
      return request<VerificationSessionStatusDto>(
        "/api/leetcode/verification/start",
        { method: "POST", body: JSON.stringify({ username }) },
        getToken
      );
    },
    getVerificationStatus: (
      getToken: () => Promise<string | null>
    ): Promise<VerificationSessionStatusDto> => {
      return request<VerificationSessionStatusDto>(
        "/api/leetcode/verification/status",
        { method: "GET" },
        getToken
      );
    },
    cancelVerification: (
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        "/api/leetcode/verification/cancel",
        { method: "POST" },
        getToken
      );
    },
    regenerateProblem: (
      getToken: () => Promise<string | null>
    ): Promise<VerificationSessionStatusDto> => {
      return request<VerificationSessionStatusDto>(
        "/api/leetcode/verification/regenerate",
        { method: "POST" },
        getToken
      );
    },
    connect: (
      username: string,
      getToken: () => Promise<string | null>
    ): Promise<VerificationSessionStatusDto | LeetCodeProfileResponseDto> => {
      return request<VerificationSessionStatusDto | LeetCodeProfileResponseDto>(
        "/api/leetcode/connect",
        { method: "POST", body: JSON.stringify({ username }) },
        getToken
      );
    },
    verify: (
      getToken: () => Promise<string | null>
    ): Promise<VerificationSessionStatusDto | LeetCodeProfileResponseDto> => {
      return request<VerificationSessionStatusDto | LeetCodeProfileResponseDto>(
        "/api/leetcode/verify",
        { method: "POST" },
        getToken
      );
    },
    getProfile: (
      getToken: () => Promise<string | null>
    ): Promise<LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" }> => {
      return request<LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" }>(
        "/api/leetcode/profile",
        { method: "GET" },
        getToken
      );
    },
    sync: (
      getToken: () => Promise<string | null>
    ): Promise<SyncSummaryDto> => {
      return request<SyncSummaryDto>(
        "/api/leetcode/sync",
        { method: "POST" },
        getToken
      );
    },
    disconnect: (
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        "/api/leetcode/profile",
        { method: "DELETE" },
        getToken
      );
    },
  },
  dashboard: {
    get: (
      getToken: () => Promise<string | null>
    ): Promise<{
      user: UserResponseDto;
      leetcode: LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" };
    }> => {
      return request<{
        user: UserResponseDto;
        leetcode: LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" };
      }>("/api/dashboard", { method: "GET" }, getToken);
    },
  },
  teams: {
    create: (
      data: { name: string; description?: string; visibility?: "PRIVATE" | "PUBLIC" },
      getToken: () => Promise<string | null>
    ): Promise<TeamDto> => {
      return request<TeamDto>(
        "/api/teams",
        { method: "POST", body: JSON.stringify(data) },
        getToken
      );
    },
    join: (
      inviteCode: string,
      getToken: () => Promise<string | null>
    ): Promise<TeamDto> => {
      return request<TeamDto>(
        "/api/teams/join",
        { method: "POST", body: JSON.stringify({ inviteCode }) },
        getToken
      );
    },
    joinPublic: (
      teamId: string,
      getToken: () => Promise<string | null>
    ): Promise<TeamDto> => {
      return request<TeamDto>(
        `/api/teams/${teamId}/join`,
        { method: "POST" },
        getToken
      );
    },
    getUserTeams: (getToken: () => Promise<string | null>): Promise<TeamDto[]> => {
      return request<TeamDto[]>("/api/teams", { method: "GET" }, getToken);
    },
    getPublic: (
      search?: string,
      getToken?: () => Promise<string | null>
    ): Promise<TeamDto[]> => {
      const query = search ? `?search=${encodeURIComponent(search)}` : "";
      return request<TeamDto[]>(`/api/teams/public${query}`, { method: "GET" }, getToken);
    },
    getById: (
      teamId: string,
      getToken: () => Promise<string | null>
    ): Promise<TeamDto> => {
      return request<TeamDto>(`/api/teams/${teamId}`, { method: "GET" }, getToken);
    },
    update: (
      teamId: string,
      data: { name?: string; description?: string; visibility?: "PRIVATE" | "PUBLIC" },
      getToken: () => Promise<string | null>
    ): Promise<TeamDto> => {
      return request<TeamDto>(
        `/api/teams/${teamId}`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken
      );
    },
    leave: (
      teamId: string,
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        `/api/teams/${teamId}/leave`,
        { method: "POST" },
        getToken
      );
    },
    removeMember: (
      teamId: string,
      userId: string,
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        `/api/teams/${teamId}/members/${userId}`,
        { method: "DELETE" },
        getToken
      );
    },
    regenerateInvite: (
      teamId: string,
      getToken: () => Promise<string | null>
    ): Promise<{ inviteCode: string }> => {
      return request<{ inviteCode: string }>(
        `/api/teams/${teamId}/regenerate-invite`,
        { method: "POST" },
        getToken
      );
    },
  },
  leaderboard: {
    getGlobal: (
      metric: string = "problemsSolved",
      page: number = 1,
      getToken?: () => Promise<string | null>
    ): Promise<LeaderboardResponseDto> => {
      return request<LeaderboardResponseDto>(
        `/api/leaderboard/global?metric=${metric}&page=${page}`,
        { method: "GET" },
        getToken
      );
    },
    getTeamLeaderboard: (
      teamId: string,
      metric: string = "problemsSolved",
      getToken?: () => Promise<string | null>
    ): Promise<LeaderboardEntryDto[]> => {
      return request<LeaderboardEntryDto[]>(
        `/api/leaderboard/teams/${teamId}?metric=${metric}`,
        { method: "GET" },
        getToken
      );
    },
  },
  challenges: {
    create: (
      data: {
        title: string;
        description?: string;
        type: "STREAK" | "PROBLEM_SOLVING" | "TOPIC" | "DIFFICULTY" | "TEAM" | "UNDERSTANDING";
        targetMode?: "PROBLEMS" | "DAYS";
        consecutiveDays?: boolean;
        target: number;
        topic?: string;
        difficulty?: "Easy" | "Medium" | "Hard";
        teamId?: string;
        startDate: string;
        endDate: string;
        points?: number;
        visibility?: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE";
      },
      getToken: () => Promise<string | null>
    ): Promise<ChallengeDto> => {
      return request<ChallengeDto>(
        "/api/challenges",
        { method: "POST", body: JSON.stringify(data) },
        getToken
      );
    },
    getAll: (
      status?: string,
      scopeOrGetToken?: string | (() => Promise<string | null>),
      teamIdOrGetToken?: string | (() => Promise<string | null>),
      searchOrGetToken?: string | (() => Promise<string | null>),
      getTokenParam?: () => Promise<string | null>
    ): Promise<ChallengeDto[]> => {
      let statusVal = status;
      let scopeVal: string | undefined;
      let teamIdVal: string | undefined;
      let searchVal: string | undefined;
      let getToken: (() => Promise<string | null>) | undefined;

      if (typeof scopeOrGetToken === "function") {
        getToken = scopeOrGetToken;
      } else {
        scopeVal = scopeOrGetToken;
        if (typeof teamIdOrGetToken === "function") {
          getToken = teamIdOrGetToken;
        } else {
          teamIdVal = teamIdOrGetToken;
          if (typeof searchOrGetToken === "function") {
            getToken = searchOrGetToken;
          } else {
            searchVal = searchOrGetToken;
            getToken = getTokenParam;
          }
        }
      }

      const params = new URLSearchParams();
      if (statusVal) params.set("status", statusVal);
      if (scopeVal) params.set("scope", scopeVal);
      if (teamIdVal) params.set("teamId", teamIdVal);
      if (searchVal) params.set("search", searchVal);
      const query = params.toString() ? `?${params.toString()}` : "";
      return request<ChallengeDto[]>(`/api/challenges${query}`, { method: "GET" }, getToken);
    },
    getById: (
      challengeId: string,
      getToken: () => Promise<string | null>
    ): Promise<ChallengeDto> => {
      return request<ChallengeDto>(`/api/challenges/${challengeId}`, { method: "GET" }, getToken);
    },
    join: (
      challengeId: string,
      getToken: () => Promise<string | null>
    ): Promise<ChallengeDto> => {
      return request<ChallengeDto>(
        `/api/challenges/${challengeId}/join`,
        { method: "POST" },
        getToken
      );
    },
    leave: (
      challengeId: string,
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        `/api/challenges/${challengeId}/leave`,
        { method: "POST" },
        getToken
      );
    },
    update: (
      challengeId: string,
      data: Partial<{
        title: string;
        description: string;
        type: "STREAK" | "PROBLEM_SOLVING" | "TOPIC" | "DIFFICULTY" | "TEAM" | "UNDERSTANDING";
        targetMode: "PROBLEMS" | "DAYS";
        target: number;
        consecutiveDays: boolean;
        topic: string;
        difficulty: "Easy" | "Medium" | "Hard" | "";
        teamId: string;
        startDate: string;
        endDate: string;
        points: number;
        visibility: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE";
      }>,
      getToken: () => Promise<string | null>
    ): Promise<ChallengeDto> => {
      return request<ChallengeDto>(
        `/api/challenges/${challengeId}`,
        { method: "PUT", body: JSON.stringify(data) },
        getToken
      );
    },
    delete: (
      challengeId: string,
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        `/api/challenges/${challengeId}`,
        { method: "DELETE" },
        getToken
      );
    },
    report: (
      challengeId: string,
      data: { reason: string; description?: string },
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean; message: string }> => {
      return request<{ success: boolean; message: string }>(
        `/api/challenges/${challengeId}/report`,
        { method: "POST", body: JSON.stringify(data) },
        getToken
      );
    },
  },
  badges: {
    getUserBadges: (getToken: () => Promise<string | null>): Promise<BadgeDto[]> => {
      return request<BadgeDto[]>("/api/badges", { method: "GET" }, getToken);
    },
  },
  activity: {
    getUserActivity: (
      getToken: () => Promise<string | null>,
      limit: number = 20
    ): Promise<ActivityDto[]> => {
      return request<ActivityDto[]>(`/api/activity?limit=${limit}`, { method: "GET" }, getToken);
    },
    getTeamActivity: (
      teamId: string,
      getToken: () => Promise<string | null>,
      limit: number = 20
    ): Promise<ActivityDto[]> => {
      return request<ActivityDto[]>(
        `/api/activity/teams/${teamId}?limit=${limit}`,
        { method: "GET" },
        getToken
      );
    },
  },
  notifications: {
    get: (
      getToken: () => Promise<string | null>
    ): Promise<{ unreadCount: number; notifications: NotificationDto[] }> => {
      return request<{ unreadCount: number; notifications: NotificationDto[] }>(
        "/api/notifications",
        { method: "GET" },
        getToken
      );
    },
    markAsRead: (
      id: string,
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        `/api/notifications/${id}/read`,
        { method: "PATCH" },
        getToken
      );
    },
    markAllAsRead: (
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(
        "/api/notifications/read-all",
        { method: "PATCH" },
        getToken
      );
    },
  },
  verifications: {
    create: (
      data: {
        problemTitle: string;
        problemSlug?: string;
        difficulty?: string;
        topics?: string[];
        aiDisclosure?: string;
      },
      getToken: () => Promise<string | null>
    ): Promise<VerificationDto> => {
      return request<VerificationDto>(
        "/api/verifications",
        { method: "POST", body: JSON.stringify(data) },
        getToken
      );
    },
    submitAnswer: (
      verificationId: string,
      questionId: string,
      answer: string,
      getToken: () => Promise<string | null>
    ): Promise<AnswerSubmissionResultDto> => {
      return request<AnswerSubmissionResultDto>(
        `/api/verifications/${verificationId}/answer`,
        { method: "POST", body: JSON.stringify({ questionId, answer }) },
        getToken
      );
    },
    getUserVerifications: (
      getToken: () => Promise<string | null>
    ): Promise<VerificationDto[]> => {
      return request<VerificationDto[]>("/api/verifications", { method: "GET" }, getToken);
    },
    getVerificationById: (
      verificationId: string,
      getToken: () => Promise<string | null>
    ): Promise<VerificationDto> => {
      return request<VerificationDto>(
        `/api/verifications/${verificationId}`,
        { method: "GET" },
        getToken
      );
    },
  },
  mastery: {
    getScore: (getToken: () => Promise<string | null>): Promise<MasteryScoreDto> => {
      return request<MasteryScoreDto>("/api/mastery", { method: "GET" }, getToken);
    },
    getHistory: (getToken: () => Promise<string | null>): Promise<MasterySnapshotDto[]> => {
      return request<MasterySnapshotDto[]>("/api/mastery/history", { method: "GET" }, getToken);
    },
  },
  analytics: {
    getSummary: (getToken: () => Promise<string | null>): Promise<AnalyticsSummaryDto> => {
      return request<AnalyticsSummaryDto>("/api/analytics", { method: "GET" }, getToken);
    },
  },
  insights: {
    get: (getToken: () => Promise<string | null>): Promise<AIInsightDto> => {
      return request<AIInsightDto>("/api/insights", { method: "GET" }, getToken);
    },
    refresh: (getToken: () => Promise<string | null>): Promise<AIInsightDto> => {
      return request<AIInsightDto>("/api/insights/refresh", { method: "POST" }, getToken);
    },
  },
  admin: {
    getReports: (
      status?: string,
      page: number = 1,
      limit: number = 50,
      getToken?: () => Promise<string | null>
    ): Promise<{
      reports: ChallengeReportDto[];
      total: number;
      page: number;
      totalPages: number;
    }> => {
      const params = new URLSearchParams();
      if (status && status !== "ALL") params.set("status", status);
      if (page) params.set("page", String(page));
      if (limit) params.set("limit", String(limit));
      const query = params.toString() ? `?${params.toString()}` : "";
      return request<{
        reports: ChallengeReportDto[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/admin/reports${query}`, { method: "GET" }, getToken);
    },
    getReportById: (
      reportId: string,
      getToken: () => Promise<string | null>
    ): Promise<ChallengeReportDto> => {
      return request<ChallengeReportDto>(
        `/api/admin/reports/${reportId}`,
        { method: "GET" },
        getToken
      );
    },
    moderateChallenge: (
      challengeId: string,
      data: {
        action: "DISMISS" | "HIDE" | "REMOVE" | "RESTORE";
        moderatorNote?: string;
        reportId?: string;
      },
      getToken: () => Promise<string | null>
    ): Promise<{ success: boolean; challengeModerationStatus: string }> => {
      return request<{ success: boolean; challengeModerationStatus: string }>(
        `/api/admin/challenges/${challengeId}/moderation`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken
      );
    },
    getStats: (
      getToken: () => Promise<string | null>
    ): Promise<ModerationStatsDto> => {
      return request<ModerationStatsDto>(
        "/api/admin/stats",
        { method: "GET" },
        getToken
      );
    },
  },
  health: {
    check: (): Promise<{ status: string }> => {
      return request<{ status: string }>("/health", { method: "GET" });
    },
  },
};
