import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Newspaper } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import PostCard from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { courses, getCourse } from "@/data/mockData";
import { useSavedPosts } from "@/hooks/useSavedPosts";
import type { DbPost } from "@/hooks/usePosts";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export default function Feed() {
  const [posts, setPosts] = useState<DbPost[]>([]);
  const [replyCounts, setReplyCounts] = useState<Record<string, number>>({});
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const courseIds = useMemo(() => courses.map((course) => course.id), []);
  const { savedPostIds, toggleSavedPost } = useSavedPosts(posts);

  const loadFeed = async () => {
    setIsLoading(true);
    setError("");
    const { data, error: fetchError } = await supabase
      .from("posts")
      .select("*")
      .in("course_id", courseIds)
      .order("created_at", { ascending: false })
      .limit(60);

    if (fetchError) {
      setError("We couldn't load the feed. Please try again.");
      setIsLoading(false);
      return;
    }

    const feedPosts = (data as DbPost[]) || [];
    setPosts(feedPosts);

    if (feedPosts.length > 0) {
      const { data: replies } = await supabase
        .from("post_replies")
        .select("post_id")
        .in("post_id", feedPosts.map((post) => post.id));
      const counts: Record<string, number> = {};
      replies?.forEach((reply) => {
        counts[reply.post_id] = (counts[reply.post_id] || 0) + 1;
      });
      setReplyCounts(counts);
    } else {
      setReplyCounts({});
    }
    setIsLoading(false);
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("global-classnote-feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, (payload) => {
        const post = payload.new as DbPost;
        if (courseIds.includes(post.course_id)) {
          setPosts((current) => [post, ...current.filter((item) => item.id !== post.id)]);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "posts" }, (payload) => {
        const post = payload.new as DbPost;
        setPosts((current) => current.map((item) => (item.id === post.id ? post : item)));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "posts" }, (payload) => {
        setPosts((current) => current.filter((item) => item.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [courseIds]);

  const visiblePosts = selectedCourse === "all"
    ? posts
    : posts.filter((post) => post.course_id === selectedCourse);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Feed</h1>
          <p className="mt-1 text-sm text-muted-foreground">Recent discussions from your Fall 2026 classes.</p>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Filter feed by course">
          <Button
            type="button"
            size="sm"
            variant={selectedCourse === "all" ? "default" : "outline"}
            onClick={() => setSelectedCourse("all")}
            className="shrink-0 rounded-full"
          >
            All classes
          </Button>
          {courses.map((course) => (
            <Button
              key={course.id}
              type="button"
              size="sm"
              variant={selectedCourse === course.id ? "default" : "outline"}
              onClick={() => setSelectedCourse(course.id)}
              className={cn("shrink-0 rounded-full")}
            >
              {course.code}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">Loading your feed…</div>
        ) : error ? (
          <Card className="rounded-2xl">
            <CardContent className="py-10 text-center">
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button className="mt-4" onClick={() => void loadFeed()}>Try again</Button>
            </CardContent>
          </Card>
        ) : visiblePosts.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="flex flex-col items-center py-12 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Newspaper className="h-6 w-6" />
              </div>
              <h2 className="font-semibold">No discussions here yet</h2>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">Start a conversation from one of your courses.</p>
              <Button asChild className="mt-5 rounded-xl">
                <Link to="/dashboard">Go to my courses</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {visiblePosts.map((post) => (
              <article key={post.id}>
                <div className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-primary">
                  <MessageCircle className="h-3.5 w-3.5" />
                  {getCourse(post.course_id)?.code ?? post.course_id}
                </div>
                <PostCard
                  post={post}
                  courseId={post.course_id}
                  replyCount={replyCounts[post.id] || 0}
                  isSaved={savedPostIds.has(post.id)}
                  onToggleSave={toggleSavedPost}
                />
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
