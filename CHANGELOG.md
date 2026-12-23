# Changelog

## 1.1.1 - 2026-12-22
- fix(`apiAdapter`): align local check-in, member add/renew (`paid_now`), dashboard (`totalDue`, `feeDueMembers`, `today`), payments, member profile, punch import, and `startDate`/`endDate` filter contracts with Express backend
- feat(`android`): add WebView wrapper with camera permission for QR scanning, file chooser, and back navigation
- feat(`android`): add monochrome dumbbell launcher icons (all mipmap densities + adaptive vectors)
- feat(`web`): add direct `/gym-manager.apk` download link in `AuthScreen` and `Navbar` plus Netlify attachment headers
- ci: add GitHub Actions workflow to build and publish `frontend/public/gym-manager.apk`
- chore: remove stray cache folder, rewrite README, trim obvious comments

## 1.1.0 - 2026-12-21
- feat: add `AuthScreen` for per-user gym workspaces (`localStorage` in static mode, `VITE_API_URL` for remote backend)
- feat: add sign-out / switch gym action in `Navbar`
- chore: add `netlify.toml`, `_redirects`, `_headers` (`camera=(self)`), and Cloudflare/Netlify setup guide

## 1.0.0 - 2026-12-21
- feat: initial release with React/Vite/Tailwind frontend and Express + `node:sqlite` backend
- feat: dashboard stats, manual & QR attendance check-in, audio beeps, and punch log import
- feat: member CRUD, renewals, printable QR ID cards, plans, fee collection, receipts, and WhatsApp reminders
- feat: CSV/PDF exports with date range filters
- chore: ignore `node_modules/`, `dist/`, `.env`, and local `*.db` files
