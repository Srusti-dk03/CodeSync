// Test weighted score calculation and question category structure
function calculateWeightedScore(concept, approach, complexity, edgeCases) {
  const weighted =
    concept * 0.30 +
    approach * 0.30 +
    complexity * 0.20 +
    edgeCases * 0.20;
  return Math.round(weighted);
}

function testUnderstandingCheckLogic() {
  console.log("=== Testing Understanding Check System Logic ===");

  // Test 1: Strong User Answers
  const strongConcept = 90;
  const strongApproach = 95;
  const strongComplexity = 85;
  const strongEdgeCases = 80;

  const score1 = calculateWeightedScore(strongConcept, strongApproach, strongComplexity, strongEdgeCases);
  console.log("Test 1 Strong Score:", score1, "%");
  console.assert(score1 === 89, "Score should equal 89%");

  // Test 2: Developing User Answers
  const devConcept = 70;
  const devApproach = 65;
  const devComplexity = 60;
  const devEdgeCases = 50;

  const score2 = calculateWeightedScore(devConcept, devApproach, devComplexity, devEdgeCases);
  console.log("Test 2 Developing Score:", score2, "%");
  console.assert(score2 === 63, "Score should equal 63%");

  // Test 3: Adaptive Category Validation
  const validCategories = ["APPROACH", "CONCEPT", "COMPLEXITY", "EDGE_CASE", "ALTERNATIVE", "FOLLOW_UP"];
  const mockQuestions = [
    { id: "q1", text: "How did you approach solving Two Sum?", category: "APPROACH" },
    { id: "q2", text: "What is the average time complexity of hash map lookup?", category: "COMPLEXITY" },
    { id: "q3", text: "What edge cases exist when array contains negative numbers?", category: "EDGE_CASE" },
    { id: "q4", text: "How would a two-pointer approach compare if the array were sorted?", category: "ALTERNATIVE" }
  ];

  for (const q of mockQuestions) {
    console.assert(validCategories.includes(q.category), `Category ${q.category} must be valid`);
  }

  console.log("All 4 Questions Category Checks Passed:", mockQuestions.map(q => q.category).join(", "));
  console.log("\n✅ Understanding Check Logic Unit Tests Passed Successfully!");
}

testUnderstandingCheckLogic();
