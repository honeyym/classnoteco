import { Link, useSearchParams } from "react-router-dom";
import { Newspaper } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import FeedItemList from "@/components/FeedItemList";
import { useAdminRole, useFeedBookmarks, useMajorFeed } from "@/hooks/useMajorFeed";
import { FeedFilter, feedTypes, selectFeedItems } from "@/lib/majorFeed";
import { cn } from "@/lib/utils";

export default function Feed() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("type") || "all";
  const filter: FeedFilter = raw in feedTypes ? raw as FeedFilter : "all";
  const feed = useMajorFeed();
  const bookmarks = useFeedBookmarks();
  const admin = useAdminRole();
  const items = selectFeedItems(feed.data?.items || [], feed.data?.major || "", filter);
  return <div className="min-h-screen bg-background">
    <AppHeader />
    <main className="mx-auto max-w-xl px-4 py-6">
      <section className="rounded-2xl border border-border bg-background px-4 py-5 sm:px-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div><h1 className="text-2xl font-bold tracking-tight">Feed</h1><p className="mt-1 text-sm text-muted-foreground">{feed.data?.major ? `For ${feed.data.major} students` : "Opportunities for all majors"}</p></div>
          {admin.data && <Link to="/admin/feed" className="text-sm font-medium text-primary">Manage feed</Link>}
        </div>
        <div className="mb-2 flex gap-2 overflow-x-auto pb-2" aria-label="Filter feed by type">
          {([ ["all", "All"], ...Object.entries(feedTypes)] as [FeedFilter, string][]).map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setParams(previous => { const next = new URLSearchParams(previous); if (key === "all") next.delete("type"); else next.set("type", key); return next; })} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium", filter === key ? "border-primary bg-primary/5 text-primary" : "border-border")}>{label}</button>)}
        </div>
        {feed.isPending ? <p className="py-12 text-center text-sm text-muted-foreground">Loading your feed…</p> : feed.isError ? <div className="py-10 text-center"><p>We couldn't load your feed.</p><button onClick={() => feed.refetch()} className="mt-3 text-primary">Try again</button></div> : <>
          {!feed.data.major && <p className="my-3 text-xs text-muted-foreground"><Link to="/profile" className="text-primary underline">Add your major in Profile</Link> to see opportunities for your field.</p>}
          {items.length ? <FeedItemList items={items} bookmarks={bookmarks} /> : <div className="py-12 text-center"><Newspaper className="mx-auto mb-3 h-6 w-6 text-primary" /><p className="text-sm text-muted-foreground">No items here yet. Check back soon.</p></div>}
          {bookmarks.isError && <p role="alert" className="text-sm text-destructive">Saved items couldn't load. <button onClick={() => bookmarks.refetch()} className="underline">Try again</button></p>}
        </>}
      </section>
    </main>
  </div>;
}
