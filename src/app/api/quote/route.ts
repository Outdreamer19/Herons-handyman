import { quoteServiceOptions } from "@/lib/data";
import { sendOwnerEmail } from "@/lib/mailer";
import { clientIp, isRateLimited } from "@/lib/spam-guard";
import { isNonEmpty, isValidEmail, isValidPhone } from "@/lib/validation";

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
  const phone = formData.get("phone");
  const email = formData.get("email");
  const service = formData.get("service");
  const preferredDate = formData.get("preferredDate");
  const details = formData.get("details");

  const validService =
    typeof service === "string" && (quoteServiceOptions as readonly string[]).includes(service);

  if (
    !isNonEmpty(name, 200) ||
    !isValidPhone(phone) ||
    !isValidEmail(email) ||
    !validService ||
    !isNonEmpty(details, 5000)
  ) {
    return Response.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const lines = [
    `New quote request from ${name}`,
    "",
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Service: ${service}`,
    `Preferred date: ${isNonEmpty(preferredDate, 50) ? preferredDate : "Not specified"}`,
    "",
    "Details:",
    String(details),
  ];

  const result = await sendOwnerEmail({
    subject: `Quote request: ${service} - ${name}`,
    text: lines.join("\n"),
    replyTo: email,
  });

  if (!result.ok) {
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
