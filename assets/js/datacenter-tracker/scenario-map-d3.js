/* Original tracker map layout, supplied with precomputed project results. */

(function (global) {
  const DEFAULT_TAB = "announced";
  const DEFAULT_MEASURE = "twh";
  const MOBILE_SITE_SCALE = 1.4;
  const MEASURES = [
    { id: "twh", label: "Annual electricity", shortLabel: "TWh", unit: "TWh/year", field: "annual_twh" },
    { id: "mw", label: "Power", shortLabel: "GW", unit: "MW", field: "mw" },
  ];

  // Flags on the map. With flags shown, the filled part of a site shows the flag of the country where its
  // developers have their global headquarters. A site with developers from several countries is split into
  // equal slices, one flag each. A project without a known headquarters adds a grey slice. The ring around
  // the filled part is grey. The flag images are FLAG_SVGS further down.
  let showFlags = false;
  // A country picked in the flag key. Only sites with that country keep their filled part. It changes the map
  // only, not the totals.
  let flagFocus = null;
  let redrawMap = null;
  const focusHit = (d) => !flagFocus || Boolean(d.flag_keys && d.flag_keys.includes(flagFocus));
  let lastKeyFill = null;
  const KEY_GREY = "#7d868c";
  let lastFlagKeys = [];
  const FLAG_UNKNOWN = "#c4beb5";
  const FLAG_EDGE = "#56636a";
  // The countries of all projects at a site. "unknown" stands for a project without a known headquarters.
  function siteFlagKeys(group) {
    const keys = new Set();
    for (const p of group.phases) {
      const countries = splitTags(p.actor_hq_countries);
      if (!countries.length) keys.add("unknown");
      for (const c of countries) keys.add(c);
    }
    if (!keys.size) keys.add("unknown");
    return [...keys];
  }
  function computedSiteFill(node) {
    return (node && global.getComputedStyle?.(node).getPropertyValue("--dc-site").trim()) || SITE_FILL;
  }
  function flagFill(key) {
    return FLAG_SVGS[key] ? `url(#dc-flagfill-${key})` : FLAG_UNKNOWN;
  }
  // One SVG pattern per flag, in the map's own defs, so a circle or slice can be filled with it.
  function ensureFlagPatterns(node) {
    const svg = d3.select(node.ownerSVGElement || node);
    const defs = svg.selectAll("defs.dc-flag-defs").data([null]).join("defs").attr("class", "dc-flag-defs");
    defs.selectAll("pattern").data(Object.keys(FLAG_SVGS)).join((enter) => {
      const pattern = enter.append("pattern").attr("id", (c) => `dc-flagfill-${c}`)
        .attr("patternContentUnits", "objectBoundingBox").attr("width", 1).attr("height", 1);
      pattern.append("image").attr("width", 1).attr("height", 1).attr("preserveAspectRatio", "xMidYMid slice")
        .attr("href", (c) => `data:image/svg+xml,${encodeURIComponent(FLAG_SVGS[c])}`);
      return pattern;
    });
  }
  // A slice of a circle from angle a0 to a1, counted clockwise from the top.
  function wedgePath(r, a0, a1) {
    if (!(r > 0)) return "";
    const p = (a) => `${(r * Math.sin(a)).toFixed(2)},${(-r * Math.cos(a)).toFixed(2)}`;
    return `M0,0L${p(a0)}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0},1 ${p(a1)}Z`;
  }



  // Circle radius grows with the square root of the site's high value, from a minimum size.
  // The minimum compresses the span, so area is not exactly proportional. The key uses the same function.
  // The scale is fixed so sizes compare across selections.
  const SITE_SCALE = {
    mw: { max: 2000, keys: [50, 250, 1000], unit: "MW" },
    twh: { max: 14, keys: [0.5, 2, 7], unit: "TWh" },
  };
  const SITE_MIN_RADIUS = 3;
  const SITE_MAX_RADIUS = 15;
  // The included part of a site is a solid dark blue disc with a light edge, so sites in a cluster stay apart.
  const SITE_FILL = "var(--dc-site)";
  const SITE_EDGE = "var(--dc-site-edge)";
  const styleShare = (sel, width = 1.1) => sel.style("fill", SITE_FILL).style("fill-opacity", 1).style("stroke", SITE_EDGE).style("stroke-width", width);
  const SITE_RING_RADIUS = 2.6;
  function siteRadius(value, measure) {
    const scale = SITE_SCALE[measure];
    if (!(value > 0)) return SITE_RING_RADIUS;
    return SITE_MIN_RADIUS + (SITE_MAX_RADIUS - SITE_MIN_RADIUS) * Math.sqrt(Math.min(value, scale.max) / scale.max);
  }
  // All announced capacity at the site (every stage), for the outline. Follows the HQ filter like siteValue.
  function siteTotal(group, measure) {
    const field = measure === "mw" ? "mw_high" : "twh_high";
    return group.phases.filter((p) => !group.hq_mode || group.hq_mode === "none" || matchesHq(p, group.hq_mode))
      .reduce((total, p) => total + (p.classes || []).reduce((sum, c) => sum + (c[field] || 0), 0), 0);
  }
  // Same format as the stage rows in the project card and the rest of the page.
  // Single sites and projects are given in MW, as the circles and the project list are. Totals for zones and
  // countries stay in GW.
  function siteRange(detail, measure) {
    if (measure !== "mw") return capacityLabel(detail, measure);
    const format = (value) => value.toLocaleString("en-US", { maximumFractionDigits: value < 10 ? 1 : 0 });
    const low = format(detail.low || 0), high = format(detail.high || 0);
    return `${low === high ? high : `${low}–${high}`} MW`;
  }
  function siteAmount(value, measure) {
    return siteRange({ low: value, high: value }, measure);
  }
  // The part of a site that is included in the selection is a blue disc from the centre. Its size follows the
  // same scale as the grey circle and the size key, so a blue disc can be read on its own.
  const circlePath = (r) => (r > 0 ? `M${-r},0A${r},${r} 0 1,0 ${r},0A${r},${r} 0 1,0 ${-r},0Z` : "");
  // A short line on how much of a site is included in the selection, at the high end of the range.
  // Used by the hover label and the project card.
  function siteStatusText(group, measure, tabLabel) {
    const value = siteValue(group, measure), total = siteTotal(group, measure);
    const where = `in ${tabLabel}`;
    if (!(total > 0)) return "No stated size";
    if (!(value > 0)) return `${siteAmount(total, measure)} ${measure === "mw" ? "announced" : "estimated"}, none ${where}`;
    if (value >= total - 1e-6) return `${siteAmount(total, measure)} ${where}`;
    return `${siteAmount(value, measure)} of ${siteAmount(total, measure)} ${where}`;
  }
  // A ring shows all announced capacity at the site, and the blue disc inside it the part included in the selection.
  // A site with nothing included keeps its ring in grey. A site without a stated size is a small dashed ring.
  const RING_EMPTY = "#8b969c";
  const RING_NO_SIZE = "#8b969c";
  function styleRing(sel, d, siteFill = SITE_FILL) {
    const noSize = d.no_size, empty = !noSize && d.empty;
    // A ring with a disc inside has a faint fill in the same blue. A ring with nothing inside is a grey outline only.
    // With flags shown, the ring is grey, so the colours on the map are the flags only.
    if (d.flag_keys && !noSize) return sel.style("fill", RING_EMPTY).style("fill-opacity", empty ? 0.08 : 0.14)
      .style("stroke", RING_EMPTY).style("stroke-opacity", empty ? 0.75 : 0.6).style("stroke-width", 0.9).style("stroke-dasharray", null);
    return sel.style("fill", noSize || empty ? "none" : siteFill).style("fill-opacity", noSize || empty ? 0 : 0.1)
      .style("stroke", noSize ? RING_NO_SIZE : empty ? RING_EMPTY : siteFill)
      .style("stroke-opacity", noSize ? 1 : empty ? 0.55 : 0.45)
      .style("stroke-width", noSize ? 0.9 : 0.7).style("stroke-dasharray", noSize ? "1.5 1.2" : null);
  }
  const innerRadius = (d) => (d.no_size || !(d.site_value > 0) ? 0 : d.inner);
  const prefersReducedMotion = () => typeof global.matchMedia === "function" && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function siteValue(group, measure) {
    const field = measure === "mw" ? "mw_high" : "annual_twh_high";
    return group.phases.filter((p) => p.participates && (!group.hq_mode || group.hq_mode === "none" || matchesHq(p, group.hq_mode)))
      .reduce((total, p) => total + (p[field] || 0), 0);
  }

  const COUNTRY_OFFSETS = { NO: [0, 0], SE: [0, 0], FI: [0, 0], DK: [0, 0] };
  const ZONE_ANCHORS = {
    NO1: [10.4, 60.9], NO2: [7.9, 58.95], NO3: [10.6, 63.4], NO4: [14.6, 66.9], NO5: [6.6, 60.7],
    SE1: [20.3, 66.9], SE2: [16.2, 63.1], SE3: [14.6, 58.7], SE4: [13.9, 56.1],
    FI: [27.0, 64.2], DK1: [9.1, 56.25], DK2: [11.8, 55.45],
  };

  function num(value) {
    return value === null || value === undefined || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null;
  }

  const CLASSES = ["confirmed", "dated_plan", "campus_continuation", "undated_announcement"];
  const CLASS_LABELS = ["Confirmed", "Dated plan", "Further campus plans", "Undated plan"];
  const CLASS_TEXT = [
    "Investment decision taken or construction started.",
    "No investment decision yet. The developer or a public document gives a date.",
    "Undated capacity at a campus where a phase is under construction or has an investment decision.",
    "Announced, but with no date and no building started. Includes early ideas and feasibility studies.",
  ];
  const TABS = [
    { id: "confirmed", label: "Confirmed", classes: CLASSES.slice(0, 1) },
    { id: "dated", label: "Dated plans", classes: CLASSES.slice(0, 2) },
    { id: "announced", label: "All announced", classes: CLASSES },
  ];
  const classCache = new WeakMap();
  function projectClasses(data) {
    if (classCache.has(data)) return classCache.get(data);
    // Timeless layers repeat in each scenario ledger. Read one copy, then only sum.
    const scenario = data.method.scenarios[0].id;
    const grouped = new Map();
    for (const row of data.ledger) {
      if (row.scenario !== scenario || !CLASSES.includes(row.evidence_class)) continue;
      const key = `${row.project_id}:${row.evidence_class}`;
      if (!grouped.has(key)) grouped.set(key, { project_id: row.project_id, evidence_class: row.evidence_class, mw_low: 0, mw_high: 0, twh_low: 0, twh_high: 0 });
      const value = grouped.get(key);
      for (const bound of ["low", "high"]) {
        value[`mw_${bound}`] += row[`layer_mw_${bound}`] || 0;
        value[`twh_${bound}`] += row[`layer_twh_${bound}`] || 0;
      }
    }
    const values = [...grouped.values()];
    classCache.set(data, values);
    return values;
  }
  // year, when given, is a Map from project ID to that project's modelled row for one year in timeline.json.
  // The selection then counts capacity in operation in that year instead of the size at full build-out.
  function trackerView(data, tab = DEFAULT_TAB, measure = DEFAULT_MEASURE, hq = "none", type = "all", year = null) {
    const selectedType = Array.isArray(type) ? type : typeof type === "string" && type !== "all" ? [type] : [];
    const selected = TABS.find((item) => item.id === tab).classes;
    const values = projectClasses(data);
    const unknown = new Set(data.coverage.projects_without_mw);
    const metadata = new Map(data.project_scenarios.map((row) => [row.project_id, row]));
    const rows = data.projects.filter((project) => (hq === "none" || matchesHq(project, hq)) && matchesType(project, selectedType)).map((project) => {
      const classes = values.filter((row) => row.project_id === project.project_id);
      const chosen = classes.filter((row) => selected.includes(row.evidence_class));
      const sum = (key) => chosen.reduce((total, row) => total + row[key], 0);
      const modelled = year ? year.get(project.project_id) : null;
      const amounts = year
        ? { mw_low: modelled?.mw_low || 0, mw_high: modelled?.mw_high || 0, annual_twh_low: modelled?.annual_twh_low || 0, annual_twh_high: modelled?.annual_twh_high || 0 }
        : { mw_low: sum("mw_low"), mw_high: sum("mw_high"), annual_twh_low: sum("twh_low"), annual_twh_high: sum("twh_high") };
      return { ...project, bidding_zone: metadata.get(project.project_id).bidding_zone, classes, ...amounts,
        capacity_known: !unknown.has(project.project_id), participates: year ? amounts.mw_high > 0 : chosen.some((row) => row.mw_high > 0),
        indicator: metadata.get(project.project_id).indicator };
    });
    const summarize = (items) => {
      const field = measure === "mw" ? "mw" : "annual_twh";
      return { low: items.reduce((v, row) => v + row[`${field}_low`], 0), high: items.reduce((v, row) => v + row[`${field}_high`], 0),
        unknown: items.filter((row) => !row.capacity_known).length,
        classes: CLASSES.map((evidence_class) => ({ evidence_class,
          high: items.reduce((v, row) => v + row.classes.filter((c) => c.evidence_class === evidence_class).reduce((a, c) => a + c[`${measure}_high`], 0), 0) })) };
    };
    const zoneIds = [...new Set([...data.bidding_zones.features.map((f) => f.properties.bidding_zone), ...rows.map((row) => row.bidding_zone)])];
    const zones = Object.fromEntries(zoneIds.map((zone) => [zone, { ...summarize(rows.filter((row) => row.bidding_zone === zone)), country: zone.slice(0, 2) }]));
    const covered = [...new Set(data.projects.map((p) => p.country))].sort((a, b) => countryOrder(a) - countryOrder(b));
    const countries = Object.fromEntries(covered.map((country) => [country, summarize(rows.filter((row) => row.country === country))]));
    return { tab, measure, hq, type: selectedType, rows, zones, countries, totals: summarize(rows) };
  }
  // One rule for every GW figure: one decimal from 1 GW, two below, the same on both sides of a range.
  function gwRange(lowMw, highMw) {
    const low = (lowMw || 0) / 1000, high = (highMw || 0) / 1000;
    const digits = Math.max(low, high) >= 1 ? 1 : 2;
    const smallest = 10 ** -digits;
    const format = (value) => value > 0 && value < smallest / 2 ? "<" + smallest.toFixed(digits)
      : value.toLocaleString("en-US", { minimumFractionDigits: value === 0 ? 0 : digits, maximumFractionDigits: digits });
    // A difference smaller than the last shown decimal is not shown as a range.
    const a = format(low), b = format(high);
    return a === b || high - low < smallest / 2 ? b : `${a}–${b}`;
  }
  function capacityLabel(detail, measure = "mw") {
    const format = (value) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
    const low = detail.low || 0, high = detail.high || 0;
    const amount = measure === "mw" ? gwRange(low, high) : format(low) === format(high) ? format(high) : `${format(low)}–${format(high)}`;
    const unit = measure === "mw" ? "GW" : "TWh/year";
    if (!high && detail.unknown) return `0 ${unit} included · ${detail.unknown} project${detail.unknown === 1 ? "" : "s"} without MW`;
    return `${amount} ${unit}`;
  }

  function splitTags(value) {
    if (!value) return [];
    return String(value)
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean);
  }

  function truncate(value, length = 44) {
    const text = String(value || "");
    return text.length > length ? text.slice(0, length - 1).trim() + "..." : text;
  }

  function matchesHq(project, mode) {
    const countries = splitTags(project.actor_hq_countries);
    if (mode === "domestic") return countries.includes(project.country);
    if (mode === "other_europe") return splitTags(project.actor_hq_groups).includes("other_europe");
    if (mode === "outside_europe") return splitTags(project.actor_hq_groups).includes("outside_europe");
    return false;
  }

  function matchesType(project, type) {
    const selected = Array.isArray(type) ? type : typeof type === "string" && type !== "all" ? [type] : [];
    return !selected.length || selected.some((tag) => splitTags(project?.type).includes(tag));
  }

  function mapState(row) {
    return row.participates ? "included" : !row.capacity_known ? "unquantified" : "excluded";
  }
  function mapRows(view, data) {
    const plotted = new Set(projectClasses(data).filter((row) => row.mw_high > 0).map((row) => row.project_id));
    for (const id of data.coverage.projects_without_mw) plotted.add(id);
    return view.rows.filter((row) => plotted.has(row.project_id));
  }
  function highlightGroups(groups, mode) {
    return groups.map((group) => ({ ...group, hq_mode: mode,
      hq_match_count: group.phases.filter((project) => matchesHq(project, mode)).length,
      selected_count: group.phases.filter((project) => project.participates && (mode === "none" || matchesHq(project, mode))).length }));
  }

  function countryLabel(value) {
    const labels = {
      SE: "Sweden",
      NO: "Norway",
      FI: "Finland",
      DK: "Denmark",
    };

    return labels[value] || value || "";
  }

  function countryOrder(value) {
    const order = { NO: 1, SE: 2, FI: 3, DK: 4 };
    return order[value] || 99;
  }

  function countryOffset(country) {
    return COUNTRY_OFFSETS[country] || [0, 0];
  }

  function translatedBounds(feature, path) {
    const bounds = path.bounds(feature);
    const offset = countryOffset(feature.properties.country);
    return [
      [bounds[0][0] + offset[0], bounds[0][1] + offset[1]],
      [bounds[1][0] + offset[0], bounds[1][1] + offset[1]],
    ];
  }

  function resolvePhaseOverlaps(points, width, height, options = {}) {
    const nodes = points.map((point, index) => ({
      ...point,
      index,
      anchorX: point.xy[0],
      anchorY: point.xy[1],
      displayX: point.xy[0],
      displayY: point.xy[1],
      radius: point.radius,
    }));

    const minPadding = options.minPadding ?? 5.5;
    const maxShift = options.maxShift ?? 32;
    // overlap = 0 keeps circles apart. A higher value lets a smaller circle sit partly on a larger one.
    const overlap = options.overlap ?? 0;

    for (let step = 0; step < 90; step += 1) {
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.displayX - a.displayX;
          let dy = b.displayY - a.displayY;
          let distance = Math.sqrt(dx * dx + dy * dy);
          const minDistance = a.radius + b.radius + minPadding - overlap * Math.min(a.radius, b.radius);

          if (distance >= minDistance) continue;

          if (distance < 0.01) {
            const angle = (a.index + b.index + 1) * 2.399;
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            distance = 1;
          }

          const push = (minDistance - distance) / 2;
          const ux = dx / distance;
          const uy = dy / distance;

          a.displayX -= ux * push;
          a.displayY -= uy * push;
          b.displayX += ux * push;
          b.displayY += uy * push;
        }
      }

      nodes.forEach((node) => {
        node.displayX += (node.anchorX - node.displayX) * 0.035;
        node.displayY += (node.anchorY - node.displayY) * 0.035;

        const dx = node.displayX - node.anchorX;
        const dy = node.displayY - node.anchorY;
        const shift = Math.sqrt(dx * dx + dy * dy);

        if (shift > maxShift) {
          node.displayX = node.anchorX + (dx / shift) * maxShift;
          node.displayY = node.anchorY + (dy / shift) * maxShift;
        }

        node.displayX = Math.max(18, Math.min(width - 18, node.displayX));
        node.displayY = Math.max(18, Math.min(height - 18, node.displayY));
      });
    }

    return nodes.map((node) => ({
      ...node,
      xy: [node.displayX, node.displayY],
      hasOffset: Math.hypot(node.displayX - node.anchorX, node.displayY - node.anchorY) > 2.5,
    }));
  }

  function buildPhaseGroups(view, data) {
    const projects = new Map(data.projects.map((project) => [project.project_id, project]));
    const entries = mapRows(view, data)
      .map((row) => {
        const project = projects.get(row.project_id);
        return { ...project, ...row, phase: project.status, coordinate_note: "Approximate project locations" };
      })
      .filter((project) => num(project.latitude) !== null && num(project.longitude) !== null);
    const grouped = d3.group(entries, (project) => `${project.municipality}|${project.latitude}|${project.longitude}`);
    return Array.from(grouped, ([key, phases]) => {
      const ordered = phases.sort((a, b) => a.project_name.localeCompare(b.project_name));
      const activeCount = ordered.filter((phase) => phase.participates).length;
      return {
        ...ordered[0],
        key,
        phases: ordered,
        phase_count: ordered.length,
        project_count: ordered.length,
        active_count: activeCount,
        unknown_count: ordered.filter((phase) => mapState(phase) === "unquantified").length,
        excluded_count: ordered.filter((phase) => mapState(phase) === "excluded").length,
        scenario_state: activeCount === 0 ? "inactive" : activeCount === ordered.length ? "active" : "mixed",
      };
    });
  }

  // Short descriptions of the project types, in order of how many projects have each type.
  const TYPE_INFO_INTRO = "Types follow how the sources describe each project. A project can have several types. Choosing several types shows projects that match any of them.";
  const TYPE_INFO = [
    { id: "hyperscale", label: "Hyperscale", text: "A large platform uses the site, or the site is planned for hyperscale services." },
    { id: "colocation", label: "Colocation", text: "Customers rent space for their IT equipment, from racks to an entire building or campus." },
    { id: "enterprise", label: "Enterprise", text: "An organisation operates the facility for its own computing." },
    { id: "AI/HPC", label: "AI/HPC", text: "The site hosts, plans or advertises AI or high-performance computing." },
  ];
  // Opens or closes the type descriptions. The box is kept inside the window on a narrow screen.
  function toggleTypeInfo(control, open) {
    const info = control.select(".dc-type-info");
    const show = open ?? info.attr("hidden") !== null;
    control.select(".dc-info-button").attr("aria-expanded", String(show));
    if (!show) { info.attr("hidden", true); return; }
    const menu = control.select(".dc-type-menu").node();
    if (menu) menu.open = false;
    info.attr("hidden", null).style("left", "0px");
    const rect = info.node().getBoundingClientRect();
    const shift = Math.min(0, global.innerWidth - 12 - rect.right) + Math.max(0, 12 - rect.left);
    info.style("left", `${shift}px`);
  }
  // idPrefix keeps element ids unique when the controls appear twice, on the page and in the enlarged country view.
  function renderControls(container, scenarios, activeScenario, onScenarioChange, onMeasureChange, onFlagsChange, onTypeChange, types, coverageNote, idPrefix = "dc-map") {
    const controls = d3.select(container).append("div").attr("class", "dc-map-controls");

    // The scenario tabs, with a small button that explains the three selections.
    const scenarioGroup = controls.append("div").attr("class", "dc-scenario-control");
    const scenarioControls = scenarioGroup.append("div").attr("class", "dc-map-tabs");
    const scenarioInfo = scenarioGroup.append("div").attr("class", "dc-type-info dc-scenario-info").attr("id", `${idPrefix}-scenario-info`)
      .attr("role", "dialog").attr("aria-label", "What the selections include").attr("hidden", true);
    scenarioGroup.append("button").attr("type", "button").attr("class", "dc-info-button dc-scenario-info-button")
      .attr("aria-label", "What Confirmed, Dated plans and All announced include").attr("aria-expanded", "false")
      .attr("aria-controls", `${idPrefix}-scenario-info`).text("i")
      .on("click", (event) => { event.stopPropagation(); toggleTypeInfo(scenarioGroup); });
    scenarioInfo.append("p").text("Each capacity figure is assigned a stage from the decisions, construction activity and dates in its sources. The selections add stages in turn.");
    const scenarioList = scenarioInfo.append("dl");
    for (const [label, text] of [
      ["Confirmed", "Capacity with an investment decision or a construction start."],
      ["Dated plans", "Adds plans with a date from the developer or a public document, but no decision."],
      ["All announced", "Adds undated capacity at campuses under way, and announced plans with no date, including early ideas."],
    ]) {
      scenarioList.append("dt").text(label);
      scenarioList.append("dd").text(text);
    }

    scenarioControls.classed("dc-view-tabs", true).attr("role", "group").attr("aria-label", "How far the plans have come");


    scenarioControls.classed("dc-view-tabs", true).attr("role", "group").attr("aria-label", "How far the plans have come");

    scenarios.forEach((scenario) => {
      scenarioControls
        .append("button")
        .attr("type", "button")
        .attr("class", "dc-view-tab" + (scenario.id === activeScenario ? " active" : ""))
        .attr("data-scenario", scenario.id)
        .attr("aria-pressed", String(scenario.id === activeScenario))
        .text(scenario.label)
        .on("click", function () {
          scenarioControls.selectAll("button").classed("active", false);
          d3.select(this).classed("active", true);
          scenarioControls.selectAll("button").attr("aria-pressed", function () { return String(this.dataset.scenario === scenario.id); });
          onScenarioChange(scenario.id);
        });
    });

    const options = controls.append("div").attr("class", "dc-map-options");
    const measureControl = options.append("div").attr("class", "dc-measure-control").attr("role", "group").attr("aria-label", "Measure for all views");
    measureControl.append("span").attr("class", "dc-measure-label").text("Measure");
    const measureButtons = measureControl
      .append("div")
      .attr("class", "dc-measure-segments")
      .selectAll("button")
      .data(MEASURES)
      .join("button")
      .attr("type", "button")
      .attr("class", "dc-measure-button")
      .attr("data-measure", (item) => item.id)
      .attr("aria-pressed", (item) => String(item.id === DEFAULT_MEASURE))
      .attr("aria-label", (item) => item.id === "twh" ? "Annual electricity use" : item.label)
      .on("click", (event, item) => {
        measureButtons.attr("aria-pressed", (option) => String(option.id === item.id));
        onMeasureChange(item.id);
      });
    measureButtons.append("span").attr("class", "dc-measure-long").text((item) => item.label);
    measureButtons.append("span").attr("class", "dc-measure-short").text((item) => item.shortLabel);

    const typeControl = options.append("div").attr("class", "dc-type-control");
    const typeLabel = typeControl.append("span").attr("class", "dc-type-label").text("Type");
    // A small button beside the label opens a short description of each type.
    const typeInfo = typeControl.append("div").attr("class", "dc-type-info").attr("id", `${idPrefix}-type-info`).attr("role", "dialog")
      .attr("aria-label", "Data center types").attr("hidden", true);
    typeLabel.append("button").attr("type", "button").attr("class", "dc-info-button").attr("aria-label", "What the types mean")
      .attr("aria-expanded", "false").attr("aria-controls", `${idPrefix}-type-info`).text("i")
      .on("click", (event) => { event.stopPropagation(); toggleTypeInfo(typeControl); });
    typeInfo.append("p").text(TYPE_INFO_INTRO);
    const known = new Set(types.map((id) => id.toLowerCase()));
    const listed = TYPE_INFO.filter((item) => known.has(item.id.toLowerCase()));
    const unlisted = types.filter((id) => !TYPE_INFO.some((item) => item.id.toLowerCase() === id.toLowerCase()))
      .map((id) => ({ id, label: id.replace(/^./, (letter) => letter.toUpperCase()), text: "" }));
    const typeList = typeInfo.append("dl");
    for (const item of [...listed, ...unlisted]) {
      typeList.append("dt").text(item.label);
      typeList.append("dd").text(item.text);
    }
    const typeMenu = typeControl.append("details").attr("class", "dc-type-menu")
      .on("toggle", function () { if (this.open) toggleTypeInfo(typeControl, false); });
    typeMenu.append("summary").attr("aria-label", "Filter by data center type").text("All types");
    const typeOptions = typeMenu.append("div").attr("class", "dc-type-options");
    typeOptions.append("button").attr("type", "button").attr("class", "dc-type-clear").text("All types")
      .on("click", () => onTypeChange([]));
    const typeRows = typeOptions.selectAll("label").data(types).join("label").attr("class", "dc-type-option");
    typeRows.append("input").attr("type", "checkbox").attr("value", (id) => id)
      .on("change", () => onTypeChange(typeOptions.selectAll("input:checked").nodes().map((node) => node.value)));
    typeRows.append("span").text((id) => id.replace(/^./, (letter) => letter.toUpperCase()));
    // A small switch that shows the country of each developer's headquarters as a flag on the map.
    const flagControl = options.append("div").attr("class", "dc-hq-control dc-flag-control").attr("role", "group")
      .attr("aria-label", "Flags for developer headquarters").style("position", "relative");
    // The label says Country. The key below the map says that the flags show headquarters.
    const flagLabel = flagControl.append("span").attr("class", "dc-hq-label").text("Country");
    const flagInfo = flagControl.append("div").attr("class", "dc-type-info").attr("id", `${idPrefix}-hq-info`).attr("role", "dialog")
      .attr("aria-label", "Developer headquarters").attr("hidden", true);
    flagLabel.append("button").attr("type", "button").attr("class", "dc-info-button").attr("aria-label", "What the flags show")
      .attr("aria-expanded", "false").attr("aria-controls", `${idPrefix}-hq-info`).text("i")
      .on("click", (event) => { event.preventDefault(); event.stopPropagation(); toggleTypeInfo(flagControl); });
    flagInfo.append("p").text("Shows the flag of the country where each site's developers have their global headquarters. A site with developers from several countries is split between their flags. Grey means that the headquarters is unknown." + (coverageNote ? " " + coverageNote : ""));
    const flagButtons = flagControl.append("div").attr("class", "dc-measure-segments").selectAll("button")
      .data([[false, "Hide"], [true, "Show"]]).join("button").attr("type", "button").attr("class", "dc-measure-button")
      .attr("data-flags", (d) => String(d[0])).attr("aria-pressed", (d) => String(!d[0])).text((d) => d[1])
      .on("click", (event, d) => {
        flagButtons.attr("aria-pressed", (option) => String(option[0] === d[0]));
        onFlagsChange(d[0]);
      });
    return scenarioControls;
  }

  function mountControls(container, shared, data, idPrefix = "dc-map") {
    const state = shared.get();
    const types = [...new Set(data.projects.flatMap((project) => splitTags(project.type)))].sort((a, b) => a.localeCompare(b));
    renderControls(container, TABS, state.family, value => shared.set({family:value}), value => shared.set({measure:value}),
      value => shared.set({flags:value}), value => shared.set({type:value}), types, "", idPrefix);
    const root = d3.select(container);
    const navbar = document.querySelector("#navbar");
    const observer = new ResizeObserver(() => root.style("--dc-navbar-offset", `${Math.ceil(navbar?.getBoundingClientRect().height || 0)}px`));
    if (navbar) observer.observe(navbar);
    // A single underline slides to the active tab.
    const tabs = root.select(".dc-view-tabs");
    const indicator = tabs.append("span").attr("class", "dc-view-tab-indicator").attr("aria-hidden", "true");
    const placeIndicator = () => {
      const active = tabs.select("button.active").node();
      if (!active) return;
      indicator.style("width", `${active.offsetWidth}px`).style("transform", `translateX(${active.offsetLeft}px)`);
    };
    const tabObserver = new ResizeObserver(placeIndicator);
    tabObserver.observe(tabs.node());
    document.fonts?.ready?.then(placeIndicator);
    const closeTypeMenu = (event) => {
      for (const info of root.selectAll(".dc-type-info").nodes()) {
        if (info.hidden) continue;
        const control = d3.select(info.parentNode);
        if (event.type === "keydown" && event.key === "Escape") {
          event.stopPropagation();
          toggleTypeInfo(control, false);
          control.select(".dc-info-button").node().focus();
          return;
        }
        if (event.type === "click" && !info.contains(event.target)) toggleTypeInfo(control, false);
      }
      const menu = root.select(".dc-type-menu").node();
      if (event.type === "keydown" && event.key === "Escape" && menu?.open) {
        event.stopPropagation();
        menu.open = false;
        menu.querySelector("summary").focus();
      } else if (event.type === "click" && menu?.open && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("click", closeTypeMenu);
    root.node().addEventListener("keydown", closeTypeMenu, true);
    const unsubscribe = shared.subscribe(state => {
      root.selectAll("[data-scenario]").classed("active", function() { return this.dataset.scenario === state.family; })
        .attr("aria-pressed", function() { return String(this.dataset.scenario === state.family); });
      placeIndicator();
      root.selectAll("[data-measure]").attr("aria-pressed", function() { return String(this.dataset.measure === state.measure); });
      root.selectAll("[data-flags]").attr("aria-pressed", function() { return String((this.dataset.flags === "true") === Boolean(state.flags)); });
      const selected = new Set(state.type);
      root.selectAll(".dc-type-option input").property("checked", function() { return selected.has(this.value); });
      root.select(".dc-type-menu summary").text(selected.size ? selected.size === 1 ? [...selected][0] : `${selected.size} types` : "All types");
      root.select(".dc-type-clear").property("disabled", !selected.size);
    });
    return { disconnect() {unsubscribe();observer.disconnect();tabObserver.disconnect();document.removeEventListener("click", closeTypeMenu);root.node().removeEventListener("keydown", closeTypeMenu, true);} };
  }

  function renderZoneLabels(labelG, geojson, projection) {
    labelG.selectAll("text.dc-zone-label").data(geojson.features, (f) => f.properties.bidding_zone).join("text")
      .attr("class", "dc-zone-label").attr("data-zone", (f) => f.properties.bidding_zone)
      .attr("text-anchor", "middle")
      .each(function (f) { this.__base = projection(ZONE_ANCHORS[f.properties.bidding_zone]); })
      .attr("transform", function () { return `translate(${this.__base.join(",")})`; })
      .each(function (f) {
        // The zone name, and under it the zone total for the current selection (filled in by render).
        const text = d3.select(this).text(null);
        text.append("tspan").attr("class", "dc-zone-label-name").attr("x", 0).text(f.properties.bidding_zone);
        text.append("tspan").attr("class", "dc-zone-label-value").attr("x", 0).attr("dy", "1.2em");
      });
  }

  // Finds a place for each zone label, in map units at the unzoomed view.
  // First choice is a spot outside the zone, over open sea, with a straight line to the zone's edge.
  // Second choice is a spot inside the zone where the whole label fits and is clear of the circles.
  // If neither exists, the label stays at the best spot inside the zone, even over circles.
  // The circles used are the outer rings, which show everything announced at a site, so the labels keep their
  // place when the selection changes.
  // Which zone a point on the map lies in. The zones are drawn once to a hidden canvas, one colour per zone, and a
  // point is looked up in that image. This is much faster than testing points against the detailed coastlines.
  // Without a canvas (in the tests) it falls back to the exact test.
  function zoneLookup(features, projection, mapWidth, mapHeight) {
    const doc = typeof document === "undefined" ? null : document;
    const canvas = doc?.createElement("canvas");
    const ctx = canvas?.getContext?.("2d", { willReadFrequently: true });
    if (!ctx) {
      return (x, y) => {
        const p = projection.invert([x, y]);
        const i = p ? features.findIndex((f) => d3.geoContains(f, p)) : -1;
        return i + 1;
      };
    }
    canvas.width = Math.ceil(mapWidth);
    canvas.height = Math.ceil(mapHeight);
    const draw = d3.geoPath(projection, ctx);
    features.forEach((f, i) => { ctx.beginPath(); draw(f); ctx.fillStyle = `rgb(${i + 1},0,0)`; ctx.fill(); });
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return (x, y) => {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= canvas.width || yi >= canvas.height) return 0;
      const k = (yi * canvas.width + xi) * 4;
      return pixels[k + 3] > 200 ? pixels[k] : 0;
    };
  }

  function layoutZoneLabels(features, projection, circles, size, mapWidth, mapHeight, boxes = new Map(), neighbours = []) {
    const zoneAt = zoneLookup(features, projection, mapWidth, mapHeight);
    // Neighbouring countries are only faint outlines, so a label may sit on them, but open sea is preferred.
    const foreignAt = neighbours.length ? zoneLookup(neighbours, projection, mapWidth, mapHeight) : () => 0;
    const index = new Map(features.map((f, i) => [f, i + 1]));
    const onLand = (x, y) => zoneAt(x, y) > 0;
    const path = d3.geoPath(projection);
    // A label belongs on the zone's largest piece of land. Islands such as Bornholm in DK2 are left out of the
    // search, so a label never ends up alone on an island without a line to the main part of its zone.
    const cores = features.map((f) => f.geometry.type !== "MultiPolygon" ? f : { ...f, geometry: { type: "Polygon",
      coordinates: d3.greatest(f.geometry.coordinates, (c) => path.area({ type: "Polygon", coordinates: c })) } });
    const coreAt = zoneLookup(cores, projection, mapWidth, mapHeight);
    const coreOf = new Map(features.map((f, i) => [f, cores[i]]));
    const contains = (f, x, y) => coreAt(x, y) === index.get(f);
    const hitsCircle = (r, pad = 2) => circles.some((c) => {
      const dx = Math.max(r[0] - c.x, 0, c.x - r[2]), dy = Math.max(r[1] - c.y, 0, c.y - r[3]);
      return Math.hypot(dx, dy) < c.r + pad;
    });
    const overlaps = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
    const placed = [];
    const result = new Map();
    // Small zones are placed first, since they have the fewest good places for a label.
    const order = [...features].sort((a, b) => d3.geoArea(a) - d3.geoArea(b));
    for (const f of order) {
      const zone = f.properties.bidding_zone;
      // The box follows the label's own text, so a zone with no total takes only the room of its name.
      const box = boxes.get(zone) || { width: 4.6, lines: 2 };
      const w = box.width * size, top = -0.95 * size, bottom = (box.lines > 1 ? 1.5 : 0.35) * size, h = bottom - top;
      const inside = (x, y) => contains(f, x, y);
      const [[x0, y0], [x1, y1]] = path.bounds(coreOf.get(f));
      const anchor = projection(ZONE_ANCHORS[zone]);
      // The best spot inside the zone: the whole label inside, clear of circles, near the zone's usual label point.
      const step = Math.max(x1 - x0, y1 - y0) / 26;
      let best = null;
      for (let x = x0 + step / 2; x < x1; x += step) {
        for (let y = y0 + step / 2; y < y1; y += step) {
          if (!inside(x, y)) continue;
          const rect = [x - w / 2, y + top, x + w / 2, y + bottom];
          const corners = [[rect[0], rect[1]], [rect[2], rect[1]], [rect[0], rect[3]], [rect[2], rect[3]], [x, rect[1]], [x, rect[3]]];
          const fits = corners.every(([cx, cy]) => inside(cx, cy));
          let clearance = 40;
          for (const c of circles) {
            const dx = Math.max(rect[0] - c.x, 0, c.x - rect[2]), dy = Math.max(rect[1] - c.y, 0, c.y - rect[3]);
            clearance = Math.min(clearance, Math.hypot(dx, dy) - c.r);
          }
          const clash = placed.some((r) => overlaps(r, rect));
          const score = (fits ? 1000 : 0) - (clash ? 500 : 0) + Math.min(clearance, 3 * size) - Math.hypot(x - anchor[0], y - anchor[1]) * 0.04;
          if (!best || score > best.score) best = { score, x, y, rect, fits, clearance, clash };
        }
      }
      // The edge of the zone, found by walking from a point outside towards the zone and then halving the step.
      const edge = (from, to) => {
        const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2);
        let out = from;
        for (let i = 1; i <= n; i += 1) {
          const p = [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n];
          if (inside(p[0], p[1])) {
            let a = out, b = p;
            for (let k = 0; k < 12; k += 1) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inside(m[0], m[1])) b = m; else a = m; }
            return b;
          }
          out = p;
        }
        return null;
      };
      // Labels outside the zone are tried first, since they stand out better against the light background.
      // A label goes beside, above or below the zone, with a straight line to the zone's edge. Several rows and
      // columns through the zone are tried, not only the middle.
      // A label beside the zone is kept near the middle of its height, and a label above or below near the
      // middle of its width, so it reads as belonging to the whole zone rather than to one corner.
      const middle = [(x0 + x1) / 2, (y0 + y1) / 2];
      const rows = [...new Set([anchor[1], middle[1], ...[0.35, 0.65].map((k) => y0 + k * (y1 - y0))])];
      const cols = [...new Set([anchor[0], middle[0], ...[0.35, 0.65].map((k) => x0 + k * (x1 - x0))])];
      const options = [];
      for (const gap of [1.8, 3, 4.5].map((g) => g * size)) {
        for (const y of rows) {
          const left = edge([x0 - 10, y], [x1 + 10, y]), right = edge([x1 + 10, y], [x0 - 10, y]);
          if (left) options.push({ rect: [left[0] - gap - w, y - h / 2, left[0] - gap, y + h / 2], anchor: "end", x: left[0] - gap, y: y - (top + bottom) / 2,
            line: [left[0] - gap + 0.3 * size, y, left[0], y], gap, shift: Math.abs(y - middle[1]) / (y1 - y0) });
          if (right) options.push({ rect: [right[0] + gap, y - h / 2, right[0] + gap + w, y + h / 2], anchor: "start", x: right[0] + gap, y: y - (top + bottom) / 2,
            line: [right[0] + gap - 0.3 * size, y, right[0], y], gap, shift: Math.abs(y - middle[1]) / (y1 - y0) });
        }
        for (const x of cols) {
          const below = edge([x, y1 + 10], [x, y0 - 10]), above = edge([x, y0 - 10], [x, y1 + 10]);
          if (below) options.push({ rect: [x - w / 2, below[1] + gap, x + w / 2, below[1] + gap + h], anchor: "middle", x, y: below[1] + gap - top,
            line: [x, below[1] + gap - 0.2 * size, x, below[1]], gap, vertical: true, shift: Math.abs(x - middle[0]) / (x1 - x0) });
          if (above) options.push({ rect: [x - w / 2, above[1] - gap - h, x + w / 2, above[1] - gap], anchor: "middle", x, y: above[1] - gap - bottom,
            line: [x, above[1] - gap + 0.2 * size, x, above[1]], gap, vertical: true, shift: Math.abs(x - middle[0]) / (x1 - x0) });
        }
      }
      // An outside label must sit on open sea or beside the map's land, clear of circles and other labels,
      // and its line may only cross sea between the label and its own zone.
      const valid = [];
      for (const o of options) {
        const r = o.rect;
        if (r[0] < 2 || r[2] > mapWidth - 2 || r[1] < 2 || r[3] > mapHeight - 2) continue;
        if (placed.some((p) => overlaps(p, r)) || hitsCircle(r)) continue;
        let land = false;
        for (let i = 0; i <= 8 && !land; i += 1) for (const yy of [r[1], (r[1] + r[3]) / 2, r[3]]) if (onLand(r[0] + (i / 8) * (r[2] - r[0]), yy)) land = true;
        if (land) continue;
        // The line is tested every map unit, so it cannot slip past a narrow strip of another zone.
        const [lx1, ly1, lx2, ly2] = o.line;
        const n = Math.max(8, Math.ceil(Math.hypot(lx2 - lx1, ly2 - ly1)));
        for (let i = 0; i <= n && !land; i += 1) {
          const hit = zoneAt(lx1 + ((lx2 - lx1) * i) / n, ly1 + ((ly2 - ly1) * i) / n);
          if (hit && hit !== index.get(f)) land = true;
        }
        if (land) continue;
        // A label over a neighbouring country costs the same however much of it is covered, so the label is not
        // pushed further out just to cover a little less of it.
        let foreign = false;
        for (let i = 0; i <= 5 && !foreign; i += 1) for (const yy of [r[1], (r[1] + r[3]) / 2, r[3]]) if (foreignAt(r[0] + (i / 5) * (r[2] - r[0]), yy)) foreign = true;
        // The shift is the distance from the middle as a share of the zone's size, so it weighs the same in every zone.
        o.cost = o.gap * 0.5 + o.shift * 30 + (o.vertical ? 3 : 0) + (foreign ? 12 : 0);
        valid.push(o);
      }
      const pick = valid.sort((a, b) => a.cost - b.cost)[0];
      if (pick) {
        placed.push(pick.rect);
        result.set(zone, { x: pick.x, y: pick.y, anchor: pick.anchor, line: pick.line });
      } else if (best) {
        // No room outside. The label stays at the best spot inside the zone.
        placed.push(best.rect);
        result.set(zone, { x: best.x, y: best.y, anchor: "middle", line: null });
      }
    }
    return result;
  }

  // A line runs straight from the label to the edge of its zone. It follows the zoom.
  function placeZoneLines(labelG, t) {
    labelG.selectAll("line.dc-zone-label-line").each(function () {
      const from = t.apply(this.__from), to = t.apply(this.__to);
      d3.select(this).attr("x1", from[0]).attr("y1", from[1]).attr("x2", to[0]).attr("y2", to[1]);
    });
  }

  // Circles grow gently with zoom. Names keep their screen size.
  function applyMapZoom(land, points, labels, t, smooth = false) {
    land.attr("transform", t);
    points.selectAll("g.dc-phase-point:not(.dc-phase-exiting)").each(function (d) {
      if (!d.base) d.base = { xy: d.xy.slice(), anchor: [d.anchorX, d.anchorY] };
      const ax = t.applyX(d.base.anchor[0]), ay = t.applyY(d.base.anchor[1]);
      d.xy = [ax + (d.base.xy[0] - d.base.anchor[0]) / t.k, ay + (d.base.xy[1] - d.base.anchor[1]) / t.k];
      d.anchorX = ax;
      d.anchorY = ay;
      d.zoomScale = Math.sqrt(t.k);
      const point = d3.select(this).interrupt();
      (smooth && !prefersReducedMotion() ? point.transition().duration(420).ease(d3.easeCubicInOut) : point)
        .attr("transform", `translate(${d.xy[0]},${d.xy[1]}) scale(${d.zoomScale})`);
      point.select("line.dc-phase-anchor").attr("x1", (ax - d.xy[0]) / d.zoomScale).attr("y1", (ay - d.xy[1]) / d.zoomScale);
    });
    points.selectAll("g.dc-hover-layer").style("opacity", 0);
    // Zone names grow a little with the zoom, like the circles, so they stay in proportion to the land.
    const grow = Math.min(1.8, Math.sqrt(t.k));
    labels.attr("transform", function () { return `translate(${t.apply(this.__base).join(",")}) scale(${grow})`; });
    const layer = labels.node()?.parentNode;
    if (layer) placeZoneLines(d3.select(layer), t);
  }

  // The zone total sits next to the zone name and follows the selection. Only the high value is shown.
  function zoneValueLabel(detail, measure) {
    const high = detail?.high || 0;
    if (measure === "mw") return `${gwRange(high, high)} GW`;
    const digits = high >= 10 ? 0 : 1;
    return `${high.toLocaleString("en-US", { minimumFractionDigits: high === 0 ? 0 : digits, maximumFractionDigits: digits })} TWh`;
  }
  function renderPhaseLayer(phaseG, popupG, phaseGroups, projection, width, height, measure, tab, useOffsets = true, radiusScale = 1, year = null) {
    const projectedPoints = phaseGroups
      .map((group) => {
        const xy = projection([group.longitude, group.latitude]);
        if (!xy) return { ...group, xy };

        const offset = useOffsets ? countryOffset(group.country) : [0, 0];
        return {
          ...group,
          xy: [xy[0] + offset[0], xy[1] + offset[1]],
        };
      })
      .filter((group) => group.xy && Number.isFinite(group.xy[0]) && Number.isFinite(group.xy[1]));

    // Each site is a grey disc whose size shows all announced capacity at the site. The share included in
    // the selection fills the disc from the bottom. The disc does not change with the selection, so
    // positions stay put and only the level rises or falls. A site without a stated size is a small dashed ring.
    // A small nudge only. Circles may still overlap. Smaller circles are drawn on top.
    const sized = projectedPoints.map((group) => {
      const value = siteValue(group, measure);
      const total = siteTotal(group, measure);
      const empty = total > 0 && !(value > 0);
      return { ...group, site_value: value, site_total: total, no_size: !(total > 0), empty,
        flag_keys: showFlags ? siteFlagKeys(group) : null,
        radius: siteRadius(total, measure) * radiusScale,
        inner: value > 0 ? Math.min(siteRadius(total, measure), siteRadius(value, measure)) * radiusScale : 0 };
    });
    // The most common countries come first, in the key and in the slices. Unknown comes last.
    lastFlagKeys = [];
    if (!showFlags) flagFocus = null;
    if (showFlags) {
      ensureFlagPatterns(phaseG.node());
      const counts = d3.rollup(sized.flatMap((d) => d.flag_keys), (v) => v.length, (k) => k);
      const rank = (k) => (k === "unknown" ? -1 : counts.get(k));
      const order = (a, b) => rank(b) - rank(a) || a.localeCompare(b);
      sized.forEach((d) => d.flag_keys.sort(order));
      lastFlagKeys = [...counts.keys()].sort(order);
      if (flagFocus && !lastFlagKeys.includes(flagFocus)) flagFocus = null;
    }
    // r is the drawn size. radius is the full circle, used for the layout.
    const points = resolvePhaseOverlaps(sized, width, height, { minPadding: 1, maxShift: 9, overlap: 1 })
      .map((d) => ({ ...d, r: d.radius }))
      .sort((a, b) => b.r - a.r);
    // With a year, the hover text reads "… in operation in 2030, Dated plans".
    const tabLabel = (year ? `operation in ${year}, ` : "") + TABS.find((item) => item.id === tab).label;
    // The first drawing is immediate. Later changes of selection are animated.
    const duration = phaseG.attr("data-drawn") && !prefersReducedMotion() ? 520 : 0;
    phaseG.attr("data-drawn", "true");

    const groups = phaseG
      .selectAll("g.dc-phase-point")
      .data(points, (d) => d.key)
      .join(
        (enter) => {
          // A new site starts at its own place and fades in there, so it does not travel in from the corner.
          const g = enter.append("g").attr("class", "dc-phase-point").attr("tabindex", 0).attr("role", "button")
            .attr("transform", (d) => `translate(${d.xy[0]},${d.xy[1]})`);
          g.append("line").attr("class", "dc-phase-anchor");
          g.append("circle").attr("class", "dc-phase-hit").attr("fill", "transparent").attr("aria-hidden", "true");
          g.append("circle").attr("class", "dc-phase-disc").attr("r", 0);
          styleShare(g.append("path").attr("class", "dc-phase-share"));
          g.append("g").attr("class", "dc-phase-flags").style("opacity", 0);
          return g;
        },
        (update) => update.classed("dc-phase-exiting", false).interrupt("visibility").style("opacity", 1),
        (exit) => exit.classed("dc-phase-exiting", true).transition("visibility").duration(duration).style("opacity", 0).remove()
      );
    groups.filter(function () { return !this.__dcVisible; }).style("opacity", 0)
      .transition("visibility").duration(duration).style("opacity", 1);
    groups.each(function () { this.__dcVisible = true; });

    const statusText = (d) => siteStatusText(d, measure, tabLabel);

    // Hover: a copy of the site with a soft ring is drawn in a layer on top, with a short label.
    // The circles themselves never change order, so moving the pointer across a cluster does not
    // redraw the map. The styles are set inline so the layer also looks right while an older
    // stylesheet is cached.
    const hover = phaseG.selectAll("g.dc-hover-layer").data([null]).join((enter) => {
      const g = enter.append("g").attr("class", "dc-hover-layer").attr("pointer-events", "none").attr("aria-hidden", "true").style("opacity", 0);
      g.append("circle").attr("class", "dc-hover-halo").style("fill", SITE_FILL).style("fill-opacity", 0.16).style("stroke", "none");
      g.append("circle").attr("class", "dc-hover-disc");
      styleShare(g.append("path").attr("class", "dc-hover-share"));
      return g;
    });
    const tipHost = d3.select(popupG.node().parentNode);
    const tip = tipHost.selectAll("div.dc-site-tip").data([null]).join("div").attr("class", "dc-site-tip").attr("aria-hidden", "true").style("opacity", 0);
    function hideHover() { hover.style("opacity", 0); tip.style("opacity", 0); }
    function showHover(event, d) {
      hover.attr("transform", `translate(${d.xy[0]},${d.xy[1]}) scale(${d.zoomScale || 1})`).style("opacity", 1);
      hover.select(".dc-hover-halo").attr("r", d.r + Math.max(3.5, d.r * 0.3));
      styleRing(hover.select(".dc-hover-disc").attr("r", d.r), d).style("stroke-width", 1.6);
      hover.select(".dc-hover-share").attr("d", circlePath(innerRadius(d))).style("fill", d.flag_keys ? flagFill(d.flag_keys[0]) : SITE_FILL)
        .style("opacity", focusHit(d) ? 1 : 0);
      tip.html("");
      tip.append("strong").text(d.municipality);
      tip.append("span").text(`${statusText(d)}${d.project_count > 1 ? ` · ${d.project_count} projects` : ""}`);
      const box = event.currentTarget.querySelector(".dc-phase-hit").getBoundingClientRect();
      const node = tip.node();
      const above = box.top - node.offsetHeight - 6 > 8;
      const left = Math.min(global.innerWidth - node.offsetWidth - 8, Math.max(8, box.left + box.width / 2 - node.offsetWidth / 2));
      tip.style("left", `${left}px`).style("top", `${above ? box.top - node.offsetHeight - 6 : box.bottom + 6}px`).style("opacity", 1);
    }

    groups
      .classed("scenario-active", (d) => d.scenario_state === "active")
      .classed("scenario-mixed", (d) => d.scenario_state === "mixed")
      .classed("scenario-inactive", (d) => d.scenario_state === "inactive")
      .classed("selection-active", (d) => d.site_value > 0)
      .classed("selection-inactive", (d) => !(d.site_value > 0))
      .classed("hq-match", (d) => d.hq_match_count > 0)
      .classed("hq-partial", (d) => d.hq_match_count > 0 && d.hq_match_count < d.project_count)
      .attr("data-hq-matches", (d) => d.hq_match_count)
      .attr("data-project-count", (d) => d.project_count)
      .attr("data-project-ids", (d) => d.phases.map((project) => project.project_id).join(" "))
      .attr("data-unknown-count", (d) => d.unknown_count)
      .attr("data-selected-count", (d) => d.selected_count)
      .attr("aria-label", (d) => `${d.municipality}, ${d.project_count} project${d.project_count === 1 ? "" : "s"}: ${statusText(d)}`)
      .on("click", function (event, d) {
        event.stopPropagation();
        hideHover();
        showPhasePopup(popupG, d, width, height, measure, tab, event);
      })
      .on("keydown", function (event, d) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          showPhasePopup(popupG, d, width, height, measure, tab, event);
        }
      })
      .on("mouseenter.hover focus.hover", showHover)
      .on("mouseleave.hover blur.hover", hideHover);
    groups.transition().duration(duration).ease(d3.easeCubicInOut).attr("transform", (d) => `translate(${d.xy[0]},${d.xy[1]})`);

    groups
      .select("line.dc-phase-anchor")
      .attr("x1", (d) => d.anchorX - d.xy[0])
      .attr("y1", (d) => d.anchorY - d.xy[1])
      .attr("x2", 0)
      .attr("y2", 0)
      .attr("opacity", (d) => (d.hasOffset ? 1 : 0));

    groups.order();
    hover.raise();
    // The disc keeps its current opacity until the transition moves it, so a dot fades as it grows.
    const blue = computedSiteFill(phaseG.node());
    groups.select("circle.dc-phase-disc").each(function (d) {
      if (!duration) { styleRing(d3.select(this), d); return; }
      // The transition starts from the colour on screen. A CSS variable cannot be faded from.
      const shown = global.getComputedStyle(this);
      this.style.fill = shown.fill;
      this.style.stroke = shown.stroke;
      styleRing(d3.select(this).transition("look").duration(duration).ease(d3.easeCubicInOut), d, blue)
        .on("end", function () { styleRing(d3.select(this), d); });
    })
      .transition().duration(duration).ease(d3.easeCubicInOut).attr("r", (d) => d.r);
    groups.select("path.dc-phase-share")
      .transition().duration(duration).ease(d3.easeCubicInOut)
      .attrTween("d", function (d) {
        // The disc grows or shrinks from its current size, so an interrupted change continues from where it was.
        const r = d3.interpolate(this.__inner ?? 0, innerRadius(d));
        return (t) => {
          this.__inner = r(t);
          return circlePath(this.__inner);
        };
      });
    // With flags shown, the filled part shows the flags: one flag, or one equal slice per country. The flags lie
    // over the blue disc and fade in and out, so turning them on or off is a soft change. While they fade out,
    // they keep their last look.
    groups.select("g.dc-phase-flags").each(function (d) {
      const layer = d3.select(this);
      layer.transition("flags").duration(duration).ease(d3.easeCubicInOut).style("opacity", d.flag_keys && focusHit(d) ? 1 : 0);
      if (!d.flag_keys) return;
      const n = d.flag_keys.length;
      const parts = d.flag_keys.map((key, i) => ({ key, n, a0: (2 * Math.PI * i) / n, a1: (2 * Math.PI * (i + 1)) / n }));
      const r = innerRadius(d);
      layer.selectAll("path").data(parts, (part) => `${part.n}:${part.key}`).join("path")
        .style("fill", (part) => flagFill(part.key)).style("stroke", FLAG_EDGE).style("stroke-width", 0.6)
        .transition().duration(duration).ease(d3.easeCubicInOut)
        .attrTween("d", function (part) {
          const ri = d3.interpolate(this.__r ?? 0, r);
          return (t) => { this.__r = ri(t); return part.n === 1 ? circlePath(this.__r) : wedgePath(this.__r, part.a0, part.a1); };
        });
    });
    // With a country picked, the other sites lose their filled part and keep only the grey ring.
    groups.select("path.dc-phase-share").transition("focus").duration(duration).ease(d3.easeCubicInOut)
      .style("opacity", (d) => (focusHit(d) ? 1 : 0));
    // The click area covers the whole outline. Smaller sites lie on top, so they stay clickable in clusters.
    groups.select("circle.dc-phase-hit").attr("r", (d) => Math.max(d.no_size || d.empty ? 4.5 : 7, d.r + 2));
    hideHover();
  }

  function showPhasePopup(host, group, width, height, measure, tab, event) {
    host.selectAll("*").remove();
    host.attr("hidden", null);
    const box = host.append("div").attr("class", "dc-project-popup").attr("role", "dialog").attr("aria-label", group.municipality || group.zone);
    const header = box.append("div").attr("class", "dc-project-popup-heading");
    header.append("strong").text(group.municipality || group.zone);
    header.append("button").attr("type", "button").attr("aria-label", "Close project details").text("×").on("click", () => host.attr("hidden", true));
    // Divs, not paragraphs, so the site's paragraph styles do not change the card's text sizes.
    box.append("div").attr("class", "dc-project-popup-meta").text([countryLabel(group.country), group.bidding_zone || group.zone].filter(Boolean).join(" · "));
    // The card shows all announced capacity at the site, whatever the selection: the stages with their values,
    // and then each project with its total. Plain text only. Stages outside the selection are in grey text.
    const tabItem = TABS.find((item) => item.id === tab);
    const selected = tabItem.classes;
    const projects = group.phases.filter((row) => !group.hq_mode || group.hq_mode === "none" || matchesHq(row, group.hq_mode));
    const stageValue = (project, klass, bound) => (project.classes || []).find((row) => row.evidence_class === klass)?.[`${measure}_${bound}`] || 0;
    const stages = CLASSES.map((klass) => ({
      klass,
      low: projects.reduce((sum, p) => sum + stageValue(p, klass, "low"), 0),
      high: projects.reduce((sum, p) => sum + stageValue(p, klass, "high"), 0),
      included: selected.includes(klass),
    })).filter((stage) => stage.high > 0);
    const siteHigh = stages.reduce((sum, stage) => sum + stage.high, 0);
    box.append("div").attr("class", "dc-project-popup-summary").text(siteStatusText(group, measure, tabItem.label));
    if (siteHigh > 0) {
      const list = box.append("div").attr("class", "dc-project-class-list");
      for (const stage of stages) {
        const line = list.append("div").attr("class", "dc-project-class-value").classed("dc-project-class-out", !stage.included);
        line.append("span").text(CLASS_LABELS[CLASSES.indexOf(stage.klass)]);
        line.append("strong").text(siteRange({ low: stage.low, high: stage.high }, measure));
      }
    }
    for (const project of projects) {
      const item = box.append("section").attr("class", "dc-project-popup-project");
      const title = item.append("div").attr("class", "dc-project-popup-project-title");
      title.append("strong").text(project.project_name);
      const own = CLASSES.filter((klass) => stageValue(project, klass, "high") > 0);
      const low = own.reduce((sum, klass) => sum + stageValue(project, klass, "low"), 0);
      const high = own.reduce((sum, klass) => sum + stageValue(project, klass, "high"), 0);
      if (high > 0) title.append("span").text(siteRange({ low, high }, measure));
      const stageNames = own.map((klass) => CLASS_LABELS[CLASSES.indexOf(klass)]).join(", ");
      const note = project.capacity_known ? stageNames : "Project without MW";
      item.append("span").attr("class", "dc-project-popup-meta").text([project.status, note].filter(Boolean).join(" · "));
    }
    const node = box.node();
    const left = Math.min(global.innerWidth - node.offsetWidth - 12, Math.max(12, (event?.clientX || global.innerWidth / 2) + 12));
    const top = Math.min(global.innerHeight - node.offsetHeight - 12, Math.max(12, (event?.clientY || 80) + 12));
    box.style("left", `${left}px`).style("top", `${Math.max(12, top)}px`);
  }

  // The card for a selected site: what the site is, how much of it is included, the stages and each project.
  // A button on each project opens it in the project list below the map.
  /*! Flags: flag-icons 7.6.0, https://github.com/lipis/flag-icons. MIT License. Copyright (c) 2013 Panayiotis Lipiridis. */
  // Round flags for the country of a company's global headquarters. The images are kept in this script, so the
  // page needs no separate files. Unchanged copies of the flags/1x1 images of flag-icons, with whitespace removed.
  const FLAG_SVGS = {
      "CA": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#fff\" d=\"M81.1 0h362.3v512H81.1z\"/><path fill=\"#d52b1e\" d=\"M-100 0H81.1v512H-100zm543.4 0h181.1v512H443.4zM135.3 247.4l-14 4.8 65.4 57.5c5 14.8-1.7 19.1-6 26.9l71-9-1.8 71.5 14.8-.5-3.3-70.9 71.2 8.4c-4.4-9.3-8.3-14.2-4.3-29l65.4-54.5-11.4-4.1c-9.4-7.3 4-34.8 6-52.2 0 0-38.1 13.1-40.6 6.2l-9.9-18.5-34.6 38c-3.8 1-5.4-.6-6.3-3.8l16-79.7-25.4 14.3q-3.3 1.3-5.6-2.4l-24.5-49-25.2 50.9q-3 2.7-5.4.8l-24.2-13.6 14.5 79.2c-1.1 3-3.9 4-7.1 2.3l-33.3-37.8c-4.3 7-7.3 18.4-13 21-5.7 2.3-25-4.9-37.9-7.7 4.4 15.9 18.2 42.3 9.5 51z\"/></svg>",
      "CH": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><g fill-rule=\"evenodd\" stroke-width=\"1pt\"><path fill=\"red\" d=\"M0 0h512v512H0z\"/><g fill=\"#fff\"><path d=\"M96 208h320v96H96z\"/><path d=\"M208 96h96v320h-96z\"/></g></g></svg>",
      "DE": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#fc0\" d=\"M0 341.3h512V512H0z\"/><path fill=\"#000001\" d=\"M0 0h512v170.7H0z\"/><path fill=\"red\" d=\"M0 170.7h512v170.6H0z\"/></svg>",
      "DK": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#c8102e\" d=\"M0 0h512.1v512H0z\"/><path fill=\"#fff\" d=\"M144 0h73.1v512H144z\"/><path fill=\"#fff\" d=\"M0 219.4h512.1v73.2H0z\"/></svg>",
      "FI": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#fff\" d=\"M0 0h512v512H0z\"/><path fill=\"#002f6c\" d=\"M0 186.2h512v139.6H0z\"/><path fill=\"#002f6c\" d=\"M123.2 0h139.6v512H123.1z\"/></svg>",
      "FR": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#fff\" d=\"M0 0h512v512H0z\"/><path fill=\"#000091\" d=\"M0 0h170.7v512H0z\"/><path fill=\"#e1000f\" d=\"M341.3 0H512v512H341.3z\"/></svg>",
      "GB": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#012169\" d=\"M0 0h512v512H0z\"/><path fill=\"#FFF\" d=\"M512 0v64L322 256l190 187v69h-67L254 324 68 512H0v-68l186-187L0 74V0h62l192 188L440 0z\"/><path fill=\"#C8102E\" d=\"m184 324 11 34L42 512H0v-3zm124-12 54 8 150 147v45zM512 0 320 196l-4-44L466 0zM0 1l193 189-59-8L0 49z\"/><path fill=\"#FFF\" d=\"M176 0v512h160V0zM0 176v160h512V176z\"/><path fill=\"#C8102E\" d=\"M0 208v96h512v-96zM208 0v512h96V0z\"/></svg>",
      "HK": "<svg xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" viewBox=\"0 0 512 512\"><path fill=\"#EC1B2E\" d=\"M0 0h512v512H0\"/><path id=\"hk-a\" fill=\"#fff\" d=\"M282.3 119.2C203 114 166.6 218 241.6 256.4 215.6 234 221 201 231.5 184l1.9 1c-13.8 23.6-11.2 52.8 11 71-12.6-12.2-9.4-39 12.2-48.8s23.6-39.3 16.4-49.1q-14.7-25.6 9.3-39zM243.9 180l-4.7 7.4-1.8-8.6-8.6-2.3 7.8-4.3-.6-9 6.5 6.2 8.3-3.3-3.7 8 5.6 6.9z\"/><use xlink:href=\"#hk-a\" transform=\"rotate(72 248.5 259.5)\"/><use xlink:href=\"#hk-a\" transform=\"rotate(144 248.5 259.5)\"/><use xlink:href=\"#hk-a\" transform=\"rotate(216 248.5 259.5)\"/><use xlink:href=\"#hk-a\" transform=\"rotate(288 248.5 259.5)\"/></svg>",
      "IS": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><defs><clipPath id=\"is-a\"><path fill-opacity=\".7\" d=\"M85.4 0h486v486h-486z\"/></clipPath></defs><g fill-rule=\"evenodd\" stroke-width=\"0\" clip-path=\"url(#is-a)\" transform=\"translate(-90)scale(1.0535)\"><path fill=\"#003897\" d=\"M0 0h675v486H0z\"/><path fill=\"#fff\" d=\"M0 189h189V0h108v189h378v108H297v189H189V297H0z\"/><path fill=\"#d72828\" d=\"M0 216h216V0h54v216h405v54H270v216h-54V270H0z\"/></g></svg>",
      "NL": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#ae1c28\" d=\"M0 0h512v170.7H0z\"/><path fill=\"#fff\" d=\"M0 170.7h512v170.6H0z\"/><path fill=\"#21468b\" d=\"M0 341.3h512V512H0z\"/></svg>",
      "NO": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#ed2939\" d=\"M0 0h512v512H0z\"/><path fill=\"#fff\" d=\"M128 0h128v512H128z\"/><path fill=\"#fff\" d=\"M0 192h512v128H0z\"/><path fill=\"#002664\" d=\"M160 0h64v512h-64z\"/><path fill=\"#002664\" d=\"M0 224h512v64H0z\"/></svg>",
      "SE": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#005293\" d=\"M0 0h512v512H0z\"/><path fill=\"#fecb00\" d=\"M134 0v204.8H0v102.4h134V512h102.4V307.2H512V204.8H236.4V0z\"/></svg>",
      "SG": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><defs><clipPath id=\"sg-a\"><path fill-opacity=\".7\" d=\"M27.7 0h708.6v708.7H27.7z\"/></clipPath></defs><g fill-rule=\"evenodd\" clip-path=\"url(#sg-a)\" transform=\"translate(-20)scale(.72249)\"><path fill=\"#fff\" d=\"M0 0h1063v708.7H0z\"/><path fill=\"#df0000\" d=\"M0 0h1063v354.3H0z\"/><path fill=\"#fff\" d=\"M245.2 59.4a124.6 124.6 0 0 0 1.1 243.9 126.9 126.9 0 1 1-1.1-243.9\"/><path fill=\"#fff\" d=\"m202 162.4-18.9-13.8 23.5-.2 7.2-22.3 7.5 22.3h23.4l-18.8 14 7.2 22.3L214 171l-19 13.8zm26 76.9-19-13.8 23.5-.2 7.3-22.3 7.4 22.2h23.5l-19 14 7.3 22.3-19-13.6-19 13.8zm86.3-.6-19-13.8 23.4-.2 7.3-22.3 7.4 22.3H357l-18.9 14 7.3 22.3-19.1-13.7-19 13.8zm25.7-76.2-19-13.8 23.5-.2 7.2-22.3 7.5 22.2h23.4l-18.8 14 7.2 22.3-19.1-13.6-19 13.8zM271.7 112l-19-13.8 23.5-.2 7.3-22.3 7.4 22.3h23.5l-19 14 7.3 22.2-19-13.6-19 13.8z\"/></g></svg>",
      "US": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><path fill=\"#bd3d44\" d=\"M0 0h512v512H0\"/><path stroke=\"#fff\" stroke-width=\"40\" d=\"M0 58h512M0 137h512M0 216h512M0 295h512M0 374h512M0 453h512\"/><path fill=\"#192f5d\" d=\"M0 0h390v275H0z\"/><marker id=\"us-a\" markerHeight=\"30\" markerWidth=\"30\"><path fill=\"#fff\" d=\"m15 0 9.3 28.6L0 11h30L5.7 28.6\"/></marker><path fill=\"none\" marker-mid=\"url(#us-a)\" d=\"m0 0 18 11h65 65 65 65 66L51 39h65 65 65 65L18 66h65 65 65 65 66L51 94h65 65 65 65L18 121h65 65 65 65 66L51 149h65 65 65 65L18 177h65 65 65 65 66L51 205h65 65 65 65L18 232h65 65 65 65 66z\"/></svg>"
  };
  function regionName(code) {
    try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code); } catch { return code; }
  }
  // A known country gets its flag. An unknown headquarters gets a plain grey circle of the same size.
  function flagHtml(code) {
    const c = String(code || "").toUpperCase();
    return FLAG_SVGS[c] ? `<img class="dc-flag" src="data:image/svg+xml,${encodeURIComponent(FLAG_SVGS[c])}" alt="" width="14" height="14">`
      : '<span class="dc-flag dc-flag-unknown" aria-hidden="true"></span>';
  }

  function renderSiteCard(host, group, measure, tab, yearLabel, onClose, actorsByProject = new Map()) {
    host.selectAll("*").remove();
    const tabItem = TABS.find((item) => item.id === tab);
    const projects = group.phases.filter((row) => !group.hq_mode || group.hq_mode === "none" || matchesHq(row, group.hq_mode));
    const card = host.append("div").attr("class", "dc-site-card").attr("role", "region").attr("aria-label", `Selected site: ${group.municipality}`);
    const head = card.append("div").attr("class", "dc-site-card-head");
    const titles = head.append("div");
    titles.append("div").attr("class", "dc-site-card-kicker").text("Selected site");
    titles.append("div").attr("class", "dc-site-card-title").text(projects.length === 1 ? projects[0].project_name : group.municipality);
    titles.append("div").attr("class", "dc-site-card-meta").text([projects.length === 1 ? group.municipality : `${projects.length} projects`,
      countryLabel(group.country), group.bidding_zone].filter(Boolean).join(" · "));
    head.append("button").attr("type", "button").attr("class", "dc-site-card-close").attr("aria-label", "Close site details").text("×")
      .on("click", onClose);
    const types = [...new Set(projects.flatMap((project) => splitTags(project.type)))];
    if (types.length) titles.append("div").attr("class", "dc-site-card-meta").text(types.join(", "));
    const where = yearLabel ? `in operation in ${yearLabel}, ${tabItem.label}` : `in ${tabItem.label}`;
    const value = siteValue(group, measure), total = siteTotal(group, measure);
    // The included amount, with what it is part of beside it.
    const summary = card.append("div").attr("class", "dc-site-card-summary");
    if (!(total > 0)) summary.append("strong").text("No stated size");
    else {
      summary.append("strong").text(value > 0 ? siteAmount(value, measure) : "None");
      summary.append("span").text(value >= total - 1e-6 ? ` ${where}` : ` of ${siteAmount(total, measure)} ${value > 0 ? where : `${measure === "mw" ? "announced" : "estimated"} is ${where}`}`);
    }
    if (yearLabel) summary.append("span").attr("class", "dc-site-card-note").text("Model result");
    const stageValue = (project, klass, bound) => (project.classes || []).find((row) => row.evidence_class === klass)?.[`${measure}_${bound}`] || 0;
    // One project: its description from the project list. Several projects: each gets its own short row.
    if (projects.length === 1 && projects[0].description) card.append("div").attr("class", "dc-site-card-text").text(projects[0].description);
    for (const project of projects) {
      const item = card.append("div").attr("class", "dc-site-card-project");
      const own = CLASSES.filter((klass) => stageValue(project, klass, "high") > 0);
      const low = own.reduce((sum, klass) => sum + stageValue(project, klass, "low"), 0);
      const high = own.reduce((sum, klass) => sum + stageValue(project, klass, "high"), 0);
      if (projects.length > 1) {
        const title = item.append("div").attr("class", "dc-site-card-project-title");
        title.append("strong").text(project.project_name);
        if (high > 0) title.append("span").text(siteRange({ low, high }, measure));
      }
      item.append("div").attr("class", "dc-site-card-meta").text([project.status, project.capacity_known ? "" : "No MW figure"].filter(Boolean).join(" · "));
      // The companies behind the project, each with the flag of its global headquarters.
      const companies = actorsByProject.get(project.project_id) || [];
      const list = item.append("div").attr("class", "dc-site-card-companies");
      if (!companies.length) list.append("div").attr("class", "dc-site-card-company dc-site-card-company-none").text("Companies not yet reviewed");
      for (const actor of companies) {
        const row = list.append("div").attr("class", "dc-site-card-company");
        row.html(flagHtml(actor.hq_country));
        row.append("span").attr("class", "dc-site-card-company-name").text(actor.actor_name);
        row.append("span").attr("class", "dc-site-card-company-hq")
          .text(actor.hq_country ? `HQ ${[actor.hq_city, regionName(actor.hq_country)].filter(Boolean).join(", ")}` : "HQ not confirmed");
      }
      item.append("button").attr("type", "button").attr("class", "dc-site-card-link")
        .attr("aria-label", `Show ${project.project_name} in the project list`).text("Show in project list")
        .on("click", () => global.document.dispatchEvent(new CustomEvent("dc:show-project", { detail: { id: project.project_id } })));
    }
  }

  // Reference circles drawn inside each other, all resting on the same bottom point.
  // A thin line runs from the top of each circle to its value on the right.
  // Each value sits level with the top of its circle when there is room. When two values would
  // sit too close, they are spread evenly around the circle tops and the lines bend to reach them.
  // This matters most on a phone, where the circles are small.
  // k is the number of screen pixels per map unit, so the key matches the circles it explains.
  function drawSizeKey(container, measure, k) {
    const scale = SITE_SCALE[measure];
    const format = (value) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
    // Largest first, so the labels run from the top down.
    const keys = [...scale.keys].sort((a, b) => b - a).map((value) => ({ value, r: siteRadius(value, measure) * k, text: `${format(value)} ${scale.unit}` }));
    const R = keys[0].r;
    const gap = 13;
    const cx = 1 + R;
    const base = 2 * R;
    keys.forEach((key) => { key.top = base - 2 * key.r; });
    // Labels that would overlap are joined into a group, centred on the mean of their circle tops.
    let groups = keys.map((key) => ({ keys: [key], y: key.top }));
    for (let i = 1; i < groups.length; i++) {
      const a = groups[i - 1], b = groups[i];
      if (a.y + a.keys.length * gap > b.y) {
        const joined = [...a.keys, ...b.keys];
        const mean = joined.reduce((sum, key) => sum + key.top, 0) / joined.length;
        groups.splice(i - 1, 2, { keys: joined, y: mean - (joined.length - 1) * gap / 2 });
        i = 0;
      }
    }
    groups.forEach((group) => group.keys.forEach((key, j) => { key.y = group.y + j * gap; }));
    // Room for the text above the first label and below the last one.
    const top = Math.min(0, keys[0].y - 7);
    const bottom = Math.max(base, keys.at(-1).y + 5);
    const h = bottom - top + 2;
    const bend = cx + R + 3, labelX = bend + 9;
    const svg = container.append("svg").attr("class", "dc-site-key-sizes dc-site-key-nested").attr("height", h).attr("aria-hidden", true);
    const g = svg.append("g").attr("transform", `translate(0,${1 - top})`);
    keys.forEach((key) => {
      g.append("circle").attr("cx", cx).attr("cy", base - key.r).attr("r", key.r)
        .style("fill", "none").style("stroke", "var(--dc-muted)").style("stroke-width", 0.9);
    });
    let width = labelX;
    keys.forEach((key) => {
      g.append("path").attr("d", `M${cx},${key.top}H${bend}L${bend + 5},${key.y}H${labelX - 3}`)
        .style("fill", "none").style("stroke", "var(--dc-muted)").style("stroke-width", 0.6).style("stroke-opacity", 0.8);
      const text = g.append("text").attr("x", labelX).attr("y", key.y + 4).text(key.text);
      const w = text.node().getComputedTextLength ? text.node().getComputedTextLength() : 50;
      width = Math.max(width, labelX + w + 2);
    });
    svg.attr("width", Math.ceil(width));
    return svg;
  }

  // The share symbol and the no-size ring, after the size key. The same for every selection.
  // Each symbol's label sits on the same baseline as the size labels, with the symbol in front of it.
  // The two symbols share one group, so on a narrow screen they wrap together to a line below the sizes.
  // The row is bottom-aligned, so the baselines match.
  // The symbols, one per line, named for the current selection.
  function drawSymbolKey(container, k, iconRadius = 7, tab = DEFAULT_TAB, year = null) {
    const group = container.append("div").attr("class", "dc-site-key-symbols");
    const label = TABS.find((item) => item.id === tab).label;
    const where = year ? `in operation in ${year}, ${label}` : `included in ${label}`;
    const item = (drawSymbol, symbolWidth, text) => {
      const h = Math.max(20, iconRadius * 2 + 4);
      const svg = group.append("svg").attr("class", "dc-site-key-sizes dc-site-key-item").attr("height", h).attr("aria-hidden", true);
      drawSymbol(svg.append("g").attr("transform", `translate(${symbolWidth / 2 + 1},${h / 2})`));
      const text_ = svg.append("text").attr("x", symbolWidth + 8).attr("y", h / 2 + 4).text(text);
      const w = Math.ceil(text_.node().getComputedTextLength ? text_.node().getComputedTextLength() : 200);
      svg.attr("width", symbolWidth + 10 + w);
    };
    // The two symbols turn grey when flags are shown, and blue again when they are hidden. The change is soft.
    const keyFill = showFlags ? KEY_GREY : SITE_FILL;
    const target = showFlags ? KEY_GREY : computedSiteFill(group.node());
    const fade = (sel) => {
      const start = lastKeyFill ?? target;
      sel.style("fill", start).style("stroke", null);
      if (start !== target && !prefersReducedMotion()) sel.transition().duration(520).ease(d3.easeCubicInOut).style("fill", target)
        .on("end", function () { d3.select(this).style("fill", keyFill); });
      else sel.style("fill", keyFill);
    };
    item((g) => fade(styleShare(g.append("path").attr("d", circlePath(iconRadius * 0.62)), 0.8)),
      iconRadius * 2, where.charAt(0).toUpperCase() + where.slice(1));
    item((g) => {
      const ring = styleRing(g.append("circle").attr("r", iconRadius), {});
      fade(ring);
      const start = lastKeyFill ?? target;
      ring.style("stroke", start);
      if (start !== target && !prefersReducedMotion()) ring.transition("stroke").duration(520).ease(d3.easeCubicInOut).style("stroke", target)
        .on("end", function () { d3.select(this).style("stroke", keyFill); });
      else ring.style("stroke", keyFill);
    }, iconRadius * 2, "All announced at the site");
    lastKeyFill = target;
    item((g) => styleRing(g.append("circle").attr("r", SITE_RING_RADIUS * k), { no_size: true }), iconRadius * 2, "No stated size");
  }



  // The zone totals are written on the map, so all land has one quiet colour.
  const LAND_FILL = "var(--dc-land-flat)";


  function renderMapLegend(root, measure, tab = DEFAULT_TAB, year = null) {
    // The key occupies the empty lower right corner, without a separate surface.
    const host = root.select(".dc-scenario-svg-wrap");
    const legend = (host.empty() ? root : host).selectAll(".dc-map-scale").data([null]).join("div").attr("class", "dc-map-scale dc-site-key");
    // Everything but the flag key is drawn again. The flag key stays, so it can open and close softly.
    legend.selectAll(":scope > :not(.dc-flag-key)").remove();
    // The map is drawn in a 760-unit viewBox and scaled to the page. The key uses the same scale.
    const mapSvg = root.select(".dc-scenario-svg").node();
    const k = mapSvg && mapSvg.getBoundingClientRect().width ? mapSvg.getBoundingClientRect().width / 760 : 1;
    const mobileScale = root.classed("dc-map-compact") ? MOBILE_SITE_SCALE : 1;
    drawSizeKey(legend, measure, k * mobileScale);
    drawSymbolKey(legend, k * mobileScale, 7 * mobileScale, tab, year);
    // The new parts go before the flag key. The flag key itself is never moved, since moving it would cut
    // its opening or closing short.
    const flagKey = legend.select(":scope > .dc-flag-key").node();
    if (flagKey) for (const child of [...legend.node().children]) if (child !== flagKey) legend.node().insertBefore(child, flagKey);
    updateFlagKey(legend);
  }

  // The countries on the map, each with its flag, in the same order as the slices. The key is made the first
  // time flags are shown and then stays. It opens and closes with a CSS transition, and keeps its rows while
  // it closes.
  function updateFlagKey(legend) {
    let key = legend.select(".dc-flag-key");
    const open = showFlags && lastFlagKeys.length > 0;
    if (key.empty()) {
      if (!open) return;
      key = legend.append("div").attr("class", "dc-flag-key");
      key.append("div").attr("class", "dc-flag-key-inner");
      key.node().getBoundingClientRect();
    }
    if (open) {
      const inner = key.select(".dc-flag-key-inner");
      inner.selectAll("*").remove();
      inner.append("div").attr("class", "dc-flag-key-title").text("Developer's headquarters");
      inner.append("div").attr("class", "dc-flag-key-hint").text(flagFocus ? "Select the country again to show all." : "Select a country to show only its sites.");
      const pick = (code) => { flagFocus = flagFocus === code ? null : code; redrawMap?.(); };
      for (const code of lastFlagKeys) {
        const name = code === "unknown" ? "Unknown" : regionName(code);
        const row = inner.append("div").attr("class", "dc-flag-key-row").attr("role", "button").attr("tabindex", 0)
          .attr("aria-pressed", String(flagFocus === code)).attr("aria-label", `Show only sites with headquarters: ${name}`)
          .classed("dc-flag-key-dim", Boolean(flagFocus) && flagFocus !== code)
          .on("click", () => pick(code))
          .on("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(code); } });
        if (code === "unknown") row.append("span").attr("class", "dc-flag dc-flag-unknown").attr("aria-hidden", "true").style("background", FLAG_UNKNOWN);
        else row.html(flagHtml(code));
        row.append("span").text(name);
      }
    }
    key.classed("dc-flag-key-open", open).attr("aria-hidden", open ? null : "true");
  }


  // Context only: shares of electricity consumption in a reference year, exported with the method.
  // The share of 2025 electricity use in a zone or country, for annual electricity use only. Empty otherwise.
  function useShare(data, id, detail, measure) {
    return measure === "twh" ? shareLabel(detail || {}, consumptionFor(data, id)) : "";
  }
  function consumptionFor(data, zoneOrCountry) {
    const zones = data?.method?.assumptions?.context_consumption?.zones;
    if (!zones) return null;
    const ids = Object.keys(zones).filter((zone) => zone === zoneOrCountry || (zoneOrCountry.length === 2 && zone.startsWith(zoneOrCountry)));
    return ids.length ? ids.reduce((sum, zone) => sum + Number(zones[zone]), 0) : null;
  }
  function shareLabel(detail, base) {
    if (!base || !(detail.high > 0)) return "";
    const pct = (value) => {
      const p = (100 * value) / base;
      return p > 0 && p < 1 ? "<1" : String(Math.round(p));
    };
    const low = pct(detail.low || 0), high = pct(detail.high);
    return (low === high ? high : `${low}–${high}`) + "%";
  }

  // What a circle on the map shows, for the current selection. It is the short text above the map.
  function circleText(tab = DEFAULT_TAB, measure = DEFAULT_MEASURE, hq = "none", type = [], year = null) {
    const label = TABS.find((item) => item.id === tab).label;
    const hqText = hq === "none" ? "" : `, from developers headquartered ${{ domestic: "in the project's own country", other_europe: "elsewhere in Europe", outside_europe: "outside Europe" }[hq]}`;
    const what = measure === "mw" ? "power" : "yearly electricity use";
    const kind = measure === "mw" ? "Announced" : "Estimated";
    const selectedTypes = Array.isArray(type) ? type : type === "all" ? [] : [type];
    const typeText = selectedTypes.length ? ` for ${selectedTypes.join(" or ")} projects` : "";
    if (year) return `Modelled ${what} in operation in ${year} in ${label}${typeText}${hqText}, at the upper value. Grey shows all announced capacity at the site.`;
    const size = `${kind} ${what} per site${typeText}${hqText}, at the upper value.`;
    return tab === "announced" ? size : `${size} ${showFlags ? "The filled part" : "Blue"} shows how much is included in ${label}.`;
  }


  // An equal-area projection, so countries and zones keep their true relative sizes.
  const mapProjection = () => d3.geoConicEqualArea().parallels([57, 68]).rotate([-17, 0]);
  // The overview fits the Nordic zones. Neighbours do not change its scale.
  const mapLayout = () => global.innerWidth <= 600 ? "mobile" : global.innerWidth <= 900 ? "compact" : "wide";
  const MAP_LAYOUTS = {
    wide: { extent: [[150, 36], [610, 506]], bottom: 40 },
    compact: { extent: [[100, 28], [660, 720]], bottom: 40 },
    mobile: { extent: [[22, 24], [738, 990]], bottom: 35 },
  };

  function mount(container, data, shared) {
    const geojson = data.bidding_zones;
    const actorsByProject = d3.group(data.actors || [], (actor) => actor.project_id);
    const width = 760;
    let height = 570;
    let { family: tab, measure, hq, type } = shared.get();
    const root = d3.select(container).attr("class", "dc-scenario-map-root");
    // A failed earlier mount may have left a partial SVG behind.
    root.selectAll("*").remove();
    // Every tab and measure variant is laid out in the same grid cell and only the current one is visible.
    // The block then keeps the height of the longest variant, so the page does not shift when the selection changes.
    const headlineNode = root.append("div").attr("class", "dc-map-headline").attr("aria-live", "polite");
    const figure = root.append("div").attr("class", "dc-scenario-svg-wrap");
    const svg = figure.append("svg").attr("class", "dc-scenario-svg").attr("role", "img");
    let layoutName = mapLayout();
    let compact = layoutName !== "wide";
    const projection = mapProjection();
    const path = d3.geoPath(projection);
    // Fits the map to the layout. The height follows the lowest country, so there is no empty band below.
    function fitMap() {
      const layout = MAP_LAYOUTS[layoutName];
      projection.fitExtent(layout.extent, geojson);
      // On a narrow screen the width sets the scale, so the land would sit low with an empty band above it.
      // It is moved up to the top of the frame.
      if (compact) {
        const top = d3.min(geojson.features, (f) => translatedBounds(f, path)[0][1]);
        const [tx, ty] = projection.translate();
        projection.translate([tx, ty - (top - layout.extent[0][1])]);
      }
      height = Math.ceil(d3.max(geojson.features, (f) => translatedBounds(f, path)[1][1]) + layout.bottom);
      svg.attr("viewBox", `0 0 ${width} ${height}`);
      root.classed("dc-map-compact", compact);
    }
    fitMap();
    // Neighbouring countries are context only: thin outlines that fade out with distance from Nordic land and
    // near the edge of the map, so the map has no visible edge. The fade is worked out once in the script.
    // Each outline is cut into short pieces, each piece gets an opacity, and pieces with about the same opacity
    // share one path. The browser then draws a few plain lines, with no masks or filters, which keeps the map fast.
    // The width is in screen pixels, so the lines look the same on a phone and a wide screen.
    const NEIGHBOUR_STYLE = { stroke: "#c9bfae", width: 0.85 };
    const NEIGHBOUR_FADE = { near: 40, far: 110, edge: 36, levels: 8, step: 5 };
    let neighbourData = null;
    function drawNeighbours() {
      if (!neighbourData) return;
      const { near, far, edge, levels, step } = NEIGHBOUR_FADE;
      // Nordic outline points in a coarse grid, so the nearest one is found quickly.
      const cell = far, grid = new Map();
      const addPoint = (p) => {
        const key = `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(p);
      };
      const walk = (c, fn) => { if (typeof c[0] === "number") fn(c); else c.forEach((x) => walk(x, fn)); };
      geojson.features.forEach((f) => walk(f.geometry.coordinates, (c) => { const p = projection(c); if (p) addPoint(p); }));
      const nearest = (x, y) => {
        const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
        let best = Infinity;
        for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) {
          for (const p of grid.get(`${i},${j}`) || []) best = Math.min(best, (p[0] - x) ** 2 + (p[1] - y) ** 2);
        }
        return Math.sqrt(best);
      };
      const smooth = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
      const fade = (x, y) => (1 - smooth((nearest(x, y) - near) / (far - near)))
        * smooth(Math.min(x, y, width - x, height - y) / edge);
      // One list of path pieces per opacity level. Pieces that follow each other at the same level are joined.
      const parts = Array.from({ length: levels }, () => []);
      const ring = (coordinates) => {
        const points = coordinates.map((c) => projection(c)).filter(Boolean);
        let open = -1;
        for (let n = 1; n < points.length; n++) {
          const [x0, y0] = points[n - 1], [x1, y1] = points[n];
          const pieces = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
          for (let m = 0; m < pieces; m++) {
            const t0 = m / pieces, t1 = (m + 1) / pieces;
            const ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0, bx = x0 + (x1 - x0) * t1, by = y0 + (y1 - y0) * t1;
            const level = Math.round(fade((ax + bx) / 2, (ay + by) / 2) * levels) - 1;
            if (level < 0) { open = -1; continue; }
            const list = parts[level];
            if (open === level) list.push(`L${bx.toFixed(1)},${by.toFixed(1)}`);
            else list.push(`M${ax.toFixed(1)},${ay.toFixed(1)}L${bx.toFixed(1)},${by.toFixed(1)}`);
            open = level;
          }
        }
      };
      neighbourData.features.forEach((f) => {
        const polygons = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [];
        polygons.forEach((polygon) => polygon.forEach(ring));
      });
      neighboursG.selectAll("path").data(parts).join("path")
        .attr("d", (d) => d.join(""))
        .attr("stroke-opacity", (d, i) => (i + 1) / levels)
        .style("fill", "none").style("stroke", NEIGHBOUR_STYLE.stroke).style("stroke-width", NEIGHBOUR_STYLE.width)
        .style("stroke-linejoin", "round").style("stroke-linecap", "round").style("vector-effect", "non-scaling-stroke");
    }
    // The map fills the text width on a wide screen, so the drawing is scaled up. The zone labels are scaled back,
    // so they keep the size they have at the former width of 640 px and match the other small text on the page.
    // The key is redrawn when the width changes, so its circles keep matching the circles on the map.
    // The label size is set here and not with calc() in the stylesheet, because the site's CSS minifier breaks
    // custom properties inside calc().
    let keyWidth = 0;
    let mapPixel = 1;
    // Zone labels in screen pixels: 12 px on a wide screen, the size of the legend text, and 10 px on a phone.
    const labelBase = () => (root.classed("dc-map-compact") ? 10 : 12);
    function sizeZoneLabels() {
      const base = labelBase();
      const size = base * mapPixel;
      zoneLabelG.selectAll("text.dc-zone-label").style("font-size", `${size}px`, "important").style("stroke-width", `${3 * mapPixel}px`);
      // The second line is placed in map units, not em, so it sits under the name in every browser.
      zoneLabelG.selectAll("tspan.dc-zone-label-value").attr("dy", 1.15 * size);
      placeLabels();
    }
    // The labels are placed again when the measure or the map size changes, since both change the circles.
    let labelKey = null;
    let labelPoints = [];
    function placeLabels(points = labelPoints) {
      labelPoints = points;
      if (!points.length || !zoneLabelG) return;
      const size = labelBase() * mapPixel;
      const texts = zoneLabelG.selectAll(".dc-zone-label-value").nodes().map((n) => (n.__text || "").length).join(",");
      const key = `${measure}|${layoutName}|${size.toFixed(2)}|${points.length}|${texts}`;
      if (key === labelKey) return;
      const animate = labelKey !== null && labelKey.split("|")[1] === layoutName && !prefersReducedMotion();
      labelKey = key;
      const circles = points.map((d) => { const xy = d.base?.xy || d.xy; return { x: xy[0], y: xy[1], r: d.r || 0 }; });
      // Label boxes in units of the text size: the name, and the zone total if there is one.
      const boxes = new Map();
      zoneLabelG.selectAll("text.dc-zone-label").each(function (f) {
        const zone = f.properties.bidding_zone;
        const value = zoneLabelG.select(`text[data-zone="${zone}"] .dc-zone-label-value`).node()?.__text || "";
        boxes.set(zone, { width: Math.max(zone.length * 0.7, value.length * 0.62) + 0.4, lines: value ? 2 : 1 });
      });
      const spots = layoutZoneLabels(geojson.features, projection, circles, size, width, height, boxes, neighbourData?.features || []);
      const t = d3.zoomTransform(svg.node());
      const grow = Math.min(1.8, Math.sqrt(t.k));
      zoneLabelG.selectAll("text.dc-zone-label").each(function (f) {
        const spot = spots.get(f.properties.bidding_zone);
        if (!spot) return;
        this.__base = [spot.x, spot.y];
        const text = d3.select(this).attr("text-anchor", spot.anchor).classed("dc-zone-label-out", Boolean(spot.line));
        (animate ? text.transition().duration(420).ease(d3.easeCubicInOut) : text.interrupt())
          .attr("transform", `translate(${t.apply(this.__base).join(",")}) scale(${grow})`);
      });
      const lined = geojson.features.filter((f) => spots.get(f.properties.bidding_zone)?.line);
      zoneLabelG.selectAll("line.dc-zone-label-line").data(lined, (f) => f.properties.bidding_zone)
        .join((enter) => enter.insert("line", "text").attr("class", "dc-zone-label-line"))
        .each(function (f) {
          const line = spots.get(f.properties.bidding_zone).line;
          this.__from = [line[0], line[1]];
          this.__to = [line[2], line[3]];
        });
      placeZoneLines(zoneLabelG, t);
    }
    const sizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      const rendered = svg.node().getBoundingClientRect().width;
      if (!rendered) return;
      mapPixel = width / rendered;
      sizeZoneLabels();
      root.style("--dc-map-height", `${svg.node().getBoundingClientRect().height}px`);
      if (Math.abs(rendered - keyWidth) > 2 && keyWidth) renderMapLegend(root, measure, tab, year);
      keyWidth = rendered;
    }) : null;
    if (sizeObserver) sizeObserver.observe(svg.node());
    const neighboursG = svg.append("g").attr("class", "dc-map-neighbours").attr("aria-hidden", "true").attr("pointer-events", "none");
    const contentG = svg.append("g").attr("class", "dc-overview-content");
    const landG = contentG.append("g").attr("class", "dc-map-land");
    const mapG = landG.append("g").attr("class", "dc-map-zones");
    const phaseG = contentG.append("g").attr("class", "dc-phase-layer");
    const zoneLabelG = contentG.append("g").attr("class", "dc-zone-label-layer");
    const backgroundAbort = new AbortController();
    d3.json(container.dataset.neighbours, { signal: backgroundAbort.signal }).then((neighbours) => {
      neighbourData = neighbours;
      drawNeighbours();
      // The labels are placed again now that the neighbouring countries are known.
      labelKey = null;
      placeLabels();
      svg.attr("data-background", "ready");
    }).catch((error) => {
      if (error.name === "AbortError") return;
      root.append("p").attr("class", "dc-map-background-status").attr("role", "status")
        .text("Neighbouring country outlines could not be loaded.");
    });


    const popup = root.append("div").attr("class", "dc-map-popup-host").attr("hidden", true);
    const zonePaths = mapG.selectAll("path").data(geojson.features).join("path").attr("class", "dc-zone")
      .attr("data-zone", (d) => d.properties.bidding_zone).attr("tabindex", 0).attr("role", "button")
      .attr("d", path)
      .on("click", (event, d) => { if (!event.defaultPrevented) zoomToZone(d.properties.bidding_zone); })
      .on("mouseenter.country", (event, d) => hoverCountry(d.properties.country))
      .on("mouseleave.country", leaveCountry)
      .on("keydown", (event, d) => {if (event.key === "Enter" || event.key === " ") {event.preventDefault();zoomToZone(d.properties.bidding_zone);}});
    // Pointing at a zone or a circle darkens its whole country, as a hint that a click zooms to it.
    function hoverCountry(country) {
      zonePaths.classed("dc-country-hover", (d) => d.properties.country === country);
    }
    function leaveCountry(event) {
      // Moving onto a circle or another zone sets the country again, so only leaving the map clears it.
      const next = event.relatedTarget;
      if (next && next.closest && next.closest(".dc-phase-point, .dc-scenario-svg .dc-zone")) return;
      hoverCountry(null);
    }
    function drawZoneLabels() {
      zoneLabelG.selectAll("*").remove();
      renderZoneLabels(zoneLabelG, geojson, projection);
      labelKey = null;
      sizeZoneLabels();
    }
    drawZoneLabels();

    // Zoom and pan in the map itself. The map opens as before, and a plain scroll wheel scrolls the page. The map
    // zooms with Ctrl + scroll, a trackpad or two-finger pinch, or the buttons. On a touch screen one finger scrolls
    // the page until the map is zoomed in. When zoomed in, the map's edges fade out, so it keeps no visible frame.
    let transform = d3.zoomIdentity;
    const zoomButtons = figure.append("div").attr("class", "dc-map-zoom");
    const hint = figure.append("div").attr("class", "dc-map-hint").attr("aria-hidden", "true").text("Ctrl + scroll or pinch to zoom");
    let hintTimer = null;
    const zoom = d3.zoom().scaleExtent([1, 8]).clickDistance(4)
      .filter((event) => {
        if (event.type === "wheel") {
          if (event.ctrlKey || event.metaKey) return true;
          hint.classed("dc-map-hint-on", true);
          clearTimeout(hintTimer);
          hintTimer = setTimeout(() => hint.classed("dc-map-hint-on", false), 1200);
          return false;
        }
        if (event.type === "touchstart") return event.touches.length > 1 || transform.k > 1.01;
        return !event.button;
      })
      .on("zoom", (event) => applyMainZoom(event.transform));
    svg.call(zoom).on("dblclick.zoom", null);
    function setZoomExtent() {
      zoom.extent([[0, 0], [width, height]]).translateExtent([[0, 0], [width, height]]);
    }
    setZoomExtent();
    function applyMainZoom(t) {
      transform = t;
      neighboursG.attr("transform", t);
      applyMapZoom(landG, phaseG, zoneLabelG.selectAll("text.dc-zone-label"), t);
      const zoomed = t.k > 1.01;
      root.classed("dc-map-zoomed", zoomed);
      svg.style("touch-action", zoomed ? "none" : null);
      resetButton.attr("hidden", zoomed ? null : true);
    }
    const moveZoom = (fn) => (prefersReducedMotion() ? svg : svg.transition().duration(450).ease(d3.easeCubicInOut)).call(fn);
    const zoomButton = (label, symbol, onClick) => zoomButtons.append("button").attr("type", "button").attr("aria-label", label)
      .html(`<svg viewBox="0 0 16 16" aria-hidden="true">${symbol}</svg>`).on("click", (event) => { event.stopPropagation(); onClick(); });
    zoomButton("Zoom in", '<path d="M8 3.5v9M3.5 8h9"/>', () => moveZoom((s) => zoom.scaleBy(s, 1.8)));
    zoomButton("Zoom out", '<path d="M3.5 8h9"/>', () => moveZoom((s) => zoom.scaleBy(s, 1 / 1.8)));
    const resetButton = zoomButton("Show the whole map", '<path d="M3 6V3h3M13 6V3h-3M3 10v3h3M13 10v3h-3"/>', () => moveZoom((s) => zoom.transform(s, d3.zoomIdentity)))
      .attr("hidden", true);
    // A click on a zone zooms to its country. A second click, once zoomed in, zooms to the zone.
    function zoomToZone(zone) {
      const feature = geojson.features.find((f) => f.properties.bidding_zone === zone);
      if (!feature) return;
      const countryFeatures = geojson.features.filter((f) => f.properties.country === feature.properties.country);
      const target = transform.k < 1.4 && countryFeatures.length > 1 ? { type: "FeatureCollection", features: countryFeatures } : feature;
      const [[x0, y0], [x1, y1]] = path.bounds(target);
      const k = Math.max(1, Math.min(6, 0.8 / Math.max((x1 - x0) / width, (y1 - y0) / height)));
      moveZoom((s) => zoom.transform(s, d3.zoomIdentity.translate(width / 2, height / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2)));
    }

    // The selected site. Beside the map it slides in from the right. On a phone it opens as a compact card
    // at the bottom of the map. The card replaces the small popup for sites.
    const card = figure.append("div").attr("class", "dc-site-panel").attr("aria-hidden", "true");
    let selectedKey = null;
    let lastGroups = [];
    function selectSite(key, fromClick = true) {
      selectedKey = key;
      phaseG.selectAll("g.dc-phase-point").classed("dc-site-selected", (d) => d.key === selectedKey);
      const group = lastGroups.find((g) => g.key === key);
      if (!group) { closeCard(); return; }
      renderSiteCard(card, group, measure, tab, year, closeCard, actorsByProject);
      card.classed("dc-site-panel-open", true).attr("aria-hidden", null);
      if (!fromClick) return;
      card.select(".dc-site-card-close").node()?.focus({ preventScroll: true });
      // If the site lies under the panel, the map moves left so the site stays in view.
      const node = phaseG.selectAll("g.dc-phase-point").filter((d) => d.key === key).node();
      if (node && !compact) {
        const site = node.getBoundingClientRect(), panel = card.node().getBoundingClientRect();
        const k = svg.node().getBoundingClientRect().width / width;
        const overlap = site.right + 24 - panel.left;
        if (overlap > 0) moveZoom((s) => zoom.translateBy(s, -overlap / k / transform.k, 0));
      }
      if (compact) {
        const below = card.node().getBoundingClientRect().bottom + 12 - global.innerHeight;
        if (below > 0) global.scrollBy({ top: below, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
    }
    function closeCard() {
      selectedKey = null;
      phaseG.selectAll("g.dc-phase-point").classed("dc-site-selected", false);
      card.classed("dc-site-panel-open", false).attr("aria-hidden", "true");
    }

    // Full build-out, or modelled capacity in operation in one year. Shown once the annual results have loaded.
    let year = null;
    let timeline = null;
    const yearsBar = root.append("div").attr("class", "dc-map-years").attr("hidden", true);
    function yearMap() {
      if (!year || !timeline) return null;
      const rows = new Map();
      for (const row of timeline.rows) if (row.year === year && row.family === tab) rows.set(row.project_id, row);
      return rows;
    }
    function setTimeline(value) {
      timeline = value;
      if (!timeline) return;
      const years = timeline.years;
      yearsBar.attr("hidden", null).selectAll("*").remove();
      yearsBar.append("span").attr("class", "dc-measure-label").text("Show");
      const segments = yearsBar.append("div").attr("class", "dc-measure-segments");
      const full = segments.append("button").attr("type", "button").attr("class", "dc-measure-button").text("Full build-out");
      const inYear = segments.append("button").attr("type", "button").attr("class", "dc-measure-button").text("By year");
      const slider = yearsBar.append("label").attr("class", "dc-map-year-range");
      const input = slider.append("input").attr("type", "range").attr("min", years[0]).attr("max", years.at(-1)).attr("step", 1)
        .attr("value", years.at(-1)).attr("aria-label", "Year for modelled capacity in operation");
      const shown = slider.append("output");
      const sync = () => {
        full.attr("aria-pressed", String(!year));
        inYear.attr("aria-pressed", String(Boolean(year)));
        slider.attr("hidden", year ? null : true);
        shown.text(year ? `${year} · model result` : "");
      };
      full.on("click", () => { year = null; sync(); render(); });
      inYear.on("click", () => { year = Number(input.property("value")); sync(); render(); });
      input.on("input", (event) => { year = Number(event.target.value); sync(); render(); });
      sync();
    }

    // Switching between the wide and the narrow layout redraws the map.
    const onResize = () => {
      const nextLayout = mapLayout();
      if (nextLayout !== layoutName) {
        layoutName = nextLayout;
        compact = layoutName !== "wide";
        fitMap();
        setZoomExtent();
        svg.call(zoom.transform, d3.zoomIdentity);
        closeCard();
        phaseG.attr("data-drawn", null);
        zonePaths.attr("d", path);
        drawNeighbours();
        drawZoneLabels();
        render();
        return;
      }
    };
    global.addEventListener("resize", onResize);
    global.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (selectedKey) closeCard();
    });
    function render() {
      popup.attr("hidden", true);
      zonePaths.classed("highlight", false);
      const view = trackerView(data, tab, measure, hq, type, yearMap());
      root.attr("data-measure", measure).attr("data-tab", tab).attr("data-hq", hq).attr("data-type", type);
      svg.attr("aria-label", `Planned datacenter sites: ${TABS.find((t) => t.id === tab).label}`);
      zonePaths.attr("fill", LAND_FILL)
        .attr("aria-label", (d) => `${d.properties.bidding_zone}: ${capacityLabel(view.zones[d.properties.bidding_zone], measure)}`);
      const groups = highlightGroups(buildPhaseGroups(trackerView(data, tab, measure, "none", type, yearMap()), data), hq);
      lastGroups = groups;
      renderPhaseLayer(phaseG, popup, groups, projection, width, height, measure, tab, true, compact ? MOBILE_SITE_SCALE : 1, year);
      phaseG.selectAll("g.dc-phase-point").on("mouseenter.country", (event, d) => hoverCountry(d.country)).on("mouseleave.country", leaveCountry)
        .on("click", (event, d) => { event.stopPropagation(); phaseG.select(".dc-hover-layer").style("opacity", 0); root.selectAll(".dc-site-tip").style("opacity", 0); selectSite(d.key); })
        .on("keydown", (event, d) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectSite(d.key); } })
        .classed("dc-site-selected", (d) => d.key === selectedKey);
      // A change of selection keeps the zoom. The circles are placed for the current zoom at once.
      if (transform.k > 1.01) applyMainZoom(transform);
      if (selectedKey) selectSite(selectedKey, false);
      root.classed("dc-hq-highlighting", hq !== "none");
      zoneLabelG.selectAll("text.dc-zone-label").style("stroke", LAND_FILL)
        .select(".dc-zone-label-value").each(function (d) {
          // A changed zone total fades out and the new one fades in, at the same pace as the circles.
          const detail = view.zones[d.properties.bidding_zone];
          const next = detail?.high > 0 ? zoneValueLabel(detail, measure) : "";
          const value = d3.select(this);
          if (this.__text === next) return;
          const first = this.__text === undefined;
          this.__text = next;
          if (first || prefersReducedMotion()) { value.interrupt().style("opacity", 1).text(next); return; }
          value.interrupt().transition().duration(200).style("opacity", 0)
            .on("end", () => value.text(next).transition().duration(320).style("opacity", 1));
        });
      placeLabels(phaseG.selectAll("g.dc-phase-point").data());
      // The text above the map says what a circle shows.
      renderMapLegend(root, measure, tab, year);
      const variants = TABS.flatMap((item) => ["mw", "twh"].map((m) => ({ key: `${item.id}:${m}`, text: circleText(item.id, m, hq, type, year) })));
      // The current line fades out and in when its text changes, as when flags are turned on or off.
      headlineNode.selectAll("p").data(variants, (d) => d.key).join("p")
        .each(function (d) {
          const line = d3.select(this);
          if (this.__text === d.text) return;
          const soft = this.__text !== undefined && d.key === `${tab}:${measure}` && this.classList.contains("dc-map-headline-current") && !prefersReducedMotion();
          this.__text = d.text;
          if (!soft) { line.interrupt().style("opacity", null).text(d.text); return; }
          line.interrupt().transition().duration(200).style("opacity", 0)
            .on("end", () => line.text(d.text).transition().duration(320).style("opacity", 1));
        })
        .classed("dc-map-headline-current", (d) => d.key === `${tab}:${measure}`)
        .attr("aria-hidden", (d) => (d.key === `${tab}:${measure}` ? null : "true"));
    }
    redrawMap = () => { render(); legendFocusBack(); };
    // After a redraw from the key, focus returns to the row that was clicked, so the keyboard keeps its place.
    function legendFocusBack() {
      const row = root.select(`.dc-flag-key-row[aria-pressed="true"]`).node() || root.select(".dc-flag-key-row").node();
      if (row && global.document.activeElement === global.document.body) row.focus({ preventScroll: true });
    }
    const unsubscribe = shared.subscribe(state => { tab = state.family;measure = state.measure;hq = state.hq;type = state.type;showFlags = Boolean(state.flags);render(); });
    return { setTimeline(value) { setTimeline(value); render(); }, disconnect() {backgroundAbort.abort();sizeObserver?.disconnect();unsubscribe();global.removeEventListener("resize", onResize);root.selectAll("*").remove();} };
  }
  const api = { flagHtml, COUNTRY_OFFSETS, ZONE_ANCHORS, mapProjection, applyMapZoom, mount, mountControls, matchesHq, matchesType, gwRange, highlightGroups, mapState, mapRows, projectClasses, trackerView, capacityLabel, circleText, consumptionFor, shareLabel, CLASSES, CLASS_LABELS, CLASS_TEXT, TABS, DEFAULT_MEASURE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DCTrackerMap = api;
})(typeof window === "undefined" ? globalThis : window);
