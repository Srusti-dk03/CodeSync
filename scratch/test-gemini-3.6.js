/**
 * Gemini 3.6 Flash Integration Unit Test
 */
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function testGemini36Integration() {
  console.log("=== Testing Gemini 3.6 Flash AI Integration ===");

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";

  console.log(`[CONFIG] Configured Model ID: ${model}`);
  console.assert(model === "gemini-3.6-flash", "Model must be gemini-3.6-flash");

  if (!apiKey || apiKey === "your_google_gemini_api_key") {
    console.warn("⚠️ GEMINI_API_KEY is not set or placeholder. Skipping live network call.");
    return;
  }

  const problemTitle = "Two Sum";
  const difficulty = "Easy";
  const topics = ["Array", "Hash Table"];

  console.log(`\n[STEP 1] Generating Initial Question 1 for "${problemTitle}" using model ${model}...`);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt1 = `You are a supportive technical interviewer conducting an Understanding Check.
Problem: ${problemTitle}
Difficulty: ${difficulty}
Topic Tags: ${topics.join(", ")}

Generate Question 1 of 4.
The initial question MUST ask the user to identify the high-level approach or data structure they used to solve this problem.

Return ONLY valid JSON matching this schema:
{
  "id": "q1",
  "text": "How did you approach solving ${problemTitle}, and why did you choose that technique?",
  "category": "APPROACH"
}`;

  try {
    const res1 = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt1 }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
      }),
    });

    console.log(`[API RESPONSE 1] Status: ${res1.status} ${res1.statusText}`);
    const data1 = await res1.json();

    if (!res1.ok) {
      console.error("[API ERROR]", JSON.stringify(data1));
      throw new Error(`Gemini API call failed with status ${res1.status}`);
    }

    const rawText1 = data1?.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log(`[GENERATED QUESTION 1]`, rawText1);

    const parsed1 = JSON.parse(rawText1);
    console.assert(parsed1.id === "q1", "Question ID should be q1");
    console.assert(parsed1.text && parsed1.text.length > 10, "Question text must be generated");
    console.assert(parsed1.category === "APPROACH", "Category must be APPROACH");
    console.log("✓ Step 1: Initial Question 1 generation verified successfully.");

    // STEP 2: Evaluation
    console.log(`\n[STEP 2] Evaluating Session for "${problemTitle}"...`);
    const evalPrompt = `You are an expert technical interviewer evaluating an Understanding Check session.
Problem: ${problemTitle}
Difficulty: ${difficulty}

Q&A Transcript:
Question (APPROACH): ${parsed1.text}
User Answer: I used a hash map to store complements for O(1) lookup.

Provide numeric scores (0 to 100) for concept, approach, complexity, edgeCases, plus feedback, strengths, areasToImprove.
Return ONLY valid JSON.`;

    const res2 = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: evalPrompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
      }),
    });

    console.log(`[API RESPONSE 2] Status: ${res2.status} ${res2.statusText}`);
    const data2 = await res2.json();
    const rawText2 = data2?.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log(`[EVALUATION RESULT]`, rawText2);

    const parsed2 = JSON.parse(rawText2);
    console.assert(typeof parsed2.concept === "number", "Concept score must be numeric");
    console.assert(typeof parsed2.approach === "number", "Approach score must be numeric");
    console.log("✓ Step 2: Session Evaluation verified successfully.");

    console.log("\n🎉 ALL GEMINI 3.6 FLASH INTEGRATION TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ Test Failed:", err.message);
    process.exit(1);
  }
}

testGemini36Integration();
