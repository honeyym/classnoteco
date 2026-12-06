# Project implementation rules

- Persist optional academic profile fields in `public.profiles` and validate them in `src/schemas/profile.ts`; use nullable values for blanks so existing profiles remain compatible.
- Home course chips link directly to `/course/:courseId`, retaining the course page's enrollment checks and full set of tabs; keep post links directed to their threads.
- Major opportunities use `feed_items`, `saved_feed_items`, and protected `user_roles`; enforce admin writes and owner bookmarks with RLS, never client metadata.
- Major Feed queries and bookmark mutations use TanStack Query; share compact rows between Feed and Profile Saved, with URL-based type/tab selection.
- Keep saved opportunities readable after a major change, but explicitly filter the Feed to the current major and All majors.
