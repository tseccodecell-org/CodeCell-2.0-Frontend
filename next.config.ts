import type { NextConfig } from "next";

// The site itself is the static page in public/index.html (with its images in public/img).
// Next.js only serves it, redirects links from the old site, and sets security headers.
const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/index.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    // Paths from the old site, so bookmarks and shared links land on the matching section.
    const to = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      // TSEC Hacks has its own site.
      to("/events/tsec-hacks", "https://tsechacks.tseccodecell.com"),
      to("/events/weekly-challenges", "/#weekly-challenges"),
      to("/events/weekly-challenges/:path*", "/#weekly-challenges"),
      to("/events/finale", "/#weekly-challenges"),
      to("/events/finale/:path*", "/#weekly-challenges"),
      to("/events/mini-event", "/#mini-event"),
      to("/events", "/"),
      to("/about-us", "/#about"),
      to("/codeofconduct", "/"),
      to("/register", "/"),
      to("/dashboard", "/"),
      to("/download", "/"),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
