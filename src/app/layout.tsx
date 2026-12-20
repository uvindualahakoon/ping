import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MEXC Latency Tester",
  description: "Temporary Vercel region latency benchmark for api.mexc.com",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, -apple-system, sans-serif",
          maxWidth: 720,
          margin: "3rem auto",
          padding: "0 1.5rem",
          lineHeight: 1.5,
        }}
      >
        {children}
      </body>
    </html>
  );
}
