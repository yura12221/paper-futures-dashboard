# paper-futures-dashboard

Public static dashboard for the local paper-trading futures bot.

## What is inside

- React + TypeScript + Vite frontend only
- GitHub Pages workflow
- No trading engine
- No backend source
- No `.env`
- No API keys
- No local data or runtime files
- No dashboard auth token in the frontend bundle

## Required repository variable

- `VITE_API_BASE_URL`

Set it to the public HTTPS telemetry API URL, for example a Cloudflare Tunnel endpoint.

## Pages URL

- `https://yura12221.github.io/paper-futures-dashboard/`

## Local commands

```powershell
npm install
npm run lint
npm test
npm run build
```
