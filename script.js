/* Code Studio — script.js */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const KEY = "codestudio_v1", LH = 21, PT = 10;
  const root = document.documentElement;

  /* ---------- default files ---------- */
  const DEF = [
    ["index.html", '<!DOCTYPE html>\n<html lang="uz">\n<head>\n  <meta charset="utf-8">\n  <title>Salom</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Salom, Code Studio!</h1>\n  <button id="btn">Bosing</button>\n  <p id="out"></p>\n  <script src="script.js"><\/script>\n</body>\n</html>\n'],
    ["style.css", "body {\n  font-family: system-ui;\n  text-align: center;\n  padding: 40px;\n  background: #f0fdf4;\n}\n\nh1 { color: #14a44d; }\n\nbutton {\n  padding: 10px 20px;\n  border: 0;\n  border-radius: 8px;\n  background: #14a44d;\n  color: #fff;\n  cursor: pointer;\n}\n"],
    ["script.js", '// Tugma bosilganda hisoblagich\nlet n = 0;\ndocument.querySelector("#btn").addEventListener("click", () => {\n  n++;\n  document.querySelector("#out").textContent = "Bosildi: " + n;\n});\n']
  ];

  /* ---------- state ---------- */
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.files) || !S.files.length) {
    S = { files: DEF.map((f) => ({ name: f[0], content: f[1], saved: f[1] })), open: ["index.html"], active: "index.html", theme: "dark" };
  }
  S.open = (S.open || []).filter((n) => S.files.some((f) => f.name === n));
  if (!S.open.includes(S.active)) S.active = S.open[0] || null;
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const cur = () => S.files.find((f) => f.name === S.active);
  const ext = (n) => (n.split(".").pop() || "").toLowerCase();
  const LANG = { html: "HTML", htm: "HTML", css: "CSS", js: "JavaScript", json: "JSON", md: "Markdown", txt: "Text" };
  const BADGE = { html: ["#e44d26", "H"], htm: ["#e44d26", "H"], css: ["#42a5f5", "#"], js: ["#f1e05a", "JS"], json: ["#cbcb41", "{}"], md: ["#519aba", "M"] };

  /* ---------- helpers ---------- */
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function badge(n) { const b = BADGE[ext(n)] || ["#9a9a9a", "•"]; return '<i class="bd" style="color:' + b[0] + '">' + esc(b[1]) + "</i>"; }
  let tt;
  function toast(m) { const T = $("#toast"); T.textContent = m; T.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => T.classList.remove("on"), 2200); }

  /* ---------- syntax highlighting ---------- */
  const sp = (c, t) => '<span class="' + c + '">' + esc(t) + "</span>";
  function tok(code, re, fn) {
    let out = "", last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(code))) {
      if (m[0] === "") { re.lastIndex++; continue; }
      out += esc(code.slice(last, m.index)) + fn(m);
      last = m.index + m[0].length;
    }
    return out + esc(code.slice(last));
  }
  const RE_JS = /(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|(?<![\w$])(\d+\.?\d*)\b|\b(const|let|var|function|return|if|else|for|while|do|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|switch|case|break|continue|typeof|instanceof|in|of|this|null|undefined|true|false)\b|([A-Za-z_$][\w$]*)(?=\()/g;
  const RE_CSS = /(\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*')|(#[0-9a-fA-F]{3,8}\b|(?<![\w#-])-?\d*\.?\d+(?:px|em|rem|%|vh|vw|ms|s|deg|fr)?)|(@[\w-]+)|(\.[A-Za-z_][\w-]*)|([\w-]+)(?=\s*:)/g;
  const RE_HTML = /(<!--[\s\S]*?-->)|(<!?\/?)([\w-]+)((?:\s+[^\s=<>\/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)(\s*\/?>)/g;
  const RE_ATTR = /("[^"]*"|'[^']*')|([^\s="']+)(?==)/g;
  function highlight(code, e) {
    if (e === "js" || e === "json") return tok(code, RE_JS, (m) => m[1] ? sp("c", m[0]) : m[2] ? sp("s", m[0]) : m[3] ? sp("n", m[0]) : m[4] ? sp("k", m[0]) : sp("f", m[0]));
    if (e === "css") return tok(code, RE_CSS, (m) => m[1] ? sp("c", m[0]) : m[2] ? sp("s", m[0]) : m[3] ? sp("n", m[0]) : m[4] ? sp("at", m[0]) : m[5] ? sp("cls", m[0]) : sp("pr", m[0]));
    if (e === "html" || e === "htm") return tok(code, RE_HTML, (m) => m[1] ? sp("c", m[0]) : sp("pu", m[2]) + sp("t", m[3]) + tok(m[4], RE_ATTR, (x) => x[1] ? sp("s", x[0]) : sp("a", x[0])) + sp("pu", m[5]));
    return esc(code);
  }

  /* ---------- editor ---------- */
  const ta = $("#ta"), hl = $("#hl"), gut = $("#gut"), cl = $("#cl");
  function paint() {
    const f = cur();
    $("#editor").classList.toggle("hide", !f);
    $("#welcome").classList.toggle("hide", !!f);
    if (!f) return;
    hl.innerHTML = highlight(f.content, ext(f.name)) + "\n";
    const n = f.content.split("\n").length;
    let g = "";
    for (let i = 1; i <= n; i++) g += i + "\n";
    gut.textContent = g;
  }
  function sync() { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; caret(); }
  function caret() {
    if (!cur()) return;
    const p = ta.selectionStart, b = ta.value.slice(0, p), ln = b.split("\n").length, col = p - b.lastIndexOf("\n");
    $("#pos").textContent = "Ln " + ln + ", Col " + col;
    cl.style.top = (PT + (ln - 1) * LH - ta.scrollTop) + "px";
  }
  function ins(t) {
    ta.focus();
    const ok = t === "" ? document.execCommand("delete") : document.execCommand("insertText", false, t);
    if (!ok) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
  }
  function goTo(line) {
    const lines = ta.value.split("\n");
    const pos = lines.slice(0, Math.max(0, line - 1)).join("\n").length + (line > 1 ? 1 : 0);
    ta.focus(); ta.setSelectionRange(pos, pos);
    ta.scrollTop = Math.max(0, (line - 4) * LH);
    sync();
  }
  let saveT, prevT;
  ta.addEventListener("input", () => {
    const f = cur(); if (!f) return;
    f.content = ta.value;
    paint(); renderTabs(); renderFiles(); sync();
    clearTimeout(saveT); saveT = setTimeout(persist, 300);
    clearTimeout(prevT); prevT = setTimeout(() => { if (!$("#preview").classList.contains("hide")) runPrev(); }, 600);
  });
  ta.addEventListener("scroll", sync);
  ["keyup", "click", "focus"].forEach((ev) => ta.addEventListener(ev, caret));
  const PAIR = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
  ta.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd, k = e.key;
    if (k === "Tab") {
      e.preventDefault();
      if (e.shiftKey || (s !== en && v.slice(s, en).includes("\n"))) {
        const a = v.lastIndexOf("\n", s - 1) + 1, blk = v.slice(a, en);
        const nb = e.shiftKey ? blk.replace(/^ {1,2}/gm, "") : blk.replace(/^/gm, "  ");
        ta.setSelectionRange(a, en); ins(nb); ta.setSelectionRange(a, a + nb.length);
      } else ins("  ");
      return;
    }
    if (k === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const ls = v.lastIndexOf("\n", s - 1) + 1, ind = (v.slice(ls, s).match(/^[ \t]*/) || [""])[0], p = v[s - 1], n = v[en];
      if (p && n && "{[(".includes(p) && "{[(".indexOf(p) === "}])".indexOf(n)) {
        ins("\n" + ind + "  \n" + ind);
        const q = s + 1 + ind.length + 2; ta.setSelectionRange(q, q);
      } else ins("\n" + ind + (p && "{[(".includes(p) ? "  " : ""));
      return;
    }
    if (k.length === 1 && ")]}\"'`".includes(k) && s === en && v[s] === k) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
    if (PAIR[k]) {
      if (/["'`]/.test(k) && s === en && /\w/.test(v[s - 1] || "")) return;
      e.preventDefault();
      if (s !== en) { const t = v.slice(s, en); ins(k + t + PAIR[k]); ta.setSelectionRange(s + 1, s + 1 + t.length); }
      else { ins(k + PAIR[k]); ta.setSelectionRange(s + 1, s + 1); }
      return;
    }
    if (k === "Backspace" && s === en && s > 0 && PAIR[v[s - 1]] === v[s]) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); ins(""); }
  });

  /* ---------- files & tabs ---------- */
  function all() {
    renderTabs(); renderFiles();
    const f = cur();
    $("#lang").textContent = f ? (LANG[ext(f.name)] || "Text") : "";
    $("#title").textContent = (f ? f.name + " — " : "") + "Code Studio";
    document.title = $("#title").textContent;
    if (!f) $("#pos").textContent = "";
  }
  function renderTabs() {
    const t = $("#tabs"); t.innerHTML = "";
    S.open.forEach((n) => {
      const f = S.files.find((x) => x.name === n);
      const d = el("div", "tab" + (n === S.active ? " on" : ""));
      d.setAttribute("role", "tab");
      d.innerHTML = badge(n) + "<span>" + esc(n) + "</span>";
      const x = el("button", "x", f.content !== f.saved ? "●" : "×");
      x.type = "button"; x.title = "Yopish"; x.setAttribute("aria-label", "Yopish");
      x.onclick = (e) => { e.stopPropagation(); closeTab(n); };
      d.append(x); d.onclick = () => openFile(n); t.append(d);
    });
  }
  function renderFiles() {
    const u = $("#files"); u.innerHTML = "";
    S.files.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach((f) => {
      const r = el("li", "row" + (f.name === S.active ? " on" : ""));
      r.innerHTML = badge(f.name) + '<span class="nm">' + esc(f.name) + (f.content !== f.saved ? " ●" : "") + "</span>";
      const ac = el("span", "ac");
      const rn = el("button", null, "✎"); rn.type = "button"; rn.title = "Nomini o‘zgartirish";
      rn.onclick = (e) => { e.stopPropagation(); renameFile(f.name); };
      const dl = el("button", null, "🗑"); dl.type = "button"; dl.title = "O‘chirish";
      dl.onclick = (e) => { e.stopPropagation(); deleteFile(f.name); };
      ac.append(rn, dl); r.append(ac); r.onclick = () => openFile(f.name); u.append(r);
    });
  }
  function openFile(n, line) {
    const f = S.files.find((x) => x.name === n); if (!f) return;
    if (!S.open.includes(n)) S.open.push(n);
    S.active = n; ta.value = f.content; ta.scrollTop = 0; ta.scrollLeft = 0;
    paint(); all(); sync(); persist();
    if (line) goTo(line); else ta.focus();
  }
  function closeTab(n) {
    const i = S.open.indexOf(n); if (i < 0) return;
    S.open.splice(i, 1);
    if (S.active === n) S.active = S.open[Math.min(i, S.open.length - 1)] || null;
    const f = cur(); ta.value = f ? f.content : "";
    paint(); all(); sync(); persist();
  }
  function validName(n, old) { return /^[\w.\-]+$/.test(n) && (n === old || !S.files.some((f) => f.name === n)); }
  function newFile() {
    const n = (prompt("Fayl nomi (masalan: app.js):") || "").trim(); if (!n) return;
    if (!validName(n)) { toast("Nom noto‘g‘ri yoki band"); return; }
    S.files.push({ name: n, content: "", saved: "" }); openFile(n);
  }
  function renameFile(old) {
    const n = (prompt("Yangi nom:", old) || "").trim(); if (!n || n === old) return;
    if (!validName(n, old)) { toast("Nom noto‘g‘ri yoki band"); return; }
    S.files.find((f) => f.name === old).name = n;
    S.open = S.open.map((x) => (x === old ? n : x));
    if (S.active === old) S.active = n;
    all(); paint(); persist();
  }
  function deleteFile(n) {
    if (!confirm(n + " o‘chirilsinmi?")) return;
    S.files = S.files.filter((f) => f.name !== n);
    closeTab(n); all(); persist();
  }
  function save() { const f = cur(); if (!f) return; f.saved = f.content; persist(); all(); if (!$("#preview").classList.contains("hide")) runPrev(); toast("Saqlandi: " + f.name); }
  function saveAll() { S.files.forEach((f) => { f.saved = f.content; }); persist(); all(); toast("Hammasi saqlandi"); }
  function download() {
    const f = cur(); if (!f) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([f.content], { type: "text/plain" }));
    a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- sidebar & search ---------- */
  function showView(v) {
    $("#side").classList.remove("hide");
    $("#vfiles").classList.toggle("hide", v !== "files");
    $("#vsearch").classList.toggle("hide", v !== "search");
    document.querySelectorAll("#act [data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    if (v === "search") $("#sq").focus();
  }
  function toggleSide() { $("#side").classList.toggle("hide"); }
  document.querySelectorAll("#act [data-v]").forEach((b) => b.addEventListener("click", () => {
    const on = b.classList.contains("on") && !$("#side").classList.contains("hide");
    if (on) toggleSide(); else showView(b.dataset.v);
  }));
  $("#sq").addEventListener("input", () => {
    const q = $("#sq").value.toLowerCase(), r = $("#res"); r.innerHTML = ""; if (!q) return;
    let c = 0;
    S.files.forEach((f) => f.content.split("\n").forEach((l, i) => {
      if (c < 200 && l.toLowerCase().includes(q)) {
        c++; const li = el("li", "hit");
        li.innerHTML = "<b>" + esc(f.name) + ":" + (i + 1) + "</b> " + esc(l.trim().slice(0, 80));
        li.onclick = () => openFile(f.name, i + 1); r.append(li);
      }
    }));
    if (!c) r.append(el("li", "hint", "Natija topilmadi"));
  });

  /* ---------- preview ---------- */
  const fr = $("#frame");
  function build() {
    const idx = S.files.find((f) => f.name === "index.html") || S.files.find((f) => /\.html?$/.test(f.name));
    if (!idx) return "<p style='font:14px sans-serif;padding:16px'>HTML fayl topilmadi.</p>";
    const get = (p) => S.files.find((x) => x.name === p.replace(/^\.?\//, ""));
    return idx.content
      .replace(/<link[^>]*href=["']([^"']+)["'][^>]*>/gi, (m, p) => { const f = get(p); return f && /\.css$/i.test(p) ? "<style>" + f.content + "</style>" : m; })
      .replace(/<script([^>]*)src=["']([^"']+)["']([^>]*)><\/script>/gi, (m, a, p) => { const f = get(p); return f ? "<script>" + f.content.replace(/<\/script/gi, "<\\/script") + "<\/script>" : m; });
  }
  function runPrev() { fr.srcdoc = build(); }
  function togglePrev() { $("#preview").classList.toggle("hide"); if (!$("#preview").classList.contains("hide")) runPrev(); }
  $("#run").addEventListener("click", togglePrev);
  $("#pvr").addEventListener("click", runPrev);
  $("#pvx").addEventListener("click", togglePrev);

  /* ---------- theme ---------- */
  function applyTheme() { root.setAttribute("data-theme", S.theme === "light" ? "light" : "dark"); }
  function theme() { S.theme = S.theme === "light" ? "dark" : "light"; applyTheme(); persist(); }
  $("#thm").addEventListener("click", theme);

  /* ---------- command palette ---------- */
  const pal = $("#pal"), pi = $("#pi"), pl = $("#pl");
  let pItems = [], pShow = [], pSel = 0;
  function openPal(items, ph) { pItems = items; pi.value = ""; pi.placeholder = ph; pal.classList.remove("hide"); pf(); pi.focus(); }
  function closePal() { if (pal.classList.contains("hide")) return; pal.classList.add("hide"); if (cur()) ta.focus(); }
  function pf() { const q = pi.value.toLowerCase(); pShow = pItems.filter((i) => i.t.toLowerCase().includes(q)); pSel = 0; pd(); }
  function pd() {
    pl.innerHTML = "";
    pShow.forEach((it, i) => {
      const li = el("li", i === pSel ? "on" : ""); li.innerHTML = "<span>" + esc(it.t) + "</span><kbd>" + esc(it.k || "") + "</kbd>";
      li.onclick = () => runItem(i); pl.append(li);
    });
    if (!pShow.length) pl.append(el("li", "hint", "Hech narsa topilmadi"));
    const o = pl.querySelector(".on"); if (o) o.scrollIntoView({ block: "nearest" });
  }
  function runItem(i) { const it = pShow[i]; if (!it) return; closePal(); setTimeout(it.run, 0); }
  pi.addEventListener("input", pf);
  pi.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); pSel = Math.min(pSel + 1, pShow.length - 1); pd(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); pSel = Math.max(pSel - 1, 0); pd(); }
    else if (e.key === "Enter") { e.preventDefault(); runItem(pSel); }
  });
  pal.addEventListener("mousedown", (e) => { if (e.target === pal) closePal(); });
  function filePalette() { openPal(S.files.map((f) => ({ t: f.name, run: () => openFile(f.name) })), "Faylga o‘tish…"); }
  function cmdPalette() {
    openPal([
      { t: "Fayl: Yangi fayl", run: newFile },
      { t: "Fayl: Saqlash", k: "Ctrl+S", run: save },
      { t: "Fayl: Hammasini saqlash", k: "Ctrl+Shift+S", run: saveAll },
      { t: "Fayl: Yuklab olish", run: download },
      { t: "Fayl: Nomini o‘zgartirish", run: () => S.active && renameFile(S.active) },
      { t: "Fayl: O‘chirish", run: () => S.active && deleteFile(S.active) },
      { t: "Tab: Yopish", run: () => S.active && closeTab(S.active) },
      { t: "Faylga o‘tish", k: "Ctrl+P", run: filePalette },
      { t: "Qatorga o‘tish", run: () => { const n = parseInt(prompt("Qator raqami:"), 10); if (n > 0 && cur()) goTo(n); } },
      { t: "Ko‘rinish: Preview", run: togglePrev },
      { t: "Ko‘rinish: Sidebar", k: "Ctrl+B", run: toggleSide },
      { t: "Ko‘rinish: Mavzuni almashtirish", run: theme },
      { t: "Qidiruv", k: "Ctrl+Shift+F", run: () => showView("search") },
      { t: "Boshlang‘ich holatga qaytarish", run: () => { if (confirm("Barcha fayllar o‘chib, boshlang‘ich holat tiklanadi. Davom etasizmi?")) { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } location.reload(); } } }
    ], "Buyruqni yozing…");
  }
  $("#cmd").addEventListener("click", cmdPalette);
  $("#nf").addEventListener("click", newFile);
  $("#dl").addEventListener("click", download);

  /* ---------- global keys ---------- */
  document.addEventListener("keydown", (e) => {
    const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (m && k === "s") { e.preventDefault(); e.shiftKey ? saveAll() : save(); }
    else if ((m && e.shiftKey && k === "p") || k === "f1") { e.preventDefault(); cmdPalette(); }
    else if (m && !e.shiftKey && k === "p") { e.preventDefault(); filePalette(); }
    else if (m && !e.shiftKey && k === "b") { e.preventDefault(); toggleSide(); }
    else if (m && e.shiftKey && k === "f") { e.preventDefault(); showView("search"); }
    else if (m && e.shiftKey && k === "e") { e.preventDefault(); showView("files"); }
    else if (e.key === "Escape") closePal();
  });
  window.addEventListener("beforeunload", persist);

  /* ---------- init ---------- */
  applyTheme();
  if (window.innerWidth < 700) $("#side").classList.add("hide");
  const f0 = cur(); ta.value = f0 ? f0.content : "";
  paint(); all(); sync();
})();