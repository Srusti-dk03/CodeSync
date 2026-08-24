import { AppError } from "../middleware/error.middleware";

export interface NormalizedProblemStats {
  total: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface NormalizedSubmission {
  title: string;
  titleSlug: string;
  statusDisplay: string;
  lang: string;
  timestamp: number;
}

export interface NormalizedTopic {
  name: string;
  solvedCount: number;
}

export interface NormalizedLanguage {
  name: string;
  solvedCount: number;
}

export interface NormalizedBadge {
  name: string;
  icon: string;
}

export interface NormalizedLeetCodeProfile {
  username: string;
  realName: string;
  aboutMe: string;
  websites: string[];
  company: string;
  school: string;
  profileImage: string;
  ranking: number;
  problemsSolved: NormalizedProblemStats;
  recentSubmissions: NormalizedSubmission[];
  topics: NormalizedTopic[];
  languages: NormalizedLanguage[];
  badges: NormalizedBadge[];
}

export class LeetCodeAdapter {
  private graphqlEndpoint = "https://leetcode.com/graphql";

  /**
   * Fetch public LeetCode profile data and normalize it into CodeSync format.
   */
  public async fetchUserProfile(
    username: string
  ): Promise<NormalizedLeetCodeProfile> {
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      throw new AppError("LeetCode username cannot be empty", 400);
    }

    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          profile {
            realName
            aboutMe
            websites
            company
            school
            userAvatar
            ranking
          }
          submitStats {
            acSubmissionNum {
              difficulty
              count
            }
          }
          badges {
            name
            icon
          }
          tagProblemCounts {
            advanced { tagName problemsSolved }
            intermediate { tagName problemsSolved }
            fundamental { tagName problemsSolved }
          }
          languageProblemCount {
            languageName
            problemsSolved
          }
        }
        recentSubmissionList(username: $username, limit: 15) {
          title
          titleSlug
          statusDisplay
          lang
          timestamp
        }
      }
    `;

    try {
      const response = await fetch(this.graphqlEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({
          query,
          variables: { username: trimmedUsername },
        }),
      });

      if (!response.ok) {
        throw new AppError(
          `LeetCode API returned status ${response.status}`,
          502
        );
      }

      const json = await response.json();

      if (json.errors && json.errors.length > 0) {
        const errorMsg = json.errors[0]?.message || "";
        if (
          errorMsg.toLowerCase().includes("does not exist") ||
          errorMsg.toLowerCase().includes("not found")
        ) {
          throw new AppError(
            `We couldn't find that LeetCode profile ("${trimmedUsername}")`,
            404
          );
        }
      }

      const matchedUser = json.data?.matchedUser;
      if (!matchedUser) {
        throw new AppError(
          `We couldn't find that LeetCode profile ("${trimmedUsername}")`,
          404
        );
      }

      // Extract problem stats
      const acStats: Array<{ difficulty: string; count: number }> =
        matchedUser.submitStats?.acSubmissionNum || [];

      const stats: NormalizedProblemStats = {
        total: acStats.find((s) => s.difficulty === "All")?.count || 0,
        easy: acStats.find((s) => s.difficulty === "Easy")?.count || 0,
        medium: acStats.find((s) => s.difficulty === "Medium")?.count || 0,
        hard: acStats.find((s) => s.difficulty === "Hard")?.count || 0,
      };

      // Extract recent submissions
      const rawSubmissions = json.data?.recentSubmissionList || [];
      const recentSubmissions: NormalizedSubmission[] = rawSubmissions.map(
        (sub: {
          title: string;
          titleSlug: string;
          statusDisplay: string;
          lang: string;
          timestamp: string | number;
        }) => ({
          title: sub.title || "Untitled Problem",
          titleSlug: sub.titleSlug || "",
          statusDisplay: sub.statusDisplay || "Submitted",
          lang: sub.lang || "unknown",
          timestamp: Number(sub.timestamp) || Math.floor(Date.now() / 1000),
        })
      );

      // Extract topics
      const tagCounts = matchedUser.tagProblemCounts || {};
      const allTags = [
        ...(tagCounts.fundamental || []),
        ...(tagCounts.intermediate || []),
        ...(tagCounts.advanced || []),
      ];

      const topics: NormalizedTopic[] = allTags
        .filter((t) => t && t.tagName && t.problemsSolved > 0)
        .slice(0, 10)
        .map((t) => ({
          name: t.tagName,
          solvedCount: t.problemsSolved,
        }));

      // Extract languages
      const rawLangs = matchedUser.languageProblemCount || [];
      const languages: NormalizedLanguage[] = rawLangs
        .filter((l: { languageName: string; problemsSolved: number }) => l && l.problemsSolved > 0)
        .map((l: { languageName: string; problemsSolved: number }) => ({
          name: l.languageName,
          solvedCount: l.problemsSolved,
        }));

      // Extract badges
      const rawBadges = matchedUser.badges || [];
      const badges: NormalizedBadge[] = rawBadges.map(
        (b: { name: string; icon?: string }) => ({
          name: b.name || "Badge",
          icon: b.icon || "",
        })
      );

      const profileObj = matchedUser.profile || {};

      return {
        username: matchedUser.username,
        realName: profileObj.realName || "",
        aboutMe: profileObj.aboutMe || "",
        websites: Array.isArray(profileObj.websites) ? profileObj.websites : [],
        company: profileObj.company || "",
        school: profileObj.school || "",
        profileImage: profileObj.userAvatar || "",
        ranking: profileObj.ranking || 0,
        problemsSolved: stats,
        recentSubmissions,
        topics,
        languages,
        badges,
      };
    } catch (error: unknown) {
      if (error instanceof AppError) throw error;
      console.error("LeetCodeAdapter fetch error:", error);
      throw new AppError(
        "Failed to communicate with LeetCode service",
        502
      );
    }
  }

  /**
   * Fetch recent submissions for a specific LeetCode user.
   */
  public async fetchRecentSubmissions(
    username: string,
    limit: number = 20
  ): Promise<NormalizedSubmission[]> {
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      throw new AppError("LeetCode username cannot be empty", 400);
    }

    const query = `
      query getRecentSubmissions($username: String!, $limit: Int!) {
        recentSubmissionList(username: $username, limit: $limit) {
          title
          titleSlug
          statusDisplay
          lang
          timestamp
        }
      }
    `;

    try {
      const response = await fetch(this.graphqlEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({
          query,
          variables: { username: trimmedUsername, limit },
        }),
      });

      if (!response.ok) {
        throw new AppError(
          `LeetCode API returned status ${response.status}`,
          502
        );
      }

      const json = await response.json();
      const rawSubmissions = json.data?.recentSubmissionList || [];

      return rawSubmissions.map(
        (sub: {
          title: string;
          titleSlug: string;
          statusDisplay: string;
          lang: string;
          timestamp: string | number;
        }) => ({
          title: sub.title || "Untitled Problem",
          titleSlug: sub.titleSlug || "",
          statusDisplay: sub.statusDisplay || "Submitted",
          lang: sub.lang || "unknown",
          timestamp: Number(sub.timestamp) || Math.floor(Date.now() / 1000),
        })
      );
    } catch (error: unknown) {
      if (error instanceof AppError) throw error;
      console.error("LeetCodeAdapter fetchRecentSubmissions error:", error);
      throw new AppError(
        "Failed to fetch recent LeetCode submissions",
        502
      );
    }
  }

  /**
   * Fetch problem details and check availability/free status for assigned verification problem.
   */
  public async fetchQuestionDetailsForVerification(titleSlug: string): Promise<{
    questionId: string;
    questionFrontendId: string;
    title: string;
    titleSlug: string;
    isPaidOnly: boolean;
    difficulty: string;
    url: string;
  }> {
    const slug = titleSlug.trim();
    if (!slug) throw new AppError("Problem slug is required", 400);

    const query = `
      query getQuestionDetailForVerification($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          questionId
          questionFrontendId
          title
          titleSlug
          isPaidOnly
          difficulty
        }
      }
    `;

    try {
      const response = await fetch(this.graphqlEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({
          query,
          variables: { titleSlug: slug },
        }),
      });

      if (!response.ok) {
        throw new AppError(`LeetCode API returned status ${response.status}`, 502);
      }

      const json = await response.json();
      const question = json.data?.question;

      if (!question) {
        throw new AppError(`Unable to load LeetCode problem "${slug}"`, 404);
      }

      return {
        questionId: String(question.questionId || ""),
        questionFrontendId: String(question.questionFrontendId || question.questionId || ""),
        title: question.title || slug,
        titleSlug: question.titleSlug || slug,
        isPaidOnly: Boolean(question.isPaidOnly),
        difficulty: question.difficulty || "Easy",
        url: `https://leetcode.com/problems/${question.titleSlug || slug}/`,
      };
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;
      throw new AppError(`Unable to load LeetCode problem "${slug}"`, 502);
    }
  }

  /**
   * Fetch specific LeetCode problem details (title, difficulty, topicTags, content snippet) by titleSlug.
   */
  public async fetchQuestionDetails(titleSlug: string): Promise<{
    title: string;
    titleSlug: string;
    difficulty: string;
    topics: string[];
    contentSnippet: string;
  }> {
    const slug = titleSlug.trim();
    if (!slug) throw new AppError("Problem slug is required", 400);

    const query = `
      query getQuestionDetail($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          questionId
          title
          titleSlug
          difficulty
          topicTags {
            name
          }
          content
        }
      }
    `;

    try {
      const response = await fetch(this.graphqlEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({
          query,
          variables: { titleSlug: slug },
        }),
      });

      if (!response.ok) {
        throw new AppError(`LeetCode API returned status ${response.status}`, 502);
      }

      const json = await response.json();
      const question = json.data?.question;

      if (!question) {
        throw new AppError(`Unable to load LeetCode problem "${slug}". Please check the URL or sync your LeetCode data.`, 404);
      }

      const rawContent = question.content || "";
      const textContent = rawContent.replace(/<[^>]*>?/gm, "").trim().slice(0, 500);

      return {
        title: question.title || slug,
        titleSlug: question.titleSlug || slug,
        difficulty: question.difficulty || "Medium",
        topics: Array.isArray(question.topicTags) ? question.topicTags.map((t: { name: string }) => t.name) : [],
        contentSnippet: textContent,
      };
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;
      throw new AppError(`Unable to load LeetCode problem "${slug}". Please sync your LeetCode data and try again.`, 502);
    }
  }
}

export const leetCodeAdapter = new LeetCodeAdapter();
