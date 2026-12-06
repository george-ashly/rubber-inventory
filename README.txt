MILLIL ESTATE - IPHONE WEB APP

This is a private, single-phone rubber estate record app.

FEATURES
- Daily tapping log: date, trees tapped, latex collected, weather and notes.
- Latex payment tracking: rate per kg, sale value, amount received and balance.
- Dashboard and daily history.
- Weekly labour records: week starting, labour name, number of days worked, daily salary and automatically calculated total salary (days × daily salary).
- Editable indicative price board and stock value calculator.
- One-sheet Excel export named MILLIL_ESTATE.xlsx, with daily tapping and weekly labour rows in the same worksheet (Farm Records).
- Local JSON recovery export/import.
- Google Drive backup uploads/updates MILLIL_ESTATE.xlsx.

DATA STORAGE
The live data is stored in IndexedDB in the browser on the iPhone. Google Drive stores a separate Excel workbook backup. The app does not require a PHP/MySQL server or an app login. Keep the JSON recovery export somewhere safe as an additional restore copy.

DEPLOYMENT
1. Upload all files and the icons folder to the existing GitHub Pages repository.
2. Keep the GitHub Pages URL and OAuth JavaScript origin unchanged.
3. Open the app in Safari on the iPhone and use Share > Add to Home Screen.
4. In Backup & settings, enter the existing Google OAuth Web Client ID and connect.

GOOGLE DRIVE
- Enable Google Drive API in the Google Cloud project.
- OAuth scope: https://www.googleapis.com/auth/drive.file
- Add the Google account used by the app as an OAuth test user while the consent screen is in testing.
- The app creates/updates MILLIL_ESTATE.xlsx in the connected Google Drive.
- Google access tokens are held in memory and expire. Reconnect when prompted.

BACKUP LIMITATION
Automatic backup is best-effort after saving records and when the app is active/reopened or comes back online. iOS may suspend a PWA in the background, so a timed backup while the app is closed cannot be guaranteed. Use Back up now periodically.

EXCEL LIBRARY
The Excel export uses SheetJS from its public CDN. An internet connection is needed to load the Excel library if it is not already cached by the browser.
