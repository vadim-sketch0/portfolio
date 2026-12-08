/* ЗЕРНО — спільні дані й кошик для всіх сторінок магазину (демо, без бекенду) */
window.ZERNO = (() => {
  const COFFEES = [
    { id: "gudzhi", name: "Гуджі", origin: "Ефіопія", region: "Гуджі, Шакісо", process: "натуральна", alt: "2100 м", variety: "Ефіопські місцеві різновиди",
      tag: "Фільтр", roast: 1, acid: 4, body: 2, sweet: 4, img: "img/beans.webp", notes: ["полуниця", "жасмин", "какао"], price: 420,
      story: "Ягоди сушать цілими на африканських ліжках 21 день. Звідси — джемова полуниця й квітковий післясмак. Обсмажуємо світло, щоб не загубити жасмин.",
      curve: "M36 141 C 52 168, 70 176, 92 170 S 150 132, 200 104 S 290 64, 330 52 S 380 46, 392 44" },
    { id: "uila", name: "Уїла", origin: "Колумбія", region: "Уїла, Пітальто", process: "мита", alt: "1750 м", variety: "Катурра, Кастільйо",
      tag: "Фільтр · еспресо", roast: 2, acid: 3, body: 3, sweet: 4, img: "img/pour.webp", notes: ["карамель", "червоне яблуко", "горіх"], price: 380,
      story: "Лот від кооперативу з двадцяти родин. Мита обробка дає чисту, прозору чашку: карамель, яблуко, легкий горіх. Універсальна — добре і в пуровері, і в еспресо.",
      curve: "M36 141 C 52 166, 72 174, 94 168 S 156 126, 206 98 S 296 58, 336 46 S 382 38, 392 36" },
    { id: "serrado", name: "Серрадо", origin: "Бразилія", region: "Серрадо Мінейро", process: "напівмита", alt: "1100 м", variety: "Жовтий Бурбон",
      tag: "Еспресо", roast: 3, acid: 1, body: 4, sweet: 3, img: "img/cold.webp", notes: ["молочний шоколад", "фундук", "фінік"], price: 340,
      story: "Щільне тіло й низька кислотність — основа для капучино. Обсмажуємо трохи темніше, щоб шоколад розкрився в молоці.",
      curve: "M36 141 C 54 164, 74 170, 96 164 S 160 120, 212 92 S 300 50, 340 36 S 384 28, 392 26" }
  ];
  const WEIGHTS = [[250, 1], [500, 1.9], [1000, 3.6]];
  const GRINDS = ["Ціле зерно", "Еспресо", "Пуровер", "Френч-прес"];
  const KEY = "zerno_cart";
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
  const set = c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (_) {} emit(); };
  const byId = id => COFFEES.find(c => c.id === id);
  const priceOf = (c, w) => Math.round(c.price * (WEIGHTS.find(x => x[0] === w) || WEIGHTS[0])[1] / 10) * 10;
  const uah = n => n.toLocaleString("uk-UA").replace(/,/g, " ") + " ₴";
  const listeners = new Set(); const emit = () => listeners.forEach(f => f(get()));
  function add(id, w = 250, grind = "Ціле зерно", qty = 1) {
    const c = get(), k = c.find(x => x.id === id && x.w === w && x.grind === grind);
    k ? k.qty += qty : c.push({ id, w, grind, qty }); set(c); openDrawer();
  }
  const total = (c = get()) => c.reduce((s, x) => s + priceOf(byId(x.id), x.w) * x.qty, 0);
  const count = (c = get()) => c.reduce((s, x) => s + x.qty, 0);
  const wLabel = w => w >= 1000 ? w / 1000 + " кг" : w + " г";

  /* ---- шухляда кошика: вставляється на будь-яку сторінку ---- */
  const css = `
  .zd-veil{position:fixed;inset:0;background:rgba(10,7,5,.55);backdrop-filter:blur(3px);z-index:80;opacity:0;pointer-events:none;transition:opacity .35s}
  .zd-veil.on{opacity:1;pointer-events:auto}
  .zd{position:fixed;top:0;right:0;bottom:0;width:min(420px,100%);background:#1E1712;border-left:1px solid rgba(241,233,223,.12);z-index:81;display:flex;flex-direction:column;
    transform:translateX(100%);transition:transform .5s cubic-bezier(.2,.8,.2,1);color:#F1E9DF;font-family:Onest,system-ui,sans-serif}
  .zd.on{transform:none}
  .zd h3{font:italic 600 34px Cormorant,Georgia,serif;display:flex;justify-content:space-between;align-items:center;padding:22px 22px 14px}
  .zd h3 button{font:400 15px Onest,sans-serif;color:#A8998A}
  .zd ul{list-style:none;flex:1;overflow-y:auto;padding:0 22px;display:grid;gap:12px;align-content:start}
  .zd li{display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid rgba(241,233,223,.1)}
  .zd li .im{width:64px;height:64px;border-radius:12px;background:center/cover}
  .zd li b{font:600 22px Cormorant,serif;display:block}
  .zd li small{color:#A8998A;font-size:13px}
  .zd .q{display:flex;align-items:center;gap:6px;margin-top:6px}
  .zd .q button{width:26px;height:26px;border-radius:50%;border:1px solid rgba(241,233,223,.2);color:#F1E9DF}
  .zd .pr{font:600 20px Cormorant,serif;text-align:right}
  .zd .rm{display:block;color:#A8998A;font-size:12px;margin-top:6px}
  .zd .foot{padding:18px 22px calc(18px + env(safe-area-inset-bottom,0px));border-top:1px solid rgba(241,233,223,.12);display:grid;gap:12px}
  .zd .row{display:flex;justify-content:space-between;color:#cfc2b4}
  .zd .row b{font:600 26px Cormorant,serif;color:#F1E9DF}
  .zd .free{font-size:13px;color:#8FA37B}
  .zd .bar{height:4px;border-radius:2px;background:rgba(241,233,223,.12);overflow:hidden}.zd .bar i{display:block;height:100%;background:#8FA37B;transition:width .4s}
  .zd .go{display:block;text-align:center;border-radius:40px;padding:15px;background:#C8925A;color:#15100C;font-weight:600}
  .zd .empty{padding:40px 0;color:#A8998A;text-align:center}
  .zd button{background:none;border:0;cursor:pointer;font:inherit;color:inherit}`;
  function mount() {
    if (document.querySelector(".zd")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    document.body.insertAdjacentHTML("beforeend", `<div class="zd-veil" id="zdVeil"></div><aside class="zd" id="zd" aria-label="Кошик" aria-hidden="true">
      <h3>Кошик <button id="zdClose">Закрити ✕</button></h3><ul id="zdList"></ul><div class="foot" id="zdFoot"></div></aside>`);
    document.getElementById("zdVeil").onclick = closeDrawer; document.getElementById("zdClose").onclick = closeDrawer;
    document.getElementById("zd").addEventListener("click", e => {
      const b = e.target.closest("[data-act]"); if (!b) return; const c = get(), i = +b.dataset.i;
      if (b.dataset.act === "+") c[i].qty++; if (b.dataset.act === "-") c[i].qty = Math.max(1, c[i].qty - 1); if (b.dataset.act === "x") c.splice(i, 1); set(c);
    });
    addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });
    listeners.add(renderDrawer); renderDrawer(get());
  }
  const FREE = 1000;
  function renderDrawer(c) {
    const list = document.getElementById("zdList"), foot = document.getElementById("zdFoot"); if (!list) return;
    list.innerHTML = c.length ? c.map((x, i) => { const k = byId(x.id); return `<li><span class="im" style="background-image:url('${k.img}')"></span>
      <span><b>${k.name}</b><small>${wLabel(x.w)} · ${x.grind.toLowerCase()}</small><span class="q"><button data-act="-" data-i="${i}" aria-label="Менше">−</button>${x.qty}<button data-act="+" data-i="${i}" aria-label="Більше">+</button></span></span>
      <span><span class="pr">${uah(priceOf(k, x.w) * x.qty)}</span><button class="rm" data-act="x" data-i="${i}">прибрати</button></span></li>`; }).join("")
      : `<li class="empty" style="display:block;border:0">Поки порожньо. Свіже обсмаження — щовівторка.</li>`;
    const t = total(c), left = Math.max(0, FREE - t);
    foot.innerHTML = c.length ? `<div class="free">${left ? `Ще ${uah(left)} — і доставка безкоштовна` : "Доставка безкоштовна ✓"}</div><div class="bar"><i style="width:${Math.min(100, t / FREE * 100)}%"></i></div>
      <div class="row"><span>Разом</span><b>${uah(t)}</b></div><a class="go" href="checkout.html">Оформити замовлення →</a>` : "";
    document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = count(c));
  }
  function openDrawer() { mount(); document.getElementById("zd").classList.add("on"); document.getElementById("zdVeil").classList.add("on"); document.getElementById("zd").setAttribute("aria-hidden", "false"); }
  function closeDrawer() { const d = document.getElementById("zd"); if (!d) return; d.classList.remove("on"); document.getElementById("zdVeil").classList.remove("on"); d.setAttribute("aria-hidden", "true"); }
  document.addEventListener("click", e => { if (e.target.closest("[data-open-cart]")) { e.preventDefault(); openDrawer(); } });
  if (document.readyState !== "loading") mount(); else document.addEventListener("DOMContentLoaded", mount);
  return { COFFEES, WEIGHTS, GRINDS, get, set, add, total, count, byId, priceOf, uah, wLabel, openDrawer, closeDrawer, on: f => listeners.add(f), FREE };
})();
