/* ============================================================
   IGU Meerpur UG PaperHub — Application Logic (v3)
   Features:
   - Strictly 3 Fixed Admins (NO signup), full Add/Edit/Delete control
   - All Student Add/Delete requests (Course, Stream/Class, Subject, Paper)
     go through Admin Approval Queue
   - Contact Us form + Admin Messages Inbox
   - Redesigned clean Step-1 Semester + Step-2 Category subject menu
     (NO "All Sem" / NO "All Subjects" clutter!)
   - Real sliding nav pill (Home / Courses / Admin) + Mobile bottom dock
   - IndexedDB persistence (fresh DB v3) + Offline multi-page PDF export
   ============================================================ */

(function () {
  "use strict";

  const DB_NAME = "IGUPaperPortalDB_v4";
  const DB_VERSION = 1;
  const MAX_UPLOAD_PAGES = 15;

  const state = {
    db: null,
    courses: [],
    streams: [],
    subjects: [],
    papers: [],
    requests: [],   // unified approval queue: add_course, delete_course, add_stream, delete_stream, add_subject, delete_subject, add_paper, delete_paper
    messages: [],   // Contact Us messages
    requireApproval: true, // Always ON — cannot be disabled
    theme: "light",
    currentAdmin: null, // null or { id, name }
    route: { view: "home", courseId: null, streamId: null, subjectId: null },
    activeNavTab: "home",
    previousNavTab: "home",
    streamSelectedSem: 1,
    streamSelectedCat: "Major",
    streamSearchQuery: "",
    subjectFilterYear: "all",
    subjectFilterType: "all",
    uploadImages: [],     // Direct upload queue: { name, mimeType, base64, dataUrl, isPdf }
    uploadDriveLinks: [], // Drive link queue: parsed GoogleDriveService pages
    uploadMode: "drive-link",
    uploadExamType: "Main",
    addingNewSubject: false,
    entityModalCtx: null, // { mode: 'add'|'edit', kind: 'course'|'stream'|'subject', item?, prefill? }
    deleteReqCtx: null,   // { kind, id, label }
    manageScope: "courses",
    viewer: { paper: null, pageIndex: 0, zoom: 1, rotation: 0 }
  };

  const $ = (id) => document.getElementById(id);

  // ---------------- Sliding Nav Pill ----------------
  function setActiveNavTab(tab) {
    state.activeNavTab = tab;
    const buttons = Array.from(document.querySelectorAll("#navLinks .nav-link"));
    const slider = $("navSlider");
    let activeBtn = null;
    buttons.forEach((btn) => {
      const m = btn.dataset.tab === tab;
      btn.classList.toggle("active", m);
      if (m) activeBtn = btn;
    });
    if (!activeBtn || !slider) return;
    slider.style.setProperty("--slider-color", tab === "courses" ? "var(--yellow)" : tab === "admin" ? "var(--red)" : "var(--blue)");
    const pRect = $("navLinks").getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    if (!bRect.width) return;
    slider.style.width = `${bRect.width}px`;
    slider.style.transform = `translateX(${bRect.left - pRect.left}px)`;
  }

  // ---------------- IndexedDB Wrapper ----------------
  function openDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        ["courses", "streams", "subjects", "papers", "requests", "messages", "settings"].forEach((name) => {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: name === "settings" ? "key" : "id" });
          }
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  const idbGetAll = (store) => new Promise((res) => {
    if (!state.db) return res([]);
    const req = state.db.transaction(store, "readonly").objectStore(store).getAll();
    req.onsuccess = () => res(req.result || []);
    req.onerror = () => res([]);
  });

  const idbPut = (store, val) => new Promise((res) => {
    if (!state.db) return res(false);
    const tx = state.db.transaction(store, "readwrite");
    tx.objectStore(store).put(val);
    tx.oncomplete = () => res(true);
    tx.onerror = () => res(false);
  });

  const idbDelete = (store, key) => new Promise((res) => {
    if (!state.db) return res(false);
    const tx = state.db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => res(true);
    tx.onerror = () => res(false);
  });

  // ---------------- Utilities ----------------
  function escapeHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const getCourse = (id) => state.courses.find((c) => c.id === id) || null;
  const getStream = (id) => state.streams.find((s) => s.id === id) || null;
  const getSubject = (id) => state.subjects.find((s) => s.id === id) || null;
  const getCourseStreams = (cid) => state.streams.filter((s) => s.courseId === cid);
  const getApprovedPapers = () => state.papers.filter((p) => p.status === "approved");
  const isAdmin = () => Boolean(state.currentAdmin);
  const useCloud = () => Boolean(window.SupabaseService && window.SupabaseService.isEnabled());
  const sb = () => window.SupabaseService;

  function categoryClass(cat) {
    if (cat === "Major") return "major";
    if (cat === "Minor") return "minor";
    return "common";
  }

  const gd = () => window.GoogleDriveService;
  const isDrivePaper = (p) => Boolean(p?.pages?.[0]?.source === "gdrive" || p?.pages?.[0]?.driveFileId);
  const getPaperThumb = (p, fallbackLabel) => {
    const pg = p?.pages?.[0];
    if (!pg) return gd().buildFallbackThumbSvg(fallbackLabel);
    if (pg.thumbUrl) return pg.thumbUrl;
    return pg.dataUrl || gd().buildFallbackThumbSvg(fallbackLabel);
  };

  function showToast(msg, type = "info") {
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    $("toastContainer").appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0"; el.style.transform = "translateY(8px)"; el.style.transition = "all 200ms ease";
      setTimeout(() => el.remove(), 220);
    }, 3300);
  }

  function triggerDownload(url, filename) {
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function imageToJpegInfo(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const maxSide = 1600;
        let w = img.naturalWidth, h = img.naturalHeight;
        if (w > maxSide || h > maxSide) {
          const r = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * r); h = Math.round(h * r);
        }
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        resolve({ dataUrl: c.toDataURL("image/jpeg", 0.85), width: w, height: h });
      };
      img.onerror = reject; img.src = dataUrl;
    });
  }

  function base64ToUint8Array(b64) {
    const raw = atob(b64), arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  async function downloadPaperAsPdf(paper) {
    const sub = getSubject(paper.subjectId);
    const filename = `IGU_${sub ? sub.code : "PAPER"}_${paper.year}_${paper.type}.pdf`;
    showToast("PDF ready ho raha hai...", "info");
    try {
      const encoder = new TextEncoder(), chunks = [], offsets = [0];
      let byteLength = 0;
      const pushBytes = (b) => { chunks.push(b); byteLength += b.length; };
      const pushStr = (s) => pushBytes(encoder.encode(s));

      pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
      const jpegPages = [];
      for (const p of paper.pages) {
        const info = await imageToJpegInfo(p.dataUrl);
        jpegPages.push({ bytes: base64ToUint8Array(info.dataUrl.split(",")[1]), width: info.width, height: info.height });
      }
      const totalObjs = 2 + jpegPages.length * 3;
      const startObj = (num) => { offsets[num] = byteLength; pushStr(`${num} 0 obj\n`); };
      startObj(1); pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
      startObj(2); pushStr(`<< /Type /Pages /Kids [ ${jpegPages.map((_, i) => `${5 + i * 3} 0 R`).join(" ")} ] /Count ${jpegPages.length} >>\nendobj\n`);

      const pdfW = 595.28, pdfH = 841.89;
      jpegPages.forEach((pg, i) => {
        const imgNum = 3 + i * 3, cNum = 4 + i * 3, pNum = 5 + i * 3;
        startObj(imgNum);
        pushStr(`<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`);
        pushBytes(pg.bytes); pushStr("\nendstream\nendobj\n");
        const sc = Math.min((pdfW - 24) / pg.width, (pdfH - 24) / pg.height);
        const dw = (pg.width * sc).toFixed(2), dh = (pg.height * sc).toFixed(2);
        const cb = encoder.encode(`q\n${dw} 0 0 ${dh} ${((pdfW - dw) / 2).toFixed(2)} ${((pdfH - dh) / 2).toFixed(2)} cm\n/Im${i} Do\nQ\n`);
        startObj(cNum); pushStr(`<< /Length ${cb.length} >>\nstream\n`); pushBytes(cb); pushStr("endstream\nendobj\n");
        startObj(pNum); pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW} ${pdfH}] /Resources << /XObject << /Im${i} ${imgNum} 0 R >> >> /Contents ${cNum} 0 R >>\nendobj\n`);
      });

      const xref = byteLength;
      pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
      for (let i = 1; i <= totalObjs; i++) pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
      pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
      const url = URL.createObjectURL(new Blob(chunks, { type: "application/pdf" }));
      triggerDownload(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Downloaded ${filename}`, "success");
    } catch (_) {
      showToast("PDF download failed — JPG page download try karein.", "danger");
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("igu_paperhub_theme", theme); } catch (_) {}
  }

  function updatePendingBadges() {
    const reqCount = state.requests.length;
    const msgCount = state.messages.filter((m) => !m.read).length;
    const total = reqCount + msgCount;
    const badge = $("pendingBadge");
    badge.textContent = String(total);
    badge.classList.toggle("hidden", total === 0);

    $("tabReqCount").textContent = String(reqCount);
    $("tabReqCount").classList.toggle("hidden", reqCount === 0);
    $("tabMsgCount").textContent = String(msgCount);
    $("tabMsgCount").classList.toggle("hidden", msgCount === 0);
  }

  // ---------------- Routing ----------------
  function parseHash() {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw || raw === "home") return { view: "home", courseId: null, streamId: null, subjectId: null };
    if (raw === "courses") return { view: "home", courseId: null, streamId: null, subjectId: null, scrollCourses: true };
    const parts = raw.split("/");
    if (parts[0] === "course" && parts[1] && getCourse(parts[1])) {
      const sts = getCourseStreams(parts[1]);
      if (sts.length === 1) return { view: "stream", courseId: parts[1], streamId: sts[0].id, subjectId: null };
      return { view: "course", courseId: parts[1], streamId: null, subjectId: null };
    }
    if (parts[0] === "stream" && parts[1] && getStream(parts[1])) {
      const st = getStream(parts[1]);
      return { view: "stream", courseId: st.courseId, streamId: st.id, subjectId: null };
    }
    if (parts[0] === "subject" && parts[1] && getSubject(parts[1])) {
      const sub = getSubject(parts[1]);
      return { view: "subject", courseId: sub.courseId, streamId: sub.streamId, subjectId: sub.id };
    }
    return { view: "home", courseId: null, streamId: null, subjectId: null };
  }

  function navigate(route) {
    if (route.view === "home") window.location.hash = route.scrollCourses ? "courses" : "home";
    else if (route.view === "course") window.location.hash = `course/${route.courseId}`;
    else if (route.view === "stream") window.location.hash = `stream/${route.streamId}`;
    else if (route.view === "subject") window.location.hash = `subject/${route.subjectId}`;
    renderFromRoute(route);
  }

  function renderFromRoute(route) {
    const changedStream = route.streamId !== state.route.streamId;
    const changedSubject = route.subjectId !== state.route.subjectId;
    state.route = route;

    if (changedStream && route.streamId) {
      const subs = state.subjects.filter((s) => s.streamId === route.streamId);
      const firstSem = subs.length ? Math.min(...subs.map((s) => s.semester)) : 1;
      state.streamSelectedSem = firstSem;
      const semCats = subs.filter((s) => s.semester === firstSem).map((s) => s.category);
      state.streamSelectedCat = semCats.includes("Major") ? "Major" : (semCats[0] || "Major");
      state.streamSearchQuery = "";
      $("subjectSearchInput").value = "";
    }
    if (changedSubject) {
      state.subjectFilterYear = "all";
      state.subjectFilterType = "all";
    }

    document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
    setActiveNavTab(route.view === "home" && !route.scrollCourses ? "home" : "courses");

    if (route.view === "home") {
      $("viewHome").classList.add("active");
      renderHome();
      if (route.scrollCourses) setTimeout(() => $("coursesSection").scrollIntoView({ behavior: "smooth" }), 60);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (route.view === "course") {
      $("viewCourse").classList.add("active");
      renderCourseStreamsView(route.courseId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (route.view === "stream") {
      $("viewStream").classList.add("active");
      renderStreamSubjectsView(route.streamId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (route.view === "subject") {
      $("viewSubject").classList.add("active");
      renderSubjectPapersView(route.subjectId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    updatePendingBadges();
  }

  // ---------------- View 1: Home / Courses ----------------
  function renderHome() {
    const approved = getApprovedPapers();
    $("statCourses").textContent = state.courses.length;
    $("statStreams").textContent = state.streams.length;
    $("statSubjects").textContent = state.subjects.length;
    $("statPapers").textContent = approved.length;

    const grid = $("coursesGrid");
    const courseCards = state.courses.map((course) => {
      const streams = getCourseStreams(course.id);
      const subCount = state.subjects.filter((s) => s.courseId === course.id).length;
      const paperCount = approved.filter((p) => p.courseId === course.id).length;
      const chips = streams.map((st) => `<span class="stream-mini-chip">${escapeHtml(st.name)}</span>`).join("");

      return `
        <div class="course-card neu-raised accent-${course.accent || "blue"}" data-open-course="${escapeHtml(course.id)}" role="button" tabindex="0">
          <div class="course-card-top">
            <span class="course-icon" aria-hidden="true">${course.icon || "📘"}</span>
            <div class="top-right-group">
              <span class="tag ${course.accent === "yellow" ? "tag-yellow" : course.accent === "red" ? "tag-red" : ""}">${course.semesters} Sem</span>
              <button class="card-del-btn" type="button" data-del-course="${escapeHtml(course.id)}" title="Request delete course">🗑</button>
            </div>
          </div>
          <div>
            <h3>${escapeHtml(course.name)}</h3>
            <p class="course-desc">${escapeHtml(course.description || course.fullName)}</p>
          </div>
          <div class="stream-chip-list">${chips || `<span class="stream-mini-chip">No stream yet</span>`}</div>
          <div class="course-footer">
            <span>${subCount} Subjects • ${paperCount} Papers</span>
            <span class="course-arrow">${streams.length > 1 ? "Select Stream →" : "Open →"}</span>
          </div>
        </div>
      `;
    }).join("");

    const addCourseCard = `
      <button class="add-entity-card" type="button" id="homeAddCourseCard">
        <span class="add-plus">+</span>
        <strong>Add New Course</strong>
        <span>Course list mein nahi hai? Naya course &amp; semesters add karein (Admin approval par live).</span>
      </button>
    `;

    grid.innerHTML = courseCards + addCourseCard;

    grid.querySelectorAll("[data-open-course]").forEach((card) => {
      const open = () => {
        const cid = card.dataset.openCourse;
        const sts = getCourseStreams(cid);
        if (sts.length === 1) navigate({ view: "stream", courseId: cid, streamId: sts[0].id });
        else navigate({ view: "course", courseId: cid });
      };
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-del-course]")) return;
        open();
      });
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });

    grid.querySelectorAll("[data-del-course]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const c = getCourse(btn.dataset.delCourse);
        if (c) openDeleteReqModal("course", c.id, `${c.name} (${c.fullName})`);
      });
    });

    $("homeAddCourseCard").addEventListener("click", () => openEntityModal("add", "course"));
  }

  // ---------------- Global Live Search ----------------
  function renderGlobalSearch() {
    const q = $("globalSearchInput").value.trim().toLowerCase();
    $("globalSearchClear").classList.toggle("hidden", !q);
    const box = $("globalSearchResults");
    if (!q) { box.classList.add("hidden"); box.innerHTML = ""; return; }

    const approved = getApprovedPapers(), matches = [];
    state.courses.forEach((c) => {
      if (`${c.name} ${c.fullName}`.toLowerCase().includes(q)) {
        matches.push({ kind: "course", id: c.id, title: `${c.icon} ${c.name} — ${c.fullName}`, meta: `${c.semesters} Semesters`, badge: "Course", cls: "" });
      }
    });
    state.streams.forEach((st) => {
      if (`${st.name} ${st.description}`.toLowerCase().includes(q)) {
        const c = getCourse(st.courseId);
        matches.push({ kind: "stream", id: st.id, title: `${st.icon} ${c ? c.name : ""} — ${st.name}`, meta: `${state.subjects.filter((s) => s.streamId === st.id).length} Subjects`, badge: "Stream", cls: "tag-yellow" });
      }
    });
    state.subjects.forEach((s) => {
      if (`${s.name} ${s.code} ${s.category} sem ${s.semester}`.toLowerCase().includes(q)) {
        const c = getCourse(s.courseId), st = getStream(s.streamId);
        const cnt = approved.filter((p) => p.subjectId === s.id).length;
        matches.push({ kind: "subject", id: s.id, title: s.name, meta: `${c ? c.name : ""} • ${st ? st.name : ""} • Sem ${s.semester} • ${cnt} Papers`, badge: s.category === "Major" ? "Major" : s.category === "Minor" ? "Minor" : "NEP", cls: `tag-${categoryClass(s.category)}` });
      }
    });

    box.classList.remove("hidden");
    if (!matches.length) {
      box.innerHTML = `<div style="padding:14px;text-align:center" class="muted small">Koi match nahi mila "${escapeHtml(q)}" ke liye.</div>`;
      return;
    }
    box.innerHTML = matches.slice(0, 12).map((m) => `
      <button class="search-item" type="button" data-kind="${m.kind}" data-id="${escapeHtml(m.id)}">
        <div><div class="search-item-title">${escapeHtml(m.title)}</div><div class="search-item-meta">${escapeHtml(m.meta)}</div></div>
        <span class="tag ${m.cls}">${m.badge}</span>
      </button>
    `).join("");
    box.querySelectorAll(".search-item").forEach((btn) => btn.addEventListener("click", () => {
      const { kind, id } = btn.dataset;
      box.classList.add("hidden"); $("globalSearchInput").value = ""; $("globalSearchClear").classList.add("hidden");
      if (kind === "course") {
        const sts = getCourseStreams(id);
        if (sts.length === 1) navigate({ view: "stream", courseId: id, streamId: sts[0].id });
        else navigate({ view: "course", courseId: id });
      } else if (kind === "stream") {
        const st = getStream(id); if (st) navigate({ view: "stream", courseId: st.courseId, streamId: st.id });
      } else if (kind === "subject") {
        const sub = getSubject(id); if (sub) navigate({ view: "subject", courseId: sub.courseId, streamId: sub.streamId, subjectId: sub.id });
      }
    }));
  }

  // ---------------- View 2: Course -> Streams / Classes ----------------
  function renderCourseStreamsView(courseId) {
    const course = getCourse(courseId);
    if (!course) return navigate({ view: "home" });
    const streams = getCourseStreams(courseId);
    const approved = getApprovedPapers();

    $("courseBreadcrumbs").innerHTML = `
      <button class="crumb-link" type="button" id="crumbHomeFromCourse">Home</button>
      <span>›</span><span>${escapeHtml(course.name)}</span>
    `;
    $("crumbHomeFromCourse").addEventListener("click", () => navigate({ view: "home" }));
    $("courseHeaderIcon").textContent = course.icon || "📘";
    $("courseHeaderTitle").textContent = `${course.name} — Classes / Streams`;
    $("courseHeaderMeta").textContent = `${course.fullName} • ${course.semesters} Semesters • ${streams.length} Classes`;

    const grid = $("streamsGrid");
    const cards = streams.map((st) => {
      const subs = state.subjects.filter((s) => s.streamId === st.id);
      const majorCnt = subs.filter((s) => s.category === "Major").length;
      const minorCnt = subs.filter((s) => s.category === "Minor").length;
      const paperCnt = approved.filter((p) => p.streamId === st.id).length;
      const chips = (st.highlights || []).map((h) => `<span class="stream-mini-chip">${escapeHtml(h)}</span>`).join("");

      return `
        <div class="stream-card neu-raised accent-${st.accent || "blue"}" data-open-stream="${escapeHtml(st.id)}" role="button" tabindex="0">
          <div class="course-card-top">
            <span class="course-icon">${st.icon || "📂"}</span>
            <div class="top-right-group">
              <span class="tag ${st.accent === "yellow" ? "tag-yellow" : st.accent === "red" ? "tag-red" : ""}">${st.semesters || course.semesters} Sem • ${paperCnt} Papers</span>
              <button class="card-del-btn" type="button" data-del-stream="${escapeHtml(st.id)}" title="Request delete class/stream">🗑</button>
            </div>
          </div>
          <div>
            <h3>${escapeHtml(st.name)}</h3>
            <p class="course-desc">${escapeHtml(st.description || "Subjects inside this class/stream")}</p>
          </div>
          <div class="stream-chip-list">${chips}</div>
          <div class="course-footer">
            <span>${majorCnt} Major • ${minorCnt} Minor</span>
            <span class="course-arrow">Open Class →</span>
          </div>
        </div>
      `;
    }).join("");

    const addStreamCard = `
      <button class="add-entity-card yellow-add" type="button" id="gridAddStreamCard">
        <span class="add-plus">+</span>
        <strong>Add New Class / Stream</strong>
        <span>${escapeHtml(course.name)} mein nayi class ya stream add karne ke liye request bhejein.</span>
      </button>
    `;

    grid.innerHTML = cards + addStreamCard;

    grid.querySelectorAll("[data-open-stream]").forEach((card) => {
      const open = () => navigate({ view: "stream", courseId, streamId: card.dataset.openStream });
      card.addEventListener("click", (e) => { if (!e.target.closest("[data-del-stream]")) open(); });
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });

    grid.querySelectorAll("[data-del-stream]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const st = getStream(btn.dataset.delStream);
        if (st) openDeleteReqModal("stream", st.id, `${course.name} — ${st.name}`);
      });
    });

    $("gridAddStreamCard").addEventListener("click", () => openEntityModal("add", "stream", null, { courseId }));
  }

  // ---------------- View 3: REDESIGNED Stream -> Subjects (NO All Sem / NO All Subjects!) ----------------
  function renderStreamSubjectsView(streamId) {
    const stream = getStream(streamId);
    if (!stream) return navigate({ view: "home" });
    const course = getCourse(stream.courseId);
    const courseStreams = getCourseStreams(stream.courseId);
    const approved = getApprovedPapers();
    const streamSubjects = state.subjects.filter((s) => s.streamId === streamId);
    const totalSems = Number(stream.semesters || course.semesters || 6);

    // Clamp selected semester if course/stream changed
    if (state.streamSelectedSem < 1 || state.streamSelectedSem > totalSems) state.streamSelectedSem = 1;

    const crumbs = [`<button class="crumb-link" type="button" id="crumbHomeFromStream">Home</button>`];
    if (courseStreams.length > 1) {
      crumbs.push(`<span>›</span><button class="crumb-link" type="button" id="crumbCourseFromStream">${escapeHtml(course.name)}</button>`);
      crumbs.push(`<span>›</span><span>${escapeHtml(stream.name)}</span>`);
    } else {
      crumbs.push(`<span>›</span><span>${escapeHtml(course.name)}</span>`);
    }
    $("streamBreadcrumbs").innerHTML = crumbs.join("");
    $("crumbHomeFromStream").addEventListener("click", () => navigate({ view: "home" }));
    if ($("crumbCourseFromStream")) $("crumbCourseFromStream").addEventListener("click", () => navigate({ view: "course", courseId: course.id }));

    $("streamHeaderIcon").textContent = stream.icon || "📂";
    $("streamHeaderTitle").textContent = `${course.name} — ${stream.name}`;
    $("streamHeaderMeta").textContent = `${totalSems} Semesters • Pehle Semester chunein, phir Category (Major / Minor / NEP)`;
    $("streamSemCountHint").textContent = `(${totalSems} Semesters)`;

    // STEP 1: Dedicated Semester Strip (Sem 1..N — NO "All Sem"!)
    const semBtns = [];
    for (let sem = 1; sem <= totalSems; sem++) {
      const cnt = streamSubjects.filter((s) => s.semester === sem).length;
      semBtns.push(`
        <button class="sem-card-btn ${state.streamSelectedSem === sem ? "active" : ""}" type="button" data-sem="${sem}">
          <span>Sem ${sem}</span>
          <small>${cnt} ${cnt === 1 ? "Sub" : "Subs"}</small>
        </button>
      `);
    }
    $("semesterFilterPills").innerHTML = semBtns.join("");
    $("semesterFilterPills").querySelectorAll("[data-sem]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.streamSelectedSem = Number(btn.dataset.sem);
        renderStreamSubjectsView(streamId);
      });
    });

    // STEP 2: Dedicated Category Segmented Tabs (Major / Minor / MDC-SEC-AEC-VAC — NO "All Subjects"!)
    const cats = [
      { key: "Major", label: "Major Subjects", desc: "Core Discipline" },
      { key: "Minor", label: "Minor Subjects", desc: "Elective / Vocational" },
      { key: "MDC/SEC/AEC/VAC", label: "MDC / SEC / AEC / VAC", desc: "Common NEP Pool" }
    ];
    $("categoryFilterPills").innerHTML = cats.map((cat) => {
      const cnt = streamSubjects.filter((s) => s.semester === state.streamSelectedSem && s.category === cat.key).length;
      return `
        <button class="cat-tab-btn ${state.streamSelectedCat === cat.key ? "active" : ""}" type="button" data-cat="${escapeHtml(cat.key)}">
          <span>${cat.label} (${cnt})</span>
          <small>${cat.desc}</small>
        </button>
      `;
    }).join("");
    $("categoryFilterPills").querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.streamSelectedCat = btn.dataset.cat;
        renderStreamSubjectsView(streamId);
      });
    });

    $("activeSelectionLabel").innerHTML = `Showing: <strong>Semester ${state.streamSelectedSem}</strong> • <strong>${escapeHtml(state.streamSelectedCat)}</strong>`;

    const q = state.streamSearchQuery.trim().toLowerCase();
    const filtered = streamSubjects.filter((s) => {
      return s.semester === state.streamSelectedSem &&
             s.category === state.streamSelectedCat &&
             (!q || `${s.name} ${s.code}`.toLowerCase().includes(q));
    });

    const grid = $("subjectsGrid");
    const subCards = filtered.map((s) => {
      const cnt = approved.filter((p) => p.subjectId === s.id).length;
      const cls = categoryClass(s.category);
      return `
        <div class="subject-card neu-raised is-${cls}">
          <div class="subject-top">
            <div>
              <h3>${escapeHtml(s.name)}</h3>
              <div class="subject-meta">
                <span>Code: <strong>${escapeHtml(s.code)}</strong></span>
                <span>• Sem ${s.semester}</span>
              </div>
            </div>
            <div class="top-right-group">
              <span class="tag ${cnt > 0 ? "tag-success" : `tag-${cls}`}">${cnt} ${cnt === 1 ? "Paper" : "Papers"}</span>
              <button class="card-del-btn" type="button" data-del-subject="${escapeHtml(s.id)}" title="Request delete subject">🗑</button>
            </div>
          </div>
          <div class="subject-bottom">
            <span class="muted small">${cnt > 0 ? "View & Download PDF" : "No paper yet"}</span>
            <button class="btn btn-soft btn-sm" type="button" data-open-subject="${escapeHtml(s.id)}">
              ${cnt > 0 ? "View Papers →" : "Open Subject →"}
            </button>
          </div>
        </div>
      `;
    }).join("");

    const addSubjectCard = `
      <button class="add-entity-card" type="button" id="gridAddSubjectCard" style="min-height:140px">
        <span class="add-plus">+</span>
        <strong>Add New Subject</strong>
        <span>Sem ${state.streamSelectedSem} (${escapeHtml(state.streamSelectedCat)}) mein naya subject add karein.</span>
      </button>
    `;

    grid.innerHTML = (subCards || `<div class="empty-state neu-raised"><div class="empty-icon">📭</div><h3>Semester ${state.streamSelectedSem} (${escapeHtml(state.streamSelectedCat)}) mein koi subject nahi hai</h3><p class="muted">Neeche button se is category/semester ka naya subject add karein!</p></div>`) + addSubjectCard;

    grid.querySelectorAll("[data-open-subject]").forEach((btn) => {
      btn.addEventListener("click", () => navigate({ view: "subject", courseId: course.id, streamId: stream.id, subjectId: btn.dataset.openSubject }));
    });
    grid.querySelectorAll("[data-del-subject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = getSubject(btn.dataset.delSubject);
        if (sub) openDeleteReqModal("subject", sub.id, `${sub.name} (${sub.code})`);
      });
    });
    $("gridAddSubjectCard").addEventListener("click", () =>
      openEntityModal("add", "subject", null, { courseId: course.id, streamId: stream.id, semester: state.streamSelectedSem, category: state.streamSelectedCat })
    );
  }

  // ---------------- View 4: Subject -> Papers ----------------
  function renderSubjectPapersView(subjectId) {
    const subject = getSubject(subjectId);
    if (!subject) return navigate({ view: "home" });
    const course = getCourse(subject.courseId);
    const stream = getStream(subject.streamId);
    const courseStreams = getCourseStreams(subject.courseId);

    const allPapers = getApprovedPapers().filter((p) => p.subjectId === subjectId).sort((a, b) => b.year - a.year || new Date(b.createdAt) - new Date(a.createdAt));

    const crumbs = [`<button class="crumb-link" type="button" id="crumbHomeFromSub">Home</button>`];
    if (courseStreams.length > 1) crumbs.push(`<span>›</span><button class="crumb-link" type="button" id="crumbCourseFromSub">${escapeHtml(course.name)}</button>`);
    crumbs.push(`<span>›</span><button class="crumb-link" type="button" id="crumbStreamFromSub">${escapeHtml(courseStreams.length > 1 ? stream.name : course.name)}</button>`);
    crumbs.push(`<span>›</span><span>${escapeHtml(subject.name)}</span>`);
    $("subjectBreadcrumbs").innerHTML = crumbs.join("");
    $("crumbHomeFromSub").addEventListener("click", () => navigate({ view: "home" }));
    if ($("crumbCourseFromSub")) $("crumbCourseFromSub").addEventListener("click", () => navigate({ view: "course", courseId: course.id }));
    $("crumbStreamFromSub").addEventListener("click", () => navigate({ view: "stream", courseId: course.id, streamId: stream.id }));

    $("subjectHeaderTitle").textContent = subject.name;
    $("subjectHeaderMeta").textContent = `${course.name} • ${stream.name} • ${subject.category} • Code: ${subject.code} • Sem ${subject.semester}`;

    const years = [...new Set(allPapers.map((p) => String(p.year)))].sort((a, b) => b - a);
    $("yearFilterPills").innerHTML = [{ value: "all", label: "All Years" }, ...years.map((y) => ({ value: y, label: y }))]
      .map((p) => `<button class="filter-pill ${state.subjectFilterYear === p.value ? "active" : ""}" type="button" data-year="${p.value}">${p.label}</button>`).join("");
    $("yearFilterPills").querySelectorAll("[data-year]").forEach((b) => b.addEventListener("click", () => { state.subjectFilterYear = b.dataset.year; renderSubjectPapersView(subjectId); }));

    $("typeFilterPills").innerHTML = [{ value: "all", label: "All Types" }, ...window.COLLEGE_CONFIG.examTypes.map((t) => ({ value: t, label: t }))]
      .map((p) => `<button class="filter-pill ${state.subjectFilterType === p.value ? "active" : ""}" type="button" data-type="${p.value}">${p.label}</button>`).join("");
    $("typeFilterPills").querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => { state.subjectFilterType = b.dataset.type; renderSubjectPapersView(subjectId); }));

    const filtered = allPapers.filter((p) => (state.subjectFilterYear === "all" || String(p.year) === state.subjectFilterYear) && (state.subjectFilterType === "all" || p.type === state.subjectFilterType));

    const grid = $("papersGrid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state neu-raised"><div class="empty-icon">📭</div><h3>Abhi yahan koi paper nahi hai</h3><p class="muted">Is subject ka question paper upload karein!</p><button class="btn btn-red" type="button" id="emptySubjectUploadBtn">+ Upload Paper Here</button></div>`;
      $("emptySubjectUploadBtn").addEventListener("click", () => openUploadModal({ courseId: subject.courseId, streamId: subject.streamId, category: subject.category, semester: subject.semester, subjectId: subject.id }));
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const typeCls = p.type === "Main" ? "" : p.type === "Mid-Sem" ? "tag-yellow" : "tag-red";
      const driveTag = isDrivePaper(p);
      const fallbackSvg = gd().buildFallbackThumbSvg(`${p.year} ${p.type}`);
      const thumbSrc = getPaperThumb(p, `${p.year} ${p.type}`);
      return `
        <article class="paper-card neu-raised">
          <button class="paper-thumb-btn" type="button" data-view-id="${escapeHtml(p.id)}">
            <img src="${thumbSrc}" alt="${escapeHtml(subject.name)} ${p.year}" loading="lazy" data-fallback="${fallbackSvg}" />
            <span class="page-count-badge">${driveTag ? "Drive • " : ""}${p.pages.length} ${p.pages.length === 1 ? "Page" : "Pages"}</span>
          </button>
          <div class="paper-title-row"><strong>${p.year} Paper</strong><span class="tag ${typeCls}">${escapeHtml(p.type)}</span></div>
          <p class="paper-uploader">By: ${escapeHtml(p.uploader || "Student")}</p>
          <div class="paper-actions">
            <button class="btn btn-soft btn-sm" type="button" data-view-id="${escapeHtml(p.id)}">👁 View</button>
            <button class="btn btn-primary btn-sm" type="button" data-download-id="${escapeHtml(p.id)}">${driveTag ? "⬇ Drive" : "⬇ PDF"}</button>
          </div>
          <div class="paper-secondary-actions">
            <button class="mini-action" type="button" data-share-id="${escapeHtml(p.id)}">🔗 Share</button>
            <button class="mini-action report" type="button" data-del-paper="${escapeHtml(p.id)}">🗑 Delete Req</button>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("img[data-fallback]").forEach((imgEl) => {
      imgEl.addEventListener("error", () => {
        if (imgEl.dataset.fallback && imgEl.src !== imgEl.dataset.fallback) imgEl.src = imgEl.dataset.fallback;
      }, { once: true });
    });

    grid.querySelectorAll("[data-view-id]").forEach((b) => b.addEventListener("click", () => { const p = state.papers.find((x) => x.id === b.dataset.viewId); if (p) openViewer(p); }));
    grid.querySelectorAll("[data-download-id]").forEach((b) => b.addEventListener("click", () => {
      const p = state.papers.find((x) => x.id === b.dataset.downloadId);
      if (!p) return;
      if (isDrivePaper(p)) {
        const dl = p.pages[0].downloadUrl || p.pages[0].viewUrl;
        window.open(dl, "_blank", "noopener");
        showToast("Google Drive download khul raha hai!", "success");
      } else {
        downloadPaperAsPdf(p);
      }
    }));
    grid.querySelectorAll("[data-share-id]").forEach((b) => b.addEventListener("click", async () => {
      const url = `${window.location.origin}${window.location.pathname}#subject/${subjectId}`;
      try { await navigator.clipboard.writeText(url); showToast("Link copy ho gaya!", "success"); } catch (_) { showToast("Link: " + url, "info"); }
    }));
    grid.querySelectorAll("[data-del-paper]").forEach((b) => b.addEventListener("click", () => {
      const p = state.papers.find((x) => x.id === b.dataset.delPaper);
      if (p) openDeleteReqModal("paper", p.id, `${subject.name} (${p.year} ${p.type})`);
    }));
  }

  // ---------------- Viewer ----------------
  function openViewer(paper) {
    state.viewer = { paper, pageIndex: 0, zoom: 1, rotation: 0 };
    $("viewerModal").classList.remove("hidden"); document.body.style.overflow = "hidden";
    renderViewer();
  }
  function closeViewer() {
    $("viewerModal").classList.add("hidden");
    $("viewerIframe").src = "";
    document.body.style.overflow = "";
    state.viewer.paper = null;
  }
  function renderViewer() {
    const { paper, pageIndex, zoom, rotation } = state.viewer; if (!paper) return;
    const sub = getSubject(paper.subjectId), total = paper.pages.length;
    const pg = paper.pages[pageIndex];
    const isDrive = Boolean(pg?.source === "gdrive" || pg?.driveFileId);

    $("viewerTitle").textContent = `${sub ? sub.name : "Question Paper"} — ${paper.year} ${paper.type}`;
    $("viewerMeta").textContent = `Page ${pageIndex + 1} of ${total} • By ${paper.uploader || "Student"}${isDrive ? " • Google Drive" : ""}`;

    const img = $("viewerImg"), iframe = $("viewerIframe");
    if (isDrive) {
      img.classList.add("hidden");
      iframe.classList.remove("hidden");
      const previewUrl = pg.previewUrl || `https://drive.google.com/file/d/${pg.driveFileId}/preview`;
      if (iframe.src !== previewUrl) iframe.src = previewUrl;
      $("viewerImageControls").classList.add("hidden");
      $("viewerOpenDriveBtn").classList.remove("hidden");
      $("viewerDownloadPageBtn").classList.add("hidden");
      $("viewerDownloadPdfBtn").textContent = "⬇ Download from Drive";
    } else {
      iframe.classList.add("hidden");
      iframe.src = "";
      img.classList.remove("hidden");
      img.src = pg.dataUrl;
      img.style.transform = `scale(${zoom}) rotate(${rotation}deg)`;
      $("zoomReadout").textContent = `${Math.round(zoom * 100)}%`;
      $("viewerImageControls").classList.remove("hidden");
      $("viewerOpenDriveBtn").classList.add("hidden");
      $("viewerDownloadPageBtn").classList.remove("hidden");
      $("viewerDownloadPdfBtn").textContent = "📑 Full PDF";
    }

    $("viewerPrevBtn").disabled = pageIndex === 0; $("viewerNextBtn").disabled = pageIndex >= total - 1;
    const th = $("viewerThumbs");
    if (total > 1) {
      th.classList.remove("hidden");
      const fb = gd().buildFallbackThumbSvg("Drive");
      th.innerHTML = paper.pages.map((p, i) => `<button class="viewer-thumb-btn ${i === pageIndex ? "active" : ""}" type="button" data-pidx="${i}"><img src="${p.thumbUrl || p.dataUrl || fb}" alt="Page ${i + 1}" /></button>`).join("");
      th.querySelectorAll("[data-pidx]").forEach((b) => b.addEventListener("click", () => { state.viewer.pageIndex = Number(b.dataset.pidx); state.viewer.zoom = 1; state.viewer.rotation = 0; renderViewer(); }));
    } else th.classList.add("hidden");
  }

  // ---------------- Entity Add / Edit Modal (Course / Stream / Subject) ----------------
  function openEntityModal(mode, kind, item = null, prefill = {}) {
    state.entityModalCtx = { mode, kind, item, prefill };
    $("entityError").classList.add("hidden");
    const titles = { course: "Course", stream: "Class / Stream", subject: "Subject" };
    $("entityModalTitle").textContent = `${mode === "edit" ? "Edit" : "Add New"} ${titles[kind]}`;
    $("entityModalHint").textContent = isAdmin()
      ? "Admin mode: Save karte hi data seedha portal par update ho jayega."
      : "Ye request Admin approval ke liye bheji jayegi — approve hote hi live dikhega.";
    $("entitySubmitBtn").textContent = isAdmin() ? "Save Changes" : "Send for Admin Approval";

    const box = $("entityFormFields");
    if (kind === "course") {
      box.innerHTML = `
        <div class="form-field"><label>Course Short Name *</label><input type="text" id="entName" class="neu-inset" value="${escapeHtml(item?.name || "")}" placeholder="e.g. M.Sc / B.Ed / LLB" required /></div>
        <div class="form-field"><label>Total Semesters *</label><input type="number" id="entSemesters" class="neu-inset" min="1" max="12" value="${item?.semesters || 6}" required /></div>
        <div class="form-field full-span"><label>Full Name *</label><input type="text" id="entFullName" class="neu-inset" value="${escapeHtml(item?.fullName || "")}" placeholder="e.g. Bachelor of Education (NEP 2020)" required /></div>
        <div class="form-field"><label>Icon Emoji</label><input type="text" id="entIcon" class="neu-inset" value="${escapeHtml(item?.icon || "📘")}" maxlength="4" /></div>
        <div class="form-field"><label>Accent Color</label><select id="entAccent" class="neu-inset"><option value="blue" ${item?.accent === "blue" ? "selected" : ""}>Blue</option><option value="yellow" ${item?.accent === "yellow" ? "selected" : ""}>Yellow</option><option value="red" ${item?.accent === "red" ? "selected" : ""}>Red</option></select></div>
        <div class="form-field full-span"><label>Short Description</label><input type="text" id="entDesc" class="neu-inset" value="${escapeHtml(item?.description || "")}" placeholder="Course subjects overview..." /></div>
      `;
    } else if (kind === "stream") {
      const courseId = item?.courseId || prefill.courseId || state.courses[0]?.id;
      box.innerHTML = `
        <div class="form-field full-span"><label>Parent Course *</label><select id="entCourseId" class="neu-inset">${state.courses.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === courseId ? "selected" : ""}>${escapeHtml(c.name)} — ${escapeHtml(c.fullName)}</option>`).join("")}</select></div>
        <div class="form-field"><label>Class / Stream Name *</label><input type="text" id="entName" class="neu-inset" value="${escapeHtml(item?.name || "")}" placeholder="e.g. Biotechnology / Honours" required /></div>
        <div class="form-field"><label>Total Semesters *</label><input type="number" id="entSemesters" class="neu-inset" min="1" max="12" value="${item?.semesters || getCourse(courseId)?.semesters || 6}" required /></div>
        <div class="form-field"><label>Icon Emoji</label><input type="text" id="entIcon" class="neu-inset" value="${escapeHtml(item?.icon || "📂")}" maxlength="4" /></div>
        <div class="form-field"><label>Accent Color</label><select id="entAccent" class="neu-inset"><option value="blue" ${item?.accent === "blue" ? "selected" : ""}>Blue</option><option value="yellow" ${item?.accent === "yellow" ? "selected" : ""}>Yellow</option><option value="red" ${item?.accent === "red" ? "selected" : ""}>Red</option></select></div>
        <div class="form-field full-span"><label>Description</label><input type="text" id="entDesc" class="neu-inset" value="${escapeHtml(item?.description || "")}" placeholder="e.g. Major/Minor subjects description" /></div>
      `;
    } else {
      const courseId = item?.courseId || prefill.courseId || state.courses[0]?.id;
      const streams = getCourseStreams(courseId);
      const streamId = item?.streamId || prefill.streamId || streams[0]?.id;
      const cat = item?.category || prefill.category || "Major";
      const sem = item?.semester || prefill.semester || 1;
      box.innerHTML = `
        <div class="form-field"><label>Course *</label><select id="entCourseId" class="neu-inset">${state.courses.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === courseId ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>Class / Stream *</label><select id="entStreamId" class="neu-inset">${streams.map((st) => `<option value="${escapeHtml(st.id)}" ${st.id === streamId ? "selected" : ""}>${escapeHtml(st.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>Category *</label><select id="entCategory" class="neu-inset"><option value="Major" ${cat === "Major" ? "selected" : ""}>Major</option><option value="Minor" ${cat === "Minor" ? "selected" : ""}>Minor</option><option value="MDC/SEC/AEC/VAC" ${cat === "MDC/SEC/AEC/VAC" ? "selected" : ""}>MDC / SEC / AEC / VAC</option></select></div>
        <div class="form-field"><label>Semester *</label><input type="number" id="entSemester" class="neu-inset" min="1" max="12" value="${sem}" required /></div>
        <div class="form-field full-span"><label>Subject Name *</label><input type="text" id="entName" class="neu-inset" value="${escapeHtml(item?.name || "")}" placeholder="e.g. Solid State Physics" required /></div>
        <div class="form-field full-span"><label>Subject Code *</label><input type="text" id="entCode" class="neu-inset" value="${escapeHtml(item?.code || "")}" placeholder="e.g. PHY-MJ-601" required /></div>
      `;
      $("entCourseId").addEventListener("change", (e) => {
        const sts = getCourseStreams(e.target.value);
        $("entStreamId").innerHTML = sts.map((st) => `<option value="${escapeHtml(st.id)}">${escapeHtml(st.name)}</option>`).join("");
      });
    }

    $("entityModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeEntityModal() {
    $("entityModal").classList.add("hidden");
    if ($("adminModal").classList.contains("hidden")) document.body.style.overflow = "";
  }

  async function handleEntitySubmit(e) {
    e.preventDefault();
    const { mode, kind, item } = state.entityModalCtx;
    const errEl = $("entityError"); errEl.classList.add("hidden");

    const name = $("entName").value.trim();
    if (!name) { errEl.textContent = "Please naam zaroor likhein."; errEl.classList.remove("hidden"); return; }

    let payload = null;
    if (kind === "course") {
      const semesters = Math.max(1, Math.min(12, Number($("entSemesters").value) || 6));
      const fullName = $("entFullName").value.trim() || name;
      payload = {
        id: mode === "edit" ? item.id : `crs-${Date.now()}`,
        name, fullName, semesters,
        icon: $("entIcon").value.trim() || "📘",
        accent: $("entAccent").value,
        description: $("entDesc").value.trim() || `${fullName} question papers`
      };
    } else if (kind === "stream") {
      const courseId = $("entCourseId").value;
      const semesters = Math.max(1, Math.min(12, Number($("entSemesters").value) || 6));
      payload = {
        id: mode === "edit" ? item.id : `str-${Date.now()}`,
        courseId, name, semesters,
        icon: $("entIcon").value.trim() || "📂",
        accent: $("entAccent").value,
        description: $("entDesc").value.trim() || `${name} subjects`,
        highlights: item?.highlights || []
      };
    } else {
      const courseId = $("entCourseId").value;
      const streamId = $("entStreamId").value;
      if (!streamId) { errEl.textContent = "Pehle is course mein ek Class/Stream add karein."; errEl.classList.remove("hidden"); return; }
      const code = $("entCode").value.trim().toUpperCase();
      if (!code) { errEl.textContent = "Please subject code likhein."; errEl.classList.remove("hidden"); return; }
      payload = {
        id: mode === "edit" ? item.id : `sub-${Date.now()}`,
        courseId, streamId, name, code,
        category: $("entCategory").value,
        semester: Math.max(1, Math.min(12, Number($("entSemester").value) || 1))
      };
    }

    if (isAdmin()) {
      try {
        await applyEntityChange(kind, payload);
        closeEntityModal();
        showToast(`${kind.toUpperCase()} successfully ${mode === "edit" ? "update" : "add"} ho gaya!`, "success");
        refreshAllViews();
      } catch (err) {
        errEl.textContent = err.message || "Save failed.";
        errEl.classList.remove("hidden");
      }
    } else {
      const req = {
        id: `req-${Date.now()}`,
        type: `add_${kind}`,
        title: `Add ${kind}: ${payload.name}`,
        subtitle: kind === "course" ? `${payload.semesters} Semesters • ${payload.fullName}` : kind === "stream" ? `Under ${getCourse(payload.courseId)?.name || ""} • ${payload.semesters} Sem` : `${payload.code} • ${payload.category} • Sem ${payload.semester}`,
        requestedBy: "Student",
        createdAt: new Date().toISOString(),
        payload
      };
      try {
        if (useCloud()) await sb().insertRequest(req);
        else await idbPut("requests", req);
        state.requests.unshift(req);
        closeEntityModal();
        updatePendingBadges();
        showToast("Request bhej di gayi! Admin approval ke baad live dikhega.", "warning");
      } catch (err) {
        errEl.textContent = err.message || "Request send failed.";
        errEl.classList.remove("hidden");
      }
    }
  }

  async function applyEntityChange(kind, payload) {
    if (kind === "course") {
      if (useCloud()) await sb().upsertCourse(payload);
      else await idbPut("courses", payload);
      const idx = state.courses.findIndex((c) => c.id === payload.id);
      if (idx >= 0) state.courses[idx] = payload;
      else {
        state.courses.push(payload);
        const defaultStream = { id: `str-${Date.now()}-gen`, courseId: payload.id, name: "General", icon: "📂", accent: payload.accent || "blue", semesters: payload.semesters, description: `${payload.name} subjects`, highlights: [] };
        if (useCloud()) await sb().upsertStream(defaultStream);
        else await idbPut("streams", defaultStream);
        state.streams.push(defaultStream);
      }
    } else if (kind === "stream") {
      if (useCloud()) await sb().upsertStream(payload);
      else await idbPut("streams", payload);
      const idx = state.streams.findIndex((s) => s.id === payload.id);
      if (idx >= 0) state.streams[idx] = payload; else state.streams.push(payload);
    } else if (kind === "subject") {
      if (useCloud()) await sb().upsertSubject(payload);
      else await idbPut("subjects", payload);
      const idx = state.subjects.findIndex((s) => s.id === payload.id);
      if (idx >= 0) state.subjects[idx] = payload; else state.subjects.push(payload);
    }
  }

  async function executeDelete(kind, id) {
    if (kind === "course") {
      if (useCloud()) {
        for (const p of state.papers.filter((x) => x.courseId === id)) await sb().deletePaperStorageFiles(p);
        await sb().deleteCourse(id);
      } else {
        await idbDelete("courses", id);
        for (const st of state.streams.filter((x) => x.courseId === id)) await idbDelete("streams", st.id);
        for (const s of state.subjects.filter((x) => x.courseId === id)) await idbDelete("subjects", s.id);
        for (const p of state.papers.filter((x) => x.courseId === id)) await idbDelete("papers", p.id);
      }
      state.courses = state.courses.filter((c) => c.id !== id);
      state.streams = state.streams.filter((x) => x.courseId !== id);
      state.subjects = state.subjects.filter((x) => x.courseId !== id);
      state.papers = state.papers.filter((x) => x.courseId !== id);
      if (state.route.courseId === id) state.route = { view: "home", courseId: null, streamId: null, subjectId: null };
    } else if (kind === "stream") {
      if (useCloud()) {
        for (const p of state.papers.filter((x) => x.streamId === id)) await sb().deletePaperStorageFiles(p);
        await sb().deleteStream(id);
      } else {
        await idbDelete("streams", id);
        for (const s of state.subjects.filter((x) => x.streamId === id)) await idbDelete("subjects", s.id);
        for (const p of state.papers.filter((x) => x.streamId === id)) await idbDelete("papers", p.id);
      }
      state.streams = state.streams.filter((s) => s.id !== id);
      state.subjects = state.subjects.filter((x) => x.streamId !== id);
      state.papers = state.papers.filter((x) => x.streamId !== id);
      if (state.route.streamId === id) state.route = { view: "course", courseId: state.route.courseId, streamId: null, subjectId: null };
    } else if (kind === "subject") {
      if (useCloud()) {
        for (const p of state.papers.filter((x) => x.subjectId === id)) await sb().deletePaperStorageFiles(p);
        await sb().deleteSubject(id);
      } else {
        await idbDelete("subjects", id);
        for (const p of state.papers.filter((x) => x.subjectId === id)) await idbDelete("papers", p.id);
      }
      state.subjects = state.subjects.filter((s) => s.id !== id);
      state.papers = state.papers.filter((x) => x.subjectId !== id);
      if (state.route.subjectId === id) state.route = { view: "stream", courseId: state.route.courseId, streamId: state.route.streamId, subjectId: null };
    } else if (kind === "paper") {
      const target = state.papers.find((p) => p.id === id);
      if (target) {
        for (const pg of (target.pages || [])) {
          if (pg.driveFileId) await gd().deleteFileFromDrive(pg.driveFileId);
        }
      }
      if (useCloud()) {
        if (target) await sb().deletePaperStorageFiles(target);
        await sb().deletePaper(id);
      } else {
        await idbDelete("papers", id);
      }
      state.papers = state.papers.filter((p) => p.id !== id);
    }
  }

  // ---------------- Delete Request Modal ----------------
  function openDeleteReqModal(kind, id, label) {
    if (isAdmin()) {
      if (confirm(`Admin Action: Kya aap "${label}" ko turant delete karna chahte hain?`)) {
        executeDelete(kind, id).then(() => {
          showToast(`${label} delete kar diya gaya.`, "danger");
          refreshAllViews();
        });
      }
      return;
    }
    state.deleteReqCtx = { kind, id, label };
    $("deleteReqTitle").textContent = `Delete Request: ${kind.toUpperCase()}`;
    $("deleteReqSubtitle").textContent = `"${label}" delete karne ke liye Admin approval request bhejein.`;
    $("deleteReqBy").value = "";
    $("deleteReqReason").value = "";
    $("deleteReqError").classList.add("hidden");
    $("deleteReqModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeDeleteReqModal() {
    $("deleteReqModal").classList.add("hidden");
    if ($("adminModal").classList.contains("hidden")) document.body.style.overflow = "";
  }

  async function handleDeleteReqSubmit(e) {
    e.preventDefault();
    const reason = $("deleteReqReason").value.trim();
    if (!reason) { $("deleteReqError").textContent = "Please delete karne ka reason likhein."; $("deleteReqError").classList.remove("hidden"); return; }
    const { kind, id, label } = state.deleteReqCtx;
    const req = {
      id: `req-${Date.now()}`,
      type: `delete_${kind}`,
      title: `Delete ${kind}: ${label}`,
      subtitle: `Reason: ${reason}`,
      requestedBy: $("deleteReqBy").value.trim() || "Student",
      createdAt: new Date().toISOString(),
      payload: { targetId: id, label }
    };
    try {
      if (useCloud()) await sb().insertRequest(req);
      else await idbPut("requests", req);
      state.requests.unshift(req);
      closeDeleteReqModal();
      updatePendingBadges();
      showToast("Delete request Admin ko bhej di gayi!", "warning");
    } catch (err) {
      $("deleteReqError").textContent = err.message || "Request send failed.";
      $("deleteReqError").classList.remove("hidden");
    }
  }

  // ---------------- Upload Paper Modal ----------------
  function populateUploadCourses(selectedId) {
    $("uploadCourse").innerHTML = state.courses.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.name)} — ${escapeHtml(c.fullName)}</option>`).join("");
  }
  function populateUploadStreams(courseId, selectedStreamId) {
    const sts = getCourseStreams(courseId);
    $("uploadStream").innerHTML = sts.map((st) => `<option value="${escapeHtml(st.id)}" ${st.id === selectedStreamId ? "selected" : ""}>${escapeHtml(st.name)}</option>`).join("");
  }
  function populateUploadSemesters(courseId, streamId, selectedSem) {
    const total = getStream(streamId)?.semesters || getCourse(courseId)?.semesters || 6;
    const opts = [];
    for (let s = 1; s <= total; s++) opts.push(`<option value="${s}" ${Number(selectedSem) === s ? "selected" : ""}>Semester ${s}</option>`);
    $("uploadSemester").innerHTML = opts.join("");
  }
  function populateUploadSubjects(streamId, category, semester, selectedSubId) {
    let subs = state.subjects.filter((s) => s.streamId === streamId && s.category === category && s.semester === Number(semester));
    if (!subs.length) {
      $("uploadSubject").innerHTML = `<option value="">-- Koi subject nahi (Naya add karein) --</option>`;
      setAddingNewSubject(true); return;
    }
    $("uploadSubject").innerHTML = subs.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === selectedSubId ? "selected" : ""}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join("");
    setAddingNewSubject(false);
  }
  function setAddingNewSubject(flag) {
    state.addingNewSubject = flag;
    $("newSubjectBox").classList.toggle("hidden", !flag);
    $("uploadSubject").disabled = flag;
    $("toggleNewSubjectBtn").textContent = flag ? "Use Existing Subject" : "+ Add New Subject";
  }

  function switchUploadMode(mode) {
    state.uploadMode = mode;
    document.querySelectorAll("[data-upload-mode]").forEach((b) => b.classList.toggle("active", b.dataset.uploadMode === mode));
    $("uploadModeLinkPane").classList.toggle("hidden", mode !== "drive-link");
    $("uploadModeDirectPane").classList.toggle("hidden", mode !== "drive-direct");
    const statusEl = $("driveDirectStatus");
    if (gd().isDirectUploadConfigured()) {
      statusEl.className = "drive-status-note small";
      statusEl.innerHTML = "✅ <strong>Google Drive Direct Upload Active:</strong> Files seedha college ke Google Drive folder mein upload hongi.";
    } else {
      statusEl.className = "drive-status-note warn small";
      statusEl.innerHTML = "⚠️ Direct Upload activate karne ke liye <code>GOOGLE_DRIVE_SETUP.md</code> follow karke <code>google-drive-config.js</code> mein Apps Script URL daalein. Tab tak <strong>Google Drive Link</strong> tab turant kaam karega!";
    }
  }

  function renderDriveLinkList() {
    const list = $("driveLinkList");
    if (!state.uploadDriveLinks.length) {
      list.innerHTML = "";
      return;
    }
    list.innerHTML = state.uploadDriveLinks.map((pg, i) => `
      <div class="drive-link-item neu-raised-sm">
        <div class="drive-link-item-info">
          <strong>Page ${i + 1}: ${escapeHtml(pg.name)}</strong>
          <small>Drive ID: ${escapeHtml(pg.driveFileId)}</small>
        </div>
        <div style="display:flex;gap:6px">
          <a class="btn btn-soft btn-sm" href="${escapeHtml(pg.viewUrl)}" target="_blank" rel="noopener">Preview</a>
          <button class="btn btn-danger btn-sm" type="button" data-rm-dlink="${i}">✕</button>
        </div>
      </div>
    `).join("");
    list.querySelectorAll("[data-rm-dlink]").forEach((b) => b.addEventListener("click", () => {
      state.uploadDriveLinks.splice(Number(b.dataset.rmDlink), 1);
      renderDriveLinkList();
    }));
  }

  function handleAddDriveLink() {
    const input = $("driveLinkInput");
    const raw = input.value.trim();
    if (!raw) return;
    const parsed = gd().parseDriveLink(raw, `Paper Page ${state.uploadDriveLinks.length + 1}`);
    if (!parsed) {
      $("uploadError").textContent = "Valid Google Drive share link paste karein (e.g. https://drive.google.com/file/d/FILE_ID/view).";
      $("uploadError").classList.remove("hidden");
      return;
    }
    $("uploadError").classList.add("hidden");
    state.uploadDriveLinks.push(parsed);
    input.value = "";
    renderDriveLinkList();
    showToast("Google Drive link add ho gaya!", "success");
  }

  function openUploadModal(prefill = {}) {
    if (!state.courses.length) { showToast("Pehle ek course add karein.", "warning"); return; }
    state.uploadImages = [];
    state.uploadDriveLinks = [];
    state.uploadExamType = "Main";
    $("uploadError").classList.add("hidden"); $("uploaderName").value = ""; $("newSubjectName").value = ""; $("newSubjectCode").value = ""; $("paperFileInput").value = ""; $("driveLinkInput").value = "";
    setAddingNewSubject(false);

    const courseId = prefill.courseId || state.route.courseId || state.courses[0].id;
    populateUploadCourses(courseId);
    const sts = getCourseStreams(courseId);
    const streamId = prefill.streamId || state.route.streamId || sts[0]?.id || "";
    populateUploadStreams(courseId, streamId);

    const sub = prefill.subjectId ? getSubject(prefill.subjectId) : state.route.subjectId ? getSubject(state.route.subjectId) : null;
    const category = prefill.category || sub?.category || state.streamSelectedCat || "Major";
    $("uploadCategory").value = category;
    const sem = prefill.semester || sub?.semester || state.streamSelectedSem || 1;
    populateUploadSemesters(courseId, streamId, sem);
    populateUploadSubjects(streamId, category, sem, sub?.id || "");
    $("uploadYear").innerHTML = window.COLLEGE_CONFIG.examYears.map((y) => `<option value="${y}">${y}</option>`).join("");
    document.querySelectorAll("#uploadTypeGroup .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.type === "Main"));
    $("uploadModeHint").textContent = isAdmin()
      ? "Admin Mode: Submit karte hi paper Google Drive se live dikhega."
      : "Approval Mode hamesha ON hai: Admin approval ke baad hi paper live hoga.";

    switchUploadMode(gd().isDirectUploadConfigured() ? "drive-direct" : "drive-link");
    renderUploadPreviews();
    renderDriveLinkList();
    $("uploadModal").classList.remove("hidden"); document.body.style.overflow = "hidden";
  }
  function closeUploadModal() { $("uploadModal").classList.add("hidden"); document.body.style.overflow = ""; }

  function handleSelectedFiles(fileList) {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"]; let skipped = 0;
    Array.from(fileList || []).forEach((file) => {
      if (!allowed.includes(file.type) || state.uploadImages.length >= MAX_UPLOAD_PAGES) { skipped++; return; }
      const r = new FileReader();
      r.onload = async () => {
        try {
          if (file.type === "application/pdf") {
            const b64 = String(r.result).split(",")[1];
            state.uploadImages.push({ name: file.name, mimeType: "application/pdf", base64: b64, dataUrl: "", isPdf: true });
          } else {
            const info = await imageToJpegInfo(r.result);
            state.uploadImages.push({ name: file.name, mimeType: "image/jpeg", base64: info.dataUrl.split(",")[1], dataUrl: info.dataUrl, isPdf: false });
          }
          renderUploadPreviews();
        } catch (_) { showToast(`"${file.name}" read nahi ho payi.`, "danger"); }
      };
      r.readAsDataURL(file);
    });
    if (skipped > 0) showToast(`Sirf JPG/PNG/WEBP ya PDF allowed hain (max ${MAX_UPLOAD_PAGES} files).`, "warning");
  }
  function renderUploadPreviews() {
    const strip = $("uploadPreviewStrip");
    if (!state.uploadImages.length) { strip.innerHTML = ""; return; }
    strip.innerHTML = state.uploadImages.map((img, i) => `
      <div class="preview-item">
        <button class="preview-remove" type="button" data-rm="${i}">✕</button>
        ${img.isPdf
          ? `<div class="pdf-file-tile"><span>PDF</span><small style="font-size:0.6rem;text-align:center;padding:0 4px">${escapeHtml(img.name.slice(0, 12))}</small></div>`
          : `<img src="${img.dataUrl}" alt="Page ${i + 1}" />`}
        <span class="preview-label">Page ${i + 1}</span>
        <div class="preview-move-row">
          <button class="preview-move" type="button" data-left="${i}" ${i === 0 ? "disabled" : ""}>◀</button>
          <button class="preview-move" type="button" data-right="${i}" ${i === state.uploadImages.length - 1 ? "disabled" : ""}>▶</button>
        </div>
      </div>
    `).join("");
    strip.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { state.uploadImages.splice(Number(b.dataset.rm), 1); renderUploadPreviews(); }));
    strip.querySelectorAll("[data-left]").forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.left); if (i > 0) { [state.uploadImages[i - 1], state.uploadImages[i]] = [state.uploadImages[i], state.uploadImages[i - 1]]; renderUploadPreviews(); } }));
    strip.querySelectorAll("[data-right]").forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.right); if (i < state.uploadImages.length - 1) { [state.uploadImages[i], state.uploadImages[i + 1]] = [state.uploadImages[i + 1], state.uploadImages[i]]; renderUploadPreviews(); } }));
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    const errEl = $("uploadError"); errEl.classList.add("hidden");
    const courseId = $("uploadCourse").value, streamId = $("uploadStream").value, category = $("uploadCategory").value;
    const semester = Number($("uploadSemester").value), year = Number($("uploadYear").value);
    const uploader = $("uploaderName").value.trim() || (isAdmin() ? state.currentAdmin.name : "Student");
    let subjectId = $("uploadSubject").value, newSubjectPayload = null;

    if (state.addingNewSubject || !subjectId) {
      const nm = $("newSubjectName").value.trim();
      const cd = $("newSubjectCode").value.trim().toUpperCase() || `${courseId.toUpperCase()}-${semester}XX`;
      if (!nm) { errEl.textContent = "Subject select karein ya naye subject ka naam likhein."; errEl.classList.remove("hidden"); return; }
      newSubjectPayload = { id: `sub-${Date.now()}`, courseId, streamId, category, semester, name: nm, code: cd };
      subjectId = newSubjectPayload.id;
    }

    // If user typed a Drive link but forgot to click "+ Add Link", parse it automatically
    if (state.uploadMode === "drive-link" && $("driveLinkInput").value.trim()) {
      const auto = gd().parseDriveLink($("driveLinkInput").value.trim(), `Paper Page ${state.uploadDriveLinks.length + 1}`);
      if (!auto) { errEl.textContent = "Valid Google Drive share link paste karein."; errEl.classList.remove("hidden"); return; }
      state.uploadDriveLinks.push(auto);
      $("driveLinkInput").value = "";
    }

    const usingLinks = state.uploadMode === "drive-link";
    if (usingLinks && !state.uploadDriveLinks.length) {
      errEl.textContent = "Kam se kam 1 Google Drive link add karein."; errEl.classList.remove("hidden"); return;
    }
    if (!usingLinks && !state.uploadImages.length) {
      errEl.textContent = "Kam se kam 1 paper photo ya PDF select karein."; errEl.classList.remove("hidden"); return;
    }

    const submitBtn = $("uploadSubmitBtn");
    submitBtn.disabled = true;
    const origText = submitBtn.innerHTML;
    submitBtn.innerHTML = usingLinks ? "<span>Submitting...</span>" : "<span>Uploading to Drive...</span>";

    try {
      const paperId = `paper-${Date.now()}`;
      let pagesToSave = [];

      if (usingLinks) {
        pagesToSave = state.uploadDriveLinks.map((pg, i) => ({ ...pg, name: pg.name || `Drive Page ${i + 1}` }));
      } else {
        if (!gd().isDirectUploadConfigured()) {
          throw new Error("Direct Google Drive upload abhi setup nahi hua hai. 'google-drive-config.js' mein Apps Script URL daalein (see GOOGLE_DRIVE_SETUP.md) ya 'Google Drive Link' tab use karein.");
        }
        for (let i = 0; i < state.uploadImages.length; i++) {
          submitBtn.innerHTML = `<span>Uploading ${i + 1}/${state.uploadImages.length} to Drive...</span>`;
          const uploaded = await gd().uploadFileToDrive(state.uploadImages[i]);
          pagesToSave.push(uploaded);
        }
      }

      const needsApproval = !isAdmin();
      const paper = {
        id: paperId, courseId, streamId, semester, subjectId, year, type: state.uploadExamType,
        uploader, status: needsApproval ? "pending" : "approved", createdAt: new Date().toISOString(),
        pages: pagesToSave
      };

      if (needsApproval) {
        const req = {
          id: `req-${Date.now()}`, type: "add_paper",
          title: `New Paper: ${newSubjectPayload ? newSubjectPayload.name : (getSubject(subjectId)?.name || "Subject")} (${year} ${paper.type})`,
          subtitle: `${getCourse(courseId)?.name || ""} • ${getStream(streamId)?.name || ""} • Sem ${semester} • ${paper.pages.length} file(s) on Drive`,
          requestedBy: uploader, createdAt: new Date().toISOString(),
          payload: { paper: { ...paper, status: "approved" }, newSubject: newSubjectPayload }
        };
        if (useCloud()) await sb().insertRequest(req);
        else await idbPut("requests", req);
        state.requests.unshift(req);
        closeUploadModal(); updatePendingBadges();
        showToast("Google Drive paper submit ho gaya! Admin approval ke baad live dikhega.", "warning");
      } else {
        if (newSubjectPayload) await applyEntityChange("subject", newSubjectPayload);
        if (useCloud()) await sb().insertPaper(paper);
        else await idbPut("papers", paper);
        state.papers.unshift(paper);
        closeUploadModal();
        showToast("Question paper live ho gaya!", "success");
        navigate({ view: "subject", courseId, streamId, subjectId });
      }
    } catch (err) {
      errEl.textContent = err.message || "Upload failed. Dobara try karein.";
      errEl.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origText;
    }
  }

  // ---------------- Admin Section (Login + Contact Us + Dashboard) ----------------
  function openAdminModal(initialPublicTab = "login") {
    if (state.activeNavTab !== "admin") state.previousNavTab = state.activeNavTab;
    setActiveNavTab("admin");
    $("contactEmailText").textContent = window.COLLEGE_CONFIG.contact.email;
    $("contactPhoneText").textContent = window.COLLEGE_CONFIG.contact.phone;
    $("contactHoursText").textContent = window.COLLEGE_CONFIG.contact.hours;

    if (isAdmin()) {
      $("adminPublicView").classList.add("hidden");
      $("adminDashView").classList.remove("hidden");
      $("adminLogoutBtn").classList.remove("hidden");
      $("adminModalTitle").textContent = "Admin Control Panel";
      $("adminModalSubtitle").textContent = `${state.currentAdmin.name} • Live Data & Approval Queue`;
      $("adminWelcomeName").textContent = `Welcome, ${state.currentAdmin.name}`;
      renderRequestsQueue(); renderManageData(); renderMessagesInbox();
    } else {
      $("adminPublicView").classList.remove("hidden");
      $("adminDashView").classList.add("hidden");
      $("adminLogoutBtn").classList.add("hidden");
      $("adminModalTitle").textContent = "Admin Section";
      $("adminModalSubtitle").textContent = "Sirf 3 authorized Admins ke liye login • Ya Contact Us se message bhejein";
      switchPublicTab(initialPublicTab);
    }

    updatePendingBadges();
    $("adminModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeAdminModal() {
    $("adminModal").classList.add("hidden");
    document.body.style.overflow = "";
    setActiveNavTab(state.previousNavTab || "home");
  }

  function switchPublicTab(tab) {
    document.querySelectorAll("[data-pub-tab]").forEach((b) => b.classList.toggle("active", b.dataset.pubTab === tab));
    $("pubTabLogin").classList.toggle("hidden", tab !== "login");
    $("pubTabContact").classList.toggle("hidden", tab !== "contact");
    $("adminLoginError").classList.add("hidden");
    $("contactError").classList.add("hidden");
  }

  function switchAdminTab(tab) {
    document.querySelectorAll("[data-adm-tab]").forEach((b) => b.classList.toggle("active", b.dataset.admTab === tab));
    $("admTabRequests").classList.toggle("hidden", tab !== "requests");
    $("admTabManage").classList.toggle("hidden", tab !== "manage");
    $("admTabMessages").classList.toggle("hidden", tab !== "messages");
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    const rawId = $("adminLoginId").value.trim();
    const pass = $("adminLoginPass").value;
    $("adminLoginError").classList.add("hidden");

    if (useCloud()) {
      try {
        // Allow admins to type either short ID ("Gautam", "Hemant", "Prince") OR full email
        const alias = (window.FIXED_ADMINS || []).find(
          (a) => a.id.toLowerCase() === rawId.toLowerCase()
        );
        const emailToUse = rawId.includes("@") ? rawId : (alias ? alias.email : rawId);
        const admin = await sb().signInAdmin(emailToUse, pass);
        state.currentAdmin = admin;
        const queues = await sb().fetchAdminQueues();
        state.requests = queues.requests;
        state.messages = queues.messages;
        $("adminLoginPass").value = "";
        showToast(`Cloud login successful! Welcome ${admin.name}`, "success");
        openAdminModal();
      } catch (err) {
        $("adminLoginError").textContent = err.message || "Invalid Admin ID/Email or Password.";
        $("adminLoginError").classList.remove("hidden");
      }
      return;
    }

    $("adminLoginError").textContent = "Cloud Auth connect nahi hai. supabase-config.js check karein.";
    $("adminLoginError").classList.remove("hidden");
  }

  async function handleContactSubmit(e) {
    e.preventDefault();
    const name = $("contactName").value.trim();
    const contactInfo = $("contactCourseInfo").value.trim();
    const text = $("contactMessage").value.trim();
    if (!name || !contactInfo || !text) {
      $("contactError").textContent = "Please sabhi fields bhar dein.";
      $("contactError").classList.remove("hidden"); return;
    }
    const msg = { id: `msg-${Date.now()}`, name, contactInfo, text, read: false, createdAt: new Date().toISOString() };
    try {
      if (useCloud()) await sb().insertMessage(msg);
      else await idbPut("messages", msg);
      state.messages.unshift(msg);
      $("contactForm").reset();
      $("contactError").classList.add("hidden");
      updatePendingBadges();
      showToast("Message Admin ko bhej diya gaya!", "success");
    } catch (err) {
      $("contactError").textContent = err.message || "Message send failed.";
      $("contactError").classList.remove("hidden");
    }
  }

  function renderRequestsQueue() {
    const list = $("pendingList");
    if (!state.requests.length) {
      list.innerHTML = `<div class="empty-state neu-inset-sm" style="padding:26px 16px"><div class="empty-icon">✅</div><p class="muted">Koi pending request nahi hai!</p></div>`;
      return;
    }
    const tagMap = {
      add_paper: ["Paper Upload", ""],
      add_course: ["Add Course", ""],
      add_stream: ["Add Class", "tag-yellow"],
      add_subject: ["Add Subject", "tag-yellow"],
      delete_course: ["Delete Course", "tag-red"],
      delete_stream: ["Delete Class", "tag-red"],
      delete_subject: ["Delete Subject", "tag-red"],
      delete_paper: ["Delete Paper", "tag-red"]
    };
    list.innerHTML = state.requests.map((r) => {
      const [label, cls] = tagMap[r.type] || [r.type, ""];
      const paperObj = r.payload?.paper;
      const thumb = paperObj ? getPaperThumb(paperObj, "Drive") : "";
      const fb = gd().buildFallbackThumbSvg("Drive");
      return `
        <div class="pending-item neu-raised-sm">
          ${paperObj ? `<img src="${thumb}" alt="Paper preview" data-fb="${fb}" />` : ""}
          <div class="pending-info">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px">
              <span class="tag ${cls}">${label}</span>
              <strong>${escapeHtml(r.title)}</strong>
            </div>
            <p class="muted small">${escapeHtml(r.subtitle)} • By ${escapeHtml(r.requestedBy)}</p>
          </div>
          <div class="pending-actions">
            ${paperObj ? `<button class="btn btn-soft btn-sm" type="button" data-req-view="${escapeHtml(r.id)}">👁</button>` : ""}
            <button class="btn btn-success btn-sm" type="button" data-req-approve="${escapeHtml(r.id)}">Approve</button>
            <button class="btn btn-danger btn-sm" type="button" data-req-reject="${escapeHtml(r.id)}">Reject</button>
          </div>
        </div>
      `;
    }).join("");

    list.querySelectorAll("img[data-fb]").forEach((imgEl) => {
      imgEl.addEventListener("error", () => {
        if (imgEl.dataset.fb && imgEl.src !== imgEl.dataset.fb) imgEl.src = imgEl.dataset.fb;
      }, { once: true });
    });

    list.querySelectorAll("[data-req-view]").forEach((b) => b.addEventListener("click", () => {
      const r = state.requests.find((x) => x.id === b.dataset.reqView);
      if (r?.payload?.paper) openViewer(r.payload.paper);
    }));
    list.querySelectorAll("[data-req-approve]").forEach((b) => b.addEventListener("click", () => approveRequest(b.dataset.reqApprove)));
    list.querySelectorAll("[data-req-reject]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.reqReject;
      const target = state.requests.find((x) => x.id === id);
      try {
        if (target?.type === "add_paper" && target.payload?.paper) {
          for (const pg of (target.payload.paper.pages || [])) {
            if (pg.driveFileId) await gd().deleteFileFromDrive(pg.driveFileId);
          }
        }
        if (useCloud()) {
          if (target?.type === "add_paper" && target.payload?.paper) {
            await sb().deletePaperStorageFiles(target.payload.paper);
          }
          await sb().deleteRequest(id);
        } else {
          await idbDelete("requests", id);
        }
        state.requests = state.requests.filter((x) => x.id !== id);
        showToast("Request reject kar di gayi.", "danger");
        updatePendingBadges(); renderRequestsQueue();
      } catch (err) {
        showToast(err.message || "Reject failed.", "danger");
      }
    }));
  }

  async function approveRequest(reqId) {
    const r = state.requests.find((x) => x.id === reqId);
    if (!r) return;
    try {
      if (r.type === "add_paper") {
        if (r.payload.newSubject) await applyEntityChange("subject", r.payload.newSubject);
        if (useCloud()) await sb().insertPaper(r.payload.paper);
        else await idbPut("papers", r.payload.paper);
        state.papers.unshift(r.payload.paper);
      } else if (r.type === "add_course") await applyEntityChange("course", r.payload);
      else if (r.type === "add_stream") await applyEntityChange("stream", r.payload);
      else if (r.type === "add_subject") await applyEntityChange("subject", r.payload);
      else if (r.type.startsWith("delete_")) await executeDelete(r.type.replace("delete_", ""), r.payload.targetId);

      if (useCloud()) await sb().deleteRequest(reqId);
      else await idbDelete("requests", reqId);
      state.requests = state.requests.filter((x) => x.id !== reqId);
      showToast(`Approved & updated: ${r.title}`, "success");
      updatePendingBadges(); renderRequestsQueue(); renderManageData(); refreshAllViews();
    } catch (err) {
      showToast(err.message || "Approve failed.", "danger");
    }
  }

  function renderManageData() {
    document.querySelectorAll("#manageScopePills [data-scope]").forEach((b) => b.classList.toggle("active", b.dataset.scope === state.manageScope));
    $("manageAddNewBtn").textContent = state.manageScope === "papers" ? "+ Upload Paper" : `+ Add ${state.manageScope.slice(0, -1)}`;

    const list = $("manageList");
    let rows = [];
    if (state.manageScope === "courses") {
      rows = state.courses.map((c) => ({ id: c.id, kind: "course", title: `${c.icon} ${c.name}`, meta: `${c.fullName} • ${c.semesters} Semesters`, item: c }));
    } else if (state.manageScope === "streams") {
      rows = state.streams.map((st) => ({ id: st.id, kind: "stream", title: `${st.icon} ${st.name}`, meta: `${getCourse(st.courseId)?.name || ""} • ${st.semesters || 6} Semesters`, item: st }));
    } else if (state.manageScope === "subjects") {
      rows = state.subjects.map((s) => ({ id: s.id, kind: "subject", title: `${s.name} (${s.code})`, meta: `${getCourse(s.courseId)?.name || ""} • ${getStream(s.streamId)?.name || ""} • Sem ${s.semester} • ${s.category}`, item: s }));
    } else {
      rows = state.papers.map((p) => {
        const s = getSubject(p.subjectId);
        return { id: p.id, kind: "paper", title: `${s ? s.name : "Paper"} (${p.year} ${p.type})`, meta: `${getCourse(p.courseId)?.name || ""} • Sem ${p.semester} • ${p.pages.length} pages`, item: p };
      });
    }

    if (!rows.length) {
      list.innerHTML = `<div class="empty-state neu-inset-sm"><p class="muted">Koi item nahi hai.</p></div>`;
      return;
    }
    list.innerHTML = rows.map((r) => `
      <div class="manage-item neu-raised-sm">
        <div class="pending-info">
          <strong>${escapeHtml(r.title)}</strong>
          <p class="muted small">${escapeHtml(r.meta)}</p>
        </div>
        <div class="pending-actions">
          ${r.kind === "paper"
            ? `<button class="btn btn-soft btn-sm" type="button" data-mg-view="${escapeHtml(r.id)}">👁</button>`
            : `<button class="btn btn-soft btn-sm" type="button" data-mg-edit="${escapeHtml(r.id)}" data-mg-kind="${r.kind}">Edit</button>`}
          <button class="btn btn-danger btn-sm" type="button" data-mg-del="${escapeHtml(r.id)}" data-mg-kind="${r.kind}">Delete</button>
        </div>
      </div>
    `).join("");

    list.querySelectorAll("[data-mg-view]").forEach((b) => b.addEventListener("click", () => { const p = state.papers.find((x) => x.id === b.dataset.mgView); if (p) openViewer(p); }));
    list.querySelectorAll("[data-mg-edit]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.mgKind, id = b.dataset.mgEdit;
      const item = k === "course" ? getCourse(id) : k === "stream" ? getStream(id) : getSubject(id);
      if (item) openEntityModal("edit", k, item);
    }));
    list.querySelectorAll("[data-mg-del]").forEach((b) => b.addEventListener("click", async () => {
      const k = b.dataset.mgKind, id = b.dataset.mgDel;
      if (!confirm(`Confirm permanent delete (${k})?`)) return;
      await executeDelete(k, id);
      showToast(`${k.toUpperCase()} delete kar diya gaya.`, "danger");
      renderManageData(); refreshAllViews();
    }));
  }

  function renderMessagesInbox() {
    const list = $("messagesList");
    if (!state.messages.length) {
      list.innerHTML = `<div class="empty-state neu-inset-sm" style="padding:26px 16px"><div class="empty-icon">📭</div><p class="muted">Abhi koi Contact Us message nahi hai.</p></div>`;
      return;
    }
    list.innerHTML = state.messages.map((m) => `
      <div class="pending-item neu-raised-sm">
        <div class="pending-info">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${!m.read ? `<span class="tag tag-yellow">New</span>` : `<span class="tag">Read</span>`}
            <strong>${escapeHtml(m.name)}</strong>
            <span class="muted small">(${escapeHtml(m.contactInfo)})</span>
          </div>
          <p class="small" style="margin-top:4px">${escapeHtml(m.text)}</p>
        </div>
        <div class="pending-actions">
          ${!m.read ? `<button class="btn btn-success btn-sm" type="button" data-msg-read="${escapeHtml(m.id)}">Mark Read</button>` : ""}
          <button class="btn btn-danger btn-sm" type="button" data-msg-del="${escapeHtml(m.id)}">Delete</button>
        </div>
      </div>
    `).join("");
    list.querySelectorAll("[data-msg-read]").forEach((b) => b.addEventListener("click", async () => {
      const m = state.messages.find((x) => x.id === b.dataset.msgRead);
      if (!m) return;
      if (useCloud()) await sb().markMessageRead(m.id);
      else await idbPut("messages", { ...m, read: true });
      m.read = true;
      updatePendingBadges(); renderMessagesInbox();
    }));
    list.querySelectorAll("[data-msg-del]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.msgDel;
      if (useCloud()) await sb().deleteMessage(id);
      else await idbDelete("messages", id);
      state.messages = state.messages.filter((x) => x.id !== id);
      updatePendingBadges(); renderMessagesInbox();
    }));
  }

  function refreshAllViews() {
    renderFromRoute(state.route);
    updatePendingBadges();
  }

  // ---------------- Wire Events ----------------
  function bindEvents() {
    const closeAdminIfOpen = () => { if (!$("adminModal").classList.contains("hidden")) { $("adminModal").classList.add("hidden"); document.body.style.overflow = ""; } };

    $("navBrand").addEventListener("click", () => { closeAdminIfOpen(); navigate({ view: "home" }); });
    $("navHomeBtn").addEventListener("click", () => { closeAdminIfOpen(); navigate({ view: "home" }); });
    $("navCoursesBtn").addEventListener("click", () => { closeAdminIfOpen(); navigate({ view: "home", scrollCourses: true }); });
    $("navAdminBtn").addEventListener("click", () => openAdminModal("login"));

    $("footerHomeBtn").addEventListener("click", () => navigate({ view: "home", scrollCourses: true }));
    $("footerUploadBtn").addEventListener("click", () => openUploadModal());
    $("footerContactBtn").addEventListener("click", () => openAdminModal("contact"));
    $("footerAdminBtn").addEventListener("click", () => openAdminModal("login"));

    $("navUploadBtn").addEventListener("click", () => openUploadModal());
    $("homeUploadCta").addEventListener("click", () => openUploadModal());
    $("courseAddStreamBtn").addEventListener("click", () => openEntityModal("add", "stream", null, { courseId: state.route.courseId }));
    $("courseUploadBtn").addEventListener("click", () => openUploadModal({ courseId: state.route.courseId }));
    $("streamAddSubjectBtn").addEventListener("click", () => openEntityModal("add", "subject", null, { courseId: state.route.courseId, streamId: state.route.streamId, semester: state.streamSelectedSem, category: state.streamSelectedCat }));
    $("streamUploadBtn").addEventListener("click", () => openUploadModal({ courseId: state.route.courseId, streamId: state.route.streamId, semester: state.streamSelectedSem, category: state.streamSelectedCat }));
    $("subjectUploadBtn").addEventListener("click", () => { const s = getSubject(state.route.subjectId); openUploadModal(s ? { courseId: s.courseId, streamId: s.streamId, category: s.category, semester: s.semester, subjectId: s.id } : {}); });
    $("subjectDeleteReqBtn").addEventListener("click", () => { const s = getSubject(state.route.subjectId); if (s) openDeleteReqModal("subject", s.id, `${s.name} (${s.code})`); });

    $("themeToggle").addEventListener("click", () => applyTheme(state.theme === "light" ? "dark" : "light"));

    $("globalSearchInput").addEventListener("input", renderGlobalSearch);
    $("globalSearchClear").addEventListener("click", () => { $("globalSearchInput").value = ""; renderGlobalSearch(); $("globalSearchInput").focus(); });
    document.addEventListener("click", (e) => { if (!e.target.closest(".search-wrap")) $("globalSearchResults").classList.add("hidden"); });
    $("subjectSearchInput").addEventListener("input", (e) => { state.streamSearchQuery = e.target.value; if (state.route.streamId) renderStreamSubjectsView(state.route.streamId); });

    // Entity Modal
    $("entityCloseBtn").addEventListener("click", closeEntityModal);
    $("entityCancelBtn").addEventListener("click", closeEntityModal);
    $("entityModal").addEventListener("click", (e) => { if (e.target === $("entityModal")) closeEntityModal(); });
    $("entityForm").addEventListener("submit", handleEntitySubmit);

    // Delete Req Modal
    $("deleteReqCloseBtn").addEventListener("click", closeDeleteReqModal);
    $("deleteReqCancelBtn").addEventListener("click", closeDeleteReqModal);
    $("deleteReqModal").addEventListener("click", (e) => { if (e.target === $("deleteReqModal")) closeDeleteReqModal(); });
    $("deleteReqForm").addEventListener("submit", handleDeleteReqSubmit);

    // Admin Modal
    $("adminCloseBtn").addEventListener("click", closeAdminModal);
    $("adminModal").addEventListener("click", (e) => { if (e.target === $("adminModal")) closeAdminModal(); });
    $("adminLogoutBtn").addEventListener("click", async () => {
      if (useCloud()) {
        await sb().signOutAdmin();
        state.requests = [];
        state.messages = [];
      }
      state.currentAdmin = null;
      updatePendingBadges();
      showToast("Logged out successfully.", "info");
      openAdminModal("login");
    });
    document.querySelectorAll("[data-pub-tab]").forEach((b) => b.addEventListener("click", () => switchPublicTab(b.dataset.pubTab)));
    document.querySelectorAll("[data-adm-tab]").forEach((b) => b.addEventListener("click", () => switchAdminTab(b.dataset.admTab)));
    $("adminLoginForm").addEventListener("submit", handleAdminLogin);
    $("contactForm").addEventListener("submit", handleContactSubmit);
    document.querySelectorAll("#manageScopePills [data-scope]").forEach((b) => b.addEventListener("click", () => { state.manageScope = b.dataset.scope; renderManageData(); }));
    $("manageAddNewBtn").addEventListener("click", () => {
      if (state.manageScope === "papers") openUploadModal();
      else openEntityModal("add", state.manageScope.slice(0, -1));
    });

    // Upload Modal
    $("uploadCloseBtn").addEventListener("click", closeUploadModal);
    $("uploadCancelBtn").addEventListener("click", closeUploadModal);
    $("uploadModal").addEventListener("click", (e) => { if (e.target === $("uploadModal")) closeUploadModal(); });
    $("uploadCourse").addEventListener("change", (e) => {
      const cid = e.target.value, sts = getCourseStreams(cid);
      populateUploadStreams(cid, sts[0]?.id || "");
      populateUploadSemesters(cid, sts[0]?.id || "", 1);
      populateUploadSubjects(sts[0]?.id || "", $("uploadCategory").value, 1, "");
    });
    $("uploadStream").addEventListener("change", (e) => {
      populateUploadSemesters($("uploadCourse").value, e.target.value, 1);
      populateUploadSubjects(e.target.value, $("uploadCategory").value, 1, "");
    });
    $("uploadCategory").addEventListener("change", (e) => populateUploadSubjects($("uploadStream").value, e.target.value, $("uploadSemester").value, ""));
    $("uploadSemester").addEventListener("change", (e) => populateUploadSubjects($("uploadStream").value, $("uploadCategory").value, e.target.value, ""));
    $("toggleNewSubjectBtn").addEventListener("click", () => setAddingNewSubject(!state.addingNewSubject));
    document.querySelectorAll("#uploadTypeGroup .seg-btn").forEach((b) => b.addEventListener("click", () => {
      state.uploadExamType = b.dataset.type;
      document.querySelectorAll("#uploadTypeGroup .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
    }));
    const dz = $("dropzone"), fi = $("paperFileInput");
    dz.addEventListener("click", () => fi.click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => { e.preventDefault(); dz.classList.remove("dragover"); handleSelectedFiles(e.dataTransfer.files); });
    fi.addEventListener("change", (e) => { handleSelectedFiles(e.target.files); fi.value = ""; });
    $("uploadForm").addEventListener("submit", handleUploadSubmit);
    document.querySelectorAll("[data-upload-mode]").forEach((b) => b.addEventListener("click", () => switchUploadMode(b.dataset.uploadMode)));
    $("addDriveLinkBtn").addEventListener("click", handleAddDriveLink);
    $("driveLinkInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); handleAddDriveLink(); }
    });

    // Viewer
    $("viewerCloseBtn").addEventListener("click", closeViewer);
    $("viewerModal").addEventListener("click", (e) => { if (e.target === $("viewerModal")) closeViewer(); });
    $("viewerPrevBtn").addEventListener("click", () => { if (state.viewer.pageIndex > 0) { state.viewer.pageIndex--; state.viewer.zoom = 1; state.viewer.rotation = 0; renderViewer(); } });
    $("viewerNextBtn").addEventListener("click", () => { if (state.viewer.paper && state.viewer.pageIndex < state.viewer.paper.pages.length - 1) { state.viewer.pageIndex++; state.viewer.zoom = 1; state.viewer.rotation = 0; renderViewer(); } });
    $("zoomInBtn").addEventListener("click", () => { state.viewer.zoom = Math.min(3, +(state.viewer.zoom + 0.25).toFixed(2)); renderViewer(); });
    $("zoomOutBtn").addEventListener("click", () => { state.viewer.zoom = Math.max(0.5, +(state.viewer.zoom - 0.25).toFixed(2)); renderViewer(); });
    $("rotateBtn").addEventListener("click", () => { state.viewer.rotation = (state.viewer.rotation + 90) % 360; renderViewer(); });
    $("viewerDownloadPageBtn").addEventListener("click", () => {
      const { paper, pageIndex } = state.viewer; if (!paper) return;
      const sub = getSubject(paper.subjectId);
      triggerDownload(paper.pages[pageIndex].dataUrl, `IGU_${sub ? sub.code : "PAPER"}_${paper.year}_page${pageIndex + 1}.jpg`);
      showToast("Page downloaded!", "success");
    });
    $("viewerDownloadPdfBtn").addEventListener("click", () => {
      const { paper, pageIndex } = state.viewer;
      if (!paper) return;
      if (isDrivePaper(paper)) {
        const pg = paper.pages[pageIndex];
        window.open(pg.downloadUrl || pg.viewUrl, "_blank", "noopener");
      } else {
        downloadPaperAsPdf(paper);
      }
    });
    $("viewerOpenDriveBtn").addEventListener("click", () => {
      const { paper, pageIndex } = state.viewer;
      const pg = paper?.pages?.[pageIndex];
      if (pg?.viewUrl) window.open(pg.viewUrl, "_blank", "noopener");
    });

    document.addEventListener("keydown", (e) => {
      if (!$("viewerModal").classList.contains("hidden")) {
        if (e.key === "Escape") closeViewer();
        if (e.key === "ArrowLeft") $("viewerPrevBtn").click();
        if (e.key === "ArrowRight") $("viewerNextBtn").click();
        if (e.key === "+" || e.key === "=") $("zoomInBtn").click();
        if (e.key === "-") $("zoomOutBtn").click();
        if (e.key.toLowerCase() === "r") $("rotateBtn").click();
        return;
      }
      if (e.key === "Escape") {
        if (!$("entityModal").classList.contains("hidden")) closeEntityModal();
        else if (!$("deleteReqModal").classList.contains("hidden")) closeDeleteReqModal();
        else if (!$("uploadModal").classList.contains("hidden")) closeUploadModal();
        else if (!$("adminModal").classList.contains("hidden")) closeAdminModal();
      }
    });

    window.addEventListener("hashchange", () => renderFromRoute(parseHash()));
    window.addEventListener("resize", () => setActiveNavTab(state.activeNavTab));
  }

  // ---------------- Boot (Seed initial IGU data once) ----------------
  async function init() {
    $("collegeNameNav").textContent = window.COLLEGE_CONFIG.collegeName;
    $("collegeTagNav").textContent = window.COLLEGE_CONFIG.tagline;
    $("footerCollegeName").textContent = window.COLLEGE_CONFIG.fullName;

    try { const t = localStorage.getItem("igu_paperhub_theme"); if (t === "dark" || t === "light") applyTheme(t); } catch (_) {}

    if (useCloud()) {
      try {
        $("adminLoginIdLabel").textContent = "Admin ID ya Email (Supabase Auth)";
        $("adminLoginId").placeholder = "Gautam / Hemant / Prince ya email";
        $("adminLoginId").type = "text";
        $("backendModeNote").innerHTML = "<strong>Cloud Backend LIVE (Supabase + Google Drive):</strong> Approve karte hi data Postgres mein save hota hai aur sabhi students ko live dikhta hai.";

        const data = await sb().fetchPublicData();
        state.courses = data.courses;
        state.streams = data.streams;
        state.subjects = data.subjects;
        state.papers = data.papers;
        state.requireApproval = true;

        const admin = await sb().getCurrentAdmin();
        if (admin) {
          state.currentAdmin = admin;
          const queues = await sb().fetchAdminQueues();
          state.requests = queues.requests;
          state.messages = queues.messages;
        }
      } catch (err) {
        console.error("Supabase init failed:", err);
        showToast("Supabase connect error — check supabase-config.js & schema.sql.", "danger");
      }
    } else {
      $("backendModeNote").innerHTML = "<strong>Local Demo Mode (IndexedDB):</strong> Live multi-device sync ke liye <code>supabase-config.js</code> mein apna Supabase URL aur Publishable Key daalein (details: <code>SUPABASE_SETUP.md</code>).";
      state.db = await openDB();
      const settings = await idbGetAll("settings");
      const seeded = settings.find((x) => x.key === "seeded_v4");
      state.requireApproval = true;

      if (!seeded) {
        state.courses = [...window.INITIAL_COURSES];
        state.streams = [...window.INITIAL_STREAMS];
        state.subjects = [...window.INITIAL_SUBJECTS];
        state.papers = window.buildInitialSamplePapers();
        for (const c of state.courses) await idbPut("courses", c);
        for (const st of state.streams) await idbPut("streams", st);
        for (const s of state.subjects) await idbPut("subjects", s);
        for (const p of state.papers) await idbPut("papers", p);
        await idbPut("settings", { key: "seeded_v4", value: true });
      } else {
        state.courses = await idbGetAll("courses");
        state.streams = await idbGetAll("streams");
        state.subjects = await idbGetAll("subjects");
        state.papers = await idbGetAll("papers");
      }

      state.requests = (await idbGetAll("requests")).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      state.messages = (await idbGetAll("messages")).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    bindEvents();
    renderFromRoute(parseHash());
    requestAnimationFrame(() => setActiveNavTab(state.activeNavTab));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setActiveNavTab(state.activeNavTab));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
