/* Operating jobs against site capacity, as the sources state them. All selection, conversion and ratios come from
   scripts/tracker.R (jobs.json). This file checks the data and draws it. Two views share the x axis (site MW):
   - Jobs: the number of operating jobs in the source.
   - Jobs per MW: the same figure divided by the site MW of the linked capacity figure.
   Colour is the country. The marker shape is the kind of figure. A hollow marker is a figure that the same
   developer gives for several sites. Lines show a range in the source, or point away from a lower or upper bound.
   The jobs per MW view stops at jobs_per_mw_clip and labels the few points above it. */
(function (global) {
  "use strict";
  const countryNames = { SE: "Sweden", NO: "Norway", FI: "Finland", DK: "Denmark" };
  const countryOrder = ["SE", "NO", "FI", "DK"];
  const typeLabels = { announced: "Announced", estimate: "Estimate", observed: "Observed at an operating site", unknown: "Unknown kind" };
  const unitLabels = { jobs: "jobs", people: "people", fte: "full-time equivalents" };
  const sourceKeys = ["projects", "capacity", "sources", "land_employment", "model", "tracker", "method"];
  const BOUND_PX = 18;

  function assertData(value, data) {
    if (!value || value.version !== 1 || !Array.isArray(value.points) || !value.coverage)
      throw new Error("Job data is unavailable.");
    if (value.as_of !== data.as_of || sourceKeys.some((k) => !data.input_hashes?.[k] || value.source_hashes?.[k] !== data.input_hashes[k]))
      throw new Error("The job data and the project list have different data versions. Reload the page.");
    const projects = new Set(data.projects.map((p) => p.project_id));
    const ok = (v) => v === null || (Number.isFinite(v) && v >= 0);
    for (const p of value.points) {
      if (!projects.has(p.project_id)) throw new Error("Job data refers to an unknown project.");
      if (![p.jobs_low, p.jobs_high, p.jobs_per_mw_low, p.jobs_per_mw_high].every(ok) || !(p.site_mw > 0) || !(p.jobs >= 0))
        throw new Error("Invalid job figure.");
      if (p.jobs_low !== null && p.jobs_high !== null && p.jobs_low > p.jobs_high) throw new Error("Invalid job range.");
    }
    return value;
  }

  const num = (v, digits = 0) => v.toLocaleString("en-US", { maximumFractionDigits: digits });
  const ratio = (v) => num(v, v < 10 ? 2 : 1);
  function jobsText(p) {
    const unit = unitLabels[p.unit] || p.unit;
    if (p.bound === "lower") return `at least ${num(p.jobs_low)} ${unit}`;
    if (p.bound === "upper") return `up to ${num(p.jobs_high)} ${unit}`;
    if (p.bound === "range") return `${num(p.jobs_low)}–${num(p.jobs_high)} ${unit}`;
    return `${p.qualifier === "approximate" ? "about " : ""}${num(p.jobs)} ${unit}`;
  }
  function ratioText(p) {
    if (p.bound === "lower") return `at least ${ratio(p.jobs_per_mw_low)}`;
    if (p.bound === "upper") return `up to ${ratio(p.jobs_per_mw_high)}`;
    if (p.jobs_per_mw_low === p.jobs_per_mw_high) return ratio(p.jobs_per_mw);
    return `${ratio(p.jobs_per_mw_low)}–${ratio(p.jobs_per_mw_high)}`;
  }
  const nameText = (p) => (p.scope ? `${p.project_name} (${p.scope})` : p.project_name);
  function mwText(low, high) { return low === high ? num(low, low < 10 ? 1 : 0) : `${num(low)}–${num(high)}`; }

  async function mount(container, data) {
    if (!container) return null;
    const status = container.querySelector(".dc-jobs-status");
    try {
      if (!global.d3) throw new Error("The chart library could not be loaded. Please reload the page.");
      const reply = await fetch(container.dataset.jobs, { cache: "no-cache" });
      if (!reply.ok) throw new Error("Job data could not be loaded.");
      const jobs = assertData(await reply.json(), data);
      const d3 = global.d3;
      fillCoverage(container, jobs.coverage);
      drawLegendIcons(container, d3);
      fillTable(container, jobs.points);
      const chart = container.querySelector(".dc-jobs-chart");
      const readout = container.querySelector(".dc-jobs-readout");
      const inputs = [...container.querySelectorAll("[name='jobs-view']")];
      const svg = d3.select(chart).append("svg").attr("role", "img").attr("aria-labelledby", "dc-jobs-svg-title dc-jobs-svg-desc");
      svg.append("title").attr("id", "dc-jobs-svg-title");
      svg.append("desc").attr("id", "dc-jobs-svg-desc")
        .text("One marker per project and capacity figure. Values are listed in the table below the chart.");
      const plot = svg.append("g");
      const gridG = plot.append("g").attr("class", "dc-timeline-grid");
      const axisG = plot.append("g").attr("class", "dc-timeline-axis");
      const unitText = plot.append("text").attr("class", "dc-timeline-unit").attr("x", -36).attr("y", -30);
      const xLabel = plot.append("text").attr("class", "dc-timeline-unit").attr("text-anchor", "end");
      const curvesG = plot.append("g").attr("class", "dc-jobs-curves");
      const linesG = plot.append("g").attr("class", "dc-jobs-lines");
      const pointsG = plot.append("g").attr("class", "dc-jobs-points");
      const clipG = plot.append("g").attr("class", "dc-jobs-clipped");
      let selected = null;
      let lastWidth = null;
      const reduced = () => Boolean(global.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
      new ResizeObserver(() => { if (chart.clientWidth !== lastWidth) render(); }).observe(chart);
      inputs.forEach((input) => input.addEventListener("change", render));
      const shape = (p) => d3.symbol().type(p.figure_type === "observed" ? d3.symbolSquare : p.figure_type === "estimate" ? d3.symbolDiamond2 : d3.symbolCircle)
        .size(p.figure_type === "estimate" ? 78 : 72)();

      function render() {
        const view = inputs.find((i) => i.checked)?.value || "jobs";
        const perMw = view === "per_mw";
        container.querySelectorAll("[data-heading]").forEach((el) => {
          const current = el.dataset.heading === view;
          el.classList.toggle("dc-heading-current", current);
          el.setAttribute("aria-hidden", String(!current));
        });
        svg.select("title").text(perMw ? "Operating jobs per MW of site capacity, by project" : "Operating jobs and site capacity, by project");
        const width = Math.max(300, chart.clientWidth);
        const compact = width < 560;
        const m = { left: 40, right: 16, top: 46, bottom: 44 };
        const plotW = width - m.left - m.right;
        const plotH = compact ? 300 : 360;
        svg.attr("viewBox", `0 0 ${width} ${plotH + m.top + m.bottom}`);
        plot.attr("transform", `translate(${m.left},${m.top})`);
        const animate = lastWidth === width && !reduced();
        lastWidth = width;
        const t = svg.transition().duration(animate ? 600 : 0).ease(d3.easeCubicInOut);
        const lo = (p) => (perMw ? p.jobs_per_mw_low : p.jobs_low);
        const hi = (p) => (perMw ? p.jobs_per_mw_high : p.jobs_high);
        const mid = (p) => (perMw ? p.jobs_per_mw : p.jobs);
        const xMax = d3.max(jobs.points, (p) => p.site_mw_high);
        const yMax = d3.max(jobs.points, (p) => Math.max(mid(p), hi(p) ?? 0, lo(p) ?? 0));
        const clip = perMw && Number.isFinite(jobs.jobs_per_mw_clip) && yMax > jobs.jobs_per_mw_clip ? jobs.jobs_per_mw_clip : null;
        const x = d3.scaleLinear().domain([0, xMax]).nice(compact ? 4 : 6).range([0, plotW]);
        const y = d3.scaleLinear().range([plotH, 0]);
        if (clip !== null) y.domain([0, clip]);
        else {
          // Room above the top point for its "at least" line.
          const top = jobs.points.filter((p) => p.bound === "lower").some((p) => mid(p) >= yMax * 0.97) ? yMax * (1 + (BOUND_PX + 6) / plotH) : yMax;
          y.domain([0, top]).nice(compact ? 4 : 6);
        }
        const yTop = y.domain()[1];
        // Points above a cut scale sit in a row above the top line.
        const ABOVE = -14;
        const yv = (v) => (clip !== null && v > yTop ? ABOVE : y(v));
        // In that row, markers are nudged apart so that close values stay visible on a narrow screen.
        const aboveX = new Map();
        if (clip !== null) {
          let last = -Infinity;
          for (const p of jobs.points.filter((q) => mid(q) > yTop).sort((a, b) => a.site_mw - b.site_mw)) {
            last = Math.max(x(p.site_mw), last + 12);
            aboveX.set(p, last);
          }
        }
        const px = (p) => aboveX.get(p) ?? x(p.site_mw);
        const yLine = (v) => y(Math.min(v, yTop));
        gridG.transition(t).call(d3.axisLeft(y).ticks(compact ? 4 : 6).tickSize(-plotW).tickFormat((v) => v.toLocaleString("en-US")));
        axisG.attr("transform", `translate(0,${plotH})`).transition(t)
          .call(d3.axisBottom(x).ticks(compact ? 4 : 6).tickFormat((v) => v.toLocaleString("en-US")).tickSize(4).tickPadding(6));
        unitText.text(perMw ? "Jobs per MW" : "Operating jobs");
        xLabel.attr("x", plotW).attr("y", plotH + 38).text("Site capacity (MW)");

        // Range lines: jobs vertically, MW horizontally. A bound gets a short line pointing away from the value.
        // In the jobs per MW view a capacity range slopes: the same jobs divided by the low and the high MW.
        const segments = jobs.points.flatMap((p) => {
          const cx = x(p.site_mw), cy = yv(mid(p));
          const out = [];
          if (cy < 0) return out;
          if (p.bound === "range") out.push({ key: p.figure_id + ":y", p, x1: cx, x2: cx, y1: yLine(lo(p)), y2: yLine(hi(p)) });
          if (p.bound === "lower") out.push({ key: p.figure_id + ":y", p, x1: cx, x2: cx, y1: cy, y2: Math.max(0, cy - BOUND_PX), arrow: true });
          if (p.bound === "upper") out.push({ key: p.figure_id + ":y", p, x1: cx, x2: cx, y1: cy, y2: Math.min(plotH, cy + BOUND_PX), arrow: true });
          return out;
        });
        // Capacity ranges: flat in the jobs view, a curve in the jobs per MW view. Both use the same samples,
        // so the switch between views can be animated.
        const ranged = jobs.points.filter((p) => Array.isArray(p.site_mw_curve) && p.site_mw_curve.length > 1);
        const pathFor = (p) => d3.line().x((c) => x(c[0])).y((c) => (perMw ? yLine(c[1]) : yv(mid(p))))(p.site_mw_curve);
        curvesG.selectAll("path").data(ranged, (p) => p.figure_id)
          .join((enter) => enter.append("path").attr("class", "dc-jobs-mw-range").attr("d", pathFor))
          .style("stroke", (p) => `var(--dc-country-${p.country})`)
          .transition(t).attr("d", pathFor);
        linesG.selectAll("line").data(segments, (s) => s.key)
          .join((enter) => enter.append("line").attr("x1", (s) => s.x1).attr("x2", (s) => s.x2).attr("y1", (s) => s.y1).attr("y2", (s) => s.y2))
          .attr("class", (s) => (s.arrow ? "dc-jobs-range dc-jobs-bound" : "dc-jobs-range"))
          .style("stroke", (s) => `var(--dc-country-${s.p.country})`)
          .transition(t).attr("x1", (s) => s.x1).attr("x2", (s) => s.x2).attr("y1", (s) => s.y1).attr("y2", (s) => s.y2);

        pointsG.selectAll("path.dc-jobs-point").data(jobs.points, (p) => p.figure_id)
          .join((enter) => enter.append("path").attr("class", "dc-jobs-point").attr("d", shape)
            .attr("transform", (p) => `translate(${px(p)},${yv(mid(p))})`)
            .attr("tabindex", 0).attr("role", "button")
            .on("pointerenter", (event, p) => { if (event.pointerType === "mouse") show(p); })
            .on("click", (event, p) => show(p, true))
            .on("keydown", (event, p) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(p, true); } }))
          .attr("aria-label", (p) => `${nameText(p)}, ${countryNames[p.country]}: ${jobsText(p)}, ${mwText(p.site_mw_low, p.site_mw_high)} MW site capacity, ${ratioText(p)} jobs per MW`)
          .classed("dc-jobs-shared", (p) => p.shared_figure)
          .classed("dc-jobs-selected", (p) => p === selected)
          .style("--dc-jobs-colour", (p) => `var(--dc-country-${p.country})`)
          .transition(t).attr("transform", (p) => `translate(${px(p)},${yv(mid(p))})`);
        // Points above the top of the scale stay at the edge, with their value.
        // Points close together share one label, in the order of the markers.
        const above = clip === null ? [] : jobs.points.filter((p) => mid(p) > clip).sort((a, b) => a.site_mw - b.site_mw);
        const groups = [];
        for (const p of above) {
          const last = groups[groups.length - 1];
          if (last && px(p) - px(last[last.length - 1]) < 40) last.push(p); else groups.push([p]);
        }
        clipG.selectAll("text").data(groups, (g) => g[0].figure_id)
          .join("text").attr("class", "dc-jobs-clip-label")
          .attr("x", (g) => px(g[g.length - 1]) + 10).attr("y", ABOVE + 4)
          .text((g) => `↑ ${g.map((p) => num(mid(p), 1)).join(" · ")}`);
        if (selected) show(selected);
      }

      function show(p, pin = false) {
        selected = p;
        pointsG.selectAll("path.dc-jobs-point").classed("dc-jobs-selected", (q) => q === p);
        if (pin) pointsG.selectAll("path.dc-jobs-point").filter((q) => q === p).raise();
        const doc = container.ownerDocument;
        const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
        const head = el("p", "dc-jobs-readout-head");
        head.append(el("strong", null, p.project_name), doc.createTextNode(` · ${countryNames[p.country] || p.country}`));
        if (p.scope) head.append(doc.createTextNode(` · ${p.scope}`));
        // Key figures on one line that wraps on a narrow screen, then the source wording and links.
        const facts = el("p", "dc-jobs-readout-facts");
        const fact = (strong, rest) => { const f = el("span", "dc-jobs-readout-fact"); f.append(el("strong", null, strong)); if (rest) f.append(doc.createTextNode(` ${rest}`)); facts.append(f); };
        fact(jobsText(p), `· ${(typeLabels[p.figure_type] || p.figure_type).toLowerCase()}`);
        fact(`${mwText(p.site_mw_low, p.site_mw_high)} MW`, "site capacity");
        fact(ratioText(p), "jobs per MW");
        const quote = el("p", "dc-jobs-readout-quote", `“${p.reported_value}”`);
        const links = el("span", "dc-jobs-readout-sources", " Sources ");
        [...p.source_urls, ...p.capacity_source_urls.filter((u) => !p.source_urls.includes(u))].forEach((url, i) => {
          if (i) links.append(doc.createTextNode(" · "));
          const a = el("a", null, String(i + 1)); a.href = url; a.rel = "noopener"; links.append(a);
        });
        quote.append(links);
        const parts = [head, facts, quote];
        if (p.shared_figure) parts.push(el("p", "dc-jobs-readout-note", "The developer gives the same figure for other sites. It may be a general estimate rather than one for this site."));
        readout.replaceChildren(...parts);
      }

      container.querySelector(".dc-jobs-content").hidden = false;
      status.hidden = true;
      render();
      return { jobs, render };
    } catch (error) {
      status.textContent = error.message;
      status.setAttribute("role", "alert");
      return null;
    }
  }

  function fillCoverage(container, c) {
    container.querySelectorAll("[data-jobs-coverage]").forEach((el) => {
      const key = el.dataset.jobsCoverage;
      if (key.startsWith("country:")) el.textContent = num(c.plotted_projects_by_country?.[key.slice(8)] ?? 0);
      else if (Number.isFinite(c[key])) el.textContent = num(c[key]);
    });
  }

  // Legend markers drawn with the same symbols as the chart.
  function drawLegendIcons(container, d3) {
    container.querySelectorAll("[data-jobs-symbol]").forEach((item) => {
      const kind = item.dataset.jobsSymbol;
      const icon = d3.create("svg").attr("viewBox", "-9 -9 18 18").attr("width", 16).attr("height", 16).attr("aria-hidden", true).attr("class", "dc-jobs-legend-icon");
      if (kind === "range" || kind === "lower" || kind === "upper") {
        const dir = kind === "upper" ? 1 : -1;
        icon.append("line").attr("class", kind === "range" ? "dc-jobs-range" : "dc-jobs-range dc-jobs-bound")
          .attr("x1", 0).attr("x2", 0).attr("y1", kind === "range" ? 8 : -dir * 4).attr("y2", kind === "range" ? -8 : dir * 8);
        icon.append("circle").attr("cy", kind === "range" ? 0 : -dir * 4).attr("r", 2.6).attr("class", "dc-jobs-legend-dot");
      } else {
        const p = { figure_type: kind === "shared" ? "announced" : kind };
        icon.append("path").attr("class", "dc-jobs-point" + (kind === "shared" ? " dc-jobs-shared" : ""))
          .attr("d", d3.symbol().type(p.figure_type === "observed" ? d3.symbolSquare : p.figure_type === "estimate" ? d3.symbolDiamond2 : d3.symbolCircle).size(66)());
      }
      item.prepend(icon.node());
    });
  }

  function fillTable(container, points) {
    const body = container.querySelector(".dc-jobs-table tbody");
    if (!body) return;
    const doc = container.ownerDocument;
    const sorted = [...points].sort((a, b) => countryOrder.indexOf(a.country) - countryOrder.indexOf(b.country) || a.site_mw - b.site_mw);
    body.replaceChildren(...sorted.map((p) => {
      const tr = doc.createElement("tr");
      for (const text of [nameText(p), countryNames[p.country] || p.country, jobsText(p), typeLabels[p.figure_type] || p.figure_type,
        mwText(p.site_mw_low, p.site_mw_high), ratioText(p), p.shared_figure ? "Same figure for several sites" : ""]) {
        const td = doc.createElement("td"); td.textContent = text; tr.append(td);
      }
      return tr;
    }));
  }

  global.DCTrackerJobs = { assertData, mount, jobsText, ratioText };
  if (typeof module !== "undefined") module.exports = global.DCTrackerJobs;
})(typeof window !== "undefined" ? window : globalThis);
