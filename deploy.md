# Microworld frontends: deployment

This repository holds two Next.js 16 apps that talk to the Microworld API at
**`https://api.microworld.com.np`**:

| App         | What it is             | Suggested origin                  | Local port |
| ----------- | ---------------------- | --------------------------------- | ---------- |
| `mwi-web`   | the public storefront  | `https://microworld.com.np`       | 3000       |
| `mwi-admin` | the staff admin portal | `https://admin.microworld.com.np` | 3001       |

The origins above are the ones the backend's deploy contract uses as examples.
If you pick different host names, replace them everywhere below **and** in the
backend's `.env.production` (§4).

The API is deployed separately, from the backend repository's `deploy.md`. This
document only covers the two frontends and the backend values that have to match
them.

---

## 1. Rules that decide whether it works

1. **Same registrable domain.** The API (`api.microworld.com.np`) and the
   storefront must both sit under `microworld.com.np`. Customer and staff
   refresh cookies are `SameSite=Lax`, host-only cookies on the API. If the
   frontend runs on an unrelated domain (for example `*.vercel.app`), the
   browser drops those cookies and every session ends after 15 minutes.
2. **`NEXT_PUBLIC_*` values are baked in at build time.** Next inlines them into
   the JavaScript bundle. If you change one, rebuild the app. A restart alone
   keeps the old value.
3. **Exact origins in the backend's CORS list.** The scheme, host and port of
   each frontend must appear in the API's `CORS_ALLOWED_ORIGINS`. Otherwise
   browsers show CORS errors, and customer sign-in answers 403
   `CUSTOMERS_ORIGIN_NOT_ALLOWED`.
4. **HTTPS only.** Production refresh cookies are `Secure`.

---

## 2. Requirements

| Component | Version                                  | Notes                                                 |
| --------- | ---------------------------------------- | ----------------------------------------------------- |
| Node.js   | 22 LTS (minimum 20.19)                   | `engines.node` in `package.json`                      |
| pnpm      | 10.10.0                                  | pinned by `packageManager`; enable it with `corepack` |
| nginx     | 1.24+                                    | TLS and reverse proxy (the API host already runs one) |
| certbot   | 2.3+                                     | certificates for the two frontend host names          |
| Host      | 2 vCPU, 4 GB RAM (the build is the peak) | can be the API host or a separate Ubuntu 24.04 host   |

Building both apps needs about 2–3 GB of memory at peak. On a smaller host, add
swap or build somewhere else and copy the result over.

---

## 3. DNS

| Record                    | Points at                                 |
| ------------------------- | ----------------------------------------- |
| `microworld.com.np`       | `A`/`AAAA` → the frontend host            |
| `www.microworld.com.np`   | `A`/`AAAA` → the frontend host (redirect) |
| `admin.microworld.com.np` | `A`/`AAAA` → the frontend host            |
| `api.microworld.com.np`   | `A`/`AAAA` → the API host (backend doc)   |

---

## 4. Backend values that must match

In the API's `/srv/microworld/backend/.env.production` (backend `deploy.md` §7):

```
CORS_ALLOWED_ORIGINS=https://microworld.com.np,https://admin.microworld.com.np
STOREFRONT_BASE_URL=https://microworld.com.np
ADMIN_PORTAL_BASE_URL=https://admin.microworld.com.np
```

If you also serve `www.microworld.com.np` without redirecting it, add that
origin to `CORS_ALLOWED_ORIGINS` too. The nginx config below redirects it, so
only the bare domain makes API calls.

Restart the API after changing these values.

---

## 5. Environment

Each app reads a `.env.production` file in its own folder at build time. Git
ignores `.env.*` files, so create them on the build host:

### `apps/mwi-web/.env.production`

```
NEXT_PUBLIC_API_URL=https://api.microworld.com.np/api/v1
NEXT_PUBLIC_SITE_URL=https://microworld.com.np
NEXT_PUBLIC_WHATSAPP_NUMBER=<store WhatsApp number, international format, digits only>
NEXT_PUBLIC_USE_FIXTURES=false
```

### `apps/mwi-admin/.env.production`

```
NEXT_PUBLIC_API_URL=https://api.microworld.com.np/api/v1
```

| Variable                      | Required  | Meaning                                                                                                                                                    |
| ----------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`         | yes       | The API root **including `/api/v1`**, no trailing slash. Both apps refuse to start without it. The storefront also allow-lists this host for `next/image`. |
| `NEXT_PUBLIC_SITE_URL`        | yes (web) | The storefront's own origin, no trailing slash. Canonical URLs, Open Graph, `robots.txt` and `sitemap.xml` are built from it.                              |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | yes (web) | The store's WhatsApp number for the order-by-WhatsApp fallback. The backend has no field for it.                                                           |
| `NEXT_PUBLIC_USE_FIXTURES`    | no        | Must be `false` or unset in production. `true` serves a fake shop from in-app fixtures.                                                                    |

---

## 6. First install (Ubuntu, systemd + nginx)

The paths and user below are suggestions. If you change them, change them in
the units in §7 as well.

```bash
# Node 22 and pnpm
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo corepack enable

# Service user and directory
sudo useradd --system --create-home --home-dir /srv/microworld-frontend --shell /usr/sbin/nologin mwfront
sudo -u mwfront git clone <this repository's SSH URL> /srv/microworld-frontend/app
cd /srv/microworld-frontend/app
sudo -u mwfront git checkout main

# Environment (§5)
sudo -u mwfront nano apps/mwi-web/.env.production
sudo -u mwfront nano apps/mwi-admin/.env.production

# Install and build both apps (the "..." also builds the @peppermint/* packages they use)
sudo -u mwfront pnpm install --frozen-lockfile
sudo -u mwfront pnpm turbo run build --filter=mwi-web... --filter=mwi-admin...
```

A successful build ends with `Tasks: N successful`. If a build fails with
`NEXT_PUBLIC_API_URL is not set`, the `.env.production` file is missing or in
the wrong folder.

---

## 7. Processes (systemd)

`/etc/systemd/system/microworld-storefront.service`:

```ini
[Unit]
Description=Microworld storefront (mwi-web)
After=network-online.target
Wants=network-online.target

[Service]
User=mwfront
WorkingDirectory=/srv/microworld-frontend/app/apps/mwi-web
Environment=NODE_ENV=production
ExecStart=/srv/microworld-frontend/app/apps/mwi-web/node_modules/.bin/next start -p 3000 -H 127.0.0.1
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

`/etc/systemd/system/microworld-admin-portal.service` is the same file with
these changes:

- `Description=Microworld admin portal (mwi-admin)`
- `WorkingDirectory=/srv/microworld-frontend/app/apps/mwi-admin`
- `ExecStart=/srv/microworld-frontend/app/apps/mwi-admin/node_modules/.bin/next start -p 3001 -H 127.0.0.1`

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now microworld-storefront microworld-admin-portal
curl -sI http://127.0.0.1:3000 | head -1   # HTTP/1.1 200 OK
curl -sI http://127.0.0.1:3001/sign-in | head -1   # HTTP/1.1 200 OK
```

Both servers listen only on `127.0.0.1`. nginx is the only public entry point.

---

## 8. nginx and TLS

Get certificates first (webroot, so nginx keeps running):

```bash
sudo mkdir -p /var/www/certbot
sudo certbot certonly --webroot -w /var/www/certbot \
  -d microworld.com.np -d www.microworld.com.np -d admin.microworld.com.np
```

If nginx has no port-80 server for these names yet, run certbot once with
`--standalone` while port 80 is free, then switch to webroot.

`/etc/nginx/sites-available/microworld-frontend`:

```nginx
# HTTP → HTTPS, and ACME challenges
server {
    listen 80;
    listen [::]:80;
    server_name microworld.com.np www.microworld.com.np admin.microworld.com.np;

    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}

# www → bare domain
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name www.microworld.com.np;
    ssl_certificate     /etc/letsencrypt/live/microworld.com.np/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/microworld.com.np/privkey.pem;
    return 301 https://microworld.com.np$request_uri;
}

# Storefront
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name microworld.com.np;
    ssl_certificate     /etc/letsencrypt/live/microworld.com.np/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/microworld.com.np/privkey.pem;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# Admin portal
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name admin.microworld.com.np;
    ssl_certificate     /etc/letsencrypt/live/microworld.com.np/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/microworld.com.np/privkey.pem;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options DENY always;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/microworld-frontend /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

**On the API host:** the backend's `install-nginx.sh` rewrites only its own
`microworld-api` site file, so this separate file survives backend deploys. The
backend's `default_server` rejects unknown host names on 443. These blocks name
their hosts explicitly, so it does not affect them.

---

## 9. First boot, in order

1. Deploy the API (backend `deploy.md` up to §11).
2. Set the backend values in §4 and restart the API.
3. Build and start both frontends (§5–§8).
4. Run the checks in §11.
5. Run the backend's first-boot bootstrap (backend `deploy.md` §12). It needs
   the admin portal to be live. The owner signs in at
   `https://admin.microworld.com.np/sign-in` with the temporary password. The
   portal then requires a new password, then enrolment of an authenticator app.

---

## 10. Updating

```bash
cd /srv/microworld-frontend/app
sudo -u mwfront git rev-parse HEAD > /srv/microworld-frontend/last-good   # for rollback
sudo -u mwfront git fetch && sudo -u mwfront git checkout main && sudo -u mwfront git pull --ff-only
sudo -u mwfront pnpm install --frozen-lockfile
sudo -u mwfront pnpm turbo run build --filter=mwi-web... --filter=mwi-admin...
sudo systemctl restart microworld-storefront microworld-admin-portal
```

The running servers keep serving the old build until the restart. If the build
fails, do not restart. Nothing has changed for visitors.

**Rollback:** check out the commit saved in `last-good`, then run the install,
build and restart steps again.

---

## 11. Verification checklist

```bash
curl -sI https://microworld.com.np | head -1                 # HTTP/2 200
curl -sI https://www.microworld.com.np | grep -i location    # https://microworld.com.np/
curl -s  https://microworld.com.np/robots.txt                # Sitemap: https://microworld.com.np/sitemap.xml
curl -s  https://microworld.com.np/sitemap.xml | head -5     # URLs on https://microworld.com.np
curl -sI https://admin.microworld.com.np/sign-in | head -1   # HTTP/2 200
curl -sI https://admin.microworld.com.np/reset-password | grep -i referrer-policy   # no-referrer
```

In a browser:

- [ ] The storefront home page shows real products and categories, not fixtures.
- [ ] Product images load. They are served through `/_next/image` from the API host.
- [ ] The browser console shows no CORS errors on either site.
- [ ] A staff member can sign in to the admin portal.
- [ ] The staff member is still signed in after 20 minutes of use. This proves the refresh cookie works. Sessions that end at 15 minutes mean the cookie is being dropped (§1, rule 1).
- [ ] Opening the WhatsApp order button uses the real store number.

---

## 12. Troubleshooting

| Symptom                                                                        | Cause                                                                            | Fix                                                                                           |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| App fails at start with `NEXT_PUBLIC_API_URL is not set`                       | `.env.production` missing at build time                                          | Create it (§5) and **rebuild**                                                                |
| Changed an env value, nothing changed                                          | `NEXT_PUBLIC_*` values are inlined at build time                                 | Rebuild, then restart                                                                         |
| CORS errors, or customer sign-in 403 `CUSTOMERS_ORIGIN_NOT_ALLOWED`            | Frontend origin missing from `CORS_ALLOWED_ORIGINS`                              | Add the exact origin (§4) and restart the API                                                 |
| Signed out every 15 minutes                                                    | Refresh cookie not sent: wrong domain, or HTTP instead of HTTPS                  | Serve both sites over HTTPS under `microworld.com.np`                                         |
| Product images broken (400 from `/_next/image`)                                | Image host not allow-listed: `NEXT_PUBLIC_API_URL` was wrong or missing at build | Fix the value and rebuild                                                                     |
| Storefront pages render empty sections, and then the data loads in the browser | Server-side reads to the API time out (2.5 s) or fail                            | Check that the frontend host can reach `https://api.microworld.com.np` (DNS and outbound 443) |
| Storefront shows sample data                                                   | `NEXT_PUBLIC_USE_FIXTURES=true` at build                                         | Set it to `false` and rebuild                                                                 |
| Sitemap or canonical URLs point at `localhost`                                 | `NEXT_PUBLIC_SITE_URL` unset at build                                            | Set it (§5) and rebuild                                                                       |

---

## 13. Known gaps at the time of writing

These pages are not built yet. Emailed links that point to them open a 404:

- **Admin portal `/verify-email`.** The backend emails staff verification links
  to `https://admin.microworld.com.np/verify-email#token=…`. Until this page
  exists, no staff email address can be verified. Staff password-reset emails
  therefore never arrive, because the API sends reset links only to verified
  addresses. Bootstrap step 2c in backend `deploy.md` §12 is affected too.
  Staff sign-in, MFA and everything else still work.
- **Storefront account pages.** The backend emails customers links to
  `/verify-email`, `/reset-password`, `/revert-email`, `/unsubscribe` and
  `/account/orders/<id>` on the storefront. These routes do not exist in
  `mwi-web` yet.

---

## Alternative: Vercel

Vercel works if the custom domains are attached (`microworld.com.np` and
`admin.microworld.com.np`, never the `*.vercel.app` URLs, because of §1
rule 1). Create one Vercel project per app:

| Setting         | `mwi-web`                                              | `mwi-admin`                                              |
| --------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| Root Directory  | `apps/mwi-web`                                         | `apps/mwi-admin`                                         |
| Framework       | Next.js                                                | Next.js                                                  |
| Install Command | `pnpm install --frozen-lockfile`                       | `pnpm install --frozen-lockfile`                         |
| Build Command   | `cd ../.. && pnpm turbo run build --filter=mwi-web...` | `cd ../.. && pnpm turbo run build --filter=mwi-admin...` |
| Environment     | the four variables in §5                               | `NEXT_PUBLIC_API_URL`                                    |

The backend values in §4 still apply.
