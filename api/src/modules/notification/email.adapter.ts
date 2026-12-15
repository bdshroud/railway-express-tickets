export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

export type EmailSender = (message: EmailMessage) => Promise<EmailSendResult>;

const sendViaResend: EmailSender = async (message) => {
  const apiKey =
    process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "Railway Express <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, reason: "EMAIL_PROVIDER_NOT_CONFIGURED" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    return {
      sent: false,
      reason: `RESEND_HTTP_${response.status}${bodyText ? `:${bodyText.slice(0, 120)}` : ""}`,
    };
  }

  return { sent: true };
};

let activeSender: EmailSender = sendViaResend;

export function setEmailSender(sender: EmailSender): void {
  activeSender = sender;
}

export function resetEmailSender(): void {
  activeSender = sendViaResend;
}

export async function sendEmail(
  message: EmailMessage
): Promise<EmailSendResult> {
  return activeSender(message);
}
