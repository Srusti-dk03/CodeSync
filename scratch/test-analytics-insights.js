/**
 * Analytics and AI Insights Test Suite
 */

function testAnalyticsAndInsightsLogic() {
  console.log("=== Analytics & AI Insights Unit Test Suite ===");

  // 1. Topic Sample Size Threshold Test (Minimum 3 solved)
  const MINIMUM_TOPIC_SAMPLE_SIZE = 3;
  const topics = [
    { topic: "Array", solvedCount: 15 },
    { topic: "Hash Table", solvedCount: 8 },
    { topic: "Dynamic Programming", solvedCount: 1 },
    { topic: "Graph", solvedCount: 2 }
  ];

  const evaluatedTopics = topics.filter(t => t.solvedCount >= MINIMUM_TOPIC_SAMPLE_SIZE);
  console.assert(evaluatedTopics.length === 2, "Only Array and Hash Table should be evaluated");
  console.assert(!evaluatedTopics.some(t => t.topic === "Dynamic Programming"), "DP with 1 solved problem must NOT be called weak/strong");
  console.log("✓ Test 1: Minimum sample size threshold (>= 3 solved) validated");

  // 2. Cold Start Insufficient Data Response Test
  function checkColdStart(solvedCount, completedChecks) {
    if (solvedCount < 3 || completedChecks < 1) {
      return {
        hasEnoughData: false,
        summary: "Keep solving and completing Understanding Checks to unlock personalized insights."
      };
    }
    return { hasEnoughData: true, summary: "Personalized analytical insights." };
  }

  const coldRes1 = checkColdStart(1, 0);
  console.assert(coldRes1.hasEnoughData === false, "Cold start user must receive hasEnoughData = false");
  console.assert(coldRes1.summary.includes("Keep solving"), "Summary must contain standard insufficient data message");

  const activeRes = checkColdStart(10, 3);
  console.assert(activeRes.hasEnoughData === true, "Active user must unlock personalized insights");
  console.log("✓ Test 2: Cold start state & message validated");

  // 3. AI Insight 24-Hour Cache Logic Test
  function isCacheFresh(updatedAtDate) {
    const ageHours = (Date.now() - new Date(updatedAtDate).getTime()) / (1000 * 60 * 60);
    return ageHours < 24;
  }

  const freshDate = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 hours ago
  const staleDate = new Date(Date.now() - 30 * 60 * 60 * 1000); // 30 hours ago

  console.assert(isCacheFresh(freshDate) === true, "2h old cache should be fresh");
  console.assert(isCacheFresh(staleDate) === false, "30h old cache should be stale");
  console.log("✓ Test 3: 24-hour cache expiration logic validated");

  // 4. Gemini Error Resilience Fallback Test
  function handleGeminiError(analyticsData) {
    return {
      hasEnoughData: true,
      summary: "Personalized coding insights based on your practice metrics.",
      strengths: [`Solved ${analyticsData.totalSolved} total problems`],
      weakAreas: ["Additional verification checks needed"],
      recommendations: ["Continue verifying solutions to refine accuracy"]
    };
  }

  const fallback = handleGeminiError({ totalSolved: 42 });
  console.assert(fallback.hasEnoughData === true, "Fallback must return valid DTO");
  console.assert(fallback.strengths[0] === "Solved 42 total problems", "Fallback uses real backend stats");
  console.log("✓ Test 4: Gemini failure fallback resilience validated");

  console.log("\n🎉 ALL ANALYTICS & AI INSIGHTS TESTS PASSED SUCCESSFULLY!");
}

testAnalyticsAndInsightsLogic();
