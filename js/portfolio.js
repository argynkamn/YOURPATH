"use strict";
(function () {
  if (typeof document === "undefined") return;
  const $ = (id) => document.getElementById(id);
  if (!$("cats")) return;

  const CATS = [
    { id: "passport", label: "Паспорт көшірмесі", hint: "Жеке куәлік немесе паспорттың беттері" },
    { id: "diploma", label: "Аттестат / диплом және транскрипт", hint: "Бағалар көрсетілген құжат" },
    { id: "language", label: "IELTS немесе TOEFL нәтижесі", hint: "Тілдік сертификат" },
    { id: "motivation", label: "Мотивациялық хат", hint: "Университетке арналған хат" },
    { id: "recommendation", label: "Ұсыным хаттары", hint: "Мұғалім немесе жетекшіден" },
    { id: "cv", label: "CV (түйіндеме)", hint: "Жаңартылған түйіндеме" },
    { id: "sat", label: "SAT нәтижесі", hint: "Қажет болса" },
    { id: "portfolio_work", label: "Портфолио (дизайн жұмыстары)", hint: "Жұмыстар жинағы" },
    { id: "other", label: "Басқа құжаттар", hint: "Грамоталар, сертификаттар, т.б." }
  ];
  const params = new URLSearchParams(location.search);
  const from = params.get("from");
  const fromId = params.get("id");
  let docs = [], busy = false, editing = null, pendingDelete = null, toastTimer;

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
  function formMsg(text) { const b = $("formMsg"); b.textContent = text || ""; b.hidden = !text; }
  function fieldErr(id, text) {
    const e = $(id); e.textContent = text || ""; e.hidden = !text;
  }
  function size(n) {
    if (!n) return "";
    return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " КБ" : (n / 1024 / 1024).toFixed(1) + " МБ";
  }
  function dateText(v) {
    const d = new Date(v);
    if (isNaN(d)) return "";
    const p2 = (x) => String(x).padStart(2, "0");
    return p2(d.getDate()) + "." + p2(d.getMonth() + 1) + "." + d.getFullYear();
  }
  function auth(extra) {
    return Object.assign({ Authorization: "Bearer " + localStorage.getItem("yourpath_token"), Accept: "application/json" }, extra || {});
  }
  async function call(method, path, body) {
    try {
      const res = await fetch(path, { method, headers: auth(), body });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, data };
    } catch (e) {
      return { ok: false, data: { detail: { message: "Сервермен байланыс орнату мүмкін болмады." } } };
    }
  }
  const detail = (r) => (r.data && r.data.detail) || {};

  // Production-да файл қоймаға тікелей жүктеледі (Vercel 4.5 МБ-тан үлкен сұранысты қабылдамайды)
  async function attachFile(fd, file) {
    const fail = "Файлды жүктеу мүмкін болмады.";
    try {
      const res = await fetch("/api/portfolio/uploads", {
        method: "POST", headers: auth({ "Content-Type": "application/json" }),
        body: JSON.stringify({ file_name: file.name, size: file.size })
      });
      const data = await res.json();
      if (!res.ok) return (data.detail && data.detail.message) || fail;
      if (data.mode !== "direct") { fd.append("file", file); return ""; }
      const put = await fetch(data.url, { method: "PUT", headers: { "Content-Type": data.content_type }, body: file });
      if (!put.ok) return fail;
      fd.append("upload_key", data.key);
      fd.append("file_name", file.name);
      return "";
    } catch (e) {
      return fail;
    }
  }

  // ---------- Қайту батырмасы ----------
  (function backLink() {
    const b = $("backBtn");
    if (from === "university" && /^\d+$/.test(fromId || "")) {
      b.textContent = "Университетке оралу"; b.href = "university.html?id=" + fromId; b.hidden = false;
    } else if (from === "goals") {
      b.textContent = "My Goals-ке оралу"; b.href = "goals.html"; b.hidden = false;
    }
  })();

  // ---------- Форма ----------
  function fillCategories(selected, lock) {
    const sel = $("fCategory");
    sel.replaceChildren(...CATS.map((c) => {
      const o = el("option", "", c.label); o.value = c.id;
      const taken = c.id !== "other" && docs.some((d) => d.category === c.id);
      if (taken && !lock) o.textContent = c.label + " (бар)";
      return o;
    }));
    sel.value = selected || CATS[0].id;
    sel.disabled = !!lock;
  }
  function mode() { return document.querySelector('input[name="fMode"]:checked').value; }
  function syncMode() {
    const link = mode() === "link";
    $("fileWrap").hidden = link; $("urlWrap").hidden = !link;
  }
  function openForm(category, replaceDoc) {
    editing = replaceDoc || null;
    pageMsg(""); formMsg("");
    ["eCategory", "eTitle", "eFile", "eUrl"].forEach((id) => fieldErr(id, ""));
    const firstFree = CATS.find((c) => c.id === "other" || !docs.some((d) => d.category === c.id));
    fillCategories(editing ? editing.category : (category || (firstFree && firstFree.id)), !!editing);
    $("formTitle").textContent = editing ? "Құжатты ауыстыру" : "Құжат қосу";
    $("fTitle").value = editing ? editing.title : "";
    $("fUrl").value = ""; $("fFile").value = "";
    document.querySelector('input[name="fMode"][value="file"]').checked = true;
    syncMode();
    $("formBox").hidden = false;
    $("formBox").scrollIntoView({ behavior: "smooth", block: "start" });
    $("fCategory").disabled ? $("fTitle").focus() : $("fCategory").focus();
  }
  function closeForm() { $("formBox").hidden = true; editing = null; }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    ["eCategory", "eTitle", "eFile", "eUrl"].forEach((id) => fieldErr(id, ""));
    formMsg("");
    const m = mode();
    const category = editing ? editing.category : $("fCategory").value;
    const title = $("fTitle").value.trim();
    const url = $("fUrl").value.trim();
    const file = $("fFile").files[0];
    let bad = false;
    if (!category) { fieldErr("eCategory", "Санатты таңдаңыз"); bad = true; }
    if (title.length > 120) { fieldErr("eTitle", "Атау ең көбі 120 таңба болуы керек"); bad = true; }
    if (m === "file") {
      if (!file) { fieldErr("eFile", "Файлды таңдаңыз"); bad = true; }
      else if (!/\.(pdf|jpe?g|png|docx?)$/i.test(file.name)) { fieldErr("eFile", "Тек PDF, JPG, PNG, DOC, DOCX файлдары рұқсат етілген"); bad = true; }
      else if (file.size > 10 * 1024 * 1024) { fieldErr("eFile", "Файл көлемі 10 МБ-тан аспауы керек"); bad = true; }
    } else if (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url) && !/^https?:\/\/localhost/i.test(url)) {
      fieldErr("eUrl", url ? "Сілтеме http:// немесе https:// деп басталуы керек" : "Сілтемені енгізіңіз"); bad = true;
    }
    if (bad) { formMsg("Өрістерді дұрыс толтырыңыз"); return; }

    const fd = new FormData();
    if (!editing) fd.append("category", category);
    fd.append("title", title);
    fd.append("storage", m);
    busy = true; $("saveBtn").disabled = true;
    if (m !== "file") fd.append("url", url);
    else {
      const err = await attachFile(fd, file);
      if (err) { busy = false; $("saveBtn").disabled = false; fieldErr("eFile", err); formMsg(err); return; }
    }
    const r = editing
      ? await call("PUT", "/api/portfolio/documents/" + editing.id, fd)
      : await call("POST", "/api/portfolio/documents", fd);
    busy = false; $("saveBtn").disabled = false;
    if (!r.ok) {
      const d = detail(r), er = d.errors || {};
      fieldErr("eCategory", er.category); fieldErr("eTitle", er.title); fieldErr("eFile", er.file); fieldErr("eUrl", er.url);
      formMsg(d.message || "Құжатты сақтау мүмкін болмады.");
      return;
    }
    const doc = r.data.document;
    docs = editing ? docs.map((x) => (x.id === doc.id ? doc : x)) : docs.concat(doc);
    toast(editing ? "Құжат ауыстырылды" : "Құжат қосылды");
    closeForm(); render();
  }

  async function remove(d) {
    if (busy) return;
    if (pendingDelete !== d.id) { pendingDelete = d.id; render(); return; }
    busy = true; pageMsg("");
    const r = await call("DELETE", "/api/portfolio/documents/" + d.id);
    if (r.ok) { docs = docs.filter((x) => x.id !== d.id); toast("Құжат жойылды"); }
    else pageMsg(detail(r).message || "Құжатты жою мүмкін болмады.");
    pendingDelete = null; busy = false; render();
  }

  // ---------- Көрініс ----------
  function docRow(d) {
    const row = el("div", "docrow2");
    const name = el("div", "docname");
    const t = el("span", "", d.title);
    const meta = el("small", "sm", (d.storage === "file" ? (d.file_name && d.file_name !== d.title ? d.file_name : "Файл") + (d.file_size ? " · " + size(d.file_size) : "") : "Сілтеме") + " · " + dateText(d.created_at));
    meta.style.display = "block";
    name.append(t, meta);
    const side = el("div", "docact");
    const view = el("button", "btn b2 mini", "Қарау"); view.type = "button";
    view.addEventListener("click", () => ypViewDoc(d, toast));
    side.append(view);
    if (d.category !== "other") {
      const rep = el("button", "btn b2 mini", "Ауыстыру"); rep.type = "button";
      rep.addEventListener("click", () => openForm(d.category, d));
      side.append(rep);
    }
    const del = el("button", "btn b2 mini", pendingDelete === d.id ? "Растау: жою" : "Жою"); del.type = "button";
    if (pendingDelete === d.id) del.style.cssText = "border-color:#D14343;color:#7A1414";
    del.addEventListener("click", () => remove(d));
    side.append(del);
    row.append(name, side);
    return row;
  }
  function render() {
    const real = CATS.filter((c) => c.id !== "other");
    const done = real.filter((c) => docs.some((d) => d.category === c.id)).length;
    const pct = Math.round((done / real.length) * 100);
    $("sumTxt").textContent = done + " / " + real.length + " санат · " + pct + "%";
    $("sumPg").style.setProperty("--v", pct);
    $("cats").replaceChildren(...CATS.map((c) => {
      const list = docs.filter((d) => d.category === c.id);
      const card = el("article", "glass card pf-cat");
      const head = el("div", "bar"); head.style.margin = "0";
      const left = el("div");
      left.append(el("h3", "", c.label), el("span", "sm", c.hint));
      const has = list.length > 0;
      const tag = c.id === "other" ? (has ? "t-ok" : "t-mid") : (has ? "t-ok" : "t-mid");
      head.append(left, el("span", "tg " + tag, c.id === "other" ? (has ? list.length + " құжат" : "Бос") : (has ? "Дайын" : "Жүктелмеген")));
      card.append(head);
      list.forEach((d) => card.append(docRow(d)));
      if (c.id === "other" || !has) {
        const add = el("button", "btn " + (has ? "b2" : "b3") + " mini", "+ Қосу"); add.type = "button";
        add.style.cssText = "align-self:flex-start;margin-top:8px";
        add.addEventListener("click", () => openForm(c.id));
        card.append(add);
      }
      return card;
    }));
  }

  async function start() {
    const r = await call("GET", "/api/portfolio/documents");
    $("statusMsg").hidden = true;
    $("pfMain").hidden = false;
    if (!r.ok) { pageMsg("Құжаттарды серверден жүктеу мүмкін болмады. Бетті жаңартып көріңіз."); $("addBtn").disabled = true; return; }
    docs = r.data.documents || [];
    render();
    const cat = params.get("category"), rep = params.get("replace"), add = params.get("add");
    if (rep && /^\d+$/.test(rep)) { const d = docs.find((x) => x.id === Number(rep)); if (d) openForm(d.category, d); }
    else if (cat && CATS.some((c) => c.id === cat)) openForm(cat, cat !== "other" ? docs.find((x) => x.category === cat) : null);
    else if (add === "1") openForm();
  }

  $("addBtn").addEventListener("click", () => openForm());
  $("cancelBtn").addEventListener("click", closeForm);
  $("docForm").addEventListener("submit", submit);
  document.querySelectorAll('input[name="fMode"]').forEach((r) => r.addEventListener("change", syncMode));
  if (window.yourpathUser) start();
  else document.addEventListener("yourpath:user", start, { once: true });
})();
