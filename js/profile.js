"use strict";
const YP_NAME_RE = /^[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі' .-]+$/;
const YP_YEAR = new Date().getFullYear();
const ypIsNum = (v) => /^\d+([.,]\d+)?$/.test(String(v).trim());
const ypNum = (v) => Number(String(v).trim().replace(",", "."));

const YP_RULES = {
  full_name(v) {
    if (!v) return "Аты-жөніңізді енгізіңіз";
    if (v.length < 3 || !YP_NAME_RE.test(v)) return "Аты-жөні тек әріптерден тұруы керек";
    if (v.split(/\s+/).length < 2) return "Аты мен тегін жазыңыз";
    return "";
  },
  status(v) { return v ? "" : "Мәртебені таңдаңыз"; },
  grade(v, d) {
    if (d.status === "grad") return "";
    if (!v) return d.status ? (d.status === "school" ? "Сыныпты енгізіңіз" : "Курсты енгізіңіз") : "Алдымен мәртебені таңдаңыз";
    if (!/^\d+$/.test(v)) return "Тек бүтін сан енгізіңіз";
    const n = Number(v);
    if (d.status === "school" && (n < 1 || n > 11)) return "Сынып 1 мен 11 аралығында болуы керек";
    if (d.status === "student" && (n < 1 || n > 6)) return "Курс 1 мен 6 аралығында болуы керек";
    return "";
  },
  country(v) {
    if (!v) return "Тұратын елді енгізіңіз";
    return v.length < 2 || !YP_NAME_RE.test(v) ? "Елдің атын дұрыс енгізіңіз (тек әріптер)" : "";
  },
  school(v) {
    if (!v) return "Оқу орнының атауын енгізіңіз";
    return v.length < 3 || v.length > 120 ? "Атау 3-тен 120 таңбаға дейін болуы керек" : "";
  },
  gpa(v) {
    if (!v) return "GPA енгізіңіз";
    if (!ypIsNum(v)) return "GPA сан болуы керек (мысалы: 3.6)";
    const n = ypNum(v);
    return n < 0 || n > 4 ? "GPA 0 мен 4.0 аралығында болуы керек" : "";
  },
  english(v) { return v ? "" : "Ағылшын тілі деңгейін таңдаңыз"; },
  ielts(v) {
    if (!v) return "";
    if (!ypIsNum(v)) return "IELTS сан болуы керек (мысалы: 6.5)";
    const n = ypNum(v);
    return n < 0 || n > 9 || (n * 2) % 1 !== 0 ? "IELTS 0-ден 9-ға дейін, қадамы 0.5" : "";
  },
  toefl(v) {
    if (!v) return "";
    return /^\d+$/.test(v) && Number(v) <= 120 ? "" : "TOEFL 0-ден 120-ға дейінгі бүтін сан";
  },
  sat(v) {
    if (!v) return "";
    return /^\d+$/.test(v) && Number(v) >= 400 && Number(v) <= 1600 ? "" : "SAT 400-ден 1600-ге дейінгі бүтін сан";
  },
  achievements(v) { return v.length > 500 ? "Ең көбі 500 таңба (қазір " + v.length + ")" : ""; },
  specialty(v) {
    if (!v) return "Қалаған мамандықты енгізіңіз";
    return v.length < 2 || v.length > 80 || !/^[\p{L}\d' .,&()/-]+$/u.test(v) ? "Мамандық атауын дұрыс енгізіңіз" : "";
  },
  countries(v) { return v && v.length ? "" : "Кемінде бір елді немесе құрлықты таңдаңыз"; },
  level(v) { return v ? "" : "Білім деңгейін таңдаңыз"; },
  year(v) {
    if (!v) return "Түсу жылын енгізіңіз";
    if (!/^\d{4}$/.test(v)) return "Жылды 4 санмен жазыңыз (мысалы: " + (YP_YEAR + 1) + ")";
    const n = Number(v);
    return n < YP_YEAR || n > YP_YEAR + 6 ? "Түсу жылы " + YP_YEAR + " мен " + (YP_YEAR + 6) + " аралығында болуы керек" : "";
  },
  budget(v) {
    if (!v) return "Жылдық бюджетті енгізіңіз";
    if (!ypIsNum(v)) return "Бюджет сан болуы керек (мысалы: 10000)";
    const n = ypNum(v);
    return n > 200000 ? "Бюджет 0 мен 200 000 аралығында болуы керек" : "";
  },
  funding(v) { return v ? "" : "Қаржыландыру түрін таңдаңыз"; },
};
const YP_ORDER = ["full_name", "status", "grade", "country", "school", "gpa", "english", "ielts", "toefl", "sat", "achievements",
  "specialty", "countries", "level", "year", "budget", "funding"];
const YP_REQUIRED = ["full_name", "status", "grade", "country", "school", "gpa", "english", "specialty", "countries", "level", "year", "budget", "funding"];
const YP_SECTIONS = {
  main: ["full_name", "status", "grade", "country"],
  edu: ["school", "gpa", "english", "ielts", "toefl", "sat", "achievements"],
  pref: ["specialty", "countries", "level", "year", "budget", "funding"],
};
if (typeof module !== "undefined") module.exports = { YP_RULES, YP_ORDER, YP_REQUIRED, YP_SECTIONS };

// ---------- Бет ----------
(function () {
  if (typeof document === "undefined") return;
  const form = document.getElementById("profileForm");
  if (!form) return;
  const $ = (s) => document.querySelector(s);
  const TEXT = ["full_name", "status", "grade", "country", "school", "gpa", "english", "ielts", "toefl", "sat", "achievements", "specialty", "level", "year", "budget"];
  let saved = null;
  let key = "yourpath_profile_guest";
  let locked = false;

  function updateOptionalScores() {
    const checkbox = $("#showOtherTests");
    const fields = $("#otherTestsFields");
    if (!checkbox || !fields) return;
    fields.hidden = !checkbox.checked;
    form.elements.toefl.disabled = locked || fields.hidden;
    form.elements.sat.disabled = locked || fields.hidden;
  }

  function syncOptionalScores(d) {
    const checkbox = $("#showOtherTests");
    if (checkbox) checkbox.checked = !!(d && (d.toefl || d.sat));
    updateOptionalScores();
  }

  function read() {
    const d = {};
    TEXT.forEach((n) => { d[n] = (form.elements[n].value || "").trim(); });
    d.countries = Array.from(form.querySelectorAll('input[name="countries"]:checked')).map((i) => i.value);
    const f = form.querySelector('input[name="funding"]:checked');
    d.funding = f ? f.value : "";
    return d;
  }
  function write(d) {
    d = d || {};
    TEXT.forEach((n) => { form.elements[n].value = d[n] || ""; });
    syncOptionalScores(d);
    form.querySelectorAll('input[name="countries"]').forEach((i) => { i.checked = (d.countries || []).includes(i.value); });
    form.querySelectorAll('input[name="funding"]').forEach((i) => { i.checked = d.funding === i.value; });
    applyStatus();
    updateCount();
  }
  function firstEl(name) { return form.querySelector('[name="' + name + '"]'); }
  function showErr(name, msg) {
    const hint = form.querySelector('[data-error-for="' + name + '"]');
    if (hint) { hint.textContent = msg || ""; hint.hidden = !msg; }
    const el = firstEl(name);
    if (el && el.type !== "checkbox" && el.type !== "radio") {
      el.classList.toggle("bad", !!msg);
      el.setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }
  function message(text, ok) {
    const box = $("#formMsg");
    box.textContent = text || "";
    box.hidden = !text;
    box.classList.toggle("ok", !!ok);
  }
  function validateAll() {
    const d = read();
    const errors = {};
    YP_ORDER.forEach((n) => {
      const e = YP_RULES[n](d[n], d);
      showErr(n, e);
      if (e) errors[n] = e;
    });
    return errors;
  }
  function applyStatus() {
    const s = form.elements.status.value;
    const grade = form.elements.grade;
    const label = $("#gradeLabel");
    label.textContent = s === "student" ? "Курс (1–6)" : s === "school" ? "Сынып (1–11)" : "Сынып немесе курс";
    if (s === "grad") { grade.value = ""; showErr("grade", ""); }
    grade.disabled = locked || s === "grad";
    grade.placeholder = s === "grad" ? "Түлекке қажет емес" : "Мысалы: 2";
  }
  function updateCount() {
    $("#achCount").textContent = form.elements.achievements.value.length + " / 500";
  }
  function progress() {
    const d = read();
    const req = YP_REQUIRED.filter((n) => !(n === "grade" && d.status === "grad"));
    const ok = req.filter((n) => !YP_RULES[n](d[n], d));
    const pct = Math.round((ok.length / req.length) * 100);
    const ring = $("#profRing");
    ring.style.setProperty("--v", pct);
    ring.setAttribute("data-t", pct + "%");
    Object.keys(YP_SECTIONS).forEach((s) => {
      const names = YP_SECTIONS[s].filter((n) => !(n === "grade" && d.status === "grad"));
      const done = names.every((n) => (YP_REQUIRED.includes(n) ? true : true) && !YP_RULES[n](d[n], d));
      const tag = document.querySelector('[data-sec-tag="' + s + '"]');
      tag.textContent = done ? "Дайын" : "Толтырылмаған";
      tag.className = "tg " + (done ? "t-ok" : "t-mid");
    });
  }
  function setLocked(b) {
    locked = b;
    form.querySelectorAll("input,select,textarea").forEach((e) => { e.disabled = b; });
    updateOptionalScores();
    applyStatus();
    $("#editBtn").hidden = !b;
    $("#saveBtn").hidden = b;
    $("#clearBtn").hidden = b;
    $("#cancelBtn").hidden = b || !saved;
  }
  function clearErrors() { YP_ORDER.forEach((n) => showErr(n, "")); message(""); }
  function toast(t) {
    const el = $("#toast");
    el.textContent = t;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2200);
  }


  // Профильдегі өзгерістерді бақылау
  function onChange(e) {
    if (locked) return;

    if (e.target.name === "status") {
      applyStatus();
    }

    if (e.target.id === "showOtherTests") {
      updateOptionalScores();
      if (!e.target.checked) {
        form.elements.toefl.value = "";
        form.elements.sat.value = "";
        showErr("toefl", "");
        showErr("sat", "");
      } else {
        form.elements.toefl.focus();
      }
    }

    updateCount();

    const name = e.target.name;

    if (name && YP_RULES[name]) {
      const data = read();
      let error = YP_RULES[name](data[name], data);
      const optionalCheckbox = form.querySelector('[data-optional-for="' + name + '"]');
      if (optionalCheckbox && optionalCheckbox.checked && !data[name]) {
        error = "Нәтижені енгізіңіз немесе белгіні алып тастаңыз";
      }
      showErr(name, error);
    }

    progress();
  }

  // Профильді PostgreSQL-ге сақтау
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (locked) return;

    const errors = validateAll();
    const names = Object.keys(errors);

    if (names.length) {
      const firstName = YP_ORDER.find((n) => errors[n]);

      message("Қате бар өрістерді түзетіңіз.");

      const el = firstEl(firstName);

      if (el) {
        el.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
        el.focus({ preventScroll: true });
      }

      progress();
      return;
    }

    const data = read();
    const btn = $("#saveBtn");

    btn.disabled = true;

    try {
      const result = await api("/api/profile", {
        method: "PUT",
        body: JSON.stringify(data)
      });

      if (!result.ok) {
        const serverErrors = result.detail?.errors || {};

        Object.keys(serverErrors).forEach((name) => {
          showErr(name, serverErrors[name]);
        });

        message(
          result.detail?.message ||
          "Профильді сақтау кезінде қате пайда болды."
        );

        return;
      }

      saved = data;

      setLocked(true);

      message(
    "Профиль деректері сақталды.",
    true
    );
      toast("Профиль сәтті сақталды");
      progress();

    } catch (error) {
      message("Сервермен байланыс орнату мүмкін болмады.");
    } finally {
      btn.disabled = false;
    }
  });

  // Өңдеу батырмасы
  $("#editBtn").addEventListener("click", () => {
    setLocked(false);
    message("");
    form.elements.full_name.focus();
  });

  // Өзгерістерден бас тарту
  $("#cancelBtn").addEventListener("click", () => {
    clearErrors();
    write(saved);
    setLocked(true);
    progress();
  });

  // Форманы тазалау
  $("#clearBtn").addEventListener("click", () => {
    clearErrors();
    write({});
    progress();
  });

  // Өрістер өзгерген сайын пайызды есептеу
  form.addEventListener("input", onChange);
  form.addEventListener("change", onChange);

  // PostgreSQL-ден профильді жүктеу
  async function init(user) {
    try {
      const result = await api("/api/profile");

      if (!result.ok) {
        message("Профиль деректерін жүктеу мүмкін болмады.");

        write({
          full_name: user.full_name || ""
        });

        setLocked(false);
        progress();
        return;
      }

      saved = result.data.profile || null;

      if (saved) {
        write(saved);
        setLocked(true);
      } else {
        write({
          full_name: user.full_name || ""
        });

        setLocked(false);
      }

      progress();

    } catch (error) {
      message("Сервермен байланыс орнату мүмкін болмады.");

      write({
        full_name: user.full_name || ""
      });

      setLocked(false);
      progress();
    }
  }

  // Пайдаланушыны анықтау
  if (window.yourpathUser) {
    init(window.yourpathUser);
  } else {
    document.addEventListener(
      "yourpath:user",
      (e) => init(e.detail),
      { once: true }
    );
  }
})();
