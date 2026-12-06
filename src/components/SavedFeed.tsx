import FeedItemList from "@/components/FeedItemList";
import { useFeedBookmarks } from "@/hooks/useMajorFeed";

export default function SavedFeed() {
  const bookmarks = useFeedBookmarks();
  const items = bookmarks.data?.flatMap(row => row.feed_items ? [row.feed_items] : []) || [];
  return <section className="rounded-2xl border border-border px-5 py-4">
    <h2 className="font-bold">Saved feed items</h2>
    {bookmarks.isPending ? <p className="py-10 text-sm text-muted-foreground">Loading saved items…</p> : bookmarks.isError ? <div className="py-8"><p>Couldn't load saved items.</p><button onClick={() => bookmarks.refetch()} className="mt-2 text-primary">Try again</button></div> : items.length ? <FeedItemList items={items} bookmarks={bookmarks} /> : <p className="py-10 text-sm text-muted-foreground">No saved items yet. Tap a bookmark in Feed to keep an opportunity here.</p>}
  </section>;
}
