/**
 * ============================================================
 * IGU Meerpur UG PaperHub — Google Drive Direct Upload Script
 * Deploy this in script.google.com (under YOUR Google account):
 *   1. Open https://script.google.com -> New project
 *   2. Paste this entire code & save
 *   3. Set DEFAULT_FOLDER_ID below to your Google Drive folder ID
 *      (optional — if blank, files save in a folder named "IGU_PaperHub_Uploads")
 *   4. Deploy -> New deployment -> Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   5. Copy the Web App URL (.../exec) into google-drive-config.js
 * ============================================================
 */

const DEFAULT_FOLDER_ID = "1Cj5wU5qS1ZdHiZ7tBJm7uhLm2CNrYDSb"; // IGU_PaperHub_Uploads folder (already created!)
const DEFAULT_FOLDER_NAME = "IGU_PaperHub_Uploads";
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BYTES = 12 * 1024 * 1024; // 12 MB per file

function getTargetFolder_(requestedFolderId) {
  const fid = (requestedFolderId || DEFAULT_FOLDER_ID || "").trim();
  if (fid) {
    return DriveApp.getFolderById(fid);
  }
  const existing = DriveApp.getFoldersByName(DEFAULT_FOLDER_NAME);
  if (existing.hasNext()) return existing.next();
  return DriveApp.createFolder(DEFAULT_FOLDER_NAME);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse_({ ok: true, service: "IGU PaperHub Google Drive Uploader" });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: "Empty request body" });
    }

    const body = JSON.parse(e.postData.contents);

    // Optional delete support for admins
    if (body.action === "delete" && body.fileId) {
      try {
        DriveApp.getFileById(String(body.fileId)).setTrashed(true);
        return jsonResponse_({ ok: true, deleted: true });
      } catch (delErr) {
        return jsonResponse_({ ok: false, error: "Delete failed: " + delErr.message });
      }
    }

    const base64Data = String(body.data || "");
    const mimeType = String(body.mimeType || "image/jpeg");
    const safeName = String(body.fileName || ("IGU_Paper_" + Date.now() + ".jpg"))
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    if (!base64Data) {
      return jsonResponse_({ ok: false, error: "Missing file data" });
    }
    if (ALLOWED_MIME_TYPES.indexOf(mimeType) === -1) {
      return jsonResponse_({ ok: false, error: "Only JPG, PNG, WEBP, or PDF files are allowed." });
    }

    const bytes = Utilities.base64Decode(base64Data);
    if (bytes.length > MAX_BYTES) {
      return jsonResponse_({ ok: false, error: "File too large (max 12 MB)." });
    }

    const folder = getTargetFolder_(body.folderId);
    const blob = Utilities.newBlob(bytes, mimeType, safeName);
    const file = folder.createFile(blob);

    // Make readable via link so students can preview/download on the website
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileId = file.getId();
    return jsonResponse_({
      ok: true,
      fileId: fileId,
      name: safeName,
      mimeType: mimeType,
      viewUrl: "https://drive.google.com/file/d/" + fileId + "/view",
      previewUrl: "https://drive.google.com/file/d/" + fileId + "/preview",
      downloadUrl: "https://drive.google.com/uc?export=download&id=" + fileId,
      thumbUrl: "https://drive.google.com/thumbnail?id=" + fileId + "&sz=w600"
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}
