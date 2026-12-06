ALTER TABLE public.profiles ADD COLUMN minor text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_minor_length CHECK (minor IS NULL OR char_length(minor) <= 100);