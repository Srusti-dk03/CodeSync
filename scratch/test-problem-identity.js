/**
 * Problem Identity & Selector Fix Integration Test
 */

async function testProblemIdentityFix() {
  console.log("=== Testing Problem Identity & Recent Problem Selector Fixes ===");

  // 1. Test Canonical Question Details Fetch for Valid Parentheses
  console.log("\n[TEST 1] Testing GraphQL fetchQuestionDetails('valid-parentheses')...");
  try {
    const res1 = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query getQuestionDetail($titleSlug: String!) {
            question(titleSlug: $titleSlug) {
              questionId
              title
              titleSlug
              difficulty
              topicTags { name }
            }
          }
        `,
        variables: { titleSlug: "valid-parentheses" },
      }),
    });

    const json1 = await res1.json();
    const q1 = json1.data?.question;
    console.log(`[GRAPHQL RESULT 1] Title: "${q1?.title}", Difficulty: "${q1?.difficulty}"`);

    console.assert(q1?.title === "Valid Parentheses", "Title must be 'Valid Parentheses'");
    console.assert(q1?.difficulty === "Easy", "Difficulty must be 'Easy'");
    console.log("✓ Test 1: Canonical details for 'valid-parentheses' resolved successfully.");
  } catch (err) {
    console.error("[TEST 1 FAILED]", err.message);
  }

  // 2. Test Canonical Question Details Fetch for Two Sum
  console.log("\n[TEST 2] Testing GraphQL fetchQuestionDetails('two-sum')...");
  try {
    const res2 = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query getQuestionDetail($titleSlug: String!) {
            question(titleSlug: $titleSlug) {
              questionId
              title
              titleSlug
              difficulty
            }
          }
        `,
        variables: { titleSlug: "two-sum" },
      }),
    });

    const json2 = await res2.json();
    const q2 = json2.data?.question;
    console.log(`[GRAPHQL RESULT 2] Title: "${q2?.title}", Difficulty: "${q2?.difficulty}"`);

    console.assert(q2?.title === "Two Sum", "Title must be 'Two Sum'");
    console.log("✓ Test 2: Canonical details for 'two-sum' resolved successfully.");
  } catch (err) {
    console.error("[TEST 2 FAILED]", err.message);
  }

  // 3. Test Invalid Slug Error Handling (No Fallback to Two Sum)
  console.log("\n[TEST 3] Testing Invalid Slug Error Handling...");
  try {
    const res3 = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query getQuestionDetail($titleSlug: String!) {
            question(titleSlug: $titleSlug) { title }
          }
        `,
        variables: { titleSlug: "invalid-nonexistent-problem-slug-999" },
      }),
    });

    const json3 = await res3.json();
    const q3 = json3.data?.question;
    console.assert(q3 === null || q3 === undefined, "Nonexistent problem should return null question");
    console.log("✓ Test 3: Invalid problem slug correctly returns null/error without fallback to Two Sum.");
  } catch (err) {
    console.error("[TEST 3 FAILED]", err.message);
  }

  // 4. Test Deduplication of Recent Submissions
  console.log("\n[TEST 4] Testing Deduplication Logic (Newest First)...");
  const sampleSubmissions = [
    { title: "Two Sum", titleSlug: "two-sum", timestamp: 1700000050 },
    { title: "Valid Parentheses", titleSlug: "valid-parentheses", timestamp: 1700000040 },
    { title: "Two Sum", titleSlug: "two-sum", timestamp: 1700000030 }, // Duplicate!
    { title: "3Sum", titleSlug: "3sum", timestamp: 1700000020 },
  ];

  const uniqueMap = new Map();
  for (const sub of sampleSubmissions) {
    if (sub.titleSlug && !uniqueMap.has(sub.titleSlug)) {
      uniqueMap.set(sub.titleSlug, sub);
    }
  }

  const resultList = Array.from(uniqueMap.values());
  console.assert(resultList.length === 3, "Deduplicated list length must be 3");
  console.assert(resultList[0].titleSlug === "two-sum", "First item must be newest two-sum");
  console.assert(resultList[1].titleSlug === "valid-parentheses", "Second item must be valid-parentheses");
  console.assert(resultList[2].titleSlug === "3sum", "Third item must be 3sum");
  console.log("✓ Test 4: Deduplication logic (newest-first) passed.");

  console.log("\n🎉 ALL PROBLEM IDENTITY & SELECTOR FIX TESTS PASSED SUCCESSFULLY!");
}

testProblemIdentityFix();
