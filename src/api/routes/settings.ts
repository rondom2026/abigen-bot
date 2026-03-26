import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { settings } from "../database/schema";
import { eq } from "drizzle-orm";
import { getAvitoToken } from "../lib/avito";

const app = new Hono<{ Bindings: CloudflareBindings }>();

function mask(value: string) {
  if (!value || value.length <= 6) return "****";
  return value.slice(0, 3) + "****" + value.slice(-3);
}

app.get("/", async (c) => {
  const db = drizzle(c.env.DB);
  const rows = await db.select().from(settings).all();
  const raw: Record<string, string> = {};
  for (const row of rows) raw[row.key] = row.value;

  return c.json({
    client_id_set: !!raw["avito_client_id"],
    client_secret_set: !!raw["avito_client_secret"],
    client_id_masked: raw["avito_client_id"] ? mask(raw["avito_client_id"]) : "",
    token_expires_at: raw["avito_token_expires_at"] || "",
    avito_user_id: raw["avito_user_id"] || "",
  });
});

// Save client_id + client_secret, immediately get token
app.post("/connect", async (c) => {
  const db = drizzle(c.env.DB);
  const { client_id, client_secret } = await c.req.json();

  if (!client_id || !client_secret) {
    return c.json({ ok: false, error: "client_id и client_secret обязательны" }, 400);
  }

  // Try to get token right away — validates credentials
  let tokenData: any;
  try {
    tokenData = await getAvitoToken(client_id, client_secret);
  } catch (e: any) {
    return c.json({ ok: false, error: e.message }, 400);
  }

  const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

  // Save all
  const pairs: Record<string, string> = {
    avito_client_id: client_id,
    avito_client_secret: client_secret,
    avito_token: tokenData.access_token,
    avito_token_expires_at: expiresAt,
  };

  for (const [key, value] of Object.entries(pairs)) {
    await db.insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } });
  }

  return c.json({ ok: true, expires_at: expiresAt });
});

// Refresh token using saved credentials
app.post("/refresh-token", async (c) => {
  const db = drizzle(c.env.DB);
  const rows = await db.select().from(settings).all();
  const raw: Record<string, string> = {};
  for (const row of rows) raw[row.key] = row.value;

  if (!raw["avito_client_id"] || !raw["avito_client_secret"]) {
    return c.json({ ok: false, error: "Сначала подключите аккаунт" }, 400);
  }

  try {
    const tokenData = await getAvitoToken(raw["avito_client_id"], raw["avito_client_secret"]);
    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

    await db.insert(settings)
      .values({ key: "avito_token", value: tokenData.access_token })
      .onConflictDoUpdate({ target: settings.key, set: { value: tokenData.access_token } });

    await db.insert(settings)
      .values({ key: "avito_token_expires_at", value: expiresAt })
      .onConflictDoUpdate({ target: settings.key, set: { value: expiresAt } });

    return c.json({ ok: true, expires_at: expiresAt });
  } catch (e: any) {
    return c.json({ ok: false, error: e.message }, 400);
  }
});

// Disconnect — clear all auth data
app.delete("/disconnect", async (c) => {
  const db = drizzle(c.env.DB);
  const keys = ["avito_client_id", "avito_client_secret", "avito_token", "avito_token_expires_at", "avito_user_id"];
  for (const key of keys) {
    await db.delete(settings).where(eq(settings.key, key));
  }
  return c.json({ ok: true });
});

export default app;
