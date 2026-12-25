export type EmailConfig = {
  BETTER_AUTH_URL: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

/** Whether this is a developer's own machine. A deployed Worker's address is never localhost. */
export const isLocal = (env: Pick<EmailConfig, "BETTER_AUTH_URL">) => new URL(env.BETTER_AUTH_URL).hostname === "localhost";

/** Whether this deployment can send email. A local one always can: it prints the message instead. */
export function canSendEmail(env: EmailConfig): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM) || isLocal(env);
}

export async function sendEmail(env: EmailConfig, message: EmailMessage): Promise<void> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    if (!isLocal(env)) throw new Error("Sending email needs RESEND_API_KEY and EMAIL_FROM");
    console.log(`[email] to=${message.to} subject="${message.subject}"\n${message.text}`);
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: message.to, subject: message.subject, text: message.text }),
  });
  if (!response.ok) throw new Error(`Resend request failed (${response.status}): ${await response.text()}`);
}
