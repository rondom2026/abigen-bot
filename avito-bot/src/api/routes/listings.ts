import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { settings, listingsConfig } from "../database/schema";
import { eq } from "drizzle-orm";
import { getValidClient } from "../lib/get-token";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// Get all listings (from Avito API + local config merged)
app.get("/", async (c) => {
  const db = drizzle(c.env.DB);

  try {
    const client = await getValidClient(db);
    const user = await client.getUser() as any;
    const userId = user.id;

    // Store userId
    await db.insert(settings)
      .values({ key: "avito_user_id", value: String(userId) })
      .onConflictDoUpdate({ target: settings.key, set: { value: String(userId) } });

    const data = await client.getListings(userId) as any;
    const avitoListings = data.resources || [];

    // Get local configs
    const configs = await db.select().from(listingsConfig).all();
    const configMap = new Map(configs.map(c => [c.listingId, c]));

    const merged = avitoListings.map((item: any) => {
      const cfg = configMap.get(String(item.id));
      return {
        id: String(item.id),
        title: item.title || "",
        price: item.price_string || item.price || "",
        category: item.category?.name || "",
        imageUrl: item.images?.[0]?.["640x480"] || item.images?.[0]?.["100x100"] || "",
        url: item.url || "",
        isActive: cfg?.isActive ?? false,
        scenarioPrompt: cfg?.scenarioPrompt ?? "",
        status: item.status || "active",
      };
    });

    return c.json({ listings: merged, userId });
  } catch (err: any) {
    return c.json({ error: err.message, listings: [] }, 400);
  }
});

// Get single listing config
app.get("/:id/scenario", async (c) => {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id");
  const cfg = await db.select().from(listingsConfig).where(eq(listingsConfig.listingId, id)).get();
  return c.json(cfg || { listingId: id, scenarioPrompt: "", isActive: false });
});

// Save listing scenario
app.post("/:id/scenario", async (c) => {
  const db = drizzle(c.env.DB);
  const id = c.req.param("id");
  const body = await c.req.json();

  await db.insert(listingsConfig)
    .values({
      listingId: id,
      listingTitle: body.listingTitle || "",
      listingPrice: body.listingPrice || "",
      listingCategory: body.listingCategory || "",
      scenarioPrompt: body.scenarioPrompt || "",
      isActive: body.isActive ?? false,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: listingsConfig.listingId,
      set: {
        listingTitle: body.listingTitle || "",
        listingPrice: body.listingPrice || "",
        listingCategory: body.listingCategory || "",
        scenarioPrompt: body.scenarioPrompt || "",
        isActive: body.isActive ?? false,
        updatedAt: new Date(),
      },
    });

  return c.json({ ok: true });
});

export default app;
