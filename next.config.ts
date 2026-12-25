import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hidden pages read their encrypted files at request time (lib/hidden.ts).
  outputFileTracingIncludes: { "/p/*": ["./data/hidden/*"] },
  // The Greek letter game was removed (2026-12); old links go to the Bible instead.
  async redirects() {
    return [
      // The newspaper was built at /paper and became the front page; the query (?date, ?page) goes along.
      { source: "/paper", destination: "/", permanent: false },
      { source: "/greek-letter-game", destination: "/bible", permanent: false },
      { source: "/greek-blocks", destination: "/bible", permanent: false },
    ];
  },
};

export default nextConfig;
