import Head from "next/head";

// The site is the static page in public/index.html; this only covers paths that don't exist.
export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeContent: "center",
        textAlign: "center",
        padding: 24,
        background: "#111214",
        color: "#f2f3f4",
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
      }}
    >
      <Head>
        <title>Page not found · TSEC CodeCell</title>
        <link rel="icon" type="image/png" href="/favicon.png" />
      </Head>
      <style>{"html,body{margin:0;background:#111214}"}</style>
      <p style={{ margin: 0, fontFamily: "ui-monospace, monospace", fontSize: 13, color: "#46d3c1" }}>404</p>
      <h1 style={{ margin: "12px 0 0", fontSize: 32, fontWeight: 600 }}>This page isn&apos;t here.</h1>
      <p style={{ margin: "12px 0 0", color: "#9a9ca3" }}>It may have moved when the site was redesigned.</p>
      <p style={{ margin: "24px 0 0" }}>
        {/* A plain link: "/" is the static page, not a Next.js route. */}
        <a href="/" style={{ color: "#46d3c1" }}>
          Go to the home page
        </a>
      </p>
    </main>
  );
}
