# AstroCalendar: automatic access from Graphy

Students used to get access by having their email typed into `src/Auth.js`.
That list has been replaced: when someone buys **HMS Combo** or
**HMS Masterclass Online** on Graphy, their email is saved automatically in
this project's Firestore, and the app checks it when they log in.

This setup is completely separate from GannWheel (its own Firebase project,
function, secret and Graphy webhook).

## What changed in this folder

**New: backend**
- `functions/`: the `enrollmentWebhook` function that Graphy calls.
- `functions/src/plans.ts`: which Graphy courses give access, and for how long.
- `firestore.rules`: each student can read only their own record.
- `firebase.json`, `.firebaserc`: Firebase settings (project `astrocalendar-2e8bb`).
- `scripts/student-access.ps1`: add or remove someone by hand.
- `scripts/import-existing-students.ps1`: one-time import of the old email list, keeping each person's original end date.

**Changed: app**
- `src/firebase.js`: also connects to Firestore.
- `src/Auth.js`: checks the Firestore enrollment instead of the hard-coded list. The 15-minute auto-logout and the staff exemption list are unchanged.
- `src/index.js`: no longer wraps the app in `<Auth>` twice.
- `package.json`: new `deploy:backend` script. `.gitignore`: ignores the function's build files.

## Setup (in order)

1. **Firebase console, project astrocalendar:**
   upgrade to **Blaze** (with a ₹100 budget alert), then
   **Firestore → Create database → Production mode → asia-south1**.
2. **Log in:** `npm install`, then `firebase login` (use `firebase login --no-localhost` if the browser step hangs) and `firebase use` (should show `astrocalendar-2e8bb`).
3. **Secret:** `[guid]::NewGuid().ToString("N")`, save it privately, then
   `firebase functions:secrets:set ENROLLMENT_WEBHOOK_SECRET` and paste it once.
4. **Deploy:** `npm run deploy:backend`. Copy the Function URL.
   - Build permission error: in Google Cloud → IAM (project astrocalendar-2e8bb), give `<project number>-compute@developer.gserviceaccount.com` the roles **Cloud Build Service Account**, **Cloud Datastore User** and **Logs Writer**, then deploy again.
5. **Public access (Cloud Shell, project astrocalendar-2e8bb):**
   `gcloud run services update enrollmentwebhook --region=asia-south1 --no-invoker-iam-check --project=astrocalendar-2e8bb`
   Test: `Invoke-RestMethod -Method Post -Uri "<URL>?key=wrongkey"` should say **Unauthorized**.
6. **Import existing students:** set `$env:ENROLL_URL` and `$env:ENROLL_KEY`, then
   `powershell -ExecutionPolicy Bypass -File .\scripts\import-existing-students.ps1`
7. **Test locally:** `npm start`. An imported email sees the calendar; any other email sees "Access not available".
8. **Push:** `git add .`, `git commit -m "Automatic access from Graphy"`, `git push`. Vercel updates the site.
9. **Graphy:** Integrations → Webhooks → **New Webhook** (a second one, next to GannWheel's): URL `<Function URL>?key=<secret>`, event **New Enrollment** only.

## Day-to-day

- Combo and Masterclass buyers get 1 year of access automatically.
- Add or remove someone by hand:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\student-access.ps1 -Email "x@gmail.com" -Plan yearly
  powershell -ExecutionPolicy Bypass -File .\scripts\student-access.ps1 -Email "x@gmail.com" -Revoke
  ```
- Logs: `firebase functions:log`.
- Before the Google Cloud free trial ends, click **Upgrade** on the Firebase billing card.
