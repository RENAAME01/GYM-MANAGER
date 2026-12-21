# GYM-MANAGER (v1.1.0)

Modern, multi-user Gym Attendance & Fee Management System built with **React 18, Vite, Tailwind CSS, Express, and SQLite** — **ready to host on Netlify + Cloudflare subdomain** with custom per-user gym accounts!

- **Repository:** [github.com/RENAAME01/GYM-MANAGER](https://github.com/RENAAME01/GYM-MANAGER)
- **Version:** `v1.1.0` (see [CHANGELOG.md](CHANGELOG.md))
- **Deployment Guide:** [CLOUDFLARE_NETLIFY_SETUP.md](CLOUDFLARE_NETLIFY_SETUP.md)
- **License:** [MIT License](LICENSE)

## Screenshots

| Create Gym / Sign In | Attendance & Check-in Dashboard |
| :---: | :---: |
| ![GYM-MANAGER Auth Screen](screenshots/auth.png) | ![GYM-MANAGER Attendance & Check-in Dashboard](screenshots/dashboard.png) |

## Features

- **Custom Gym Accounts (Multi-User)** — Anyone can create their own account (Gym Name, Owner Name, Email/Username & Password) and get a completely isolated gym workspace on the web
- **Netlify + Cloudflare Ready** — Includes `netlify.toml`, `_redirects`, `_headers` (with camera permission for QR scanning), and step-by-step [CLOUDFLARE_NETLIFY_SETUP.md](CLOUDFLARE_NETLIFY_SETUP.md)
- **Hybrid Storage Adapter** — Works standalone on Netlify (private per-user workspace) OR connects to your Express + SQLite backend via `VITE_API_URL` (e.g. Cloudflare Tunnel)

- **Live Dashboard** — Real-time overview of active members, expired members, today's footfall, pending dues, monthly revenue, and 7-day expiry alerts
- **Attendance & QR Check-in** — Instant check-in by Member Code (`GYM-101`), phone number, or name, plus a live camera QR scanner (`html5-qrcode`) and Web Audio beep feedback
- **Punch Import** — Bulk import attendance punch logs
- **Member Management** — Add/edit member profiles with auto-calculated expiry dates, single-click renewals, full attendance/payment history, and **printable QR ID cards**
- **Fee & Invoice Management** — Track pending dues, collect fees (Cash / UPI / Card), generate printable receipts, and send **1-click WhatsApp fee reminders**
- **Membership Plans** — Create and customize 1, 3, 6, 12-month or custom-duration plans
- **CSV & PDF Reports** — Export Attendance Logs, Payment/Invoice Records, and Member Directory filtered by Today, Last 7 Days, Last 30 Days, All Time, or custom date range
- **Zero-Config Local Database** — Uses built-in SQLite (`backend/gym.db`) with automatic initialization on first start

## Project Structure

```text
GYM-MANAGER/
├── backend/
│   ├── server.js              # Express API server & static frontend serving
│   ├── db.js                  # SQLite schema & initialization
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── components/
│       │   ├── AuthScreen.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Attendance.jsx
│       │   ├── Members.jsx
│       │   ├── Fees.jsx
│       │   ├── Plans.jsx
│       │   ├── Settings.jsx
│       │   ├── Navbar.jsx
│       │   ├── QRScannerModal.jsx
│       │   ├── IDCardModal.jsx
│       │   ├── InvoiceModal.jsx
│       │   ├── ExportModal.jsx
│       │   └── PunchImportModal.jsx
│       └── utils/
│           ├── apiAdapter.js
│           ├── audio.js
│           ├── dateUtils.js
│           └── exportUtils.js
├── screenshots/
│   ├── auth.png
│   └── dashboard.png
├── CLOUDFLARE_NETLIFY_SETUP.md
├── netlify.toml
├── start.bat                  # 1-click Windows launcher
├── .gitignore
├── CHANGELOG.md
├── LICENSE
└── README.md
```

## Setup & How to Use

### Prerequisites

- **Node.js 22+** (required for built-in `node:sqlite`)

### 1. Clone & Install

```bash
git clone https://github.com/RENAAME01/GYM-MANAGER.git
cd GYM-MANAGER
cd backend && npm install
cd ../frontend && npm install && npm run build
cd ..
```

### 2. Run the App

**Option 1 — 1-Click Launcher (Windows):**

Double-click `start.bat` to start the server and open **http://localhost:5000** automatically.

**Option 2 — Terminal:**

```bash
node backend/server.js
```

Open **http://localhost:5000** in your browser.

### Development Mode

Run backend and frontend separately with hot reload:

```bash
# Terminal 1 (Backend)
cd backend && npm run dev

# Terminal 2 (Frontend)
cd frontend && npm run dev
```

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, `html5-qrcode`, `qrcode.react`, `jspdf`, `jspdf-autotable`
- **Backend:** Node.js, Express, built-in SQLite (`node:sqlite`), CORS

## License

Licensed under the [MIT License](LICENSE).

## Author

Created by **Karan**.
