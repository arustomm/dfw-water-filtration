export async function onRequestPost(context) {
  const { request, env } = context;
  const cors = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" };
  try {
    const data = await request.json();
    const name = String(data.name || "").trim().slice(0, 120);
    const phone = String(data.phone || "").trim().slice(0, 40);
    const city = String(data.city || "").trim().slice(0, 80);
    const service = String(data.service || "").trim().slice(0, 160);
    const details = String(data.details || "").trim().slice(0, 1000);
    const pageUrl = String(data.pageUrl || "").slice(0, 300);
    if (!name || !phone) {
      return new Response(JSON.stringify({ ok: false, error: "Name and phone number are required." }), { status: 400, headers: cors });
    }
    const id = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const record = { id, name, phone, city, service, details, pageUrl, createdAt: new Date().toISOString() };
    let stored = false;
    if (env.LEADS_KV) {
      await env.LEADS_KV.put(id, JSON.stringify(record), { expirationTtl: 60 * 60 * 24 * 90 });
      stored = true;
    }
    let emailed = false;
    const notifyTo = env.LEAD_NOTIFY_EMAIL || "arustomm@gmail.com";
    if (env.RESEND_API_KEY) {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env.RESEND_FROM || "Onyx Leads <onboarding@resend.dev>",
          to: [notifyTo],
          subject: `[Onyx Lead] ${city || "DFW"} — ${service || "Service Request"} (${name})`,
          text: `New DFW Lead

Name: ${name}
Phone: ${phone}
City: ${city}
Service: ${service}
Details: ${details}
Page: ${pageUrl}
Time: ${record.createdAt}`,
        }),
      });
      emailed = resp.ok;
    } else if (env.LEAD_WEBHOOK_URL) {
      const resp = await fetch(env.LEAD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      emailed = resp.ok;
    }
    return new Response(JSON.stringify({ ok: true, id, stored, emailed }), { status: 200, headers: cors });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: "Unable to process request right now. Please call directly." }), { status: 500, headers: cors });
  }
}
