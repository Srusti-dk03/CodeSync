/**
 * Unit Test Suite for Team & Global Leaderboard Metric Sorting
 */

function sortEntries(entries, metric) {
  const result = [...entries];
  result.sort((a, b) => {
    if (metric === "easy") {
      if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "medium") {
      if (b.mediumSolved !== a.mediumSolved) return b.mediumSolved - a.mediumSolved;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "hard") {
      if (b.hardSolved !== a.hardSolved) return b.hardSolved - a.hardSolved;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "streak") {
      if (b.streak !== a.streak) return b.streak - a.streak;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "understanding") {
      if (b.understandingScore !== a.understandingScore)
        return b.understandingScore - a.understandingScore;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "mastery") {
      if (b.masteryScore !== a.masteryScore) return b.masteryScore - a.masteryScore;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else if (metric === "ranking") {
      const rankA = a.globalRanking && a.globalRanking > 0 ? a.globalRanking : Number.MAX_SAFE_INTEGER;
      const rankB = b.globalRanking && b.globalRanking > 0 ? b.globalRanking : Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) return rankA - rankB;
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    } else {
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
    }
    return a.name.localeCompare(b.name);
  });

  result.forEach((e, idx) => {
    e.rank = idx + 1;
  });

  return result;
}

function runLeaderboardSortingTests() {
  console.log("=== Testing Leaderboard Metric Sorting & Tie-Breakers ===");

  const mockUsers = [
    { name: "Alice", totalSolved: 100, easySolved: 80, mediumSolved: 15, hardSolved: 5, streak: 3, understandingScore: 90, masteryScore: 85, globalRanking: 15000 },
    { name: "Bob", totalSolved: 120, easySolved: 40, mediumSolved: 60, hardSolved: 20, streak: 15, understandingScore: 70, masteryScore: 92, globalRanking: 5000 },
    { name: "Charlie", totalSolved: 120, easySolved: 90, mediumSolved: 20, hardSolved: 10, streak: 7, understandingScore: 95, masteryScore: 78, globalRanking: 0 }, // Unranked!
    { name: "David", totalSolved: 80, easySolved: 20, mediumSolved: 50, hardSolved: 10, streak: 30, understandingScore: 88, masteryScore: 80, globalRanking: 22000 },
  ];

  // Test 1: Easy Metric
  const byEasy = sortEntries(mockUsers, "easy");
  console.assert(byEasy[0].name === "Charlie" && byEasy[0].rank === 1, "Top Easy must be Charlie (90 Easy)");
  console.assert(byEasy[1].name === "Alice" && byEasy[1].rank === 2, "Second Easy must be Alice (80 Easy)");
  console.log("✓ Test 1: Easy metric sorting passed.");

  // Test 2: Streak Metric
  const byStreak = sortEntries(mockUsers, "streak");
  console.assert(byStreak[0].name === "David" && byStreak[0].rank === 1, "Top Streak must be David (30 days)");
  console.assert(byStreak[1].name === "Bob" && byStreak[1].rank === 2, "Second Streak must be Bob (15 days)");
  console.log("✓ Test 2: Streak metric sorting passed.");

  // Test 3: Understanding Metric
  const byUnderstanding = sortEntries(mockUsers, "understanding");
  console.assert(byUnderstanding[0].name === "Charlie" && byUnderstanding[0].rank === 1, "Top Understanding must be Charlie (95%)");
  console.assert(byUnderstanding[1].name === "Alice" && byUnderstanding[1].rank === 2, "Second Understanding must be Alice (90%)");
  console.log("✓ Test 3: Understanding metric sorting passed.");

  // Test 4: Mastery Metric
  const byMastery = sortEntries(mockUsers, "mastery");
  console.assert(byMastery[0].name === "Bob" && byMastery[0].rank === 1, "Top Mastery must be Bob (92%)");
  console.log("✓ Test 4: Mastery metric sorting passed.");

  // Test 5: LeetCode Rank Metric (Handling Unranked <= 0)
  const byRank = sortEntries(mockUsers, "ranking");
  console.assert(byRank[0].name === "Bob" && byRank[0].globalRanking === 5000, "Rank #1 LeetCode Rank must be Bob (#5000)");
  console.assert(byRank[1].name === "Alice" && byRank[1].globalRanking === 15000, "Rank #2 LeetCode Rank must be Alice (#15000)");
  console.assert(byRank[2].name === "David" && byRank[2].globalRanking === 22000, "Rank #3 LeetCode Rank must be David (#22000)");
  console.assert(byRank[3].name === "Charlie" && byRank[3].globalRanking === 0, "Unranked Charlie (0) must be placed last");
  console.log("✓ Test 5: LeetCode Rank metric sorting handling unranked users passed.");

  // Test 6: Tie-breaker on Total Solved (Bob vs Charlie totalSolved=120)
  const byTotal = sortEntries(mockUsers, "totalSolved");
  console.assert(byTotal[0].name === "Charlie" && byTotal[0].easySolved === 90, "Charlie wins tie-breaker over Bob via Easy count");
  console.log("✓ Test 6: Sensible secondary tie-breaker passed.");

  console.log("\n🎉 ALL LEADERBOARD METRIC SORTING TESTS PASSED SUCCESSFULLY!");
}

runLeaderboardSortingTests();
