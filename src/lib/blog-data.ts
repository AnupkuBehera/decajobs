import { BlogPost } from "./blog/types";
import { RESUME_ARTICLES } from "./blog/resume-articles";
import { INTERVIEW_ARTICLES } from "./blog/interview-articles";
import { SALARY_ARTICLES } from "./blog/salary-articles";
import { CAREER_GROWTH_ARTICLES } from "./blog/career-growth-articles";
import { NETWORKING_ARTICLES } from "./blog/networking-articles";
import { DAILY_UPDATES_ARTICLES, buildDailyUpdateForDate } from "./blog/daily-updates";

export type { BlogPost } from "./blog/types";
export { DAILY_UPDATES_ARTICLES } from "./blog/daily-updates";

export const BLOG_ARTICLES: Record<string, BlogPost> = {
  ...DAILY_UPDATES_ARTICLES,
  ...RESUME_ARTICLES,
  ...INTERVIEW_ARTICLES,
  ...SALARY_ARTICLES,
  ...CAREER_GROWTH_ARTICLES,
  ...NETWORKING_ARTICLES,
};

export function getAllBlogPosts(): BlogPost[] {
  return Object.values(BLOG_ARTICLES).sort(
    (a, b) => new Date(b.dateISO).getTime() - new Date(a.dateISO).getTime()
  );
}

export function getDailyUpdates(): BlogPost[] {
  return getAllBlogPosts().filter((p) => p.category === "Daily Updates");
}

export function getLatestDailyUpdate(): BlogPost | undefined {
  return getDailyUpdates()[0];
}

export function getDeepDiveGuides(): BlogPost[] {
  return getAllBlogPosts().filter((p) => p.category !== "Daily Updates");
}

/**
 * Retrieve any blog post by slug, including historical daily-update-YYYY-MM-DD archives.
 */
export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  if (BLOG_ARTICLES[slug]) {
    return BLOG_ARTICLES[slug];
  }

  const match = slug.match(/^daily-update-(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const dateObj = new Date(Date.UTC(year, month, day, 12, 0, 0));
    if (
      !isNaN(dateObj.getTime()) &&
      dateObj.getUTCFullYear() === year &&
      dateObj.getUTCMonth() === month &&
      dateObj.getUTCDate() === day
    ) {
      return buildDailyUpdateForDate(dateObj);
    }
  }

  return undefined;
}
