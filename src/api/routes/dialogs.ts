import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { settings, dialogs, messages } from "../database/schema";
import { eq, desc } from "drizzle-orm";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// Get all dialogs
app.get("/", async (c) => {
  const db = drizzle(c.env.DB);
  const listingId = c.req.query("listing_id");

  let query = db.select().from(dialogs).orderBy(desc(dialogs.lastMessageAt));
  
  const rows = listingId
    ? await db.select().from(dialogs).where(eq(dialogs.listingId, listingId)).orderBy(desc(dialogs.lastMessageAt)).all()
    : await db.select().from(dialogs).orderBy(desc(dialogs.lastMessageAt)).all();

  return c.json({ dialogs: rows });
});

// Get messages for a dialog
app.get("/:chatId/messages", async (c) => {
  const db = drizzle(c.env.DB);
  const chatId = c.req.param("chatId");

  const dialog = await db.select().from(dialogs).where(eq(dialogs.chatId, chatId)).get();
  if (!dialog) return c.json({ messages: [], dialog: null });

  const msgs = await db.select().from(messages)
    .where(eq(messages.dialogId, dialog.id))
    .orderBy(messages.createdAt)
    .all();

  return c.json({ messages: msgs, dialog });
});

export default app;
