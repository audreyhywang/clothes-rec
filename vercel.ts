import type { VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  framework: "nextjs",
  // Fetches fashion RSS feeds, summarizes new items with AI, stores digest
  // entries. Once a day (Hobby plan allows at most daily cron schedules).
  crons: [{ path: "/api/cron/fashion-news", schedule: "0 8 * * *" }],
};
