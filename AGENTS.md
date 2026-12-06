# Project implementation rules

- Persist optional academic profile fields in `public.profiles` and validate them in `src/schemas/profile.ts`; use nullable values for blanks so existing profiles remain compatible.
- Home course chips link directly to `/course/:courseId`, retaining the course page's enrollment checks and full set of tabs; keep post links directed to their threads.