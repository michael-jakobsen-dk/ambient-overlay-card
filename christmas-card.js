// christmas-card: the complete Christmas theme from a single card.
// Draws its own snow (falling flakes, a growing snow bank, scenes that move in on it, and a shovel) and runs
// christmas-figures-card twice: for the figures, and for Santa's sleigh. That card must be loaded as a resource too.
// Companion to ambient-overlay-card by misterm2310 (https://github.com/misterm2310/ambient-overlay-card).
//
// Every part is on by default. Per part: `false` turns it off, an object overrides its options.
//   type: custom:christmas-card
//   figures: { min_interval: 180, figures: [reindeer, elf, snowman] }
//   snow: { flakes: 60, max_height: 12, build_minutes: 20 }
//   snow: { scenes: [penguins, cabin] }   (which scenes may move in; [] for none)
//   santa: { min_interval: 120, max_interval: 300 }
//   frosted_cards: true      (keep the theme's card blur; off by default, see _unfrost)
//   shovel: false            (hide the snow shovel; or { bottom: 16, right: 56 } in px to move it)
const PARTS = {
  figures: {
    tag: "christmas-figures-card",
    defaults: {},
  },
  santa: {
    tag: "christmas-figures-card",
    defaults: { figures: ["santa"], min_interval: 240, max_interval: 480 },
  },
};
const KNOWN = [...Object.keys(PARTS), "snow", "shovel", "frosted_cards"];

// How long to wait for a part's card to be registered before giving up on it.
const DEFINE_TIMEOUT_MS = 15000;

// Own snow. Defaults: 45 flakes, a bank that grows to 10 vh over 30 minutes.
// Every drawn frame costs GPU time for the whole dashboard, so all constant motion shares one slow clock (fps).
const SNOW_DEFAULTS = { flakes: 45, fps: 15, max_height: 10, build_minutes: 30, scenes: null };

const rand = (min, max) => min + Math.random() * (max - min);
const f1 = (n) => n.toFixed(1);

// Igloo with a lit doorway, and a person in a fur parka warming their hands at a campfire.
const IGLOO_SVG = `
  <svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <radialGradient id="door" cx="50%" cy="85%" r="70%">
        <stop offset="0" stop-color="#ffcf6b"/><stop offset="0.55" stop-color="#e0782a"/><stop offset="1" stop-color="#3a2418"/>
      </radialGradient>
    </defs>
    <path d="M15,108 A55,55 0 0 1 125,108 Z" fill="#f4f8fc" stroke="#8ea4bd" stroke-width="1.6"/>
    <path d="M17,108 A53,53 0 0 1 40,64 Q30,86 36,108 Z" fill="#dfe9f4" opacity="0.8"/>
    <g fill="none" stroke="#b7c8da" stroke-width="1.2">
      <path d="M17.4,92 L122.6,92 M25.3,76 L114.7,76 M39.9,62 L100.1,62"/>
      <path d="M35,92 L35,108 M60,92 L60,108 M85,92 L85,108 M110,92 L110,108"/>
      <path d="M47,76 L47,92 M72,76 L72,92 M97,76 L97,92 M58,62 L58,76 M83,62 L83,76 M70,53 L70,62"/>
    </g>
    <path d="M96,108 L96,90 Q118,72 140,90 L140,108 Z" fill="#eef4fa" stroke="#8ea4bd" stroke-width="1.6"/>
    <path d="M106,108 L106,97 Q118,85 130,97 L130,108 Z" fill="url(#door)" stroke="#6b4a2e" stroke-width="1"/>
    <path d="M100,95 Q118,82 136,95" fill="none" stroke="#b7c8da" stroke-width="1.1"/>

    <ellipse class="d ember-glow" cx="180" cy="106" rx="26" ry="5" fill="#ffb347" opacity="0.35"/>
    <ellipse cx="168" cy="107" rx="3.2" ry="2.2" fill="#8d96a0"/><ellipse cx="192" cy="107" rx="3.2" ry="2.2" fill="#8d96a0"/>
    <ellipse cx="174" cy="108" rx="3" ry="2" fill="#a3abb4"/><ellipse cx="186" cy="108" rx="3" ry="2" fill="#a3abb4"/>
    <path d="M170,107 L190,100 M170,100 L190,107" stroke="#6b4226" stroke-width="4"/>
    <g class="d flames" style="transform-origin:180px 104px">
      <path d="M180,104 C170,97 173,88 179,77 C181,86 192,92 180,104 Z" fill="#ff7a1a"/>
      <path d="M180,104 C175,99 177,92 180,86 C183,92 186,98 180,104 Z" fill="#ffd34d"/>
    </g>
    <circle class="d spark s1" cx="178" cy="80" r="1" fill="#ffd34d"/>
    <circle class="d spark s2" cx="183" cy="84" r="0.8" fill="#ffb347"/>

    <rect x="138" y="97" width="18" height="11" rx="2" fill="#e6eef6" stroke="#8ea4bd" stroke-width="1"/>
    <path d="M150,97 L161,98 L162,106" stroke="#5b3b28" stroke-width="6" fill="none"/>
    <path d="M159,107 L166,107" stroke="#3d2a1e" stroke-width="5"/>
    <path d="M139,98 Q137,79 148,72 Q158,79 157,98 Z" fill="#8a5a3c" stroke="#5b3b28" stroke-width="1.2"/>
    <path d="M139.5,97 L156.5,97" stroke="#f1e6d0" stroke-width="4"/>
    <path d="M147,74 L147,97" stroke="#6e4630" stroke-width="1" opacity="0.6"/>
    <g class="d warm-arm" style="transform-origin:152px 81px">
      <path d="M152,81 L166,87" stroke="#8a5a3c" stroke-width="5" fill="none"/>
      <circle cx="167.5" cy="87.5" r="3.2" fill="#c8372d"/>
    </g>
    <circle cx="150" cy="66" r="10.5" fill="#8a5a3c" stroke="#5b3b28" stroke-width="1.2"/>
    <circle cx="151.5" cy="66.5" r="7.6" fill="#f1e6d0"/>
    <circle cx="152.5" cy="67" r="5.4" fill="#e0b48f"/>
    <path d="M151,66 L152.4,66 M155,66 L156.2,66" stroke="#2b1b12" stroke-width="1.1"/>
    <circle cx="155.6" cy="69" r="1.3" fill="#f09a8a" opacity="0.8"/>
    <path d="M153.5,70.2 Q155,71.2 156.2,70.2" stroke="#8a3b2b" stroke-width="0.8" fill="none"/>
  </svg>`;

const SNOWMAN_SVG = `
  <svg viewBox="0 0 90 110" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <path d="M27,58 L9,44 M16,47 L10,50 M13,45 L13,39" stroke="#6b4a2e" stroke-width="2.6" fill="none"/>
    <path d="M63,58 L80,40 M73,47 L80,49 M76,44 L75,37" stroke="#6b4a2e" stroke-width="2.6" fill="none"/>
    <ellipse cx="45" cy="86" rx="25" ry="22" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
    <ellipse cx="45" cy="57" rx="18" ry="16" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
    <circle cx="45" cy="33" r="12.5" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
    <path d="M30,92 Q45,100 60,92" fill="none" stroke="#c9d8e8" stroke-width="3" opacity="0.8"/>
    <circle cx="45" cy="72" r="2.4" fill="#2c2c34"/><circle cx="45" cy="82" r="2.4" fill="#2c2c34"/><circle cx="45" cy="92" r="2.4" fill="#2c2c34"/>
    <circle cx="40.5" cy="30" r="1.7" fill="#2c2c34"/><circle cx="49.5" cy="30" r="1.7" fill="#2c2c34"/>
    <path d="M45,34 L58,37 L45,38.6 Z" fill="#f08a24" stroke="#b5600f" stroke-width="0.8"/>
    <circle cx="39" cy="40.5" r="1" fill="#2c2c34"/><circle cx="42" cy="42.6" r="1" fill="#2c2c34"/><circle cx="45.6" cy="43.2" r="1" fill="#2c2c34"/>
    <circle cx="49.2" cy="42.6" r="1" fill="#2c2c34"/><circle cx="52" cy="40.5" r="1" fill="#2c2c34"/>
    <path d="M30,47 Q45,55 60,47 L59,53 Q45,61 31,53 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1.2"/>
    <path d="M37,49 L38,56 M45,52 L45,59 M53,49 L52,56" stroke="#fff6e6" stroke-width="1.4"/>
    <g class="d scarf-end" style="transform-origin:52px 53px">
      <path d="M51,53 L56,72 L48,72 L46,57 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1.2"/>
      <path d="M50.5,62 L53.5,64 M49.6,67 L52.8,69" stroke="#fff6e6" stroke-width="1.4"/>
    </g>
    <ellipse cx="45" cy="23" rx="16" ry="3.2" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
    <path d="M34.5,23 L35.5,7 L54.5,7 L55.5,23 Z" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
    <path d="M34.8,18.5 L55.2,18.5" stroke="#c8372d" stroke-width="3.4"/>
    <path d="M53,17 l3,-4 l2,4 Z" fill="#2f8f4e"/><circle cx="54.4" cy="18" r="1.6" fill="#c8372d"/>
  </svg>`;

const penguin = (x, y, k, delay, extra) => `
    <g transform="translate(${x},${y}) scale(${k})"><g class="d waddle" style="transform-origin:20px 64px;animation-delay:${delay}s">
      <ellipse cx="12" cy="63" rx="7" ry="2.8" fill="#f08a24" stroke="#b5600f" stroke-width="0.8"/><ellipse cx="28" cy="63" rx="7" ry="2.8" fill="#f08a24" stroke="#b5600f" stroke-width="0.8"/>
      <path d="M6,28 Q-4,42 1,52 Q8,46 9,34 Z M34,28 Q44,42 39,52 Q32,46 31,34 Z" fill="#232b36" stroke="#7f90a5" stroke-width="1"/>
      <path d="M20,2 Q33,2 33,17 Q38,32 36,48 Q34,62 20,62 Q6,62 4,48 Q2,32 7,17 Q7,2 20,2 Z" fill="#2d3744" stroke="#7f90a5" stroke-width="1.2"/>
      <path d="M20,26 Q31,27 31,44 Q30,59 20,59 Q10,59 9,44 Q9,27 20,26 Z" fill="#f7fafd"/>
      <ellipse cx="15" cy="14.5" rx="5.4" ry="6.4" fill="#f7fafd"/><ellipse cx="25" cy="14.5" rx="5.4" ry="6.4" fill="#f7fafd"/>
      <circle cx="16" cy="13.6" r="1.6" fill="#1b212a"/><circle cx="24" cy="13.6" r="1.6" fill="#1b212a"/>
      <path d="M16.4,17.4 L23.6,17.4 L20,22.4 Z" fill="#f08a24" stroke="#b5600f" stroke-width="0.7"/>
      ${extra}</g></g>`;

// A sitting bear seen from the front; used for the mother and (smaller) for the cub.
const bear = (x, y, k, extra) => `
    <g transform="translate(${x},${y}) scale(${k})" stroke="#a39b88" stroke-width="1.4">
      <ellipse cx="40" cy="66" rx="31" ry="30" fill="#f4f0e6"/><ellipse cx="40" cy="70" rx="19" ry="20" fill="#fffdf8" stroke="none"/>
      <ellipse cx="17" cy="89" rx="13" ry="8.5" fill="#f4f0e6"/><ellipse cx="63" cy="89" rx="13" ry="8.5" fill="#f4f0e6"/>
      <g fill="#8f8674" stroke="none"><ellipse cx="17" cy="91" rx="5" ry="3.2"/><circle cx="10.5" cy="86.4" r="1.7"/><circle cx="17" cy="84.6" r="1.7"/><circle cx="23.5" cy="86.4" r="1.7"/>
        <ellipse cx="63" cy="91" rx="5" ry="3.2"/><circle cx="56.5" cy="86.4" r="1.7"/><circle cx="63" cy="84.6" r="1.7"/><circle cx="69.5" cy="86.4" r="1.7"/></g>
      <path d="M14,52 Q6,68 18,78 Q27,74 25,58 Z M66,52 Q74,68 62,78 Q53,74 55,58 Z" fill="#f4f0e6"/>
      <g class="d nod" style="transform-origin:40px 44px${k < 0.8 ? ";animation-delay:-2s" : ""}">
        <circle cx="21" cy="12" r="7.5" fill="#f4f0e6"/><circle cx="59" cy="12" r="7.5" fill="#f4f0e6"/><circle cx="21" cy="12.6" r="3.8" fill="#d8c9b8" stroke="none"/><circle cx="59" cy="12.6" r="3.8" fill="#d8c9b8" stroke="none"/>
        <ellipse cx="40" cy="25" rx="24" ry="21" fill="#f4f0e6"/>
        <ellipse cx="40" cy="33" rx="11.5" ry="9" fill="#fffdf8" stroke="#cfc6b3" stroke-width="1"/>
        <ellipse cx="40" cy="28.6" rx="4.6" ry="3.2" fill="#2c2c34" stroke="none"/>
        <path d="M40,32 L40,35 M35.5,35.5 Q38,38.6 40,35 Q42,38.6 44.5,35.5" fill="none" stroke="#2c2c34" stroke-width="1.3"/>
        <circle cx="30" cy="21" r="2.1" fill="#2c2c34" stroke="none"/><circle cx="50" cy="21" r="2.1" fill="#2c2c34" stroke="none"/>
        <circle cx="25.5" cy="29" r="3" fill="#f0b4a6" opacity="0.6" stroke="none"/><circle cx="54.5" cy="29" r="3" fill="#f0b4a6" opacity="0.6" stroke="none"/>
      </g>${extra}</g>`;

const parcel = (x, y, w, h, box, edge, ribbon) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${box}" stroke="${edge}" stroke-width="1.2"/>
    <path d="M${x + w / 2},${y} V${y + h} M${x},${y + h / 2} H${x + w}" stroke="${ribbon}" stroke-width="2.4" stroke-linecap="butt"/>
    <path d="M${x + w / 2},${y} c-7,-8 -10,-1 0,0 c7,-8 10,-1 0,0" fill="${ribbon}" stroke="${edge}" stroke-width="0.8"/>`;

const svgOf = (w, h, inner) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const PENGUINS_SVG = svgOf(152, 110, `
    ${penguin(54, 14, 1.46, -0.6, `<path d="M6,23 Q20,30 34,23 L34,28.5 Q20,35.5 6,28.5 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1"/><path d="M27,28 L31,44 L24.6,44 L23,30 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1"/><path d="M25,40 L30.4,40" stroke="#fff6e6" stroke-width="1.4"/>`)}
    ${penguin(4, 33, 1.16, 0, `<path d="M7.4,8 Q9,-9 25,-8 Q35,-6 37,4 Q31,0 29,1 L33,8 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1"/><path d="M7,8.4 Q20,3.4 33,8.4" stroke="#fff6e6" stroke-width="4.6" fill="none"/><circle cx="37.4" cy="5.4" r="3" fill="#fff6e6"/>`)}
    ${penguin(116, 59, 0.76, -1.1, `<path d="M7,12 Q6,-3 20,-3 Q34,-3 33,12" fill="none" stroke="#2f8f4e" stroke-width="3"/><ellipse cx="6.6" cy="14" rx="3.6" ry="5" fill="#2f8f4e"/><ellipse cx="33.4" cy="14" rx="3.6" ry="5" fill="#2f8f4e"/>`)}`);

const BEARS_SVG = svgOf(150, 110, `
    ${bear(2, 8, 1.04, `<path d="M19,42 Q40,54 61,42 L61,49 Q40,61 19,49 Z" fill="#2f8f4e" stroke="#1b5a31" stroke-width="1.2"/><path d="M50,48 L56,70 L46,70 L44,51 Z" fill="#2f8f4e" stroke="#1b5a31" stroke-width="1.2"/><path d="M47,64 L54.6,64" stroke="#fff6e6" stroke-width="1.8"/>`)}
    ${bear(88, 46, 0.64, `<path d="M19,42 Q40,54 61,42 L61,49 Q40,61 19,49 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1.4"/>`)}`);

const TREE_LIGHTS = [[60, 40], [50, 54], [71, 57], [60, 68], [40, 80], [80, 83], [58, 88], [33, 104], [50, 108], [72, 107], [90, 106]];
const TREE_SVG = svgOf(150, 138, `
    <defs><radialGradient id="star-light"><stop offset="0.2" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ffd968" stop-opacity="0"/></radialGradient></defs>
    <circle class="d star-glow" cx="60" cy="13" r="20" fill="url(#star-light)"/>
    <rect x="53" y="114" width="14" height="22" fill="#6b4226" stroke="#3b2414" stroke-width="1.2"/>
    <g fill="#2a7a45" stroke="#174a2a" stroke-width="1.6">
      <path d="M60,66 Q80,98 106,116 Q94,122 83,117 Q72,125 60,118 Q48,125 37,117 Q26,122 14,116 Q40,98 60,66 Z"/>
      <path d="M60,42 Q76,74 97,90 Q86,96 77,91 Q69,98 60,92 Q51,98 43,91 Q34,96 23,90 Q44,74 60,42 Z"/>
      <path d="M60,16 Q72,48 86,62 Q78,67 71,63 Q66,69 60,64 Q54,69 49,63 Q42,67 34,62 Q48,48 60,16 Z"/>
    </g>
    <path d="M60,17 Q65,32 72,43 Q66,40 62,45 Q57,39 49,43 Q56,31 60,17 Z M35,61 Q41,57 45,51 Q45,60 49,62 Q42,66 35,61 Z M24,89 Q34,83 39,76 Q38,87 43,90 Q34,95 24,89 Z M96,89 Q87,83 82,77 Q83,87 78,90 Q87,95 96,89 Z M15,115 Q27,108 33,101 Q32,113 38,116 Q26,121 15,115 Z M105,115 Q94,108 88,102 Q89,113 83,116 Q94,121 105,115 Z" fill="#f4f8fc" opacity="0.95"/>
    <path d="M60,3 L62.9,10 L70.4,10.6 L64.7,15.5 L66.5,22.8 L60,18.8 L53.5,22.8 L55.3,15.5 L49.6,10.6 L57.1,10 Z" fill="#ffd34d" stroke="#b98a30" stroke-width="1.1"/>
    ${TREE_LIGHTS.map(([x, y], i) => { const c = ["#ff5a4d", "#ffd34d", "#5ab8ff", "#ff9be0"][i % 4];
      return `<g class="d bulb" style="animation-delay:${f1(-i * 0.7)}s"><circle cx="${x}" cy="${y}" r="5" fill="${c}" opacity="0.35"/><circle cx="${x}" cy="${y}" r="2.5" fill="${c}"/></g>`; }).join("")}
    ${parcel(82, 118, 22, 18, "#c8372d", "#7d1f19", "#f3d27a")}${parcel(106, 110, 18, 26, "#3b6ea8", "#23466f", "#f4f1ea")}${parcel(24, 121, 20, 15, "#f3e3c3", "#a38a5d", "#c8372d")}`);

const CABIN_SVG = svgOf(206, 128, `
    <defs><radialGradient id="cabin-light"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f0a03c"/></radialGradient></defs>
    <g fill="#e9eef4"><circle class="d puff" cx="128" cy="20" r="6"/><circle class="d puff" style="animation-delay:-1.7s" cx="128" cy="20" r="6"/><circle class="d puff" style="animation-delay:-3.4s" cx="128" cy="20" r="6"/></g>
    <rect x="120" y="24" width="16" height="34" fill="#9a5a48" stroke="#5f3328" stroke-width="1.3"/><path d="M120,34 H136 M120,43 H136 M128,24 V34 M124,34 V43 M132,34 V43" stroke="#5f3328" stroke-width="0.9"/>
    <path d="M117,25 Q128,15 139,25 Z" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1"/>
    <rect x="30" y="70" width="112" height="56" fill="#8a5a3c" stroke="#4d2f1e" stroke-width="1.6"/>
    <path d="M30,79 H142 M30,88.5 H142 M30,98 H142 M30,107.5 H142 M30,117 H142" stroke="#5b3b28" stroke-width="1.3"/>
    <g fill="#b98555" stroke="#4d2f1e" stroke-width="1">${[74.5, 84, 93.5, 103, 112.5, 121.5].map((y) => `<circle cx="28" cy="${y}" r="4.3"/><circle cx="144" cy="${y}" r="4.3"/>`).join("")}</g>
    <path d="M86,34 L30,72 L142,72 Z" fill="#8a5a3c" stroke="#4d2f1e" stroke-width="1.4"/>
    <circle cx="86" cy="58" r="6.5" fill="url(#cabin-light)" stroke="#4d2f1e" stroke-width="1.6"/><path d="M86,51.5 V64.5 M79.5,58 H92.5" stroke="#4d2f1e" stroke-width="1.3"/>
    <path d="M86,22 Q92,22 96,28 L156,70 Q160,78 151,79 Q146,84 141,77 L86,39 L31,77 Q26,84 21,79 Q12,78 16,70 L76,28 Q80,22 86,22 Z" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.5"/>
    <path d="M86,39 L141,77 Q138,71 130,66 L90,36 Q86,33 82,36 L42,66 Q34,71 31,77 Z" fill="#d5e1ee"/>
    <g class="d window"><ellipse cx="51" cy="99" rx="21" ry="17" fill="#ffc35a" opacity="0.28"/><ellipse cx="121" cy="99" rx="21" ry="17" fill="#ffc35a" opacity="0.28"/></g>
    <rect x="40" y="88" width="22" height="22" fill="url(#cabin-light)" stroke="#4d2f1e" stroke-width="2.2"/><path d="M51,88 V110 M40,99 H62" stroke="#4d2f1e" stroke-width="1.6"/>
    <rect x="110" y="88" width="22" height="22" fill="url(#cabin-light)" stroke="#4d2f1e" stroke-width="2.2"/><path d="M121,88 V110 M110,99 H132" stroke="#4d2f1e" stroke-width="1.6"/>
    <path d="M38,111.5 Q51,106.5 64,111.5 Z M108,111.5 Q121,106.5 134,111.5 Z" fill="#f7fafd" stroke="#8ea4bd" stroke-width="0.9"/>
    <path d="M74,126 V90 Q86,80 98,90 V126 Z" fill="#a33a2e" stroke="#4d2f1e" stroke-width="1.8"/><path d="M82,86 V126 M90,86 V126" stroke="#7d2a20" stroke-width="1"/><circle cx="94" cy="109" r="1.6" fill="#e8b84a"/>
    <circle cx="86" cy="99" r="6" fill="none" stroke="#2f8f4e" stroke-width="3.6"/><circle cx="81.6" cy="96" r="1.2" fill="#ff5a4d"/><circle cx="91" cy="97" r="1.2" fill="#ff5a4d"/><circle cx="86" cy="105" r="1.2" fill="#ff5a4d"/>
    <g stroke="#174a2a" stroke-width="1.4" fill="#2a7a45"><rect x="175" y="112" width="7" height="14" fill="#6b4226" stroke="#3b2414"/>
      <path d="M178,82 Q188,102 201,112 Q190,118 178,114 Q166,118 155,112 Q168,102 178,82 Z"/><path d="M178,60 Q186,80 196,90 Q187,95 178,92 Q169,95 160,90 Q170,80 178,60 Z"/></g>
    <path d="M178,60 Q183,73 189,80 Q182,78 178,82 Q173,77 167,80 Q174,72 178,60 Z M156,111.5 Q163,107 167,101 Q168,110 173,113 Q164,117 156,111.5 Z M200,111.5 Q193,107 189,101 Q188,110 183,113 Q192,117 200,111.5 Z" fill="#f4f8fc"/>`);

const FOX_SVG = svgOf(130, 70, `
    <path d="M6,66 Q30,56 64,58 Q104,56 126,66 Z" fill="#dfe9f4"/>
    <g class="d breathe" style="transform-origin:66px 66px">
      <path d="M44,60 Q30,38 46,24 Q78,12 102,32 Q116,46 106,62 Z" fill="#d9752f" stroke="#7d3d14" stroke-width="1.6"/>
      <path d="M48,26 Q74,16 96,30" fill="none" stroke="#b55c20" stroke-width="1.3"/>
    </g>
    <path d="M108,46 Q124,58 106,66 Q74,72 48,64 Q36,60 40,54 Q62,60 82,54 Q98,48 100,38 Q106,38 108,46 Z" fill="#e08a3f" stroke="#7d3d14" stroke-width="1.6"/>
    <path d="M62,66.6 Q50,66 45,62.6 Q36,60 40,54 Q50,57.4 60,57.6 Q56,61 62,66.6 Z" fill="#fff6e6" stroke="#7d3d14" stroke-width="1.2"/>
    <path d="M21,33 L17,14 L33,25 Z M45,25 L55,9 L58,29 Z" fill="#d9752f" stroke="#7d3d14" stroke-width="1.5"/><path d="M22.6,29 L20.6,19.4 L28.6,25.6 Z M48.6,24 L53.6,15 L55,26 Z" fill="#3b2414"/>
    <path d="M18,38 Q20,22 39,21 Q58,22 59,38 Q56,52 37,58 Q22,54 18,38 Z" fill="#e08a3f" stroke="#7d3d14" stroke-width="1.5"/>
    <path d="M18.6,40 Q28,38 37,50 Q47,38 58.4,39 Q55,52 37,58 Q22,54 18.6,40 Z" fill="#fff6e6"/>
    <path d="M24,38.5 Q28,42.5 32,39.5 M44,39.5 Q48,42.5 52.4,38" fill="none" stroke="#2b1b12" stroke-width="1.7"/>
    <ellipse cx="36.6" cy="54.6" rx="3.4" ry="2.5" fill="#2b1b12"/>
    <g class="d dream" fill="none" stroke="#6f87a3" stroke-width="2"><path d="M66,12 h7 l-7,7 h7"/><path d="M78,3 h5 l-5,5 h5" stroke-width="1.6"/></g>`);

const FISHING_SVG = svgOf(176, 110, `
    <ellipse cx="140" cy="102" rx="28" ry="6.4" fill="#eaf1f8" stroke="#9fb6cd" stroke-width="1.2"/><ellipse cx="140" cy="102" rx="20" ry="4.2" fill="#2c5f86" stroke="#1d4362" stroke-width="1"/>
    <ellipse class="d ripple" cx="140" cy="102" rx="9" ry="2" fill="none" stroke="#a8d0ea" stroke-width="1"/>
    <rect x="32" y="84" width="36" height="23" rx="1.5" fill="#a8734a" stroke="#5b3b28" stroke-width="1.5"/><path d="M32,91.5 H68 M32,99 H68" stroke="#5b3b28" stroke-width="1.1"/>
    <path d="M58,83 L80,86 L82,101" stroke="#4d545e" stroke-width="9" fill="none"/><path d="M77,101 Q84,97 92,102 L92,107 L77,107 Z" fill="#6b4226" stroke="#3b2414" stroke-width="1.2"/>
    <path d="M34,87 Q32,58 46,52 Q62,52 67,66 L68,87 Z" fill="#7d8590" stroke="#4d545e" stroke-width="1.5"/>
    <g class="d fish" style="transform-origin:54px 66px">
      <path d="M74,73 L128,38" stroke="#8a5a3c" stroke-width="2.4" fill="none"/><path d="M128,38 Q139,60 140,98" stroke="#7c8ea2" stroke-width="0.9" fill="none"/>
      <circle cx="140" cy="97" r="2.9" fill="#fff6e6" stroke="#7d1f19" stroke-width="0.7"/><path d="M137.1,97 A2.9,2.9 0 0 1 142.9,97 Z" fill="#c8372d"/>
      <path d="M52,64 L72,73" stroke="#8d95a0" stroke-width="8" fill="none"/><circle cx="75" cy="73.4" r="4.2" fill="#c8372d" stroke="#7d1f19" stroke-width="0.9"/>
    </g>
    <path d="M37,42 Q36,62 46,75 Q53,82 60,74 Q68,60 67,42 Z" fill="#f1eee6" stroke="#9a958c" stroke-width="1.4"/><path d="M46,56 Q50,65 48,72 M55,58 L54,74 M62,54 Q59,64 60,69" stroke="#c9c4b8" stroke-width="1.1" fill="none"/>
    <circle cx="56" cy="46" r="4.6" fill="#e8a595" stroke="#b9786b" stroke-width="0.9"/>
    <path d="M34,44 C33,28 40,18 50,13 C40,8 26,10 18,24 C30,12 12,18 20,20 C34,8 62,10 70,44 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1.5"/>
    <path d="M34,44 Q52,38 70,44" fill="none" stroke="#fff6e6" stroke-width="4.4"/><circle cx="18" cy="23" r="3.8" fill="#fff6e6" stroke="#c9c4b8" stroke-width="0.7"/>
    <defs><radialGradient id="lamp-light"><stop offset="0.3" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffc35a" stop-opacity="0"/></radialGradient></defs>
    <circle class="d lamp" cx="15" cy="93" r="24" fill="url(#lamp-light)"/>
    <path d="M9,84 Q15,72 21,84" fill="none" stroke="#3a3f47" stroke-width="1.5"/><rect x="8" y="84" width="14" height="20" rx="2" fill="#ffe9a8" stroke="#3a3f47" stroke-width="1.8"/><path d="M15,100 C11,96 13,92 15,88 C17,92 19,96 15,100 Z" fill="#ff8a2a"/><path d="M6,84 H24 M6,105 H24" stroke="#3a3f47" stroke-width="2.6"/>
    <path d="M96,92 L99,107 L115,107 L118,92 Z" fill="#8d9aa8" stroke="#4d5f6e" stroke-width="1.4"/><path d="M102,93 Q100,80 106,76 Q111,81 108,93 Z M106,77 L101,71 L111,71 Z" fill="#6fa3c4" stroke="#33617f" stroke-width="1.1"/><ellipse cx="107" cy="92" rx="11" ry="2.4" fill="#5f6f7e" stroke="#4d5f6e" stroke-width="1"/>`);

// What can move in on the settled snow. size: height compared with the snowman.
const SCENES = {
  snowman: { svg: SNOWMAN_SVG, size: 1 },
  igloo: { svg: IGLOO_SVG, size: 1.25 },
  penguins: { svg: PENGUINS_SVG, size: 1.05 },
  polar_bears: { svg: BEARS_SVG, size: 1.15 },
  tree: { svg: TREE_SVG, size: 1.55 },
  cabin: { svg: CABIN_SVG, size: 1.45 },
  fox: { svg: FOX_SVG, size: 0.62 },
  ice_fishing: { svg: FISHING_SVG, size: 1.15 },
};

const SNOW_TICK_MS = 1000;
// Small looping details. Their CSS animations are paused and stepped by the snow clock: a running one would make the
// browser draw at the full 60 fps.
const DETAILS = ".d";
const DETAIL_STEP_MS = 190; // about 5 steps per second; each step repaints their SVG
const BLUR_VAR = "--ha-card-backdrop-filter";
const UNFROST_MS = [1000, 5000, 30000];
const CLEAR_MS = 1200;
const SHOVEL_MIN_VH = 1.5;
const SNOW_HEIGHT_VAR = "--christmas-snow-height";

const SHOVEL_SVG = `
  <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <g transform="rotate(35 24 24)">
      <path d="M20,4 H28 M24,4 V28" fill="none" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M16,28 H32 L30,42 Q24,46 18,42 Z" fill="#8fa3b3" stroke="#4d5f6e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M18,31 H30" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    </g>
  </svg>`;

// All CSS lives in the shadow root of the body-level host, so nothing leaks into the dashboard.
const SNOW_CSS = `
  .snow { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; overflow: hidden;
          pointer-events: none; z-index: 2147483645; }
  canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
  .d { animation-play-state: paused !important; }

  .bank { position: absolute; left: 0; bottom: 0; width: 100%; will-change: transform; }
  .bank svg { display: block; width: 100%; height: 100%; }
  /* The glints sit on their own layer, so their twinkle does not repaint the blurred drifts. */
  .bank .glints { position: absolute; top: 0; left: 0; will-change: transform; }
  .bank.clearing { opacity: 0; transition: transform ${CLEAR_MS}ms cubic-bezier(0.55, 0, 0.8, 0.45), opacity ${CLEAR_MS}ms ease-in; }
  /* Once the bank is full, two random scenes glide in, one from each side, and settle on the snow. They are part of
     the snow: the shovel clears them with the bank, and others move in next time. */
  .scene { position: absolute; transform-origin: 50% 100%; filter: drop-shadow(0 0 8px rgba(255, 245, 220, 0.45)); }
  .scene svg { display: block; height: 100%; width: auto; overflow: visible; }
  .scene.left { animation: move-in-left 7s cubic-bezier(.25, .6, .3, 1) both; }
  .scene.right { animation: move-in-right 8s cubic-bezier(.25, .6, .3, 1) 1.5s both; }
  .scene.clearing { animation: none; transform: translateY(60%) scale(0.9, 0.4); opacity: 0;
                    transition: transform ${CLEAR_MS}ms cubic-bezier(0.55, 0, 0.8, 0.45), opacity ${CLEAR_MS}ms ease-in; }
  .flames { animation: flicker 0.9s ease-in-out infinite alternate; }
  .ember-glow { animation: ember 1.3s ease-in-out infinite alternate; }
  .warm-arm { animation: warm 3.5s ease-in-out infinite alternate; }
  .spark { animation: spark 2.4s ease-out infinite; }
  .s2 { animation-delay: 1.2s; }
  .scarf-end { animation: flutter 2.8s ease-in-out infinite alternate; }
  .waddle { animation: waddle 1.7s ease-in-out infinite alternate; }
  .nod { animation: nod 4.2s ease-in-out infinite alternate; }
  .breathe { animation: breathe 2.6s ease-in-out infinite alternate; }
  .dream { animation: dream 5.2s ease-in-out infinite; }
  .window { animation: ember 1.9s ease-in-out infinite alternate; }
  .star-glow, .lamp { animation: bulb 1.9s ease-in-out infinite alternate; }
  .bulb { animation: bulb 1.5s ease-in-out infinite alternate; }
  .puff { transform-origin: 128px 20px; animation: puff 5.1s linear infinite; }
  .fish { animation: fish 2.8s ease-in-out infinite alternate; }
  .ripple { transform-origin: 140px 102px; animation: ripple 2.8s ease-out infinite; }
  @keyframes waddle { from { transform: rotate(-3.5deg); } to { transform: rotate(3.5deg); } }
  @keyframes nod { 0%, 30% { transform: rotate(-3deg); } 70%, 100% { transform: rotate(4deg); } }
  @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.01, 1.05); } }
  @keyframes dream { 0% { transform: translate(-3px, 5px); opacity: 0; } 40%, 60% { opacity: 1; } 100% { transform: translate(4px, -5px); opacity: 0; } }
  @keyframes bulb { from { opacity: 0.35; } to { opacity: 1; } }
  @keyframes puff { 0% { transform: translate(0, 0) scale(0.5); opacity: 0; } 15% { opacity: 0.75; }
                    100% { transform: translate(20px, -38px) scale(1.7); opacity: 0; } }
  @keyframes fish { from { transform: rotate(0deg); } to { transform: rotate(-2.5deg); } }
  @keyframes ripple { from { transform: scale(0.4); opacity: 1; } to { transform: scale(1.9); opacity: 0; } }
  @keyframes flicker { 0% { transform: scale(1, 1) skewX(0); } 50% { transform: scale(0.94, 1.08) skewX(-3deg); }
                       100% { transform: scale(1.05, 0.93) skewX(3deg); } }
  @keyframes ember { from { opacity: 0.25; } to { opacity: 0.55; } }
  @keyframes warm { from { transform: rotate(0deg); } to { transform: rotate(-5deg); } }
  @keyframes spark { 0% { transform: translate(0, 0); opacity: 0; } 15% { opacity: 1; }
                     100% { transform: translate(4px, -22px); opacity: 0; } }
  /* They glide in along the snow surface with a gentle bump, then settle. */
  @keyframes move-in-left  { 0% { transform: translateX(-110vw) rotate(-3deg); opacity: 1; }
                             80% { transform: translateX(1.5vw) rotate(1.5deg); opacity: 1; }
                             100% { transform: translateX(0) rotate(0); opacity: 1; } }
  @keyframes move-in-right { 0% { transform: translateX(110vw) rotate(3deg); opacity: 1; }
                             80% { transform: translateX(-1.5vw) rotate(-1.5deg); opacity: 1; }
                             100% { transform: translateX(0) rotate(0); opacity: 1; } }
  @keyframes flutter { from { transform: rotate(-4deg); } to { transform: rotate(6deg); } }
  .glint { animation: glint 3.2s ease-in-out infinite alternate; }
  @keyframes glint { from { opacity: 0.15; } to { opacity: 0.95; } }

  button { position: fixed; width: 52px; height: 52px; border-radius: 50%; padding: 0; margin: 0;
           display: none; align-items: center; justify-content: center;
           background: rgba(255, 255, 255, 0.85); border: 2px solid rgba(77, 95, 110, 0.6);
           box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3); cursor: pointer;
           z-index: 2147483647; pointer-events: auto; touch-action: manipulation; }
`;


// A smooth wavy line across the width (Catmull-Rom through random points, as cubic beziers).
// Returns the path data of the top edge and the local minima (valleys, i.e. the largest y values).
function wave(width, baseY, amp) {
  const pts = [];
  let x = -rand(40, 120);
  do {
    pts.push([x, baseY + rand(-amp, amp)]);
    x += rand(150, 300);
  } while (pts[pts.length - 1][0] < width + 100);
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)}`
      + ` ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
  }
  const valleys = pts.filter((p, i) => i > 0 && i < pts.length - 1 && p[1] >= pts[i - 1][1] && p[1] >= pts[i + 1][1]);
  return { d, last: pts[pts.length - 1], first: pts[0], valleys };
}

let bankSeq = 0;

// The snow bank: 3 layered drifts (back to front), each with a soft shadow along its crest, a bright top,
// blue-grey shading in the hollows and towards the bottom, plus a few glints. Opaque, random per load.
function bankSvg(W, H) {
  const id = `b${++bankSeq}`;
  const layers = [
    { y: 0.13, amp: 0.1, top: "#f4f8fc", mid: "#dbe6f1", bot: "#c3d3e4", hollow: "rgba(150,178,208,0.55)" },
    { y: 0.33, amp: 0.15, top: "#ffffff", mid: "#e9f0f8", bot: "#c9d8e8", hollow: "rgba(160,188,216,0.55)" },
    { y: 0.58, amp: 0.14, top: "#ffffff", mid: "#eef4fa", bot: "#cddbea", hollow: "rgba(165,192,220,0.5)" },
  ];
  const defs = [`<filter id="${id}s" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>`];
  let body = "", glints = "";
  layers.forEach((l, n) => {
    const w = wave(W, l.y * H, l.amp * H);
    const area = `${w.d} L${f1(w.last[0])},${H + 10} L${f1(w.first[0])},${H + 10} Z`;
    defs.push(
      `<linearGradient id="${id}g${n}" x1="0" y1="0" x2="0" y2="1">`
      + `<stop offset="0" stop-color="${l.top}"/><stop offset="0.35" stop-color="${l.mid}"/><stop offset="1" stop-color="${l.bot}"/></linearGradient>`,
      `<clipPath id="${id}c${n}"><path d="${area}"/></clipPath>`,
    );
    let hollows = "";
    w.valleys.forEach((v, i) => {
      defs.push(`<radialGradient id="${id}h${n}_${i}"><stop offset="0" stop-color="${l.hollow}"/><stop offset="1" stop-color="${l.hollow.replace(/[\d.]+\)$/, "0)")}"/></radialGradient>`);
      hollows += `<ellipse cx="${f1(v[0])}" cy="${f1(v[1] + 0.04 * H)}" rx="${f1(rand(110, 200))}" ry="${f1(0.13 * H)}" fill="url(#${id}h${n}_${i})"/>`;
    });
    // soft shadow above the crest (also separates the bank from a light background), then the drift itself
    body += `<path d="${area}" fill="rgba(55,75,105,0.45)" transform="translate(0,-2.5)" filter="url(#${id}s)"/>`
      + `<path d="${area}" fill="url(#${id}g${n})"/>`
      + `<g clip-path="url(#${id}c${n})">${hollows}<path d="${w.d}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2"/></g>`;
    if (n > 0) {
      for (let i = 0; i < 8; i++) {
        const gx = rand(20, W - 20), gy = (l.y + l.amp + rand(0.04, 0.22)) * H;
        glints += `<circle class="d glint" cx="${f1(gx)}" cy="${f1(gy)}" r="${f1(rand(1.1, 2))}" fill="#fff" style="animation-delay:${f1(-rand(0, 3))}s;animation-duration:${f1(rand(2.4, 4.6))}s"/>`;
      }
    }
  });
  const svg = (cls, inner) => `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  return svg("drifts", `<defs>${defs.join("")}</defs>${body}`) + svg("glints", glints);
}

// One flake: a soft white dot with a faint blue-grey rim (visible on light cards), drawn once and then only moved.
function makeFlake() {
  const s = rand(2, 7);
  const pad = 4;
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = Math.ceil(s + pad * 2);
  const g = sprite.getContext("2d");
  const c = sprite.width / 2;
  if (Math.random() < 0.35) g.filter = "blur(1px)";
  g.shadowColor = "rgba(95, 120, 155, 0.6)";
  g.shadowBlur = 2.5;
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(c, c, s / 2, 0, Math.PI * 2);
  g.fill();
  return {
    sprite, x: Math.random(), y: Math.random(), opacity: rand(0.5, 0.95),
    fallSec: Math.max(12, 30 - s * 2.2 + rand(-3, 6)),
    swayPx: rand(8, 32), swayRate: Math.PI / rand(3, 6.5), phase: rand(0, 6),
  };
}

class ChristmasCard extends HTMLElement {
  setConfig(config) {
    for (const key of Object.keys(config)) {
      if (key !== "type" && !KNOWN.includes(key)) {
        throw new Error(`Unknown option '${key}'. Use: ${KNOWN.join(", ")}`);
      }
    }
    this._config = config;
    this._build();
  }

  set hass(hass) {
    this._hass = hass;
    for (const child of this._children || []) child.hass = hass;
  }

  getCardSize() { return 0; }

  connectedCallback() {
    if (!this._config) return;
    this._mountSnow();
    this._unfrost();
  }

  disconnectedCallback() {
    this._unmountSnow();
    this._refrost();
  }

  async _build() {
    const build = (this._buildId = (this._buildId || 0) + 1);
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this.shadowRoot.replaceChildren();
    this._children = [];
    this._unmountSnow();
    this._refrost();
    if (this.isConnected) {
      this._mountSnow();
      this._unfrost();
    }

    const parts = Object.entries(PARTS).filter(([key]) => this._config[key] !== false);
    const tags = [...new Set(parts.map(([, part]) => part.tag))];
    const loaded = await Promise.all(tags.map((tag) => Promise.race([
      customElements.whenDefined(tag).then(() => true),
      new Promise((resolve) => setTimeout(() => resolve(false), DEFINE_TIMEOUT_MS)),
    ])));
    // A newer setConfig started its own build while we were waiting.
    if (build !== this._buildId) return;
    const ready = Object.fromEntries(tags.map((tag, i) => [tag, loaded[i]]));

    for (const [key, part] of parts) {
      const opts = this._config[key];
      if (!ready[part.tag]) {
        console.warn(`christmas-card: '${part.tag}' is not loaded, skipping '${key}'. Add it as a dashboard resource.`);
        continue;
      }
      const child = document.createElement(part.tag);
      const own = typeof opts === "object" && opts !== null ? opts : {};
      try {
        child.setConfig({ type: `custom:${part.tag}`, ...part.defaults, ...own });
      } catch (err) {
        console.error(`christmas-card: invalid options for '${key}':`, err);
        continue;
      }
      if (this._hass) child.hass = this._hass;
      this._children.push(child);
      this.shadowRoot.appendChild(child);
    }
  }

  // Frosted-glass themes blur the backdrop of every card again for each drawn frame, which multiplies the cost of any
  // motion. So the card blur is off in this view for as long as the card is on it. The theme sets its variable on
  // the view container; overriding it on hui-view just below covers the cards. Cards with a blur of their own get a
  // stylesheet, and are looked up a few times because cards load late.
  _unfrost() {
    if (this._config.frosted_cards === true || this._view) return;
    let node = this;
    while (node && node.localName !== "hui-view") node = node.assignedSlot || node.parentNode || node.host;
    if (!node) return;
    this._view = node;
    node.style.setProperty(BLUR_VAR, "none");
    this._unfrostSheet = new CSSStyleSheet();
    this._unfrostSheet.replaceSync("ha-card { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }");
    this._unfrostRoots = new Set();
    const sweep = (root) => {
      for (const el of root.querySelectorAll("*")) {
        if (el.localName === "ha-card" && !this._unfrostRoots.has(el.getRootNode())
            && !["", "none"].includes(getComputedStyle(el).backdropFilter || "")) {
          const owner = el.getRootNode();
          owner.adoptedStyleSheets = [...owner.adoptedStyleSheets, this._unfrostSheet];
          this._unfrostRoots.add(owner);
        }
        if (el.shadowRoot) sweep(el.shadowRoot);
      }
    };
    this._unfrostTimers = UNFROST_MS.map((ms) => setTimeout(() => sweep(node.shadowRoot || node), ms));
  }

  _refrost() {
    if (!this._view) return;
    this._unfrostTimers.forEach(clearTimeout);
    this._view.style.removeProperty(BLUR_VAR);
    for (const root of this._unfrostRoots) {
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((sheet) => sheet !== this._unfrostSheet);
    }
    this._view = this._unfrostRoots = this._unfrostSheet = null;
  }

  // The snow (flakes, bank, shovel) lives on a host on document.body with its own shadow root, so no dashboard
  // stacking context can put it above the figures. Only one christmas-card owns the snow at a time: a newer
  // one takes over and the previous owner removes its host.
  _mountSnow() {
    if (this._snowHost || this._config?.snow === false) return;
    const prev = ChristmasCard._snowOwner;
    if (prev && prev !== this) prev._unmountSnow();
    ChristmasCard._snowOwner = this;

    const o = { ...SNOW_DEFAULTS, ...(typeof this._config.snow === "object" && this._config.snow ? this._config.snow : {}) };
    const flakes = Math.max(0, Math.min(400, Math.round(Number(o.flakes) || 0)));
    const fps = Math.max(1, Math.min(60, Number(o.fps) || SNOW_DEFAULTS.fps));
    this._maxVh = Math.max(1, Number(o.max_height) || SNOW_DEFAULTS.max_height);
    this._buildMs = Math.max(0.01, Number(o.build_minutes) || SNOW_DEFAULTS.build_minutes) * 60000;
    // The start time survives a rebuild or reconnect, so the bank does not shrink when HA re-renders the card.
    window.__christmasSnowStart = window.__christmasSnowStart || Date.now();

    const shovelCfg = this._config.shovel;
    const pos = typeof shovelCfg === "object" && shovelCfg ? shovelCfg : {};
    const bankH = Math.round((this._maxVh / 100) * window.innerHeight);
    const host = document.createElement("div");
    host.setAttribute("data-christmas-snow", "");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${SNOW_CSS}</style>
      <div class="snow" aria-hidden="true">
        <canvas></canvas>
        <div class="bank" style="height:${this._maxVh}vh;transform:translateY(100%)">${bankSvg(window.innerWidth, bankH)}</div>
        <div class="scenes"></div>
      </div>
      ${shovelCfg === false ? "" : `<button type="button" title="Clear the snow" aria-label="Clear the snow"
        style="bottom:${pos.bottom ?? 16}px;right:${pos.right ?? 56}px">${SHOVEL_SVG}</button>`}`;
    document.body.appendChild(host);
    this._snowHost = host;
    this._bank = root.querySelector(".bank");
    this._scenes = root.querySelector(".scenes");
    this._scenePool = (o.scenes || Object.keys(SCENES)).filter((name) => SCENES[name]);
    this._shovel = root.querySelector("button");
    this._shovel?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this._clearSnow();
    });
    this._clearing = false;
    this._details = [...root.querySelectorAll(DETAILS)];
    this._snowTick();
    this._snowTimer = setInterval(() => this._snowTick(), SNOW_TICK_MS);
    this._canvas = root.querySelector("canvas");
    this._flakes = Array.from({ length: flakes }, makeFlake);
    this._frameAt = performance.now();
    this._detailsAt = 0;
    this._frame();
    this._frameTimer = setInterval(() => this._frame(), 1000 / fps);
  }

  // One step of the slow clock: move the flakes and step the paused detail animations.
  _frame() {
    if (document.hidden || !this._canvas) return;
    const now = performance.now();
    const dt = Math.min(1, (now - this._frameAt) / 1000); // no jump after the tab was hidden
    this._frameAt = now;
    const cv = this._canvas;
    const W = window.innerWidth, H = window.innerHeight;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d");
    g.clearRect(0, 0, W, H);
    for (const f of this._flakes) {
      f.y += dt / f.fallSec;
      if (f.y >= 1) { f.y %= 1; f.x = Math.random(); }
      g.globalAlpha = f.opacity;
      g.drawImage(f.sprite, f.x * W + Math.sin((now / 1000) * f.swayRate + f.phase) * f.swayPx, (f.y * 1.16 - 0.08) * H);
    }
    if (now - this._detailsAt < DETAIL_STEP_MS) return;
    this._detailsAt = now;
    for (const el of this._details) for (const anim of el.getAnimations()) anim.currentTime = now;
  }

  _unmountSnow() {
    clearInterval(this._snowTimer);
    clearInterval(this._frameTimer);
    clearTimeout(this._clearTimer);
    this._snowTimer = this._clearTimer = this._frameTimer = null;
    if (this._snowHost) {
      this._snowHost.remove();
      this._snowHost = this._bank = this._scenes = this._shovel = this._canvas = this._flakes = this._details = null;
      if (ChristmasCard._snowOwner === this) {
        ChristmasCard._snowOwner = null;
        document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, "0px");
      }
    } else if (this._config?.snow === false && !ChristmasCard._snowOwner) {
      document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, "0px");
    }
  }

  // The bank grows by a fraction of a pixel per tick, so it needs no transition (that would draw at 60 fps).
  _snowTick() {
    if (!this._bank) return;
    const p = this._clearing ? 0 : Math.min(1, (Date.now() - window.__christmasSnowStart) / this._buildMs);
    const vh = p * this._maxVh;
    this._bank.style.transform = `translateY(${f1((1 - p) * 100)}%)`;
    document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, `${f1((vh / 100) * window.innerHeight)}px`);
    if (this._shovel) this._shovel.style.display = !this._clearing && vh >= SHOVEL_MIN_VH ? "flex" : "none";
    // Once the bank is full; they stay until the shovel clears them.
    if (!this._clearing && p >= 1 && this._scenePool.length && !this._scenes.firstChild) this._moveIn();
  }

  // Two random scenes, one in each half (one only on a portrait screen), clear of the shovel in the right corner.
  // The ones from last time sit out, as long as there are enough others.
  _moveIn() {
    const W = window.innerWidth, H = window.innerHeight;
    const slots = W < H ? [["left", 4, 86]] : [["left", 3, 46], ["right", 49, 91]];
    const fresh = this._scenePool.filter((name) => !ChristmasCard._lastScenes.includes(name));
    const pool = fresh.length >= slots.length ? fresh : [...this._scenePool];
    const picked = [];
    for (const [side, from, to] of slots) {
      if (!pool.length) break;
      const name = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      const { svg, size } = SCENES[name];
      const [vw, vh] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
      const height = Math.min(28, Math.max(12, this._maxVh * 2.2)) * size;
      const width = ((height * vw) / vh) * (H / W); // in % of the screen width
      const el = document.createElement("div");
      el.className = `scene ${side}`;
      el.dataset.scene = name;
      el.style.cssText = `height:${f1(height)}vh;bottom:${f1(this._maxVh * 0.72)}vh;left:${f1(rand(from, Math.max(from, to - width)))}%`;
      el.innerHTML = svg;
      this._scenes.appendChild(el);
      picked.push(name);
    }
    if (picked.length) ChristmasCard._lastScenes = picked;
    this._details = [...this._snowHost.shadowRoot.querySelectorAll(DETAILS)];
  }

  // The bank sinks and fades, then starts growing again from nothing. The flakes keep falling.
  _clearSnow() {
    if (!this._bank || this._clearing) return;
    this._clearing = true;
    this._bank.classList.add("clearing");
    for (const el of this._scenes.children) el.classList.add("clearing");
    this._snowTick();
    this._clearTimer = setTimeout(() => {
      window.__christmasSnowStart = Date.now();
      this._clearing = false;
      this._bank?.classList.remove("clearing");
      if (this._scenes) {
        this._scenes.replaceChildren();
        this._details = [...this._snowHost.shadowRoot.querySelectorAll(DETAILS)];
      }
      this._snowTick();
    }, CLEAR_MS);
  }
}

ChristmasCard._lastScenes = [];

if (!customElements.get("christmas-card")) {
  customElements.define("christmas-card", ChristmasCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "christmas-card",
    name: "Christmas",
    description: "The complete Christmas theme in one card: figures, snow and Santa's sleigh",
  });
}
