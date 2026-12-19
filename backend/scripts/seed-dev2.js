import { readData, updateData } from "../src/utils/db.js";
import { installDemoPhoto } from "./demo-media.js";

if (process.env.NODE_ENV === "production") throw new Error("Demo seed is not permitted in production.");

const users = (await readData("users.json")).filter((user) => /^demo\.(user|recruiter)\d+@example\.invalid$/.test(user.email));
if (!users.length) throw new Error("Run npm run seed:dev3 before seeding posts.");

const texts = [
  "Our accessibility review caught focus states missing from the dashboard. We added keyboard walkthroughs to the release checklist. #accessibility",
  "I finished the first version of my React portfolio today. Writing down why I chose each component helped me explain the project. #react",
  "The team moved our job alerts to a weekly digest. Early feedback says the new schedule feels easier to manage. #product",
  "A small CSS grid change made our pricing page easier to read on narrow screens. I tested it at 375 pixels before opening the PR. #frontend",
  "Today I learned how connection pooling affects the latency of an API under load. The improvement was clearest in the slowest requests. #backend",
  "For our next hiring round, interviewers will use the same rubric and record evidence for each score. #hiring",
  "We held a design critique this morning. Asking everyone to try the search flow produced better feedback than showing a static mockup. #design",
  "I'm preparing a short workshop on handling empty and loading states with React. #react",
  "We cut down the build time by checking which shared dependencies were bundled twice. #javascript",
  "A new teammate walked through our setup guide and spotted two missing commands. We fixed both while the context was fresh. #engineering",
  "We found that confirmation dialogs worked best when the action was named directly. We now use Delete post on the relevant button. #design",
  "Code review went much faster after we added reproduction steps and a screenshot to the pull request. #git",
  "I'm comparing WebSocket reconnection behavior across mobile networks for our chat feature. #backend",
  "We added tests for application submission when the connection drops and the form gets retried. #testing",
  "Our study group finished a prototype connecting profiles, a feed, and job listings. We are testing it with three accounts before the demo. #frontend",
];

const photos = [
  "team-review", "product-team", "coding-workspace", "code-review", "design-workshop", "team-planning",
  "portfolio-workspace", "responsive-layout", "api-performance", "workshop-prep", "build-tools",
  "onboarding-checklist", "interaction-design", "realtime-development", "application-testing",
];
const imageUrls = await Promise.all(photos.map((photo, index) => installDemoPhoto(photo, 101 + index)));
const previousPhotoOrder = [0, 2, 1, 3, 2, 5, 4, 4, 3, 5, 1, 3, 2, 0, 4];
const photoOrder = [0, 6, 1, 7, 8, 5, 4, 9, 10, 11, 12, 3, 13, 14, 2];
const demoAuthors = new Set(users.map((user) => user.id));

await updateData("posts.json", (posts) => {
  for (const [index, text] of texts.entries()) {
    const id = `demo-feed-${index + 1}`;
    const imageUrl = imageUrls[photoOrder[index]];
    const existing = posts.find((post) => post.id === id);
    if (existing) {
      const previousDemoImage = imageUrls[previousPhotoOrder[index]];
      const usesDemoImage = !existing.imageUrl || existing.imageUrl === previousDemoImage;
      if (usesDemoImage && !existing.poll && !existing.repostId && existing.text === text && demoAuthors.has(existing.authorId)) {
        existing.imageUrl = imageUrl;
      }
      continue;
    }
    posts.push({
      id, authorId: users[index % users.length].id, text, imageUrl,
      hashtags: [...text.matchAll(/#(\w+)/g)].map((match) => match[1]),
      createdAt: new Date(Date.now() - index * 3600000).toISOString(),
    });
  }
});

console.log("Dev 2 demo seed ready: 15 posts.");
