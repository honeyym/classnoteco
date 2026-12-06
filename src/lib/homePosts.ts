import { courses, type Course } from "@/data/mockData";
import type { DbPost } from "@/hooks/usePosts";

export type HomePostStatus = {
  label: string;
  tone: "replies" | "answered" | "resource";
};

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatCompactTime(value: string, now = Date.now()) {
  const elapsedSeconds = Math.max(0, Math.floor((now - new Date(value).getTime()) / 1000));
  if (elapsedSeconds < 60) return "now";
  const minutes = Math.floor(elapsedSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getHomePostStatus(post: Pick<DbPost, "link" | "best_answer_id">, replyCount: number): HomePostStatus {
  if (post.link) return { label: "Resource", tone: "resource" };
  if (post.best_answer_id) return { label: "Answered ✓", tone: "answered" };
  return { label: `${replyCount} ${replyCount === 1 ? "reply" : "replies"}`, tone: "replies" };
}

export function findCourseByCode(value: string): Course | undefined {
  const normalized = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return courses.find((course) => {
    const code = course.code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return normalized === code || normalized === course.id.toUpperCase();
  });
}
