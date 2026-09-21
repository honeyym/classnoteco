CREATE OR REPLACE FUNCTION public.validate_edu_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  domain text;
BEGIN
  domain := lower(split_part(NEW.email, '@', 2));
  IF domain NOT IN ('d.umn.edu', 'umn.edu', 'stthomas.edu', 'go.minnstate.edu') THEN
    RAISE EXCEPTION 'Only verified school emails are allowed (d.umn.edu, umn.edu, stthomas.edu, go.minnstate.edu)';
  END IF;
  RETURN NEW;
END;
$$;