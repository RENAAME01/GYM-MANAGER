# Hosting GYM-MANAGER on Netlify + Cloudflare Subdomain

Follow these steps to take **GYM-MANAGER** live on your own subdomain (e.g. `gym.yourdomain.com`).

---

## 1. Deploy Frontend to Netlify

1. Go to [app.netlify.com](https://app.netlify.com) and sign in with GitHub.
2. Click **Add new site → Import an existing project → GitHub**.
3. Select the **`RENAAME01/GYM-MANAGER`** repository.
4. Netlify automatically detects `netlify.toml` with these settings:
   - **Base directory:** `frontend`
   - **Build command:** `npm ci && npm run build`
   - **Publish directory:** `dist`
5. Click **Deploy site**.

> In default mode (no backend env var), every user who visits your site can create their own **custom Gym account** (email/username + password + gym name) with an isolated personal workspace saved securely in their browser.

---

## 2. Connect Your Cloudflare Subdomain

1. In Netlify, open your site → **Domain management → Add custom domain**.
2. Enter your subdomain, e.g. **`gym.yourdomain.com`**, and confirm.
3. Netlify will give you a target URL such as:
   ```text
   your-site-name.netlify.app
   ```
4. Open your **Cloudflare Dashboard → DNS → Records → Add record**:
   - **Type:** `CNAME`
   - **Name:** `gym` (creates `gym.yourdomain.com`)
   - **Target:** `your-site-name.netlify.app`
   - **Proxy status:** Start with **DNS only** (grey cloud) while Netlify issues the SSL certificate. Once active, you can switch to **Proxied** (orange cloud).
5. Under Cloudflare **SSL/TLS → Overview**, set encryption mode to **Full (strict)**.
6. Back in Netlify, verify DNS and HTTPS — your gym app is now live at `https://gym.yourdomain.com`!

---

## 3. Optional: Connect a Shared Backend via Cloudflare Tunnel

If you want users to sync their gym data across multiple devices via the Express + SQLite backend (`backend/server.js`):

1. Run the backend on your server/PC:
   ```bash
   node backend/server.js
   ```
2. Expose port `5000` with Cloudflare Tunnel (`cloudflared`):
   ```bash
   cloudflared tunnel --url http://localhost:5000
   ```
   *(Or configure a named tunnel pointing `api-gym.yourdomain.com` → `http://localhost:5000`.)*
3. In Netlify → **Site configuration → Environment variables**, add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://api-gym.yourdomain.com`
4. Trigger a redeploy on Netlify.

> QR camera scanning requires HTTPS, which both Netlify and Cloudflare provide automatically.
