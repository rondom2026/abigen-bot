// Helper: get valid Avito token, auto-refresh if expired
import { drizzle } from "drizzle-orm/d1";
import { settings } from "../database/schema";
import { eq } from "drizzle-orm";
import { getAvitoToken, AvitoClient } from "./avito";

export async function getValidClient(db: ReturnType<typeof drizzle>): Promise<AvitoClient> {
  const rows = await db.select().from(settings).all();
  const raw: Record<string, string> = {};
  for (const row of rows) raw[row.key] = row.value;

  if (!raw["avito_client_id"] || !raw["avito_client_secret"]) {
    throw new Error("Авито не подключён. Перейдите в настройки и введите Client ID и Client Secret.");
  }

  // Check if token is expired or about to expire (within 5 min)
  const expiresAt = raw["avito_token_expires_at"] ? new Date(raw["avito_token_expires_at"]) : null;
  const needsRefresh = !raw["avito_token"] || !expiresAt || expiresAt.getTime() - Date.now() < 5 * 60 * 1000;

  if (needsRefresh) {
    const tokenData = await getAvitoToken(raw["avito_client_id"], raw["avito_client_secret"]);
    const newExpiry = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

    await db.insert(settings)
      .values({ key: "avito_token", value: tokenData.access_token })
      .onConflictDoUpdate({ target: settings.key, set: { value: tokenData.access_token } });

    await db.insert(settings)
      .values({ key: "avito_token_expires_at", value: newExpiry })
      .onConflictDoUpdate({ target: settings.key, set: { value: newExpiry } });

    return new AvitoClient(tokenData.access_token);
  }

  return new AvitoClient(raw["avito_token"]);
}
