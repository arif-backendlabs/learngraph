import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  logging: {
    incomingRequests: { ignore: [/^\/auth\/callback(?:\?|$)/] },
  },
  async headers() {
    return ["/learn/:path*", "/api/v1/:path*", "/auth/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "private, no-store" }],
    }));
  },
};

export default config;
