import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { invoices } from "../database/schema";
import { eq } from "drizzle-orm";
import { authMiddleware, authenticatedOnly } from "../middleware/authentication";
import { getSubscriptionInfo, activateSubscription } from "../lib/subscription";

const app = new Hono<{ Bindings: CloudflareBindings; Variables: { user: any; session: any } }>();

app.use(authMiddleware);

// Get current subscription status
app.get("/", authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const info = await getSubscriptionInfo(db, user.id);
  return c.json(info);
});

// Create trial subscription (called after registration)
app.post("/create-trial", authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const { createTrialSubscription } = await import("../lib/subscription");
  await createTrialSubscription(db, user.id);
  return c.json({ ok: true });
});

// Create CryptoCloud invoice
app.post("/create-invoice", authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");

  const apiKey = c.env.CRYPTOCCLOUD_API_KEY;
  const shopId = c.env.CRYPTOCCLOUD_SHOP_ID;

  if (!apiKey || !shopId) {
    return c.json({ ok: false, error: "CryptoCloud не настроен" }, 500);
  }

  const orderId = `sub_${user.id}_${Date.now()}`;

  try {
    const res = await fetch("https://api.cryptocloud.plus/v2/invoice/create", {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        shop_id: shopId,
        amount: 10,
        currency: "USD",
        order_id: orderId,
        email: user.email,
        add_fields: {
          time_to_pay: { hours: 24, minutes: 0 },
        },
      }),
    });

    const data = await res.json() as any;

    if (data.status !== "success") {
      throw new Error(data.message || "Ошибка создания счёта");
    }

    const invoice = data.result;

    // Save invoice to DB
    await db.insert(invoices).values({
      userId: user.id,
      cryptocloudInvoiceId: invoice.uuid,
      cryptocloudUuid: invoice.uuid,
      status: "created",
      amountUsd: "10",
      paymentLink: invoice.link,
      createdAt: new Date(),
    }).onConflictDoNothing();

    return c.json({ ok: true, paymentLink: invoice.link, invoiceId: invoice.uuid });
  } catch (e: any) {
    return c.json({ ok: false, error: e.message }, 500);
  }
});

// CryptoCloud webhook (POSTBACK) — no auth needed, validated by invoice_id
app.post("/webhook", async (c) => {
  const db = drizzle(c.env.DB);

  let body: any;
  const contentType = c.req.header("content-type") || "";

  if (contentType.includes("application/json")) {
    body = await c.req.json();
  } else {
    const text = await c.req.text();
    const params = new URLSearchParams(text);
    body = Object.fromEntries(params.entries());
  }

  const { status, invoice_id, order_id } = body;

  if (!invoice_id) return c.text("ok");

  const fullUuid = `INV-${invoice_id}`;

  // Find invoice
  const invoice = await db.select().from(invoices)
    .where(eq(invoices.cryptocloudInvoiceId, fullUuid))
    .get();

  if (!invoice) {
    // Try without INV- prefix
    const invoice2 = await db.select().from(invoices)
      .where(eq(invoices.cryptocloudInvoiceId, invoice_id))
      .get();
    if (!invoice2) return c.text("ok");

    if (status === "success" || status === "paid" || status === "overpaid") {
      await db.update(invoices)
        .set({ status: "paid", paidAt: new Date() })
        .where(eq(invoices.id, invoice2.id));
      await activateSubscription(db, invoice2.userId);
    }
    return c.text("ok");
  }

  if (status === "success" || status === "paid" || status === "overpaid") {
    await db.update(invoices)
      .set({ status: "paid", paidAt: new Date() })
      .where(eq(invoices.id, invoice.id));
    await activateSubscription(db, invoice.userId);
  }

  return c.text("ok");
});

// Check invoice status manually
app.get("/invoice/:id/status", authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const invoiceId = c.req.param("id");

  const apiKey = c.env.CRYPTOCCLOUD_API_KEY;

  try {
    const res = await fetch("https://api.cryptocloud.plus/v2/invoice/info", {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ uuids: [invoiceId] }),
    });
    const data = await res.json() as any;
    const invoiceData = data.result?.[0];

    if (invoiceData?.status === "paid" || invoiceData?.status === "overpaid") {
      await db.update(invoices)
        .set({ status: "paid", paidAt: new Date() })
        .where(eq(invoices.cryptocloudInvoiceId, invoiceId));
      await activateSubscription(db, user.id);
    }

    const subInfo = await getSubscriptionInfo(db, user.id);
    return c.json({ invoiceStatus: invoiceData?.status, subscription: subInfo });
  } catch (e: any) {
    return c.json({ error: e.message }, 500);
  }
});

export default app;
