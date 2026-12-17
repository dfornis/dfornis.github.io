// Data center waste heat to district heating (dfornis.github.io/projects/dc-heat/).
// City networks come from assets/data/dc-heat/networks.json, exported from the datacenter-pypsa
// repository with `python workflow/model.py export --site <this repo>`.
(function () {
  const root = document.querySelector("[data-dc-heat]");
  if (!root) return;
  const q = new URLSearchParams(location.search);
  // Network names in the export start with "~" (approximate). The method text says so in words.
  const plain = (s) => String(s || "").replace(/^~\s*/, "");
  // Short names for the network buttons. The full name is the figure heading.
  const SHORT = { espoo19: "Espoo 2019", espoo: "Espoo planned", malmo: "Malmö", stockholm: "Stockholm", linkoping: "Linköping" };

  fetch(root.dataset.networks)
    .then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(init)
    .catch(() => {
      root.innerHTML = '<p class="dch-status">The network data could not be loaded.</p>';
    });

  const DEFS = `<marker id="dch-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
<symbol id="dch-i-waste" viewBox="0 0 24 24"><path d="M5 7H19M9.5 7V4.5H14.5V7M6.5 7L7.5 20H16.5L17.5 7M10 10.5V16.5M14 10.5V16.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-factory" viewBox="0 0 24 24"><path d="M3 20V11L8 14V11L13 14V8H16.5V4H19.5V20Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-chp" viewBox="0 0 24 24"><path d="M3 20V10H7V20M7 20V14L11 12V20M11 20H21V13H11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 2.5L14.5 7H17.5L15.5 10.5" fill="none" stroke="#b0894f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-boiler" viewBox="0 0 24 24"><path d="M12 21C8 21 6 18.5 6 15.5C6 12.5 8.5 10.5 9.5 7.5C10.5 9.5 11 10.5 11.5 11C12 8 13.5 5.5 15.5 3.5C15.5 7 18 9.5 18 14.5C18 18.5 15.5 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-fuel" viewBox="0 0 24 24"><path d="M5 19C5 10.5 10.5 5 19 5C19 13.5 13.5 19 5 19ZM5 19L13 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-air" viewBox="0 0 24 24"><path d="M3 8H14A3 3 0 1 0 11 5M3 12H18A3 3 0 1 1 15 15M3 16H10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="dch-i-liq" viewBox="0 0 24 24"><path d="M12 3C12 3 6 10 6 14.5A6 6 0 0 0 18 14.5C18 10 12 3 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-el" viewBox="0 0 24 24"><path d="M13 2.5L5.5 13.5H11.5L10.5 21.5L18.5 10.5H12.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="dch-i-hp" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 15.5L10 8.5H14L15.5 15.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>`;
  const DESK = `<path d="M250 66 V120 H150 V160" fill="none" stroke="#b0bec6" stroke-linejoin="round" data-w="IT"/>
<path d="M250 66 V120 H150 V160" fill="none" stroke="#4b6271" stroke-width="1.6" class="dots"/>
<text class="t" x="258" y="100" data-t="{IT} MW" data-tn=""></text>
<path d="M340 66 V140" fill="none" stroke="#b0bec6" data-w="E"/>
<path d="M340 66 V140" fill="none" stroke="#4b6271" stroke-width="1.6" class="dots" data-on="E"/>
<text class="t" x="350" y="108" data-t="{E} MW" data-tn=""></text>
<path d="M75 160 V112" fill="none" stroke="#d8d6cf" data-w="R"/>
<path d="M75 160 V112" fill="none" stroke="#8a8f8b" stroke-width="1.6" class="dots" data-on="R"/>
<path d="M560 316 V276" fill="none" stroke="#dcc0b0" data-w="O"/>
<path d="M560 316 V278" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots slow" data-on="O"/>
<path d="M560 170 V140" fill="none" stroke="#dcc0b0" data-w="L"/>
<path d="M560 170 V142" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots"/>
<path d="M484 336 H497" fill="none" stroke="#8a8f8b" stroke-width="1.6" marker-end="url(#dch-ar)" data-id="fuelArrow"/>
<g data-id="fuelRows"></g>
<path data-id="chpLine" d="M690 360 H708 V40 H496" fill="none" stroke="#4b6271" stroke-width="1.6" stroke-linejoin="round" marker-end="url(#dch-ar)"/>
<text class="t" x="500" y="31" data-id="chpTop"></text>
<text class="t" x="500" y="58" data-id="chpSub"></text>
<text class="th" x="20" y="34" data-id="cityName"></text>
<text class="t" x="20" y="54" data-id="cityHour"></text>
<rect x="210" y="14" width="280" height="52" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="350" y="36" text-anchor="middle">Electricity grid</text>
<text class="t" x="350" y="56" text-anchor="middle" data-id="gridSub"></text>
<rect x="20" y="74" width="110" height="38" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="75" y="90" text-anchor="middle" style="font-size:12px">Outdoor air</text>
<text class="t" x="75" y="105" text-anchor="middle" data-t="{R} MW" data-tn=""></text>
<rect x="30" y="160" width="160" height="110" rx="4" fill="#4b6271"/>
<text class="twb" x="44" y="184">Data center</text>
<text class="tw" x="44" y="204" data-t="IT load {IT} MW" data-tn="IT load"></text>
<use href="#dch-i-air" x="43" y="209" width="16" height="16" style="color:#fff" data-cool="air"/>
<use href="#dch-i-liq" x="43" y="209" width="16" height="16" style="color:#fff" data-cool="liq"/>
<text class="tw" x="64" y="222" data-cool="air">Air-cooled</text>
<text class="tw" x="64" y="222" data-cool="liq">Liquid-cooled</text>
<text class="tw" x="44" y="242" data-t="{Q} MW at about {TL} °C" data-tn="Heat at about {TL} °C"></text>
<rect x="240" y="140" width="200" height="166" rx="4" fill="#5f7482"/>
<path d="M190 218 H262" fill="none" stroke="#e3cfa8" data-w="W"/>
<path d="M190 218 H262" fill="none" stroke="#b0894f" stroke-width="1.6" class="dots" data-on="W"/>
<path d="M418 218 H500" fill="none" stroke="#dcc0b0" data-w="D"/>
<path d="M418 218 H500" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots" data-on="D"/>
<text class="t" x="215" y="196" text-anchor="middle" data-t="{W} MW" data-tn=""></text>
<text class="t" x="470" y="196" text-anchor="middle" data-t="{D} MW" data-tn=""></text>
<text class="twb" x="254" y="162">Heat pump</text>
<path d="M340 140 V180" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<rect x="256" y="180" width="18" height="76" rx="2" fill="#e8dcc4" stroke="#fff" stroke-width="1"/>
<path d="M259 188 L271 196 L259 204 L271 212 L259 220 L271 228 L259 236 L271 244 L259 250" fill="none" stroke="#7a6a4c" stroke-width="1"/>
<rect x="406" y="180" width="18" height="76" rx="2" fill="#ecd6ca" stroke="#fff" stroke-width="1"/>
<path d="M409 188 L421 196 L409 204 L421 212 L409 220 L421 228 L409 236 L421 244 L409 250" fill="none" stroke="#7a4a33" stroke-width="1"/>
<path d="M274 192 H326" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<path d="M352 192 H404" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<path d="M406 248 H352" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<path d="M328 248 H276" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<circle cx="340" cy="192" r="12" fill="#4b6271" stroke="#fff" stroke-width="1.2"/>
<path d="M333 186 L347 189 V195 L333 198 Z" fill="none" stroke="#fff" stroke-width="1"/>
<path d="M330 242 L350 254 V242 L330 254 Z" fill="#4b6271" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
<text class="tw" x="254" y="278" data-t="Electricity in {E} MW" data-tn="Electricity in"></text>
<text class="tw" x="254" y="296" data-t="Heat out {D} MW" data-tn="Heat out"></text>
<text class="tw" x="426" y="296" text-anchor="end" data-t="COP {COP}" data-tn="COP about {COPR}"></text>
<rect x="500" y="170" width="190" height="106" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="514" y="194">District heating</text>
<text class="th" x="514" y="212">network</text>
<text class="t" x="514" y="238" data-t="Supply {TS} °C" data-tn="Supply {TS} °C"></text>
<text class="t" x="514" y="256">Return about 45 °C</text>
<rect x="500" y="76" width="190" height="64" rx="4" fill="#f5f0e8" stroke="#c9c9be"/>
<text class="th" x="514" y="102">Households</text>
<text class="t" x="514" y="122" data-t="Heat use {L} MW" data-tn="Heat use"></text>
<g transform="translate(632 81) scale(0.7) translate(-606 -89)">
<g fill="#f5f0e8" stroke="#4b6271" stroke-width="1" stroke-linejoin="round">
<path d="M606 126 V104 L616 95 L626 104 V126 Z"/>
<path d="M630 126 V100 L642 89 L654 100 V126 Z"/>
<path d="M658 126 V106 L667 98 L676 106 V126 Z"/>
</g>
<path d="M612 110 h6 v6 h-6z M638 106 h8 v7 h-8z M664 112 h6 v6 h-6z M639 118 h6 v8 h-6z" fill="none" stroke="#7f919c" stroke-width="0.8"/>
</g>
<rect x="500" y="316" width="190" height="100" rx="4" fill="#f5f0e8" stroke="#c9c9be" data-id="otherBox"/>
<text class="th" x="514" y="340">Other heat production</text>
<g data-id="otherIcons"></g>
`;
  const MOB = `<path d="M150 56 V96" fill="none" stroke="#b0bec6" data-w="IT"/>
<path d="M150 56 V96" fill="none" stroke="#4b6271" stroke-width="1.6" class="dots"/>
<text class="t" x="166" y="80" data-t="{IT} MW" data-tn=""></text>
<path d="M330 56 V277 H300" fill="none" stroke="#b0bec6" stroke-linejoin="round" data-w="E"/>
<path d="M330 56 V277 H300" fill="none" stroke="#4b6271" stroke-width="1.6" stroke-linejoin="round" class="dots" data-on="E"/>
<text class="t" x="314" y="192" text-anchor="end" data-t="{E} MW" data-tn=""></text>
<path d="M100 132 H86" fill="none" stroke="#d8d6cf" data-w="R"/>
<path d="M100 132 H86" fill="none" stroke="#8a8f8b" stroke-width="1.6" class="dots" data-on="R"/>
<path d="M104 510 V476" fill="none" stroke="#dcc0b0" data-w="O"/>
<path d="M104 510 V478" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots slow" data-on="O"/>
<path d="M200 434 H216" fill="none" stroke="#dcc0b0" data-w="L"/>
<path d="M200 434 H214" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots"/>
<path d="M20 760 V634" fill="none" stroke="#8a8f8b" stroke-width="1.6" marker-end="url(#dch-ar)" data-id="fuelArrowM"/>
<g data-id="fuelRowsM" transform="translate(0 0)"></g>

<rect x="8" y="8" width="344" height="48" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="180" y="28" text-anchor="middle">Electricity grid</text>
<text class="t" x="180" y="46" text-anchor="middle" data-id="gridSub"></text>

<rect x="8" y="112" width="78" height="40" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="47" y="128" text-anchor="middle" style="font-size:12px">Outdoor air</text>
<text class="t" x="47" y="145" text-anchor="middle" data-t="{R} MW" data-tn=""></text>

<rect x="100" y="96" width="180" height="82" rx="4" fill="#4b6271"/>
<text class="twb" x="112" y="116">Data center</text>
<text class="tw" x="112" y="134" data-t="IT load {IT} MW" data-tn="IT load"></text>
<use href="#dch-i-air" x="111" y="139" width="16" height="16" style="color:#fff" data-cool="air"/>
<use href="#dch-i-liq" x="111" y="139" width="16" height="16" style="color:#fff" data-cool="liq"/>
<text class="tw" x="132" y="152" data-cool="air">Air-cooled</text>
<text class="tw" x="132" y="152" data-cool="liq">Liquid-cooled</text>
<text class="tw" x="112" y="170" data-t="{Q} MW at about {TL} °C" data-tn="Heat at about {TL} °C"></text>

<rect x="60" y="206" width="240" height="146" rx="4" fill="#5f7482"/>
<path d="M180 178 V236" fill="none" stroke="#e3cfa8" data-w="W"/>
<path d="M180 178 V236" fill="none" stroke="#b0894f" stroke-width="1.6" class="dots" data-on="W"/>
<path d="M180 316 V392" fill="none" stroke="#dcc0b0" data-w="D"/>
<path d="M180 316 V392" fill="none" stroke="#9a5b3c" stroke-width="1.6" class="dots" data-on="D"/>
<text class="t" x="198" y="198" data-t="{W} MW" data-tn=""></text>
<text class="t" x="198" y="378" data-t="{D} MW" data-tn=""></text>
<text class="twb" x="72" y="226">Heat pump</text>
<path d="M300 277 H288" fill="none" stroke="#fff" stroke-width="1.2" marker-end="url(#dch-ar)"/>
<rect x="110" y="234" width="140" height="18" rx="2" fill="#e8dcc4" stroke="#fff" stroke-width="1"/>
<path d="M118 237 L126 249 L134 237 L142 249 L150 237 L158 249 L166 237 L174 249 L182 237 L190 249 L198 237 L206 249 L214 237 L222 249 L230 237 L238 249 L242 243" fill="none" stroke="#7a6a4c" stroke-width="1"/>
<rect x="110" y="300" width="140" height="18" rx="2" fill="#ecd6ca" stroke="#fff" stroke-width="1"/>
<path d="M118 303 L126 315 L134 303 L142 315 L150 303 L158 315 L166 303 L174 315 L182 303 L190 315 L198 303 L206 315 L214 303 L222 315 L230 303 L238 315 L242 309" fill="none" stroke="#7a4a33" stroke-width="1"/>
<path d="M250 243 H272 V263" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" marker-end="url(#dch-ar)"/>
<path d="M272 290 V309 H252" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" marker-end="url(#dch-ar)"/>
<path d="M110 309 H88 V289" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" marker-end="url(#dch-ar)"/>
<path d="M88 265 V243 H108" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" marker-end="url(#dch-ar)"/>
<circle cx="272" cy="277" r="12" fill="#4b6271" stroke="#fff" stroke-width="1.2"/>
<path d="M266 284 L269 270 H275 L278 284 Z" fill="none" stroke="#fff" stroke-width="1"/>
<path d="M82 267 L94 287 H82 L94 267 Z" fill="#4b6271" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
<text class="tw" x="288" y="342" text-anchor="end" data-t="COP {COP}" data-tn="COP about {COPR}"></text>

<rect x="8" y="392" width="192" height="84" rx="4" fill="#eeeae3" stroke="#c9c9be"/>
<text class="th" x="20" y="412">District heating</text>
<text class="th" x="20" y="429">network</text>
<text class="t" x="20" y="449" data-t="Supply {TS} °C" data-tn="Supply {TS} °C"></text>
<text class="t" x="20" y="466">Return about 45 °C</text>

<rect x="216" y="392" width="136" height="84" rx="4" fill="#f5f0e8" stroke="#c9c9be"/>
<text class="th" x="228" y="412">Households</text>
<text class="t" x="228" y="432" data-t="Heat use {L} MW" data-tn="Heat use"></text>
<g transform="translate(296 446) scale(0.6) translate(-606 -89)">
<g fill="#f5f0e8" stroke="#4b6271" stroke-width="1.4" stroke-linejoin="round">
<path d="M606 126 V104 L616 95 L626 104 V126 Z"/>
<path d="M630 126 V100 L642 89 L654 100 V126 Z"/>
<path d="M658 126 V106 L667 98 L676 106 V126 Z"/>
</g>
</g>

<rect x="8" y="510" width="344" height="122" rx="4" fill="#f5f0e8" stroke="#c9c9be" data-id="otherBoxM"/>
<text class="th" x="20" y="532">Other heat production</text>
<g data-id="otherIconsM"></g>
`;

  function init(data) {
    // ---------- Networks ----------
    // Heat production in each network, bottom of the year curve first (exported from datacenter-pypsa).
    // cap is the capacity in the figure, set so that the annual heat matches the reported annual heat.
    // The last kind has no cap and covers the rest of the demand.
    // Kinds are shown grouped by type of production: heat pumps together, CHP together, and so on.
    // CHP that only runs in the coldest hours is its own group. Each always-on source is its own group.
    // The details per plant are under City data.
    const GROUP = {
      heat_pump: ["Heat pumps", "Heat pumps"],
      chp: ["CHP", "CHP"],
      chp_peak: ["Peak CHP", "Peak CHP"],
      electric_boiler: ["El. boilers", "Electric boilers"],
      boiler: ["Boilers", "Boilers"],
      boiler_peak: ["Peak boilers", "Peak boilers"],
    };
    const COLOR = { heat_pump: "#a9bcb2", chp: "#b0bec6", chp_peak: "#d3dde2", electric_boiler: "#e5dbb0", boiler: "#dccdbd", boiler_peak: "#ece3d9" };
    const ALWAYS = ["#c9c9be", "#dadad1", "#e6e6de"];
    // Peak boilers are their own group only when the network also has boilers that run more of the year.
    function shade(K) {
      let a = 0;
      const twoBoilers = K.some((k) => k.type === "boiler" && k.role !== "peak");
      K.forEach((k) => {
        if (k.type === "always_on") {
          k.grp = "always:" + k.id;
          k.gShort = k.short;
          k.gLabel = k.label;
          k.color = ALWAYS[Math.min(a++, ALWAYS.length - 1)];
        } else {
          const g = k.role === "peak" && (k.type === "chp" || (k.type === "boiler" && twoBoilers)) ? k.type + "_peak" : k.type;
          k.grp = g;
          [k.gShort, k.gLabel] = GROUP[g] || [k.short, k.label];
          k.color = COLOR[g] || "#ddd";
        }
        k.fg = k.fg || (k.type === "heat_pump" || k.type === "electric_boiler" ? "Electricity" : k.fuel);
      });
      return K;
    }
    const ICON = { always_on: "dch-i-waste", heat_pump: "dch-i-hp", chp: "dch-i-chp", boiler: "dch-i-boiler", electric_boiler: "dch-i-el" };
    const CITY = {};
    data.networks.forEach((n) => {
      CITY[n.id] = {
        name: plain(n.name),
        peak: n.peak_mw,
        avg: n.avg_mw,
        it: n.it_mw,
        kinds: shade(
          n.production.map((k) => ({
            id: k.id, label: k.label, short: k.short || k.label, type: k.type, role: k.role, fuel: k.fuel, fg: k.fuel_group, cap: k.cap_mw, hours: k.hours, el: k.el_per_heat || 0, cop: k.cop || 3,
            icon: k.type === "always_on" && !/waste/i.test(k.fuel) ? "dch-i-factory" : ICON[k.type],
          })),
        ),
        src: n,
      };
    });
    CITY.custom = { name: "Custom network", peak: 400, avg: 400 / 2.9, it: 100, kinds: null };
    // Start on a current Swedish network. Espoo stays as a contrast case.
    const first = CITY.stockholm ? "stockholm" : data.networks[0].id;
    const S = {
      cool: q.get("cool") || "air",
      nums: q.get("nums") || "on",
      flex: q.get("flex") || "all",
      city: CITY[q.get("city")] ? q.get("city") : first,
      hour: q.get("hour") || "peak",
      adj: false,
    };

    // ---------- Markup ----------
    const btn = (g, v, t, title) => `<button type="button" data-g="${g}" data-v="${v}"${title ? ` title="${title}"` : ""}>${t}</button>`;
    const sld = (k, lab, min, max, step, val) =>
      `<div class="dch-row"><label class="dch-lab" for="dch-${k}">${lab}</label><input type="range" id="dch-${k}" data-c="${k}" min="${min}" max="${max}" step="${step}" value="${val}"><output data-o="${k}"></output></div>`;
    const cityBtns = data.networks.map((n) => btn("city", n.id, SHORT[n.id] || plain(n.name), plain(n.name))).join("") + btn("city", "custom", "Custom");
    root.innerHTML = `
<svg class="dch-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${DEFS}
<pattern id="dch-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b0894f" stroke-width="1.4"/></pattern></defs></svg>
<div class="dch-panel" data-panel>
  <div class="dch-line"><span class="dch-grp"><span class="dch-lab">Network</span><span class="dch-btns">${cityBtns}</span></span></div>
  <div class="dch-line">
    <span class="dch-grp"><span class="dch-lab">Hour shown</span><span class="dch-btns">${btn("hour", "peak", "Coldest")}${btn("hour", "avg", "Average demand")}</span></span>
    <span class="dch-grp"><span class="dch-lab">Cooling</span><span class="dch-btns">${btn("cool", "air", "Air")}${btn("cool", "liq", "Liquid")}</span></span>
    <span class="dch-grp"><span class="dch-lab">Heat is received</span><span class="dch-btns">${btn("flex", "all", "All year")}${btn("flex", "season", "Heating season")}${btn("flex", "boil", "Only to replace boilers")}</span></span>
  </div>
  <button type="button" class="dch-morebtn" aria-expanded="false" data-more><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2 4H9M13 4H14M2 12H4M8 12H14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="11" cy="4" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="6" cy="12" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>More assumptions<svg class="dch-chev" viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M2 3.5L5 6.5L8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <div class="dch-more-wrap" data-sliders inert><div class="dch-sliders">
  <div class="dch-sgrp">
    <p class="dch-shead">Data center and heat pump</p>
    ${sld("it", "Data center IT load", 5, 300, 1, 100)}
    ${sld("share", "Share of waste heat sent to the heat pump", 0, 100, 5, 100)}
    ${sld("eta", "Share of ideal (Lorenz) COP, η", 0.4, 0.6, 0.05, 0.5)}
  </div>
  <div class="dch-sgrp">
    <p class="dch-shead">District heating network</p>
    ${sld("load", "Heat demand in the shown hour", 20, 3000, 1, 400)}
    ${sld("tsup", "Supply temperature", 60, 100, 5, 100)}
    <div class="dch-collapse" data-custom><div>
    <p class="dch-shead">Production in the custom network</p>
    ${sld("mr", "Waste and excess heat, always on", 0, 1000, 1, 0)}
    ${sld("chph", "CHP heat capacity", 0, 1500, 1, 400)}
    ${sld("alpha", "CHP electricity per MW heat", 0.1, 1, 0.001, 0.27)}
    </div></div>
  </div>
  </div></div>
</div>
<div class="dch-main">
<figure class="dch-fig">
  <p class="dch-mhead"><b data-id="cityName"></b><span data-id="cityHour"></span></p>
  <svg class="dch-desk" viewBox="0 0 725 504" data-k="0.12" data-cap="48" role="img" aria-label="Flow diagram: a data center's waste heat is lifted by a heat pump into a district heating network that supplies households. Other heat production supplies less heat, and a CHP plant may then send less electricity to the grid.">${DESK}</svg>
  <svg class="dch-mob" viewBox="0 0 360 770" data-k="0.06" data-cap="24" role="img" aria-label="Flow diagram: a data center's waste heat is lifted by a heat pump into a district heating network that supplies households. Other heat production supplies less heat.">${MOB}</svg>
  <figcaption><span data-id="capMode"></span><span data-id="capAlt"></span> The width of each band shows the flow in MW, on the same scale for all networks. Flows above 400 MW are drawn as wide as 400 MW.</figcaption>
</figure>
<section class="dch-year">
  <h3>Over a year <span class="dch-ysub" data-id="cityNameY"></span></h3>
  <p class="dch-story" data-id="yearStory"></p>
  <div class="dch-ygrid">
    <div class="dch-ychart">
      <svg class="dch-side" data-year="side" viewBox="0 0 340 236" role="img" aria-label="Heat demand over the year, hours sorted from highest to lowest demand, split into heat that is always on, CHP heat, heat from the heat pump and boiler heat."></svg>
      <svg class="dch-mob" data-year="mob" viewBox="0 0 360 236" role="img" aria-label="Heat demand over the year, hours sorted from highest to lowest demand, split into heat that is always on, CHP heat, heat from the heat pump and boiler heat."></svg>
      <div class="dch-legend" data-id="ylegend"></div>
    </div>
  </div>
</section>
</div>
<div class="dch-sum">
  <div class="dch-tiles" data-id="ynums"></div>
</div>`;
    if (q.get("controls") === "0") root.querySelector("[data-panel]").hidden = true;

    const $ = (k) => root.querySelector(`[data-c="${k}"]`);
    const setText = (k, t) => root.querySelectorAll(`[data-id="${k}"]`).forEach((e) => (e.textContent = t));
    const setHTML = (k, h) => root.querySelectorAll(`[data-id="${k}"]`).forEach((e) => (e.innerHTML = h));
    const out = (k, t) => (root.querySelector(`[data-o="${k}"]`).textContent = t);

    // ---------- Smooth changes ----------
    // tween(key, to, apply): moves a number from its last value to the new one over 350 ms.
    const REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const anims = {};
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    function tween(key, to, apply, dur = 350) {
      let a = anims[key];
      if (!a || REDUCE) {
        anims[key] = { v: to };
        apply(to);
        return;
      }
      cancelAnimationFrame(a.raf);
      const from = a.v, t0 = performance.now();
      if (Math.abs(from - to) < 1e-6) return apply(to);
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        a.v = from + (to - from) * ease(k);
        apply(a.v);
        if (k < 1) a.raf = requestAnimationFrame(step);
      };
      a.raf = requestAnimationFrame(step);
    }

    // A new network brings back that network's values. When only the hour changes,
    // sliders the reader has moved keep their value and the others follow the hour.
    // Heat demand always follows the hour, because the demand is what differs between the hours.
    const TSUP = { peak: 100, avg: 85 };
    const moved = new Set();
    function preset() {
      const c = CITY[S.city];
      if (!moved.has("tsup")) $("tsup").value = TSUP[S.hour];
      if (S.city !== "custom") {
        $("load").value = S.hour === "peak" ? c.peak : c.avg;
        moved.delete("load");
        if (!moved.has("it")) $("it").value = c.it;
      }
      S.adj = moved.has("it");
    }
    preset();
    ["it", "load", "chph", "alpha", "mr"].forEach((k) => {
      if (q.get(k)) {
        $(k).value = q.get(k);
        moved.add(k);
        S.adj = true;
      }
    });
    ["share", "tsup", "eta"].forEach((k) => {
      if (q.get(k)) {
        $(k).value = q.get(k);
        moved.add(k);
      }
    });

    // ---------- Physics ----------
    // Air-cooled: all IT heat at about 30 °C. Liquid-cooled: 75 % at about 50 °C, the rest to outdoor air.
    const SRC = { air: { T: 30, f: 1 }, liq: { T: 50, f: 0.75 } };
    const BOILER = 0.89, CHP_TOT = 0.89, TRET = 45, GLIDE = 10, PINCH = 5;
    // Lorenz COP: log-mean temperatures of the network water (return to supply) and of the
    // data center water (cooled by GLIDE kelvin), with PINCH kelvin for the heat exchangers.
    const lm = (a, b) => (Math.abs(a - b) < 0.01 ? a : (a - b) / Math.log(a / b));
    const sinkK = (Ts) => lm(TRET + 273.15, Ts + 273.15) + PINCH;
    const srcK = (T) => lm(T + 273.15, T - GLIDE + 273.15) - PINCH;

    // Stylised year: load duration curve d(x) = m + (P - m)(1 - x)^k, m = 0.25 x average,
    // k so that the mean equals the average.
    // The "Heat demand in the network" slider sets the shown hour. The year curve is scaled by
    // the same factor, so moving the slider changes both figures.
    function curve() {
      const c = CITY[S.city], L = +$("load").value;
      const f = S.city === "custom" ? 1 : L / (S.hour === "peak" ? c.peak : c.avg);
      const P = S.city === "custom" ? L : c.peak * f, A = S.city === "custom" ? P / 2.9 : c.avg * f;
      const m = 0.25 * A, k = Math.max(0.2, (P - m) / (A - m) - 1);
      return { P, A, m, k };
    }

    // The kinds of production in the shown network, bottom of the curve first.
    function kinds() {
      if (S.city !== "custom") return CITY[S.city].kinds;
      return shade([
        { id: "mr", label: "Waste and excess heat", short: "Always on", type: "always_on", role: "priority", fuel: "waste", fg: "Waste", cap: +$("mr").value, el: 0, cop: 3, icon: "dch-i-waste" },
        { id: "chp", label: "CHP", short: "CHP", type: "chp", role: "base", fuel: "biomass", fg: "Biofuels", cap: +$("chph").value, el: +$("alpha").value, cop: 3, icon: "dch-i-chp" },
        { id: "boilers", label: "Boilers", short: "Boilers", type: "boiler", role: "peak", fuel: "biomass", fg: "Biofuels", cap: null, el: 0, cop: 3, icon: "dch-i-boiler" },
      ]);
    }
    const isBoiler = (k) => k.type === "boiler" || k.type === "electric_boiler";

    // Production in one hour: each kind up to its capacity, from the bottom. The last kind covers the rest.
    // room is how much heat the network can receive from the heat pump.
    // h is the first hour of the 10-hour step, counted from the coldest hour. A peak plant with
    // `hours` only runs in that many of the coldest hours.
    function stack(L, K, flex, offSeason, h = 0) {
      let rest = L;
      const q = K.map((k, i) => {
        const a = k.hours == null ? 1 : Math.min(1, Math.max(0, (k.hours - h) / 10));
        const x = k.cap == null || i === K.length - 1 ? rest : Math.min(rest, k.cap) * a;
        rest -= x;
        return Math.max(0, x);
      });
      const always = K.reduce((s, k, i) => s + (k.type === "always_on" ? q[i] : 0), 0);
      const boil = K.reduce((s, k, i) => s + (isBoiler(k) ? q[i] : 0), 0);
      const room = offSeason ? 0 : flex === "boil" ? boil : L - always;
      return { q, always, room };
    }
    // The heat pump's heat replaces production from the top of the stack down. Always-on heat is never replaced.
    // With "Only to replace boilers", only boilers are replaced.
    function displace(D, K, q, flex) {
      let left = D;
      const r = q.map(() => 0);
      for (let i = K.length - 1; i >= 0 && left > 1e-9; i--) {
        if (K[i].type === "always_on" || (flex === "boil" && !isBoiler(K[i]))) continue;
        r[i] = Math.min(left, q[i]);
        left -= r[i];
      }
      return r;
    }
    // Fuel and electricity for a kind producing x MW of heat.
    function inputs(k, x) {
      if (k.type === "heat_pump") return { fuel: 0, el: x / k.cop };
      if (k.type === "electric_boiler") return { fuel: 0, el: x / 0.99 };
      if (k.type === "chp") return { fuel: (x * (1 + k.el)) / CHP_TOT, el: 0 };
      if (k.type === "always_on" && !/waste/i.test(k.fuel)) return { fuel: 0, el: 0 };
      return { fuel: x / BOILER, el: 0 };
    }
    // What the replaced production saves: fuel, electricity bought, and CHP electricity lost.
    function effects(K, r) {
      let fuel = 0, fuelB = 0, fuelC = 0, elSaved = 0, chpLost = 0;
      K.forEach((k, i) => {
        if (!r[i]) return;
        const x = inputs(k, r[i]);
        fuel += x.fuel;
        elSaved += x.el;
        if (k.type === "chp") { fuelC += x.fuel; chpLost += r[i] * k.el; }
        else fuelB += x.fuel;
      });
      return { fuel, fuelB, fuelC, elSaved, chpLost };
    }

    function calc() {
      const share = +$("share").value / 100, Ts = +$("tsup").value, eta = +$("eta").value, s = SRC[S.cool];
      const Th = sinkK(Ts), Tc = srcK(s.T), cop = (eta * Th) / (Th - Tc);
      const IT = +$("it").value, Q = IT * s.f, L = +$("load").value, K = kinds();
      // The shown hour on the year curve: the coldest hour, or the hour with average demand.
      const cv = curve(), hShown = S.hour === "peak" ? 0 : 8760 * (1 - Math.pow((cv.A - cv.m) / (cv.P - cv.m), 1 / cv.k)) - 5;
      const st = stack(L, K, S.flex, false, hShown);
      const Wmax = share * Q, Wcap = (st.room * (cop - 1)) / cop, W = Math.min(Wmax, Wcap);
      const E = W / (cop - 1), D = W + E, R = IT - W;
      const r = displace(D, K, st.q, S.flex), x = effects(K, r);
      const after = st.q.map((v, i) => v - r[i]);
      const chpBefore = K.reduce((t, k, i) => t + (k.type === "chp" ? st.q[i] * k.el : 0), 0);
      return { IT, W, E, D, R, L, O: Math.max(0, L - D), K, before: st.q, after, always: st.always, chpBefore, chpAfter: chpBefore - x.chpLost, ...x, NMIN: E + x.chpLost - x.elSaved, COP: cop, TS: Ts, TL: s.T, Q, share, eta, mr: +$("mr").value, chph: +$("chph").value, a: +$("alpha").value };
    }

    // Year: supply 70 °C at the lowest demand to 100 °C at the highest.
    function year() {
      const s = SRC[S.cool], eta = +$("eta").value, share = +$("share").value / 100;
      const IT = +$("it").value, Q = IT * s.f, K = kinds();
      const { P, A, m, k } = curve(), N = 8760, step = 10;
      const Wmax = share * Q, Tc = srcK(s.T);
      const pts = [];
      const t = { heat: 0, dc: 0, el: 0, fuel: 0, fuelB: 0, fuelC: 0, elSaved: 0, pl1: 0, hfull: 0, wraw: 0, wused: 0 };
      for (let h = 0; h < N; h += step) {
        const x = (h + step / 2) / N, d = m + (P - m) * Math.pow(1 - x, k);
        const Ts = 70 + (30 * (d - m)) / (P - m), Th = sinkK(Ts), cop = (eta * Th) / (Th - Tc);
        const st = stack(d, K, S.flex, S.flex === "season" && h >= (N * 8) / 12, h);
        const W = Math.min(Wmax, (st.room * (cop - 1)) / cop), E = W / (cop - 1), D = W + E, Dpot = (Wmax * cop) / (cop - 1);
        const r = displace(D, K, st.q, S.flex), z = effects(K, r);
        t.heat += d * step; t.dc += D * step; t.el += E * step;
        t.fuel += z.fuel * step; t.fuelB += z.fuelB * step; t.fuelC += z.fuelC * step; t.elSaved += z.elSaved * step; t.pl1 += z.chpLost * step;
        t.wraw += Wmax * step; t.wused += W * step;
        if (d - st.always < 1) t.hfull += step;
        pts.push({ h: h + step / 2, d, al: st.always, dc: D, pot: Dpot, ka: st.q.map((v, i) => v - r[i]) });
      }
      return { pts, t, P, A, K, key: K.map((k) => k.id).join() };
    }

    const YL = {
      desk: { X0: 60, X1: 640, Y0: 210, Y1: 16, ticks: [0, 2000, 4000, 6000, 8760], xlab: "Hours of the year, sorted from highest to lowest heat demand" },
      side: { X0: 38, X1: 326, Y0: 192, Y1: 16, ticks: [0, 4000, 8760], xlab: "Hours of the year, highest demand first" },
      mob: { X0: 40, X1: 350, Y0: 194, Y1: 16, ticks: [0, 4000, 8760], xlab: "Hours of the year, highest demand first" },
    };
    function drawYear(y, sv, L) {
      const top = Math.max(y.P, 1), sx = (h) => L.X0 + ((L.X1 - L.X0) * h) / 8760, sy = (v) => L.Y0 - ((L.Y0 - L.Y1) * v) / top;
      const area = (lo, hi) => {
        let a = "M" + sx(y.pts[0].h) + " " + sy(hi(y.pts[0]));
        y.pts.forEach((p) => (a += " L" + sx(p.h).toFixed(1) + " " + sy(hi(p)).toFixed(1)));
        for (let i = y.pts.length - 1; i >= 0; i--) a += " L" + sx(y.pts[i].h).toFixed(1) + " " + sy(lo(y.pts[i])).toFixed(1);
        return a + "Z";
      };
      const nice = (v) => {
        const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
        return (f <= 2 ? 0.5 : f <= 5 ? 1 : 2) * e;
      };
      const st = nice(top);
      let g = "";
      for (let v = 0; v <= top + 1e-9; v += st)
        g += `<line x1="${L.X0}" x2="${L.X1}" y1="${sy(v)}" y2="${sy(v)}" stroke="#e4e3da"/><text class="t" x="${L.X0 - 6}" y="${sy(v) + 4}" text-anchor="end">${Math.round(v).toLocaleString("en-GB")}</text>`;
      L.ticks.forEach((h, i) => {
        const anc = i === L.ticks.length - 1 && L.X1 > 600 ? "middle" : i === L.ticks.length - 1 ? "end" : "middle";
        g += `<text class="t" x="${sx(h)}" y="${L.Y0 + 18}" text-anchor="${anc}">${h.toLocaleString("en-GB")}</text>`;
      });
      g += `<text class="t" x="${L.X0}" y="${L.Y1 - 4}">MW</text>`;
      g += `<text class="t" x="${(L.X0 + L.X1) / 2}" y="${L.Y0 + 36}" text-anchor="middle">${L.xlab}</text>`;
      // Production that is left after the heat pump's heat, bottom first, then the heat pump's heat on top.
      const base = (p, i) => p.ka.slice(0, i).reduce((a, b) => a + b, 0);
      // Heat sources next to each other in the same group (for example two heat pump plants) are drawn as one area.
      const nk = y.K.length;
      for (let i = 0; i < nk; ) {
        let j = i;
        while (j + 1 < nk && y.K[j + 1].grp === y.K[i].grp) j++;
        if (y.pts.some((p) => base(p, j + 1) - base(p, i) > 0.05)) g += `<path d="${area((p) => base(p, i), (p) => base(p, j + 1))}" fill="${kindColor(y.K[i])}"/>`;
        i = j + 1;
      }
      g += `<path d="${area((p) => base(p, nk), (p) => base(p, nk) + p.dc)}" fill="#c98f73"/>`;
      // Heat the heat pump could deliver but the network does not receive in that hour, drawn above demand.
      g += `<path d="${area((p) => p.d, (p) => Math.min(top, p.d + Math.max(0, p.pot - p.dc)))}" fill="url(#dch-hatch)" opacity="0.8"/>`;
      g += `<path d="M${y.pts.map((p) => sx(p.h).toFixed(1) + " " + sy(p.d).toFixed(1)).join(" L")}" fill="none" stroke="#292e2c" stroke-width="1.4"/>`;
      g += `<line x1="${L.X0}" x2="${L.X1}" y1="${L.Y0}" y2="${L.Y0}" stroke="#8a8f8b"/>`;
      sv.innerHTML = g;
    }

    const kindColor = (k) => k.color || "#ddd";

    // The year chart glides from what is shown to the new result.
    let yShown = null, yRaf = 0;
    const YK = ["d", "al", "dc", "pot"];
    function drawYearSmooth(y) {
      const svs = root.querySelectorAll("[data-year]");
      const paint = (yy) => svs.forEach((sv) => drawYear(yy, sv, YL[sv.dataset.year]));
      cancelAnimationFrame(yRaf);
      const from = yShown;
      if (!from || REDUCE || from.pts.length !== y.pts.length || from.key !== y.key) {
        yShown = y;
        return paint(y);
      }
      const t0 = performance.now();
      const step = (now) => {
        const e = ease(Math.min(1, (now - t0) / 350));
        const mix = {
          P: from.P + (y.P - from.P) * e,
          A: y.A,
          K: y.K,
          key: y.key,
          pts: y.pts.map((p, i) => {
            const o = { h: p.h }, q = from.pts[i];
            YK.forEach((k) => (o[k] = q[k] + (p[k] - q[k]) * e));
            o.ka = p.ka.map((v, j) => q.ka[j] + (v - q.ka[j]) * e);
            return o;
          }),
        };
        yShown = mix;
        paint(mix);
        if (e < 1) yRaf = requestAnimationFrame(step);
      };
      yRaf = requestAnimationFrame(step);
    }

    // Text above and below the year chart can change length. Each block keeps the
    // tallest height it has had, so the chart and the numbers do not jump up and down.
    function hold(el) {
      if (!el) return;
      el.style.minHeight = "";
      const h = el.offsetHeight;
      el._h = Math.max(el._h || 0, h);
      el.style.minHeight = el._h + "px";
    }
    window.addEventListener("resize", () => {
      root.querySelectorAll(".dch-story, .dch-legend, .dch-tiles").forEach((el) => {
        el._h = 0;
        el.style.minHeight = "";
      });
      warmHeights();
      draw();
    });

    // Run the year text once for every network and choice, without drawing, so the
    // text blocks start at their tallest height and nothing moves later.
    function warmHeights() {
      const keep = { city: S.city, hour: S.hour, flex: S.flex, adj: S.adj }, mv = [...moved];
      const vals = {};
      root.querySelectorAll("[data-c]").forEach((el) => (vals[el.dataset.c] = el.value));
      Object.keys(CITY).forEach((id) => {
        ["all", "season", "boil"].forEach((f) => {
          S.city = id;
          S.flex = f;
          preset();
          yearText(year());
        });
      });
      Object.assign(S, keep);
      moved.clear();
      mv.forEach((k) => moved.add(k));
      root.querySelectorAll("[data-c]").forEach((el) => (el.value = vals[el.dataset.c]));
      yearText(year());
    }

    function yearText(y) {
      const t = y.t, G = (v) => Math.round(v / 1000).toLocaleString("en-GB"), K = y.K;
      const shown = K.filter((k) => k.cap == null || k.cap > 0.5);
      setHTML(
        "ylegend",
        '<span style="--sw:#292e2c">Heat demand</span>' +
          shown
            .filter((k, i) => shown.findIndex((x) => x.grp === k.grp) === i)
            .map((k) => `<span style="--sw:${kindColor(k)}">${k.gLabel}</span>`)
            .join("") +
          '<span style="--sw:#c98f73">Heat from the heat pump</span>' +
          '<span style="--sw:repeating-linear-gradient(45deg,#b0894f 0 1.5px,transparent 1.5px 4px)">Heat the heat pump could deliver but the network cannot receive</span>',
      );
      const pct = t.heat > 0 ? Math.round((100 * t.dc) / t.heat) : 0;
      const lost = t.wraw > 0 ? Math.round((100 * (t.wraw - t.wused)) / t.wraw) : 0;
      const hfull = Math.round(t.hfull / 100) * 100, ratio = t.el > 0 ? t.fuel / t.el : 0;
      const hasAlways = K.some((k) => k.type === "always_on" && (k.cap == null || k.cap > 0.5));
      let story;
      if (S.flex === "boil") story = `When the network only receives heat that replaces boiler heat, it uses ${100 - lost}\u00a0% of the data center's waste heat.`;
      else if (S.flex === "season") story = `When the network only receives heat in the 8 coldest months, it uses ${100 - lost}\u00a0% of the data center's waste heat.`;
      else if (lost >= 25 && hasAlways && hfull >= 500)
        story = `Heat that is always produced covers all demand for about ${hfull.toLocaleString("en-GB")} hours a year, so ${lost}\u00a0% of the data center's waste heat is released to outdoor air.`;
      else if (lost >= 25) story = `In summer the data center has more heat than the network needs, so ${lost}\u00a0% of its waste heat is released to outdoor air.`;
      else story = `The network can use ${100 - lost}\u00a0% of the data center's waste heat over the year.`;
      // Name only the plants whose heat is replaced.
      const burners = t.fuelB >= 1000 && t.fuelC >= 1000 ? "boilers and CHP plants" : t.fuelC >= 1000 ? "CHP plants" : "boilers";
      if (t.fuel >= 1000) story += ` For each MWh of electricity the heat pump uses, ${burners} burn about ${ratio.toFixed(1)} MWh less fuel.`;
      if (t.pl1 >= 1000) story += ` CHP plants produce ${G(t.pl1)} GWh less electricity over the year.`;
      if (t.elSaved >= 1000) story += ` Other heat pumps and electric boilers use ${G(t.elSaved)} GWh less electricity.`;
      setText("yearStory", story);
      const tile = (v, txt, title) => `<div title="${title || ""}"><b>${v}</b><small>${txt}</small></div>`;
      const fuelsB = K.filter((k) => k.type === "boiler" || (k.type === "always_on" && /waste/i.test(k.fuel))).map((k) => k.fuel).join("; ");
      const fuelsC = K.filter((k) => k.type === "chp").map((k) => k.fuel).join("; ");
      setHTML(
        "ynums",
        // Heat, then electricity (with the net change last), then fuel. One short line each.
        tile(G(t.dc) + " GWh", `heat delivered (${pct}\u00a0%)`, `Heat delivered by the heat pump over the year, ${pct}\u00a0% of the network's heat`) +
          tile(G(t.wraw - t.wused) + " GWh", "waste heat to outdoor air", "Data center heat that the network cannot receive and that is released to outdoor air") +
          tile(G(t.el) + " GWh", "heat pump electricity", "Electricity used by the data center's heat pump over the year") +
          (t.pl1 >= 1000 ? tile(G(t.pl1) + " GWh", "less CHP electricity", "Less electricity from CHP plants over the year") : "") +
          (t.elSaved >= 1000 ? tile(G(t.elSaved) + " GWh", "less electricity, other units", "Less electricity used by other heat pumps and electric boilers in the network") : "") +
          tile(G(t.el + t.pl1 - t.elSaved) + " GWh", "net added electricity demand", "Heat pump electricity plus the electricity the CHP plants no longer produce, minus the electricity other heat pumps and electric boilers no longer use") +
          (t.fuelB >= 1000 ? tile(G(t.fuelB) + " GWh", "less boiler fuel", "Less fuel burned in boilers: " + fuelsB) : "") +
          (t.fuelC >= 1000 ? tile(G(t.fuelC) + " GWh", "less CHP fuel", "Less fuel burned in CHP plants: " + fuelsC) : ""),
      );
      root.querySelectorAll(".dch-story, .dch-legend, .dch-tiles").forEach(hold);
    }

    const cityLabel = () => CITY[S.city].name + (S.adj && S.city !== "custom" ? " (adjusted)" : "");
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

    function fill(t, v) {
      return t.replace(/\{(\w+)\}/g, (m, k) => {
        if (k === "COP") return v.COP.toFixed(1);
        if (k === "COPR") return (Math.round(v.COP * 2) / 2).toFixed(1);
        return String(Math.round(v[k]));
      });
    }

    function draw() {
      const cu = root.querySelector("[data-custom]"), cuOpen = S.city === "custom";
      cu.classList.toggle("open", cuOpen);
      cu.inert = !cuOpen;
      const v = calc(), hide = S.nums !== "on", K = v.K, hasChp = v.chpBefore >= 0.5;
      root.querySelectorAll("[data-t]").forEach((el) => {
        const t = !hide ? el.dataset.t : el.dataset.tn !== undefined ? el.dataset.tn : el.dataset.t;
        el.textContent = fill(t, v);
      });
      const full = CITY[S.city].name;
      setText("cityName", full.length <= 22 ? full : SHORT[S.city] || full);
      setText("cityNameY", CITY[S.city].name + (S.adj && S.city !== "custom" ? ", adjusted values" : ""));
      setText("cityHour", S.city === "custom" ? "Your values" : (S.hour === "peak" ? "Coldest hour" : "Hour with average demand") + (S.adj ? ", adjusted values" : ""));
      setText("gridSub", hide ? "Net demand rises with heat recovery" : "Net demand " + (v.NMIN >= 0 ? "+" : "−") + Math.round(Math.abs(v.NMIN)) + " MW with heat recovery");
      const p0 = Math.round(v.chpBefore), p1 = Math.round(v.chpAfter);
      setText("chpTop", hasChp ? "CHP electricity" : "");
      setText("chpSub", !hasChp ? "" : hide ? (p0 === p1 ? "unchanged" : "falls") : p0 === p1 ? p0 + " MW (unchanged)" : p1 + " MW (was " + p0 + ")");
      root.querySelectorAll('[data-id="chpLine"]').forEach((L) => { L.setAttribute("stroke-dasharray", "4 4"); L.style.opacity = hasChp ? 1 : 0; });

      // Rows in "Other heat production": every kind that produces in this hour or has capacity.
      const idx = K.map((k, i) => i).filter((i) => v.before[i] >= 0.5 || (K[i].cap != null && K[i].cap >= 0.5));
      const byGroup = (full) => {
        const out = [], at = {};
        idx.forEach((i) => {
          const k = K[i];
          if (!(k.grp in at)) at[k.grp] = out.push([k.icon, full ? k.gLabel : k.gShort, 0, 0]) - 1;
          out[at[k.grp]][2] += v.before[i];
          out[at[k.grp]][3] += v.after[i];
        });
        return out;
      };
      const rows = byGroup(false), rowsFull = byGroup(true);
      // Fuel and electricity going in, per kind: after (before)
      const fmt = (a2, b) => {
        const x = Math.round(a2), y = Math.round(b);
        return x === y ? `${x} MW (unchanged)` : `${x} MW (was ${y})`;
      };
      // Fuel and electricity in, summed per fuel group.
      const fsum = [], fat = {};
      idx.forEach((i) => {
        const k = K[i], b0 = inputs(k, v.before[i]), a0 = inputs(k, v.after[i]);
        const b = b0.fuel + b0.el, a = a0.fuel + a0.el;
        if (b < 0.5 || !k.fg) return;
        if (!(k.fg in fat)) fat[k.fg] = fsum.push([k.fg, 0, 0]) - 1;
        fsum[fat[k.fg]][1] += a;
        fsum[fat[k.fg]][2] += b;
      });
      const fr = fsum.map(([name, a, b]) => [name, fmt(a, b)]);
      const rowsM = rowsFull.slice();
      if (hasChp) rowsM.push(["dch-i-el", "CHP electricity", p0, p1]);
      const val = (b, a2, short) => {
        const bb = Math.round(b), aa = Math.round(a2);
        let s = hide ? "" : bb === aa ? bb + " MW" : bb + " → " + aa + " MW";
        return s;
      };
      // Long labels are shortened to fit the box. The full label is in the legend of the year chart.
      const fit = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);
      const row = (r, x0, xr, y, short, n) =>
        `<use href="#${r[0]}" x="${x0}" y="${y - 13}" width="16" height="16" style="color:#4b6271"/><text class="t" x="${x0 + 24}" y="${y}"><title>${r[1]}</title>${fit(r[1], n)}</text><text class="t ink" x="${xr}" y="${y}" text-anchor="end">${val(r[2], r[3], short)}</text>`;
      // Desktop: a row whose value changes puts the value on its own line under the name.
      let yD = 364, gD = "";
      rows.forEach((r, i) => {
        const two = !hide && Math.round(r[2]) !== Math.round(r[3]);
        if (i) yD += 20;
        if (two) {
          gD += row([r[0], r[1], 0, 0], 514, 676, yD, true, 18).replace(/<text class="t ink"[^]*$/, "");
          yD += 16;
          gD += `<text class="t ink" x="676" y="${yD}" text-anchor="end">${val(r[2], r[3], true)}</text>`;
        } else gD += row(r, 514, 676, yD, true, 14);
      });
      setHTML("otherIcons", gD);
      setHTML("otherIconsM", rowsM.map((r, i) => row(r, 20, 340, 558 + i * 22, false, 26)).join(""));

      // Desktop: box height follows the rows. The fuel text sits to the left of the box,
      // with an arrow into it, so the figure does not grow downwards.
      const bD = yD + 14;
      let fg = `<text class="t" x="480" y="340" text-anchor="end">Fuel and electricity in</text>`;
      fr.forEach(([a, b], i) => (fg += `<text class="t ink" x="480" y="${358 + i * 18}" text-anchor="end">${hide ? a : a + ": " + b}</text>`));
      setHTML("fuelRows", fg);
      const fEnd = 358 + (fr.length - 1) * 18 + 6;
      const desk = root.querySelector(".dch-fig svg.dch-desk");
      tween("deskBox", bD, (b) => root.querySelectorAll('[data-id="otherBox"]').forEach((e) => e.setAttribute("height", b - 316)));
      tween("deskH", Math.max(bD, fEnd) + 8, (h) => desk.setAttribute("viewBox", `0 0 725 ${h}`));
      // Mobile: the same, stacked.
      const bM = 558 + 22 * (rowsM.length - 1) + 14;
      let fm = `<text class="t" x="32" y="20">Fuel and electricity in</text>`;
      fr.forEach(([a, b], i) => {
        fm += `<text class="t" x="32" y="${42 + i * 36}">${a}</text>`;
        if (!hide) fm += `<text class="t ink" x="32" y="${58 + i * 36}">${b}</text>`;
      });
      setHTML("fuelRowsM", fm);
      const mLen = 58 + (fr.length - 1) * 36;
      const mob = root.querySelector(".dch-fig svg.dch-mob");
      tween("mobBox", bM, (b) => {
        root.querySelectorAll('[data-id="otherBoxM"]').forEach((e) => e.setAttribute("height", b - 510));
        root.querySelectorAll('[data-id="fuelRowsM"]').forEach((e) => e.setAttribute("transform", `translate(0 ${b})`));
      });
      tween("mobFuel", bM + mLen, (f) => {
        const b = anims.mobBox.v;
        root.querySelectorAll('[data-id="fuelArrowM"]').forEach((e) => e.setAttribute("d", `M20 ${f} V${b + 2}`));
        mob.setAttribute("viewBox", `0 0 360 ${f + 12}`);
      });

      // Which production the heat pump's heat replaces in this network, in order.
      const lc = (t) => t.replace(/^([A-Z])(?![A-Z])/, (c) => c.toLowerCase());
      // Sources of the same group next to each other are named once. A group that appears in two
      // places in the order is named by its sources instead, so that the sentence does not repeat itself.
      const used = K.filter((k) => k.type !== "always_on" && (S.flex !== "boil" || isBoiler(k)) && (k.cap == null || k.cap >= 0.5)).reverse();
      const runs = used.filter((k, i) => i === 0 || k.grp !== used[i - 1].grp);
      const order = runs.map((k) => lc(runs.filter((x) => x.grp === k.grp).length > 1 ? k.label : k.gLabel));
      const never = K.filter((k) => k.type === "always_on" && (k.cap == null || k.cap >= 0.5)).map((k) => lc(k.gLabel));
      const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
      setText(
        "capMode",
        (S.flex === "boil"
          ? "In this setting the network only receives heat from the heat pump when it can replace boiler heat. The rest of the data center's heat is released to outdoor air."
          : "Heat from the heat pump first replaces the production that is used last when demand rises.") +
          (order.length ? ` Here the order is ${order.join(", then ")}.` : "") +
          (never.length ? ` ${never.length > 1 ? cap(list(never)) + " are" : cap(never[0]) + " is"} never replaced.` : ""),
      );
      setText("capAlt", "");

      const y = year();
      drawYearSmooth(y);
      yearText(y);

      root.querySelectorAll("[data-cool]").forEach((el) => (el.style.display = el.dataset.cool === S.cool ? "" : "none"));
      root.querySelectorAll("[data-on]").forEach((el) => el.classList.toggle("off", v[el.dataset.on] < 0.5));
      // Same scale in every setting. Bands stop growing at the cap.
      root.querySelectorAll("svg[data-k]").forEach((sv) => {
        const K = +sv.dataset.k, CAP = +sv.dataset.cap;
        sv.querySelectorAll("[data-w]").forEach((el) => {
          el.style.strokeWidth = Math.max(2, Math.min(CAP, v[el.dataset.w] * K));
          el.classList.toggle("off", v[el.dataset.w] < 0.5);
        });
      });
      out("it", v.IT + " MW"); out("load", v.L + " MW"); out("mr", v.mr + " MW"); out("chph", v.chph + " MW");
      out("alpha", v.a.toFixed(2)); out("share", Math.round(v.share * 100) + "\u00a0%"); out("tsup", v.TS + " °C"); out("eta", v.eta.toFixed(2));
      root.querySelectorAll(".dch-btns button").forEach((b) => b.setAttribute("aria-pressed", String(S[b.dataset.g] === b.dataset.v)));
    }

    root.querySelectorAll(".dch-btns button").forEach((b) =>
      b.addEventListener("click", () => {
        S[b.dataset.g] = b.dataset.v;
        if (b.dataset.g === "city") moved.clear();
        if (b.dataset.g === "city" || b.dataset.g === "hour") preset();
        draw();
      }),
    );
    const moreBtn = root.querySelector("[data-more]"), sliders = root.querySelector("[data-sliders]");
    moreBtn.addEventListener("click", () => {
      const open = !sliders.classList.contains("open");
      sliders.classList.toggle("open", open);
      sliders.inert = !open;
      moreBtn.setAttribute("aria-expanded", String(open));
    });
    ["share", "tsup", "eta"].forEach((k) =>
      $(k).addEventListener("input", () => {
        moved.add(k);
        draw();
      }),
    );
    ["it", "load", "chph", "alpha", "mr"].forEach((k) =>
      $(k).addEventListener("input", () => {
        moved.add(k);
        S.adj = true;
        draw();
      }),
    );
    draw();
    warmHeights();
    cityData(data);
  }

  // City data with sources, from the exported file.
  function cityData(data) {
    const box = document.getElementById("dc-heat-cities");
    if (!box) return;
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const r = (x) => (x == null ? "–" : Math.round(x).toLocaleString("en-GB"));
    // How each value was found, as a small letter after the number. The key is under the table.
    const KEY = { r: "reported", d: "derived", e: "estimated", c: "my choice", f: "set in the figure" };
    const used = new Set();
    const mk = (t) => {
      const s = String(t || "");
      const k = /figure choice/.test(s) ? "c" : /^figure$/.test(s) ? "f" : /estimated|assumed/.test(s) ? "e" : /derived|from the inventory|plant list/.test(s) ? "d" : /reported/.test(s) ? "r" : "";
      if (!k) return '<span class="dch-vt"></span>'; // keeps the numbers aligned
      used.add(k);
      return `<span class="dch-vt" title="${esc(s)}">${k}</span>`;
    };
    const TYPE = { always_on: "always on", heat_pump: "heat pump", chp: "CHP", boiler: "boiler", electric_boiler: "electric boiler" };
    // Listed capacity. When a plant's heat capacity or flue gas condensation is missing in the sources,
    // the sum is a lower bound and is shown as "at least".
    const listed = (k) => (k.installed_is_minimum ? (k.installed_mw ? "at least " + r(k.installed_mw) : "unknown") : r(k.installed_mw));
    let rows = "";
    data.networks.forEach((n) => {
      const vt = n.value_types || {};
      rows += `<tr><th scope="row">${esc(plain(n.name))}</th><td>${r(n.peak_mw)}${mk(vt.peak_mw)}</td><td>${r(n.avg_mw)}${mk(vt.avg_mw)}</td><td>${r((n.avg_mw * 8760) / 1000)}</td><td>${n.production.length}</td></tr>`;
    });
    let h = `<div class="dch-ctab-wrap"><table class="dch-ctab">
<thead><tr><th scope="col">Network</th><th scope="col">Peak demand, MW</th><th scope="col">Average demand, MW</th><th scope="col">Heat delivered, GWh a year</th><th scope="col">Heat sources</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<h3 class="dch-chead">Production in each network</h3>
<p class="dch-key">Each table lists the heat sources of a network in the order they start as demand rises. Heat from the heat pump replaces them in the opposite order, starting with the last one. Part of the heat is lost in the pipes before it reaches the customers. The reported annual heat of each source is therefore scaled down by the same share, so that the sources add up to the heat delivered. "In the figure, MW" is the capacity that gives each source this annual heat over the constructed year described under Method. Peak plants with a known capacity run at that capacity, but only in the coldest hours. The number of hours is shown in brackets after the capacity. The last source covers the rest of the demand. "Listed, MW" is the heat capacity in the inventory, including flue gas condensation. It is shown as "at least" when the inventory lacks the capacity of a plant or of its flue gas condensation.</p>`;
    data.networks.forEach((n) => {
      const src = (n.sources || [])
        .map((s) => (s.url ? `<a href="${esc(s.url)}">${esc(s.title || s.id)}</a>` : esc(s.title || s.id)) + (s.publisher ? ` (${esc(s.publisher)}${s.year ? ", " + esc(s.year) : ""})` : ""))
        .map((x) => `<li>${x}</li>`)
        .join("");
      const kr = n.production
        .map(
          (k) => `<tr><th scope="row" title="${esc(k.note)}">${esc(k.label)}</th><td class="dch-l">${esc(TYPE[k.type] || k.type)}</td><td class="dch-l">${esc(k.fuel)}</td>
<td>${k.cap_mw == null ? "rest" : r(k.cap_mw) + (k.hours ? ` (${r(k.hours)} h)` : "")}</td><td${k.installed_is_minimum ? ` title="${esc(k.installed_gaps.join(". "))}."` : ""}>${listed(k)}</td><td>${k.annual_target_gwh == null ? "–" : r(k.annual_target_gwh) + mk(k.value_type)}</td><td>${r(k.annual_figure_gwh)}</td></tr>`,
        )
        .join("");
      h += `<details class="dch-city"><summary>${esc(plain(n.name))}</summary>
<div class="dch-ctab-wrap"><table class="dch-ctab dch-ktab">
<thead><tr><th scope="col">Heat source</th><th scope="col" class="dch-l">Type</th><th scope="col" class="dch-l">Fuel</th><th scope="col">In the figure, MW</th><th scope="col">Listed, MW</th><th scope="col">Reported after losses, GWh a year</th><th scope="col">In the figure, GWh a year</th></tr></thead>
<tbody>${kr}</tbody></table></div>
<p class="dch-cnote">${esc(n.note)}</p>
<ul class="dch-knotes">${n.production.filter((k) => k.note || k.installed_is_minimum).map((k) => `<li><b>${esc(k.label)}.</b> ${esc(k.note)}${k.installed_is_minimum ? ` Listed capacity is incomplete: ${esc(k.installed_gaps.join(". "))}.` : ""}</li>`).join("")}</ul>
${src ? `<p class="dch-cnote">Sources:</p><ul class="dch-src">${src}</ul>` : ""}
</details>`;
    });
    const key = ["r", "d", "e", "c", "f"].filter((k) => used.has(k)).map((k) => `<b>${k}</b> ${KEY[k]}`).join(", ");
    h += `<p class="dch-key">How each value was found: ${key}. Hold the pointer over a letter for the full description.</p>`;
    box.innerHTML = h;
  }
})();
