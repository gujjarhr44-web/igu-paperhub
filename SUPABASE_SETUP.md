# Supabase Setup — Campus PaperHub (Connected!)

Aapka Supabase cloud backend create, migrate, seed, aur connect ho chuka hai:

- **Region:** `ap-south-1` (Mumbai)
- **Project ID:** `lsguspyigcwfmpgjgoyh`
- **URL:** `https://lsguspyigcwfmpgjgoyh.supabase.co`
- **Tables Created & RLS Enabled:** `admin_users`, `app_settings`, `courses` (5), `streams` (8), `subjects` (66), `papers`, `requests`, `contact_messages`
- **Storage Bucket:** `question-papers` (public read, admin delete)
- **Approval Mode:** Locked **ALWAYS ON** at the Postgres RLS layer (`papers_admin_insert_only`)
- **Max 3 Admins Trigger:** `enforce_max_three_admins()` prevents adding a 4th admin in `public.admin_users`

## Admin Authentication
- Strictly **3 authorized admin accounts** exist in Supabase Auth (hashed passwords; zero plaintext passwords in frontend code).
- Admins log in from the Admin section using their assigned **Username** and **Password**.

## Optional Security Settings
- In Supabase Dashboard → **Authentication → Sign In / Providers → Email**, disable **Allow new users to sign up**.
- Optional: Enable **Leaked Password Protection** under **Authentication → Password Security**.
