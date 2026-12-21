# Changelog

All notable changes to **GYM-MANAGER** are documented in this file.

## [1.0.0] - 2026-12-21

### Added
- **Initial GYM-MANAGER release** with React 18, Vite, Tailwind CSS, Express, and SQLite
- **Live Dashboard:** Active/expired members, today's attendance, pending dues, monthly revenue, and 7-day expiry alerts
- **Attendance System:** Instant search check-in, live camera QR scanner (`html5-qrcode`), audio beep feedback, and attendance history
- **Member Management:** Member profiles, auto-calculated plan expiry, single-click renewals, and printable QR ID cards
- **Fees & Invoices:** Pending dues tracking, 1-click WhatsApp fee reminders, Cash/UPI/Card collection, and printable PDF receipts
- **Membership Plans:** Flexible custom plan builder (1/3/6/12 months or custom duration)
- **Data Exports (CSV & PDF):** Filtered exports for Attendance, Payments/Invoices, and Member Directory by custom date range
- **Clean Repo & Privacy:** Excluded `node_modules/`, `frontend/dist/`, `.env`, and local SQLite `gym.db` member database from git tracking
