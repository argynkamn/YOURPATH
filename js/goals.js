"use strict";
// Күнді дд.мм.жжжж түрінде көрсетеді 
function ypFormatDate(d) {
  const p = (x) => String(x).padStart(2, "0");
  return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear();
}
// Бір мақсаттың көрініс моделі 
function ypGoalView(goal, profile, complete, portfolioDocs, today) {
  const base = YP_UNIS.find((u) => u.id === goal.university_id);
  if (!base) return null;
  const uni = Object.assign({}, base, YP_UNI_DETAILS[goal.university_id] || { docs: YP_BASE_DOCS, deadlines: [] });
  return {
    id: goal.university_id, uni,
    rows: ypRequirementRows(profile, uni).filter((r) => r.status !== "na"),
    docs: ypDocReadiness(uni.docs, portfolioDocs),
    deadline: ypDeadlines(uni.deadlines, today)[0] || null,
    note: goal.note || "",
  };
}
if (typeof module !== "undefined") module.exports = { ypGoalView, ypFormatDate };

(function () {
  if (typeof document === "undefined") return;
  const $ = (id) => document.getElementById(id);
  if (!$("goals")) return;

  const STATUS = { ok: ["t-ok", "Орындалды"], no: ["t-no", "Жетіспейді"], unknown: ["t-mid", "Көрсетілмеген"] };
  let profile = null, complete = false, goals = [], portfolio = [], busy = false, pendingDelete = null, toastTimer;
  const expanded = new Set();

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
  const errText = (r, fb) => (r.data && r.data.detail && r.data.detail.message) || fb;

  async function removeGoal(g) {
    if (busy) return;
    if (pendingDelete !== g.university_id) { pendingDelete = g.university_id; render(); return; }
    busy = true; pageMsg("");
    const r = await call("DELETE", "/api/goals/" + g.university_id);
    if (r.ok) { goals = goals.filter((x) => x.university_id !== g.university_id); toast("My Goals тізімінен алынды"); }
    else pageMsg(errText(r, "Университетті алып тастау мүмкін болмады."));
    pendingDelete = null; busy = false; render();
  }

  // ---------- Көрініс ----------
  function portfolioLink(id, extra) {
    return "portfolio.html?from=goals&id=" + id + (extra || "");
  }
  function meter(title, part) {
    const box = el("div", "meter");
    const top = el("div", "meter-top");
    top.append(el("strong", "", title), el("span", "sm", part.total ? part.done + " / " + part.total + " · " + part.percent + "%" : "—"));
    const pg = el("div", "pg");
    pg.style.setProperty("--v", part.percent || 0);
    pg.append(el("i"));
    box.append(top, pg);
    return box;
  }
  function docRow(v, r) {
    const row = el("div", "docrow2");
    const name = el("div", "docname");
    name.append(el("span", "", r.label));
    if (r.extra) name.append(el("span", "kind", r.custom ? "өз құжатым" : "қосымша"));
    const side = el("div", "docact");
    side.append(el("span", "tg " + (r.done ? "t-ok" : "t-mid"), r.done ? "Дайын" : "Жүктелмеген"));
    if (r.done && r.doc) {
      const view = el("button", "btn b2 mini", "Қарау");
      view.type = "button";
      view.addEventListener("click", () => ypViewDoc(r.doc, toast));
      side.append(view);
      const rep = el("a", "btn b2 mini", "Ауыстыру");
      rep.href = portfolioLink(v.id, "&replace=" + r.doc.id);
      side.append(rep);
    } else if (!r.done) {
      const up = el("a", "btn b3 mini", "Жүктеу");
      up.href = portfolioLink(v.id, "&category=" + encodeURIComponent(r.category));
      side.append(up);
    }
    row.append(name, side);
    return row;
  }
  function card(g) {
    const v = ypGoalView(g, complete ? profile : null, complete, portfolio, new Date());
    if (!v) return null;
    const open = expanded.has(v.id);
    const art = el("article", "glass goal" + (open ? " open" : ""));
    const head = el("div", "goal-head");
    const initials = v.uni.name.split(/\s+/).filter((w) => /^[A-ZА-ЯӘҒҚҢӨҰҮІ]/.test(w)).slice(0, 2).map((w) => w[0]).join("") || v.uni.name[0];
    const who = el("div", "goal-who");
    const t = el("span", "goal-title");
    t.append(el("strong", "", v.uni.name), el("small", "", v.uni.place));
    who.append(el("span", "goal-mono", initials), t);

    const acts = el("div", "goal-acts");
    const page = el("a", "btn b2", "Университет беті");
    page.href = "university.html?id=" + encodeURIComponent(v.id);
    const del = el("button", "btn b2", pendingDelete === v.id ? "Растау: алып тастау" : "Алып тастау");
    del.type = "button";
    if (pendingDelete === v.id) del.style.cssText = "border-color:#D14343;color:#7A1414";
    del.addEventListener("click", () => removeGoal(g));
    acts.append(page, del);
    if (pendingDelete === v.id) {
      const cancel = el("button", "btn b2", "Бас тарту");
      cancel.type = "button";
      cancel.addEventListener("click", () => { pendingDelete = null; render(); });
      acts.append(cancel);
    }
    const toggle = el("button", "goal-chev");
    toggle.type = "button";
    toggle.id = "goal-head-" + v.id;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-controls", "goal-body-" + v.id);
    toggle.setAttribute("aria-label", v.uni.name + ": дайындық мәліметтерін ашу немесе жабу");
    acts.append(toggle);
    head.append(who, acts);
    art.append(head);

    const body = el("div", "goal-body");
    body.id = "goal-body-" + v.id;
    body.setAttribute("role", "region");
    body.setAttribute("aria-labelledby", toggle.id);
    const inner = el("div", "goal-inner");
    if (!open) inner.setAttribute("inert", "");
    const setOpen = (now) => {
      art.classList.toggle("open", now);
      toggle.setAttribute("aria-expanded", String(now));
      if (now) { expanded.add(v.id); inner.removeAttribute("inert"); } else { expanded.delete(v.id); inner.setAttribute("inert", ""); }
    };
    toggle.addEventListener("click", () => setOpen(!art.classList.contains("open")));
    who.addEventListener("click", () => setOpen(!art.classList.contains("open")));

    // Жалпы дайындық және мерзім
    const sum = el("div", "goal-sum");
    const ring = el("div", "ring" + (v.docs.overall >= 80 ? "" : " mid"));
    ring.style.setProperty("--v", v.docs.overall);
    ring.setAttribute("data-t", v.docs.overall + "%");
    const sumText = el("div");
    sumText.append(el("strong", "", "Жалпы дайындық"), el("span", "sm", "Мерзімі: " + (v.deadline ? ypFormatDate(v.deadline.date) + " (" + (v.deadline.days === 0 ? "бүгін" : v.deadline.days + " күн қалды") + ")" : "көрсетілмеген")));
    sum.append(ring, sumText);
    inner.append(sum);

    const grid = el("div", "goalgrid");
    // Сол жақ: талаптар мен көрсеткіштер (құжаттарға кірмейді)
    const colA = el("div");
    const h1 = el("h3", "sec3", "Талаптар мен көрсеткіштер");
    colA.append(h1);
    const wrap = el("div"); wrap.style.overflowX = "auto";
    const tbl = el("table", "tbl");
    const thead = el("tr");
    ["Талап", "Керек", "Сізде", "Күйі"].forEach((h) => thead.append(el("th", "", h)));
    tbl.append(thead);
    v.rows.forEach((r) => {
      const tr = el("tr"); const st = STATUS[r.status] || STATUS.unknown;
      const td = el("td"); td.append(el("span", "tg " + st[0], st[1]));
      if (r.gap) td.append(" ", el("small", "sm", r.gap));
      tr.append(el("td", "", r.label), el("td", "", r.required), el("td", "", r.user), td);
      tbl.append(tr);
    });
    wrap.append(tbl); colA.append(wrap);
    if (v.note) colA.append(el("p", "gnote", "Ескертпе: " + v.note));

    // Оң жақ: құжаттар (дайындық көрсеткіші тізімнің үстінде)
    const colB = el("div");
    const h2 = el("h3", "sec3", "Құжаттар");
    const meters = el("div", "meters");
    meters.append(meter("Міндетті құжаттар", v.docs.required), meter("Қосымша құжаттар", v.docs.extra));
    const list = el("div", "doclist");
    v.docs.rows.forEach((r) => list.append(docRow(v, r)));
    const add = el("a", "btn b2", "+ Құжат қосу");
    add.href = portfolioLink(v.id, "&add=1");
    add.style.marginTop = "14px";
    colB.append(h2, meters, list, add);
    grid.append(colA, colB);
    inner.append(grid);
    body.append(inner);
    art.append(body);
    return art;
  }
  function render() {
    const cards = goals.map(card).filter(Boolean);
    $("goals").replaceChildren(...cards);
    $("empty").hidden = cards.length > 0;
  }
  async function start() {
    const [pr, gr, pf] = await Promise.all([call("GET", "/api/profile"), call("GET", "/api/goals"), call("GET", "/api/portfolio/documents")]);
    $("statusMsg").hidden = true;
    if (!gr.ok) { pageMsg("Деректерді серверден жүктеу мүмкін болмады. Бетті жаңартып көріңіз."); return; }
    profile = pr.ok ? pr.data.profile || null : null;
    complete = ypProfileIsComplete(profile);
    goals = gr.data.goals || [];
    portfolio = pf.ok ? pf.data.documents || [] : [];
    if (!pf.ok) pageMsg("Portfolio құжаттарын жүктеу мүмкін болмады: құжаттар күйі нақты болмауы мүмкін. Бетті жаңартып көріңіз.");
    render();
  }
  if (window.yourpathUser) start();
  else document.addEventListener("yourpath:user", start, { once: true });
})();
