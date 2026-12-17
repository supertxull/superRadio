/* superRadio — reproductor de radio online.
   Directorio de emisoras: Radio Browser (https://www.radio-browser.info), base de datos abierta. */
(() => {
  "use strict";

  // ───────────── utilidades ─────────────
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const has = (name, tok) => {
    const sp = " " + norm(name) + " ", t = norm(tok);
    if (!t) return true;
    if (sp.includes(" " + t + " ")) return true;               // palabra/frase completa
    if (t.length >= 4) return sp.replace(/ /g, "").includes(t.replace(/ /g, "")); // «los40» ≈ «los 40»
    return false;
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem("sr." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("sr." + k, JSON.stringify(v)); } catch {} },
  };
  const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  let toastT;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); };

  // ───────────── estado ─────────────
  const CURATED = window.SR_STATIONS;
  const byId = Object.fromEntries(CURATED.map((s) => [s.id, s]));
  const CACHE_DAYS = 7;
  let cache = store.get("cache", {});            // id → { ts, cands:[], sel, custom }
  let extra = store.get("extra", {});            // emisoras añadidas desde Buscar (id rb:uuid)
  let favs = store.get("favs", null);
  if (!Array.isArray(favs)) favs = ["los40dance", "locafm", "ibizaglobal", "groovesalad", "ser", "cope", "ondacero", "rne"];
  let view = store.get("view", "fav");
  let searchResults = [];
  let current = null;        // emisora en reproducción
  let playing = false;
  let playToken = 0;
  let hls = null;
  const audio = $("#audio");

  // Emisoras añadidas a mano por el usuario (id my:…)
  let mine = store.get("mine", []);
  const MINE_SUB = "Añadidas por ti";
  const saveMine = () => store.set("mine", mine);
  const mineCand = (m) => ({ uuid: "", name: m.name, url: m.url, favicon: "", codec: "", bitrate: 0, hls: /\.m3u8(\?|$)/i.test(m.url) });
  const ensureMineCache = (m) => { cache[m.id] = { ts: Date.now(), cands: [mineCand(m)], sel: 0, custom: "" }; };
  mine.forEach((m) => { if (!cache[m.id] || !(cache[m.id].cands || []).length || cache[m.id].cands[0].url !== m.url) ensureMineCache(m); });
  const groupList = (g) => [...CURATED.filter((s) => s.g === g), ...mine.filter((m) => m.g === g)];
  const getStation = (id) => byId[id] || mine.find((m) => m.id === id) || extra[id] || searchResults.find((s) => s.id === id) || null;
  const saveCache = () => store.set("cache", cache);

  // ───────────── comprobación de emisoras caídas ─────────────
  // health: id → { ok: true|false, ts }. Se comprueba en segundo plano abriendo
  // el stream unos segundos sin sonido; si no responde, se prueba la siguiente fuente.
  const HEALTH_MIN = 30;
  let health = store.get("health", {});
  const saveHealth = () => store.set("health", health);
  const setHealth = (id, ok) => { health[id] = { ok, ts: Date.now() }; saveHealth(); refreshCard(id); updateHealthState(); };
  function probeAudio(url) {
    return new Promise((res) => {
      const a = new Audio(); a.muted = true; a.preload = "auto";
      let done = false;
      const fin = (ok) => { if (done) return; done = true; clearTimeout(t); a.removeAttribute("src"); try { a.load(); } catch {} res(ok); };
      const t = setTimeout(() => fin(false), 10000);
      a.addEventListener("canplay", () => fin(true)); a.addEventListener("loadeddata", () => fin(true));
      a.addEventListener("error", () => fin(false));
      a.src = url;
    });
  }
  async function probe(cand) {
    if (window.srProbe) return window.srProbe(cand);        // gancho para la vista previa
    if (cand.hls || /\.m3u8(\?|$)/i.test(cand.url)) return cand.lastcheckok !== false; // HLS: confía en Radio Browser
    return probeAudio(cand.url);
  }
  async function checkStation(st, force = false) {
    const h = health[st.id];
    if (!force && h && Date.now() - h.ts < HEALTH_MIN * 60000) return h.ok;
    if (current && current.id === st.id && playing) { setHealth(st.id, true); return true; }
    let c; try { c = byId[st.id] ? await resolve(st) : cache[st.id]; } catch {}
    if (!c) { setHealth(st.id, false); return false; }
    if (c.custom) { const ok = await probe({ url: c.custom }); setHealth(st.id, ok); return ok; }
    const n = (c.cands || []).length;
    for (let k = 0; k < Math.min(n, 3); k++) {
      const i = ((c.sel || 0) + k) % n;
      if (await probe(c.cands[i])) { if (c.sel !== i) { c.sel = i; saveCache(); } setHealth(st.id, true); return true; }
    }
    setHealth(st.id, false); return false;
  }
  let checking = false;
  async function checkAll(force = false) {
    if (checking) return; checking = true; updateHealthState();
    const ids = [...new Set([...favs, ...CURATED.map((s) => s.id), ...mine.map((m) => m.id)])];
    const queue = ids.map(getStation).filter(Boolean);
    const worker = async () => { while (queue.length) { const st = queue.shift(); try { await checkStation(st, force); } catch {} } };
    await Promise.all([worker(), worker()]);
    checking = false; updateHealthState();
  }
  function updateHealthState() {
    const el2 = document.getElementById("healthState"); if (!el2) return;
    const vals = Object.entries(health).filter(([id]) => getStation(id));
    const down = vals.filter(([, h]) => !h.ok).length, up = vals.length - down;
    el2.textContent = (checking ? "Comprobando emisoras… " : "") + (vals.length ? `● ${up} activas · ${down} caídas` : "");
  }

  // ───────────── Radio Browser API ─────────────
  const MIRRORS = ["https://de1.api.radio-browser.info", "https://de2.api.radio-browser.info", "https://nl1.api.radio-browser.info", "https://at1.api.radio-browser.info", "https://fi1.api.radio-browser.info"];
  let mirror = store.get("mirror", 0);
  async function api(path) {
    for (let i = 0; i < MIRRORS.length; i++) {
      const m = (mirror + i) % MIRRORS.length;
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
      try {
        const r = await fetch(MIRRORS[m] + path, { signal: ctl.signal });
        clearTimeout(to);
        if (!r.ok) throw new Error(r.status);
        const j = await r.json();
        if (m !== mirror) { mirror = m; store.set("mirror", m); }
        setApiState(true);
        return j;
      } catch (e) { clearTimeout(to); }
    }
    setApiState(false);
    throw new Error("Sin conexión con el directorio de emisoras");
  }
  function setApiState(ok) {
    $("#apiState").textContent = ok ? "Directorio: Radio Browser ✓" : "Directorio: sin conexión ✗";
  }
  const toCand = (r) => ({ uuid: r.stationuuid, name: (r.name || "").trim(), url: r.url_resolved || r.url, favicon: r.favicon || "", codec: r.codec || "", bitrate: r.bitrate || 0, hls: !!r.hls, country: r.countrycode || "", state: r.state || "", tags: r.tags || "", lastcheckok: r.lastcheckok == null ? true : !!r.lastcheckok });

  async function resolve(st, force = false) {
    const c = cache[st.id];
    if (!force && c && c.cands && c.cands.length && Date.now() - c.ts < CACHE_DAYS * 864e5) return c;
    const qs = Array.isArray(st.q) ? st.q : [st.q];
    const seen = new Map();
    for (const q of qs) {
      const p = new URLSearchParams({ name: q, hidebroken: "true", order: "clickcount", reverse: "true", limit: "40" });
      if (st.cc) p.set("countrycode", st.cc);
      try { (await api("/json/stations/search?" + p)).forEach((r) => seen.set(r.stationuuid, r)); } catch {}
    }
    let list = [...seen.values()].map(toCand).filter((r) => r.url && /^https?:/i.test(r.url));
    list = list.filter((r) => (st.must || []).every((t) => has(r.name, t)) && !(st.not || []).some((t) => has(r.name, t)));
    const score = (r) => (norm(r.name) === norm(st.name) ? 20 : 0) + (st.prefer || []).reduce((a, t) => a + (has(r.name + " " + r.state, t) ? 8 : 0), 0) + (r.url.startsWith("https") ? 1 : 0);
    list = list.map((r, i) => ({ r, k: score(r) - i * 0.15 })).sort((a, b) => b.k - a.k).map((x) => x.r).slice(0, 10);
    if (st.url) list.unshift({ uuid: "", name: st.name + " (directo)", url: st.url, favicon: "", codec: "", bitrate: 0, hls: false, direct: true });
    const prev = cache[st.id] || {};
    cache[st.id] = { ts: Date.now(), cands: list, sel: list.length && prev.sel != null && prev.sel < list.length ? prev.sel : 0, custom: prev.custom || "" };
    saveCache();
    return cache[st.id];
  }

  async function resolveAll(force = false) {
    const queue = CURATED.slice();
    const worker = async () => { while (queue.length) { const st = queue.shift(); try { await resolve(st, force); } catch {} refreshCard(st.id); } };
    await Promise.all([worker(), worker(), worker()]);
    render();
  }

  // ───────────── arte / iconos ─────────────
  function artFor(st, size) {
    const box = el("div", "art");
    const c = cache[st.id];
    const fav = st.favicon || (c && c.cands && (c.cands[c.sel || 0] || {}).favicon) || (c && c.cands && (c.cands.find((x) => x.favicon) || {}).favicon) || "";
    const initials = () => {
      box.innerHTML = "";
      const h = hue(st.name);
      box.style.background = `linear-gradient(135deg,hsl(${h} 85% 62%),hsl(${(h + 50) % 360} 80% 52%))`;
      box.textContent = st.name.replace(/[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "♪";
    };
    if (fav && /^https?:/i.test(fav)) {
      const img = el("img"); img.loading = "lazy"; img.referrerPolicy = "no-referrer"; img.alt = "";
      img.onerror = initials; img.src = fav; box.appendChild(img);
    } else initials();
    return box;
  }

  // ───────────── vistas ─────────────
  function navItems() {
    return [
      { id: "fav", name: "Favoritas", icon: "★", count: favs.length },
      ...window.SR_GROUPS.map((g) => ({ id: g.id, name: g.name, icon: g.icon, count: groupList(g.id).length })),
      { id: "search", name: "Buscar en el mundo", icon: "🔎" },
    ];
  }
  function renderNav() {
    const nav = $("#nav"); nav.innerHTML = "";
    for (const it of navItems()) {
      const b = el("button", view === it.id ? "on" : "");
      b.append(el("span", "ico", it.icon), el("span", "lbl", it.name));
      if (it.count != null) b.append(el("span", "count", String(it.count)));
      b.onclick = () => { view = it.id; store.set("view", view); $("#filter").value = ""; render(); if (view === "search") $("#q").focus(); };
      nav.appendChild(b);
    }
  }

  function visibleList() {
    let list;
    if (view === "fav") list = favs.map(getStation).filter(Boolean);
    else if (view === "search") list = searchResults;
    else list = groupList(view);
    const f = norm($("#filter").value);
    if (f) list = list.filter((s) => norm(s.name + " " + (s.tag || "")).includes(f));
    return list;
  }

  function subtitle(st) {
    const c = cache[st.id];
    const h = health[st.id];
    if (st.own && !(h && !h.ok)) return "Añadida por ti";
    if (h && !h.ok) return "⚠ Caída ahora · " + new Date(h.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    if (c && c.custom) return (st.tag ? st.tag + " · " : "") + "URL propia";
    const cand = c && c.cands && c.cands[c.sel || 0];
    const parts = [];
    if (st.tag) parts.push(st.tag);
    if (cand) { if (cand.codec) parts.push(cand.codec + (cand.bitrate ? " " + cand.bitrate + "k" : "")); }
    else if (!st.url && byId[st.id]) parts.push(c ? "sin fuente" : "buscando…");
    return parts.join(" · ");
  }

  function card(st) {
    const d = el("div", "card"); d.dataset.id = st.id;
    if (current && current.id === st.id) d.classList.add("playing");
    const c = cache[st.id];
    const h = health[st.id];
    if ((byId[st.id] && c && !c.custom && !(c.cands || []).length) || (h && !h.ok)) d.classList.add("down");
    if (h && h.ok) d.classList.add("up");
    if ($("#hideDown").checked && h && !h.ok && view !== "search") d.classList.add("hidden");
    const t = el("div", "t"); t.append(el("div", "n", st.name), el("div", "s", subtitle(st)));
    const star = el("button", "star" + (favs.includes(st.id) ? " on" : ""), favs.includes(st.id) ? "★" : "☆");
    star.title = "Favorita";
    star.onclick = (e) => { e.stopPropagation(); toggleFav(st); };
    const dot = el("span", "dot"); dot.title = h ? (h.ok ? "Emitiendo" : "Caída en la última comprobación") : "Sin comprobar";
    d.append(artFor(st), t, star, dot);
    d.onclick = () => (current && current.id === st.id && playing ? stop() : play(st));
    d.oncontextmenu = (e) => { e.preventDefault(); openSources(st); };
    return d;
  }
  function refreshCard(id) {
    const old = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
    const st = getStation(id);
    if (old && st) old.replaceWith(card(st));
    if (current && current.id === id) updatePlayerArt();
  }

  function render() {
    renderNav();
    const titles = { fav: "Favoritas", search: "Buscar emisoras" };
    const g = window.SR_GROUPS.find((x) => x.id === view);
    $("#viewTitle").textContent = g ? g.name : titles[view] || "superRadio";
    $("#searchPanel").classList.toggle("hidden", view !== "search");
    $("#favTools").classList.toggle("hidden", view !== "fav");
    $("#hideDown").parentElement.classList.toggle("hidden", view === "search");
    const grid = $("#list"); grid.innerHTML = "";
    const list = visibleList();
    if (view === "fav") {
      // agrupa favoritas por bloque para que se lea mejor
      const groups = {};
      list.forEach((s) => { const k = s.g ? (window.SR_GROUPS.find((x) => x.id === s.g) || {}).name : "Añadidas"; (groups[k] = groups[k] || []).push(s); });
      const keys = Object.keys(groups);
      keys.forEach((k) => { if (keys.length > 1) grid.appendChild(el("div", "group-h", k)); groups[k].forEach((s) => grid.appendChild(card(s))); });
    } else {
      let sub = null;
      list.forEach((s) => { if (s.sub && s.sub !== sub) { sub = s.sub; grid.appendChild(el("div", "group-h", sub)); } grid.appendChild(card(s)); });
    }
    const empty = $("#empty");
    if (!list.length) {
      empty.textContent = view === "fav" ? "Aún no tienes favoritas. Pulsa ☆ en cualquier emisora para añadirla aquí."
        : view === "search" ? "Escribe un nombre o pulsa un género para buscar entre más de 50.000 emisoras."
        : "Nada coincide con el filtro.";
      empty.classList.remove("hidden");
    } else empty.classList.add("hidden");
  }

  function toggleFav(st) {
    const i = favs.indexOf(st.id);
    if (i >= 0) favs.splice(i, 1);
    else {
      favs.push(st.id);
      if (!byId[st.id] && !st.own) { extra[st.id] = st; store.set("extra", extra); }
      toast("Añadida a favoritas");
    }
    store.set("favs", favs);
    updateFavBtn(); render();
  }

  // ───────────── exportar / importar favoritas ─────────────
  function exportFavs() {
    const fuentes = {}, extras = {};
    favs.forEach((id) => {
      if (extra[id]) extras[id] = extra[id];
      const c = cache[id]; if (!c) return;
      // de las emisoras de la lista basta con la fuente elegida; de las añadidas desde Buscar se guarda también su URL
      fuentes[id] = { custom: c.custom || "", sel: c.sel || 0 };
      if (!byId[id]) fuentes[id].cands = c.cands;
    });
    const data = { app: "superRadio", formato: 1, fecha: new Date().toISOString(), favoritas: favs, extra: extras, fuentes, propias: mine };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "superRadio-favoritas.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`${favs.length} favoritas exportadas (carpeta Descargas)`);
  }
  async function importFavs(file) {
    try {
      const d = JSON.parse(await file.text());
      if (!d || d.app !== "superRadio" || !Array.isArray(d.favoritas)) throw new Error();
      Object.assign(extra, d.extra || {});
      (Array.isArray(d.propias) ? d.propias : []).forEach((m) => {
        if (!m || !m.id || !/^https?:/i.test(m.url || "") || mine.some((x) => x.id === m.id)) return;
        const st = { id: String(m.id), name: String(m.name || "Emisora"), url: String(m.url), g: window.SR_GROUPS.some((g) => g.id === m.g) ? m.g : "nacional", sub: MINE_SUB, tag: "Añadida por ti", own: true };
        mine.push(st); ensureMineCache(st);
      });
      saveMine();
      for (const [id, f] of Object.entries(d.fuentes || {})) {
        const c = cache[id] || { ts: 0, cands: [], sel: 0, custom: "" };
        if (Array.isArray(f.cands) && f.cands.length) { c.cands = f.cands; c.ts = c.ts || Date.now(); }
        if (f.custom) c.custom = f.custom;
        if (Number.isInteger(f.sel) && f.sel >= 0) c.sel = f.sel;
        cache[id] = c;
      }
      let added = 0;
      d.favoritas.forEach((id) => { if (getStation(id) && !favs.includes(id)) { favs.push(id); added++; } });
      store.set("extra", extra); store.set("favs", favs); saveCache();
      updateFavBtn(); render(); toast(added ? `${added} favoritas importadas` : "No había favoritas nuevas");
    } catch { toast("El archivo no es una exportación de superRadio"); }
  }

  // ───────────── búsqueda libre ─────────────
  async function search({ name, tag }) {
    const p = new URLSearchParams({ hidebroken: "true", order: "clickcount", reverse: "true", limit: "80" });
    if (name) p.set("name", name);
    if (tag) p.set("tag", tag);
    if ($("#onlyES").checked) p.set("countrycode", "ES");
    $("#empty").textContent = "Buscando…"; $("#empty").classList.remove("hidden"); $("#list").innerHTML = "";
    try {
      const res = await api("/json/stations/search?" + p);
      const seen = new Set();
      searchResults = res.map(toCand).filter((r) => r.url && /^https?:/i.test(r.url) && !seen.has(norm(r.name)) && seen.add(norm(r.name)))
        .map((r) => {
          const st = { id: "rb:" + r.uuid, name: r.name, tag: [r.country, (r.tags || "").split(",").slice(0, 2).join(", ")].filter(Boolean).join(" · "), favicon: r.favicon };
          if (!cache[st.id]) cache[st.id] = { ts: Date.now(), cands: [r], sel: 0, custom: "" };
          return st;
        });
      saveCache();
    } catch (e) { searchResults = []; toast(e.message); }
    render();
  }

  // ───────────── reproducción ─────────────
  function setState(txt, cls = "") { const p = $("#pState"); p.textContent = txt; p.className = "pstate " + cls; }
  function killSource() {
    if (hls) { try { hls.destroy(); } catch {} hls = null; }
    audio.removeAttribute("src"); audio.load();
  }
  function setPlayingUI(on) {
    playing = on;
    $("#playBtn").textContent = on ? "⏸" : "▶";
    $("#eq").classList.toggle("on", on);
    document.querySelectorAll(".card.playing").forEach((c) => c.classList.remove("playing"));
    if (current) { const c = document.querySelector(`.card[data-id="${CSS.escape(current.id)}"]`); if (c && (on || audio.src)) c.classList.add("playing"); }
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = on ? "playing" : "paused";
  }
  function updatePlayerArt() {
    if (!current) return;
    const a = $("#pArt"); const n = artFor(current); a.replaceWith(n); n.id = "pArt";
  }
  function updateFavBtn() {
    const b = $("#favBtn"); const on = current && favs.includes(current.id);
    b.textContent = on ? "★" : "☆"; b.classList.toggle("on", !!on);
  }

  function tryUrl(url, isHls, token) {
    return new Promise((resolveP) => {
      let done = false;
      const finish = (ok, why) => { if (done) return; done = true; clearTimeout(t); audio.removeEventListener("playing", onOk); audio.removeEventListener("error", onErr); resolveP({ ok, why }); };
      const onOk = () => finish(true);
      const onErr = () => finish(false, "error");
      killSource();
      const t = setTimeout(() => finish(false, "tiempo agotado"), 15000);
      audio.addEventListener("playing", onOk); audio.addEventListener("error", onErr);
      if (token !== playToken) return finish(false, "cancelado");
      const useHls = isHls || /\.m3u8(\?|$)/i.test(url);
      if (useHls && window.Hls && Hls.isSupported()) {
        hls = new Hls({ lowLatencyMode: false });
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) finish(false, "HLS"); });
        hls.loadSource(url); hls.attachMedia(audio);
      } else audio.src = url;
      audio.play().catch((e) => { if (e && e.name === "NotAllowedError") finish(false, "bloqueado"); });
    });
  }

  async function play(st) {
    const token = ++playToken;
    current = st; store.set("last", st.id);
    if (!byId[st.id] && !st.own && !extra[st.id]) { extra[st.id] = st; store.set("extra", extra); }
    $("#pName").textContent = st.name; updatePlayerArt(); updateFavBtn();
    setPlayingUI(false);
    setState("Buscando emisora…");
    if ("mediaSession" in navigator) {
      const c0 = cache[st.id]; const icon = st.favicon || (c0 && c0.cands && (c0.cands[0] || {}).favicon);
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: st.name, artist: "superRadio", artwork: icon ? [{ src: icon }] : [] }); } catch {}
    }
    let c;
    try { c = byId[st.id] ? await resolve(st) : cache[st.id]; } catch {}
    if (token !== playToken) return;
    const tries = [];
    if (c && c.custom) tries.push({ url: c.custom, hls: false, i: -1 });
    if (c && c.cands) { const n = c.cands.length; for (let k = 0; k < n; k++) { const i = ((c.sel || 0) + k) % n; tries.push({ ...c.cands[i], i }); } }
    if (!tries.length) { setState("No se encontró la emisora. Pulsa ⇄ para elegir fuente o pegar una URL.", "err"); return; }
    for (let k = 0; k < tries.length; k++) {
      const tr = tries[k];
      setState(k === 0 ? "Conectando…" : `Probando fuente alternativa ${k + 1}/${tries.length}…`);
      const r = await tryUrl(tr.url, tr.hls, token);
      if (token !== playToken) return;
      if (r.ok) {
        if (!health[st.id] || !health[st.id].ok) setHealth(st.id, true);
        if (tr.i >= 0 && c.sel !== tr.i) { c.sel = tr.i; saveCache(); refreshCard(st.id); }
        setPlayingUI(true);
        const info = [tr.codec, tr.bitrate ? tr.bitrate + " kbps" : ""].filter(Boolean).join(" · ");
        setState("● En directo" + (info ? " · " + info : ""), "live");
        if (tr.uuid) api("/json/url/" + tr.uuid).catch(() => {}); // cuenta la escucha (cortesía con el directorio)
        return;
      }
      if (r.why === "bloqueado") { setState("Pulsa ▶ para empezar a escuchar", ""); return; }
    }
    killSource(); setPlayingUI(false);
    setHealth(st.id, false);
    setState("No disponible ahora mismo. Prueba ⇄ para cambiar de fuente.", "err");
  }

  function stop() {
    playToken++; killSource(); setPlayingUI(false);
    if (current) setState("En pausa");
  }
  function toggle() { if (!current) { const l = visibleList(); if (l.length) play(l[0]); return; } playing ? stop() : play(current); }
  function step(dir) {
    let l = visibleList();
    if (!current) { if (l.length) play(l[0]); return; }
    let i = l.findIndex((s) => s.id === current.id);
    if (i < 0) { l = current.g ? groupList(current.g) : l; i = l.findIndex((s) => s.id === current.id); }
    if (!l.length) return;
    play(l[(i + dir + l.length) % l.length]);
  }

  audio.addEventListener("waiting", () => { if (playing) setState("Cargando…"); });
  audio.addEventListener("stalled", () => { if (playing) setState("Conexión lenta…"); });
  audio.addEventListener("playing", () => { if (playing) { const c = cache[current.id]; const cand = c && c.cands && c.cands[c.sel || 0]; setState("● En directo" + (cand && cand.codec ? " · " + cand.codec + (cand.bitrate ? " " + cand.bitrate + " kbps" : "") : ""), "live"); } });
  audio.addEventListener("error", () => { if (playing && current) { toast("Se cortó la señal, reconectando…"); const st = current; setTimeout(() => { if (current === st) play(st); }, 1500); } });

  // ───────────── fuentes (diálogo) ─────────────
  async function openSources(st) {
    if (st.own) return openAdd(st);
    const dlg = $("#srcDlg"); $("#srcName").textContent = st.name;
    const box = $("#srcList"); box.innerHTML = "<div class='hint'>Buscando…</div>";
    $("#srcCustom").value = (cache[st.id] || {}).custom || "";
    dlg.showModal();
    let c;
    try { c = byId[st.id] ? await resolve(st, true) : cache[st.id]; } catch {}
    box.innerHTML = "";
    if (!c || !c.cands || !c.cands.length) { box.appendChild(el("div", "hint", "No hay coincidencias en el directorio. Pega abajo la URL del stream si la conoces.")); }
    else c.cands.forEach((cand, i) => {
      const b = el("button", "src" + (!c.custom && i === (c.sel || 0) ? " cur" : "")); b.type = "button";
      const t = el("div"); t.append(el("div", "n", cand.name + (cand.state ? " — " + cand.state : "")), el("div", "s", [cand.codec, cand.bitrate ? cand.bitrate + " kbps" : "", cand.url].filter(Boolean).join(" · ")));
      b.append(artFor({ id: "x", name: cand.name, favicon: cand.favicon }), t);
      b.querySelector(".art").style.cssText += "width:36px;height:36px;flex:none";
      b.onclick = () => { c.sel = i; c.custom = ""; saveCache(); dlg.close(); refreshCard(st.id); play(st); };
      box.appendChild(b);
    });
    $("#srcUseCustom").onclick = (e) => {
      const u = $("#srcCustom").value.trim();
      if (!/^https?:\/\//i.test(u)) { e.preventDefault(); toast("La URL debe empezar por http:// o https://"); return; }
      cache[st.id] = cache[st.id] || { ts: Date.now(), cands: [], sel: 0 };
      cache[st.id].custom = u; saveCache(); refreshCard(st.id); play(st);
    };
  }

  // ───────────── añadir / editar emisora propia ─────────────
  let editing = null;
  function openAdd(st = null) {
    editing = st;
    $("#addTitle").textContent = st ? "Editar emisora" : "Añadir emisora";
    $("#addName").value = st ? st.name : "";
    $("#addUrl").value = st ? st.url : "";
    $("#addCat").value = st ? st.g : (window.SR_GROUPS.some((g) => g.id === view) ? view : "nacional");
    $("#addFav").checked = st ? favs.includes(st.id) : true;
    $("#addFavRow").classList.toggle("hidden", !!st);
    $("#addDel").classList.toggle("hidden", !st);
    $("#addMsg").textContent = "";
    $("#addDlg").showModal();
    setTimeout(() => (st ? $("#addUrl") : $("#addName")).focus(), 50);
  }
  function readAdd() {
    const name = $("#addName").value.trim(), url = $("#addUrl").value.trim();
    if (!name) { $("#addMsg").textContent = "Escribe un nombre."; return null; }
    if (!/^https?:\/\/\S+$/i.test(url)) { $("#addMsg").textContent = "La URL debe empezar por http:// o https://"; return null; }
    if (/\.(pls|m3u|asx)(\?|$)/i.test(url)) $("#addMsg").textContent = "Ojo: parece una lista (.pls/.m3u), no el stream. Si no suena, abre ese archivo y copia la dirección que trae dentro.";
    return { name, url, g: $("#addCat").value };
  }
  $("#addTest").onclick = async () => {
    const v = readAdd(); if (!v) return;
    $("#addMsg").textContent = "Probando…";
    const ok = await probe({ name: v.name, url: v.url, hls: /\.m3u8(\?|$)/i.test(v.url) });
    $("#addMsg").textContent = ok ? "✓ Responde: la emisora está emitiendo." : "✗ No responde. Revisa la URL (o la emisora está caída ahora mismo).";
  };
  $("#addSave").onclick = (e) => {
    e.preventDefault();
    const v = readAdd(); if (!v) return;
    let st;
    if (editing) { st = editing; Object.assign(st, v); }
    else {
      st = { id: "my:" + Date.now().toString(36), ...v, sub: MINE_SUB, tag: "Añadida por ti", own: true };
      mine.push(st);
      if ($("#addFav").checked && !favs.includes(st.id)) { favs.push(st.id); store.set("favs", favs); }
    }
    saveMine(); ensureMineCache(st); saveCache(); delete health[st.id]; saveHealth();
    $("#addDlg").close();
    view = st.g; store.set("view", view); render();
    toast(editing ? "Emisora actualizada" : "Emisora añadida");
    if (editing && current && current.id === st.id) play(st); else checkStation(st, true);
  };
  $("#addDel").onclick = (e) => {
    e.preventDefault();
    if (!editing) return;
    const id = editing.id;
    if ($("#addDel").dataset.sure !== id) { $("#addDel").dataset.sure = id; $("#addDel").textContent = "¿Seguro? Pulsa otra vez"; return; }
    mine = mine.filter((m) => m.id !== id); saveMine();
    favs = favs.filter((f) => f !== id); store.set("favs", favs);
    delete cache[id]; saveCache(); delete health[id]; saveHealth();
    if (current && current.id === id) { stop(); current = null; $("#pName").textContent = "Elige una emisora"; setState("—"); }
    $("#addDel").dataset.sure = ""; $("#addDel").textContent = "Eliminar";
    $("#addDlg").close(); render(); updateHealthState(); toast("Emisora eliminada");
  };
  $("#addDlg").addEventListener("close", () => { $("#addDel").dataset.sure = ""; $("#addDel").textContent = "Eliminar"; });
  $("#addBtn").onclick = () => openAdd();

  // ───────────── volumen, temporizador, teclado ─────────────
  const vol = $("#vol");
  vol.value = store.get("vol", 80);
  let muted = store.get("muted", false);
  const applyVol = () => { audio.volume = Math.pow(vol.value / 100, 2); audio.muted = muted; $("#muteBtn").textContent = muted || vol.value == 0 ? "🔇" : vol.value < 50 ? "🔉" : "🔊"; store.set("vol", +vol.value); store.set("muted", muted); };
  vol.oninput = () => { muted = false; applyVol(); };
  $("#muteBtn").onclick = () => { muted = !muted; applyVol(); };
  applyVol();

  let sleepT = null;
  $("#sleep").onchange = (e) => {
    clearTimeout(sleepT); const m = +e.target.value;
    if (m) { sleepT = setTimeout(() => { stop(); $("#sleep").value = "0"; toast("Temporizador: radio apagada"); }, m * 60000); toast(`Se apagará en ${m} minutos`); }
  };

  $("#playBtn").onclick = toggle;
  $("#nextBtn").onclick = () => step(1);
  $("#prevBtn").onclick = () => step(-1);
  $("#favBtn").onclick = () => current && toggleFav(current);
  $("#srcBtn").onclick = () => current ? openSources(current) : toast("Primero elige una emisora");
  $("#filter").oninput = render;
  $("#exportBtn").onclick = exportFavs;
  $("#importBtn").onclick = () => $("#importFile").click();
  $("#importFile").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importFavs(f); };
  $("#checkBtn").onclick = () => { toast("Comprobando todas las emisoras…"); checkAll(true); };
  $("#hideDown").checked = store.get("hideDown", false);
  $("#hideDown").onchange = () => { store.set("hideDown", $("#hideDown").checked); render(); };
  $("#refreshBtn").onclick = async () => { toast("Actualizando emisoras…"); await resolveAll(true); toast("Emisoras actualizadas"); };
  $("#doSearch").onclick = () => { const q = $("#q").value.trim(); if (q) { document.querySelectorAll(".chip.on").forEach((c) => c.classList.remove("on")); search({ name: q }); } };
  $("#q").onkeydown = (e) => { if (e.key === "Enter") $("#doSearch").click(); };
  const chips = $("#genres");
  window.SR_GENRES.forEach((g) => {
    const c = el("button", "chip", g);
    c.onclick = () => { document.querySelectorAll(".chip.on").forEach((x) => x.classList.remove("on")); c.classList.add("on"); search({ tag: g }); };
    chips.appendChild(c);
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea") || $("#srcDlg").open || $("#addDlg").open) return;
    if (e.code === "Space") { e.preventDefault(); toggle(); }
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowUp") { vol.value = Math.min(100, +vol.value + 5); muted = false; applyVol(); }
    else if (e.key === "ArrowDown") { vol.value = Math.max(0, +vol.value - 5); applyVol(); }
    else if (e.key.toLowerCase() === "m") { muted = !muted; applyVol(); }
    else if (e.ctrlKey && e.key.toLowerCase() === "f") { e.preventDefault(); view = "search"; render(); $("#q").focus(); }
  });

  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler("play", () => current && play(current));
      ms.setActionHandler("pause", stop);
      ms.setActionHandler("stop", stop);
      ms.setActionHandler("nexttrack", () => step(1));
      ms.setActionHandler("previoustrack", () => step(-1));
    } catch {}
  }

  // ───────────── arranque ─────────────
  if (!navItems().some((n) => n.id === view)) view = "fav";
  render();
  const last = getStation(store.get("last", ""));
  if (last) { current = last; $("#pName").textContent = last.name; updatePlayerArt(); updateFavBtn(); setState("Pulsa ▶ para escuchar"); }
  updateHealthState();
  resolveAll(false).then(() => checkAll(false));
  setInterval(() => checkAll(false), HEALTH_MIN * 60000);

  window.superRadio = { play, stop, resolve, cache: () => cache }; // para depurar desde la consola
})();
