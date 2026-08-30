import { getApiBaseUrl } from "../src/lib/api/client";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(msg);
}

// Test 1: When env var is a Render backend URL with trailing slash
process.env.NEXT_PUBLIC_API_URL = "https://codesync-express.onrender.com/";
assert(getApiBaseUrl() === "https://codesync-express.onrender.com", "Test 1 failed: trailing slash strip");

// Test 2: When env var is a Render backend URL without trailing slash
process.env.NEXT_PUBLIC_API_URL = "https://codesync-express.onrender.com";
assert(getApiBaseUrl() === "https://codesync-express.onrender.com", "Test 2 failed: direct url");

// Test 3: When env var is without protocol
process.env.NEXT_PUBLIC_API_URL = "codesync-express.onrender.com";
assert(getApiBaseUrl() === "https://codesync-express.onrender.com", "Test 3 failed: missing protocol");

// Test 4: When env var is local development localhost
process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000";
assert(getApiBaseUrl() === "http://localhost:5000", "Test 4 failed: localhost");

// Test 5: When env var is empty string or undefined fallback
delete process.env.NEXT_PUBLIC_API_URL;
assert(getApiBaseUrl() === "http://localhost:5000", "Test 5 failed: fallback");

console.log("✅ All API client base URL resolution tests passed successfully!");
