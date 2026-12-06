import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Bell, Plus } from "lucide-react";
import CreatePost from "@/components/CreatePost";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { courses } from "@/data/mockData";
import { useEnrollments } from "@/hooks/useEnrollments";
import type { DbPost } from "@/hooks/usePosts";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  findCourseByCode,
  formatCompactTime,
  getHomePostStatus,
  getInitials,
  type HomePostStatus,
} from "@/lib/homePosts";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = [
  "bg-avatar-blue",
  "bg-avatar-lavender",
  "bg-avatar-peach",
  "bg-avatar-mint",
  "bg-avatar-rose",
];

const STATUS_STYLES: Record<HomePostStatus["tone"], string> = {
  replies: "bg-status-replies/10 text-status-replies",
  answered: "bg-status-answered/10 text-status-answered",
  resource: "bg-status-resource/10 text-status-resource",
};

function avatarColor(name: string) {
  const score = Array.from(name).reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return AVATAR_COLORS[score % AVATAR_COLORS.length];
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { enrolledCourseIds, isLoading: enrollmentsLoading, enroll } = useEnrollments();
  const [posts, setPosts] = useState<DbPost[]>([]);
  const [replyCounts, setReplyCounts] = useState<Record<string, number>>({});
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [postsLoading, setPostsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerCourse, setComposerCourse] = useState("");

  const joinedCourses = useMemo(
    () => courses.filter((course) => enrolledCourseIds.includes(course.id)),
    [enrolledCourseIds],
  );

  const postCourseId = joinedCourses.some((course) => course.id === composerCourse)
    ? composerCourse
    : joinedCourses[0]?.id ?? "";

  const loadHomePosts = useCallback(async () => {
    if (enrollmentsLoading) return;
    if (enrolledCourseIds.length === 0) {
      setPosts([]);
      setReplyCounts({});
      setPostsLoading(false);
      return;
    }

    setPostsLoading(true);
    setLoadError("");
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .in("course_id", enrolledCourseIds)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setLoadError("We couldn't load your course posts. Please try again.");
      setPostsLoading(false);
      return;
    }

    const homePosts = (data as DbPost[]) || [];
    setPosts(homePosts);

    if (homePosts.length === 0) {
      setReplyCounts({});
    } else {
      const { data: replies } = await supabase
        .from("post_replies")
        .select("post_id")
        .in("post_id", homePosts.map((post) => post.id));
      const counts: Record<string, number> = {};
      replies?.forEach((reply) => {
        counts[reply.post_id] = (counts[reply.post_id] || 0) + 1;
      });
      setReplyCounts(counts);
    }
    setPostsLoading(false);
  }, [enrolledCourseIds, enrollmentsLoading]);

  useEffect(() => {
    void loadHomePosts();
  }, [loadHomePosts]);

  useEffect(() => {
    if (enrollmentsLoading || enrolledCourseIds.length === 0) return;

    const channel = supabase
      .channel("home-course-posts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, (payload) => {
        const post = payload.new as DbPost;
        if (enrolledCourseIds.includes(post.course_id)) {
          setPosts((current) => [post, ...current.filter((item) => item.id !== post.id)]);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "posts" }, (payload) => {
        const post = payload.new as DbPost;
        setPosts((current) => current.map((item) => item.id === post.id ? post : item));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "posts" }, (payload) => {
        setPosts((current) => current.filter((item) => item.id !== payload.old.id));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "post_replies" }, (payload) => {
        const postId = payload.new.post_id as string;
        setReplyCounts((current) => ({ ...current, [postId]: (current[postId] || 0) + 1 }));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "post_replies" }, (payload) => {
        const postId = payload.old.post_id as string;
        setReplyCounts((current) => ({ ...current, [postId]: Math.max(0, (current[postId] || 0) - 1) }));
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [enrolledCourseIds, enrollmentsLoading]);

  const visiblePosts = selectedCourse === "all"
    ? posts
    : posts.filter((post) => post.course_id === selectedCourse);

  const openJoinDialog = () => {
    setJoinCode("");
    setJoinError("");
    setJoinOpen(true);
  };

  const handleJoin = async (event: FormEvent) => {
    event.preventDefault();
    const course = findCourseByCode(joinCode);
    if (!course) {
      setJoinError("Enter a valid course code, such as ACCT 311.");
      return;
    }
    if (enrolledCourseIds.includes(course.id)) {
      setJoinError(`You're already enrolled in ${course.code}.`);
      return;
    }

    setIsJoining(true);
    setJoinError("");
    const { error } = await enroll(course.id);
    setIsJoining(false);
    if (error) {
      setJoinError("We couldn't add that course. Please try again.");
      return;
    }

    toast({ title: `Joined ${course.code}`, description: "The course is now included in your Home feed." });
    setSelectedCourse(course.id);
    setJoinOpen(false);
  };

  const handleCreatePost = async (content: string, isAnonymous: boolean, link?: string) => {
    if (!user || !postCourseId) return { error: new Error("Choose a course before posting.") };
    const { error } = await supabase.from("posts").insert({
      course_id: postCourseId,
      user_id: user.id,
      author_name: user.name.slice(0, 100),
      is_anonymous: isAnonymous,
      content: content.slice(0, 5000),
      link: link || null,
    });

    if (!error) {
      setComposerOpen(false);
      await loadHomePosts();
    }
    return { error };
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-xl px-3 py-3 sm:py-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-background">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h1 className="font-sans text-2xl font-bold tracking-tight">ClassNote</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">Your courses</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              className="rounded-full"
              onClick={() => toast({ title: "You're all caught up", description: "No new notifications." })}
            >
              <Bell className="h-5 w-5" />
            </Button>
          </header>

          <div className="border-b border-border px-4 py-4">
            <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter Home posts by course">
              <button
                type="button"
                aria-pressed={selectedCourse === "all"}
                onClick={() => setSelectedCourse("all")}
                className={cn(
                  "shrink-0 rounded-xl border bg-background px-4 py-2.5 text-sm font-medium focus-ring",
                  selectedCourse === "all" ? "border-foreground" : "border-border",
                )}
              >
                All courses
              </button>
              {joinedCourses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  aria-pressed={selectedCourse === course.id}
                  onClick={() => setSelectedCourse(course.id)}
                  className={cn(
                    "shrink-0 rounded-xl border bg-background px-4 py-2.5 text-sm font-medium focus-ring",
                    selectedCourse === course.id ? "border-foreground" : "border-border",
                  )}
                >
                  {course.code}
                </button>
              ))}
              <button
                type="button"
                onClick={openJoinDialog}
                className="shrink-0 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium focus-ring"
              >
                + Join
              </button>
            </div>
          </div>

          {enrollmentsLoading || postsLoading ? (
            <div className="px-5 py-16 text-center text-sm text-muted-foreground">Loading your posts…</div>
          ) : loadError ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button variant="outline" className="mt-4" onClick={() => void loadHomePosts()}>Try again</Button>
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h2 className="font-sans text-base font-semibold">No posts yet</h2>
              <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
                Start the first conversation in {selectedCourse === "all" ? "your courses" : joinedCourses.find((course) => course.id === selectedCourse)?.code}.
              </p>
              <Button className="mt-5" onClick={() => setComposerOpen(true)} disabled={!postCourseId}>
                <Plus className="mr-2 h-4 w-4" /> Create a post
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {visiblePosts.map((post) => {
                const course = courses.find((item) => item.id === post.course_id);
                const displayName = post.is_anonymous ? "Anonymous" : post.author_name;
                const status = getHomePostStatus(post, replyCounts[post.id] || 0);
                return (
                  <Link
                    key={post.id}
                    to={`/course/${post.course_id}/post/${post.id}`}
                    className="block px-4 py-5 transition-colors hover:bg-muted/30 focus-ring sm:px-5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-foreground",
                          post.is_anonymous ? "bg-muted text-muted-foreground" : avatarColor(post.author_name),
                        )}
                        aria-hidden="true"
                      >
                        {post.is_anonymous ? "?" : getInitials(post.author_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{displayName}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {course?.code ?? post.course_id} · {formatCompactTime(post.created_at)}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                            {post.is_anonymous ? "anon" : "named"}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">{post.content}</p>
                        <span className={cn("mt-2 inline-flex rounded-md px-2 py-1 text-[11px] font-medium", STATUS_STYLES[status.tone])}>
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {postCourseId && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 mx-auto flex max-w-xl justify-end px-5">
          <Button
            type="button"
            size="icon"
            aria-label="Create a post"
            className="pointer-events-auto h-12 w-12 rounded-full"
            onClick={() => setComposerOpen(true)}
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      )}

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="max-w-sm rounded-3xl shadow-none">
          <DialogHeader>
            <DialogTitle>Join a course</DialogTitle>
            <DialogDescription>Enter the course code shared by your school or instructor.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJoin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="course-code">Course code</Label>
              <Input
                id="course-code"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value)}
                placeholder="e.g. ACCT 311"
                autoComplete="off"
                maxLength={50}
                aria-describedby={joinError ? "join-error" : undefined}
              />
              {joinError && <p id="join-error" role="alert" className="text-sm text-destructive">{joinError}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isJoining || !joinCode.trim()}>
              {isJoining ? "Joining…" : "Join course"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="max-w-lg rounded-3xl shadow-none">
          <DialogHeader>
            <DialogTitle>Create a post</DialogTitle>
            <DialogDescription>Ask a question or share something useful with your class.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="post-course">Course</Label>
            <Select value={postCourseId} onValueChange={setComposerCourse}>
              <SelectTrigger id="post-course" aria-label="Post course">
                <SelectValue placeholder="Choose a course" />
              </SelectTrigger>
              <SelectContent>
                {joinedCourses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>{course.code} — {course.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {postCourseId && <CreatePost courseId={postCourseId} onPost={handleCreatePost} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
