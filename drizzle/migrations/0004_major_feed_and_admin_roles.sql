CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE TABLE public.feed_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200), type text NOT NULL CHECK(type IN ('job','event','news','club')), link text NOT NULL CHECK(link ~ '^https?://[^[:space:]]+$' AND length(link)<=2000), description text NOT NULL DEFAULT '' CHECK(length(description)<=2000), major text NOT NULL DEFAULT 'All majors' CHECK(length(trim(major)) BETWEEN 1 AND 100), deadline_or_date timestamptz, posted_by uuid, created_at timestamptz NOT NULL DEFAULT now(), is_sample boolean NOT NULL DEFAULT false);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.feed_items TO authenticated;
GRANT ALL ON public.feed_items TO service_role;
ALTER TABLE public.feed_items ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.saved_feed_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, feed_item_id uuid NOT NULL REFERENCES public.feed_items(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,feed_item_id));
GRANT SELECT, INSERT, DELETE ON public.saved_feed_items TO authenticated;
GRANT ALL ON public.saved_feed_items TO service_role;
ALTER TABLE public.saved_feed_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own feed bookmarks" ON public.saved_feed_items FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY "Delete own feed bookmarks" ON public.saved_feed_items FOR DELETE TO authenticated USING(user_id=auth.uid());
CREATE POLICY "Read relevant or saved feed items" ON public.feed_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR lower(trim(major))='all majors' OR EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND lower(trim(p.major))=lower(trim(feed_items.major))) OR EXISTS(SELECT 1 FROM public.saved_feed_items s WHERE s.user_id=auth.uid() AND s.feed_item_id=feed_items.id));
CREATE POLICY "Save accessible feed items" ON public.saved_feed_items FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.feed_items f WHERE f.id=feed_item_id));
CREATE POLICY "Admins add feed items" ON public.feed_items FOR INSERT TO authenticated WITH CHECK(public.has_role(auth.uid(),'admin') AND posted_by=auth.uid() AND NOT is_sample);
CREATE POLICY "Admins edit feed items" ON public.feed_items FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete feed items" ON public.feed_items FOR DELETE TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE INDEX feed_items_major_idx ON public.feed_items(lower(trim(major)));
CREATE INDEX feed_items_type_date_idx ON public.feed_items(type,deadline_or_date);
CREATE INDEX feed_items_created_idx ON public.feed_items(created_at DESC);
CREATE INDEX saved_feed_items_item_idx ON public.saved_feed_items(feed_item_id);
INSERT INTO public.feed_items (title,type,link,description,major,deadline_or_date,is_sample) VALUES
('Sample: Accounting internship','job','https://example.com/?sample=accounting-internship','Demonstration only; not a real vacancy.','All majors',now()+interval '5 days',true),
('Sample: Campus research assistant','job','https://example.com/?sample=research-assistant','Demonstration only; not a real vacancy.','All majors',now()+interval '10 days',true),
('Sample: Summer analyst program','job','https://example.com/?sample=summer-analyst','Demonstration only; not a real vacancy.','All majors',now()+interval '14 days',true),
('Sample: Meet the professionals','event','https://example.com/?sample=networking','Demonstration only; not a real event.','All majors',now()+interval '3 days',true),
('Sample: Career workshop','event','https://example.com/?sample=workshop','Demonstration only; not a real event.','All majors',now()+interval '7 days',true),
('Sample: Scholarship opportunities','news','https://example.com/?sample=scholarships','Demonstration only; not a real announcement.','All majors',null,true),
('Sample: Industry trends this semester','news','https://example.com/?sample=industry-news','Demonstration only; not a real announcement.','All majors',null,true),
('Sample: Student professional club','club','https://example.com/?sample=student-club','Demonstration only; not a real club.','All majors',null,true);