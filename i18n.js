/* Двомовність UA / EN для всіх сторінок портфоліо.
   Сторінка підключає словник (I18N.add({...})) і цей файл. Модуль перекладає текст і атрибути,
   стежить за новим вмістом (квізи, тости, кошик) і додає перемикач мови. */
(() => {
  const KEY = "site_lang", CYR = /[А-Яа-яІіЇїЄєҐґ]/, LETTER = /[A-Za-zА-Яа-яІіЇїЄєҐґ’'0-9]/;
  const norm = s => s.replace(/\s+/g, " ").trim();
  const DICT = new Map(); let FRAG = []; const RX = [];
  // одиниці після чисел: «250 г» → «250 g», «3 дні» → «3 days»
  const NL = "(?![А-Яа-яІіЇїЄєҐґA-Za-z])";
  const UNITS = [["кг", "kg"], ["г", "g"], ["мл", "ml"], ["км", "km"], ["м", "m"], ["хв", "min"], ["год", "h"], ["с", "s"], ["днів", "days"], ["дні", "days"], ["день", "day"], ["тижні", "weeks"], ["тиждень", "week"], ["стор\\.", "pp."]]
    .map(([u, e]) => [new RegExp("(\\d)\\s?" + u + NL, "g"), "$1 " + e]);
  const pending = window.I18N_PENDING || [];
  const api = window.I18N = {
    lang: "uk",
    add(obj) {
      for (const [k, v] of Object.entries(obj)) {
        if (!v) continue;
        if (k.startsWith("/") && k.lastIndexOf("/") > 0) { RX.push([new RegExp(k.slice(1, k.lastIndexOf("/")), k.slice(k.lastIndexOf("/") + 1)), v]); continue; }
        DICT.set(norm(k), v);
      }
      FRAG = [...DICT.entries()].filter(([k]) => k.length > 1).sort((a, b) => b[0].length - a[0].length);
    },
    t(s) { return api.lang === "en" ? translate(String(s)) : String(s); },
    set(l) { setLang(l); }
  };
  pending.forEach(d => api.add(d));

  /* ---------- переклад рядка: точний збіг → регулярні вирази → фрагменти ---------- */
  function translate(s) {
    if (!CYR.test(s)) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = norm(s);
    if (DICT.has(core)) return lead + DICT.get(core) + trail;
    let r = core, hit = false;
    for (const [re, rep] of [...RX, ...UNITS]) { re.lastIndex = 0; if (re.test(r)) { re.lastIndex = 0; r = r.replace(re, rep); hit = true; } }
    if (DICT.has(r)) return lead + DICT.get(r) + trail;
    for (const [k, v] of FRAG) {
      if (!CYR.test(r)) break;
      let i = r.indexOf(k);
      while (i !== -1) {
        const before = r[i - 1], after = r[i + k.length];
        const okB = !before || !LETTER.test(before) || !LETTER.test(k[0]), okA = !after || !LETTER.test(after) || !LETTER.test(k[k.length - 1]);
        if (okB && okA) { r = r.slice(0, i) + v + r.slice(i + k.length); hit = true; i = r.indexOf(k, i + v.length); }
        else i = r.indexOf(k, i + 1);
      }
    }
    return hit ? lead + r + trail : s;
  }

  /* ---------- застосування до DOM ---------- */
  const ORIG = new WeakMap(), DONE = new WeakMap(), AORIG = new WeakMap();
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  const skip = el => !el || el.closest?.("script,style,textarea,[data-no-i18n]");
  function textNode(n, en) {
    if (skip(n.parentElement)) return;
    if (en) {
      if (DONE.get(n) === n.data) return;
      const tr = translate(n.data);
      if (tr !== n.data) { ORIG.set(n, n.data); n.data = tr; DONE.set(n, tr); }
    } else if (ORIG.has(n)) { if (DONE.get(n) === n.data) n.data = ORIG.get(n); ORIG.delete(n); DONE.delete(n); }
  }
  function element(el, en) {
    if (skip(el)) return;
    let saved = AORIG.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const v = el.getAttribute(a);
      if (en) { if (saved && saved["_" + a] === v) continue; const tr = translate(v); if (tr !== v) { saved = saved || {}; saved[a] = v; saved["_" + a] = tr; AORIG.set(el, saved); el.setAttribute(a, tr); } }
      else if (saved && a in saved && saved["_" + a] === v) el.setAttribute(a, saved[a]);
    }
    // текстові поля зі значенням за замовчуванням (напр. заголовок постера)
    if (el.tagName === "INPUT" && (el.type === "text" || el.type === "") && el.defaultValue && CYR.test(el.defaultValue + (saved?.value || ""))) {
      if (en && el.value === el.defaultValue) { const tr = translate(el.defaultValue); if (tr !== el.value) { saved = saved || {}; saved.value = el.defaultValue; AORIG.set(el, saved); el.value = tr; el.dispatchEvent(new Event("input", { bubbles: true })); } }
      else if (!en && saved?.value && el.value === translate(saved.value)) { el.value = saved.value; el.dispatchEvent(new Event("input", { bubbles: true })); }
    }
  }
  function walk(root, en) {
    if (root.nodeType === 3) return textNode(root, en);
    if (root.nodeType !== 1) return;
    element(root, en);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? textNode(n, en) : element(n, en);
  }
  let origTitle = document.title, origDesc;
  function head(en) {
    if (en) { if (CYR.test(document.title)) { origTitle = document.title; document.title = translate(document.title); } }
    else if (origTitle) document.title = origTitle;
    const m = document.querySelector('meta[name="description"]');
    if (m) { if (en) { origDesc = origDesc || m.content; m.content = translate(origDesc); } else if (origDesc) m.content = origDesc; }
  }
  const mo = new MutationObserver(ms => {
    if (api.lang !== "en") return;
    for (const m of ms) {
      if (m.type === "characterData") textNode(m.target, true);
      else if (m.type === "attributes") element(m.target, true);
      else m.addedNodes.forEach(n => walk(n, true));
    }
    if (CYR.test(document.title)) document.title = translate(document.title);
  });

  /* ---------- перемикач ---------- */
  function ui() {
    if (document.getElementById("i18n-sw") || /[?&]noui/.test(location.search)) return;
    const s = document.currentScript || document.querySelector('script[src$="i18n.js"]');
    const off = (s && s.dataset.bottom) || "16", offM = (s && s.dataset.bottomM) || off, side = (s && s.dataset.side) || "left";
    const st = document.createElement("style");
    st.textContent = `#i18n-sw{position:fixed;${side}:16px;bottom:calc(${off}px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;gap:2px;padding:3px;border-radius:30px;
      background:rgba(20,20,22,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 20px -6px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.14);font:600 12px/1 ui-monospace,"JetBrains Mono",Consolas,monospace;letter-spacing:.06em}
      #i18n-sw button{all:unset;cursor:pointer;padding:7px 10px;border-radius:20px;color:rgba(255,255,255,.7)}
      #i18n-sw button[aria-pressed="true"]{background:#fff;color:#111}
      #i18n-sw button:focus-visible{outline:2px solid #fff;outline-offset:2px}
      @media (max-width:900px){#i18n-sw{bottom:calc(${offM}px + env(safe-area-inset-bottom,0px))}}`;
    document.head.appendChild(st);
    const box = document.createElement("div"); box.id = "i18n-sw"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Мова / Language"); box.dataset.noI18n = "";
    box.innerHTML = `<button data-l="en" lang="en" aria-label="English">EN</button><button data-l="uk" lang="uk" aria-label="Українська">UA</button>`;
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) setLang(b.dataset.l); });
    document.body.appendChild(box);
  }
  function setLang(l) {
    const en = l === "en"; api.lang = en ? "en" : "uk";
    try { localStorage.setItem(KEY, api.lang); } catch (_) {}
    document.documentElement.lang = api.lang;
    walk(document.body, en); head(en);
    document.querySelectorAll("#i18n-sw button").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === api.lang));
    // посилання на інші сторінки портфоліо несуть мову
    window.dispatchEvent(new CustomEvent("i18n", { detail: api.lang }));
  }
  function init() {
    const q = new URLSearchParams(location.search).get("lang");
    let l = q; if (!l) { try { l = localStorage.getItem(KEY); } catch (_) {} }
    if (l !== "uk" && l !== "en") l = "en"; // англійська — мова за замовчуванням
    ui();
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    setLang(l);
  }
  // ранній старт, щоб не було «мигання» українського тексту
  try { const early = new URLSearchParams(location.search).get("lang") || localStorage.getItem(KEY); document.documentElement.lang = early === "uk" ? "uk" : "en"; } catch (_) { document.documentElement.lang = "en"; }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
