import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AppHeader from "@/components/AppHeader";
import { useAdminRole } from "@/hooks/useMajorFeed";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { feedItemSchema, feedTypes } from "@/lib/majorFeed";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function AdminFeed() {
  const admin = useAdminRole();
  const { user } = useAuth();
  const client = useQueryClient();
  const [form, setForm] = useState({ title: "", type: "job", link: "", major: "All majors", date: "", description: "" });
  const [message, setMessage] = useState("");
  const samples = useQuery({ queryKey: ["admin-feed-samples", user?.id], enabled: admin.data === true, queryFn: async () => {
    const { data, error } = await supabase.from("feed_items").select("*").eq("is_sample", true);
    if (error) throw error;
    return data;
  }});
  const refresh = async () => { await Promise.all([client.invalidateQueries({ queryKey: ["major-feed"] }), client.invalidateQueries({ queryKey: ["admin-feed-samples"] }), client.invalidateQueries({ queryKey: ["feed-bookmarks"] })]); };
  const add = useMutation({ mutationFn: async () => {
    const parsed = feedItemSchema.parse({ ...form, deadline_or_date: form.date ? new Date(form.date).toISOString() : null });
    const { error } = await supabase.from("feed_items").insert({ ...parsed, posted_by: user!.id });
    if (error) throw error;
  }, onSuccess: async () => { setMessage("Feed item added."); setForm({ title: "", type: "job", link: "", major: "All majors", date: "", description: "" }); await refresh(); }, onError: error => setMessage(error instanceof Error ? error.message : "Couldn't add item. Try again.") });
  const remove = useMutation({ mutationFn: async (id: string) => {
    const { error } = await supabase.from("feed_items").delete().eq("id", id).eq("is_sample", true);
    if (error) throw error;
  }, onSuccess: refresh, onError: () => setMessage("Couldn't delete the sample. Try again.") });
  return <div className="min-h-screen bg-background"><AppHeader /><main className="mx-auto max-w-xl px-4 py-6"><section className="rounded-2xl border border-border p-5">
    <h1 className="text-2xl font-bold">Manage Feed</h1>
    {admin.isPending ? <p className="py-8">Checking admin access…</p> : admin.isError ? <p role="alert" className="py-8">Couldn't verify admin access. <button onClick={() => admin.refetch()} className="text-primary">Try again</button></p> : !admin.data ? <div className="py-8"><h2 className="font-semibold">Admin access required</h2><p className="mt-2 text-sm text-muted-foreground">Only administrators can manage feed items.</p><Link to="/feed" className="mt-4 inline-block text-primary">Back to Feed</Link></div> : <>
      <p className="mt-1 text-sm text-muted-foreground">Publish an opportunity for a major or all students.</p>
      <form onSubmit={event => { event.preventDefault(); setMessage(""); add.mutate(); }} className="mt-6 space-y-4">
        <div><Label htmlFor="feed-title">Title</Label><Input id="feed-title" required maxLength={200} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
        <div><Label htmlFor="feed-type">Type</Label><select id="feed-type" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{Object.entries(feedTypes).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></div>
        <div><Label htmlFor="feed-link">Link</Label><Input id="feed-link" required type="url" maxLength={2000} value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} /></div>
        <div><Label htmlFor="feed-major">Major</Label><Input id="feed-major" required maxLength={100} value={form.major} onChange={e => setForm({ ...form, major: e.target.value })} /><p className="mt-1 text-xs text-muted-foreground">Use the student's major name, or All majors.</p></div>
        <div><Label htmlFor="feed-date">Date or deadline (optional)</Label><Input id="feed-date" type="datetime-local" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
        <div><Label htmlFor="feed-description">Description (optional)</Label><Input id="feed-description" maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <Button type="submit" disabled={add.isPending} className="w-full shadow-none">{add.isPending ? "Adding…" : "Add feed item"}</Button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </form>
      <h2 className="mt-8 font-bold">Sample data</h2><p className="mt-1 text-xs text-muted-foreground">These examples are not real opportunities. Delete them when ready.</p>
      {samples.isPending ? <p className="py-4 text-sm">Loading samples…</p> : samples.isError ? <p role="alert">Couldn't load samples.</p> : <div className="mt-3 divide-y divide-border">{samples.data.map(item => <div key={item.id} className="flex items-center justify-between gap-3 py-3"><span className="text-sm">{item.title}</span><Button variant="outline" size="sm" disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete ${item.title}?`)) remove.mutate(item.id); }} className="shadow-none">Delete sample</Button></div>)}{!samples.data.length && <p className="text-sm text-muted-foreground">No sample items remain.</p>}</div>}
    </>}
  </section></main></div>;
}
