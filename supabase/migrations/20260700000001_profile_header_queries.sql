-- ============================================================
-- Profile Header Query Reference — DO NOT RUN THIS FILE
-- These are handled automatically by the frontend (Dashboard.tsx).
-- auth.uid() returns NULL in the SQL Editor (service role context),
-- which causes a NOT NULL violation on user_id.
-- ============================================================

/*

-- 1. Save / update profile header (name, title, bio)
INSERT INTO public.portfolio (user_id, name, title, bio)
VALUES (auth.uid(), 'Your Name', 'Your Job Title', 'Short bio about yourself')
ON CONFLICT (user_id) DO UPDATE
  SET name  = EXCLUDED.name,
      title = EXCLUDED.title,
      bio   = EXCLUDED.bio,
      updated_at = now();

-- 2. Save / update profile links (location, website, github, linkedin)
INSERT INTO public.portfolio (user_id, location, website, github, linkedin)
VALUES (auth.uid(), 'City, Country', 'https://yoursite.com', 'githubusername', 'linkedinusername')
ON CONFLICT (user_id) DO UPDATE
  SET location  = EXCLUDED.location,
      website   = EXCLUDED.website,
      github    = EXCLUDED.github,
      linkedin  = EXCLUDED.linkedin,
      updated_at = now();

-- 3. Read profile header + links for current user
SELECT name, title, bio, location, website, github, linkedin
FROM public.portfolio
WHERE user_id = auth.uid();

-- 4. Read full portfolio for current user
SELECT *
FROM public.portfolio
WHERE user_id = auth.uid();




git remote add origin https://github.com/charankumar-28k/taskplus.git
git branch -M main
git push -u origin main

*/
