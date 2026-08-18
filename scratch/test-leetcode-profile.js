async function testLeetcodeQuery() {
  const query = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          realName
          aboutMe
          websites
          company
          school
          skillTags
        }
      }
    }
  `;
  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    },
    body: JSON.stringify({ query, variables: { username: "leetcode" } })
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

testLeetcodeQuery();
