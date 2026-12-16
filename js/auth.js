"use strict";
const TOKEN_KEY = "yourpath_token";
const NAME_KEY = "yourpath_name";

async function api(path, options) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = "Bearer " + token;
  try {
    const res = await fetch(path, Object.assign({}, options, { headers }));
    let data = {};
    try { data = await res.json(); } catch (e) { /* бос жауап */ }
    return { ok: res.ok, status: res.status, detail: data.detail || {}, data };
  } catch (e) {
    return { ok: false, status: 0, detail: { message: "Серверге қосылу мүмкін болмады. Сервер қосулы ма?" }, data: {} };
  }
}

function fieldError(form, name, message) {
  const hint = form.querySelector('[data-error-for="' + name + '"]');
  const input = form.elements[name];
  if (hint) { hint.textContent = message || ""; hint.hidden = !message; }
  if (input) { input.classList.toggle("bad", !!message); input.setAttribute("aria-invalid", message ? "true" : "false"); }
}

function formMessage(form, message, ok) {
  const box = form.querySelector("[data-form-error]");
  if (!box) return;
  box.textContent = message || "";
  box.hidden = !message;
  box.classList.toggle("ok", !!ok);
}

function applyServerErrors(form, names, detail) {
  const errors = detail.errors || {};
  names.forEach((n) => fieldError(form, n, errors[n]));
  formMessage(form, detail.message || "Қате орын алды");
}

// ---------- Құпиясөзді көрсету / жасыру (көз белгісі) ----------
document.querySelectorAll(".eye").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = btn.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", show ? "true" : "false");
    btn.setAttribute("aria-label", show ? "Құпиясөзді жасыру" : "Құпиясөзді көрсету");
    input.focus();
  });
});

// ---------- Кіру ----------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  if (new URLSearchParams(location.search).get("registered")) {
    formMessage(loginForm, "Тіркелу сәтті өтті. Енді жүйеге кіруіңізге болады.", true);
  }
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = loginForm;
    const email = f.elements.email.value.trim().toLowerCase();
    const password = f.elements.password.value;
    formMessage(f, "");
    fieldError(f, "email", !email ? "Электрондық поштаны енгізіңіз" : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? "" : "Электрондық пошта дұрыс емес");
    fieldError(f, "password", password ? "" : "Құпиясөзді енгізіңіз");
    if (!email || !password || f.elements.email.classList.contains("bad")) { formMessage(f, "Өрістерді дұрыс толтырыңыз"); return; }
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    const r = await api("/api/login", { method: "POST", body: JSON.stringify({ email, password }) });
    btn.disabled = false;
    if (r.ok) {
      localStorage.setItem(TOKEN_KEY, r.data.token);
      localStorage.setItem(NAME_KEY, r.data.full_name);
      localStorage.setItem("yourpath_login", email);
      if (r.data.first_login) sessionStorage.setItem("yourpath_first", "1");
      location.href = "index.html";
    } else {
      applyServerErrors(f, ["email", "password"], r.detail);
    }
  });
}

// ---------- Тіркелу ----------
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  const NAMES = ["full_name", "email", "password", "password2"];
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = registerForm;
    const v = {};
    NAMES.forEach((n) => { v[n] = f.elements[n].value; });
    v.full_name = v.full_name.trim(); v.email = v.email.trim().toLowerCase();
    const err = {};
    if (!v.full_name) err.full_name = "Аты-жөніңізді енгізіңіз";
    if (!v.email) err.email = "Электрондық поштаны енгізіңіз";
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) err.email = "Электрондық пошта дұрыс емес";
    if (!v.password) err.password = "Құпиясөзді енгізіңіз";
    else if (v.password.length < 8) err.password = "Құпиясөз кемінде 8 таңба болуы керек";
    else if (!/\d/.test(v.password) || !/[^\d\W_]/u.test(v.password)) err.password = "Құпиясөзде әріп пен сан болуы керек";
    if (!v.password2) err.password2 = "Құпиясөзді қайталаңыз";
    else if (v.password !== v.password2) err.password2 = "Құпиясөздер сәйкес келмейді";
    NAMES.forEach((n) => fieldError(f, n, err[n]));
    if (Object.keys(err).length) { formMessage(f, "Өрістерді дұрыс толтырыңыз"); return; }
    formMessage(f, "");
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    const r = await api("/api/register", { method: "POST", body: JSON.stringify(v) });
    btn.disabled = false;
    if (r.ok) {
      formMessage(f, "Тіркелу сәтті өтті! Кіру бетіне өтіп жатырсыз...", true);
      setTimeout(() => { location.href = "login.html?registered=1"; }, 1200);
    } else {
      applyServerErrors(f, NAMES, r.detail);
    }
  });
}

if (document.body.dataset.protected === "true") {
  (async () => {
    const toLogin = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(NAME_KEY); location.replace("login.html"); };
    if (!localStorage.getItem(TOKEN_KEY)) return toLogin();
    const r = await api("/api/me");
    if (!r.ok) return toLogin();
    localStorage.setItem("yourpath_login", r.data.login);
    window.yourpathUser = r.data;
    document.dispatchEvent(new CustomEvent("yourpath:user", { detail: r.data }));
    const slot = document.getElementById("authSlot");
    if (slot) {
      const name = document.createElement("a");
      name.href = "profile.html";
      name.setAttribute("aria-label", "Жеке кабинет");
      name.className = "sm";
      name.style.fontWeight = "600";
      name.style.color = "#334155";
      name.textContent = r.data.full_name;
      const out = document.createElement("button");
      out.className = "btn b2";
      out.type = "button";
      out.textContent = "Шығу";
      out.addEventListener("click", async () => { await api("/api/logout", { method: "POST" }); toLogin(); });
      slot.style.alignItems = "center";
      slot.append(name, out);
    }
    document.body.style.visibility = "visible";
    if (sessionStorage.getItem("yourpath_first") === "1") { sessionStorage.removeItem("yourpath_first"); showWelcome(); }
  })();
}

// ---------- Бірінші кіргеннен кейінгі қош келдіңіз терезесі ----------
function showWelcome() {
  const ov = document.createElement("div");
  ov.className = "ov";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.innerHTML =
    '<div class="modal"><div class="av" style="width:4rem;height:4rem;margin:0 auto 1.1rem;font-size:1.5rem">YP</div>' +
    "<h2>YOURPATH-қа қош келдіңіз!</h2>" +
    "<p>Өзіңіз туралы ақпаратты толтырыңыз, сонда біз сіздің мүмкіндіктеріңізге, қызығушылықтарыңызға және білім беру мақсаттарыңызға сай университеттерді таңдап береміз.</p>" +
    '<a class="btn b1" href="profile.html" style="width:100%">Профильді толтыру</a>' +
    '<button class="btn b2" type="button" id="welcomeClose" style="width:100%;margin-top:10px;border-color:transparent">Кейінірек</button></div>';
  document.body.append(ov);
  const close = () => ov.remove();
  ov.querySelector("#welcomeClose").addEventListener("click", close);
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }, { once: true });
}
