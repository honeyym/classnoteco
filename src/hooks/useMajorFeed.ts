import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export function useAdminRole() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["admin-role", user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
    if (error) throw error;
    return data;
  }});
}
export function useMajorFeed() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["major-feed", user?.id], enabled: !!user, queryFn: async () => {
    const [profile, items] = await Promise.all([
      supabase.from("profiles").select("major").eq("id", user!.id).maybeSingle(),
      supabase.from("feed_items").select("*").order("created_at", { ascending: false }),
    ]);
    if (profile.error) throw profile.error;
    if (items.error) throw items.error;
    return { major: profile.data?.major || "", items: items.data };
  }});
}
export function useFeedBookmarks() {
  const { user } = useAuth();
  const client = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["feed-bookmarks", user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from("saved_feed_items").select("feed_item_id, feed_items(*)").eq("user_id", user!.id).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }});
  const ids = new Set(query.data?.map(row => row.feed_item_id));
  const mutation = useMutation({ mutationFn: async (id: string) => {
    if (!user) throw new Error("Sign in to save items");
    const result = ids.has(id)
      ? await supabase.from("saved_feed_items").delete().eq("user_id", user.id).eq("feed_item_id", id)
      : await supabase.from("saved_feed_items").insert({ user_id: user.id, feed_item_id: id });
    if (result.error) throw result.error;
  }, onSuccess: async () => { await client.invalidateQueries({ queryKey: ["feed-bookmarks", user?.id] }); }, onError: () => toast({ title: "Couldn't update saved items", description: "Please try again.", variant: "destructive" }) });
  return { ...query, ids, toggle: mutation.mutate, isSaving: mutation.isPending };
}
