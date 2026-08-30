import handler from "../src/pages/api/[[...all]]";
import { getApiBaseUrl } from "../src/lib/api/client";
import { EventEmitter } from "events";

function createMockReqRes(method: string, url: string, headers: Record<string, string> = {}, body: any = null) {
  const req = new EventEmitter() as any;
  req.method = method;
  req.url = url;
  req.socket = { remoteAddress: "127.0.0.1" };
  req.connection = { remoteAddress: "127.0.0.1" };
  req.headers = {
    "content-type": "application/json",
    host: "localhost:3000",
    ...headers,
  };

  const res = new EventEmitter() as any;
  res.statusCode = 200;
  res.headers = {};
  res._data = "";

  res.setHeader = (key: string, val: string) => {
    res.headers[key.toLowerCase()] = val;
  };
  res.getHeader = (key: string) => res.headers[key.toLowerCase()];
  res.status = (code: number) => {
    res.statusCode = code;
    return res;
  };
  res.writeHead = (code: number, headersObj?: any) => {
    res.statusCode = code;
    if (headersObj) Object.assign(res.headers, headersObj);
    return res;
  };
  res.json = (data: any) => {
    res.setHeader("content-type", "application/json");
    res._data = JSON.stringify(data);
    res.end(res._data);
    return res;
  };
  res.send = (data: any) => {
    res._data = typeof data === "string" ? data : JSON.stringify(data);
    res.end(res._data);
    return res;
  };
  res.end = (chunk?: any) => {
    if (chunk) res._data = chunk;
    res.emit("finish");
    return res;
  };

  return { req, res };
}

async function runTests() {
  console.log("🚀 Testing Unified Express Vercel API Bridge...");

  // Test 1: GET /api/health
  await new Promise<void>((resolve, reject) => {
    const { req, res } = createMockReqRes("GET", "/api/health");
    res.on("finish", () => {
      try {
        const json = JSON.parse(res._data);
        if (res.statusCode === 200 && json.status === "ok") {
          console.log("✅ 1. GET /api/health returned status 200 ok:", json);
          resolve();
        } else {
          reject(new Error(`Test 1 failed: status ${res.statusCode}, data: ${res._data}`));
        }
      } catch (e) {
        reject(e);
      }
    });
    handler(req, res);
  });

  // Test 2: GET /health
  await new Promise<void>((resolve, reject) => {
    const { req, res } = createMockReqRes("GET", "/health");
    res.on("finish", () => {
      try {
        const json = JSON.parse(res._data);
        if (res.statusCode === 200 && json.status === "ok") {
          console.log("✅ 2. GET /health returned status 200 ok:", json);
          resolve();
        } else {
          reject(new Error(`Test 2 failed: status ${res.statusCode}, data: ${res._data}`));
        }
      } catch (e) {
        reject(e);
      }
    });
    handler(req, res);
  });

  // Test 3: GET /api/leaderboard/global without Auth -> should return 401
  await new Promise<void>((resolve, reject) => {
    const { req, res } = createMockReqRes("GET", "/api/leaderboard/global?metric=problemsSolved");
    res.on("finish", () => {
      try {
        const json = JSON.parse(res._data);
        if (res.statusCode === 401) {
          console.log("✅ 3. GET /api/leaderboard/global without auth correctly rejected with 401 Unauthorized:", json);
          resolve();
        } else {
          reject(new Error(`Test 3 failed: expected 401, got status ${res.statusCode}, data: ${res._data}`));
        }
      } catch (e) {
        reject(e);
      }
    });
    handler(req, res);
  });

  // Test 4: GET /api/teams/public without Auth -> should return 401
  await new Promise<void>((resolve, reject) => {
    const { req, res } = createMockReqRes("GET", "/api/teams/public");
    res.on("finish", () => {
      try {
        const json = JSON.parse(res._data);
        if (res.statusCode === 401) {
          console.log("✅ 4. GET /api/teams/public without auth correctly rejected with 401 Unauthorized:", json);
          resolve();
        } else {
          reject(new Error(`Test 4 failed: expected 401, got status ${res.statusCode}, data: ${res._data}`));
        }
      } catch (e) {
        reject(e);
      }
    });
    handler(req, res);
  });

  // Test 5: GET /api/dashboard without Auth -> should return 401 Unauthorized
  await new Promise<void>((resolve, reject) => {
    const { req, res } = createMockReqRes("GET", "/api/dashboard");
    res.on("finish", () => {
      try {
        const json = JSON.parse(res._data);
        if (res.statusCode === 401) {
          console.log("✅ 5. GET /api/dashboard without auth correctly rejected with 401 Unauthorized:", json);
          resolve();
        } else {
          reject(new Error(`Test 5 failed: expected 401, got ${res.statusCode}, data: ${res._data}`));
        }
      } catch (e) {
        reject(e);
      }
    });
    handler(req, res);
  });

  // Test 6: getApiBaseUrl() behavior
  // Case A: Browser environment without custom URL -> returns ""
  (global as any).window = {};
  delete process.env.NEXT_PUBLIC_API_URL;
  if (getApiBaseUrl() !== "") {
    throw new Error(`Test 6A failed: expected "", got "${getApiBaseUrl()}"`);
  }
  console.log("✅ 6A. Browser runtime defaults to same-origin relative URL (\"\")");

  // Case B: Custom override provided
  process.env.NEXT_PUBLIC_API_URL = "https://custom-api.com";
  if (getApiBaseUrl() !== "https://custom-api.com") {
    throw new Error(`Test 6B failed: expected "https://custom-api.com", got "${getApiBaseUrl()}"`);
  }
  console.log("✅ 6B. Custom NEXT_PUBLIC_API_URL override respected when explicitly set");

  delete (global as any).window;
  delete process.env.NEXT_PUBLIC_API_URL;

  console.log("🎉 All Vercel Express integration tests passed successfully!");
}

runTests().catch((err) => {
  console.error("Integration test error:", err);
  process.exit(1);
});
