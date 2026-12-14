// Email through Resend's REST API. Saving a nomination never depends on this.

export interface EmailMessage {
  subject: string;
  text: string;
  replyTo?: string;
}

export type EmailFetcher = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; status: number }>;

export type EmailResult = { sent: true } | { sent: false; reason: "not_configured" | "failed" };

const DEFAULT_FROM = "Global Spine Evidence <onboarding@resend.dev>";

/** Sends only when both RESEND_API_KEY and NOMINATION_INBOX are set. Never throws. */
export async function sendOfficeEmail(
  message: EmailMessage,
  env: Record<string, string | undefined> = process.env,
  fetcher: EmailFetcher = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(8000) }),
): Promise<EmailResult> {
  const key = env.RESEND_API_KEY?.trim();
  const inbox = env.NOMINATION_INBOX?.trim();
  if (!key || !inbox) return { sent: false, reason: "not_configured" };
  try {
    const res = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.NOMINATION_FROM?.trim() || DEFAULT_FROM,
        to: [inbox],
        subject: message.subject,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
    });
    return res.ok ? { sent: true } : { sent: false, reason: "failed" };
  } catch {
    return { sent: false, reason: "failed" };
  }
}

export function nominationEmail(n: { yourName: string; yourEmail: string; surgeonName: string; message: string }): EmailMessage {
  return {
    subject: `New surgeon nomination: ${n.surgeonName}`.slice(0, 200),
    replyTo: n.yourEmail,
    text: [
      "A visitor nominated a surgeon on GlobalSpineEvidence.org.",
      "",
      `Surgeon: ${n.surgeonName}`,
      `Nominated by: ${n.yourName} <${n.yourEmail}>`,
      "",
      "Why:",
      n.message,
    ].join("\n"),
  };
}
