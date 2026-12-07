import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./jobicy", () => ({
  fetchJobicyJobs: vi.fn(),
}));

vi.mock("./himalayas", () => ({
  fetchHimalayasJobs: vi.fn(),
}));

import { fetchFastCuratedJobs } from "./index";
import { fetchJobicyJobs } from "./jobicy";
import { fetchHimalayasJobs } from "./himalayas";

describe("fetchFastCuratedJobs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("strips leading seniority modifiers and falls back to 'developer' when fewer than 10 jobs match", async () => {
    (fetchJobicyJobs as any).mockImplementation(async (q: string) => {
      if (q === "developer") {
        return Array.from({ length: 12 }, (_, i) => ({
          id: `jobicy_dev_${i}`,
          title: `Developer ${i}`,
          company: `DevCo ${i}`,
          description: "Remote role",
          location: "Remote",
          applicationLink: `https://example.com/${i}`,
          postedAt: new Date().toISOString(),
          source: "jobicy",
        }));
      }
      return [
        {
          id: "jobicy_niche_1",
          title: "Backend Architect",
          company: "NicheCo",
          description: "Remote role",
          location: "Remote",
          applicationLink: "https://example.com/niche",
          postedAt: new Date().toISOString(),
          source: "jobicy",
        },
      ];
    });

    (fetchHimalayasJobs as any).mockResolvedValue([]);

    const jobs = await fetchFastCuratedJobs("Senior Backend Architect");

    expect(fetchJobicyJobs).toHaveBeenCalledWith("Backend Architect", undefined, 25);
    expect(fetchJobicyJobs).toHaveBeenCalledWith("developer", undefined, 20);
    expect(jobs.length).toBeGreaterThanOrEqual(10);
  });
});
