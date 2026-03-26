import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { eq, desc, count } from "drizzle-orm";
import { subscriptions, invoices } from "../database/schema";
import { user } from "../database/auth-schema";
import { sendAdminEmail } from "../lib/send-admin-email";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// ── In-memory stores ───────────────────────────────────────────────────────
const adminSessions = new Map<string, { expiresAt: number }>();
const pendingOtps = new Map<string, { code: string; expiresAt: number; attempts: number }>();

function randomToken() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getAdminCreds(c: any) {
  return {
    adminLogin: c.env.ADMIN_LOGIN || "enshteins@yandex.ru",
    adminPassword: c.env.ADMIN_PASSWORD || "Djkf674fgfievwurcj7edvh",
  };
}

function isAdminAuthed(token: string | undefined | null): boolean {
  if (!token) return false;
  const sess = adminSessions.get(token);
  if (!sess) return false;
  if (sess.expiresAt < Date.now()) { adminSessions.delete(token); return false; }
  return true;
}

function requireAdmin(c: any) {
  const token = c.req.header("x-admin-token") || c.req.query("admin_token");
  return isAdminAuthed(token);
}

// ── Auth ───────────────────────────────────────────────────────────────────

// Step 1: login + password → send OTP to admin email
app.post("/login", async (c) => {
  const { login, password } = await c.req.json();
  const { adminLogin, adminPassword } = getAdminCreds(c);

  if (login !== adminLogin || password !== adminPassword) {
    return c.json({ ok: false, error: "Неверный логин или пароль" }, 401);
  }

  const code = randomCode();
  pendingOtps.set(login, { code, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });

  const runableUrl = c.env.RUNABLE_URL || "";
  let emailSent = false;

  try {
    await sendAdminEmail({
      runableUrl,
      to: adminLogin,
      subject: "Код входа в Admin Panel — Avito AI Bot",
      html: `
        <div style="font-family:-apple-system,sans-serif;max-width:400px;margin:0 auto;padding:24px;">
          <div style="background:#0A0F1E;border-radius:16px;padding:32px;text-align:center;">
            <h2 style="color:#ffffff;margin:0 0 8px;font-size:20px;">Код подтверждения</h2>
            <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;">Введите этот код для входа в Admin Panel</p>
            <div style="background:#1E2535;border-radius:12px;padding:20px;margin-bottom:24px;">
              <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#00AAFF;font-family:monospace;">${code}</span>
            </div>
            <p style="color:#64748b;font-size:12px;margin:0;">Код действителен 10 минут.</p>
          </div>
        </div>
      `,
    });
    emailSent = true;
  } catch (e: any) {
    // Email failed — still proceed, show code on screen as fallback
    console.error("Email send failed:", e.message);
  }

  const atIdx = adminLogin.indexOf("@");
  const masked = adminLogin.slice(0, 2) + "***" + adminLogin.slice(atIdx - 1);

  return c.json({
    ok: true,
    email_sent: emailSent,
    masked_email: masked,
    // Show code on screen if email failed (fallback)
    dev_code: !emailSent ? code : undefined,
  });
});

// Step 2: verify OTP code
app.post("/verify-otp", async (c) => {
  const { login, password, otp_code } = await c.req.json();
  const { adminLogin, adminPassword } = getAdminCreds(c);

  if (login !== adminLogin || password !== adminPassword) {
    return c.json({ ok: false, error: "Неверные учётные данные" }, 401);
  }

  const pending = pendingOtps.get(login);
  if (!pending) return c.json({ ok: false, error: "Код не найден. Запросите новый." }, 400);
  if (pending.expiresAt < Date.now()) {
    pendingOtps.delete(login);
    return c.json({ ok: false, error: "Код истёк. Войдите заново." }, 400);
  }

  pending.attempts++;
  if (pending.attempts > 5) {
    pendingOtps.delete(login);
    return c.json({ ok: false, error: "Слишком много попыток. Войдите заново." }, 429);
  }

  if (pending.code !== otp_code.trim()) {
    return c.json({ ok: false, error: `Неверный код. Осталось попыток: ${5 - pending.attempts}` }, 401);
  }

  pendingOtps.delete(login);
  const token = randomToken();
  adminSessions.set(token, { expiresAt: Date.now() + 8 * 60 * 60 * 1000 });

  return c.json({ ok: true, token });
});

// Resend OTP
app.post("/resend-otp", async (c) => {
  const { login, password } = await c.req.json();
  const { adminLogin, adminPassword } = getAdminCreds(c);

  if (login !== adminLogin || password !== adminPassword) {
    return c.json({ ok: false, error: "Неверные учётные данные" }, 401);
  }

  const code = randomCode();
  pendingOtps.set(login, { code, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });

  let emailSent = false;
  try {
    await sendAdminEmail({
      runableUrl: c.env.RUNABLE_URL || "",
      to: adminLogin,
      subject: "Новый код входа — Avito AI Bot",
      html: `
        <div style="font-family:-apple-system,sans-serif;max-width:400px;margin:0 auto;padding:24px;">
          <div style="background:#0A0F1E;border-radius:16px;padding:32px;text-align:center;">
            <h2 style="color:#ffffff;margin:0 0 8px;">Новый код</h2>
            <div style="background:#1E2535;border-radius:12px;padding:20px;margin:16px 0;">
              <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#00AAFF;font-family:monospace;">${code}</span>
            </div>
            <p style="color:#64748b;font-size:12px;">Действителен 10 минут.</p>
          </div>
        </div>
      `,
    });
    emailSent = true;
  } catch (e) {
    console.error("Resend email failed:", e);
  }

  const atIdx = adminLogin.indexOf("@");
  const masked = adminLogin.slice(0, 2) + "***" + adminLogin.slice(atIdx - 1);
  return c.json({ ok: true, email_sent: emailSent, masked_email: masked, dev_code: !emailSent ? code : undefined });
});

// Check auth
app.get("/check", (c) => {
  return c.json({ ok: requireAdmin(c) });
});

// Logout
app.post("/logout", (c) => {
  const token = c.req.header("x-admin-token");
  if (token) adminSessions.delete(token);
  return c.json({ ok: true });
});

// ── Stats ──────────────────────────────────────────────────────────────────

app.get("/stats", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);

  const [totalUsers] = await db.select({ count: count() }).from(user);
  const [activeSubscriptions] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, "active"));
  const [trialSubscriptions] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, "trial"));
  const [expiredSubscriptions] = await db.select({ count: count() }).from(subscriptions).where(eq(subscriptions.status, "expired"));
  const [paidInvoices] = await db.select({ count: count() }).from(invoices).where(eq(invoices.status, "paid"));

  return c.json({
    totalUsers: totalUsers.count,
    activeSubscriptions: activeSubscriptions.count,
    trialSubscriptions: trialSubscriptions.count,
    expiredSubscriptions: expiredSubscriptions.count,
    paidInvoices: paidInvoices.count,
    totalRevenue: paidInvoices.count * 10,
  });
});

// ── Users ──────────────────────────────────────────────────────────────────

app.get("/users", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);

  const users = await db.select().from(user).orderBy(desc(user.createdAt)).all();
  const subs = await db.select().from(subscriptions).all();
  const subsMap = new Map(subs.map(s => [s.userId, s]));

  return c.json({
    users: users.map(u => ({
      id: u.id, name: u.name, email: u.email, createdAt: u.createdAt,
      subscription: subsMap.get(u.id) || null,
    }))
  });
});

app.get("/users/:id", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const userId = c.req.param("id");

  const foundUser = await db.select().from(user).where(eq(user.id, userId)).get();
  if (!foundUser) return c.json({ error: "Не найден" }, 404);

  const sub = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).get();
  const userInvoices = await db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt)).all();

  return c.json({ user: foundUser, subscription: sub || null, invoices: userInvoices });
});

app.delete("/users/:id", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const userId = c.req.param("id");
  await db.delete(subscriptions).where(eq(subscriptions.userId, userId));
  await db.delete(invoices).where(eq(invoices.userId, userId));
  await db.delete(user).where(eq(user.id, userId));
  return c.json({ ok: true });
});

app.patch("/users/:id", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const userId = c.req.param("id");
  const body = await c.req.json();
  const updateData: any = { updatedAt: new Date() };
  if (body.name) updateData.name = body.name;
  if (body.email) updateData.email = body.email;
  await db.update(user).set(updateData).where(eq(user.id, userId));
  return c.json({ ok: true });
});

// ── Subscriptions ──────────────────────────────────────────────────────────

app.patch("/subscriptions/:userId", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const userId = c.req.param("userId");
  const body = await c.req.json();
  const now = new Date();
  const existing = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).get();

  if (body.status === "active") {
    const days = body.daysToAdd || 30;
    const periodEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    if (existing) {
      await db.update(subscriptions).set({ status: "active", currentPeriodStart: now, currentPeriodEnd: periodEnd, updatedAt: now }).where(eq(subscriptions.userId, userId));
    } else {
      await db.insert(subscriptions).values({ userId, status: "active", currentPeriodStart: now, currentPeriodEnd: periodEnd, createdAt: now, updatedAt: now });
    }
  } else if (body.status === "trial") {
    const days = body.trialDays || 3;
    const trialEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    if (existing) {
      await db.update(subscriptions).set({ status: "trial", trialEndsAt: trialEnd, updatedAt: now }).where(eq(subscriptions.userId, userId));
    } else {
      await db.insert(subscriptions).values({ userId, status: "trial", trialEndsAt: trialEnd, createdAt: now, updatedAt: now });
    }
  } else if (body.status === "expired" || body.status === "cancelled") {
    if (existing) await db.update(subscriptions).set({ status: body.status, updatedAt: now }).where(eq(subscriptions.userId, userId));
  }

  return c.json({ ok: true });
});

app.delete("/subscriptions/:userId", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  await db.delete(subscriptions).where(eq(subscriptions.userId, c.req.param("userId")));
  return c.json({ ok: true });
});

// ── Invoices ───────────────────────────────────────────────────────────────

app.get("/invoices", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const allInvoices = await db.select().from(invoices).orderBy(desc(invoices.createdAt)).all();
  const users = await db.select({ id: user.id, name: user.name, email: user.email }).from(user).all();
  const usersMap = new Map(users.map(u => [u.id, u]));
  return c.json({ invoices: allInvoices.map(inv => ({ ...inv, user: usersMap.get(inv.userId) || null })) });
});

app.patch("/invoices/:id/mark-paid", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  const invId = parseInt(c.req.param("id"));
  const inv = await db.select().from(invoices).where(eq(invoices.id, invId)).get();
  if (!inv) return c.json({ error: "Не найден" }, 404);
  await db.update(invoices).set({ status: "paid", paidAt: new Date() }).where(eq(invoices.id, invId));
  const { activateSubscription } = await import("../lib/subscription");
  await activateSubscription(db, inv.userId);
  return c.json({ ok: true });
});

app.delete("/invoices/:id", async (c) => {
  if (!requireAdmin(c)) return c.json({ error: "Unauthorized" }, 401);
  const db = drizzle(c.env.DB);
  await db.delete(invoices).where(eq(invoices.id, parseInt(c.req.param("id"))));
  return c.json({ ok: true });
});

export default app;
