"use strict";
const YP_UNIS = [
  {
    id: 1,
    name: "University of Debrecen",
    place: "Венгрия · Дебрецен",
    region: "Еуропа",
    field: "IT",
    fieldLabel: "Информатика",
    keywords: ["it", "информатика", "computer science", "бағдарламалау", "ақпараттық технологиялар"],
    cost: "~€4 500 / жыл",
    usd: 5000,
    sch: "Бар (Stipendium Hungaricum)",
    grant: true,
    gpa: 3.0,
    ielts: 5.5,
    levels: ["Бакалавриат", "Магистратура"]
  },
  {
    id: 2,
    name: "Kyungpook National University",
    place: "Корея · Тэгу",
    region: "Азия",
    field: "Инженерия",
    fieldLabel: "Инженерия",
    keywords: ["инженерия", "engineering", "техника", "механика"],
    cost: "~$4 000 / жыл",
    usd: 4000,
    sch: "Бар (GKS)",
    grant: true,
    gpa: 3.0,
    ielts: 5.5,
    levels: ["Бакалавриат", "Магистратура", "Докторантура"]
  },
  {
    id: 3,
    name: "Technical University of Munich",
    place: "Германия · Мюнхен",
    region: "Еуропа",
    field: "IT",
    fieldLabel: "Информатика",
    keywords: ["it", "информатика", "computer science", "бағдарламалау", "ақпараттық технологиялар"],
    cost: "~€3 000 / жыл",
    usd: 3300,
    sch: "Бар (DAAD)",
    grant: true,
    gpa: 3.7,
    ielts: 6.5,
    levels: ["Бакалавриат", "Магистратура", "Докторантура"]
  },
  {
    id: 4,
    name: "University of Toronto",
    place: "Канада · Торонто",
    region: "Солтүстік Америка",
    field: "IT",
    fieldLabel: "Информатика",
    keywords: ["it", "информатика", "computer science", "бағдарламалау", "ақпараттық технологиялар"],
    cost: "~$45 000 / жыл",
    usd: 45000,
    sch: "Бар (шектеулі)",
    grant: true,
    gpa: 3.8,
    ielts: 6.5,
    levels: ["Бакалавриат", "Магистратура", "Докторантура"]
  },
  {
    id: 5,
    name: "Tallinn University of Technology",
    place: "Эстония · Таллин",
    region: "Еуропа",
    field: "IT",
    fieldLabel: "Информатика",
    keywords: ["it", "информатика", "computer science", "бағдарламалау", "ақпараттық технологиялар"],
    cost: "~€4 000 / жыл",
    usd: 4400,
    sch: "Бар",
    grant: true,
    gpa: 2.8,
    ielts: 6.0,
    levels: ["Бакалавриат", "Магистратура"]
  },
  {
    id: 6,
    name: "Masaryk University",
    place: "Чехия · Брно",
    region: "Еуропа",
    field: "Бизнес",
    fieldLabel: "Бизнес",
    keywords: ["бизнес", "business", "экономика", "экономика және қаржы", "менеджмент"],
    cost: "~€3 500 / жыл",
    usd: 3800,
    sch: "Жоқ",
    grant: false,
    gpa: 2.8,
    ielts: 5.5,
    levels: ["Бакалавриат", "Магистратура"]
  },
  {
    id: 7,
    name: "Semmelweis University",
    place: "Венгрия · Будапешт",
    region: "Еуропа",
    field: "Медицина",
    fieldLabel: "Медицина",
    keywords: ["медицина", "medicine", "медициналық", "денсаулық сақтау"],
    cost: "~€15 000 / жыл",
    usd: 16500,
    sch: "Бар (Stipendium Hungaricum)",
    grant: true,
    gpa: 3.3,
    ielts: 6.0,
    levels: ["Бакалавриат"]
  },
  {
    id: 8,
    name: "Politecnico di Milano",
    place: "Италия · Милан",
    region: "Еуропа",
    field: "Дизайн және өнер",
    fieldLabel: "Дизайн және өнер",
    keywords: ["дизайн", "design", "өнер", "art", "архитектура", "architecture", "графикалық дизайн"],
    cost: "~€4 000 / жыл",
    usd: 4400,
    sch: "Бар (университеттік және сыртқы гранттар)",
    grant: true,
    gpa: 3.0,
    ielts: 6.0,
    levels: ["Бакалавриат", "Магистратура"]
  },
  {
    id: 9,
    name: "University of Helsinki",
    place: "Финляндия · Хельсинки",
    region: "Еуропа",
    field: "Жаратылыстану ғылымдары",
    fieldLabel: "Жаратылыстану ғылымдары",
    keywords: ["жаратылыстану", "natural sciences", "science", "биология", "biology", "химия", "chemistry", "физика", "physics"],
    cost: "~€13 000 / жыл",
    usd: 14300,
    sch: "Бар (университеттік гранттар)",
    grant: true,
    gpa: 3.2,
    ielts: 6.5,
    levels: ["Бакалавриат", "Магистратура", "Докторантура"]
  }
];
const YP_CATS = [
  {
    id: "now",
    color: "#2BB88A",
    title: "Қазір сай",
    text: "Негізгі талаптары сіздің көрсеткіштеріңізге сәйкес"
  },
  {
    id: "target",
    color: "#F2A93B",
    title: "Мақсатты университеттер",
    text: "Түсу үшін кейбір көрсеткіштерді жақсарту керек"
  },
  {
    id: "extra",
    color: "#5B6CFF",
    title: "Қосымша нұсқалар",
    text: "Талаптары қолжетімдірек университеттер"
  }
];
const YP_COST = {
  "~$5 000 дейін": 5000,
  "~$15 000 дейін": 15000,
  "~$30 000 дейін": 30000
};
const YP_FIELD_GROUPS = {
  IT: ["it", "информатика", "computer science", "бағдарламалау", "ақпараттық технологиялар", "software"],
  "Инженерия": ["инженерия", "engineering", "техника", "механика"],
  "Бизнес": ["бизнес", "business", "экономика", "қаржы", "менеджмент"],
  "Медицина": ["медицина", "medicine", "медициналық", "денсаулық сақтау"],
  "Дизайн және өнер": ["дизайн", "design", "өнер", "art", "архитектура", "architecture", "графикалық дизайн"],
  "Жаратылыстану ғылымдары": ["жаратылыстану", "natural sciences", "science", "биология", "biology", "химия", "chemistry", "физика", "physics"]
};
const YP_DIRECTION_ALIASES = {
  "it": "IT",
  "ақпараттық технологиялар": "IT",
  "информатика": "IT",
  "engineering": "Инженерия",
  "техника": "Инженерия",
  "business": "Бизнес",
  "экономика": "Бизнес",
  "medicine": "Медицина",
  "дизайн": "Дизайн және өнер",
  "design": "Дизайн және өнер",
  "өнер": "Дизайн және өнер",
  "architecture": "Дизайн және өнер",
  "архитектура": "Дизайн және өнер",
  "natural sciences": "Жаратылыстану ғылымдары",
  "жаратылыстану": "Жаратылыстану ғылымдары"
};
function ypNormalize(value) {
  return String(value || "")
    .toLocaleLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function ypNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(String(value).replace(",", ".").trim());
  return Number.isFinite(n) ? n : null;
}
function ypFieldMatches(specialty, university) {
  const value = ypNormalize(specialty);
  if (!value) return true;
  const canonical = YP_DIRECTION_ALIASES[value]
    ? ypNormalize(YP_DIRECTION_ALIASES[value])
    : value;
  const terms = university.keywords || [
    university.field,
    university.fieldLabel
  ];
  return terms.some((term) => {
    const normalized = ypNormalize(term);
    return normalized &&
      (
        canonical === normalized ||
        (normalized.length > 3 && canonical.includes(normalized)) ||
        (canonical.length > 3 && normalized.includes(canonical))
      );
  });
}
function ypProfileIsComplete(profile) {
  if (!profile) return false;
  const required = [
    "full_name",
    "status",
    "country",
    "school",
    "gpa",
    "english",
    "specialty",
    "level",
    "year",
    "budget",
    "funding"
  ];
  if (profile.status !== "grad" && !String(profile.grade || "").trim()) {
    return false;
  }
  for (const key of required) {
    if (!String(profile[key] ?? "").trim()) return false;
  }
  return Array.isArray(profile.countries) &&
    profile.countries.length > 0;
}
function ypEvaluateUniversity(university, profile) {
  const userGpa = ypNumber(profile.gpa);
  const userIelts = ypNumber(profile.ielts);
  const requiredGpa = ypNumber(university.gpa);
  const requiredIelts = ypNumber(university.ielts);
  const missing = [];
  let gpaMet = true;
  let ieltsMet = true;
  if (requiredGpa !== null && userGpa !== null && userGpa < requiredGpa) {
    gpaMet = false;
    missing.push("GPA +" + (requiredGpa - userGpa).toFixed(1));
  }
  if (requiredIelts !== null) {
    if (userIelts === null) {
      ieltsMet = false;
      missing.push("IELTS " + requiredIelts.toFixed(1) + " қажет");
    } else if (userIelts < requiredIelts) {
      ieltsMet = false;
      missing.push("IELTS +" + (requiredIelts - userIelts).toFixed(1));
    }
  }
  const levelMet = !profile.level ||
    university.levels.includes(profile.level);
  if (!levelMet) {
    missing.push("Білім деңгейі сәйкес емес");
  }
  // Сәйкестік пайызы: GPA — 50%, IELTS — 40%, білім деңгейі — 10%.
  const score =
    (gpaMet
      ? 50
      : (userGpa !== null && requiredGpa > 0
          ? Math.max(0, 50 * userGpa / requiredGpa)
          : 0)) +

    (ieltsMet
      ? 40
      : (userIelts !== null && requiredIelts > 0
          ? Math.max(0, 40 * userIelts / requiredIelts)
          : 0)) +
    (levelMet ? 10 : 0);
  let category;
  if (gpaMet && ieltsMet && levelMet) {
    category = "now";
  } else if (score >= 60) {
    category = "target";
  } else {
    category = "extra";
  }
  return {
    ...university,
    match: Math.max(0, Math.min(100, Math.round(score))),
    cat: category,
    need: missing.length
      ? "Жетіспейді: " + missing.join(", ")
      : ""
  };
}
function ypFilter(list, f) {
  const words = ypNormalize(f.q).split(" ").filter(Boolean);
  return list.filter((u) =>
    (!f.region || f.region === "Барлығы" || u.region === f.region) &&
    (!f.cost || f.cost === "Кез келген" || u.usd <= YP_COST[f.cost]) &&
    (!f.level || u.levels.includes(f.level)) &&
    (!f.grant || u.grant) &&
    (!words.length || words.every((w) => ypNormalize([u.name, u.place, u.fieldLabel, u.field, (u.keywords || []).join(" ")].join(" ")).includes(w)))
  );
}
if (typeof module !== "undefined") {
  module.exports = {
    YP_UNIS,
    ypFilter,
    ypEvaluateUniversity,
    ypProfileIsComplete
  };
}
(function () {
  if (typeof document === "undefined") return;
  const gate = document.getElementById("gate");
  const finder = document.getElementById("finder");
  if (!gate || !finder) return;
  const $ = (id) => document.getElementById(id);
  const DEFAULTS = {
    fRegion: "Барлығы",
    fCost: "Кез келген",
    fLevel: "Бакалавриат"
  };
  let q = "";
  let allEvaluated = [];
  let profile = null;
  let evaluatedUniversities = [];
  let finderInitialized = false;
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function kv(dl, k, v) {
    dl.append(
      el("dt", "", k),
      el("dd", "", v)
    );
  }
  let goalIds = new Set();
  let toastTimer;
  function toast(text) {
    const t = $("toast");
    if (!t) return;
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function authHeaders(json) {
    const h = {
      Authorization: "Bearer " + localStorage.getItem("yourpath_token"),
      Accept: "application/json"
    };
    if (json) h["Content-Type"] = "application/json";
    return h;
  }
  async function loadGoals() {
    try {
      const res = await fetch("/api/goals", { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      goalIds = new Set(res.ok ? (data.goals || []).map((g) => g.university_id) : []);
    } catch (e) {
      goalIds = new Set();
    }
  }
  function paintGoalButton(btn, id) {
    const added = goalIds.has(id);
    btn.textContent = added ? "My Goals-те бар ✓" : "My Goals-ке қосу";
    btn.className = "btn " + (added ? "b2" : "b1");
    btn.setAttribute("aria-pressed", added ? "true" : "false");
  }
  async function toggleGoal(id, btn) {
    btn.disabled = true;
    const added = goalIds.has(id);
    try {
      const res = await fetch("/api/goals/" + id, added
        ? { method: "DELETE", headers: authHeaders() }
        : { method: "PUT", headers: authHeaders(true), body: JSON.stringify({ note: "" }) });
      if (!res.ok) throw new Error("goal");
      if (added) goalIds.delete(id); else goalIds.add(id);
      toast(added ? "My Goals тізімінен алынды" : "My Goals-ке қосылды");
    } catch (e) {
      toast("Әрекетті орындау мүмкін болмады. Қайталап көріңіз.");
    }
    btn.disabled = false;
    paintGoalButton(btn, id);
  }
  function card(u) {
    const a = el("article", "glass card");
    const head = el("div", "uni");
    const ring = el(
      "div",
      "ring" + (u.cat === "target" ? " mid" : "")
    );
    ring.style.setProperty("--v", u.match);
    ring.setAttribute("data-t", u.match + "%");
    const title = el("div");
    title.append(
      el("h3", "", u.name),
      el("span", "sm", u.place)
    );
    head.append(ring, title);
    const dl = el("dl", "kv");
    kv(dl, "Бағыт", u.fieldLabel);
    kv(dl, "Оқу құны", u.cost);
    kv(dl, "Стипендия", u.sch);
    kv(
      dl,
      "Талаптар",
      "GPA " + u.gpa.toFixed(1) + "+ · IELTS " + u.ielts.toFixed(1) + "+"
    );
    a.append(head, dl);
    if (u.need) {
      a.append(el("span", "tg t-mid", u.need));
    } else {
      a.append(
        el("span", "tg t-ok", "Негізгі талаптар орындалды")
      );
    }
    const row = el("div", "row");
    const details = el("a", "btn b2", "Толығырақ");
    details.href = "university.html?id=" + encodeURIComponent(u.id);
    details.setAttribute("aria-label", u.name + " туралы толық ақпарат");
    const goals = el("button", "btn", "");
    goals.type = "button";
    paintGoalButton(goals, u.id);
    goals.addEventListener("click", () => toggleGoal(u.id, goals));
    row.append(details, goals);
    a.append(row);
    return a;
  }
  function state() {
    return {
      region: $("fRegion").value,
      cost: $("fCost").value,
      level: $("fLevel").value,
      grant: $("fGrant").checked,
      q
    };
  }
  function render() {
    // Іздеу сұрауы бар болса — бүкіл каталог бойынша; жоқ болса — профиль бағыты бойынша таңдалған тізім
    const filtered = ypFilter(q ? allEvaluated : evaluatedUniversities, state());
    const out = [];
    YP_CATS.forEach((category) => {
      const items = filtered.filter(
        (u) => u.cat === category.id
      );
      if (!items.length) return;
      const head = el("div", "cat");
      const dot = el("span", "dot");
      dot.style.background = category.color;
      const title = el("div");
      title.append(
        el("h2", "", category.title),
        el("p", "sm", category.text)
      );
      head.append(dot, title);
      const grid = el("div", "g2");
      items.forEach((u) => {
        grid.append(card(u));
      });
      out.push(head, grid);
    });
    $("results").replaceChildren(...out);
    $("noRes").hidden = filtered.length > 0;
    $("qChip").hidden = !q;
    $("qText").textContent = q
      ? "Іздеу: «" + q + "»"
      : "";
  }
  function syncUrl() {
    const params = new URLSearchParams(location.search);
    if (q) params.set("q", q); else params.delete("q");
    const qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }
  function reset() {
    Object.keys(DEFAULTS).forEach((key) => {
      $(key).value = DEFAULTS[key];
    });
    $("fGrant").checked = false;
    q = "";
    $("fQuery").value = "";
    syncUrl();
    render();
  }
  function initFinder() {
    if (!finderInitialized) {
      Object.keys(DEFAULTS).forEach((key) => {
        $(key).value = DEFAULTS[key];
      });
      const params = new URLSearchParams(location.search);
      q = (params.get("q") || "").trim();
      $("fQuery").value = q;
      const applyAll = () => { q = $("fQuery").value.trim(); syncUrl(); render(); };
      $("applyBtn").addEventListener("click", applyAll);
      $("fQuery").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); applyAll(); } });
      $("clearBtn").addEventListener("click", reset);
      $("qClear").addEventListener("click", () => {
        q = "";
        $("fQuery").value = "";
        syncUrl();
        render();
      });
      finderInitialized = true;
    }
    render();
  }
  async function loadProfile() {
    const token = localStorage.getItem("yourpath_token");
    if (!token) {
      throw new Error("Авторизация токені табылмады");
    }
    const response = await fetch("/api/profile", {
      method: "GET",
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/json"
      }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        result.detail?.message ||
        "Профильді жүктеу мүмкін болмады"
      );
    }
    return result.profile || null;
  }
  function showGate(messageText) {
    gate.hidden = false;
    finder.hidden = true;
    const message = gate.querySelector("[data-gate-message]");
    if (message) {
      message.textContent = messageText ||
        "Университеттерді көру үшін алдымен жеке кабинетіңіздегі ақпаратты толтырыңыз.";
    }
  }
  async function start() {
    showGate("Профиль ақпараты тексерілуде...");
    try {
      profile = await loadProfile();
      if (!ypProfileIsComplete(profile)) {
        showGate(
          "Университеттерді көру үшін алдымен жеке кабинетіңіздегі ақпаратты толтырыңыз. Сіздің мәліметтеріңізге қарай университеттерді ұсынамыз."
        );
        return;
      }
      const params = new URLSearchParams(location.search);
      const showAll = params.get("all") === "1";
      const selectedDirection = params.get("direction");
      const directionForFilter = selectedDirection || profile.specialty;
      await loadGoals();
      allEvaluated = YP_UNIS.map((university) => ypEvaluateUniversity(university, profile));
      evaluatedUniversities = YP_UNIS
        .filter((university) =>
          showAll || ypFieldMatches(directionForFilter, university)
        )
        .map((university) =>
          ypEvaluateUniversity(university, profile)
        );
      gate.hidden = true;
      finder.hidden = false;
      initFinder();
    } catch (error) {
      showGate(
        error.message ||
        "Профильді тексеру мүмкін болмады. Жеке кабинетке кіріп, қайта көріңіз."
      );
    }
  }
  if (window.yourpathUser) {
    start();
  } else {
    document.addEventListener(
      "yourpath:user",
      start,
      { once: true }
    );
  }
  window.addEventListener("focus", () => {
    if (window.yourpathUser) {
      start();
    }
  });

})();