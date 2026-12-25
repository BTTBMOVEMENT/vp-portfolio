import { readHidden } from "@/lib/hidden";

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
};

// /p/<slug> is the page, /p/<slug>/<file> its scripts and pictures. Nothing links here on purpose.
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [slug, ...rest] = (await params).path;
  const file = rest.join("/") || "index.html";
  const body = await readHidden(slug, file);
  const headers = { "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex", "Referrer-Policy": "no-referrer" };
  if (!body) return new Response("Not found", { status: 404, headers });

  return new Response(new Uint8Array(body), {
    headers: {
      ...headers,
      "Content-Type": TYPES[file.split(".").pop() ?? ""] ?? "application/octet-stream",
      "Cache-Control": file.endsWith(".html") ? "private, no-cache" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
