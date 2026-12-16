type SendEmailInput = {
  subject: string;
  text: string;
  replyTo: string;
};

type SendResult = { ok: true; delivered: boolean } | { ok: false; error: string };

// No RESEND_API_KEY configured (e.g. local dev): log instead of sending so the
// UI still has a real success/failure path to show during testing.
export async function sendOwnerEmail(input: SendEmailInput): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "Herons Handy Service <onboarding@resend.dev>";
  const to = process.env.CONTACT_RECIPIENT_EMAIL || "info@quantaradigital.co.uk";

  if (!apiKey) {
    console.warn("[mailer] RESEND_API_KEY not set, logging enquiry instead of sending", {
      to,
      subject: input.subject,
    });
    return { ok: true, delivered: false };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: input.subject,
        text: input.text,
        reply_to: input.replyTo,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("[mailer] Resend error", res.status, detail);
      return { ok: false, error: `Resend responded with ${res.status}` };
    }

    return { ok: true, delivered: true };
  } catch (err) {
    console.error("[mailer] network error", err);
    return { ok: false, error: err instanceof Error ? err.message : "network error" };
  }
}
