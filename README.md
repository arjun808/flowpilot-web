# FlowPilot web

React, TypeScript, Vite, React Router, Tailwind utilities, TanStack Query, React Hook Form and Zod. The [API repository](https://github.com/arjun808/flowpilot-api) owns authentication, billing, scheduling and Gemini.

## Local development

1. Use Node 24 and npm. Run `npm ci`.
2. Copy .env.example to .env.local. Set API_PROXY_TARGET=http://localhost:3000 for local Express and VITE_API_BASE_URL=/api/v1. Start the API and workers using the backend README. Use a development database.
3. Run `npm run dev` and open http://localhost:5173. Register a user and sign in. Reload to test silent refresh.
4. Add a real website, open its history and request an eligible audit. The server controls due dates. Free users see reports. Paid users see automatic recommendations on new audits. Failed and historical reports with completed audit data support manual AI generation. Pending reports poll for up to three minutes. Refresh to check later.

## Routes

- /dashboard shows website usage and recent activity.
- /websites supports adding, editing, pausing, resuming and deleting a site. /websites/:websiteId shows the latest 50 runs for that site and links to reports.
- /audits filters the latest 50 user runs. /audits/:auditId shows measured scores, issues, page data and eligible AI suggestions.
- /billing opens Razorpay test checkout. The app polls the API for confirmation for up to a minute. A client callback alone cannot grant access. Downgrading ends paid access immediately.
- /admin requires an admin account. It includes paginated users, subscriptions and audits. Normal users cannot provision an admin role.

## Verification and deployment

Run `npm run lint`, `npm test` and `npm run build`. The build typechecks and writes dist. Node tests render structured and legacy reports using Vite and React server rendering. CI runs on pushes and pull requests.

Use the Vercel Vite preset with build command npm run build and output directory dist. Keep VITE_API_BASE_URL=/api/v1. vercel.json forwards /api/* to the configured Render origin before the SPA fallback. Change its destination for other API deployments. Test direct navigation to a website, reload, cookie rotation and logout using HTTPS. Keep private keys out of VITE_ variables. Share reviewer credentials separately.

See [decisions](https://github.com/arjun808/flowpilot-api/blob/main/DECISIONS.md) and [security notes](https://github.com/arjun808/flowpilot-api/blob/main/SECURITY.md).
