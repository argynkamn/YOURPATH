"use strict";
const YP_DOC_LABELS = {
  passport: "Паспорт көшірмесі",
  transcript: "Аттестат / диплом және транскрипт",
  language: "IELTS немесе TOEFL нәтижесі",
  motivation: "Мотивациялық хат",
  recs: "Ұсыным хаттары",
  cv: "CV (түйіндеме)",
  portfolio: "Портфолио (дизайн жұмыстары)",
  sat: "SAT нәтижесі",
};
const YP_BASE_DOCS = ["passport", "transcript", "language", "motivation", "recs", "cv"];

// Әр университет бойынша қосымша мәліметтер 
const YP_UNI_DETAILS = {
  1: { about: "Венгриядағы ірі зерттеу университеттерінің бірі. Халықаралық студенттерге ағылшын тілінде оқытылатын бағдарламалар бар.", specialties: ["Информатика", "Бағдарламалық инженерия", "Деректер ғылымы"], website: "https://unideb.hu", toefl: 72, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "03-15" }, { label: "Грант (Stipendium Hungaricum)", md: "01-15" }] },
  2: { about: "Оңтүстік Кореядағы ұлттық университет. Корея үкіметінің гранттары (GKS) арқылы оқуға мүмкіндік бар.", specialties: ["Машина жасау", "Электротехника", "Құрылыс инженериясы"], website: "https://en.knu.ac.kr", toefl: 80, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "09-10" }, { label: "Грант (GKS)", md: "03-01" }] },
  3: { about: "Германиядағы жетекші техникалық университеттердің бірі. Инженерия мен IT бағыттары танымал.", specialties: ["Информатика", "Электротехника", "Машина жасау", "Математика"], website: "https://www.tum.de", toefl: 88, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "01-15" }, { label: "Грант (DAAD)", md: "10-15" }] },
  4: { about: "Канададағы ірі зерттеу университеті, халықаралық студенттері көп.", specialties: ["Информатика", "Инженерия", "Экономика"], website: "https://www.utoronto.ca", toefl: 100, sat: 1300, docs: YP_BASE_DOCS.concat(["sat"]), deadlines: [{ label: "Өтінім қабылдау", md: "01-15" }, { label: "Грант / стипендия", md: "12-01" }] },
  5: { about: "Эстониядағы жетекші техникалық университет.", specialties: ["Ақпараттық технологиялар", "Киберқауіпсіздік", "Электроника"], website: "https://taltech.ee", toefl: 80, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "04-15" }, { label: "Грант / стипендия", md: "02-15" }] },
  6: { about: "Чехиядағы ірі мемлекеттік университеттердің бірі, Брно қаласында орналасқан.", specialties: ["Бизнес және менеджмент", "Экономика", "Қаржы"], website: "https://www.muni.cz", toefl: 72, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "04-30" }] },
  7: { about: "Будапештегі медициналық университет. Ағылшын тілінде оқытылатын медициналық бағдарламалары бар.", specialties: ["Жалпы медицина", "Стоматология", "Фармация"], website: "https://semmelweis.hu", toefl: 80, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "02-15" }, { label: "Грант (Stipendium Hungaricum)", md: "01-15" }] },
  8: { about: "Италиядағы жетекші техникалық университет. Дизайн, сәулет және инженерия бағыттары күшті.", specialties: ["Дизайн", "Сәулет", "Өнеркәсіптік дизайн"], website: "https://www.polimi.it", toefl: 78, sat: null, docs: YP_BASE_DOCS.concat(["portfolio"]), deadlines: [{ label: "Өтінім қабылдау", md: "02-28" }, { label: "Грант / стипендия", md: "03-31" }] },
  9: { about: "Финляндияның ең ірі университеті, жаратылыстану ғылымдары бойынша зерттеулерімен танымал.", specialties: ["Биология", "Химия", "Физика", "Математика"], website: "https://www.helsinki.fi", toefl: 92, sat: null, docs: YP_BASE_DOCS, deadlines: [{ label: "Өтінім қабылдау", md: "01-31" }, { label: "Грант / стипендия", md: "01-31" }] },
};

// ---------- Өңдеу функциялары ----------
function ypToNum(v) {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Number(String(v).replace(",", ".").trim());
  return Number.isFinite(n) ? n : null;
}

// URL-дағы ?id=... параметрін тексереді
function ypParseId(search) {
  const v = new URLSearchParams(search || "").get("id");
  return v && /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : null;
}

// Талаптарды пайдаланушы көрсеткіштерімен салыстырады (профиль null болса, барлығы «unknown»)
function ypRequirementRows(profile, u) {
  const p = profile || {};
  const gpa = ypToNum(p.gpa), ielts = ypToNum(p.ielts), toefl = ypToNum(p.toefl), sat = ypToNum(p.sat), budget = ypToNum(p.budget);
  const rows = [];
  // GPA
  rows.push({
    key: "gpa", label: "GPA", required: u.gpa.toFixed(1) + "+", user: gpa === null ? "—" : gpa.toFixed(1),
    status: gpa === null ? "unknown" : gpa >= u.gpa ? "ok" : "no",
    gap: gpa !== null && gpa < u.gpa ? "GPA +" + (u.gpa - gpa).toFixed(1) : "",
  });
  // Ағылшын тілі: IELTS не TOEFL
  const eng = { key: "english", label: "Ағылшын тілі", required: "IELTS " + u.ielts.toFixed(1) + "+" + (u.toefl ? " немесе TOEFL " + u.toefl + "+" : ""), user: "—", status: "unknown", gap: "" };
  const parts = [];
  if (ielts !== null) parts.push("IELTS " + ielts.toFixed(1));
  if (toefl !== null) parts.push("TOEFL " + toefl);
  if (parts.length) eng.user = parts.join(", ");
  const okI = ielts !== null && ielts >= u.ielts, okT = toefl !== null && u.toefl && toefl >= u.toefl;
  if (okI || okT) eng.status = "ok";
  else if (parts.length) {
    eng.status = "no";
    eng.gap = ielts !== null ? "IELTS +" + (u.ielts - ielts).toFixed(1) : "TOEFL +" + (u.toefl - toefl);
  }
  rows.push(eng);
  // SAT
  if (u.sat === null || u.sat === undefined) rows.push({ key: "sat", label: "SAT", required: "Қажет емес", user: sat === null ? "—" : String(sat), status: "na", gap: "" });
  else rows.push({ key: "sat", label: "SAT", required: u.sat + "+", user: sat === null ? "—" : String(sat), status: sat === null ? "unknown" : sat >= u.sat ? "ok" : "no", gap: sat !== null && sat < u.sat ? "SAT +" + (u.sat - sat) : "" });
  // Бюджет
  rows.push({ key: "budget", label: "Жылдық бюджет", required: "~$" + u.usd.toLocaleString("en-US").replace(/,/g, " "), user: budget === null ? "—" : "$" + budget.toLocaleString("en-US").replace(/,/g, " "),
    status: budget === null ? "unknown" : budget >= u.usd ? "ok" : "no", gap: budget !== null && budget < u.usd ? "бюджет +$" + Math.round(u.usd - budget) : "" });
  // Білім деңгейі
  const lvl = String(p.level || "");
  rows.push({ key: "level", label: "Білім деңгейі", required: u.levels.join(", "), user: lvl || "—", status: !lvl ? "unknown" : u.levels.includes(lvl) ? "ok" : "no", gap: lvl && !u.levels.includes(lvl) ? "деңгей сәйкес емес" : "" });
  return rows;
}

// Орындалған / тексерілетін талаптар саны («қажет емес» санамайды)
function ypSummary(rows) {
  const counted = rows.filter((r) => r.status !== "na");
  return { ok: counted.filter((r) => r.status === "ok").length, total: counted.length };
}

// Мерзімдерді күндер бойынша сұрыптайды: MM-DD бойынша келесі жақын күн
function ypDeadlines(list, today) {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return (list || []).map((d) => {
    const [m, day] = d.md.split("-").map(Number);
    let date = new Date(t.getFullYear(), m - 1, day);
    if (date < t) date = new Date(t.getFullYear() + 1, m - 1, day);
    return { label: d.label, date, days: Math.round((date - t) / 86400000) };
  }).sort((a, b) => a.days - b.days);
}

// Құжаттар дайындығы: тек осы университеттің тізіміндегі кілттер есептеледі
function ypDocsProgress(done, docs) {
  const valid = (done || []).filter((k) => docs.includes(k));
  return { done: valid.length, total: docs.length, percent: docs.length ? Math.round((valid.length / docs.length) * 100) : 0 };
}

// «Көрсеткіштерді жақсартсам» формасын тексереді (ережелер profile.js-тен: YP_RULES)
function ypValidateWhatIf(v) {
  const R = typeof YP_RULES !== "undefined" ? YP_RULES : null;
  const errors = {};
  const gpa = String(v.gpa || "").trim(), ielts = String(v.ielts || "").trim();
  const eg = R ? R.gpa(gpa) : "";
  if (eg) errors.gpa = eg;
  const ei = R ? R.ielts(ielts) : "";
  if (ei) errors.ielts = ei;
  return errors;
}

// Ескертпені тексереді (ең көбі 300 таңба)
function ypValidateNote(text) {
  return String(text || "").trim().length > 300 ? "Ескертпе ең көбі 300 таңба болуы керек" : "";
}

// ---------- Құжаттар: Portfolio-мен байланыс ----------
// Университет талап ететін құжат кілті → Portfolio-дағы құжат санаты
const YP_DOC_CATEGORY = {
  passport: "passport", transcript: "diploma", language: "language", motivation: "motivation",
  recs: "recommendation", cv: "cv", portfolio: "portfolio_work", sat: "sat",
};
// Қосымша (міндетті емес) құжаттар; қалғаны міндетті
const YP_OPTIONAL_DOCS = ["recs", "cv", "sat"];

// Құжат дайын болуы тек Portfolio-дағы нақты жазбаға байланысты: сол санатта құжат бар болса — «Дайын».
// Бір Portfolio құжаты бірнеше университетке автоматты түрде қолданылады (көшірме жасалмайды).
function ypDocReadiness(docKeys, portfolioDocs) {
  const docs = portfolioDocs || [];
  const rows = docKeys.map((k) => {
    const category = YP_DOC_CATEGORY[k];
    const doc = docs.find((x) => x.category === category) || null;
    return { key: k, label: YP_DOC_LABELS[k] || k, category, extra: YP_OPTIONAL_DOCS.includes(k), doc, done: !!doc, custom: false };
  });
  // Пайдаланушының өз қосымша құжаттары (Portfolio-да «қосымша» деп белгіленген, университет тізіміне кірмейтін санат)
  const used = new Set(rows.map((r) => r.category));
  docs.filter((x) => x.is_extra && (x.category === "other" || !used.has(x.category))).forEach((x) => {
    rows.push({ key: "custom-" + x.id, label: x.title, category: x.category, extra: true, doc: x, done: true, custom: true });
  });
  const req = rows.filter((r) => !r.extra);
  const ext = rows.filter((r) => r.extra && !r.custom);
  const reqDone = req.filter((r) => r.done).length, extDone = ext.filter((r) => r.done).length;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const reqPct = req.length ? pct(reqDone, req.length) : 100;
  const extPct = pct(extDone, ext.length);
  // Жалпы пайыз: міндетті 80%, қосымша 20% (қосымша жоқ болса — тек міндетті); міндетті құжат жетіспесе, 100% көрсетілмейді
  let overall = extPct === null ? reqPct : Math.round(reqPct * 0.8 + extPct * 0.2);
  if (reqDone < req.length) overall = Math.min(overall, 99);
  return { rows, required: { done: reqDone, total: req.length, percent: reqPct }, extra: { done: extDone, total: ext.length, percent: extPct }, overall };
}
// Portfolio құжатын ашуға болатын сілтеме (тек http/https)
function ypSafeUrl(u) {
  try {
    const x = new URL(String(u || ""));
    return x.protocol === "https:" || x.protocol === "http:" ? x.href : null;
  } catch (e) {
    return null;
  }
}

// Portfolio құжатын жаңа қойындыда ашады: сілтеме тікелей, файл авторизациямен жүктеліп ашылады
async function ypViewDoc(doc, notify) {
  const say = typeof notify === "function" ? notify : function () {};
  if (!doc) return;
  if (doc.storage === "link") {
    const url = ypSafeUrl(doc.url);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else say("Сілтеме дұрыс емес");
    return;
  }
  const win = window.open("", "_blank");
  try {
    const res = await fetch("/api/portfolio/documents/" + doc.id + "/file", {
      headers: { Authorization: "Bearer " + localStorage.getItem("yourpath_token") }
    });
    if (!res.ok) throw new Error("file");
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    if (win) win.location.href = href;
    else {
      const a = document.createElement("a");
      a.href = href; a.download = doc.file_name || "document"; a.click();
    }
    setTimeout(() => URL.revokeObjectURL(href), 60000);
  } catch (e) {
    if (win) win.close();
    say("Файлды ашу мүмкін болмады");
  }
}
if (typeof module !== "undefined") {
  module.exports = { YP_UNI_DETAILS, YP_DOC_LABELS, YP_DOC_CATEGORY, YP_OPTIONAL_DOCS, ypDocReadiness, ypSafeUrl, ypToNum, ypParseId, ypRequirementRows, ypSummary, ypDeadlines, ypDocsProgress, ypValidateWhatIf, ypValidateNote };
}
