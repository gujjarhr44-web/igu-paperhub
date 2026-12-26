# Campus PaperHub — Previous Year Question Papers Portal

A mobile-friendly **Neumorphism (Blue + Yellow + Red Soft UI)** web portal for undergraduate previous year question papers.

## Features
- **UG Structure — 6 Semesters per Course:**
  - `B.Sc` → Physical Science & Life Science
  - `B.A` → Social Sciences & Humanities & Languages
  - `B.Com` → General / Hons. & Logistics & SCM
  - `BCA` → Computer Applications
  - `BBA` → Business Management
- **Clean 2-Step Subject Menu:** Select **Semester (1–6)** first, then **Major / Minor / MDC-SEC-AEC-VAC** category (no cluttered "All Sem" / "All Subjects").
- **Add / Delete Request Workflow:** Students can request adding or deleting courses, classes/streams, subjects, and papers — **Approval Mode is always ON**.
- **Strictly 3 Authorized Admins:** Username & password login via Supabase Auth (no signup / create-admin option).
- **Direct Google Drive Upload:** Students upload photos or PDFs directly to Google Drive via Google Apps Script (`google-drive/Code.gs`) — no manual link pasting.
- **Supabase Cloud Backend:** Postgres schema, RLS policies, max-3-admin DB trigger, and seed SQL in `supabase/`.
- **Mobile Friendly:** Compact 2-column card grids, animated sliding bottom navigation dock, and Light/Dark Neumorphism themes.

## Setup Guides
- [Google Drive Direct Upload Setup](GOOGLE_DRIVE_SETUP.md)
- [Supabase Cloud Database & Auth Setup](SUPABASE_SETUP.md)
