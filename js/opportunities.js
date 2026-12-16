"use strict";
(function () {
  const CATS = {
    saved: "🔖 Сақталғандар", "": "Барлығы", course: "Онлайн-курстар", contest: "Конкурстар мен олимпиадалар", intern: "Тағылымдамалар",
    program: "Білім беру бағдарламалары", summer: "Жазғы мектептер", volunteer: "Еріктілер бағдарламалары", };
  const STATUS = { open: "Қабылдау ашық", soon: "Жақында ашылады", closed: "Қабылдау жабық", unknown: "Дедлайн жарияланбаған" };
  const FORMAT = { online: "Онлайн", offline: "Офлайн", mixed: "Аралас", unknown: "Көрсетілмеген" };
  const FILTERS = ["q", "country", "funding", "format", "age"];
  const NONE = "Ақпарат көрсетілмеген — ресми сайттан тексеріңіз";
  const $ = (id) => document.getElementById(id);
  const asked = new URLSearchParams(location.search).get("type");
  let category = CATS[asked] ? asked : "", saved = new Set(), request = 0, timer, delay;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(cls, text, action) {
    const b = el("button", cls, text);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  }
  function link(cls, text, url) {
    const a = el("a", cls, text);
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function sameUrl(first, second) {
    if (!first || !second) return false;
    const normalize = (value) => {
      const url = new URL(value, location.href);
      return url.origin + url.pathname.replace(/\/+$/, "") + url.search + url.hash;
    };
    try { return normalize(first) === normalize(second); }
    catch (_) { return first === second; }
  }
  function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").classList.remove("show"), 2200);
  }
  const date = (v) => v ? new Date(v).toLocaleDateString("ru-RU") : "";

  function state(message, label, action) {
    $("opState").hidden = !message;
    if (!message) return;
    $("opState").querySelector("p").textContent = message;
    const b = $("opState").querySelector("button");
    b.textContent = label; b.onclick = action;
  }
  function reset() {
    FILTERS.forEach((id) => { $(id).value = ""; });
    category = "";
    load();
  }
  function chips() {
    $("opChips").replaceChildren(...Object.entries(CATS).map(([key, label]) => {
      const b = button(key === "saved" ? "op-saved" : "", key === "saved" ? label + "  " + saved.size : label, () => { category = key; load(); });
      b.setAttribute("aria-pressed", String(key === category));
      return b;
    }));
  }

  async function toggle(item) {
    const was = saved.has(item.id);
    const r = await api("/api/opportunities/" + item.id + "/save", { method: was ? "DELETE" : "POST" });
    if (!r.ok) return toast("Сақтау мүмкін болмады. Қайта көріңіз.");
    if (was) saved.delete(item.id); else saved.add(item.id);
    toast(was ? "Сақталғандардан алынды" : "Сақталды");
    load();
  }

  function details(i) {
    const dialog = $("opDialog"), closed = i.status === "closed";
    const head = el("header", "od-head od-" + i.category), tags = el("div", "od-tags");
    tags.append(el("span", "", (CATS[i.category] || "")), el("span", "od-status od-s-" + i.status, (STATUS[i.status] || STATUS.unknown)));
    const x = button("od-x", "×", () => dialog.close());
    x.setAttribute("aria-label", "Жабу");
    const title = el("h2", "", i.title);
    title.id = "odTitle";
    dialog.setAttribute("aria-labelledby", "odTitle");
    head.append(x, tags, title, el("p", "", [i.organization, i.country, i.city].filter(Boolean).join(" · ")));

    const body = el("div", "od-body"), facts = el("div", "od-facts"), missing = [];
    const period = [date(i.start_date), date(i.end_date)].filter(Boolean).join(" – ");
    [["📅", "Өтінім дедлайны", date(i.deadline)], ["💻", "Формат", (i.format || "").split(" ").map((f) => FORMAT[f]).filter(Boolean).join(", ")],
     ["⏳", "Ұзақтығы", i.duration], ["💳", "Құны / қаржыландыру", i.cost]].forEach(([icon, label, value]) => {
      const tile = el("div", "od-fact");
      tile.append(el("span", "od-icon", icon), el("small", "", label), el("strong", "", value || "Көрсетілмеген"));
      facts.append(tile);
    });
    body.append(facts);

    [["Бағдарлама туралы", [["Сипаттама", i.full_description], ["Мақсаты", i.goal], ["Артықшылықтары", i.benefits]]],
     ["Қатысу талаптары", [["Кім қатыса алады?", i.eligibility], ["Жас шектеуі", i.age_requirement], ["Білім деңгейі", i.education_requirement],
       ["Тілдік талап", i.language_requirement], ["Қажетті құжаттар", i.required_documents]]],
     ["Қатысу шарттары", [["Шарттар", i.conditions]]],
     ["Мерзімдер мен кезеңдер", [["Басталуы және аяқталуы", period], ["Өтінім кезеңдері", i.stages]]],
    ].forEach(([heading, rows]) => {
      const list = el("dl");
      rows.forEach(([label, value]) => {
        if (!value) return missing.push(label.toLowerCase());
        const row = el("div", "od-row");
        row.append(el("dt", "", label), el("dd", "", value));
        list.append(row);
      });
      if (!list.children.length) return;
      const section = el("section", "od-section");
      section.append(el("h3", "", heading), list);
      body.append(section);
    });
    if (missing.length) body.append(el("p", "od-note", "Көрсетілмеген: " + missing.join(", ") + ". Ресми сайттан тексеріңіз."));

    const foot = el("footer", "od-foot");
    foot.append(link("btn b2", "Ресми ақпаратты қарау", i.source_url));
    if (!closed && i.application_url && !sameUrl(i.application_url, i.source_url)) {
      foot.append(link("btn b1", "Бағдарламаға өтінім беру", i.application_url));
    }
    dialog.replaceChildren(head, body, foot);
    dialog.showModal();
    body.scrollTop = 0;
  }

  function card(i) {
    const a = el("article", "glass op-card"), tags = el("div", "op-tags"), acts = el("div", "op-acts");
    tags.append(el("span", "op-type", (CATS[i.category] || "")));
    if (i.status !== "open") tags.append(el("span", "op-due", STATUS[i.status]));
    const mark = button("btn b2 op-mark", "🔖", () => toggle(i));
    mark.setAttribute("aria-label", saved.has(i.id) ? "Сақтаудан алып тастау" : "Сақтау");
    mark.setAttribute("aria-pressed", String(saved.has(i.id)));
    acts.append(link("btn b2 op-source", "Ресми ақпаратты қарау", i.source_url),
      button("btn b1", "Толығырақ", () => details(i)), mark);
    a.append(tags, el("h3", "", i.title), el("p", "", [i.organization, i.country].filter(Boolean).join(" · ")),
      el("p", "", i.short_description), acts);
    return a;
  }

  async function load() {
    const current = ++request;
    chips();
    state("");
    $("opCount").textContent = "Жүктелуде…";
    const params = new URLSearchParams(FILTERS.map((id) => [id, $(id).value]));
    if (category !== "saved") params.set("category", category);
    const [list, mine] = await Promise.all([api("/api/opportunities?" + params), api("/api/opportunities/saved")]);
    if (current !== request) return;
    if (!list.ok || !mine.ok) {
      $("opList").replaceChildren();
      $("opCount").textContent = "";
      return state("Мүмкіндіктерді жүктеу кезінде қате пайда болды", "Қайталап көру", load);
    }
    saved = new Set(mine.data.ids);
    const items = list.data.items.filter((i) => category !== "saved" || saved.has(i.id));
    chips();
    $("opList").replaceChildren(...items.map(card));
    $("opCount").textContent = "Табылды: " + items.length;
    if (items.length) return;
    if (category === "saved" && !saved.size) state("Сізде әзірге сақталған бағдарламалар жоқ. Өзіңізге ұнаған мүмкіндіктерді сақтап, кейін қайта қараңыз.", "Мүмкіндіктерді қарау", reset);
    else state("Іздеу бойынша бағдарламалар табылмады", "Барлық мүмкіндіктерді көрсету", reset);
  }

  $("opForm").addEventListener("submit", (e) => { e.preventDefault(); load(); });
  $("q").addEventListener("input", () => { clearTimeout(delay); delay = setTimeout(load, 300); });
  FILTERS.slice(1).forEach((id) => $(id).addEventListener("change", load));
  load();
})();
