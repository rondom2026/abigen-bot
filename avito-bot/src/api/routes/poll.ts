import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { settings, listingsConfig, dialogs, messages, pollState } from "../database/schema";
import { eq, and } from "drizzle-orm";
import { getValidClient } from "../lib/get-token";
import { generateAvitoReply } from "../agent/avito-agent";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.post("/", async (c) => {
  const db = drizzle(c.env.DB);

  // Update poll state to running
  await db.insert(pollState)
    .values({ status: "running", lastPolledAt: new Date() })
    .onConflictDoUpdate({ target: pollState.id, set: { status: "running", lastPolledAt: new Date(), lastError: null } });

  try {
    // Get valid client (auto-refreshes token if needed)
    const client = await getValidClient(db);

    const userIdRow = await db.select().from(settings).where(eq(settings.key, "avito_user_id")).get();
    if (!userIdRow?.value) throw new Error("User ID не найден. Сначала загрузите объявления.");

    const userId = parseInt(userIdRow.value);

    // Get all active listing configs
    const activeListings = await db.select().from(listingsConfig)
      .where(eq(listingsConfig.isActive, true))
      .all();

    if (activeListings.length === 0) {
      await db.insert(pollState)
        .values({ status: "idle", lastPolledAt: new Date() })
        .onConflictDoUpdate({ target: pollState.id, set: { status: "idle", lastPolledAt: new Date() } });
      return c.json({ ok: true, processed: 0, message: "No active listings" });
    }

    let totalProcessed = 0;

    for (const listing of activeListings) {
      try {
        // Get chats for this listing
        const chatsData = await client.getChats(userId, listing.listingId) as any;
        const chats = chatsData.chats || [];

        for (const chat of chats) {
          const chatId = chat.id;
          const counterpartId = String(chat.users?.find((u: any) => u.id !== userId)?.id || "");
          const counterpartName = chat.users?.find((u: any) => u.id !== userId)?.name || "Покупатель";

          // Upsert dialog
          let dialog = await db.select().from(dialogs).where(eq(dialogs.chatId, chatId)).get();
          if (!dialog) {
            const inserted = await db.insert(dialogs).values({
              listingId: listing.listingId,
              chatId,
              counterpartId,
              counterpartName,
              lastMessageAt: new Date(),
            }).returning().get();
            dialog = inserted;
          }

          // Get messages from Avito
          const msgsData = await client.getChatMessages(userId, chatId) as any;
          const avitoMessages = msgsData.messages || [];

          // Find messages not yet stored
          const storedIds = new Set(
            (await db.select({ mid: messages.avitoMessageId })
              .from(messages)
              .where(eq(messages.dialogId, dialog.id))
              .all()
            ).map(r => r.mid)
          );

          // Process new messages in chronological order
          const newMessages = avitoMessages
            .filter((m: any) => !storedIds.has(String(m.id)))
            .sort((a: any, b: any) => a.created - b.created);

          // Check if last message is from the buyer (not from us = userId)
          const allMessages = [...avitoMessages].sort((a: any, b: any) => a.created - b.created);
          const lastMsg = allMessages[allMessages.length - 1];
          const lastMsgIsFromBuyer = lastMsg && lastMsg.author_id !== userId;

          // Save all new messages to DB
          for (const msg of newMessages) {
            const isFromBuyer = msg.author_id !== userId;
            await db.insert(messages).values({
              dialogId: dialog.id,
              avitoMessageId: String(msg.id),
              role: isFromBuyer ? "user" : "assistant",
              content: msg.content?.text || "",
              createdAt: new Date(msg.created * 1000),
            }).onConflictDoNothing();
          }

          // If last message is from buyer and there are new messages to handle
          const hasNewBuyerMessages = newMessages.some((m: any) => m.author_id !== userId);

          if (lastMsgIsFromBuyer && hasNewBuyerMessages) {
            // Build chat history for AI
            const allStored = await db.select().from(messages)
              .where(eq(messages.dialogId, dialog.id))
              .orderBy(messages.createdAt)
              .all();

            const history = allStored.slice(0, -1).map(m => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            }));

            const lastUserMessage = lastMsg.content?.text || "";

            // Generate AI reply
            const reply = await generateAvitoReply({
              scenarioPrompt: listing.scenarioPrompt,
              listingTitle: listing.listingTitle,
              listingPrice: listing.listingPrice,
              listingCategory: listing.listingCategory,
              chatHistory: history,
              newMessage: lastUserMessage,
              aiGatewayBaseUrl: c.env.AI_GATEWAY_BASE_URL,
              aiGatewayApiKey: c.env.AI_GATEWAY_API_KEY,
            });

            // Send reply to Avito
            const sentMsg = await client.sendMessage(userId, chatId, reply) as any;

            // Save bot reply to DB
            await db.insert(messages).values({
              dialogId: dialog.id,
              avitoMessageId: String(sentMsg?.id || `bot_${Date.now()}`),
              role: "assistant",
              content: reply,
              createdAt: new Date(),
            }).onConflictDoNothing();

            // Update dialog
            await db.update(dialogs)
              .set({ lastMessageAt: new Date(), lastMessageText: reply })
              .where(eq(dialogs.id, dialog.id));

            totalProcessed++;
          }
        }
      } catch (listingErr: any) {
        console.error(`Error processing listing ${listing.listingId}:`, listingErr.message);
      }
    }

    await db.insert(pollState)
      .values({ status: "idle", lastPolledAt: new Date() })
      .onConflictDoUpdate({ target: pollState.id, set: { status: "idle", lastPolledAt: new Date() } });

    return c.json({ ok: true, processed: totalProcessed });
  } catch (err: any) {
    await db.insert(pollState)
      .values({ status: "error", lastPolledAt: new Date(), lastError: err.message })
      .onConflictDoUpdate({ target: pollState.id, set: { status: "error", lastPolledAt: new Date(), lastError: err.message } });

    return c.json({ ok: false, error: err.message }, 500);
  }
});

// Get poll status
app.get("/status", async (c) => {
  const db = drizzle(c.env.DB);
  const state = await db.select().from(pollState).get();
  return c.json(state || { status: "idle", lastPolledAt: null });
});

export default app;
