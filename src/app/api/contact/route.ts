import { sendOwnerEmail } from "@/lib/mailer";
import { clientIp, isRateLimited } from "@/lib/spam-guard";
import { isNonEmpty, isValidEmail } from "@/lib/validation";

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  // Honeypot: hidden from real visitors, bots tend to fill every field.
  if (isNonEmpty(formData.get("company"), 500)) {
    return Response.json({ ok: true });
  }

  const name = formData.get("name");
  const email = formData.get("email");
  const subject = formData.get("subject");
  const message = formData.get("message");

  if (!isNonEmpty(name, 200) || !isValidEmail(email) || !isNonEmpty(message, 5000)) {
    return Response.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const subjectLine = isNonEmpty(subject, 100) ? subject : "General enquiry";

  const lines = [`New message from ${name}`, "", `Email: ${email}`, `Subject: ${subjectLine}`, "", "Message:", String(message)];

  const result = await sendOwnerEmail({
    subject: `Website message: ${subjectLine} - ${name}`,
    text: lines.join("\n"),
    replyTo: email,
  });

  if (!result.ok) {
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
