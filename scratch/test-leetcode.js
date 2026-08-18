async function testLeetCode() {
  const username = "neal_wu";
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://leetcode.com",
      },
      body: JSON.stringify({
        query: `
          query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              username
              githubUrl
              twitterUrl
              linkedinUrl
              profile {
                realName
                userAvatar
                ranking
                reputation
                aboutMe
              }
              submitStats {
                acSubmissionNum {
                  difficulty
                  count
                  submissions
                }
              }
              badges {
                id
                name
                icon
              }
              tagProblemCounts {
                advanced {
                  tagName
                  tagSlug
                  problemsSolved
                }
                intermediate {
                  tagName
                  tagSlug
                  problemsSolved
                }
                fundamental {
                  tagName
                  tagSlug
                  problemsSolved
                }
              }
              languageProblemCount {
                languageName
                problemsSolved
              }
            }
            recentSubmissionList(username: $username, limit: 10) {
              title
              titleSlug
              statusDisplay
              lang
              timestamp
            }
          }
        `,
        variables: { username },
      }),
    });

    const data = await res.json();
    console.log("LeetCode GraphQL Response:", JSON.stringify(data, null, 2).substring(0, 1500));
  } catch (err) {
    console.error("GraphQL Error:", err);
  }
}

testLeetCode();
