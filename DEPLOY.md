# Deploying Book distribution

The system has two parts, hosted in two places:

```
members' phones ──▶ Vercel:  https://<project>.vercel.app        (this Vue app, installable PWA)
                         │  calls
                         ▼
                    API host: https://<api-host>/api/...          (BookDistributionApi, .NET 9)
                         │
                         ▼
                    Supabase PostgreSQL, schema "bookdistribution"
```

**Why two hosts?** Vercel hosts websites and JavaScript/Python functions; it cannot run an ASP.NET Core API.
So the app goes on Vercel and the API goes on a host that runs .NET or Docker.

Deploy in this order: **1. API → 2. Vercel app → 3. allow the Vercel address on the API.**

---

## 1. Deploy the API

The project includes a `Dockerfile` (`BookDistributionApi/BookDistributionApi/Dockerfile`), so any Docker host works.

### Option A: Render (simplest; free plan available)

1. Push `BookDistributionApi` to a GitHub repository.
2. render.com → **New → Web Service** → pick the repository.
   - **Language**: Docker
   - **Root Directory**: `BookDistributionApi` (the folder that contains the `Dockerfile`)
   - **Health Check Path**: `/health`
3. **Environment variables**:

   | Key | Value |
   | --- | --- |
   | `ConnectionStrings__Default` | your Supabase connection string (same as in user secrets) |
   | `GroupPin__Pin` | the real group PIN, 6+ digits |
   | `Cors__AllowedOrigins__0` | leave empty for now; set in step 3 |

4. Create the service and note its address, e.g. `https://book-distribution-api.onrender.com`.
   Check `https://…onrender.com/health` returns `{"status":"ok"}`.

Render's free plan sleeps after 15 minutes without use; the first request after that takes ~1 minute. The paid
"Starter" plan keeps it awake.

### Option B: Azure App Service (runs .NET directly)

```
cd ../BookDistributionApi/BookDistributionApi
dotnet publish -c Release -o publish
```
Create a Linux Web App (runtime **.NET 9**), deploy the `publish` folder (VS: right-click project → Publish), then
add the same settings under **Settings → Environment variables**, plus `ReverseProxy__Enabled` = `true`.

> `ReverseProxy__Enabled=true` (already set in the Dockerfile) makes the API read each visitor's real IP from the
> host's proxy, so the wrong-PIN lockout blocks only the person guessing, not everyone.

---

## 2. Deploy the app to Vercel

`vercel.json` in this folder already sets the build (`npm run build` → `dist`) and caching for the service worker.

### With GitHub (recommended: every push redeploys)

1. Push `stock-app-vue` to GitHub (its own repository, or a folder of a bigger one).
2. vercel.com → **Add New → Project** → import the repository.
   - **Root Directory**: `stock-app-vue` if it's a folder of a bigger repository, otherwise leave it.
   - Framework is detected as **Vite**.
3. **Environment Variables**: `VITE_API_BASE` = your API address from step 1 (no trailing slash), e.g.
   `https://book-distribution-api.onrender.com`
4. **Deploy**. Note the address, e.g. `https://book-distribution.vercel.app`.

### With the Vercel CLI

```
cd stock-app-vue
npx vercel login
npx vercel link
npx vercel env add VITE_API_BASE production     # paste the API address
npx vercel --prod
```

`VITE_API_BASE` is built into the app, so after changing it, redeploy.

---

## 3. Allow the Vercel address on the API

On the API host, set:

| Key | Value |
| --- | --- |
| `Cors__AllowedOrigins__0` | `https://book-distribution.vercel.app` (your Vercel address, no trailing slash) |
| `Cors__AllowedOrigins__1` | optional: a custom domain, e.g. `https://books.example.org` |

Restart the API. Open the Vercel address, enter the PIN, and check the sidebar shows **Synced**.

If the app says "Can't reach the server", open the browser console: a CORS error means step 3 isn't set exactly
(https, no trailing slash); a 404 means `VITE_API_BASE` is wrong.

---

## Installing the app on phones (PWA)

- **Android (Chrome)**: open the Vercel address → tap **Install app** in the sidebar, or Chrome menu ⋮ →
  **Install app** / **Add to Home screen**.
- **iPhone (Safari)**: open the address → **Share** (square with arrow) → **Add to Home Screen**. The sidebar's
  **Install app** button shows these steps.
- **Computer (Chrome/Edge)**: install icon in the address bar, or **Install app** in the sidebar.

The installed app opens full-screen with its own icon, starts instantly, and updates itself after each deploy.
Stock and sales always come live from the API: with no internet the app opens and shows "Can't reach the server"
until the connection is back. Nothing is saved while offline.

## Checklist

- [ ] API `/health` returns ok
- [ ] `GroupPin__Pin` set to a real 6+ digit PIN (not 1234)
- [ ] Vercel `VITE_API_BASE` = API address, redeployed after setting it
- [ ] API `Cors__AllowedOrigins__0` = Vercel address, API restarted
- [ ] Opened on a phone, PIN works, sidebar shows Synced, app installed
