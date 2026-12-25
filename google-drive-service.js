/* ============================================================
   IGU PaperHub — Google Drive Helper & Uploader Service
   Supports:
   1. Parsing ANY Google Drive share link -> preview/download/thumb URLs
   2. Direct upload to College's own Google Drive via Apps Script Web App
   ============================================================ */

(function () {
  "use strict";

  const cfg = window.GDRIVE_CONFIG || {};

  function extractDriveFileId(input) {
    const raw = String(input || "").trim();
    if (!raw) return null;

    // Match /file/d/FILE_ID/... or /d/FILE_ID
    let m = raw.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];

    // Match ?id=FILE_ID or &id=FILE_ID
    m = raw.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];

    // Match plain ID pasted directly
    if (/^[a-zA-Z0-9_-]{20,}$/.test(raw)) return raw;

    return null;
  }

  function buildDrivePage(fileId, name, mimeType) {
    return {
      source: "gdrive",
      driveFileId: fileId,
      name: name || `Drive_Paper_${fileId.slice(0, 6)}`,
      mimeType: mimeType || "application/octet-stream",
      viewUrl: `https://drive.google.com/file/d/${fileId}/view`,
      previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
      thumbUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w600`,
      dataUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w600`
    };
  }

  function parseDriveLink(url, label) {
    const id = extractDriveFileId(url);
    if (!id) return null;
    return buildDrivePage(id, label || "Google Drive File");
  }

  function buildFallbackThumbSvg(label) {
    const safe = String(label || "Google Drive").replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480" viewBox="0 0 360 480">
      <rect width="360" height="480" fill="#eef2f8"/>
      <rect x="18" y="18" width="324" height="444" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="18" y="18" width="324" height="8" fill="#2563eb"/>
      <polygon points="180,145 235,240 125,240" fill="#facc15"/>
      <polygon points="125,240 235,240 212,280 148,280" fill="#2563eb"/>
      <polygon points="180,145 148,280 112,240" fill="#dc2626" opacity="0.85"/>
      <text x="180" y="330" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#1e293b">Google Drive</text>
      <text x="180" y="358" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#64748b">${safe.slice(0, 26)}</text>
      <text x="180" y="400" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#2563eb">Tap to Preview</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function isDirectUploadConfigured() {
    return Boolean(cfg.appsScriptUrl && cfg.appsScriptUrl.startsWith("https://script.google.com/"));
  }

  async function uploadFileToDrive(fileObj) {
    if (!isDirectUploadConfigured()) {
      throw new Error("Google Drive direct upload URL configure nahi hai. google-drive-config.js mein Apps Script URL daalein ya 'Google Drive Link' tab use karein.");
    }
    // Note: Content-Type 'text/plain' avoids CORS preflight on Google Apps Script web apps
    const payload = {
      fileName: fileObj.name || `IGU_Paper_${Date.now()}.jpg`,
      mimeType: fileObj.mimeType || "image/jpeg",
      data: fileObj.base64,
      folderId: cfg.folderId || ""
    };

    const res = await fetch(cfg.appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`Google Drive upload HTTP error (${res.status})`);
    const json = await res.json();
    if (!json.ok || !json.fileId) {
      throw new Error(json.error || "Google Drive upload failed");
    }
    return buildDrivePage(json.fileId, json.name || fileObj.name, json.mimeType || fileObj.mimeType);
  }

  async function deleteFileFromDrive(fileId) {
    if (!isDirectUploadConfigured() || !fileId) return;
    try {
      await fetch(cfg.appsScriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "delete", fileId })
      });
    } catch (_) {
      // Non-fatal: admin can also clean up in Drive folder
    }
  }

  window.GoogleDriveService = {
    isDirectUploadConfigured,
    extractDriveFileId,
    buildDrivePage,
    parseDriveLink,
    buildFallbackThumbSvg,
    uploadFileToDrive,
    deleteFileFromDrive
  };
})();
