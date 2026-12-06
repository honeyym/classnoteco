import { describe, expect, it } from "vitest";
import { findCourseByCode, formatCompactTime, getHomePostStatus, getInitials } from "./homePosts";

describe("Home post presentation", () => {
  it("uses two initials for a named student", () => {
    expect(getInitials("Jamie L.")).toBe("JL");
  });

  it("shows anonymous fallback initials for an empty name", () => {
    expect(getInitials("")).toBe("?");
  });

  it("formats recent post times compactly", () => {
    const now = new Date("2026-12-06T12:00:00Z").getTime();
    expect(formatCompactTime("2026-12-06T10:00:00Z", now)).toBe("2h ago");
  });

  it("shows the reply count on a new question", () => {
    expect(getHomePostStatus({ link: null, best_answer_id: null }, 3)).toEqual({ label: "3 replies", tone: "replies" });
    expect(getHomePostStatus({ link: null, best_answer_id: null }, 1)).toEqual({ label: "1 reply", tone: "replies" });
  });

  it("shows Answered only when a best answer is selected", () => {
    expect(getHomePostStatus({ link: null, best_answer_id: "reply-1" }, 4)).toEqual({ label: "Answered ✓", tone: "answered" });
  });

  it("identifies shared links as resources", () => {
    expect(getHomePostStatus({ link: "https://example.com/notes", best_answer_id: null }, 2)).toEqual({ label: "Resource", tone: "resource" });
  });

  it("accepts a course code with or without a space", () => {
    expect(findCourseByCode("acct 311")?.id).toBe("acct311");
    expect(findCourseByCode("BUSN100")?.id).toBe("busn100");
    expect(findCourseByCode("UNKNOWN")).toBeUndefined();
  });
});
