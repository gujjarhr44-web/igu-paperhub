-- ============================================================
-- IGU Meerpur UG PaperHub — Initial Seed Data (NEP 2020)
-- Safe to re-run (uses ON CONFLICT DO NOTHING)
-- ============================================================

insert into public.app_settings (key, value)
values ('require_approval', 'true'::jsonb)
on conflict (key) do nothing;

insert into public.courses (id, name, full_name, icon, accent, semesters, description) values
  ('bsc',  'B.Sc',  'Bachelor of Science (NEP 2020)',                  '🔬', 'blue',   6, 'Physical Science (PCM / CS) aur Life Science (Botany, Zoology, Chemistry) — Major & Minor subjects'),
  ('ba',   'B.A',   'Bachelor of Arts (NEP 2020)',                     '📚', 'yellow', 6, 'Social Sciences & Humanities — Pol. Science, History, Economics, Hindi, English & more'),
  ('bcom', 'B.Com', 'Bachelor of Commerce (NEP 2020)',                 '📊', 'red',    6, 'General / Hons. aur Logistics & SCM — Accounting, Corporate Law, Taxation & Economics'),
  ('bca',  'BCA',   'Bachelor of Computer Applications (NEP 2020)',    '💻', 'blue',   6, 'Programming, Data Structures, DBMS, Web Designing, OS & IT skills'),
  ('bba',  'BBA',   'Bachelor of Business Administration (NEP 2020)',  '💼', 'yellow', 6, 'Management, Business Economics, Marketing, HRM & Financial Accounting')
on conflict (id) do nothing;

insert into public.streams (id, course_id, name, icon, accent, semesters, description, highlights) values
  ('bsc-physical',   'bsc',  'Physical Science',          '⚛️', 'blue',   6, 'Physics, Chemistry, Mathematics & Computer Science (Major / Minor)', array['Physics', 'Chemistry', 'Mathematics', 'Computer Science']),
  ('bsc-life',       'bsc',  'Life Science',              '🧬', 'yellow', 6, 'Botany, Zoology, Chemistry, Biotechnology & Environmental Sciences (Major / Minor)', array['Botany', 'Zoology', 'Chemistry', 'Environmental Sc.']),
  ('ba-social',      'ba',   'Social Sciences',           '🏛️', 'red',    6, 'Political Science, History, Economics, Geography, Psychology, Public Admin. & Sociology', array['Pol. Science', 'History', 'Economics', 'Geography']),
  ('ba-humanities',  'ba',   'Humanities & Languages',    '🖋️', 'blue',   6, 'English, Hindi, Sanskrit, Defence Studies, Music & Journalism', array['English', 'Hindi', 'Sanskrit', 'Defence Studies']),
  ('bcom-general',   'bcom', 'B.Com (General / Hons.)',   '🧾', 'blue',   6, 'Core Accounting, Business Law, Income Tax, Corporate & Cost Accounting', array['Financial Acc.', 'Business Law', 'Income Tax', 'Corporate Acc.']),
  ('bcom-logistics', 'bcom', 'Logistics & SCM',           '🚚', 'yellow', 6, 'Supply Chain Management, Business Statistics, E-Commerce & Digital Marketing', array['Supply Chain', 'E-Commerce', 'Digital Mktg.']),
  ('bca-core',       'bca',  'Computer Applications',     '🖥️', 'blue',   6, 'IGU BCA NEP Core, Minor & Skill Enhancement Computer Papers', array['C / OOP', 'Data Structures', 'DBMS', 'Web Design']),
  ('bba-core',       'bba',  'Business Management',       '📈', 'yellow', 6, 'IGU BBA NEP Core Management, Minor & Skill Papers', array['Management', 'Marketing', 'HRM', 'Accounting'])
on conflict (id) do nothing;

insert into public.subjects (id, course_id, stream_id, category, semester, name, code) values
  -- B.Sc Physical Science
  ('phy-maj-1', 'bsc', 'bsc-physical', 'Major', 1, 'Mechanics & Properties of Matter (Physics)', 'PHY-MJ-101'),
  ('che-maj-1', 'bsc', 'bsc-physical', 'Major', 1, 'Inorganic & Organic Chemistry I', 'CHE-MJ-101'),
  ('mat-maj-1', 'bsc', 'bsc-physical', 'Major', 1, 'Calculus & Algebra (Mathematics)', 'MAT-MJ-101'),
  ('phy-maj-2', 'bsc', 'bsc-physical', 'Major', 2, 'Electricity & Magnetism (Physics)', 'PHY-MJ-201'),
  ('mat-maj-2', 'bsc', 'bsc-physical', 'Major', 2, 'Differential Equations (Mathematics)', 'MAT-MJ-201'),
  ('phy-maj-3', 'bsc', 'bsc-physical', 'Major', 3, 'Thermal Physics & Statistical Mechanics', 'PHY-MJ-301'),
  ('che-maj-3', 'bsc', 'bsc-physical', 'Major', 3, 'Physical Chemistry II', 'CHE-MJ-301'),
  ('mat-maj-3', 'bsc', 'bsc-physical', 'Major', 3, 'Advanced Calculus & Mechanics', 'MAT-MJ-301'),
  ('phy-maj-4', 'bsc', 'bsc-physical', 'Major', 4, 'Waves, Optics & Lasers (Physics)', 'PHY-MJ-401'),
  ('phy-maj-5', 'bsc', 'bsc-physical', 'Major', 5, 'Quantum Mechanics (Physics)', 'PHY-MJ-501'),
  ('ps-min-1',  'bsc', 'bsc-physical', 'Minor', 1, 'Problem Solving using C (Computer Sc.)', 'CS-MN-101'),
  ('ps-min-2',  'bsc', 'bsc-physical', 'Minor', 2, 'Physics Lab Equipment Maintenance', 'VOC-MN-201'),
  ('ps-min-3',  'bsc', 'bsc-physical', 'Minor', 3, 'Basic Mathematics / Statistics (Minor)', 'MAT-MN-301'),
  ('ps-min-4',  'bsc', 'bsc-physical', 'Minor', 4, 'Fundamentals of Electronics (Minor)', 'PHY-MN-401'),
  ('ps-com-1',  'bsc', 'bsc-physical', 'MDC/SEC/AEC/VAC', 1, 'Environmental Studies (VAC)', 'VAC-101'),
  ('ps-com-2',  'bsc', 'bsc-physical', 'MDC/SEC/AEC/VAC', 1, 'English Communication Skills (AEC)', 'AEC-101'),

  -- B.Sc Life Science
  ('bot-maj-1',    'bsc', 'bsc-life', 'Major', 1, 'Plant Diversity & Lower Plants (Botany)', 'BOT-MJ-101'),
  ('zoo-maj-1',    'bsc', 'bsc-life', 'Major', 1, 'Animal Diversity — Non-Chordata (Zoology)', 'ZOO-MJ-101'),
  ('ls-che-maj-1', 'bsc', 'bsc-life', 'Major', 1, 'Fundamentals of Chemistry (Life Sc.)', 'CHE-LS-101'),
  ('bot-maj-2',    'bsc', 'bsc-life', 'Major', 2, 'Plant Anatomy & Embryology (Botany)', 'BOT-MJ-201'),
  ('zoo-maj-2',    'bsc', 'bsc-life', 'Major', 2, 'Cell Biology & Genetics (Zoology)', 'ZOO-MJ-201'),
  ('bot-maj-3',    'bsc', 'bsc-life', 'Major', 3, 'Plant Taxonomy & Physiology (Botany)', 'BOT-MJ-301'),
  ('zoo-maj-3',    'bsc', 'bsc-life', 'Major', 3, 'Animal Physiology & Biochemistry (Zoology)', 'ZOO-MJ-301'),
  ('bt-ls-maj-4',  'bsc', 'bsc-life', 'Major', 4, 'Molecular Biology & Biotechnology', 'BT-MJ-401'),
  ('ls-min-1',     'bsc', 'bsc-life', 'Minor', 1, 'Apiculture & Bee Keeping (Minor)', 'VOC-LS-101'),
  ('ls-min-2',     'bsc', 'bsc-life', 'Minor', 2, 'Vermicomposting Technology (Minor)', 'VOC-LS-201'),
  ('ls-min-3',     'bsc', 'bsc-life', 'Minor', 3, 'Environmental Sciences (Minor)', 'EVS-MN-301'),
  ('ls-min-4',     'bsc', 'bsc-life', 'Minor', 4, 'Fish & Poultry Farming (Minor)', 'VOC-LS-401'),
  ('ls-com-1',     'bsc', 'bsc-life', 'MDC/SEC/AEC/VAC', 1, 'Health & Wellness / Yoga (VAC)', 'VAC-LS-102'),

  -- B.A Social Sciences
  ('ba-pol-1', 'ba', 'ba-social', 'Major', 1, 'Indian Constitution (Political Science)', 'POL-MJ-101'),
  ('ba-his-1', 'ba', 'ba-social', 'Major', 1, 'Ancient Indian History', 'HIS-MJ-101'),
  ('ba-eco-1', 'ba', 'ba-social', 'Major', 1, 'Microeconomics', 'ECO-MJ-101'),
  ('ba-geo-2', 'ba', 'ba-social', 'Major', 2, 'Physical Geography', 'GEO-MJ-201'),
  ('ba-soc-3', 'ba', 'ba-social', 'Major', 3, 'Foundations of Sociology', 'SOC-MJ-301'),
  ('ba-psy-1', 'ba', 'ba-social', 'Minor', 1, 'Introduction to Psychology (Minor)', 'PSY-MN-101'),
  ('ba-pub-2', 'ba', 'ba-social', 'Minor', 2, 'Public Administration (Minor)', 'PUB-MN-201'),

  -- B.A Humanities & Languages
  ('ba-eng-1', 'ba', 'ba-humanities', 'Major', 1, 'English Literature & Poetry', 'ENG-MJ-101'),
  ('ba-hin-1', 'ba', 'ba-humanities', 'Major', 1, 'Hindi Sahitya Ka Itihas', 'HIN-MJ-101'),
  ('ba-san-2', 'ba', 'ba-humanities', 'Major', 2, 'Sanskrit Vyakaran & Sahitya', 'SAN-MJ-201'),
  ('ba-def-1', 'ba', 'ba-humanities', 'Minor', 1, 'Defence Studies (Minor)', 'DEF-MN-101'),
  ('ba-sec-1', 'ba', 'ba-humanities', 'MDC/SEC/AEC/VAC', 2, 'Anuvad Kaushal (SEC)', 'SEC-HIN-201'),

  -- B.Com General / Hons.
  ('bc-fa-1',  'bcom', 'bcom-general', 'Major', 1, 'Financial Accounting', 'COM-MJ-101'),
  ('bc-bom-1', 'bcom', 'bcom-general', 'Major', 1, 'Business Organization & Management', 'COM-MJ-102'),
  ('bc-bl-2',  'bcom', 'bcom-general', 'Major', 2, 'Business Law', 'COM-MJ-201'),
  ('bc-ca-3',  'bcom', 'bcom-general', 'Major', 3, 'Corporate Accounting', 'COM-MJ-301'),
  ('bc-tax-4', 'bcom', 'bcom-general', 'Major', 4, 'Income Tax Law & Practice', 'COM-MJ-401'),
  ('bc-min-1', 'bcom', 'bcom-general', 'Minor', 2, 'Business Mathematics & Statistics (Minor)', 'COM-MN-201'),
  ('bc-sec-1', 'bcom', 'bcom-general', 'MDC/SEC/AEC/VAC', 1, 'Digital & Financial Literacy (VAC)', 'VAC-COM-101'),

  -- B.Com Logistics & SCM
  ('bcl-scm-1', 'bcom', 'bcom-logistics', 'Major', 1, 'Fundamentals of Logistics & SCM', 'SCM-MJ-101'),
  ('bcl-eco-2', 'bcom', 'bcom-logistics', 'Major', 2, 'E-Commerce Operations', 'SCM-MJ-201'),
  ('bcl-dm-3',  'bcom', 'bcom-logistics', 'Minor', 3, 'Digital Marketing (Minor)', 'SCM-MN-301'),

  -- BCA
  ('bca-101',   'bca', 'bca-core', 'Major', 1, 'Computer & Programming Fundamentals', 'BCA-MJ-101'),
  ('bca-102',   'bca', 'bca-core', 'Major', 1, 'PC Software & Office Automation', 'BCA-MJ-102'),
  ('bca-201',   'bca', 'bca-core', 'Major', 2, 'Object Oriented Programming (C++)', 'BCA-MJ-201'),
  ('bca-301',   'bca', 'bca-core', 'Major', 3, 'Data Structures', 'BCA-MJ-301'),
  ('bca-302',   'bca', 'bca-core', 'Major', 3, 'Database Management System (DBMS)', 'BCA-MJ-302'),
  ('bca-401',   'bca', 'bca-core', 'Major', 4, 'Web Designing (HTML, CSS, JS)', 'BCA-MJ-401'),
  ('bca-min-1', 'bca', 'bca-core', 'Minor', 1, 'Foundational Mathematics (Minor)', 'MAT-BCA-101'),
  ('bca-sec-1', 'bca', 'bca-core', 'MDC/SEC/AEC/VAC', 2, 'Python Programming Basics (SEC)', 'SEC-BCA-201'),

  -- BBA
  ('bba-101',   'bba', 'bba-core', 'Major', 1, 'Principles of Management', 'BBA-MJ-101'),
  ('bba-102',   'bba', 'bba-core', 'Major', 1, 'Business Economics', 'BBA-MJ-102'),
  ('bba-201',   'bba', 'bba-core', 'Major', 2, 'Organizational Behavior', 'BBA-MJ-201'),
  ('bba-301',   'bba', 'bba-core', 'Major', 3, 'Marketing Management', 'BBA-MJ-301'),
  ('bba-401',   'bba', 'bba-core', 'Major', 4, 'Human Resource Management', 'BBA-MJ-401'),
  ('bba-min-1', 'bba', 'bba-core', 'Minor', 1, 'Financial Accounting for Managers (Minor)', 'BBA-MN-101'),
  ('bba-sec-1', 'bba', 'bba-core', 'MDC/SEC/AEC/VAC', 2, 'Entrepreneurship Development (SEC)', 'SEC-BBA-201')
on conflict (id) do nothing;
