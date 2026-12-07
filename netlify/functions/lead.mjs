// Приймає заявку з форми сайту і пересилає її в Telegram.
// Змінні середовища (Netlify → Site configuration → Environment variables):
//   TELEGRAM_BOT_TOKEN — токен бота від @BotFather
//   TELEGRAM_CHAT_ID   — ID чату/групи менеджера (можна кілька через кому)

const clip = (v, n = 200) => String(v ?? "").replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])).trim().slice(0, n);

export default async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  let d;
  try { d = await req.json(); } catch { return Response.json({ ok: false, error: "bad json" }, { status: 400 }); }

  // honeypot: боти заповнюють приховане поле
  if (d.company) return Response.json({ ok: true });

  const phoneDigits = String(d.phone ?? "").replace(/\D/g, "");
  if ((!String(d.car ?? "").trim() && String(d.vin ?? "").length < 11) || phoneDigits.length < 12) {
    return Response.json({ ok: false, error: "validation" }, { status: 422 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = (process.env.TELEGRAM_CHAT_ID || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!token || !chats.length) return Response.json({ ok: false, error: "not configured" }, { status: 500 });

  const text = [
    "🔧 <b>Нова заявка на підбір</b>",
    "",
    `<b>Деталь:</b> ${clip(d.part, 40)}`,
    `<b>Авто:</b> ${clip(d.car, 80)} ${clip(d.year, 4)}`,
    `<b>VIN / номер:</b> <code>${clip(d.vin, 40) || "—"}</code>`,
    "",
    `<b>Ім’я:</b> ${clip(d.name, 60) || "—"}`,
    `<b>Телефон:</b> +${phoneDigits.slice(0, 15)}`,
    `<b>Зв’язок:</b> ${clip(d.via, 20)}`,
    "",
    `<i>Джерело: ${clip(d.source, 20)} · ${clip(d.page, 40)}</i>`
  ].join("\n");

  const results = await Promise.all(chats.map(chat_id =>
    fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id, text, parse_mode: "HTML", disable_web_page_preview: true })
    }).then(r => r.ok).catch(() => false)
  ));

  return results.some(Boolean)
    ? Response.json({ ok: true })
    : Response.json({ ok: false, error: "telegram" }, { status: 502 });
};

export const config = { path: "/api/lead" };
