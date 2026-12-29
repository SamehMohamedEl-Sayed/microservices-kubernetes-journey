/* Microservices & Kubernetes guide: router, markdown renderer, progress tracking, checkpoints, search.
   Data: window.PLAN (guide/plan.js) + window.GUIDE_DOCS (guide/content.js, generated). No server needed. */
(function () {
  "use strict";
  const PLAN = window.PLAN;
  const DOCS = (window.GUIDE_DOCS && window.GUIDE_DOCS.docs) || {};
  const BUILT = (window.GUIDE_DOCS && window.GUIDE_DOCS.built) || "never";
  const KEY = "mk-guide-v1";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const weekPath = n => `weeks/week-${pad(n)}/README.md`;
  const phaseColor = w => PLAN.phases[w.phase].color;

  /* ---------------- state ---------------- */
  const blank = () => ({ topics: {}, labs: {}, checks: {}, quiz: {}, notes: {}, theme: "dark", planVersion: PLAN.version });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

  /* ---------------- dates ---------------- */
  const startDate = new Date(PLAN.start + "T00:00:00");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayIndex = Math.floor((today - startDate) / 86400000);           // 0 = Mon Dec 14
  const currentWeek = dayIndex < 0 ? 0 : Math.min(PLAN.weeksTotal, Math.floor(dayIndex / 7) + 1);

  /* ---------------- progress math ---------------- */
  function quizScore(n) {
    const qs = PLAN.quizzes[n] || [], ans = (S.quiz[n] || {});
    const answered = qs.filter((_, i) => ans[i] !== undefined).length;
    const right = qs.filter((q, i) => ans[i] === q.a).length;
    return { total: qs.length, answered, right, pct: qs.length ? Math.round(100 * right / qs.length) : 0 };
  }
  function weekProgress(w) {
    const t = w.topics.filter((_, i) => S.topics[`${w.n}:${i}`]).length;
    const l = w.labs.filter((_, i) => S.labs[`${w.n}:${i}`]).length;
    const q = quizScore(w.n), qDone = q.answered === q.total && q.pct >= 80 ? 1 : 0;
    const total = w.topics.length + w.labs.length + 1;
    return { t, l, qDone, pct: Math.round(100 * (t + l + qDone) / total) };
  }
  function overall() {
    const ws = PLAN.weeks.map(weekProgress);
    const labs = PLAN.weeks.reduce((a, w) => a + w.labs.length, 0);
    const labsDone = ws.reduce((a, p) => a + p.l, 0);
    const quizzes = PLAN.weeks.map(w => quizScore(w.n)).filter(q => q.answered === q.total && q.total);
    return {
      pct: Math.round(ws.reduce((a, p) => a + p.pct, 0) / ws.length),
      labs, labsDone,
      weeksDone: ws.filter(p => p.pct === 100).length,
      quizAvg: quizzes.length ? Math.round(quizzes.reduce((a, q) => a + q.pct, 0) / quizzes.length) : null
    };
  }

  /* ---------------- markdown ---------------- */
  const slug = t => t.toLowerCase().trim().replace(/[^\p{L}\p{N}\- _]/gu, "").replace(/ /g, "-");
  function resolvePath(base, rel) {
    const parts = base.split("/").slice(0, -1);
    for (const seg of rel.split("/")) {
      if (seg === "..") parts.pop(); else if (seg !== "." && seg !== "") parts.push(seg);
    }
    return parts.join("/");
  }
  function routeForPath(p) {
    const m = /^weeks\/week-(\d\d)\/README\.md$/.exec(p);
    if (m) return `#/week/${+m[1]}`;
    if (DOCS[p]) return `#/doc/${encodeURIComponent(p)}`;
    if (DOCS[p + "/README.md"]) return routeForPath(p + "/README.md");
    if (Object.keys(DOCS).some(k => k.startsWith(p + "/"))) return `#/library?q=${encodeURIComponent(p + "/")}`;
    return null;
  }

  function renderMarkdown(md, docPath, el) {
    el.classList.add("md");
    el.innerHTML = window.marked ? window.marked.parse(md, { gfm: true }) : `<pre>${esc(md)}</pre>`;

    // heading ids (GitHub-style) so in-repo anchors work
    const seen = {};
    $$("h1,h2,h3,h4", el).forEach(h => {
      let id = slug(h.textContent); if (seen[id] !== undefined) id += "-" + (++seen[id]); else seen[id] = 0;
      h.id = id;
    });

    // links
    $$("a[href]", el).forEach(a => {
      const href = a.getAttribute("href");
      if (/^(https?:|mailto:)/i.test(href)) { a.target = "_blank"; a.rel = "noopener"; return; }
      if (href.startsWith("#")) {
        a.addEventListener("click", e => { e.preventDefault(); const t = document.getElementById(href.slice(1)); if (t) t.scrollIntoView({ behavior: "smooth" }); });
        return;
      }
      const [pathPart, anchor] = href.split("#");
      const resolved = resolvePath(docPath, decodeURI(pathPart));
      const route = routeForPath(resolved.replace(/\/$/, ""));
      if (route) a.href = route + (anchor ? `?a=${encodeURIComponent(anchor)}` : "");
      else { a.href = resolved; a.target = "_blank"; a.title = "Opens the file from disk"; }
    });

    // persisted task-list checkboxes
    $$("li", el).forEach((li, idx) => {
      const cb = li.querySelector(":scope > input[type=checkbox]") || li.querySelector(":scope > p > input[type=checkbox]");
      if (!cb) return;
      li.classList.add("task");
      const k = `${docPath}#${idx}`;
      cb.disabled = false;
      cb.checked = !!(S.checks[k] ?? cb.checked);
      cb.addEventListener("change", () => { S.checks[k] = cb.checked; save(); refreshSidebar(); });
    });

    // code blocks: mermaid + copy buttons
    $$("pre > code", el).forEach(code => {
      const pre = code.parentElement;
      if (code.classList.contains("language-mermaid")) {
        const div = document.createElement("div");
        div.className = "mermaid"; div.textContent = code.textContent;
        pre.replaceWith(div); return;
      }
      const b = document.createElement("button");
      b.className = "btn sm copy"; b.textContent = "Copy";
      b.onclick = () => navigator.clipboard.writeText(code.textContent).then(() => { b.textContent = "Copied"; setTimeout(() => b.textContent = "Copy", 1200); });
      pre.appendChild(b);
    });
    renderMermaid(el);
  }

  let mermaidReady = false;
  function renderMermaid(el) {
    if (!window.mermaid) return;
    const nodes = $$(".mermaid", el);
    if (!nodes.length) return;
    if (!mermaidReady) {
      window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: S.theme === "dark" ? "dark" : "default", fontFamily: "Segoe UI, system-ui, sans-serif" });
      mermaidReady = true;
    }
    window.mermaid.run({ nodes }).catch(err => console.warn("mermaid", err));
  }

  /* ---------------- sidebar ---------------- */
  function refreshSidebar() {
    const o = overall();
    const r = 26, c = 2 * Math.PI * r;
    let h = `<div class="ring-wrap">
      <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="${o.pct}% complete">
        <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--card2)" stroke-width="7"/>
        <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - o.pct / 100)}" transform="rotate(-90 32 32)"/>
        <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">${o.pct}%</text>
      </svg>
      <div class="small"><b>${currentWeek ? "Week " + currentWeek : "Pre-program"}</b><br><span class="muted">${o.labsDone}/${o.labs} labs · ${o.weeksDone}/12 weeks</span></div>
    </div>`;
    h += `<h6>Program</h6>
      <a href="#/overview" data-r="overview">🏠 Overview</a>
      <a href="#/roadmap" data-r="roadmap">🗺️ Roadmap</a>
      <a href="#/doc/${encodeURIComponent("assessment/00-baseline.md")}" data-r="doc/assessment">🧭 Baseline assessment</a>
      <a href="#/checkpoints" data-r="checkpoints">🧪 Checkpoints</a>
      <a href="#/progress" data-r="progress">📈 Progress & backup</a>`;
    let lastPhase = 0;
    PLAN.weeks.forEach(w => {
      if (w.phase !== lastPhase) { h += `<h6>${w.phase}. ${esc(PLAN.phases[w.phase].name)}</h6>`; lastPhase = w.phase; }
      const p = weekProgress(w);
      h += `<a href="#/week/${w.n}" data-r="week/${w.n}"><span class="wk" style="--c:${phaseColor(w)}">${w.n}</span><span>${esc(w.title.replace(" ★", ""))}</span><span class="mini ${p.pct === 100 ? "done" : ""}">${p.pct}%</span></a>`;
    });
    h += `<h6>Reference</h6>
      <a href="#/library" data-r="library">📚 Library & search</a>
      <a href="#/doc/${encodeURIComponent("docs/trade-offs.md")}" data-r="doc/docs/trade-offs">⚖️ Trade-offs</a>
      <a href="#/environment" data-r="environment">🐳 Environment & ports</a>
      <a href="#/doc/${encodeURIComponent("platform/README.md")}" data-r="doc/platform">🧩 Orderly platform</a>
      <a href="#/doc/${encodeURIComponent("RESOURCES.md")}" data-r="doc/RESOURCES">🔗 Resources</a>`;
    $("#sidebar").innerHTML = h;
    markActive();
  }
  function markActive() {
    const r = location.hash.replace(/^#\//, "").split("?")[0];
    $$("#sidebar a").forEach(a => a.classList.toggle("active", decodeURIComponent(r).startsWith(decodeURIComponent(a.dataset.r || "~"))
      && (a.dataset.r !== "week/1" || r === "week/1")));
  }

  /* ---------------- views ---------------- */
  const main = () => $("#main");

  function viewOverview() {
    const o = overall();
    const phases = Object.entries(PLAN.phases).map(([k, p]) => ({ k, ...p, w: PLAN.weeks.filter(w => w.phase == k).length }));
    const cw = PLAN.weeks.find(w => w.n === Math.max(1, currentWeek));
    main().innerHTML = `
      <section class="hero">
        <div class="small" style="opacity:.85">12 weeks · Mon Dec 14, 2026 → Sun Mar 7, 2027 · ~10 h/week</div>
        <h1>Microservices &amp; Kubernetes Engineering</h1>
        <p>From <b>implementing</b> microservices to <b>architecting, operating and troubleshooting</b> them: sagas, resilience,
        gRPC, RabbitMQ, Kubernetes, Helm, OpenTelemetry and CI/CD, built into one evolving .NET 10 system: <b>Orderly</b>.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
          <a class="btn primary" href="#/week/${cw.n}">▶ ${currentWeek ? "Continue Week " + cw.n : "Start Week 1"}</a>
          <a class="btn" href="#/doc/${encodeURIComponent("weeks/week-01/sessions/01-boundaries-and-coupling.md")}">First session</a>
          <a class="btn" href="#/doc/${encodeURIComponent("assessment/00-baseline.md")}">Baseline assessment</a>
          <a class="btn" href="#/environment">Environment</a>
        </div>
        <div class="phase-strip">${phases.map(p => `<div style="--w:${p.w};--c:${p.color}"></div>`).join("")}</div>
        <div class="legend">${phases.map(p => `<span style="--c:${p.color}">${esc(p.name)}</span>`).join("")}</div>
      </section>
      <div class="grid g4" style="margin-bottom:22px">
        <div class="card stat"><div class="v">${o.pct}%</div><div class="l">overall progress</div><div class="bar" style="margin-top:8px"><i style="width:${o.pct}%"></i></div></div>
        <div class="card stat"><div class="v">${currentWeek || 0}<span class="muted" style="font-size:16px"> / 12</span></div><div class="l">${currentWeek ? "current week (by calendar)" : "starts Mon Dec 14"}</div></div>
        <div class="card stat"><div class="v">${o.labsDone}<span class="muted" style="font-size:16px"> / ${o.labs}</span></div><div class="l">labs completed</div></div>
        <div class="card stat"><div class="v">${o.quizAvg === null ? "–" : o.quizAvg + "%"}</div><div class="l">checkpoint average (target ≥ 80%)</div></div>
      </div>
      <div class="grid g2">
        <div class="card"><h3>How each week works</h3>
          <ol class="small" style="margin:6px 0 0;padding-left:18px">
            <li><b>Learn</b> (~3 h): concise concept → internals → diagrams → trade-offs</li>
            <li><b>Build</b> (~5 h): labs on the cumulative <code>platform/</code> system</li>
            <li><b>Break it</b> (~1.5 h): inject failures, observe, explain</li>
            <li><b>Check</b> (~0.5 h): checkpoint quiz ≥ 80%, interview questions, milestone review with the mentor</li>
          </ol></div>
        <div class="card"><h3>Start a session with Claude</h3>
          <p class="small muted" style="margin:4px 0 8px">Open Claude Code in this folder and paste:</p>
          <div class="md"><pre><code>Microservices &amp; Kubernetes session, Week ${cw.n} Session 1.</code></pre></div>
          <p class="small muted">The mentor reads ROADMAP.md, PROGRESS.md and CLAUDE.md, then runs the session file.</p></div>
      </div>
      <div class="section-head" style="margin-top:26px"><h2>Orderly: the system you build</h2><a class="btn" href="#/doc/${encodeURIComponent("diagrams/orderly-architecture.md")}">All diagrams →</a></div>
      <div id="ovDiagram" class="card"></div>
      <p class="small muted" style="margin-top:20px">Guide content built ${esc(BUILT)} · plan v${esc(PLAN.version)} · run <code>scripts\\build-guide.ps1</code> after editing Markdown.</p>`;
    const src = DOCS["diagrams/orderly-architecture.md"];
    if (src) {
      const m = /```mermaid\n([\s\S]*?)```/.exec(src.replace(/\r/g, ""));
      if (m) renderMarkdown("```mermaid\n" + m[1] + "```", "diagrams/orderly-architecture.md", $("#ovDiagram"));
    }
  }

  function viewRoadmap() {
    main().innerHTML = `<div class="section-head"><div><h2>12-week roadmap</h2><p class="muted" style="margin:4px 0 0">Click a week for content, tracker and checkpoint.</p></div>
      <a class="btn" href="#/doc/${encodeURIComponent("ROADMAP.md")}">Full ROADMAP.md →</a></div>
      <div class="grid g3">${PLAN.weeks.map(w => {
        const p = weekProgress(w);
        return `<a class="card week-card ${w.n === currentWeek ? "current" : ""}" href="#/week/${w.n}" style="--c:${phaseColor(w)}">
          <div class="top"><span class="wk-badge">${w.n}</span><div><b>${esc(w.title)}</b><div class="small muted">${esc(w.dates)} · ${esc(PLAN.phases[w.phase].name)}</div></div></div>
          <div class="small">🏁 ${esc(w.milestone)}</div>
          <div>${w.topics.slice(0, 5).map(t => `<span class="tag" style="--c:${phaseColor(w)}">${esc(t)}</span>`).join("")}${w.topics.length > 5 ? `<span class="small muted">+${w.topics.length - 5}</span>` : ""}</div>
          <div class="bar" style="--c:${phaseColor(w)}"><i style="width:${p.pct}%"></i></div>
          <div class="small muted">${p.t}/${w.topics.length} topics · ${p.l}/${w.labs.length} labs · checkpoint ${p.qDone ? "✅" : "–"}</div>
        </a>`; }).join("")}</div>`;
  }

  function viewWeek(n, anchor) {
    const w = PLAN.weeks.find(x => x.n === n);
    if (!w) return viewNotFound();
    const md = DOCS[weekPath(n)];
    const sessions = Object.keys(DOCS).filter(p => p.startsWith(`weeks/week-${pad(n)}/sessions/`)).sort();
    const q = quizScore(n);
    main().innerHTML = `
      <div class="crumbs"><a href="#/roadmap">Roadmap</a> / Week ${n}</div>
      <div class="week-layout">
        <article id="weekMd"></article>
        <aside class="tracker">
          <div class="card" style="border-top:4px solid ${phaseColor(w)}">
            <div class="small muted">${esc(w.dates)} · ${esc(PLAN.phases[w.phase].name)}</div>
            <div style="font-weight:700;margin:4px 0 8px">🏁 ${esc(w.milestone)}</div>
            <div class="bar" style="--c:${phaseColor(w)}"><i id="wkBar" style="width:${weekProgress(w).pct}%"></i></div>
          </div>
          <div class="card"><h4>Topics</h4>${w.topics.map((t, i) => checkRow("topics", `${n}:${i}`, t)).join("")}</div>
          <div class="card"><h4>Labs</h4>${w.labs.map((t, i) => checkRow("labs", `${n}:${i}`, t)).join("")}</div>
          <div class="card"><h4>Sessions</h4>${sessions.length ? sessions.map(p => `<div class="small" style="padding:3px 0"><a href="#/doc/${encodeURIComponent(p)}">${esc(title(p))}</a></div>`).join("") : `<div class="small muted">Written by the mentor at the end of the previous week.</div>`}</div>
          <div class="card"><h4>Checkpoint</h4><div class="small">${q.answered ? `${q.right}/${q.total} correct (${q.pct}%)` : "Not taken yet"}</div>
            <a class="btn sm" style="margin-top:8px" href="#/checkpoint/${n}">${q.answered ? "Review" : "Take"} checkpoint →</a></div>
          <div class="card"><h4>My notes (this browser)</h4><textarea id="notes" placeholder="Insights, questions for the mentor, numbers from labs…">${esc(S.notes[n] || "")}</textarea></div>
        </aside>
      </div>`;
    if (md) renderMarkdown(md, weekPath(n), $("#weekMd")); else $("#weekMd").innerHTML = `<div class="card">Week content not bundled. Run <code>scripts\\build-guide.ps1</code>.</div>`;
    bindChecks(w);
    $("#notes").addEventListener("input", e => { S.notes[n] = e.target.value; save(); });
    scrollToAnchor(anchor);
  }
  function checkRow(kind, key, text) {
    const on = !!S[kind][key];
    return `<label class="check ${on ? "done" : ""}"><input type="checkbox" data-kind="${kind}" data-key="${key}" ${on ? "checked" : ""}><span>${esc(text)}</span></label>`;
  }
  function bindChecks(w) {
    $$(".tracker input[data-kind]").forEach(cb => cb.addEventListener("change", () => {
      S[cb.dataset.kind][cb.dataset.key] = cb.checked; save();
      cb.parentElement.classList.toggle("done", cb.checked);
      $("#wkBar").style.width = weekProgress(w).pct + "%";
      refreshSidebar();
    }));
  }

  // deterministic option shuffle so the answer isn't always in the same slot
  function order(n, i, len) {
    const idx = [...Array(len).keys()];
    let seed = (n * 131 + i * 17 + 7) >>> 0;
    for (let k = len - 1; k > 0; k--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (k + 1); [idx[k], idx[j]] = [idx[j], idx[k]]; }
    return idx;
  }
  function viewCheckpoint(n) {
    const w = PLAN.weeks.find(x => x.n === n), qs = PLAN.quizzes[n] || [];
    if (!w) return viewNotFound();
    S.quiz[n] = S.quiz[n] || {};
    const draw = () => {
      const sc = quizScore(n);
      main().innerHTML = `<div class="crumbs"><a href="#/checkpoints">Checkpoints</a> / <a href="#/week/${n}">Week ${n}</a></div>
        <div class="section-head"><div><h2>Week ${n} checkpoint</h2><p class="muted" style="margin:4px 0 0">${esc(w.title)} · pass mark 80%</p></div>
        <div class="card" style="padding:10px 16px"><span class="score">${sc.right}/${sc.total}</span> <span class="muted small">${sc.answered < sc.total ? "in progress" : sc.pct >= 80 ? "✅ passed" : "🔁 review & retry"}</span></div></div>
        ${qs.map((q, i) => {
          const ans = S.quiz[n][i];
          return `<div class="card q"><b>${i + 1}. ${esc(q.q)}</b>
            ${order(n, i, q.o.length).map(oi => {
              let cls = ""; if (ans !== undefined) { if (oi === q.a) cls = "right"; else if (oi === ans) cls = "wrong"; }
              return `<button class="opt ${cls}" data-i="${i}" data-o="${oi}" ${ans !== undefined ? "disabled" : ""}>${esc(q.o[oi])}</button>`; }).join("")}
            ${ans !== undefined ? `<div class="why">${ans === q.a ? "✅" : "❌"} ${esc(q.why)}</div>` : ""}</div>`; }).join("")}
        <div style="display:flex;gap:10px"><button class="btn" id="retry">Reset answers</button><a class="btn primary" href="#/week/${n}">Back to Week ${n}</a></div>
        <p class="small muted">Then answer the week's interview questions out loud, or ask the mentor for a milestone review.</p>`;
      $$(".opt").forEach(b => b.onclick = () => { S.quiz[n][+b.dataset.i] = +b.dataset.o; save(); refreshSidebar(); draw(); });
      $("#retry").onclick = () => { S.quiz[n] = {}; save(); refreshSidebar(); draw(); };
    };
    draw();
  }
  function viewCheckpoints() {
    main().innerHTML = `<div class="section-head"><h2>Knowledge checkpoints</h2></div>
      <div class="card">${PLAN.weeks.map(w => { const q = quizScore(w.n);
        return `<div class="list-row"><span class="wk-badge" style="--c:${phaseColor(w)};width:34px;height:34px">${w.n}</span>
          <div class="grow"><b>${esc(w.title)}</b><div class="small muted">${q.total} questions</div></div>
          <span class="small">${q.answered ? `${q.right}/${q.total} · ${q.pct}% ${q.answered === q.total ? (q.pct >= 80 ? "✅" : "🔁") : ""}` : "–"}</span>
          <a class="btn sm" href="#/checkpoint/${w.n}">Open</a></div>`; }).join("")}</div>`;
  }

  function viewDoc(path, anchor) {
    const md = DOCS[path];
    if (md === undefined) return viewNotFound(path);
    const crumbs = path.split("/").slice(0, -1).join(" / ");
    main().innerHTML = `<div class="crumbs"><a href="#/library">Library</a>${crumbs ? " / " + esc(crumbs) : ""} · <a href="${esc(path)}" target="_blank" title="Open the raw Markdown file">${esc(path)}</a></div><article id="docMd" class="card" style="padding:26px 30px"></article>`;
    renderMarkdown(md, path, $("#docMd"));
    scrollToAnchor(anchor);
  }

  function title(p) {
    const m = /^#\s+(.+)$/m.exec(DOCS[p] || "");
    return m ? m[1].replace(/[*_`]/g, "") : p.split("/").pop();
  }
  function viewLibrary(query) {
    const groups = {};
    Object.keys(DOCS).sort().forEach(p => { const g = p.includes("/") ? p.split("/")[0] : "(root)"; (groups[g] = groups[g] || []).push(p); });
    main().innerHTML = `<div class="section-head"><div><h2>Library</h2><p class="muted" style="margin:4px 0 0">${Object.keys(DOCS).length} Markdown documents bundled</p></div>
      <input id="libSearch" type="search" placeholder="Search all docs…" style="min-width:280px" value="${esc(query || "")}"></div><div id="libBody"></div>`;
    const body = $("#libBody");
    const draw = q => {
      q = (q || "").trim().toLowerCase();
      if (!q) {
        body.innerHTML = Object.entries(groups).map(([g, ps]) => `<div class="doc-group"><h3>${esc(g)}</h3><div class="card">${ps.map(p => `<div class="list-row"><div class="grow"><a href="${routeForPath(p)}">${esc(title(p))}</a><div class="small muted">${esc(p)}</div></div></div>`).join("")}</div></div>`).join("");
        return;
      }
      const hits = [];
      for (const [p, md] of Object.entries(DOCS)) {
        const lines = md.split(/\r?\n/), found = [];
        lines.forEach((l, i) => { if (l.toLowerCase().includes(q) && found.length < 3) found.push({ l: l.trim(), i }); });
        if (found.length || p.toLowerCase().includes(q)) hits.push({ p, found });
      }
      const hl = s => esc(s).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), m => `<mark>${m}</mark>`);
      body.innerHTML = `<div class="card">${hits.length ? hits.map(h => `<div class="list-row"><div class="grow"><a href="${routeForPath(h.p)}">${esc(title(h.p))}</a> <span class="small muted">${esc(h.p)}</span>
        ${h.found.map(f => `<div class="small muted" style="margin-top:3px">…${hl(f.l.slice(0, 180))}</div>`).join("")}</div></div>`).join("") : `<div class="muted">No matches.</div>`}</div>`;
    };
    $("#libSearch").addEventListener("input", e => draw(e.target.value));
    draw(query);
    if (query) $("#libSearch").focus();
  }

  function viewEnvironment() {
    main().innerHTML = `<div class="section-head"><h2>Environment</h2><a class="btn" href="#/doc/${encodeURIComponent("environment/README.md")}">Full environment guide →</a></div>
      <div class="grid g2" style="margin-bottom:18px">
        <div class="card"><h3>Quick commands</h3><div id="cmds"></div></div>
        <div class="card"><h3>Web UIs</h3>
          <div class="list-row"><div class="grow">RabbitMQ management</div><a class="btn sm" target="_blank" href="http://localhost:15673">:15673</a></div>
          <div class="list-row"><div class="grow">Jaeger (traces)</div><a class="btn sm" target="_blank" href="http://localhost:16686">:16686</a></div>
          <div class="list-row"><div class="grow">Grafana</div><a class="btn sm" target="_blank" href="http://localhost:3300">:3300</a></div>
          <div class="list-row"><div class="grow">Prometheus</div><a class="btn sm" target="_blank" href="http://localhost:19090">:19090</a></div>
          <div class="list-row"><div class="grow">Gateway (dotnet run) / (container)</div><a class="btn sm" target="_blank" href="http://localhost:8080/">:8080</a><a class="btn sm" target="_blank" href="http://localhost:8090/">:8090</a></div>
        </div>
      </div>
      <article id="ports" class="card" style="padding:22px 26px"></article>`;
    renderMarkdown("```powershell\nscripts\\setup.ps1                 # once (idempotent)\nscripts\\infra-up.ps1              # postgres · rabbitmq · redis\nscripts\\infra-up.ps1 -Observability\nscripts\\infra-up.ps1 -Apps        # Orderly in containers\nscripts\\verify-env.ps1\nscripts\\cluster-up.ps1 -Smoke     # kind 3-node cluster\nscripts\\cluster-down.ps1 [-Delete]\nscripts\\infra-down.ps1 [-Purge]\n```", "environment/README.md", $("#cmds"));
    if (DOCS["environment/PORTS.md"]) renderMarkdown(DOCS["environment/PORTS.md"], "environment/PORTS.md", $("#ports"));
  }

  function viewProgress() {
    const o = overall();
    main().innerHTML = `<div class="section-head"><h2>Progress</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="exp">⬇ Export</button><label class="btn">⬆ Import<input id="imp" type="file" accept="application/json" hidden></label><button class="btn" id="rst">Reset</button></div></div>
      <div class="card" style="margin-bottom:16px">${PLAN.weeks.map(w => { const p = weekProgress(w);
        return `<div class="list-row"><span class="wk-badge" style="--c:${phaseColor(w)};width:34px;height:34px">${w.n}</span>
          <div class="grow"><a href="#/week/${w.n}"><b>${esc(w.title)}</b></a><div class="bar" style="--c:${phaseColor(w)};margin-top:6px"><i style="width:${p.pct}%"></i></div></div>
          <span class="small" style="width:150px;text-align:right">${p.t}/${w.topics.length} topics · ${p.l}/${w.labs.length} labs · ${p.qDone ? "✅" : "–"}</span></div>`; }).join("")}</div>
      <p class="small muted">Overall ${o.pct}% · ticks, notes and answers are stored in this browser only. The mentor's record of truth is <a href="#/doc/PROGRESS.md">PROGRESS.md</a>.</p>`;
    $("#exp").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
      a.download = `mk-guide-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    };
    $("#imp").onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { S = Object.assign(blank(), JSON.parse(t)); save(); refreshSidebar(); viewProgress(); } catch { alert("Not a valid progress file"); } }); };
    $("#rst").onclick = () => { if (confirm("Erase all ticks, notes and checkpoint answers stored in this browser?")) { S = blank(); save(); refreshSidebar(); viewProgress(); } };
  }

  function viewNotFound(p) { main().innerHTML = `<div class="card"><h3>Not found</h3><p class="muted">${p ? esc(p) + " is not in the bundle. Run <code>scripts\\build-guide.ps1</code>." : "Unknown page."}</p><a class="btn" href="#/overview">Overview</a></div>`; }

  function scrollToAnchor(a) { if (a) setTimeout(() => { const t = document.getElementById(a); if (t) t.scrollIntoView(); }, 60); else window.scrollTo(0, 0); }

  /* ---------------- router ---------------- */
  function route() {
    const raw = location.hash.replace(/^#\/?/, "") || "overview";
    const [pathPart, qs] = raw.split("?");
    const anchor = qs && new URLSearchParams(qs).get("a");
    const [view, ...rest] = pathPart.split("/");
    const arg = decodeURIComponent(rest.join("/"));
    switch (view) {
      case "overview": viewOverview(); break;
      case "roadmap": viewRoadmap(); break;
      case "week": viewWeek(+arg, anchor); break;
      case "checkpoint": viewCheckpoint(+arg); break;
      case "checkpoints": viewCheckpoints(); break;
      case "doc": viewDoc(arg, anchor); break;
      case "library": viewLibrary(qs && new URLSearchParams(qs).get("q")); break;
      case "environment": viewEnvironment(); break;
      case "progress": viewProgress(); break;
      default: viewNotFound();
    }
    markActive();
    $("#sidebar").classList.remove("open");
    if (!anchor) $("#main").focus({ preventScroll: true });
  }

  /* ---------------- boot ---------------- */
  document.documentElement.dataset.theme = S.theme;
  $("#themeBtn").onclick = () => { S.theme = S.theme === "dark" ? "light" : "dark"; save(); document.documentElement.dataset.theme = S.theme; mermaidReady = false; route(); };
  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");
  $("#todayPill").textContent = currentWeek ? `Week ${currentWeek} · day ${dayIndex + 1}` : `Starts in ${-dayIndex} day${dayIndex === -1 ? "" : "s"}`;
  $("#searchBox").addEventListener("keydown", e => { if (e.key === "Enter") location.hash = `#/library?q=${encodeURIComponent(e.target.value)}`; });
  document.addEventListener("keydown", e => { if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); $("#searchBox").focus(); } });
  window.addEventListener("hashchange", route);
  refreshSidebar();
  route();
})();
