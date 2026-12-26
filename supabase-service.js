/* ============================================================
   Campus PaperHub — Supabase Backend Service Layer
   Handles Auth (3 fixed admins), Postgres CRUD, Approval Queue,
   Contact Messages, and Storage image uploads.
   Gracefully reports isEnabled() = false when config is empty.
   ============================================================ */

(function () {
  "use strict";

  const cfg = window.SUPABASE_CONFIG || {};
  const enabled = Boolean(cfg.url && cfg.publishableKey && window.supabase && typeof window.supabase.createClient === "function");
  const client = enabled ? window.supabase.createClient(cfg.url, cfg.publishableKey) : null;
  const bucket = cfg.storageBucket || "question-papers";

  // Mappers: Postgres snake_case <-> Frontend camelCase
  const mapCourseFromDb = (r) => ({
    id: r.id, name: r.name, fullName: r.full_name, icon: r.icon,
    accent: r.accent, semesters: r.semesters, description: r.description
  });
  const mapCourseToDb = (c) => ({
    id: c.id, name: c.name, full_name: c.fullName, icon: c.icon || "📘",
    accent: c.accent || "blue", semesters: Number(c.semesters) || 6, description: c.description || ""
  });

  const mapStreamFromDb = (r) => ({
    id: r.id, courseId: r.course_id, name: r.name, icon: r.icon,
    accent: r.accent, semesters: r.semesters, description: r.description,
    highlights: Array.isArray(r.highlights) ? r.highlights : []
  });
  const mapStreamToDb = (s) => ({
    id: s.id, course_id: s.courseId, name: s.name, icon: s.icon || "📂",
    accent: s.accent || "blue", semesters: Number(s.semesters) || 6,
    description: s.description || "", highlights: Array.isArray(s.highlights) ? s.highlights : []
  });

  const mapSubjectFromDb = (r) => ({
    id: r.id, courseId: r.course_id, streamId: r.stream_id,
    category: r.category, semester: r.semester, name: r.name, code: r.code
  });
  const mapSubjectToDb = (s) => ({
    id: s.id, course_id: s.courseId, stream_id: s.streamId,
    category: s.category, semester: Number(s.semester) || 1, name: s.name, code: s.code
  });

  const mapPaperFromDb = (r) => ({
    id: r.id, courseId: r.course_id, streamId: r.stream_id, subjectId: r.subject_id,
    semester: r.semester, year: r.year, type: r.type, uploader: r.uploader,
    status: r.status, createdAt: r.created_at,
    pages: (Array.isArray(r.pages) ? r.pages : []).map((pg) => ({
      source: pg.source || (pg.driveFileId ? "gdrive" : "local"),
      driveFileId: pg.driveFileId || null,
      name: pg.name,
      mimeType: pg.mimeType || "image/jpeg",
      viewUrl: pg.viewUrl || null,
      previewUrl: pg.previewUrl || null,
      downloadUrl: pg.downloadUrl || null,
      thumbUrl: pg.thumbUrl || null,
      path: pg.path || null,
      dataUrl: pg.thumbUrl || pg.url || pg.dataUrl || ""
    }))
  });
  const mapPaperToDb = (p) => ({
    id: p.id, course_id: p.courseId, stream_id: p.streamId, subject_id: p.subjectId,
    semester: Number(p.semester) || 1, year: Number(p.year), type: p.type,
    uploader: p.uploader || "Student", status: p.status || "approved",
    pages: (p.pages || []).map((pg) => ({
      source: pg.source || (pg.driveFileId ? "gdrive" : "local"),
      driveFileId: pg.driveFileId || null,
      name: pg.name,
      mimeType: pg.mimeType || "image/jpeg",
      viewUrl: pg.viewUrl || null,
      previewUrl: pg.previewUrl || null,
      downloadUrl: pg.downloadUrl || null,
      thumbUrl: pg.thumbUrl || null,
      path: pg.path || null,
      url: pg.url || pg.thumbUrl || pg.dataUrl || ""
    }))
  });

  const mapRequestFromDb = (r) => ({
    id: r.id, type: r.type, title: r.title, subtitle: r.subtitle,
    requestedBy: r.requested_by, payload: r.payload || {}, createdAt: r.created_at
  });
  const mapRequestToDb = (r) => ({
    id: r.id, type: r.type, title: r.title, subtitle: r.subtitle || "",
    requested_by: r.requestedBy || "Student", payload: r.payload || {}
  });

  const mapMessageFromDb = (r) => ({
    id: r.id, name: r.name, contactInfo: r.contact_info,
    text: r.text, read: Boolean(r.read), createdAt: r.created_at
  });

  function dataUrlToBlob(dataUrl) {
    const [meta, b64] = dataUrl.split(",");
    const mimeMatch = meta.match(/data:([^;]+);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  async function must(promise) {
    const { data, error } = await promise;
    if (error) throw new Error(error.message || "Supabase error");
    return data;
  }

  window.SupabaseService = {
    isEnabled: () => enabled,
    client,

    // -------- Public Catalog Fetch --------
    async fetchPublicData() {
      const [courses, streams, subjects, papers, settings] = await Promise.all([
        must(client.from("courses").select("*").order("created_at", { ascending: true })),
        must(client.from("streams").select("*").order("created_at", { ascending: true })),
        must(client.from("subjects").select("*").order("semester", { ascending: true }).order("name", { ascending: true })),
        must(client.from("papers").select("*").eq("status", "approved").order("created_at", { ascending: false })),
        must(client.from("app_settings").select("*"))
      ]);
      const reqApprovalRow = settings.find((s) => s.key === "require_approval");
      return {
        courses: courses.map(mapCourseFromDb),
        streams: streams.map(mapStreamFromDb),
        subjects: subjects.map(mapSubjectFromDb),
        papers: papers.map(mapPaperFromDb),
        requireApproval: reqApprovalRow ? Boolean(reqApprovalRow.value) : true
      };
    },

    // -------- Admin Auth (Strictly verified via public.admin_users) --------
    async getCurrentAdmin() {
      const { data: { session } } = await client.auth.getSession();
      if (!session?.user) return null;
      const { data, error } = await client
        .from("admin_users")
        .select("user_id, display_name, email")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (error || !data) return null;
      return { id: data.user_id, email: data.email, name: data.display_name };
    },

    async signInAdmin(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message || "Invalid email or password");
      const { data: adminRow, error: aErr } = await client
        .from("admin_users")
        .select("user_id, display_name, email")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (aErr || !adminRow) {
        await client.auth.signOut();
        throw new Error("Ye account authorized 3 Admins ki list mein nahi hai.");
      }
      return { id: adminRow.user_id, email: adminRow.email, name: adminRow.display_name };
    },

    async signOutAdmin() {
      await client.auth.signOut();
    },

    // -------- Admin Queues --------
    async fetchAdminQueues() {
      const [reqs, msgs] = await Promise.all([
        must(client.from("requests").select("*").order("created_at", { ascending: false })),
        must(client.from("contact_messages").select("*").order("created_at", { ascending: false }))
      ]);
      return {
        requests: reqs.map(mapRequestFromDb),
        messages: msgs.map(mapMessageFromDb)
      };
    },

    // -------- Storage Image Upload --------
    async uploadPaperPages(paperId, pages) {
      const uploaded = [];
      for (let i = 0; i < pages.length; i++) {
        const pg = pages[i];
        if (pg.path && pg.url) {
          uploaded.push(pg);
          continue;
        }
        const safeName = (pg.name || `page-${i + 1}.jpg`).replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `papers/${paperId}/${Date.now()}_${i + 1}_${safeName}`;
        const blob = dataUrlToBlob(pg.dataUrl);
        const { error } = await client.storage.from(bucket).upload(path, blob, {
          contentType: blob.type || "image/jpeg",
          upsert: false
        });
        if (error) throw new Error(`Image upload failed: ${error.message}`);
        const { data: pub } = client.storage.from(bucket).getPublicUrl(path);
        uploaded.push({ name: pg.name || `page-${i + 1}.jpg`, path, url: pub.publicUrl, dataUrl: pub.publicUrl });
      }
      return uploaded;
    },

    async deletePaperStorageFiles(paper) {
      const paths = (paper?.pages || []).map((p) => p.path).filter(Boolean);
      if (paths.length) {
        await client.storage.from(bucket).remove(paths);
      }
    },

    // -------- CRUD Operations --------
    upsertCourse: (c) => must(client.from("courses").upsert(mapCourseToDb(c))),
    deleteCourse: (id) => must(client.from("courses").delete().eq("id", id)),

    upsertStream: (s) => must(client.from("streams").upsert(mapStreamToDb(s))),
    deleteStream: (id) => must(client.from("streams").delete().eq("id", id)),

    upsertSubject: (s) => must(client.from("subjects").upsert(mapSubjectToDb(s))),
    deleteSubject: (id) => must(client.from("subjects").delete().eq("id", id)),

    insertPaper: (p) => must(client.from("papers").insert(mapPaperToDb(p))),
    deletePaper: (id) => must(client.from("papers").delete().eq("id", id)),

    insertRequest: (r) => must(client.from("requests").insert(mapRequestToDb(r))),
    deleteRequest: (id) => must(client.from("requests").delete().eq("id", id)),

    insertMessage: (m) => must(client.from("contact_messages").insert({
      id: m.id, name: m.name, contact_info: m.contactInfo, text: m.text, read: false
    })),
    markMessageRead: (id) => must(client.from("contact_messages").update({ read: true }).eq("id", id)),
    deleteMessage: (id) => must(client.from("contact_messages").delete().eq("id", id)),

    setRequireApproval: (val) => must(client.from("app_settings").upsert({
      key: "require_approval", value: Boolean(val), updated_at: new Date().toISOString()
    }))
  };
})();
