import { Hono } from "hono";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// Image proxy — bypasses CORS for Avito images
app.get("/image", async (c) => {
  const url = c.req.query("url");
  if (!url) return c.text("Missing url", 400);

  const allowed = ["cdn.avito.ru", "12.avito.st", "10.avito.st", "avito.st", "staticimg.avito.ru"];
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return c.text("Invalid URL", 400);
  }

  if (!allowed.some(d => hostname.endsWith(d))) {
    return c.text("Domain not allowed", 403);
  }

  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) return c.text("Image fetch failed", 502);
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const buffer = await res.arrayBuffer();
    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (e: any) {
    return c.text("Proxy error: " + e.message, 502);
  }
});

export default app;
