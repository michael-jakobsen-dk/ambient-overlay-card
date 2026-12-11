// christmas-card: the complete Christmas theme from a single card.
// Draws its own snow (falling flakes, a growing snow bank and a shovel) and runs christmas-figures-card plus two
// ambient-overlay-card effects (Santa's sleigh, night sky). Those cards must be loaded as resources too.
// Companion to ambient-overlay-card by misterm2310 (https://github.com/misterm2310/ambient-overlay-card).
//
// Every part is on by default. Per part: `false` turns it off, an object overrides its options.
//   type: custom:christmas-card
//   figures: { min_interval: 180, figures: [reindeer, elf, snowman] }
//   snow: { flakes: 60, max_height: 12, build_minutes: 20 }
//   santa: false
//   shovel: false            (hide the snow shovel; or { bottom: 16, right: 56 } in px to move it)
const PARTS = {
  figures: {
    tag: "christmas-figures-card",
    defaults: {},
  },
  santa: {
    tag: "ambient-overlay-card",
    defaults: { event: "santa", count_preset: "low", opacity_preset: "medium" },
  },
  night_sky: {
    tag: "ambient-overlay-card",
    defaults: { event: "night_sky", count_preset: "low", opacity_preset: "low" },
  },
};
const KNOWN = [...Object.keys(PARTS), "snow", "shovel"];

// How long to wait for a part's card to be registered before giving up on it.
const DEFINE_TIMEOUT_MS = 15000;

// Own snow. Defaults: 45 flakes, a bank that grows to 10 vh over 30 minutes.
const SNOW_DEFAULTS = { flakes: 45, max_height: 10, build_minutes: 30, snowman: true, igloo: true };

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

    <ellipse class="ember-glow" cx="180" cy="106" rx="26" ry="5" fill="#ffb347" opacity="0.35"/>
    <ellipse cx="168" cy="107" rx="3.2" ry="2.2" fill="#8d96a0"/><ellipse cx="192" cy="107" rx="3.2" ry="2.2" fill="#8d96a0"/>
    <ellipse cx="174" cy="108" rx="3" ry="2" fill="#a3abb4"/><ellipse cx="186" cy="108" rx="3" ry="2" fill="#a3abb4"/>
    <path d="M170,107 L190,100 M170,100 L190,107" stroke="#6b4226" stroke-width="4"/>
    <g class="flames" style="transform-origin:180px 104px">
      <path d="M180,104 C170,97 173,88 179,77 C181,86 192,92 180,104 Z" fill="#ff7a1a"/>
      <path d="M180,104 C175,99 177,92 180,86 C183,92 186,98 180,104 Z" fill="#ffd34d"/>
    </g>
    <circle class="spark s1" cx="178" cy="80" r="1" fill="#ffd34d"/>
    <circle class="spark s2" cx="183" cy="84" r="0.8" fill="#ffb347"/>

    <rect x="138" y="97" width="18" height="11" rx="2" fill="#e6eef6" stroke="#8ea4bd" stroke-width="1"/>
    <path d="M150,97 L161,98 L162,106" stroke="#5b3b28" stroke-width="6" fill="none"/>
    <path d="M159,107 L166,107" stroke="#3d2a1e" stroke-width="5"/>
    <path d="M139,98 Q137,79 148,72 Q158,79 157,98 Z" fill="#8a5a3c" stroke="#5b3b28" stroke-width="1.2"/>
    <path d="M139.5,97 L156.5,97" stroke="#f1e6d0" stroke-width="4"/>
    <path d="M147,74 L147,97" stroke="#6e4630" stroke-width="1" opacity="0.6"/>
    <g class="warm-arm" style="transform-origin:152px 81px">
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

// Once the bank is full, a snowman glides in from the left and the igloo scene from the right, and they settle on
// the snow. They are part of the snow: the shovel clears them with the bank, and they move in again next time.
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
    <g class="scarf-end" style="transform-origin:52px 53px">
      <path d="M51,53 L56,72 L48,72 L46,57 Z" fill="#c8372d" stroke="#7d1f19" stroke-width="1.2"/>
      <path d="M50.5,62 L53.5,64 M49.6,67 L52.8,69" stroke="#fff6e6" stroke-width="1.4"/>
    </g>
    <ellipse cx="45" cy="23" rx="16" ry="3.2" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
    <path d="M34.5,23 L35.5,7 L54.5,7 L55.5,23 Z" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
    <path d="M34.8,18.5 L55.2,18.5" stroke="#c8372d" stroke-width="3.4"/>
    <path d="M53,17 l3,-4 l2,4 Z" fill="#2f8f4e"/><circle cx="54.4" cy="18" r="1.6" fill="#c8372d"/>
  </svg>`;
const SNOW_TICK_MS = 1000;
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
  .f { position: absolute; top: 0; left: var(--x); width: var(--s); height: var(--s);
       animation: fall var(--d) linear var(--dl) infinite; will-change: transform; }
  .f i { display: block; width: 100%; height: 100%; border-radius: 50%; background: #fff; opacity: var(--o);
         box-shadow: 0 0 2px 0.5px rgba(95, 120, 155, 0.6); animation: sway var(--sd) ease-in-out var(--sdl) infinite alternate; }
  .f.b i { filter: blur(1px); }
  @keyframes fall { from { transform: translateY(-8vh); } to { transform: translateY(108vh); } }
  @keyframes sway { from { transform: translateX(calc(var(--a) * -1)); } to { transform: translateX(var(--a)); } }

  .bank { position: absolute; left: 0; bottom: 0; width: 100%; will-change: transform;
          transition: transform ${SNOW_TICK_MS}ms linear, opacity ${SNOW_TICK_MS}ms linear; }
  .bank svg { display: block; width: 100%; height: 100%; }
  .bank.clearing { opacity: 0; transition: transform ${CLEAR_MS}ms cubic-bezier(0.55, 0, 0.8, 0.45), opacity ${CLEAR_MS}ms ease-in; }
  .igloo { position: absolute; transform-origin: 50% 100%; transform: translateX(110vw); opacity: 0;
           filter: drop-shadow(0 0 8px rgba(255, 245, 220, 0.4)); }
  .igloo svg { display: block; height: 100%; width: auto; overflow: visible; }
  .igloo.built { animation: move-in-right 8s cubic-bezier(.25, .6, .3, 1) 1.5s forwards; }
  .igloo.built .flames { animation: flicker 0.9s ease-in-out infinite alternate; }
  .igloo.built .ember-glow { animation: ember 1.3s ease-in-out infinite alternate; }
  .igloo.built .warm-arm { animation: warm 3.5s ease-in-out infinite alternate; }
  .igloo.built .spark { animation: spark 2.4s ease-out infinite; }
  .igloo.built .s2 { animation-delay: 1.2s; }
  .igloo.clearing { animation: none; transform: translateY(60%) scale(0.9, 0.4); opacity: 0;
                    transition: transform ${CLEAR_MS}ms cubic-bezier(0.55, 0, 0.8, 0.45), opacity ${CLEAR_MS}ms ease-in; }
  @keyframes flicker { 0% { transform: scale(1, 1) skewX(0); } 50% { transform: scale(0.94, 1.08) skewX(-3deg); }
                       100% { transform: scale(1.05, 0.93) skewX(3deg); } }
  @keyframes ember { from { opacity: 0.25; } to { opacity: 0.5; } }
  @keyframes warm { from { transform: rotate(0deg); } to { transform: rotate(-5deg); } }
  @keyframes spark { 0% { transform: translate(0, 0); opacity: 0; } 15% { opacity: 1; }
                     100% { transform: translate(4px, -22px); opacity: 0; } }
  .snowman { position: absolute; width: auto; transform-origin: 50% 100%; transform: translateX(-110vw); opacity: 0;
             filter: drop-shadow(0 0 10px rgba(255, 245, 220, 0.55)); }
  .snowman svg { display: block; height: 100%; width: auto; overflow: visible; }
  .snowman.built { animation: move-in-left 7s cubic-bezier(.25, .6, .3, 1) forwards; }
  .snowman.built .scarf-end { animation: flutter 2.8s ease-in-out 2.6s infinite alternate; }
  .snowman.clearing { animation: none; transform: translateY(60%) scale(0.9, 0.4); opacity: 0;
                      transition: transform ${CLEAR_MS}ms cubic-bezier(0.55, 0, 0.8, 0.45), opacity ${CLEAR_MS}ms ease-in; }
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

const rand = (min, max) => min + Math.random() * (max - min);
const f1 = (n) => n.toFixed(1);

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
  let body = "";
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
        body += `<circle class="glint" cx="${f1(gx)}" cy="${f1(gy)}" r="${f1(rand(1.1, 2))}" fill="#fff" style="animation-delay:${f1(-rand(0, 3))}s;animation-duration:${f1(rand(2.4, 4.6))}s"/>`;
      }
    }
  });
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs.join("")}</defs>${body}</svg>`;
}

function flakeHtml() {
  const s = rand(2, 7);
  const d = Math.max(12, 30 - s * 2.2 + rand(-3, 6));
  return `<div class="f${Math.random() < 0.35 ? " b" : ""}" style="--x:${f1(rand(0, 100))}%;--s:${f1(s)}px;--o:${f1(rand(0.5, 0.95))};`
    + `--d:${f1(d)}s;--dl:${f1(-rand(0, d))}s;--a:${f1(rand(8, 32))}px;--sd:${f1(rand(3, 6.5))}s;--sdl:${f1(-rand(0, 6))}s"><i></i></div>`;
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
    if (this._config) this._mountSnow();
  }

  disconnectedCallback() {
    this._unmountSnow();
  }

  async _build() {
    const build = (this._buildId = (this._buildId || 0) + 1);
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this.shadowRoot.replaceChildren();
    this._children = [];
    this._unmountSnow();
    if (this.isConnected) this._mountSnow();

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
        // The event of an ambient-overlay-card part is fixed; everything else can be overridden.
        child.setConfig({ type: `custom:${part.tag}`, ...part.defaults, ...own, ...(part.defaults.event && { event: part.defaults.event }) });
      } catch (err) {
        console.error(`christmas-card: invalid options for '${key}':`, err);
        continue;
      }
      if (this._hass) child.hass = this._hass;
      this._children.push(child);
      this.shadowRoot.appendChild(child);
    }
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
    this._maxVh = Math.max(1, Number(o.max_height) || SNOW_DEFAULTS.max_height);
    this._buildMs = Math.max(0.01, Number(o.build_minutes) || SNOW_DEFAULTS.build_minutes) * 60000;
    // The start time survives a rebuild or reconnect, so the bank does not shrink when HA re-renders the card.
    window.__christmasSnowStart = window.__christmasSnowStart || Date.now();

    const shovelCfg = this._config.shovel;
    const pos = typeof shovelCfg === "object" && shovelCfg ? shovelCfg : {};
    const bankH = Math.round((this._maxVh / 100) * window.innerHeight);
    // Snowman on the left, igloo scene in the middle-right, both clear of the shovel and the right screen edge.
    const snowmanVh = Math.min(28, Math.max(12, this._maxVh * 2.2));
    const snowmanLeft = 6 + Math.random() * 28;
    const iglooLeft = 46 + Math.random() * 8;
    const host = document.createElement("div");
    host.setAttribute("data-christmas-snow", "");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${SNOW_CSS}</style>
      <div class="snow" aria-hidden="true">
        ${Array.from({ length: flakes }, flakeHtml).join("")}
        <div class="bank" style="height:${this._maxVh}vh;transform:translateY(100%)">${bankSvg(window.innerWidth, bankH)}</div>
        ${o.igloo === false ? "" : `<div class="igloo" style="height:${f1(snowmanVh * 1.25)}vh;bottom:${f1(this._maxVh * 0.72)}vh;left:${f1(iglooLeft)}%">${IGLOO_SVG}</div>`}
        ${o.snowman === false ? "" : `<div class="snowman" style="height:${snowmanVh}vh;bottom:${f1(this._maxVh * 0.72)}vh;left:${f1(snowmanLeft)}%">${SNOWMAN_SVG}</div>`}
      </div>
      ${shovelCfg === false ? "" : `<button type="button" title="Clear the snow" aria-label="Clear the snow"
        style="bottom:${pos.bottom ?? 16}px;right:${pos.right ?? 56}px">${SHOVEL_SVG}</button>`}`;
    document.body.appendChild(host);
    this._snowHost = host;
    this._bank = root.querySelector(".bank");
    this._snowman = root.querySelector(".snowman");
    this._igloo = root.querySelector(".igloo");
    this._shovel = root.querySelector("button");
    this._shovel?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this._clearSnow();
    });
    this._clearing = false;
    this._snowTick();
    this._snowTimer = setInterval(() => this._snowTick(), SNOW_TICK_MS);
  }

  _unmountSnow() {
    clearInterval(this._snowTimer);
    clearTimeout(this._clearTimer);
    this._snowTimer = this._clearTimer = null;
    if (this._snowHost) {
      this._snowHost.remove();
      this._snowHost = this._bank = this._snowman = this._igloo = this._shovel = null;
      if (ChristmasCard._snowOwner === this) {
        ChristmasCard._snowOwner = null;
        document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, "0px");
      }
    } else if (this._config?.snow === false && !ChristmasCard._snowOwner) {
      document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, "0px");
    }
  }

  // Growth is a smooth transform transition between two ticks; the height variable follows the same curve.
  _snowTick() {
    if (!this._bank) return;
    const p = this._clearing ? 0 : Math.min(1, (Date.now() - window.__christmasSnowStart) / this._buildMs);
    const vh = p * this._maxVh;
    this._bank.style.transform = `translateY(${f1((1 - p) * 100)}%)`;
    document.documentElement.style.setProperty(SNOW_HEIGHT_VAR, `${f1((vh / 100) * window.innerHeight)}px`);
    if (this._shovel) this._shovel.style.display = !this._clearing && vh >= SHOVEL_MIN_VH ? "flex" : "none";
    // Built once the bank is full; stays until the shovel clears it.
    if (!this._clearing && p >= 1) for (const el of [this._snowman, this._igloo]) el?.classList.add("built");
  }

  // The bank sinks and fades, then starts growing again from nothing. The flakes keep falling.
  _clearSnow() {
    if (!this._bank || this._clearing) return;
    this._clearing = true;
    this._bank.classList.add("clearing");
    for (const el of [this._snowman, this._igloo]) if (el?.classList.contains("built")) el.classList.add("clearing");
    this._snowTick();
    this._clearTimer = setTimeout(() => {
      window.__christmasSnowStart = Date.now();
      this._clearing = false;
      this._bank?.classList.remove("clearing");
      for (const el of [this._snowman, this._igloo]) el?.classList.remove("built", "clearing");
      this._snowTick();
    }, CLEAR_MS);
  }
}

if (!customElements.get("christmas-card")) {
  customElements.define("christmas-card", ChristmasCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "christmas-card",
    name: "Christmas",
    description: "The complete Christmas theme in one card: figures, snow, Santa's sleigh and a night sky",
  });
}
