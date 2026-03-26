import { sendEmail } from "@runablehq/website-runtime/server";

export async function sendAdminEmail({
  runableUrl,
  to,
  subject,
  html,
}: {
  runableUrl: string;
  to: string;
  subject: string;
  html: string;
}) {
  // Always try to send — use provided RUNABLE_URL or fallback to deployed URL
  const deployedUrl = "https://i3tfkfsdoksvqub4mabdr53suo7g5hqc.runable.site";
  const raw = (runableUrl && !runableUrl.includes("localhost")) ? runableUrl : deployedUrl;
  const base = raw.replace(/\/$/, "");
  const url = base.endsWith("/api") ? base : `${base}/api`;

  await sendEmail({ url, to, subject, html });
}
