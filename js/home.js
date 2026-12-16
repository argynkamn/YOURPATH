"use strict";
/* «Сәйкестік үлгісі» қазіргі пайдаланушының профиліне қарай есептеледі */
(function () {
  const box = document.getElementById("matchList");
  if (!box || typeof YP_UNIS === "undefined") return;

  const LABEL = {
    now: ["t-ok", "Қазір сай"],
    target: ["t-mid", "Мақсат"],
    extra: ["t-mid", "Қосымша"]
  };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function message(text, withLink) {
    const p = el("p", "", text);
    p.style.cssText = "margin:0 0 12px;color:#C7D2EE;font-size:15px";
    const nodes = [p];
    if (withLink) {
      const a = el("a", "btn b1", "Профильді толтыру");
      a.href = "profile.html";
      a.style.cssText = "width:100%;margin-bottom:4px";
      nodes.push(a);
    }
    box.replaceChildren(...nodes);
  }

  function row(u) {
    const d = el("div", "dl");
    d.style.alignItems = "center";
    const left = el("div");
    left.style.cssText = "display:flex;gap:12px;align-items:center";
    const ring = el("div", "ring s" + (u.cat === "now" ? "" : " mid"));
    ring.style.setProperty("--v", u.match);
    ring.setAttribute("data-t", u.match + "%");
    const info = el("span", "", u.name);
    info.append(el("small", "", u.place.split(" · ")[0]));
    left.append(ring, info);
    const lab = LABEL[u.cat] || LABEL.extra;
    d.append(left, el("span", "tg " + lab[0], lab[1]));
    return d;
  }

  async function load() {
    const token = localStorage.getItem("yourpath_token");
    if (!token) return;
    let profile = null;
    try {
      const res = await fetch("/api/profile", {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" }
      });
      if (!res.ok) throw new Error("profile");
      profile = (await res.json()).profile || null;
    } catch (e) {
      message("Сәйкестікті жүктеу мүмкін болмады. Бетті жаңартып көріңіз.");
      return;
    }
    if (!ypProfileIsComplete(profile)) {
      message("Профильді толтырсаңыз, университеттермен сәйкестігіңіз осында көрінеді.", true);
      return;
    }
    const evaluated = YP_UNIS.map((u) => ({ u: ypEvaluateUniversity(u, profile), field: ypFieldMatches(profile.specialty, u) }));
    // Алдымен таңдаған мамандыққа сай университеттер, содан кейін қалғандары; әрқайсысы сәйкестік бойынша
    evaluated.sort((a, b) => (b.field - a.field) || (b.u.match - a.u.match));
    box.replaceChildren(...evaluated.slice(0, 3).map((x) => row(x.u)));
  }

  function start() { load(); }
  if (window.yourpathUser) start();
  else document.addEventListener("yourpath:user", start, { once: true });
  window.addEventListener("focus", () => { if (window.yourpathUser) load(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted && window.yourpathUser) load(); });
})();
