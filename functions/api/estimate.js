// Cloudflare Pages Function: POST /api/estimate
// Receives estimate requests from the website form, checks them for
// spam, emails Afishole, and sends the visitor a confirmation email.
//
// Spam protection, layered:
//   1. Honeypot field ("bot-field") — invisible to people, filled by bots.
//   2. Minimum fill time — submissions faster than a human can type.
//   3. Server-side validation + length caps (never trust the browser).
//   4. Cloudflare Turnstile (free) when TURNSTILE_SECRET_KEY is set.
//
// Setup (all in Karra's own free accounts — see README.md):
//   Cloudflare Pages -> Settings -> Environment variables:
//     TURNSTILE_SECRET_KEY  secret key from the Turnstile widget
//     RESEND_API_KEY        free Resend account API key (email sending)
//     ESTIMATE_FROM_EMAIL   e.g. "Afishole Website <website@afishole.com>"
//                           (domain verified in Resend first)
//     ESTIMATE_TO_EMAIL     optional; defaults to afishole@gmail.com
//   Alternative delivery: ESTIMATE_WEBHOOK_URL (JSON POST endpoint).
//
// If no delivery method is configured this returns 501 and the website
// automatically shows its pre-written email/text buttons instead —
// a request is never silently lost.

const MAX = { name: 120, phone: 40, email: 160, service: 80, city: 80, message: 4000 };

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // 1) Honeypot: pretend success so bots learn nothing.
  if (String(data["bot-field"] || "").trim()) return json({ ok: true }, 200);

  // 2) Fill-time: a real person needs a few seconds.
  const elapsed = Number(data.elapsedMs || 0);
  if (elapsed > 0 && elapsed < 2500) return json({ ok: false, error: "spam" }, 422);

  // 3) Validation + caps.
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const name = clean(data.name, MAX.name);
  const phone = clean(data.phone, MAX.phone);
  const email = clean(data.email, MAX.email);
  const service = clean(data.service, MAX.service);
  const city = clean(data.city, MAX.city);
  const message = clean(data.message, MAX.message);

  if (!name || !service || message.length < 8 || (!phone && !email)) {
    return json({ ok: false, error: "Missing required fields." }, 422);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Invalid email." }, 422);
  }
  if ((message.match(/https?:\/\//gi) || []).length > 2) {
    return json({ ok: false, error: "spam" }, 422);
  }

  // 4) Turnstile (required once the secret key is configured).
  if (env.TURNSTILE_SECRET_KEY) {
    const token = String(data.turnstileToken || "");
    if (!token) return json({ ok: false, error: "spam" }, 422);
    const verify = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret: env.TURNSTILE_SECRET_KEY,
          response: token,
          remoteip: request.headers.get("CF-Connecting-IP") || undefined,
        }),
      }
    );
    const outcome = await verify.json().catch(() => ({}));
    if (!outcome.success) return json({ ok: false, error: "spam" }, 422);
  }

  const to = env.ESTIMATE_TO_EMAIL || "afishole@gmail.com";
  const subject = service.toLowerCase().includes("diagnostic")
    ? `Diagnostic visit request ($150) — ${service} (${name})`
    : `Estimate request — ${service} (${name})`;
  const body = [
    `Name: ${name}`,
    phone ? `Phone: ${phone}` : null,
    email ? `Email: ${email}` : null,
    `Service: ${service}`,
    city ? `City: ${city}` : null,
    "",
    message,
    "",
    "— Sent from the afishole.com estimate form",
  ]
    .filter((l) => l !== null)
    .join("\n");

  // Delivery A: Resend (free tier) — notification + visitor confirmation.
  if (env.RESEND_API_KEY && env.ESTIMATE_FROM_EMAIL) {
    const send = (payload) =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

    const notify = await send({
      from: env.ESTIMATE_FROM_EMAIL,
      to: [to],
      reply_to: email || undefined,
      subject,
      text: body,
    });
    if (!notify.ok) return json({ ok: false, error: "Delivery failed." }, 502);

    if (email) {
      // Confirmation to the visitor. Best-effort: the request already
      // reached Afishole, so a bounce here must not fail the submit.
      await send({
        from: env.ESTIMATE_FROM_EMAIL,
        to: [email],
        subject: "Your request is in — Afishole Water Gardens LLC",
        text:
          `Hi ${name.split(" ")[0]},\n\n` +
          "Thanks for reaching out. Your request is in, and a " +
          "reply will follow. Need a faster answer? Call or text " +
          "(575) 800-9911, daily 12–7.\n\n" +
          `What you sent:\n${body}\n\n` +
          "Afishole Water Gardens LLC · Las Cruces, NM · got fishues",
      }).catch(() => {});
    }
    return json({ ok: true }, 200);
  }

  // Delivery B: any JSON webhook (Make/Zapier/your own relay).
  if (env.ESTIMATE_WEBHOOK_URL) {
    const res = await fetch(env.ESTIMATE_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, phone, email, service, city, message,
        receivedAt: new Date().toISOString(),
        source: "afishole.com estimate form",
      }),
    });
    if (!res.ok) return json({ ok: false, error: "Delivery failed." }, 502);
    return json({ ok: true }, 200);
  }

  // Nothing configured yet: tell the page to offer email/text instead.
  return json({ ok: false, error: "Delivery not configured; use email fallback." }, 501);
}

export async function onRequestGet() {
  return json({ ok: false, error: "POST only." }, 405);
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
