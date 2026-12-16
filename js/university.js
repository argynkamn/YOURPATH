"use strict";
// Күнді дд.мм.жжжж түрінде көрсетеді
function ypFormatDate(d) {
  const p = (x) => String(x).padStart(2, "0");
  return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear();
}
(function () {
  if (typeof document === "undefined") return;
  const $ = (id) => document.getElementById(id);
  if (!$("uni")) return;

  const STATUS = { ok: ["t-ok", "Орындалды"], no: ["t-no", "Жетіспейді"], unknown: ["t-mid", "Көрсетілмеген"], na: ["t-ok", "Қажет емес"] };
  let uni = null, profile = null, complete = false, goal = null, portfolio = [], toastTimer;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function toast(t) {
    const b = $("toast");
    if (!b) return;
    b.textContent = t;
    b.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => b.classList.remove("show"), 2200);
  }
  function pageMsg(text) { const b = $("pageMsg"); b.textContent = text || ""; b.hidden = !text; }
  async function call(method, path, body) {
    const token = localStorage.getItem("yourpath_token");
    try {
      const res = await fetch(path, {
        method,
        headers: Object.assign({ Authorization: "Bearer " + token, Accept: "application/json" }, body ? { "Content-Type": "application/json" } : {}),
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, data };
    } catch (e) {
      return { ok: false, data: { detail: { message: "Сервермен байланыс орнату мүмкін болмады." } } };
    }
  }
  const errText = (r, fallback) => (r.data && r.data.detail && r.data.detail.message) || fallback;

  // ---------- Статикалық бөлік (каталогтан) ----------
  function renderStatic() {
    document.title = "YOURPATH — " + uni.name;
    $("crumbName").textContent = uni.name;
    $("uName").textContent = uni.name;
    $("uPlace").textContent = uni.place + " · " + uni.fieldLabel;
    $("uAbout").textContent = uni.about;
    $("uSpecs").replaceChildren(...uni.specialties.map((s) => el("span", "kind", s)));
    $("siteBtn").href = uni.website;
    $("sCost").textContent = uni.cost;
    $("sLevels").textContent = uni.levels.join(", ");
    $("sSch").textContent = uni.sch;
    $("deadlines").replaceChildren(...ypDeadlines(uni.deadlines, new Date()).map((d) => {
      const row = el("div", "row");
      row.style.margin = "0"; row.style.minHeight = "44px"; row.style.borderTop = "1px solid #EEF1F8";
      const left = el("span"); left.style.fontSize = "15px";
      left.append(d.label, el("br"), el("small", "sm", ypFormatDate(d.date)));
      row.append(left, el("span", "tg " + (d.days <= 30 ? "t-mid" : "t-ok"), d.days === 0 ? "бүгін" : d.days + " күн қалды"));
      return row;
    }));
  }

  // ---------- Профильге тәуелді бөлік ----------
  function renderCompare() {
    const rows = ypRequirementRows(complete ? profile : null, uni);
    $("reqBody").replaceChildren(...rows.map((r) => {
      const tr = el("tr");
      const st = STATUS[r.status];
      const status = el("td"); status.append(el("span", "tg " + st[0], st[1]));
      tr.append(el("td", "", r.label), el("td", "", r.required), el("td", "", r.user), status);
      if (r.gap) tr.children[3].append(" ", el("small", "sm", r.gap));
      return tr;
    }));
    const s = ypSummary(rows);
    $("reqSummary").textContent = complete ? "Орындалған талаптар: " + s.ok + " / " + s.total : "Профильді толтырсаңыз, талаптар сіздің көрсеткіштеріңізбен салыстырылады.";
    $("profileNote").hidden = complete;
    const ring = $("ring");
    if (complete) {
      const ev = ypEvaluateUniversity(uni, profile);
      ring.hidden = false;
      ring.className = "ring big" + (ev.cat === "target" ? " mid" : "");
      ring.style.setProperty("--v", ev.match);
      ring.setAttribute("data-t", ev.match + "%");
      const cat = YP_CATS.find((c) => c.id === ev.cat);
      $("uTags").replaceChildren(el("span", "tg " + (ev.cat === "now" ? "t-ok" : "t-mid"), cat ? cat.title : ""), ...(uni.grant ? [el("span", "tg t-ok", "Грант/стипендия бар")] : []));
    } else {
      ring.hidden = true;
      $("uTags").replaceChildren(...(uni.grant ? [el("span", "tg t-ok", "Грант/стипендия бар")] : []));
    }
    $("sMatch").textContent = complete ? ypEvaluateUniversity(uni, profile).match + "%" : "—";
  }

  // ---------- My Goals бөлігі (PostgreSQL-ден оқылған күй) ----------
  function renderGoal() {
    const btn = $("goalBtn");
    btn.textContent = goal ? "My Goals-тен алып тастау" : "My Goals-ке қосу";
    btn.className = "btn " + (goal ? "b2" : "b3");
    btn.setAttribute("aria-pressed", goal ? "true" : "false");
    // Құжат күйі қолмен белгіленбейді: тек Portfolio-дағы нақты құжаттарға қарай анықталады
    const dr = ypDocReadiness(uni.docs, portfolio);
    $("docList").replaceChildren(...dr.rows.map((r) => {
      const row = el("div", "docrow2");
      const name = el("div", "docname");
      name.append(el("span", "", r.label));
      if (r.extra) name.append(el("span", "kind", r.custom ? "өз құжатым" : "қосымша"));
      const side = el("div", "docact");
      side.append(el("span", "tg " + (r.done ? "t-ok" : "t-mid"), r.done ? "Дайын" : "Жүктелмеген"));
      if (!r.done) {
        const up = el("a", "btn b3 mini", "Жүктеу");
        up.href = "portfolio.html?from=university&id=" + uni.id + "&category=" + encodeURIComponent(r.category);
        side.append(up);
      }
      row.append(name, side);
      return row;
    }));
    $("docPg").style.setProperty("--v", dr.required.percent);
    $("docTxt").textContent = "Міндетті құжаттар: " + dr.required.done + " / " + dr.required.total + " · " + dr.required.percent + "%";
    $("goalNote").value = goal ? goal.note : "";
    $("goalNote").disabled = !goal;
    $("noteBtn").disabled = !goal;
    $("noteCount").textContent = $("goalNote").value.length + " / 300";
    $("noteErr").hidden = true;
  }
  async function saveGoal(payload) {
    return call("PUT", "/api/goals/" + uni.id, payload);
  }
  async function toggleGoal() {
    const btn = $("goalBtn");
    btn.disabled = true;
    pageMsg("");
    const r = goal ? await call("DELETE", "/api/goals/" + uni.id) : await saveGoal({ note: "" });
    if (r.ok) {
      goal = goal ? null : r.data.goal;
      toast(goal ? "My Goals-ке қосылды" : "My Goals-тен алынды");
    } else {
      pageMsg(errText(r, "Әрекетті орындау мүмкін болмады."));
    }
    btn.disabled = false;
    renderGoal();
  }
  async function onSaveNote() {
    const text = $("goalNote").value;
    const err = ypValidateNote(text);
    $("noteErr").textContent = err; $("noteErr").hidden = !err;
    if (err) return;
    pageMsg("");
    const r = await saveGoal({ note: text.trim() });
    if (r.ok) { goal = r.data.goal; toast("Ескертпе сақталды"); renderGoal(); }
    else pageMsg(errText(r, "Ескертпені сақтау мүмкін болмады."));
  }

  function show(id) {
    ["statusMsg", "notFound", "uni"].forEach((k) => { $(k).hidden = k !== id; });
  }
  async function start() {
    const id = ypParseId(location.search);
    const base = id ? YP_UNIS.find((u) => u.id === id) : null;
    if (!base) { show("notFound"); return; }
    uni = Object.assign({}, base, YP_UNI_DETAILS[id] || { about: "", specialties: [], website: "#", toefl: null, sat: null, docs: YP_BASE_DOCS, deadlines: [] });
    renderStatic();
    const [pr, gr, pf] = await Promise.all([call("GET", "/api/profile"), call("GET", "/api/goals"), call("GET", "/api/portfolio/documents")]);
    profile = pr.ok ? pr.data.profile || null : null;
    complete = ypProfileIsComplete(profile);
    const list = gr.ok ? gr.data.goals || [] : [];
    goal = list.find((g) => g.university_id === uni.id) || null;
    show("uni");
    portfolio = pf.ok ? pf.data.documents || [] : [];
    if (!pr.ok || !gr.ok || !pf.ok) pageMsg("Кейбір деректерді серверден жүктеу мүмкін болмады. Бетті жаңартып көріңіз.");
    renderCompare();
    renderGoal();
  }

  $("goalBtn").addEventListener("click", toggleGoal);
  $("noteBtn").addEventListener("click", onSaveNote);
  $("goalNote").addEventListener("input", () => { $("noteCount").textContent = $("goalNote").value.length + " / 300"; });
  if (window.yourpathUser) start();
  else document.addEventListener("yourpath:user", start, { once: true });
})();
