# MEXC API Latency Tester (Temporary)

Standalone temporary Next.js app to measure server-to-MEXC response latency (`https://api.mexc.com/api/v3/ping`) across Vercel regions without pushing to GitHub or touching your trading bot / production deployment.

## Endpoint

`GET /api/mexc-ping`

- Optional query param: `?samples=20` (clamped between `1` and `50`, default `20`).
- Runs requests **sequentially** with `cache: "no-store"` and `Cache-Control: no-cache` headers so neither Next.js nor upstream caches interfere.
- Response is marked `dynamic = "force-dynamic"`, `revalidate = 0`, and includes `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`.
- Reports:
  - `region` (`VERCEL_REGION`, or `"local"` when run locally)
  - `vercelId` (`x-vercel-id` request header)
  - `totalSamples`, `successCount`, `failureCount`
  - `stats`: `avgMs`, `minMs`, `maxMs`, `medianMs`, `p95Ms` (nearest-rank) across successful samples
  - `statsExcludingFirst`: same stats excluding sample #1 (removes cold DNS/TCP/TLS handshake so you can compare steady-state latency)
  - `samples`: array of `{ sample, latencyMs, status, success, error? }`

## Local Run

> On Windows PowerShell, use `npm.cmd` / `vercel.cmd` if `.ps1` scripts are blocked by ExecutionPolicy.

```powershell
npm.cmd install
npm.cmd run dev
```

Then open `http://localhost:3000/api/mexc-ping`.

## Deploy Preview URLs per Region (No GitHub, No Production)

Each command below creates a **preview** deployment pinned to a single region. Do **not** pass `--prod`.

```powershell
# 1. Authenticate (if not already logged in)
vercel.cmd login

# 2. Deploy preview for each target region
vercel.cmd --regions sin1   # Singapore
vercel.cmd --regions hnd1   # Tokyo
vercel.cmd --regions bom1   # Mumbai
vercel.cmd --regions hkg1   # Hong Kong
```

> If your Vercel CLI version ignores `--regions` on deploy, edit `vercel.json` to set `"regions": ["sin1"]` (then `hnd1`, `bom1`, `hkg1`) and run `vercel.cmd` for each one.

Each run prints a unique preview URL (e.g. `https://mexc-latency-tester-xxxx.vercel.app`).

## Compare All 4 Preview URLs

Hit each preview URL 2–3 times (to avoid single-run jitter) and inspect `region`, `stats`, and `statsExcludingFirst`:

```powershell
$urls = @(
  "https://<sin1-preview>.vercel.app/api/mexc-ping",
  "https://<hnd1-preview>.vercel.app/api/mexc-ping",
  "https://<bom1-preview>.vercel.app/api/mexc-ping",
  "https://<hkg1-preview>.vercel.app/api/mexc-ping"
)

foreach ($url in $urls) {
  $res = Invoke-RestMethod -Uri $url
  [PSCustomObject]@{
    Region      = $res.region
    OK          = "$($res.successCount)/$($res.totalSamples)"
    AvgMs       = $res.stats.avgMs
    MinMs       = $res.stats.minMs
    MaxMs       = $res.stats.maxMs
    MedianMs    = $res.stats.medianMs
    P95Ms       = $res.stats.p95Ms
    WarmMedian  = $res.statsExcludingFirst.medianMs
    WarmP95     = $res.statsExcludingFirst.p95Ms
  }
} | Format-Table -AutoSize
```

## Cleanup

Once you pick the best region:
- Delete the temporary project in the Vercel dashboard (or run `vercel.cmd remove <project-name>`).
- Delete `d:\Projects\Trading` if no longer needed.
