# AutomationCentral Free Funnel (Cloudflare Pages)

This repo ships:
- Landing page: `/`
- Download page: `/download/`
- Privacy page: `/privacy/`
- API: `/api/lead` and `/api/file`

Leads are saved to Cloudflare KV.
The download file is stored privately in Cloudflare R2 and streamed only after token verification.

## 1) Prereqs

- Cloudflare account with Pages enabled
- Domain: automationcentral.online (or a subdomain like free.automationcentral.online)
- Node.js 18+ (only if you want local testing)
- Wrangler (optional for uploads)

## 2) Create storage in Cloudflare

A) Create an R2 bucket:
- Bucket name: `ac-downloads`

Upload this file to the bucket:
- `lead-magnet/AutomationCentral_Free_Starter_Kit.zip`

B) Create a KV namespace:
- Namespace name: `ac-leads`

## 3) Deploy to Cloudflare Pages

1. Push this folder to GitHub as a repo.
2. Cloudflare Dashboard -> Pages -> Create a project -> Connect to GitHub.
3. Build settings:
   - Framework preset: None
   - Build command: (leave blank)
   - Output directory: `public`

4. Pages -> Settings -> Functions -> Bindings:
   - KV Namespace:
     - Variable name: `LEADS`
     - KV namespace: `ac-leads`
   - R2 Bucket:
     - Variable name: `DOWNLOADS`
     - Bucket: `ac-downloads`

5. Pages -> Settings -> Variables and Secrets:
   - Add secret: `DOWNLOAD_TOKEN_SECRET`

Generate a strong secret (PowerShell):
```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

Paste the output as the value for `DOWNLOAD_TOKEN_SECRET`.

## 4) Set the custom domain

Cloudflare Pages -> Custom domains:
- Recommended: `free.automationcentral.online`

## 5) Sanity checks (do not skip)

A) Health endpoint:
- Visit: `https://free.automationcentral.online/api/health`
Expected:
- `hasKV: true`
- `hasR2: true`
- `hasSecret: true`

B) Lead capture:
- Submit the form on `/`
- Confirm it redirects to `/download/?t=...`

C) Download:
- Click the download button
- Confirm it downloads `AutomationCentral_Free_Starter_Kit.zip`

## 6) Optional: Upload to R2 with Wrangler (fast)

Install Wrangler:
```powershell
npm i -g wrangler
wrangler login
```

Create bucket (if you did not already):
```powershell
wrangler r2 bucket create ac-downloads
```

Upload object:
```powershell
wrangler r2 object put ac-downloads/AutomationCentral_Free_Starter_Kit.zip --file .\lead-magnet\AutomationCentral_Free_Starter_Kit.zip
```

## 7) Swap the lead magnet later

Replace the file in R2 using the same key:
- `AutomationCentral_Free_Starter_Kit.zip`

The funnel stays the same.

## Notes

- Token expiry is 7 days (see `functions/api/file.js`).
- If you want automatic email delivery, integrate a sender (Resend, MailerLite, ConvertKit) in `functions/api/lead.js`.
