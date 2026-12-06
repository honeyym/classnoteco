import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Camera, ExternalLink, Loader2, LogOut, UserRound } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import SavedFeed from "@/components/SavedFeed";
import AppHeader from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_YEARS, profileSchema, validateProfilePhoto } from "@/schemas/profile";

type ProfileForm = {
  name: string;
  major: string;
  minor: string;
  year: (typeof PROFILE_YEARS)[number];
  linkedin_url: string;
};

const emptyForm: ProfileForm = { name: "", major: "", minor: "", year: "Freshman", linkedin_url: "" };

export default function Profile() {
  const { user, logout } = useAuth();
  const [params, setParams] = useSearchParams();
  const showSaved = params.get("tab") === "saved";
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadProfile = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("name, major, minor, year, linkedin_url, avatar_path")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        toast({ title: "Profile unavailable", description: error.message, variant: "destructive" });
      } else if (data) {
        setForm({
          name: data.name,
          major: data.major,
          minor: data.minor || "",
          year: data.year as ProfileForm["year"],
          linkedin_url: data.linkedin_url || "",
        });
        setAvatarPath(data.avatar_path);
        if (data.avatar_path) {
          const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrl(data.avatar_path, 3600);
          if (!cancelled && signed) setPhotoUrl(signed.signedUrl);
        }
      } else {
        setForm({ ...emptyForm, name: user.name });
      }
      setIsLoading(false);
    };

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [user, toast]);

  useEffect(() => {
    if (!selectedPhoto) return;
    const preview = URL.createObjectURL(selectedPhoto);
    setPhotoUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [selectedPhoto]);

  const choosePhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateProfilePhoto(file);
    if (validationError) {
      toast({ title: "Photo not accepted", description: validationError, variant: "destructive" });
      event.target.value = "";
      return;
    }
    setSelectedPhoto(file);
    setRemovePhoto(false);
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;

    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      toast({
        title: "Check your profile",
        description: parsed.error.errors[0]?.message || "Enter valid profile details",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      let nextAvatarPath = removePhoto ? null : avatarPath;
      const previousAvatarPath = avatarPath;

      if (selectedPhoto) {
        const extension = selectedPhoto.type === "image/png" ? "png" : selectedPhoto.type === "image/webp" ? "webp" : "jpg";
        nextAvatarPath = `${user.id}/avatar.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("profile-photos")
          .upload(nextAvatarPath, selectedPhoto, { upsert: true, contentType: selectedPhoto.type });
        if (uploadError) throw uploadError;
      }

      const { data: savedProfile, error: saveError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          name: parsed.data.name,
          major: parsed.data.major,
          minor: parsed.data.minor,
          year: parsed.data.year,
          linkedin_url: parsed.data.linkedin_url,
          avatar_path: nextAvatarPath,
        })
        .select("avatar_path")
        .single();
      if (saveError) throw saveError;

      await supabase.auth.updateUser({ data: { name: parsed.data.name } });

      if (removePhoto && previousAvatarPath) {
        await supabase.storage.from("profile-photos").remove([previousAvatarPath]);
      }

      setAvatarPath(savedProfile.avatar_path);
      setSelectedPhoto(null);
      setRemovePhoto(false);
      if (savedProfile.avatar_path) {
        const { data: signed } = await supabase.storage
          .from("profile-photos")
          .createSignedUrl(savedProfile.avatar_path, 3600);
        setPhotoUrl(signed?.signedUrl || "");
      } else {
        setPhotoUrl("");
      }

      toast({ title: "Profile saved", description: "Your student profile is up to date." });
    } catch (error) {
      toast({
        title: "Couldn't save profile",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your details are visible to other verified students.</p>
        </div>

        <div className="mb-5 flex gap-2" aria-label="Profile sections">
          {[["details", "Details"], ["saved", "Saved"]].map(([tab, label]) => <button key={tab} type="button" aria-pressed={showSaved === (tab === "saved")} onClick={() => setParams(previous => { const next = new URLSearchParams(previous); if (tab === "saved") next.set("tab", "saved"); else next.delete("tab"); return next; })} className={`min-h-10 rounded-full border px-4 text-sm font-medium ${showSaved === (tab === "saved") ? "border-primary bg-primary/5 text-primary" : "border-border"}`}>{label}</button>)}
        </div>

        {showSaved ? <SavedFeed /> : isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">Loading your profile…</div>
        ) : (
          <form onSubmit={saveProfile} className="space-y-5">
            <Card className="rounded-2xl shadow-none">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="relative">
                  {photoUrl && !removePhoto ? (
                    <img
                      src={photoUrl}
                      alt="Your profile"
                      className="h-28 w-28 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-primary/10 text-primary">
                      {form.name ? (
                        <span className="text-3xl font-bold">{form.name.charAt(0).toUpperCase()}</span>
                      ) : (
                        <UserRound className="h-12 w-12" />
                      )}
                    </div>
                  )}
                  <Button
                    type="button"
                    size="icon"
                    className="absolute bottom-0 right-0 h-10 w-10 rounded-full border-2 border-background"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Choose profile photo"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={choosePhoto}
                />
                <p className="mt-4 text-sm font-medium">Profile photo</p>
                <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or WebP. Maximum 5 MB.</p>
                {(photoUrl || avatarPath) && !removePhoto && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-muted-foreground"
                    onClick={() => {
                      setSelectedPhoto(null);
                      setPhotoUrl("");
                      setRemovePhoto(true);
                    }}
                  >
                    Remove photo
                  </Button>
                )}
                {removePhoto && <p className="mt-2 text-xs text-muted-foreground">Photo will be removed when you save.</p>}
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-none">
              <CardContent className="space-y-5 p-5 sm:p-6">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Name</Label>
                  <Input
                    id="profile-name"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    maxLength={100}
                    autoComplete="name"
                    className="h-11 rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-major">Major</Label>
                  <Input
                    id="profile-major"
                    value={form.major}
                    onChange={(event) => setForm({ ...form, major: event.target.value })}
                    placeholder="e.g. Accounting"
                    maxLength={100}
                    className="h-11 rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-minor">Minor <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Input
                    id="profile-minor"
                    value={form.minor}
                    onChange={(event) => setForm({ ...form, minor: event.target.value })}
                    placeholder="e.g. Economics"
                    maxLength={100}
                    className="h-11 rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-year">Year</Label>
                  <Select
                    value={form.year}
                    onValueChange={(value) => setForm({ ...form, year: value as ProfileForm["year"] })}
                  >
                    <SelectTrigger id="profile-year" className="h-11 rounded-xl">
                      <SelectValue placeholder="Choose your year" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROFILE_YEARS.map((year) => (
                        <SelectItem key={year} value={year}>{year}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-linkedin">LinkedIn URL <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Input
                    id="profile-linkedin"
                    type="url"
                    value={form.linkedin_url}
                    onChange={(event) => setForm({ ...form, linkedin_url: event.target.value })}
                    placeholder="https://www.linkedin.com/in/yourname"
                    maxLength={300}
                    className="h-11 rounded-xl"
                  />
                  {form.linkedin_url && profileSchema.shape.linkedin_url.safeParse(form.linkedin_url).success && (
                    <a
                      href={form.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Preview LinkedIn profile <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>School email</Label>
                  <div className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{user?.email}</span>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified school email" />
                  </div>
                </div>

                <Button type="submit" className="h-11 w-full rounded-xl" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isSaving ? "Saving profile…" : "Save profile"}
                </Button>
              </CardContent>
            </Card>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between rounded-2xl border border-border p-4">
          <Link to="/settings" className="text-sm font-medium text-primary hover:underline">Account security</Link>
          <Button type="button" variant="ghost" size="sm" onClick={() => void logout()} className="text-muted-foreground">
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </main>
    </div>
  );
}
