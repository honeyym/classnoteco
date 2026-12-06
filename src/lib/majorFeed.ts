import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type FeedItem = Tables<"feed_items">;
export const feedTypes = { job: "Jobs", event: "Events", news: "News", club: "Clubs" } as const;
export type FeedFilter = "all" | keyof typeof feedTypes;
const normalize = (value: string) => value.trim().toLowerCase();
export function selectFeedItems(items: FeedItem[], major: string, filter: FeedFilter, now = Date.now()) {
  return items.filter(item => (normalize(item.major) === "all majors" || (!!major.trim() && normalize(item.major) === normalize(major))) && (filter === "all" || item.type === filter))
    .sort((a, b) => {
      if (filter === "job" || filter === "event") {
        const upcoming = (item: FeedItem) => item.deadline_or_date && Date.parse(item.deadline_or_date) >= now ? Date.parse(item.deadline_or_date) : Infinity;
        const difference = upcoming(a) - upcoming(b);
        if (difference && !Number.isNaN(difference)) return difference;
      }
      return Date.parse(b.created_at) - Date.parse(a.created_at) || a.id.localeCompare(b.id);
    });
}
export function feedDateLabel(item: FeedItem, now = Date.now()) {
  const type = feedTypes[item.type as keyof typeof feedTypes];
  if (!item.deadline_or_date) return type;
  const date = new Date(item.deadline_or_date);
  if (item.type === "job") {
    const days = Math.ceil((date.getTime() - now) / 86400000);
    return `${type} · ${days < 0 ? "Closed" : days === 0 ? "closes today" : `closes in ${days} ${days === 1 ? "day" : "days"}`}`;
  }
  return `${type} · ${date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
export const feedItemSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(200),
  type: z.enum(["job", "event", "news", "club"]),
  link: z.string().trim().url("Enter a valid link").max(2000).refine(value => /^https?:\/\/\S+$/.test(value), "Use an http or https link"),
  major: z.string().trim().min(1, "Enter a major or All majors").max(100),
  description: z.string().trim().max(2000),
  deadline_or_date: z.string().nullable().refine(value => !value || Number.isFinite(Date.parse(value)), "Enter a valid date"),
});
