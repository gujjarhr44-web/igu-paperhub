# IGU UG PaperHub — Previous Year Question Papers Portal

A mobile-friendly **Neumorphism (Blue + Yellow + Red Soft UI)** web portal built for **Indira Gandhi University (IGU), Meerpur (Rewari)** undergraduate (NEP 2020) students.

## Features
- **IGU UG (NEP 2020) Structure — 6 Semesters per Course:**
  - `B.Sc` → Physical Science & Life Science
  - `B.A` → Social Sciences & Humanities & Languages
  - `B.Com` → General / Hons. & Logistics & SCM
  - `BCA` → Computer Applications
  - `BBA` → Business Management
- **Clean 2-Step Subject Menu:** Select **Semester (1–6)** first, then **Major / Minor / MDC-SEC-AEC-VAC** category (no cluttered "All Sem" / "All Subjects").
- **Add / Delete Request Workflow:** Students can request adding or deleting courses, classes/streams, subjects, and papers — **Approval Mode is always ON**.
- **Strictly 3 Authorized Admins:** No signup / create-admin option. Admins (`Gautam`, `Hemant`, `Prince`) can approve/reject requests, manage live data, and read Contact Us messages.
- **Google Drive Storage Integration:** Supports both pasted Google Drive share links (instant) and direct 1-click upload via Google Apps Script (`google-drive/Code.gs`).
- **Supabase Backend Ready:** Complete Postgres schema, RLS policies, max-3-admin DB trigger, and seed SQL in `supabase/`.
- **Mobile Friendly:** Compact 2-column card grids, animated sliding bottom navigation dock, and Light/Dark Neumorphism themes.

## Setup Guides
- [Google Drive Direct Upload Setup](GOOGLE_DRIVE_SETUP.md)
- [Supabase Cloud Database & Auth Setup](SUPABASE_SETUP.md)

## Security Note
Before deploying publicly (e.g. GitHub Pages), connect **Supabase Auth** (`supabase-config.js`) and remove local demo credentials from `data.js`.
