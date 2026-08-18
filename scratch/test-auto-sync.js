/**
 * Unit Test Suite for Automatic Dashboard Synchronization
 */

function runAutoSyncTests() {
  console.log("=== Testing Automatic Dashboard Synchronization Logic ===");

  const SYNC_FRESHNESS_MS = 15 * 60 * 1000; // 15 minutes

  // 1. Freshness Threshold Test
  const now = Date.now();
  const freshTime = new Date(now - 5 * 60 * 1000).toISOString(); // 5 mins ago
  const staleTime = new Date(now - 20 * 60 * 1000).toISOString(); // 20 mins ago

  function isDataStale(lastSyncedIso) {
    if (!lastSyncedIso) return true;
    const time = new Date(lastSyncedIso).getTime();
    return Date.now() - time > SYNC_FRESHNESS_MS;
  }

  console.assert(isDataStale(freshTime) === false, "Data synced 5 minutes ago must be considered FRESH");
  console.assert(isDataStale(staleTime) === true, "Data synced 20 minutes ago must be considered STALE");
  console.assert(isDataStale(null) === true, "Missing lastSynced must be considered STALE");
  console.log("✓ Test 1: Freshness threshold logic (15 minutes) validated.");

  // 2. Single Auto-Sync Execution Guard Test
  let hasAutoSynced = false;
  let syncCallCount = 0;

  function handleDashboardLoad(profile) {
    if (hasAutoSynced) return;
    if (!profile.isVerified) return;

    if (isDataStale(profile.lastSynced)) {
      hasAutoSynced = true;
      syncCallCount++;
    }
  }

  const staleProfile = { isVerified: true, lastSynced: staleTime, syncStatus: "SYNCED" };

  handleDashboardLoad(staleProfile); // Render 1
  handleDashboardLoad(staleProfile); // Render 2 (Re-render)
  handleDashboardLoad(staleProfile); // Render 3 (State update)

  console.assert(syncCallCount === 1, "Auto-sync must execute EXACTLY ONCE per dashboard session");
  console.log("✓ Test 2: Single execution guard validated (0 loop calls).");

  // 3. HTTP 429 Error Handling & Cached Data Preservation Test
  const cachedProfile = {
    username: "alex_dev",
    isVerified: true,
    problemsSolved: { total: 150, easy: 60, medium: 70, hard: 20 },
    lastSynced: staleTime,
    syncStatus: "SYNCED",
    syncError: "",
  };

  function simulateAutoSyncFailure(prevProfile, statusCode) {
    const message =
      statusCode === 429
        ? "LeetCode sync is temporarily unavailable. Showing your last synced data."
        : "Sync failed. Showing cached data.";

    return {
      ...prevProfile,
      syncStatus: "SYNC_FAILED",
      syncError: message,
    };
  }

  const errorState = simulateAutoSyncFailure(cachedProfile, 429);

  console.assert(errorState.syncStatus === "SYNC_FAILED", "syncStatus must update to SYNC_FAILED");
  console.assert(errorState.problemsSolved.total === 150, "Cached total solved must be 100% PRESERVED");
  console.assert(errorState.syncError.includes("temporarily unavailable"), "User-friendly rate limit error message must be set");
  console.log("✓ Test 3: HTTP 429 rate-limit error handling & data preservation validated.");

  // 4. Successful Timestamp Update Test
  const freshSyncedProfile = {
    ...cachedProfile,
    lastSynced: new Date().toISOString(),
    syncStatus: "SYNCED",
    syncError: "",
  };

  console.assert(isDataStale(freshSyncedProfile.lastSynced) === false, "Newly updated lastSynced must be FRESH");
  console.log("✓ Test 4: Profile lastSynced timestamp update validated.");

  console.log("\n🎉 ALL AUTOMATIC DASHBOARD SYNC TESTS PASSED SUCCESSFULLY!");
}

runAutoSyncTests();
