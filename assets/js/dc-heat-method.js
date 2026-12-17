// Method flow for the data center heat project (projects/dc-heat).
// Reads the method text exported from the datacenter-pypsa repository
// (assets/data/dc-heat/method.json, made from data/manual/district-heating/site_dc_heat_method.md)
// and shows it as a column of numbered boxes joined by arrows. Each box opens to show its text. The steps of kind "notes" are shown
// beside the flow on wide screens and after it on narrow screens.
//
// Use on the page:
//   <div class="dch-method" data-dc-heat-method="{{ '/assets/data/dc-heat/method.json' | relative_url }}"></div>
//   <script src="{{ '/assets/js/dc-heat-method.js' | relative_url }}"></script>
//
// The boxes are HTML, so they use the page font and wrap to the column width.
(function () {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Q_in, E_hp, T_sink and the like as subscripts, ^k as a superscript. Numbers stay with their units.
  const mark = (s) =>
    esc(s)
      .replace(/([A-Za-z])_([A-Za-z]+)/g, "$1<sub>$2</sub>")
      .replace(/\^([a-z0-9]+)/g, "<sup>$1</sup>")
      .replace(/(\d) (°C|%|K)(?![A-Za-z])/g, "$1 $2");

  function block(b) {
    if (b.type === "text") return `<p class="dchm-p">${mark(b.text)}</p>`;
    if (b.type === "list") return `<ul class="dchm-list">${b.items.map((i) => `<li>${mark(i)}</li>`).join("")}</ul>`;
    if (b.type === "equations")
      return `<div class="dchm-eqs">${b.items
        .map((eq) => `<div class="dchm-eq">${eq.map((l, j) => `<span${j ? ' class="dchm-cont"' : ""}>${mark(l)}</span>`).join("")}</div>`)
        .join("")}</div>`;
    return "";
  }

  // Each step is a closed box showing its number and heading. Click to read the rest.
  function step(st) {
    const num = st.number != null ? `<span class="dchm-num" aria-hidden="true">${esc(st.number)}</span>` : "";
    const label = st.number != null ? `Step ${esc(st.number)}: ` : "";
    return `<li class="dchm-step dchm-${esc(st.kind || "step")}"><details>
  <summary><h3 class="dchm-title">${num}<span><span class="dchm-sr">${label}</span>${esc(st.title)}</span></h3></summary>
  <div class="dchm-body">${(st.blocks || []).map(block).join("\n  ")}</div>
</details></li>`;
  }

  function draw(box, data) {
    const steps = data.steps || [];
    const flow = steps.filter((s) => s.kind !== "notes");
    const notes = steps.filter((s) => s.kind === "notes");
    box.innerHTML =
      `<div class="dchm-grid"><ol class="dchm-flow">${flow.map(step).join("\n")}</ol>` +
      (notes.length ? `<ul class="dchm-side">${notes.map(step).join("\n")}</ul>` : "") +
      `</div>`;
  }

  // Open and close the boxes smoothly: the text grows from zero height and fades in.
  // Skipped for readers who have asked their system for less motion.
  function smooth(box) {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    box.addEventListener("click", (e) => {
      const sum = e.target.closest("summary");
      if (!sum || !box.contains(sum) || still.matches) return;
      const det = sum.parentElement, body = det.querySelector(".dchm-body");
      if (!body) return;
      e.preventDefault();
      if (det._anim) det._anim.cancel();
      body.style.overflow = "hidden";
      const done = () => {
        body.style.overflow = "";
        det._anim = null;
      };
      if (!det.open || det._closing) {
        det._closing = false;
        det.open = true;
        const h = body.scrollHeight;
        det._anim = body.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 280, easing: "ease-out" });
        det._anim.onfinish = done;
      } else {
        det._closing = true;
        const h = body.offsetHeight;
        det._anim = body.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 220, easing: "ease-in" });
        det._anim.onfinish = () => {
          det._closing = false;
          det.open = false;
          done();
        };
      }
    });
  }

  document.querySelectorAll("[data-dc-heat-method]").forEach((box) => {
    fetch(box.dataset.dcHeatMethod)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then((data) => {
        draw(box, data);
        smooth(box);
      })
      .catch(() => {
        box.textContent = "The method could not be loaded.";
      });
  });
})();
