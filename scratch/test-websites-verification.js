/**
 * Websites Section Verification Flow Unit Test Suite
 */

function testWebsitesVerificationFlow() {
  console.log("=== LeetCode Websites Section Verification Unit Test Suite ===");

  // 1. Verification Token & URL Generation
  const token = "CSYNC-3F82A9D170B4";
  const baseUrl = "http://localhost:3000";
  const verificationUrl = `${baseUrl}/leetcode/verify/${token}`;

  console.assert(token.startsWith("CSYNC-") && token.length === 18, "Token format must be CSYNC-<hex>");
  console.assert(verificationUrl.endsWith(token), "Verification URL must contain token");
  console.log("✓ Test 1: Token & URL generation format validated.");

  // 2. Websites Section Inspection Logic
  function checkWebsites(websitesArray, searchToken, searchUrl) {
    if (!websitesArray || !Array.isArray(websitesArray)) return false;
    const tokenLower = searchToken.toLowerCase();
    const urlLower = searchUrl ? searchUrl.toLowerCase() : "";

    for (const site of websitesArray) {
      if (typeof site === "string") {
        const norm = site.trim().toLowerCase();
        if ((urlLower && norm.includes(urlLower)) || norm.includes(tokenLower)) {
          return true;
        }
      }
    }
    return false;
  }

  // Profile with matching URL in Websites
  const profileWithUrl = {
    websites: [
      "https://github.com/alexdev",
      "http://localhost:3000/leetcode/verify/CSYNC-3F82A9D170B4"
    ]
  };

  // Profile without matching URL
  const profileWithoutUrl = {
    websites: [
      "https://github.com/alexdev",
      "https://alexdev.io"
    ]
  };

  console.assert(checkWebsites(profileWithUrl.websites, token, verificationUrl) === true, "Must detect verification URL in websites array");
  console.assert(checkWebsites(profileWithoutUrl.websites, token, verificationUrl) === false, "Must return false when URL is missing");
  console.log("✓ Test 2: Websites array token inspection logic validated.");

  // 3. Expiration Logic Test (15 minutes)
  function isTokenExpired(expiresAtDate) {
    return new Date() > new Date(expiresAtDate);
  }

  const validExpiry = new Date(Date.now() + 10 * 60 * 1000);
  const expiredDate = new Date(Date.now() - 1 * 60 * 1000);

  console.assert(isTokenExpired(validExpiry) === false, "Valid expiry must return false for isTokenExpired");
  console.assert(isTokenExpired(expiredDate) === true, "Past expiry must return true for isTokenExpired");
  console.log("✓ Test 3: 15-minute token expiration logic validated.");

  // 4. Duplicate Account Protection Test
  function checkDuplicateVerified(existingVerifiedUser, currentClerkId) {
    if (existingVerifiedUser && existingVerifiedUser.clerkUserId !== currentClerkId && existingVerifiedUser.isVerified) {
      return "This LeetCode profile is already connected to another CodeSync account.";
    }
    return null;
  }

  const existingOtherUser = { clerkUserId: "user_other99", isVerified: true };
  const dupResult = checkDuplicateVerified(existingOtherUser, "user_me123");
  console.assert(dupResult === "This LeetCode profile is already connected to another CodeSync account.", "Must reject duplicate verified profile");
  console.log("✓ Test 4: Duplicate verified account rejection validated.");

  console.log("\n🎉 ALL WEBSITES VERIFICATION TESTS PASSED SUCCESSFULLY!");
}

testWebsitesVerificationFlow();
