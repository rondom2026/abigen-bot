import { drizzle } from "drizzle-orm/d1";
import { subscriptions } from "../database/schema";
import { eq } from "drizzle-orm";

export type SubStatus = "trial" | "active" | "expired" | "cancelled" | "none";

export interface SubInfo {
  status: SubStatus;
  hasAccess: boolean;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
  daysLeft: number | null;
}

export async function getSubscriptionInfo(db: ReturnType<typeof drizzle>, userId: string): Promise<SubInfo> {
  const sub = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).get();

  if (!sub) {
    return { status: "none", hasAccess: false, trialEndsAt: null, currentPeriodEnd: null, daysLeft: null };
  }

  const now = new Date();

  if (sub.status === "trial") {
    const trialEnd = sub.trialEndsAt;
    if (trialEnd && trialEnd > now) {
      const daysLeft = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { status: "trial", hasAccess: true, trialEndsAt: trialEnd, currentPeriodEnd: null, daysLeft };
    }
    // Trial expired — update status
    await db.update(subscriptions).set({ status: "expired", updatedAt: new Date() }).where(eq(subscriptions.userId, userId));
    return { status: "expired", hasAccess: false, trialEndsAt: trialEnd, currentPeriodEnd: null, daysLeft: 0 };
  }

  if (sub.status === "active") {
    const periodEnd = sub.currentPeriodEnd;
    if (periodEnd && periodEnd > now) {
      const daysLeft = Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { status: "active", hasAccess: true, trialEndsAt: null, currentPeriodEnd: periodEnd, daysLeft };
    }
    // Period expired
    await db.update(subscriptions).set({ status: "expired", updatedAt: new Date() }).where(eq(subscriptions.userId, userId));
    return { status: "expired", hasAccess: false, trialEndsAt: null, currentPeriodEnd: periodEnd, daysLeft: 0 };
  }

  return { status: sub.status as SubStatus, hasAccess: false, trialEndsAt: sub.trialEndsAt, currentPeriodEnd: sub.currentPeriodEnd, daysLeft: null };
}

export async function createTrialSubscription(db: ReturnType<typeof drizzle>, userId: string) {
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days

  await db.insert(subscriptions).values({
    userId,
    status: "trial",
    trialEndsAt: trialEnd,
    createdAt: now,
    updatedAt: now,
  }).onConflictDoNothing();
}

export async function activateSubscription(db: ReturnType<typeof drizzle>, userId: string) {
  const now = new Date();
  const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

  const existing = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).get();
  if (existing) {
    await db.update(subscriptions).set({
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      updatedAt: now,
    }).where(eq(subscriptions.userId, userId));
  } else {
    await db.insert(subscriptions).values({
      userId,
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      createdAt: now,
      updatedAt: now,
    });
  }
}
