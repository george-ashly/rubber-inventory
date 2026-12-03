RUBBER INVENTORY PWA - IPHONE EDITION
======================================

WHAT THIS APP DOES
- Daily tapping log: date, trees tapped, latex kg, weather and notes.
- Optional latex payment tracking: rate/kg, calculated total, amount received, balance and payment method.
- Dashboard: today's totals and this month's totals/average.
- History: edit/delete/filter records.
- Price board: editable indicative prices for RSS 4, RSS 5, ISNR 20 and Latex 60%.
- Stock value calculator.
- Tapping guide: S/2 d3, 30-degree cut, approximately 1 mm depth, early morning, bark care.
- Local database: IndexedDB in Safari on the iPhone.
- Local JSON export/import.
- Google Drive backup integration (requires your own Google OAuth Client ID).

IMPORTANT STORAGE NOTES
The primary database is IndexedDB on this iPhone. It is not an online database and does not sync between devices. Do not clear Safari website data or delete the PWA without a current backup. Export a local backup periodically even when Google Drive is connected.

GOOGLE DRIVE SETUP (ONE-TIME DEVELOPER CONFIGURATION)
Google requires an OAuth Client ID. The app intentionally does not contain a shared client ID or password.

1. On a computer, open https://console.cloud.google.com/
2. Create a Google Cloud project (or select one).
3. In APIs & Services > Library, enable "Google Drive API".
4. Configure Google Auth Platform / OAuth consent screen.
   - Choose External if this is a personal Google account.
   - Add your Google account as a test user while the app is in Testing.
5. Create Credentials > OAuth client ID > Web application.
6. Add the exact HTTPS origin where this app will be hosted under Authorized JavaScript origins.
   Example: https://your-domain.example
   Do not add a path such as /rubber-app/.
7. Copy the Client ID (it ends in .apps.googleusercontent.com).
8. Host this folder on an HTTPS static web host, or a domain you control. Do not open index.html as a file.
9. Open the hosted app in Safari on iPhone, go to Backup, paste the Client ID, and tap Connect Google Drive.
10. Complete Google's consent screen. Tap Back up now once to verify the first backup.

GOOGLE DRIVE BEHAVIOUR AND LIMITATIONS
- Uses Google Identity Services in the browser and the drive.file scope. It creates/updates RubberInventoryBackup.json in the user's Drive.
- Access tokens are held in memory only, not saved in local storage. This is safer, but Google access tokens expire. The user may need to tap Connect Google Drive again after reopening the app or after token expiry.
- When an authorised session is active, the app backs up after saving a record, when it returns to the foreground, and when internet reconnects.
- A browser/PWA cannot guarantee a scheduled upload while iOS has suspended or closed it. "Automatic" here means best-effort triggered uploads while the app is active/authorised, not a guaranteed overnight background job.
- The app cannot silently renew access after expiry without a secure OAuth backend or a native app implementation.
- If Google OAuth is still in Testing, test-user restrictions and consent-screen behaviour apply.
- Google Drive backup is a backup copy, not live multi-device sync.
- If upload fails, the local IndexedDB copy remains. Check the backup message and export a JSON backup.

INSTALL ON IPHONE
1. Deploy the app to an HTTPS website. PWA install and service workers require HTTPS (localhost is the development exception).
2. Open the HTTPS app URL in Safari (not an in-app browser).
3. Tap Share > Add to Home Screen.
4. Enable "Open as Web App" if iOS shows that option, then tap Add.
5. Launch Rubber Log from the Home Screen.

HOSTING
This app can be hosted as static files; it does not need PHP, MySQL, XAMPP or a backend for its local data features. Any HTTPS static hosting can serve it. The Google Drive integration still needs the OAuth origin configured exactly.

TEST BEFORE USING REAL RECORDS
- Add a sample daily log and verify it appears on Dashboard and History.
- Close/reopen the PWA and confirm the record remains.
- Export a JSON backup and verify the file exists in Files.
- Connect Google Drive and upload a backup; verify RubberInventoryBackup.json appears in Drive.
- Test restore using a sample backup before relying on it.
- Keep regular independent exports.

FILES
index.html, styles.css, db.js, drive.js, app.js, manifest.webmanifest, sw.js, icons/
