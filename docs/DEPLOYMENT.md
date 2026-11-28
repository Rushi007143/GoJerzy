# Deploying gojerzy

Pick one of these setups:

| Setup | Website | API + database | Good for |
| --- | --- | --- | --- |
| **A. Single server** | nginx on EC2 | Node (PM2) + PostgreSQL on the same EC2, or RDS | Lowest cost, one place to manage |
| **B. Split** | Vercel or Netlify | EC2 (or any Node host) + PostgreSQL | Fast global website, API on your server |
| **C. Website only** | Vercel or Netlify | none | Launching quickly with WhatsApp/phone booking |

In every setup, build the website with production values — `VITE_*` variables are baked in at build time, so **rebuild after changing them**.

---

## Production build

```bash
npm ci
npm run build
```

- `backend/dist/` — compiled API (`node dist/index.js`), with migrations copied to `dist/db/migrations`.
- `frontend/dist/` — static website: `index.html`, one prerendered `index.html` per route (e.g. `services/airport-transfers/index.html`), `sitemap.xml`, `robots.txt`, `404.html` and hashed assets.

---

## A. Single AWS EC2 server

### 1. Launch the instance

- Ubuntu 24.04 LTS, `t3.small` or larger.
- Security group: allow 22 (your IP only), 80 and 443 from anywhere. **Do not** open 4000 or 5432.
- Attach an Elastic IP so the address doesn't change.

### 2. Install software

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx postgresql git
sudo npm install -g pm2
```

### 3. Database

```bash
sudo -u postgres createuser gojerzy -P          # choose a strong password
sudo -u postgres createdb gojerzy -O gojerzy
```

Using **Amazon RDS** instead: create a PostgreSQL 16 instance in the same VPC, allow port 5432 only from the EC2 security group, and set `DATABASE_SSL=true`.

### 4. Code and configuration

```bash
sudo mkdir -p /srv/gojerzy && sudo chown $USER /srv/gojerzy
git clone https://github.com/<you>/gojerzy.git /srv/gojerzy
cd /srv/gojerzy
cp backend/.env.example backend/.env && nano backend/.env
```

`backend/.env` for this setup:

```ini
NODE_ENV=production
PORT=4000
DATABASE_URL=postgres://gojerzy:<db-password>@localhost:5432/gojerzy
CORS_ORIGINS=https://www.gojerzy.com,https://gojerzy.com
TRUST_PROXY=1
JWT_SECRET=<output of: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
SITE_URL=https://www.gojerzy.com
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=<smtp user>
SMTP_PASS=<smtp password>
MAIL_FROM="gojerzy Bookings <bookings@gojerzy.com>"
BUSINESS_NOTIFY_EMAIL=you@gojerzy.com
SEND_CUSTOMER_ACK=true
```

```bash
chmod 600 backend/.env
cp frontend/.env.example frontend/.env && nano frontend/.env
#   VITE_SITE_URL=https://www.gojerzy.com
#   VITE_API_URL=/api
#   + phone, WhatsApp, email, Google Maps key
```

### 5. Build, migrate, create the admin

```bash
npm ci
npm run build
npm run db:migrate:prod -w backend
npm run admin:create -- --email you@gojerzy.com --name "Your Name"
```

### 6. Run the API with PM2

```bash
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup        # run the command it prints, so the API restarts after reboots
curl http://127.0.0.1:4000/api/health
```

### 7. Website with nginx

```bash
sudo mkdir -p /var/www/gojerzy
sudo rsync -a --delete frontend/dist/ /var/www/gojerzy/
sudo cp deploy/nginx-gojerzy.conf /etc/nginx/sites-available/gojerzy
sudo ln -s /etc/nginx/sites-available/gojerzy /etc/nginx/sites-enabled/gojerzy
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

### 8. Domain and HTTPS

1. At your domain registrar (or Route 53), create **A records** for `gojerzy.com` and `www.gojerzy.com` pointing to the Elastic IP.
2. Wait for DNS (`dig +short www.gojerzy.com` shows your IP), then:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d gojerzy.com -d www.gojerzy.com --redirect
```

Certbot adds HTTPS to the nginx site and renews certificates automatically (`sudo certbot renew --dry-run` to check).

### Updating

```bash
cd /srv/gojerzy && git pull
npm ci && npm run build
npm run db:migrate:prod -w backend
pm2 restart gojerzy-api
sudo rsync -a --delete frontend/dist/ /var/www/gojerzy/
```

### Upgrading an existing installation (November 2026 release)

The upgrade adds two migrations that run automatically with `npm run db:migrate:prod -w backend`:

- `003_one_suv_platform.sql` — booking categories and trip fields, the shared SUV schedule (with a PostgreSQL exclusion constraint so confirmed bookings can't overlap), itineraries, quotes, extended destinations and experiences. Existing bookings are kept and back-filled: confirmed/completed bookings reserve the SUV; if older confirmed bookings already overlap each other, the first keeps the time and the others get a note in their history ("Upgrade check … Please review.") so you can sort them out.
- `004_seed_destinations_experiences.sql` — 23 new destinations and 9 experiences (admin rows; content comes from the website until you edit it).

Take a database backup first (see below). No PostgreSQL extensions are needed — the overlap rule uses the built-in range types (PostgreSQL 14+).

Photo uploads are written to `UPLOAD_DIR` (default `/srv/gojerzy/backend/uploads`). Include that folder in your backups, or mount a persistent volume there.

### Backups

```bash
# nightly at 3am, keep 14 days
echo '0 3 * * * pg_dump -U gojerzy -h localhost gojerzy | gzip > /var/backups/gojerzy-$(date +\%F).sql.gz && find /var/backups -name "gojerzy-*.sql.gz" -mtime +14 -delete' | crontab -
```

Copy backups off the server (e.g. to S3). RDS has automated backups built in. Back up the uploads folder too, e.g. `aws s3 sync /srv/gojerzy/backend/uploads s3://your-bucket/gojerzy-uploads`.

---

## B. Website on Vercel or Netlify, API on EC2

1. Deploy the API as in setup A (steps 1–6), then give it its own domain, e.g. `api.gojerzy.com`:
   - A record `api.gojerzy.com` → Elastic IP.
   - nginx: use a server block with `server_name api.gojerzy.com;` containing only the `location /api/` and `location = /api/admin/uploads` proxy blocks from `deploy/nginx-gojerzy.conf`, then `sudo certbot --nginx -d api.gojerzy.com`.
   - Set `PUBLIC_API_URL=https://api.gojerzy.com` so uploaded photo URLs point at the API host.
   - `CORS_ORIGINS=https://www.gojerzy.com,https://gojerzy.com` (add your `*.vercel.app` / `*.netlify.app` preview URL if you want previews to submit bookings).
2. Set `VITE_API_URL=https://api.gojerzy.com/api` in the hosting dashboard.

### Vercel

1. **Add New → Project**, import the GitHub repository.
2. **Root Directory:** `frontend`. Framework preset: Vite. Build command and output (`npm run build`, `dist`) come from `frontend/vercel.json`.
3. **Environment Variables:** add every `VITE_*` value from `frontend/.env.example` (at least `VITE_SITE_URL` and `VITE_API_URL`).
4. Deploy. Under **Settings → Domains**, add `www.gojerzy.com` and `gojerzy.com` and create the DNS records Vercel shows. HTTPS is automatic.

`vercel.json` serves prerendered pages first and sends other paths to the app, permanently redirects moved pages (`/services/local-rides` → `/local-rides`, `/services/private-travel` → `/tours`, `/destinations/:slug` → `/tours/:slug`), adds long-term caching for `/assets/` and sets security headers. `netlify.toml` and the nginx config contain the same redirects.

### Netlify

1. **Add new site → Import an existing project**, pick the repository.
2. Leave the base directory empty — `netlify.toml` at the repo root sets the build command (`npm run build -w frontend`) and publish directory (`frontend/dist`).
3. **Site configuration → Environment variables:** add the `VITE_*` values.
4. **Domain management:** add your domain and follow the DNS instructions. HTTPS is automatic.

---

## C. Website only

Deploy to Vercel or Netlify as above with `VITE_API_URL` **empty** and `VITE_WHATSAPP_NUMBER` / `VITE_BUSINESS_PHONE` set. The booking form then offers "Book through WhatsApp" and "Call" only. Add the backend later and rebuild with `VITE_API_URL`.

---

## After deploying

- Visit `/admin`, sign in, and fill in **Settings** (contact, policies), **Vehicle & availability** (your SUV, calendar rules, service area) and **Pricing**; review **Destinations** and **Experiences**.
- Submit a test local ride and a test trip, accept one in the admin and check the **SUV calendar** shows it; then cancel both.
- In **Google Search Console**, add the domain and submit `https://www.gojerzy.com/sitemap.xml`.
- Create a **Google Business Profile** with the same name, phone and service area as the site.

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| "We couldn't reach the server" when submitting | `VITE_API_URL` wrong or not rebuilt; API down (`pm2 logs gojerzy-api`); mixed content (an `http://` API on an `https://` site). |
| Browser console shows a CORS error | The website's exact origin (scheme + host, no trailing slash) is missing from `CORS_ORIGINS`. Restart the API after changing it. |
| Every visitor hits "Too many requests" at once | Behind nginx/a load balancer without `TRUST_PROXY=1`, all visitors look like one IP. |
| API won't start: "Invalid configuration" | The message lists the variable — usually `DATABASE_URL` or a `JWT_SECRET` that is too short or still the example value. |
| `Migration … failed` | Check the database user owns the database; run `npm run db:migrate:prod -w backend` and read the error. |
| No booking emails | `SMTP_HOST`/`MAIL_FROM` not set (the API logs "[email disabled]"), wrong credentials (`pm2 logs`), or the sender isn't verified with your provider (SES requires verified sender domains and production access). |
| Address suggestions, maps or drive times don't appear | `VITE_GOOGLE_MAPS_API_KEY` missing, APIs not enabled (Maps JavaScript API, Places API (New) **and** Routes API), billing not enabled, or the key's website restriction doesn't include your domain. The site falls back to plain text fields, straight-line distances and schematic maps. |
| "Our SUV is already reserved" for a time you think is free | Buffers are added before and after every booking (Admin → Vehicle & availability), and multi-day trips add driver rest. Check Admin → SUV calendar. |
| Photo upload fails with 413 | nginx `client_max_body_size` for `/api/admin/uploads` — use the block from `deploy/nginx-gojerzy.conf` (6 MB). |
| Uploaded photos disappear after a redeploy | `UPLOAD_DIR` isn't on persistent storage. Mount a volume or paste image URLs from your own storage. |
| Refreshing `/tours/manhattan` gives 404 | The host isn't falling back to `index.html`. Use the provided `vercel.json`, `netlify.toml` or nginx `try_files` — or build with `VITE_ROUTER_MODE=hash`. |
| Admin shows "Admin needs the booking server" | The site was built without `VITE_API_URL`. |
| Locked out of admin | On the server: `npm run admin:create -- --email you@gojerzy.com` resets the password. |
| Old content after deploy | Hashed assets are cached for a year, but `index.html` is not — hard-refresh; check the deploy actually rebuilt. |
