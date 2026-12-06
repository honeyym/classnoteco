import { describe, expect, it } from "vitest";
import { FeedItem, feedItemSchema, selectFeedItems } from "./majorFeed";
const now = Date.parse("2026-12-06T12:00:00Z");
const item = (id: string, patch: Partial<FeedItem> = {}): FeedItem => ({ id, title: id, type: "job", link: "https://example.com", description: "", major: "Accounting", deadline_or_date: null, posted_by: null, created_at: "2026-12-06T10:00:00Z", is_sample: false, ...patch });
describe("major feed rules", () => {
  it("shows matching major and all majors, not other majors", () => {
    expect(selectFeedItems([item("a"), item("b", { major: "All majors" }), item("c", { major: "Finance" })], " accounting ", "all", now).map(i => i.id)).toEqual(["a", "b"]);
  });
  it("shows only all-major items when the student has no major", () => {
    expect(selectFeedItems([item("a"), item("b", { major: "All majors" })], "", "all", now).map(i => i.id)).toEqual(["b"]);
  });
  it("All sorts newest first", () => {
    expect(selectFeedItems([item("old", { created_at: "2026-12-04T12:00:00Z", deadline_or_date: "2026-12-07T12:00:00Z" }), item("new")], "Accounting", "all", now).map(i => i.id)).toEqual(["new", "old"]);
  });
  for (const type of ["job", "event"] as const) {
    it(`${type} prioritizes nearest upcoming deadline, leaving expired and undated items newest first`, () => {
      expect(selectFeedItems([item("later", { type, deadline_or_date: "2026-12-12T12:00:00Z" }), item("expired", { type, deadline_or_date: "2026-12-01T12:00:00Z" }), item("soon", { type, created_at: "2026-12-01T00:00:00Z", deadline_or_date: "2026-12-07T12:00:00Z" }), item("undated", { type, created_at: "2026-12-05T00:00:00Z" })], "Accounting", type, now).map(i => i.id)).toEqual(["soon", "later", "expired", "undated"]);
    });
  }
  for (const type of ["job", "event", "news", "club"] as const) {
    it(`filters ${type} only`, () => {
      expect(selectFeedItems([item("a", { type }), item("b", { type: type === "job" ? "news" : "job" })], "Accounting", type, now).map(i => i.id)).toEqual(["a"]);
    });
  }
  it("rejects unsafe external links", () => {
    expect(feedItemSchema.safeParse(item("a", { link: "javascript:alert(1)" })).success).toBe(false);
    expect(feedItemSchema.safeParse(item("a")).success).toBe(true);
  });
});
