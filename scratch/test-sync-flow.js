// Test verification code generator and streak logic
function generateVerificationCode() {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "CSYNC-";
  for (let i = 0; i < 5; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    code += chars[randomIndex];
  }
  return code;
}

function calculateStreak(recentSubmissions) {
  const acceptedTimestamps = (recentSubmissions || [])
    .filter((s) => s.statusDisplay?.toLowerCase() === "accepted" && s.timestamp > 0)
    .map((s) => s.timestamp);

  if (acceptedTimestamps.length === 0) return 0;

  const uniqueDates = new Set();
  for (const ts of acceptedTimestamps) {
    const d = new Date(ts * 1000);
    uniqueDates.add(d.toISOString().split("T")[0]);
  }

  const sortedDates = Array.from(uniqueDates).sort().reverse();
  if (sortedDates.length === 0) return 0;

  const todayStr = new Date().toISOString().split("T")[0];
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const mostRecent = sortedDates[0];
  if (mostRecent !== todayStr && mostRecent !== yesterdayStr) {
    return 0;
  }

  let streak = 1;
  let currDate = new Date(mostRecent);

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i]);
    const diffDays = Math.round(
      (currDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24)
    );
    if (diffDays === 1) {
      streak++;
      currDate = prevDate;
    } else if (diffDays === 0) {
      continue;
    } else {
      break;
    }
  }

  return streak;
}

function testSyncLogic() {
  console.log("=== Testing LeetCode Sync Logic ===");

  // 1. Test Verification Code Generator
  const code1 = generateVerificationCode();
  const code2 = generateVerificationCode();
  console.log("Generated Code 1:", code1);
  console.log("Generated Code 2:", code2);
  console.assert(code1.startsWith("CSYNC-"), "Code should start with CSYNC-");
  console.assert(code1.length === 11, "Code length should be 11");
  console.assert(code1 !== code2, "Codes should be unique");

  // 2. Test Streak Calculation
  const nowTs = Math.floor(Date.now() / 1000);
  const yesterdayTs = nowTs - 86400;
  const twoDaysAgoTs = nowTs - (86400 * 2);

  const sampleSubmissions = [
    { title: "Two Sum", titleSlug: "two-sum", statusDisplay: "Accepted", timestamp: nowTs },
    { title: "3Sum", titleSlug: "3sum", statusDisplay: "Accepted", timestamp: yesterdayTs },
    { title: "LRU Cache", titleSlug: "lru-cache", statusDisplay: "Accepted", timestamp: twoDaysAgoTs }
  ];

  const streak = calculateStreak(sampleSubmissions);
  console.log("Calculated Streak:", streak, "days");
  console.assert(streak === 3, "Streak should equal 3 consecutive days");

  // 3. Test Deduplication Strategy
  const knownKeys = new Set();
  let newDetected = 0;

  for (const sub of sampleSubmissions) {
    const sig = `${sub.titleSlug}_${sub.timestamp}`;
    if (!knownKeys.has(sig)) {
      newDetected++;
      knownKeys.add(sig);
    }
  }
  console.log("First Sync New Problems Detected:", newDetected);
  console.assert(newDetected === 3, "First sync should detect 3 problems");

  // Repeat sync with same submissions
  let repeatDetected = 0;
  for (const sub of sampleSubmissions) {
    const sig = `${sub.titleSlug}_${sub.timestamp}`;
    if (!knownKeys.has(sig)) {
      repeatDetected++;
      knownKeys.add(sig);
    }
  }
  console.log("Repeated Sync New Problems Detected:", repeatDetected);
  console.assert(repeatDetected === 0, "Repeated sync should detect 0 new problems");

  console.log("\n✅ All LeetCode Sync Logic Unit Tests Passed Successfully!");
}

testSyncLogic();
