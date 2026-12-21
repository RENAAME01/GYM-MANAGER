# GYM-MANAGER (v1.0.0)

Modern, fast, local-first Gym Attendance & Fee Management System built with **React 18, Vite, Tailwind CSS, Express, and SQLite** — zero external database setup required.

- **Repository:** [github.com/RENAAME01/GYM-MANAGER](https://github.com/RENAAME01/GYM-MANAGER)
- **Version:** `v1.0.0` (see [CHANGELOG.md](CHANGELOG.md))
- **License:** [MIT License](LICENSE)

## Screenshot

![GYM-MANAGER Attendance & Check-in Dashboard](screenshots/dashboard.png)

## Features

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
│           ├── audio.js
│           ├── dateUtils.js
│           └── exportUtils.js
├── screenshots/
│   └── dashboard.png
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
