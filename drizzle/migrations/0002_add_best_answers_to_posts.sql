ALTER TABLE public.posts
  ADD COLUMN best_answer_id uuid NULL REFERENCES public.post_replies(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.validate_post_best_answer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.best_answer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.post_replies
    WHERE id = NEW.best_answer_id
      AND post_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'Best answer must be a reply to this post';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_post_best_answer() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER validate_post_best_answer
BEFORE INSERT OR UPDATE OF best_answer_id ON public.posts
FOR EACH ROW
EXECUTE FUNCTION public.validate_post_best_answer();