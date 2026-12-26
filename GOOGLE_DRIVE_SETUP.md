# Google Drive Direct Upload Setup — Campus PaperHub

Is setup ke baad jab bhi koi student website par **Photo ya PDF upload** karega, file **seedha aapke Google Drive folder** mein upload hogi (no manual link pasting needed!).

## Step 1: Google Drive Folder — Already Created!
- **Folder ID:** `1Cj5wU5qS1ZdHiZ7tBJm7uhLm2CNrYDSb`
- **Folder Link:** https://drive.google.com/drive/folders/1Cj5wU5qS1ZdHiZ7tBJm7uhLm2CNrYDSb
- Ye ID pehle hi `google-drive/Code.gs` aur `google-drive-config.js` mein pre-filled hai!

## Step 2: Google Apps Script Deploy Karein (Only 1 Minute)
1. [Google Apps Script](https://script.google.com/) kholein → **New project**.
2. Editor ka purana code hata kar [google-drive/Code.gs](google-drive/Code.gs) ka poora code paste karein *(Folder ID already andar set hai!)*.
3. **Save** (`Ctrl+S`) karein.
4. Upar right side **Deploy → New deployment** click karein:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. **Deploy** par click karein, Google permissions **Allow** karein, aur **Web app URL** (`https://script.google.com/macros/s/.../exec`) copy karein.

## Step 3: Website Mein URL Paste Karein
[google-drive-config.js](google-drive-config.js) kholein aur apna URL paste karein:
```js
window.GDRIVE_CONFIG = {
  appsScriptUrl: "https://script.google.com/macros/s/AKfycb.../exec",
  folderId: "1Cj5wU5qS1ZdHiZ7tBJm7uhLm2CNrYDSb"
};
```
Bas! Page refresh karein (aur GitHub par push karein) — ab har student ki uploaded photo/PDF seedha aapke Google Drive folder mein save hogi, aur **Admin approval** ke baad sabhi students ko preview & download ke saath dikhegi!
