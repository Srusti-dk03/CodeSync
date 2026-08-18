# CodeSync — Social Coding & Accountability Platform

> **Don't just solve it. Prove you understand it.**

CodeSync is a production-oriented social coding platform built around LeetCode problem solving, private team accountability, structured challenges, automated milestone badges, and AI-powered solution verification.

---

## Key Features & Product Matrix

### 🔐 1. Foundation & Authentication
- Next.js (App Router, Server & Client Components) with React & TypeScript.
- Clerk authentication with protected app boundaries (`/app/*`) supporting email, Google OAuth, and GitHub OAuth logins.
- Production Express backend server with Clerk JWT middleware verification and MongoDB Atlas caching.

### 📊 2. LeetCode Integration & Personal Dashboard
- Direct GraphQL public profile synchronization (problems solved, Easy/Medium/Hard counts, ranking, topic/language distribution, recent submissions).
- Data preservation guarantee: synchronization failures never wipe pre-existing user data.

### 👥 3. Private Teams & Leaderboards
- Private teams with unique 10-character invite codes (`CSYNC7K4P2`) and owner controls.
- Global and team-specific rankings by problems solved, streak, points, or verification rate.

### 🏆 4. Structured Challenges & Automated Badges
- Challenge types (`STREAK`, `PROBLEM_SOLVING`, `TOPIC`, `DIFFICULTY`, `TEAM`) with server-calculated progress.
- Idempotent milestone recognition (*First Blood, Century Club, 7-Day Warrior, Challenge Accepted, Challenge Champion*).

### 🔔 5. System Activity & Notifications
- System-generated activity feeds and header notification bell dropdown with real-time unread counts.

### 🧠 6. Understanding Check & Prove Your Solution (Gemini & Judge0)
- **Understanding Check**: Server-side Google Gemini API generates 2–5 contextual questions specific to the user's solution and evaluates answers across `concept`, `approach`, `complexity`, and `edgeCase` categories.
- **Prove Your Solution**: Gemini generates a concrete code modification task. User edits code in editor and executes test verification via isolated **Judge0** containers (C++, Java, Python).
- **Execution Boundary**: Untrusted user code is **never** executed locally on the Node.js server.

### 📈 7. Mastery Score, Practice Analytics & AI Insights
- **Deterministic Mastery Engine**: Server-calculated score (`Understanding 35% + Verification 30% + Difficulty 15% + Consistency 10% + Challenge 10%`) with cold-start threshold protection (< 3 verifications).
- **Practice Analytics**: Detailed breakdown of solved volume, difficulty split, top topic practice bars, and verification success rates.
- **Cached AI Insights**: Gemini evaluates normalized JSON metrics to produce qualitative summaries, strengths, weak areas, and actionable recommendations. Insights are cached in MongoDB (`AIInsight`) with manual refresh options.

---

## Tech Stack & Architecture Flow

```text
                    INTERNET
                       │
             ┌─────────┴─────────┐
             │                   │
             ▼                   ▼
          Vercel              Render / Railway
        Next.js              Express Backend
             │                   │
             │                   ├──── MongoDB Atlas
             │                   ├──── Google Gemini API
             │                   └──── Judge0 API
             │
             └──── Clerk Authentication
```

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Clerk Express Middleware, Rate Limiter
- **Database**: MongoDB Atlas via Mongoose
- **Authentication**: Clerk Identity Management
- **AI Intelligence**: Google Gemini API (`gemini-2.0-flash`)
- **Code Execution**: Judge0 API (Isolated Container Environment)

---

## Environment Variables

Create `.env.local` (or configure in deployment settings):

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/app
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/app

# MongoDB Atlas Database Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/codesync

# Express Backend Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000

# Google Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash

# Judge0 Isolated Execution API Configuration
JUDGE0_API_KEY=your_judge0_rapidapi_key
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
```

---

## Getting Started Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start Express Backend**:
   ```bash
   npm run server
   ```

3. **Start Next.js Frontend**:
   ```bash
   npm run dev
   ```

4. **Verify Production Build**:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
