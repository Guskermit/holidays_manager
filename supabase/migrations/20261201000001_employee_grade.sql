-- ============================================================
-- Add grade (1..4) column to employees for internal categories
-- (Staff, Senior, Manager, Senior-Manager)
-- ============================================================

-- 1. Add grade column (nullable for Externo, Socio, Intern, or unset)
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS grade integer
    CHECK (grade IS NULL OR (grade >= 1 AND grade <= 4));

-- 2. Update handle_new_user() trigger to persist optional grade from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category text;
  v_grade_raw text;
  v_grade integer;
BEGIN
  v_category := COALESCE(NEW.raw_user_meta_data->>'category', 'Staff');
  v_grade_raw := NULLIF(TRIM(NEW.raw_user_meta_data->>'grade'), '');

  IF v_grade_raw ~ '^[1-4]$' AND v_category IN ('Staff', 'Senior', 'Manager', 'Senior-Manager') THEN
    v_grade := v_grade_raw::integer;
  ELSE
    v_grade := NULL;
  END IF;

  INSERT INTO public.employees (user_id, name, email, office, category, grade, company, approved)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'office', 'madrid'),
    v_category,
    v_grade,
    NEW.raw_user_meta_data->>'company',
    false  -- must be approved by admin before access
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
