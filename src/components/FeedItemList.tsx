import { Bookmark } from "lucide-react";
import { FeedItem, feedDateLabel } from "@/lib/majorFeed";
import { useFeedBookmarks } from "@/hooks/useMajorFeed";

export default function FeedItemList({ items, bookmarks }: { items: FeedItem[]; bookmarks: ReturnType<typeof useFeedBookmarks> }) {
  return <div className="divide-y divide-border">
    {items.map(item => <article key={item.id} className="flex items-center gap-3 py-4">
      <a href={item.link} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-primary">
        <h2 className="break-words text-sm font-bold leading-6">{item.title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{feedDateLabel(item)}{item.is_sample && <span> · Sample data</span>}</p>
      </a>
      <button type="button" aria-label={`${bookmarks.ids.has(item.id) ? "Unsave" : "Save"} ${item.title}`} aria-pressed={bookmarks.ids.has(item.id)} disabled={bookmarks.isSaving || bookmarks.isPending || bookmarks.isError} onClick={() => bookmarks.toggle(item.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-primary focus-visible:outline focus-visible:outline-primary disabled:opacity-40">
        <Bookmark className="h-5 w-5" fill={bookmarks.ids.has(item.id) ? "currentColor" : "none"} />
      </button>
    </article>)}
  </div>;
}
