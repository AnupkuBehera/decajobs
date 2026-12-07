import { describe, it, expect } from "vitest";
import { getBlogPostBySlug, getAllBlogPosts } from "./blog-data";

describe("blog-data daily update archival resolution", () => {
  it("resolves historical daily-update slugs like daily-update-2026-11-17 and daily-update-2026-11-19", () => {
    const nov17 = getBlogPostBySlug("daily-update-2026-11-17");
    expect(nov17).toBeDefined();
    expect(nov17?.slug).toBe("daily-update-2026-11-17");
    expect(nov17?.title).toContain("November 17, 2026");
    expect(nov17?.date).toBe("November 17, 2026");
    expect(nov17?.isDailyUpdate).toBe(true);

    const nov19 = getBlogPostBySlug("daily-update-2026-11-19");
    expect(nov19).toBeDefined();
    expect(nov19?.slug).toBe("daily-update-2026-11-19");
    expect(nov19?.title).toContain("November 19, 2026");
  });

  it("returns undefined for invalid calendar dates or unknown slugs", () => {
    expect(getBlogPostBySlug("daily-update-2026-02-30")).toBeUndefined();
    expect(getBlogPostBySlug("non-existent-blog-article-xyz")).toBeUndefined();
  });

  it("lists curated and recent posts in getAllBlogPosts", () => {
    expect(getAllBlogPosts().length).toBeGreaterThan(7);
  });
});
