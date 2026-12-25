# Supabase Setup — Already Live & Connected! ✅

Aapka **`igu-paperhub`** Supabase project create, migrate, seed, aur connect ho chuka hai:

- **Project Name:** `igu-paperhub` (`ap-south-1` / Mumbai)
- **Project ID:** `lsguspyigcwfmpgjgoyh`
- **URL:** `https://lsguspyigcwfmpgjgoyh.supabase.co`
- **Tables Created & RLS Enabled:** `admin_users`, `app_settings`, `courses` (5), `streams` (8), `subjects` (66), `papers`, `requests`, `contact_messages`
- **Storage Bucket:** `question-papers` (public read, admin delete)
- **Approval Mode:** Locked **ALWAYS ON** at the Postgres RLS layer (`papers_admin_insert_only`)
- **Max 3 Admins Trigger:** `enforce_max_three_admins()` prevents adding a 4th admin in `public.admin_users`

## 3 Authorized Admins (Supabase Auth — Hashed Passwords!)
Plaintext passwords have been **removed** from `data.js`. Admins can log in with either their short ID or full email:
- `Gautam` → `gautam@igupaperhub.edu.in` *(Head)*
- `Hemant` → `hemant@igupaperhub.edu.in` *(Moderator)*
- `Prince` → `prince@igupaperhub.edu.in` *(Reviewer)*

## Optional Security Setting
- In Supabase Dashboard → **Authentication → Sign In / Providers → Email**, disable **Allow new users to sign up** so only these 3 admins exist.
- Optional: Enable **Leaked Password Protection** under **Authentication → Policies / Password Security**.
