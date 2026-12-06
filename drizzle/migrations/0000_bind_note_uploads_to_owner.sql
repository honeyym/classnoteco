DROP POLICY IF EXISTS "Authenticated users can upload notes" ON storage.objects;
CREATE POLICY "Users can upload notes to their own folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course-notes' AND (storage.foldername(name))[1] = (select auth.uid()::text));