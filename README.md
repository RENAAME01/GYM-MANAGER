# GYM-MANAGER

Gym attendance, member, and fee management app built with **React 18, Vite, Tailwind CSS, Express, and `node:sqlite`**. Runs locally with SQLite, on Netlify with per-user browser storage, or as an Android WebView APK.

- **Version:** `v1.1.1` ([CHANGELOG.md](CHANGELOG.md))
- **Deployment:** [CLOUDFLARE_NETLIFY_SETUP.md](CLOUDFLARE_NETLIFY_SETUP.md)
- **License:** [MIT](LICENSE)

## Screenshots

| Auth | Dashboard & Check-in |
| :---: | :---: |
| ![Auth Screen](screenshots/auth.png) | ![Dashboard](screenshots/dashboard.png) |

## What it does

- **Accounts** — Create a gym workspace with name, owner, email/username, and password. On Netlify (without `VITE_API_URL`) each account stores data in its own `localStorage` namespace.
- **Dashboard** — Active/expired counts, today's check-ins, pending dues, monthly revenue, and 7-day expiry list.
- **Attendance** — Check in by member code (`GYM-101`), phone, or name, or scan QR codes via `html5-qrcode` with Web Audio beep feedback. Also supports bulk CSV punch log import.
- **Members** — Add/edit profiles, auto-calculated expiry dates, renewals, attendance/payment history, and printable QR ID cards.
- **Fees & Invoices** — Track dues, collect payments (Cash / UPI / Card), print receipts, and open prefilled WhatsApp reminders.
- **Plans** — Custom plan durations and pricing.
- **Exports** — CSV and PDF exports (`jspdf`) for attendance, payments, and members filtered by date range.
- **Android APK** — WebView wrapper in `android/` with camera permission for QR scanning, dumbbell launcher icons, and a GitHub Actions workflow that builds and drops `frontend/public/gym-manager.apk` for direct download from the site.

## Structure

```text
GYM-MANAGER/
├── .github/workflows/build-android-apk.yml
├── android/                  # WebView wrapper + launcher icons
├── backend/
│   ├── server.js             # Express API + static frontend server
│   └── db.js                 # SQLite schema and seed data
├── frontend/
│   ├── public/               # Netlify _redirects, _headers, built APK
│   └── src/
│       ├── components/       # Screens and modals
│       └── utils/            # apiAdapter, audio, dateUtils, exportUtils
├── screenshots/
├── CLOUDFLARE_NETLIFY_SETUP.md
├── netlify.toml
├── start.bat                 # Windows launcher
└── CHANGELOG.md
```

## Local setup

Requires **Node.js 22+** (for built-in `node:sqlite`).

```bash
git clone https://github.com/RENAAME01/GYM-MANAGER.git
cd GYM-MANAGER
cd backend && npm install
cd ../frontend && npm install && npm run build
cd ..
```

Run it with `node backend/server.js` (or double-click `start.bat` on Windows) and open `http://localhost:5000`. The SQLite file (`backend/gym.db`) is created on first run.

### Dev mode

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

## Android APK build

The workflow in `.github/workflows/build-android-apk.yml` builds the frontend (`--base=./`), copies `dist/` into `android/app/src/main/assets/www/`, compiles the debug-signed APK with Java 17 + Gradle 8.7, and commits `frontend/public/gym-manager.apk` back to `main`.

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, `lucide-react`, `html5-qrcode`, `qrcode.react`, `jspdf`, `jspdf-autotable`
- **Backend:** Node.js, Express, `node:sqlite`, `cors`
- **Android:** WebView, `androidx.webkit`, `androidx.appcompat`

## Author

Karan
