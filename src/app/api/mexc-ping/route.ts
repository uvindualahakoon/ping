import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

const MEXC_PING_URL = "https://api.mexc.com/api/v3/ping";
const DEFAULT_SAMPLES = 20;
const MIN_SAMPLES = 1;
const MAX_SAMPLES = 50;
const REQUEST_TIMEOUT_MS = 10_000;

interface SampleResult {
  sample: number;
  latencyMs: number;
  status: number | null;
  success: boolean;
  error?: string;
}

interface LatencyStats {
  avgMs: number;
  minMs: number;
  maxMs: number;
  medianMs: number;
  p95Ms: number;
}

function roundMs(value: number): number {
  return Math.round(value * 100) / 100;
}

function calculateStats(values: number[]): LatencyStats | null {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);

  const mid = Math.floor(n / 2);
  const median =
    n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  // Nearest-rank P95 (for n=20, index 18 = 19th fastest sample)
  const p95Index = Math.max(0, Math.ceil(0.95 * n) - 1);

  return {
    avgMs: roundMs(sum / n),
    minMs: roundMs(sorted[0]),
    maxMs: roundMs(sorted[n - 1]),
    medianMs: roundMs(median),
    p95Ms: roundMs(sorted[p95Index]),
  };
}

function parseSampleCount(raw: string | null): number {
  if (!raw) return DEFAULT_SAMPLES;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return DEFAULT_SAMPLES;
  return Math.min(MAX_SAMPLES, Math.max(MIN_SAMPLES, parsed));
}

export async function GET(request: NextRequest) {
  const sampleCount = parseSampleCount(
    request.nextUrl.searchParams.get("samples")
  );
  const region = process.env.VERCEL_REGION ?? "local";
  const vercelId = request.headers.get("x-vercel-id") ?? null;

  const samples: SampleResult[] = [];

  for (let i = 1; i <= sampleCount; i++) {
    const start = performance.now();
    try {
      const response = await fetch(MEXC_PING_URL, {
        method: "GET",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      // Consume body so the connection can be cleanly reused (keep-alive)
      await response.text();
      const latencyMs = roundMs(performance.now() - start);

      samples.push({
        sample: i,
        latencyMs,
        status: response.status,
        success: response.ok,
      });
    } catch (err) {
      const latencyMs = roundMs(performance.now() - start);
      const message = err instanceof Error ? err.message : String(err);

      samples.push({
        sample: i,
        latencyMs,
        status: null,
        success: false,
        error: message,
      });
    }
  }

  const successfulLatencies = samples
    .filter((s) => s.success)
    .map((s) => s.latencyMs);

  const warmLatencies = samples
    .slice(1)
    .filter((s) => s.success)
    .map((s) => s.latencyMs);

  const successCount = successfulLatencies.length;
  const failureCount = samples.length - successCount;

  return NextResponse.json(
    {
      target: MEXC_PING_URL,
      region,
      vercelId,
      timestamp: new Date().toISOString(),
      totalSamples: samples.length,
      successCount,
      failureCount,
      stats: calculateStats(successfulLatencies),
      statsExcludingFirst: calculateStats(warmLatencies),
      samples,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
}
