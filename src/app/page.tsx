export default function HomePage() {
  const region = process.env.VERCEL_REGION ?? "local";

  return (
    <main>
      <h1>MEXC API Latency Tester (Temporary)</h1>
      <p>
        Current server region: <code>{region}</code>
      </p>
      <p>
        Hit the API endpoint directly to run 20 sequential uncached pings to{" "}
        <code>https://api.mexc.com/api/v3/ping</code>:
      </p>
      <p>
        <a href="/api/mexc-ping">
          <code>GET /api/mexc-ping</code>
        </a>
      </p>
      <p>
        Optional query parameter: <code>?samples=20</code> (1–50).
      </p>
    </main>
  );
}
