/* Method overview only: labels use the exported configuration; no project values are calculated here. */
(function (global) {
  "use strict";
  const REVIEWED_METHOD = "5.4";
  const number = (value) => Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const interval = (values) => [...new Set(values.map(number))].join("–");

  function buildFlow(data) {
    const method = data.method;
    if (data.version !== REVIEWED_METHOD) throw new Error(`The overview needs review for method ${data.version}.`);
    const a = method.assumptions;
    const base = method.timeline.base_year;
    const ratio = interval(a.pue);
    const nodes = [
      {
        id: "scope",
        stage: "scope",
        title: "Reported capacity",
        subtitle: "Only new capacity counts.",
        detail: [
          "Each MW figure is linked to the building, phase or site it describes. Dates and investment decisions stay with that part of the project.",
          `Capacity already operating at the end of ${base} is subtracted. If the existing amount is unknown, new capacity is shown as a range from zero to the reported total.`,
        ],
      },
      {
        id: "it",
        stage: "measure",
        title: "IT power",
        subtitle: `Multiplied by ${ratio}.`,
        basis: ["it_nameplate", "it_unspecified"],
        detail: [
          "IT power is what the servers and network equipment can draw. Cooling and other equipment come on top.",
          `Site power is IT power times PUE, ${ratio}. PUE is a site's total electricity use over a year divided by the IT equipment's use. A PUE reported for the site is used when there is one.`,
        ],
      },
      {
        id: "site",
        stage: "measure",
        title: "Site or grid power",
        subtitle: "Used as reported.",
        basis: ["facility_nameplate", "facility_unspecified", "grid", "unspecified"],
        detail: [
          "A figure for the whole site or for the grid connection is used as it is. Counting the whole grid connection as datacenter load leans high, because connections are often larger than the load that is eventually used.",
          "A figure that does not say what it measures is read as site power. Nordic plans, permits and grid documents use MW that way. IT power is used only when a source says so.",
        ],
      },
      {
        id: "peak",
        stage: "measure",
        title: "Peak power",
        subtitle: "Converted to installed capacity.",
        basis: ["facility_peak", "it_peak"],
        detail: [
          `Peak demand is assumed to be ${a.peak_to_nameplate_fraction.map((value) => number(value * 100)).join("–")}% of installed capacity. Dividing the reported peak by these fractions gives the capacity range. An IT peak is first multiplied by PUE.`,
          "For electricity use, the reported peak is multiplied by the campus load factor relative to peak demand.",
        ],
      },
      {
        id: "unknown",
        stage: "measure",
        title: "No usable MW",
        subtitle: "Not included in totals.",
        terminal: true,
        basis: ["backup", "generation", "density"],
        detail: [
          "Projects without a usable MW figure stay visible but are left out of the totals. Backup generators and rack density are recorded but not turned into a load figure.",
        ],
      },
      {
        id: "overlap",
        stage: "overlap",
        title: "Sites and buildings",
        subtitle: "Overlaps counted once.",
        detail: [
          "When a site total and its buildings are both reported, the larger figure is used to avoid counting the same capacity twice. A building that reports more than its site total is flagged for review.",
        ],
      },
      {
        id: "stage",
        stage: "scenario",
        title: "Stage",
        subtitle: "Four stages, from confirmed to undated plan.",
        detail: [
          "Each MW figure is placed in one of four stages, from confirmed to undated plan, based on the investment decision, construction start and dates in the sources.",
          "When a site and a building on it are at different stages, the building's MW counts at its own stage and the rest of the site at the site's stage. Confirmed, Dated plans and All announced add stages in that order.",
        ],
      },
      {
        id: "timing",
        stage: "timing",
        title: "Start of operation",
        subtitle: "Reported or estimated.",
        detail: [
          "A reported start of operation is used. Without one, it is estimated from a reported construction start or from the project's status, such as planned or permitted.",
          `Once operational, a site's capacity comes into use step by step and is fully in use after ${number(a.first_to_full_years)} years, following EPRI. This also applies to a site that comes online all at once. If a source gives the year of full operation, that year is used.`,
        ],
      },
      {
        id: "mw",
        stage: "result",
        title: "Capacity · GW",
        subtitle: "Modelled capacity in operation by a given year.",
        detail: [
          `Estimated power of the whole site, including cooling and other auxiliary power needs, that has come into use after ${base}. The low value combines the low capacity figure with the late start of operation. The high value combines the high figure with the early start.`,
        ],
      },
      {
        id: "energy",
        stage: "result",
        title: "Electricity use · TWh/year",
        subtitle: "Annual use at that capacity.",
        detail: [
          "Capacity in use × campus load factor × 8,760 hours. A site that comes online during a year enters with its first-year share for the whole of that year.",
        ],
      },
      {
        id: "jobs",
        stage: "result",
        title: "Operating jobs · per MW",
        subtitle: "Reported jobs against site MW.",
        detail: [
          "Operating jobs are shown when the source links them to a capacity figure for the same part of the project. Capacity is site power, as in step 2.",
          "Where several job figures cover the same capacity, one is used: an observed figure before an announced one, and otherwise the highest.",
          "Brookfield's plan in Strängnäs is left out, since the municipality has said that part of the computing may be located elsewhere.",
        ],
      },
    ];
    const covered = nodes.flatMap((node) => node.basis || []).sort();
    if (data.capacity.some((claim) => !covered.includes(claim.basis))) throw new Error("The overview needs review for the capacity measures.");
    const stages = [
      { id: "scope", label: "1. New capacity" },
      { id: "measure", label: "2. What the figure measures" },
      { id: "overlap", label: "3. Overlaps" },
      { id: "scenario", label: "4. How far the plan has come" },
      { id: "timing", label: "5. When it comes online" },
      { id: "result", label: "6. Results" },
    ].map((stage) => ({ ...stage, nodes: nodes.filter((node) => node.stage === stage.id) }));
    const links = [
      ...["it", "site", "peak", "unknown"].map((target) => ({ source: "scope", target })),
      ...["it", "site", "peak"].map((source) => ({ source, target: "overlap" })),
      { source: "overlap", target: "stage" },
      { source: "stage", target: "timing" },
      ...["mw", "energy"].map((target) => ({ source: "timing", target })),
      // Jobs use the converted MW directly, so their line passes the stage and timing steps.
      { source: "overlap", target: "jobs", bypass: true },
    ];
    return { version: data.version, stages, nodes, links };
  }

  function buildReference(data) {
    const { assumptions: a, timeline, type_assumptions: types } = data.method;
    // Stage names and meanings are shared with the map legend.
    const shared = global.DCTrackerMap || {};
    const STAGES = (shared.CLASSES || []).map((id, index) => ({ id, label: shared.CLASS_LABELS[index], text: shared.CLASS_TEXT[index] }));
    const range = (values, format = number) => [...new Set(values.map(format))].join("–");
    const factor = (value) => Number(value).toFixed(2);
    const labels = {
      Hyperscale: `One user, at least ${types.campus_threshold_it_mw} MW IT`,
      Colocation: `Several customers, under ${types.campus_threshold_it_mw} MW IT`,
    };
    return {
      values: {
        construction_years: range(a.construction_to_first_years),
        expansion_years: number(a.first_to_full_years),
        horizon_year: String(timeline.end_year),
      },
      tables: [
        {
          id: "capacity",
          headers: ["Parameter", "Value", "Application"],
          rows: [
            [
              "Existing capacity",
              `End of ${timeline.base_year}`,
              `Capacity already operating at the end of ${timeline.base_year} is subtracted before conversion. If the amount is unknown, new capacity ranges from zero to the reported total.`,
            ],
            [
              "PUE (site / IT)",
              range(a.pue),
              "Site MW = IT MW × PUE. A PUE reported for the site replaces it.",
            ],
            [
              "MW figure without a stated measure",
              "1 × MW",
              "Read as site power. If such a figure is in fact IT power, the site is about a fifth larger.",
            ],
            ["At least X MW", "X", "Counted as X, with the usual conversion."],
            ["Peak power", range(a.peak_to_nameplate_fraction.map((value) => value * 100)) + "% of installed capacity", "Divide peak MW by these fractions to estimate installed capacity. Convert an IT peak to site power first."],
          ],
        },
        {
          id: "annual",
          headers: ["Campus", "Load factor"],
          rows: [
            ...Object.entries(types.categories)
              .filter(([id]) => labels[id])
              .map(([id, item]) => [labels[id], factor(item.load_factor)]),
            ["Other campuses, or size or use unknown", range(a.nameplate_annual_fraction, factor)],
          ],
        },
        {
          id: "stages",
          headers: ["Stage", "Meaning", ...timeline.families.map((family) => family.label)],
          swatches: STAGES.map((stage) => stage.id),
          rows: STAGES.map((stage) => [
            stage.label,
            stage.text,
            ...timeline.families.map((family) => (Number(family.weights[stage.id]) > 0 ? "✓" : "–")),
          ]),
        },
        {
          id: "timing",
          headers: ["Project status", "Years until construction starts", "Years of construction left"],
          rows: ["Planned", "Permitted", "Under construction", "Unclear"].map((status) => [
            status,
            range(a.stage_lead_times[status].to_construction),
            range(a.stage_lead_times[status].remaining_construction),
          ]),
        },
      ],
    };
  }

  function renderReference(element, reference) {
    if (!element) return;
    const doc = element.ownerDocument;
    for (const { id, headers, rows, swatches } of reference.tables) {
      const host = element.querySelector(`[data-method-table="${id}"]`);
      if (!host) continue;
      if (!rows.length) {
        host.replaceChildren();
        continue;
      }
      const table = doc.createElement("table");
      const head = table.createTHead().insertRow();
      for (const label of headers) {
        const cell = doc.createElement("th");
        cell.scope = "col";
        cell.textContent = label;
        head.append(cell);
      }
      const body = table.createTBody();
      for (const values of rows) {
        const row = body.insertRow();
        values.forEach((value, index) => {
          const cell = doc.createElement(index ? "td" : "th");
          if (!index) cell.scope = "row";
          cell.dataset.label = headers[index];
          cell.textContent = value;
          if (!index && swatches) {
            const swatch = doc.createElement("i");
            swatch.className = "dc-method-swatch";
            swatch.style.background = `var(--dc-class-${swatches[body.rows.length - 1]})`;
            cell.prepend(swatch);
          }
          if (index > 1 && swatches) cell.className = "dc-method-check";
          row.append(cell);
        });
      }
      host.replaceChildren(table);
    }
    element.querySelectorAll("[data-method-value]").forEach((node) => {
      node.textContent = reference.values[node.dataset.methodValue];
    });
  }

  // Each row shares a straight joining line, with small bends only at its ends.
  function layoutLinks(flow, positions, width, compact) {
    const nodeById = new Map(flow.nodes.map((node) => [node.id, node]));
    const links = [],
      trunks = [];
    const r = 4;
    const cx = (p) => (p.left + p.right) / 2;
    const cy = (p) => (p.top + p.bottom) / 2;
    for (const stage of flow.stages) {
      const group = flow.links.filter((link) => !link.bypass && nodeById.get(link.source).stage === stage.id);
      if (!group.length) continue;
      const fork = new Set(group.map((link) => link.source)).size === 1;
      const ordered = group.sort((a, b) => {
        const p = positions.get(fork ? a.target : a.source),
          q = positions.get(fork ? b.target : b.source);
        return compact ? cy(p) - cy(q) : cx(p) - cx(q);
      });
      const single = positions.get(fork ? ordered[0].source : ordered[0].target);
      const first = positions.get(fork ? ordered[0].target : ordered[0].source);
      const last = positions.get(fork ? ordered.at(-1).target : ordered.at(-1).source);
      const tone = stage.id === "scenario" ? "scenario" : nodeById.get(ordered[0].target).stage;
      // A single connection needs no joining rail or branch bends.
      if (group.length === 1) {
        const source = positions.get(group[0].source), target = positions.get(group[0].target);
        const from = cx(source), to = cx(target), middle = (source.bottom + target.top) / 2;
        const d = Math.abs(from - to) < 1
          ? `M${from},${source.bottom + 2}V${target.top - 4}`
          : `M${from},${source.bottom + 2}V${middle}H${to}V${target.top - 4}`;
        links.push({ ...group[0], d, arrow: true, tone });
        continue;
      }
      let d;
      if (compact) {
        const rail = fork ? 5 : width - 5;
        if (fork) {
          const y = single.bottom + 14;
          d = `M${cx(single)},${single.bottom + 2}V${y - r}Q${cx(single)},${y} ${cx(single) - r},${y}H${rail + r}Q${rail},${y} ${rail},${y + r}V${cy(last) - r}`;
        } else {
          const y = cy(single);
          d = `M${rail},${cy(first) + r}V${y - r}Q${rail},${y} ${rail - r},${y}H${single.right + 3}`;
        }
        ordered.forEach((link, index) => {
          const p = positions.get(fork ? link.target : link.source),
            y = cy(p);
          const branch = fork
            ? index === ordered.length - 1
              ? `M${rail},${y - r}Q${rail},${y} ${rail + r},${y}H${p.left - 3}`
              : `M${rail},${y}H${p.left - 3}`
            : index === 0
              ? `M${p.right + 2},${y}H${rail - r}Q${rail},${y} ${rail},${y + r}`
              : `M${p.right + 2},${y}H${rail}`;
          links.push({ ...link, d: branch, arrow: fork, tone: link.target === "unknown" ? "unknown" : tone });
        });
      } else {
        const y = fork ? (single.bottom + first.top) / 2 : (first.stageBottom + single.top) / 2;
        const left = cx(first),
          right = cx(last);
        d = `M${left + r},${y}H${right - r}`;
        d += fork ? `M${cx(single)},${single.bottom + 2}V${y}` : `M${cx(single)},${y}V${single.top - 4}`;
        ordered.forEach((link, index) => {
          const p = positions.get(fork ? link.target : link.source),
            x = cx(p);
          const direction = index === 0 ? 1 : index === ordered.length - 1 ? -1 : 0;
          const branch = fork
            ? direction
              ? `M${x + direction * r},${y}Q${x},${y} ${x},${y + r}V${p.top - 4}`
              : `M${x},${y}V${p.top - 4}`
            : direction
              ? `M${x},${p.bottom + 2}V${y - r}Q${x},${y} ${x + direction * r},${y}`
              : `M${x},${p.bottom + 2}V${y}`;
          links.push({ ...link, d: branch, arrow: fork, tone: link.target === "unknown" ? "unknown" : tone });
        });
      }
      trunks.push({ id: stage.id, d, arrow: !fork, tone });
    }
    // A bypass leaves its source at the side and runs down beside the steps it skips.
    for (const link of flow.links.filter((l) => l.bypass)) {
      const s = positions.get(link.source), t = positions.get(link.target);
      const y = cy(s);
      let d;
      if (compact) {
        const rail = width - 5, ty = cy(t);
        d = `M${s.right + 2},${y}H${rail - r}Q${rail},${y} ${rail},${y + r}V${ty - r}Q${rail},${ty} ${rail - r},${ty}H${t.right + 4}`;
      } else {
        const x = cx(t);
        d = `M${s.right + 2},${y}H${x - r}Q${x},${y} ${x},${y + r}V${t.top - 4}`;
      }
      links.push({ ...link, d, arrow: true, tone: nodeById.get(link.target).stage });
    }
    return { links, trunks };
  }

  function mount(container, data) {
    if (!container) return null;
    renderReference(container.ownerDocument?.getElementById("dc-method-reference"), buildReference(data));
    let flow;
    try {
      flow = buildFlow(data);
    } catch (error) {
      container.setAttribute?.("data-flow-state", "needs-review");
      const message = container.querySelector?.(".dc-method-flow-canvas");
      if (message) message.textContent = "The calculation steps are described below.";
      global.console?.warn("Method diagram:", error);
      return null;
    }
    if (!global.d3) return null;
    const root = global.d3.select(container);
    const canvas = root.select(".dc-method-flow-canvas");
    root.attr("data-flow-state", "ready").attr("data-method-version", flow.version);
    root.select(".dc-method-flow-caption").text("Click a step for details.");
    canvas.selectAll("*").remove();
    const svg = canvas.append("svg").attr("class", "dc-method-links").attr("aria-hidden", "true");
    svg
      .append("defs")
      .append("marker")
      .attr("id", "dc-method-arrow")
      .attr("viewBox", "0 -4 8 8")
      .attr("refX", 7)
      .attr("refY", 0)
      .attr("markerWidth", 5)
      .attr("markerHeight", 5)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-3 L7,0 L0,3");
    const stages = canvas
      .append("ol")
      .attr("class", "dc-method-stages")
      .selectAll("li")
      .data(flow.stages)
      .join("li")
      .attr("class", "dc-method-stage")
      .attr("data-stage", (stage) => stage.id);
    stages
      .append("div")
      .attr("class", "dc-method-stage-label")
      .text((stage) => stage.label);
    const nodes = stages
      .append("div")
      .attr("class", "dc-method-nodes")
      .attr("data-columns", (stage) => stage.nodes.length)
      .selectAll("div.dc-method-node")
      .data((stage) => stage.nodes)
      .join("div")
      .attr("class", (node) => `dc-method-node${node.terminal ? " dc-method-terminal" : ""}`)
      .attr("data-node", (node) => node.id);
    const summaries = nodes
      .append("button")
      .attr("type", "button")
      .attr("class", "dc-method-node-summary")
      .attr("aria-expanded", "false")
      .attr("aria-controls", "dc-method-popover")
      .attr("aria-haspopup", "dialog");
    summaries
      .append("span")
      .attr("class", "dc-method-node-title")
      .text((node) => node.title);
    summaries
      .append("span")
      .attr("class", "dc-method-node-subtitle")
      .text((node) => node.subtitle);
    root.selectAll(".dc-method-popover").remove();
    const popup = root
      .append("div")
      .attr("id", "dc-method-popover")
      .attr("class", "dc-method-popover")
      .attr("popover", "auto")
      .attr("role", "dialog")
      .attr("aria-modal", "false")
      .attr("aria-labelledby", "dc-method-popover-title");
    const heading = popup.append("div").attr("class", "dc-method-popover-heading");
    const popupTitle = heading.append("span").attr("id", "dc-method-popover-title");
    const closeButton = heading
      .append("button")
      .attr("type", "button")
      .attr("class", "dc-method-popover-close")
      .attr("aria-label", "Close explanation")
      .text("×");
    const popupBody = popup.append("div").attr("class", "dc-method-node-detail");
    const referenceLink = popup.append("a").attr("href", "#dc-method-reference").attr("class", "dc-method-popover-reference");
    // Each step points to the part of the reference that holds its numbers.
    const references = {
      scope: ["dc-method-capacity", "Capacity conversion"],
      it: ["dc-method-capacity", "Capacity conversion"],
      site: ["dc-method-capacity", "Capacity conversion"],
      peak: ["dc-method-capacity", "Capacity conversion"],
      unknown: ["dc-data-coverage", "Data coverage"],
      overlap: ["dc-method-reference", "Parameters and assumptions"],
      stage: ["dc-method-stages", "Stages"],
      timing: ["dc-method-timing", "Start of operation and build-out"],
      mw: ["dc-method-capacity", "Capacity conversion"],
      energy: ["dc-method-energy", "Annual electricity use"],
      jobs: ["dc-jobs", "Announced operating jobs"],
    };
    const panel = popup.node(),
      doc = container.ownerDocument;
    const nativePopover = typeof panel.showPopover === "function";
    if (!nativePopover) {
      panel.removeAttribute("popover");
      panel.hidden = true;
    }
    let activeButton = null;
    const resetPopup = () => {
      if (activeButton) activeButton.setAttribute("aria-expanded", "false");
      activeButton = null;
    };
    const closePopup = (restoreFocus = false) => {
      const trigger = activeButton;
      if (nativePopover && panel.matches(":popover-open")) panel.hidePopover();
      if (!nativePopover) panel.hidden = true;
      resetPopup();
      if (restoreFocus) trigger?.focus({ preventScroll: true });
    };
    const positionPopup = () => {
      if (!activeButton) return;
      const anchor = activeButton.getBoundingClientRect(),
        box = panel.getBoundingClientRect();
      const margin = 12;
      const left = Math.max(margin, Math.min(anchor.left, global.innerWidth - box.width - margin));
      const top = Math.max(margin, Math.min(anchor.top, global.innerHeight - box.height - margin));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    };
    summaries.on("click", function (event, node) {
      if (activeButton === this) {
        closePopup();
        return;
      }
      resetPopup();
      activeButton = this;
      this.setAttribute("aria-expanded", "true");
      panel.style.setProperty("--dc-method-accent", getComputedStyle(this.parentElement).getPropertyValue("--dc-method-accent"));
      popupTitle.text(node.title);
      const [target, label] = references[node.id] || ["dc-method-reference", "Parameters and assumptions"];
      referenceLink.attr("href", "#" + target).text(label);
      popupBody
        .selectAll("p")
        .data(node.detail)
        .join("p")
        .text((text) => text);
      if (nativePopover) {
        if (!panel.matches(":popover-open")) panel.showPopover();
      } else panel.hidden = false;
      positionPopup();
      closeButton.node().focus({ preventScroll: true });
    });
    closeButton.on("click", () => closePopup(true));
    popup.select("a").on("click", () => closePopup());
    popup.on("toggle", (event) => {
      if (event.newState === "closed") resetPopup();
    });
    const outsideClick = (event) => {
      if (activeButton && !panel.contains(event.target) && !activeButton.contains(event.target)) closePopup();
    };
    const escape = (event) => {
      if (activeButton && event.key === "Escape") {
        event.preventDefault();
        closePopup(true);
      }
    };
    const scroll = (event) => {
      if (activeButton && !panel.contains(event.target)) closePopup();
    };
    doc.addEventListener("pointerdown", outsideClick);
    doc.addEventListener("keydown", escape);
    global.addEventListener("scroll", scroll, true);

    function draw() {
      root.attr("data-compact", String(canvas.node().getBoundingClientRect().width < 640));
      const box = canvas.node().getBoundingClientRect();
      if (!box.width || !box.height) return;
      const compact = box.width < 640;
      svg.attr("viewBox", `0 0 ${box.width} ${box.height}`);
      const positions = new Map();
      nodes.each(function (node) {
        const r = this.getBoundingClientRect();
        positions.set(node.id, {
          left: r.left - box.left,
          right: r.right - box.left,
          top: r.top - box.top,
          bottom: r.bottom - box.top,
          stageBottom: this.closest(".dc-method-stage").getBoundingClientRect().bottom - box.top,
        });
      });
      const routes = layoutLinks(flow, positions, box.width, compact);
      for (const [kind, values] of [
        ["trunk", routes.trunks],
        ["link", routes.links],
      ]) {
        svg
          .selectAll(`path.dc-method-${kind}`)
          .data(values)
          .join("path")
          .attr("class", `dc-method-connector dc-method-${kind}`)
          .attr("marker-end", (route) => (route.arrow ? "url(#dc-method-arrow)" : null))
          .attr("data-source", (route) => route.source || null)
          .attr("data-target", (route) => route.target || null)
          .attr("data-tone", (route) => route.tone)
          .attr("d", (route) => route.d);
      }
      positionPopup();
    }
    let frame;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(canvas.node());
    global.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule);
    schedule();
    return {
      destroy() {
        observer.disconnect();
        cancelAnimationFrame(frame);
        doc.removeEventListener("pointerdown", outsideClick);
        doc.removeEventListener("keydown", escape);
        global.removeEventListener("scroll", scroll, true);
        global.removeEventListener("resize", schedule);
        closePopup();
        popup.remove();
      },
    };
  }

  const api = { buildFlow, buildReference, layoutLinks, mount, REVIEWED_METHOD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DCTrackerMethodFlow = api;
})(typeof window === "undefined" ? globalThis : window);
