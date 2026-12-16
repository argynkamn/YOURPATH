"use strict";
(function () {
  let timer;
  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // Профиль толтырылған ба
  function profileComplete() {
    try {
      const login = (window.yourpathUser && window.yourpathUser.login) || localStorage.getItem("yourpath_login") || "";
      const p = JSON.parse(localStorage.getItem("yourpath_profile_" + login) || "null");
      if (!p || p.complete !== true) return false;
      if (typeof YP_RULES !== "undefined" && typeof YP_REQUIRED !== "undefined") {
        return YP_REQUIRED.every((n) => (n === "grade" && p.status === "grad") || !YP_RULES[n](p[n], p));
      }
      return true;
    } catch (e) {
      return false;
    }
  }
  window.yourpathProfileComplete = profileComplete;

  function filterDirections() {
    const input = document.getElementById("dirSearch");
    const list = document.getElementById("dirList");
    const empty = document.getElementById("dirEmpty");
    if (!input || !list) return;
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      list.querySelectorAll(".tile").forEach((tile) => {
        const ok = !q || tile.textContent.toLowerCase().includes(q);
        tile.hidden = !ok;
        if (ok) shown += 1;
      });
      empty.hidden = shown > 0;
    });
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-soon]");
    if (!a) return;
    e.preventDefault();
    toast("Бұл бөлім әзірленуде");
  });

  // Басты беттегі іздеу
  function goUniversities() {
    const input = document.getElementById("dirSearch");
    const q = input ? input.value.trim() : "";
    location.href = "universities.html" + (q ? "?q=" + encodeURIComponent(q) : "");
  }
  const goBtn = document.getElementById("dirGo");
  if (goBtn) goBtn.addEventListener("click", goUniversities);
  const dirInput = document.getElementById("dirSearch");
  if (dirInput) dirInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); goUniversities(); } });

  filterDirections();
})();