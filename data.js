/* ============================================================
   IGU Meerpur (Rewari) — UG Programmes (NEP 2020) Data
   + Strictly 3 Authorized Admins Config + Contact Us Details
   ============================================================ */

window.COLLEGE_CONFIG = {
  collegeName: "IGU UG PaperHub",
  fullName: "Indira Gandhi University, Meerpur (Rewari)",
  tagline: "Meerpur, Rewari • NEP 2020",
  examYears: [2025, 2024, 2023, 2022, 2021],
  examTypes: ["Main", "Mid-Sem", "Re-appear"],
  subjectCategories: ["Major", "Minor", "MDC/SEC/AEC/VAC"],
  defaultRequireApproval: true,
  contact: {
    email: "admin@igupaperhub.edu.in",
    phone: "+91 98765-43210",
    hours: "Mon–Sat, 9 AM – 6 PM"
  }
};

/*
 * STRICTLY 3 AUTHORIZED ADMINS (No signup / no "add new admin" option!)
 * Real authentication is enforced by Supabase Auth + public.admin_users (max 3 rows).
 * Passwords are NEVER stored in frontend code — only alias -> email mapping.
 */
window.FIXED_ADMINS = [
  { id: "Gautam", name: "Gautam (Head)", email: "gautam@igupaperhub.edu.in" },
  { id: "Hemant", name: "Hemant (Moderator)", email: "hemant@igupaperhub.edu.in" },
  { id: "Prince", name: "Prince (Reviewer)", email: "prince@igupaperhub.edu.in" }
];

window.INITIAL_COURSES = [
  {
    id: "bsc",
    name: "B.Sc",
    fullName: "Bachelor of Science (NEP 2020)",
    icon: "🔬",
    accent: "blue",
    semesters: 6,
    description: "Physical Science (PCM / CS) aur Life Science (Botany, Zoology, Chemistry) — Major & Minor subjects"
  },
  {
    id: "ba",
    name: "B.A",
    fullName: "Bachelor of Arts (NEP 2020)",
    icon: "📚",
    accent: "yellow",
    semesters: 6,
    description: "Social Sciences & Humanities — Pol. Science, History, Economics, Hindi, English & more"
  },
  {
    id: "bcom",
    name: "B.Com",
    fullName: "Bachelor of Commerce (NEP 2020)",
    icon: "📊",
    accent: "red",
    semesters: 6,
    description: "General / Hons. aur Logistics & SCM — Accounting, Corporate Law, Taxation & Economics"
  },
  {
    id: "bca",
    name: "BCA",
    fullName: "Bachelor of Computer Applications (NEP 2020)",
    icon: "💻",
    accent: "blue",
    semesters: 6,
    description: "Programming, Data Structures, DBMS, Web Designing, OS & IT skills"
  },
  {
    id: "bba",
    name: "BBA",
    fullName: "Bachelor of Business Administration (NEP 2020)",
    icon: "💼",
    accent: "yellow",
    semesters: 6,
    description: "Management, Business Economics, Marketing, HRM & Financial Accounting"
  }
];

window.INITIAL_STREAMS = [
  {
    id: "bsc-physical", courseId: "bsc", name: "Physical Science", icon: "⚛️", accent: "blue", semesters: 6,
    description: "Physics, Chemistry, Mathematics & Computer Science (Major / Minor)",
    highlights: ["Physics", "Chemistry", "Mathematics", "Computer Science"]
  },
  {
    id: "bsc-life", courseId: "bsc", name: "Life Science", icon: "🧬", accent: "yellow", semesters: 6,
    description: "Botany, Zoology, Chemistry, Biotechnology & Environmental Sciences (Major / Minor)",
    highlights: ["Botany", "Zoology", "Chemistry", "Environmental Sc."]
  },
  {
    id: "ba-social", courseId: "ba", name: "Social Sciences", icon: "🏛️", accent: "red", semesters: 6,
    description: "Political Science, History, Economics, Geography, Psychology, Public Admin. & Sociology",
    highlights: ["Pol. Science", "History", "Economics", "Geography"]
  },
  {
    id: "ba-humanities", courseId: "ba", name: "Humanities & Languages", icon: "🖋️", accent: "blue", semesters: 6,
    description: "English, Hindi, Sanskrit, Defence Studies, Music & Journalism",
    highlights: ["English", "Hindi", "Sanskrit", "Defence Studies"]
  },
  {
    id: "bcom-general", courseId: "bcom", name: "B.Com (General / Hons.)", icon: "🧾", accent: "blue", semesters: 6,
    description: "Core Accounting, Business Law, Income Tax, Corporate & Cost Accounting",
    highlights: ["Financial Acc.", "Business Law", "Income Tax", "Corporate Acc."]
  },
  {
    id: "bcom-logistics", courseId: "bcom", name: "Logistics & SCM", icon: "🚚", accent: "yellow", semesters: 6,
    description: "Supply Chain Management, Business Statistics, E-Commerce & Digital Marketing",
    highlights: ["Supply Chain", "E-Commerce", "Digital Mktg."]
  },
  {
    id: "bca-core", courseId: "bca", name: "Computer Applications", icon: "🖥️", accent: "blue", semesters: 6,
    description: "IGU BCA NEP Core, Minor & Skill Enhancement Computer Papers",
    highlights: ["C / OOP", "Data Structures", "DBMS", "Web Design"]
  },
  {
    id: "bba-core", courseId: "bba", name: "Business Management", icon: "📈", accent: "yellow", semesters: 6,
    description: "IGU BBA NEP Core Management, Minor & Skill Papers",
    highlights: ["Management", "Marketing", "HRM", "Accounting"]
  }
];

window.INITIAL_SUBJECTS = [
  /* ============ B.SC — PHYSICAL SCIENCE ============ */
  { id: "phy-maj-1", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 1, name: "Mechanics & Properties of Matter (Physics)", code: "PHY-MJ-101" },
  { id: "che-maj-1", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 1, name: "Inorganic & Organic Chemistry I", code: "CHE-MJ-101" },
  { id: "mat-maj-1", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 1, name: "Calculus & Algebra (Mathematics)", code: "MAT-MJ-101" },
  { id: "phy-maj-2", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 2, name: "Electricity & Magnetism (Physics)", code: "PHY-MJ-201" },
  { id: "mat-maj-2", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 2, name: "Differential Equations (Mathematics)", code: "MAT-MJ-201" },
  { id: "phy-maj-3", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 3, name: "Thermal Physics & Statistical Mechanics", code: "PHY-MJ-301" },
  { id: "che-maj-3", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 3, name: "Physical Chemistry II", code: "CHE-MJ-301" },
  { id: "mat-maj-3", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 3, name: "Advanced Calculus & Mechanics", code: "MAT-MJ-301" },
  { id: "phy-maj-4", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 4, name: "Waves, Optics & Lasers (Physics)", code: "PHY-MJ-401" },
  { id: "phy-maj-5", courseId: "bsc", streamId: "bsc-physical", category: "Major", semester: 5, name: "Quantum Mechanics (Physics)", code: "PHY-MJ-501" },
  { id: "ps-min-1", courseId: "bsc", streamId: "bsc-physical", category: "Minor", semester: 1, name: "Problem Solving using C (Computer Sc.)", code: "CS-MN-101" },
  { id: "ps-min-2", courseId: "bsc", streamId: "bsc-physical", category: "Minor", semester: 2, name: "Physics Lab Equipment Maintenance", code: "VOC-MN-201" },
  { id: "ps-min-3", courseId: "bsc", streamId: "bsc-physical", category: "Minor", semester: 3, name: "Basic Mathematics / Statistics (Minor)", code: "MAT-MN-301" },
  { id: "ps-min-4", courseId: "bsc", streamId: "bsc-physical", category: "Minor", semester: 4, name: "Fundamentals of Electronics (Minor)", code: "PHY-MN-401" },
  { id: "ps-com-1", courseId: "bsc", streamId: "bsc-physical", category: "MDC/SEC/AEC/VAC", semester: 1, name: "Environmental Studies (VAC)", code: "VAC-101" },
  { id: "ps-com-2", courseId: "bsc", streamId: "bsc-physical", category: "MDC/SEC/AEC/VAC", semester: 1, name: "English Communication Skills (AEC)", code: "AEC-101" },

  /* ============ B.SC — LIFE SCIENCE ============ */
  { id: "bot-maj-1", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 1, name: "Plant Diversity & Lower Plants (Botany)", code: "BOT-MJ-101" },
  { id: "zoo-maj-1", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 1, name: "Animal Diversity — Non-Chordata (Zoology)", code: "ZOO-MJ-101" },
  { id: "ls-che-maj-1", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 1, name: "Fundamentals of Chemistry (Life Sc.)", code: "CHE-LS-101" },
  { id: "bot-maj-2", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 2, name: "Plant Anatomy & Embryology (Botany)", code: "BOT-MJ-201" },
  { id: "zoo-maj-2", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 2, name: "Cell Biology & Genetics (Zoology)", code: "ZOO-MJ-201" },
  { id: "bot-maj-3", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 3, name: "Plant Taxonomy & Physiology (Botany)", code: "BOT-MJ-301" },
  { id: "zoo-maj-3", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 3, name: "Animal Physiology & Biochemistry (Zoology)", code: "ZOO-MJ-301" },
  { id: "bt-ls-maj-4", courseId: "bsc", streamId: "bsc-life", category: "Major", semester: 4, name: "Molecular Biology & Biotechnology", code: "BT-MJ-401" },
  { id: "ls-min-1", courseId: "bsc", streamId: "bsc-life", category: "Minor", semester: 1, name: "Apiculture & Bee Keeping (Minor)", code: "VOC-LS-101" },
  { id: "ls-min-2", courseId: "bsc", streamId: "bsc-life", category: "Minor", semester: 2, name: "Vermicomposting Technology (Minor)", code: "VOC-LS-201" },
  { id: "ls-min-3", courseId: "bsc", streamId: "bsc-life", category: "Minor", semester: 3, name: "Environmental Sciences (Minor)", code: "EVS-MN-301" },
  { id: "ls-min-4", courseId: "bsc", streamId: "bsc-life", category: "Minor", semester: 4, name: "Fish & Poultry Farming (Minor)", code: "VOC-LS-401" },
  { id: "ls-com-1", courseId: "bsc", streamId: "bsc-life", category: "MDC/SEC/AEC/VAC", semester: 1, name: "Health & Wellness / Yoga (VAC)", code: "VAC-LS-102" },

  /* ============ B.A — SOCIAL SCIENCES ============ */
  { id: "ba-pol-1", courseId: "ba", streamId: "ba-social", category: "Major", semester: 1, name: "Indian Constitution (Political Science)", code: "POL-MJ-101" },
  { id: "ba-his-1", courseId: "ba", streamId: "ba-social", category: "Major", semester: 1, name: "Ancient Indian History", code: "HIS-MJ-101" },
  { id: "ba-eco-1", courseId: "ba", streamId: "ba-social", category: "Major", semester: 1, name: "Microeconomics", code: "ECO-MJ-101" },
  { id: "ba-geo-2", courseId: "ba", streamId: "ba-social", category: "Major", semester: 2, name: "Physical Geography", code: "GEO-MJ-201" },
  { id: "ba-soc-3", courseId: "ba", streamId: "ba-social", category: "Major", semester: 3, name: "Foundations of Sociology", code: "SOC-MJ-301" },
  { id: "ba-psy-1", courseId: "ba", streamId: "ba-social", category: "Minor", semester: 1, name: "Introduction to Psychology (Minor)", code: "PSY-MN-101" },
  { id: "ba-pub-2", courseId: "ba", streamId: "ba-social", category: "Minor", semester: 2, name: "Public Administration (Minor)", code: "PUB-MN-201" },

  /* ============ B.A — HUMANITIES & LANGUAGES ============ */
  { id: "ba-eng-1", courseId: "ba", streamId: "ba-humanities", category: "Major", semester: 1, name: "English Literature & Poetry", code: "ENG-MJ-101" },
  { id: "ba-hin-1", courseId: "ba", streamId: "ba-humanities", category: "Major", semester: 1, name: "Hindi Sahitya Ka Itihas", code: "HIN-MJ-101" },
  { id: "ba-san-2", courseId: "ba", streamId: "ba-humanities", category: "Major", semester: 2, name: "Sanskrit Vyakaran & Sahitya", code: "SAN-MJ-201" },
  { id: "ba-def-1", courseId: "ba", streamId: "ba-humanities", category: "Minor", semester: 1, name: "Defence Studies (Minor)", code: "DEF-MN-101" },
  { id: "ba-sec-1", courseId: "ba", streamId: "ba-humanities", category: "MDC/SEC/AEC/VAC", semester: 2, name: "Anuvad Kaushal (SEC)", code: "SEC-HIN-201" },

  /* ============ B.COM — GENERAL / HONS. ============ */
  { id: "bc-fa-1", courseId: "bcom", streamId: "bcom-general", category: "Major", semester: 1, name: "Financial Accounting", code: "COM-MJ-101" },
  { id: "bc-bom-1", courseId: "bcom", streamId: "bcom-general", category: "Major", semester: 1, name: "Business Organization & Management", code: "COM-MJ-102" },
  { id: "bc-bl-2", courseId: "bcom", streamId: "bcom-general", category: "Major", semester: 2, name: "Business Law", code: "COM-MJ-201" },
  { id: "bc-ca-3", courseId: "bcom", streamId: "bcom-general", category: "Major", semester: 3, name: "Corporate Accounting", code: "COM-MJ-301" },
  { id: "bc-tax-4", courseId: "bcom", streamId: "bcom-general", category: "Major", semester: 4, name: "Income Tax Law & Practice", code: "COM-MJ-401" },
  { id: "bc-min-1", courseId: "bcom", streamId: "bcom-general", category: "Minor", semester: 2, name: "Business Mathematics & Statistics (Minor)", code: "COM-MN-201" },
  { id: "bc-sec-1", courseId: "bcom", streamId: "bcom-general", category: "MDC/SEC/AEC/VAC", semester: 1, name: "Digital & Financial Literacy (VAC)", code: "VAC-COM-101" },

  /* ============ B.COM — LOGISTICS & SCM ============ */
  { id: "bcl-scm-1", courseId: "bcom", streamId: "bcom-logistics", category: "Major", semester: 1, name: "Fundamentals of Logistics & SCM", code: "SCM-MJ-101" },
  { id: "bcl-eco-2", courseId: "bcom", streamId: "bcom-logistics", category: "Major", semester: 2, name: "E-Commerce Operations", code: "SCM-MJ-201" },
  { id: "bcl-dm-3", courseId: "bcom", streamId: "bcom-logistics", category: "Minor", semester: 3, name: "Digital Marketing (Minor)", code: "SCM-MN-301" },

  /* ============ BCA ============ */
  { id: "bca-101", courseId: "bca", streamId: "bca-core", category: "Major", semester: 1, name: "Computer & Programming Fundamentals", code: "BCA-MJ-101" },
  { id: "bca-102", courseId: "bca", streamId: "bca-core", category: "Major", semester: 1, name: "PC Software & Office Automation", code: "BCA-MJ-102" },
  { id: "bca-201", courseId: "bca", streamId: "bca-core", category: "Major", semester: 2, name: "Object Oriented Programming (C++)", code: "BCA-MJ-201" },
  { id: "bca-301", courseId: "bca", streamId: "bca-core", category: "Major", semester: 3, name: "Data Structures", code: "BCA-MJ-301" },
  { id: "bca-302", courseId: "bca", streamId: "bca-core", category: "Major", semester: 3, name: "Database Management System (DBMS)", code: "BCA-MJ-302" },
  { id: "bca-401", courseId: "bca", streamId: "bca-core", category: "Major", semester: 4, name: "Web Designing (HTML, CSS, JS)", code: "BCA-MJ-401" },
  { id: "bca-min-1", courseId: "bca", streamId: "bca-core", category: "Minor", semester: 1, name: "Foundational Mathematics (Minor)", code: "MAT-BCA-101" },
  { id: "bca-sec-1", courseId: "bca", streamId: "bca-core", category: "MDC/SEC/AEC/VAC", semester: 2, name: "Python Programming Basics (SEC)", code: "SEC-BCA-201" },

  /* ============ BBA ============ */
  { id: "bba-101", courseId: "bba", streamId: "bba-core", category: "Major", semester: 1, name: "Principles of Management", code: "BBA-MJ-101" },
  { id: "bba-102", courseId: "bba", streamId: "bba-core", category: "Major", semester: 1, name: "Business Economics", code: "BBA-MJ-102" },
  { id: "bba-201", courseId: "bba", streamId: "bba-core", category: "Major", semester: 2, name: "Organizational Behavior", code: "BBA-MJ-201" },
  { id: "bba-301", courseId: "bba", streamId: "bba-core", category: "Major", semester: 3, name: "Marketing Management", code: "BBA-MJ-301" },
  { id: "bba-401", courseId: "bba", streamId: "bba-core", category: "Major", semester: 4, name: "Human Resource Management", code: "BBA-MJ-401" },
  { id: "bba-min-1", courseId: "bba", streamId: "bba-core", category: "Minor", semester: 1, name: "Financial Accounting for Managers (Minor)", code: "BBA-MN-101" },
  { id: "bba-sec-1", courseId: "bba", streamId: "bba-core", category: "MDC/SEC/AEC/VAC", semester: 2, name: "Entrepreneurship Development (SEC)", code: "SEC-BBA-201" }
];

/* Sample IGU Question Paper Image Generator */
(function () {
  function generatePaperPageImage(opts) {
    const W = 720, H = 1000;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#faf8f3";
    ctx.fillRect(0, 0, W, H);

    const grad = ctx.createLinearGradient(18, 0, W - 18, 0);
    grad.addColorStop(0, "#2563eb");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#dc2626");
    ctx.fillStyle = grad;
    ctx.fillRect(18, 18, W - 36, 6);

    ctx.strokeStyle = "#dcd6c8"; ctx.lineWidth = 3;
    ctx.strokeRect(18, 24, W - 36, H - 42);

    ctx.fillStyle = "#6b7280"; ctx.font = "600 13px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "right";
    ctx.fillText("Roll No. [ ______________ ]", W - 46, 58);

    ctx.textAlign = "center";
    ctx.fillStyle = "#1e3a8a"; ctx.font = "700 21px Georgia, serif";
    ctx.fillText("INDIRA GANDHI UNIVERSITY, MEERPUR (REWARI)", W / 2, 100);
    ctx.font = "600 15px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#374151";
    ctx.fillText(`${opts.courseName} (${opts.streamName}) — Semester ${opts.semester} • ${opts.year}`, W / 2, 130);
    ctx.font = "700 19px Georgia, serif"; ctx.fillStyle = "#111827";
    ctx.fillText(`${opts.subjectCode}: ${opts.subjectName}`, W / 2, 166);
    ctx.font = "700 13px 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = opts.category === "Minor" ? "#b45309" : "#dc2626";
    ctx.fillText(`[ NEP 2020 • ${opts.category.toUpperCase()} • ${opts.type.toUpperCase()} EXAM — SAMPLE ]`, W / 2, 194);

    ctx.strokeStyle = "#374151"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, 214); ctx.lineTo(W - 46, 214); ctx.stroke();
    ctx.font = "700 14px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#1f2937";
    ctx.textAlign = "left"; ctx.fillText(`Time: ${opts.type === "Mid-Sem" ? "1.5 Hours" : "3 Hours"}`, 48, 238);
    ctx.textAlign = "right"; ctx.fillText(`Max. Marks: ${opts.type === "Mid-Sem" ? "20 / 30" : "70"}`, W - 48, 238);
    ctx.beginPath(); ctx.moveTo(46, 250); ctx.lineTo(W - 46, 250); ctx.stroke();

    ctx.textAlign = "left"; ctx.font = "italic 13px Georgia, serif"; ctx.fillStyle = "#4b5563";
    ctx.fillText("Note: Attempt all questions as per IGU NEP 2020 examination pattern.", 48, 280);

    let y = 326;
    ctx.font = "700 16px Georgia, serif"; ctx.fillStyle = "#1e3a8a"; ctx.textAlign = "center";
    ctx.fillText(opts.sectionTitle, W / 2, y); y += 38;

    ctx.textAlign = "left"; ctx.font = "500 15px Georgia, serif"; ctx.fillStyle = "#1f2937";
    opts.questions.forEach((q, idx) => {
      const words = `${idx + 1}.  ${q}`.split(" ");
      let line = "";
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > W - 110) { ctx.fillText(line, 52, y); line = "     " + word; y += 24; }
        else line = test;
      });
      if (line) { ctx.fillText(line, 52, y); y += 34; }
      if (y < H - 120) {
        ctx.fillStyle = "#6b7280"; ctx.font = "italic 13px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "right";
        ctx.fillText(`[${opts.marksLabel}]`, W - 52, y - 12);
        ctx.textAlign = "left"; ctx.fillStyle = "#1f2937"; ctx.font = "500 15px Georgia, serif"; y += 14;
      }
    });

    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.45);
    ctx.font = "700 44px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "rgba(37, 99, 235, 0.05)";
    ctx.textAlign = "center"; ctx.fillText("IGU SAMPLE PYQ", 0, 0); ctx.restore();

    ctx.textAlign = "center"; ctx.font = "600 13px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#6b7280";
    ctx.fillText(`— Page ${opts.page} of ${opts.totalPages} —`, W / 2, H - 46);
    return canvas.toDataURL("image/jpeg", 0.86);
  }

  window.buildInitialSamplePapers = function () {
    const specs = [
      {
        id: "igu-phy-mj-101-2024", courseId: "bsc", courseName: "B.Sc", streamId: "bsc-physical", streamName: "Physical Science",
        semester: 1, subjectId: "phy-maj-1", subjectName: "Mechanics & Properties of Matter", subjectCode: "PHY-MJ-101",
        category: "Major", year: 2024, type: "Main", uploader: "Admin", createdAt: "2026-12-22T10:30:00Z",
        pages: [
          { sectionTitle: "UNIT — I & II (Work, Energy & Inertia)", marksLabel: "14 Marks", questions: ["State and prove the Work-Energy theorem for a variable force.", "Derive moment of inertia of a solid sphere about its diameter.", "Explain conservative and non-conservative forces with examples.", "State Kepler's laws and deduce Newton's law of gravitation."] },
          { sectionTitle: "UNIT — III & IV (Elasticity & Relativity)", marksLabel: "14 Marks", questions: ["Establish relation between Young's modulus (Y), bulk modulus (K) and Poisson's ratio.", "Explain Michelson-Morley experiment and its negative result.", "Derive Lorentz transformation equations and discuss length contraction.", "What is torsion pendulum? Derive time period expression."] }
        ]
      },
      {
        id: "igu-ps-min-101-2024", courseId: "bsc", courseName: "B.Sc", streamId: "bsc-physical", streamName: "Physical Science",
        semester: 1, subjectId: "ps-min-1", subjectName: "Problem Solving using C", subjectCode: "CS-MN-101",
        category: "Minor", year: 2024, type: "Main", uploader: "Sahil (Student)", createdAt: "2026-12-21T09:15:00Z",
        pages: [{ sectionTitle: "MINOR ELECTIVE — C PROGRAMMING", marksLabel: "10 Marks", questions: ["Explain the structure of a C program and basic data types.", "Differentiate between while, do-while, and for loops.", "Write a C program to check if a number is prime.", "Explain call by value and call by reference with examples."] }]
      },
      {
        id: "igu-bot-mj-101-2024", courseId: "bsc", courseName: "B.Sc", streamId: "bsc-life", streamName: "Life Science",
        semester: 1, subjectId: "bot-maj-1", subjectName: "Plant Diversity & Lower Plants", subjectCode: "BOT-MJ-101",
        category: "Major", year: 2024, type: "Main", uploader: "Pooja (Student)", createdAt: "2026-12-20T14:10:00Z",
        pages: [{ sectionTitle: "SECTION — A & B (Algae, Fungi & Bryophytes)", marksLabel: "14 Marks", questions: ["Describe thallus organization and reproduction in Volvox.", "Give economic importance of fungi in medicine and agriculture.", "Compare life cycles of Riccia and Marchantia.", "Write short notes on Lichens and ecological significance."] }]
      },
      {
        id: "igu-zoo-mj-101-2024", courseId: "bsc", courseName: "B.Sc", streamId: "bsc-life", streamName: "Life Science",
        semester: 1, subjectId: "zoo-maj-1", subjectName: "Animal Diversity — Non-Chordata", subjectCode: "ZOO-MJ-101",
        category: "Major", year: 2024, type: "Mid-Sem", uploader: "Admin", createdAt: "2026-12-19T12:00:00Z",
        pages: [{ sectionTitle: "MID-SEMESTER EXAM (Non-Chordata)", marksLabel: "5 Marks", questions: ["Explain the canal system in Sycon (Porifera).", "Describe polymorphism in Obelia with diagram.", "Discuss parasitic adaptations in Taenia solium.", "Write general characteristics of Phylum Arthropoda."] }]
      },
      {
        id: "igu-ba-pol-101-2024", courseId: "ba", courseName: "B.A", streamId: "ba-social", streamName: "Social Sciences",
        semester: 1, subjectId: "ba-pol-1", subjectName: "Indian Constitution", subjectCode: "POL-MJ-101",
        category: "Major", year: 2024, type: "Main", uploader: "Ritu (Student)", createdAt: "2026-12-18T11:30:00Z",
        pages: [{ sectionTitle: "SECTION — A (Indian Constitution)", marksLabel: "14 Marks", questions: ["Discuss salient features of the Indian Constitution.", "Explain Fundamental Rights under Part III.", "Compare DPSP with Fundamental Rights.", "Explain powers and functions of President of India."] }]
      },
      {
        id: "igu-bca-301-2024", courseId: "bca", courseName: "BCA", streamId: "bca-core", streamName: "Computer Applications",
        semester: 3, subjectId: "bca-301", subjectName: "Data Structures", subjectCode: "BCA-MJ-301",
        category: "Major", year: 2024, type: "Main", uploader: "Admin", createdAt: "2026-12-17T15:40:00Z",
        pages: [{ sectionTitle: "SECTION — A (Stacks, Queues & Trees)", marksLabel: "14 Marks", questions: ["Explain linear and non-linear data structures.", "Convert A + (B * C - D) into postfix using stack.", "Write algorithm to insert a node in singly linked list.", "Construct BST from: 50, 30, 70, 20, 40, 60, 80."] }]
      }
    ];
    return specs.map((spec) => ({
      id: spec.id, courseId: spec.courseId, streamId: spec.streamId, semester: spec.semester,
      subjectId: spec.subjectId, year: spec.year, type: spec.type, uploader: spec.uploader,
      status: "approved", createdAt: spec.createdAt, isSample: true,
      pages: spec.pages.map((pg, idx) => ({
        name: `${spec.subjectCode}_${spec.year}_${spec.type}_p${idx + 1}.jpg`,
        dataUrl: generatePaperPageImage({
          courseName: spec.courseName, streamName: spec.streamName, semester: spec.semester,
          subjectName: spec.subjectName, subjectCode: spec.subjectCode, category: spec.category,
          year: spec.year, type: spec.type, sectionTitle: pg.sectionTitle, marksLabel: pg.marksLabel,
          questions: pg.questions, page: idx + 1, totalPages: spec.pages.length
        })
      }))
    }));
  };
})();
