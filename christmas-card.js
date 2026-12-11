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
const SNOW_DEFAULTS = { flakes: 45, max_height: 10, build_minutes: 30 };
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
    const host = document.createElement("div");
    host.setAttribute("data-christmas-snow", "");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${SNOW_CSS}</style>
      <div class="snow" aria-hidden="true">
        ${Array.from({ length: flakes }, flakeHtml).join("")}
        <div class="bank" style="height:${this._maxVh}vh;transform:translateY(100%)">${bankSvg(window.innerWidth, bankH)}</div>
      </div>
      ${shovelCfg === false ? "" : `<button type="button" title="Clear the snow" aria-label="Clear the snow"
        style="bottom:${pos.bottom ?? 16}px;right:${pos.right ?? 56}px">${SHOVEL_SVG}</button>`}`;
    document.body.appendChild(host);
    this._snowHost = host;
    this._bank = root.querySelector(".bank");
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
      this._snowHost = this._bank = this._shovel = null;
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
  }

  // The bank sinks and fades, then starts growing again from nothing. The flakes keep falling.
  _clearSnow() {
    if (!this._bank || this._clearing) return;
    this._clearing = true;
    this._bank.classList.add("clearing");
    this._snowTick();
    this._clearTimer = setTimeout(() => {
      window.__christmasSnowStart = Date.now();
      this._clearing = false;
      this._bank?.classList.remove("clearing");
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
