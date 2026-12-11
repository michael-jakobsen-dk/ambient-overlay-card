// christmas-card: the complete Christmas theme from a single card.
// Runs christmas-figures-card and three ambient-overlay-card effects (snow, Santa's sleigh, night sky)
// as one. Those cards must be loaded as resources too.
// Companion to ambient-overlay-card by misterm2310 (https://github.com/misterm2310/ambient-overlay-card).
//
// Every part is on by default. Per part: `false` turns it off, an object overrides its options.
//   type: custom:christmas-card
//   figures: { min_interval: 180, figures: [reindeer, elf, snowman] }
//   snow: { count_preset: "medium" }
//   santa: false
//   shovel: false            (hide the snow shovel; or { bottom: 16, right: 56 } in px to move it)
const PARTS = {
  figures: {
    tag: "christmas-figures-card",
    defaults: {},
  },
  snow: {
    tag: "ambient-overlay-card",
    defaults: { event: "snow", count_preset: "low", opacity_preset: "medium" },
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

// How long to wait for a part's card to be registered before giving up on it.
const DEFINE_TIMEOUT_MS = 15000;

// The snow part slowly builds a snow bank along the bottom (up to 18vh, level 0..100).
// The shovel button appears once there is some snow and clears it with one tap.
const SHOVEL_MIN_LEVEL = 5;
const SHOVEL_POLL_MS = 3000;
const SHOVEL_SVG = `
  <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <g transform="rotate(35 24 24)">
      <path d="M20,4 H28 M24,4 V28" fill="none" stroke="#6b4a2b" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M16,28 H32 L30,42 Q24,46 18,42 Z" fill="#8fa3b3" stroke="#4d5f6e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M18,31 H30" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    </g>
  </svg>`;

class ChristmasCard extends HTMLElement {
  setConfig(config) {
    for (const key of Object.keys(config)) {
      if (key !== "type" && key !== "shovel" && !PARTS[key]) {
        throw new Error(`Unknown option '${key}'. Use: ${[...Object.keys(PARTS), "shovel"].join(", ")}`);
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
    this._startShovel();
  }

  disconnectedCallback() {
    this._stopShovel();
  }

  async _build() {
    const build = (this._buildId = (this._buildId || 0) + 1);
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this.shadowRoot.replaceChildren();
    this._children = [];
    this._snowChild = null;
    this._stopShovel();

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
      if (key === "snow") this._snowChild = child;
    }
    if (this.isConnected) this._startShovel();
  }

  // The button lives on document.body, like the base card's own effect layers, so no dashboard
  // stacking context can put it under the snow bank (z-index 2147483646).
  _startShovel() {
    if (this._shovel || !this._snowChild || this._config?.shovel === false) return;
    const pos = typeof this._config.shovel === "object" && this._config.shovel ? this._config.shovel : {};
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = "Clear the snow";
    btn.setAttribute("aria-label", "Clear the snow");
    btn.innerHTML = SHOVEL_SVG;
    Object.assign(btn.style, {
      position: "fixed", bottom: `${pos.bottom ?? 16}px`, right: `${pos.right ?? 56}px`,
      width: "52px", height: "52px", borderRadius: "50%", padding: "0", margin: "0",
      display: "none", alignItems: "center", justifyContent: "center",
      background: "rgba(255,255,255,0.85)", border: "2px solid rgba(77,95,110,0.6)",
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)", cursor: "pointer",
      zIndex: "2147483647", pointerEvents: "auto", touchAction: "manipulation",
    });
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this._clearSnow();
    });
    document.body.appendChild(btn);
    this._shovel = btn;
    const update = () => {
      const level = this._snowChild?._snowLevel;
      btn.style.display = typeof level === "number" && level >= SHOVEL_MIN_LEVEL ? "flex" : "none";
    };
    update();
    this._shovelTimer = setInterval(update, SHOVEL_POLL_MS);
  }

  _stopShovel() {
    clearInterval(this._shovelTimer);
    this._shovelTimer = null;
    this._shovel?.remove();
    this._shovel = null;
  }

  // Uses ambient-overlay-card internals (_snowLevel, _render). The snow keeps falling and the bank
  // starts growing again from zero.
  _clearSnow() {
    const snow = this._snowChild;
    if (!snow || typeof snow._render !== "function") return;
    snow._snowLevel = 0;
    snow._render();
    if (this._shovel) this._shovel.style.display = "none";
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
