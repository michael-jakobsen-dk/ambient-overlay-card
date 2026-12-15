// christmas-figures-card: a large Christmas figure crosses the screen at random intervals.
// Calm companion to halloween-figures-card, same engine, softer defaults.
// Mounted on document.body; ground figures walk on the snow bank of christmas-card (--christmas-snow-height).
// Companion to ambient-overlay-card by misterm2310 (https://github.com/misterm2310/ambient-overlay-card).
// Options: min_interval s (240), max_interval s (540), size px (450, longest side, capped at 80vh),
//          speed_factor (0.35 = about a third of the speed of halloween-bats-card; each figure scales it by
//          its own speed, then by a random 0.7–1.4), opacity (0.95),
//          figures (list, default all but santa, who flies on his own schedule in christmas-card), first_delay s (optional, for testing),
//          present_size px (110, one parcel of the swarm), max_presents (6, swarm is 2..max).
const OUT = "#5a3d2e";
const CREAM = "#fff6e6";
const RED = "#c8372d";
const GREEN = "#2f8f4e";
const GOLD = "#e8b84a";
const SKIN = "#f4cda5";

// Gingerbread limbs are drawn twice (outline, then fill) so the cookie edge is clean where they meet the body.
const GB_FILL = "#c98a4b";
const GB_EDGE = "#7a4a22";
const gbLimb = (cls, ox, oy, d, width, icing) => ["edge", "fill"].map((layer) =>
  `<g class="${cls}" style="transform-origin:${ox}px ${oy}px"><path d="${d}" fill="none" stroke="${layer === "edge" ? GB_EDGE : GB_FILL}"
    stroke-width="${layer === "edge" ? width + 3 : width}" stroke-linecap="round"/>${layer === "fill" ? `<path d="${icing}" stroke="${CREAM}" stroke-width="2" fill="none"/>` : ""}</g>`).join("");

// Parcels for the swarm: box colour, edge colour, ribbon colour.
const PARCELS = [
  ["#c8372d", "#7d1f19", "#f3d27a"],
  ["#2f8f4e", "#1b5a31", "#c8372d"],
  ["#3b6ea8", "#23466f", "#f4f1ea"],
  ["#f3e3c3", "#a38a5d", "#c8372d"],
];
const parcelSvg = () => {
  const [box, edge, rib] = PARCELS[Math.floor(Math.random() * PARCELS.length)];
  const delay = (-Math.random() * 1.6).toFixed(2);
  return `
      <g class="skip" style="transform-origin:30px 54px;animation-delay:${delay}s">
        <rect x="9" y="26" width="42" height="28" rx="2" fill="${box}" stroke="${edge}" stroke-width="1.8"/>
        <rect x="6" y="20" width="48" height="10" rx="2" fill="${box}" stroke="${edge}" stroke-width="1.8"/>
        <rect x="26" y="20" width="8" height="34" fill="${rib}"/>
        <path d="M30,20 C20,6 10,12 18,18 Z M30,20 C40,6 50,12 42,18 Z" fill="${rib}" stroke="${edge}" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="30" cy="19" r="3.2" fill="${rib}" stroke="${edge}" stroke-width="1.2"/>
      </g>`;
};

// One flying reindeer, facing right. The lead one is Rudolph.
const flyingDeer = (x, delay, lead) => `
        <g transform="translate(${x},22)"><g class="gallop" style="transform-origin:26px 28px;animation-delay:${delay}s">
          <path d="M16,33 L9,42 L1,44 M36,33 L45,42 L53,42" stroke="#7d5232" stroke-width="3.4" fill="none"/>
          <path d="M11,25 Q4,23 4,17 Q10,18 13,23 Z" fill="${CREAM}" stroke="${OUT}" stroke-width="0.9"/>
          <ellipse cx="26" cy="28" rx="17" ry="8.5" fill="#a8734a" stroke="${OUT}" stroke-width="1.2"/>
          <ellipse cx="26" cy="33" rx="11" ry="3" fill="#e8d3b0" opacity="0.8"/>
          <path d="M14,32 L5,38 L-3,36 M38,32 L50,36 L57,32" stroke="#a8734a" stroke-width="3.8" fill="none"/>
          <path d="M34,23 L43,8 L51,12 L43,30 Z" fill="#a8734a" stroke="${OUT}" stroke-width="1.1"/>
          <g stroke="#8a6a3f" stroke-width="1.9" fill="none">
            <path d="M49,4 Q50,-4 54,-9 M50.5,-2 L55,-3 M52,-6 L57,-8"/><path d="M46,4 Q42,-3 44,-10 M43.4,-2 L38,-4 M43.4,-6 L39,-9"/>
          </g>
          <path d="M45,7 L39,2 L48,3 Z" fill="#7d5232" stroke="${OUT}" stroke-width="0.8"/>
          <ellipse cx="51" cy="9" rx="7.8" ry="5.4" transform="rotate(18 51 9)" fill="#a8734a" stroke="${OUT}" stroke-width="1.1"/>
          <circle cx="52" cy="7.4" r="1.2" fill="#1d130d"/>
          <path d="M37.5,18 L46,23.5" stroke="${RED}" stroke-width="2.6"/><circle cx="42.5" cy="23.5" r="2" fill="${GOLD}" stroke="${OUT}" stroke-width="0.6"/>
          ${lead ? `<circle class="nose-glow" cx="58.5" cy="11.5" r="8" fill="#ff4b3a" opacity="0.4"/><circle class="nose" cx="58.5" cy="11.5" r="2.9" fill="#ff3b30"/>`
                 : `<circle cx="58" cy="11.5" r="1.8" fill="#2c2018"/>`}
        </g></g>`;

const FIGURES = {
  // Not part of the default list: christmas-card runs him in a card of his own.
  santa: {
    speed: 1.6, scale: 1.25, maxTop: 34,
    vb: [304, 92], ground: false,
    svg: `
      <g class="float" style="transform-origin:150px 46px" stroke-linecap="round" stroke-linejoin="round">
        <path d="M82,42 Q104,48 156,43 L208,43 L262,43" fill="none" stroke="#7d1f19" stroke-width="1.5"/>
        ${flyingDeer(112, 0)}${flyingDeer(166, -0.25)}${flyingDeer(220, -0.5, true)}
        <path d="M30,74 L28,84 M68,74 L70,84" stroke="#b98a30" stroke-width="3"/>
        <path d="M10,84 L86,84 Q102,84 102,71 Q100,64 94,68" fill="none" stroke="${GOLD}" stroke-width="3.6"/>
        <rect x="15" y="22" width="13" height="26" rx="1.4" fill="${GREEN}" stroke="#1b5a31" stroke-width="1.1" transform="rotate(-9 21 35)"/>
        <path d="M20,23 L24,48" stroke="${GOLD}" stroke-width="2.4"/>
        <rect x="27" y="16" width="14" height="16" rx="1.4" fill="#3b6ea8" stroke="#23466f" stroke-width="1.1" transform="rotate(8 34 24)"/>
        <path d="M35,16 L33,32" stroke="${CREAM}" stroke-width="2.2"/><path d="M35,16 C30,9 27,14 35,16 C40,9 43,14 35,16" fill="${CREAM}" stroke="#23466f" stroke-width="0.7"/>
        <path d="M14,58 Q12,32 28,28 Q44,32 44,58 Z" fill="#9b6b43" stroke="${OUT}" stroke-width="1.3"/>
        <path d="M20,38 Q28,42 37,37" fill="none" stroke="#6b4226" stroke-width="1.4"/>
        <g class="wave" style="transform-origin:49px 40px">
          <path d="M49,40 L38,24" stroke="${RED}" stroke-width="7" fill="none"/><path d="M39.6,26.4 L37.4,23" stroke="${CREAM}" stroke-width="7.4"/><circle cx="35.4" cy="19.6" r="3.6" fill="#2c2c34"/>
        </g>
        <path d="M43,58 Q41,33 57,32 Q73,34 72,58 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.3"/>
        <path d="M59,34 L60,58" stroke="${CREAM}" stroke-width="3.6"/>
        <circle cx="58" cy="22" r="8.6" fill="${SKIN}" stroke="#b98a63" stroke-width="1"/>
        <path d="M49.5,23 Q48,40 60,42 Q71,40 66.8,23 Q63,28 59,26.6 Q54,28 49.5,23 Z" fill="#fff" stroke="#c9c4b8" stroke-width="1"/>
        <circle cx="61.5" cy="24" r="2" fill="#e8a595"/><path d="M57,27.4 Q61.5,25 66,27.4" stroke="#fff" stroke-width="2.6" fill="none"/>
        <circle cx="58.6" cy="20" r="1.1" fill="#2b1b12"/><circle cx="64" cy="20" r="1.1" fill="#2b1b12"/>
        <path d="M49.6,16 Q50,3 36,5 Q31,7 34,10 Q42,9 43,18 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.1"/>
        <path d="M49,15 Q56,2 44,3 Q62,0 66.6,15 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.1"/>
        <path d="M48.6,16 Q58,12 67.6,16" stroke="${CREAM}" stroke-width="4.6" fill="none"/><circle cx="33.6" cy="8.6" r="3.4" fill="${CREAM}" stroke="#c9c4b8" stroke-width="0.7"/>
        <path d="M66,41 L79,43" stroke="${RED}" stroke-width="6.6" fill="none"/><path d="M76.6,42.6 L78.4,42.9" stroke="${CREAM}" stroke-width="7.2"/><circle cx="82" cy="43" r="3.4" fill="#2c2c34"/>
        <path d="M10,48 Q4,46 6,36 Q12,28 16,42 L21,54 L70,54 Q74,42 85,42 Q95,44 93,54 Q89,72 73,74 L27,74 Q12,72 10,48 Z" fill="${RED}" stroke="${GOLD}" stroke-width="2.2"/>
        <path d="M22,64 Q34,58 44,64 Q56,70 70,62" fill="none" stroke="${GOLD}" stroke-width="1.6"/>
      </g>`,
  },

  reindeer: {
    speed: 1.0,
    vb: [120, 100], ground: true,
    svg: `
      <g class="bob" style="transform-origin:60px 96px" stroke-linecap="round" stroke-linejoin="round">
        <g class="leg-b" style="transform-origin:44px 58px">
          <path d="M44,58 L43,78 L44,92" stroke="#7d5232" stroke-width="5" fill="none"/><path d="M41.5,94 L47,94" stroke="#2c2018" stroke-width="4"/>
        </g>
        <g class="leg-a" style="transform-origin:88px 58px">
          <path d="M88,58 L89,78 L88,92" stroke="#7d5232" stroke-width="5" fill="none"/><path d="M85.5,94 L91,94" stroke="#2c2018" stroke-width="4"/>
        </g>
        <path d="M30,44 Q22,42 24,34 Q31,36 33,43 Z" fill="${CREAM}" stroke="${OUT}" stroke-width="1.2"/>
        <ellipse cx="60" cy="52" rx="32" ry="16" fill="#a8734a" stroke="${OUT}" stroke-width="1.6"/>
        <ellipse cx="62" cy="61" rx="21" ry="6" fill="#e8d3b0" opacity="0.8"/>
        <g class="leg-a" style="transform-origin:38px 58px">
          <path d="M38,58 L37,78 L38,92" stroke="#a8734a" stroke-width="5.5" fill="none"/><path d="M35.5,94 L41,94" stroke="#2c2018" stroke-width="4.5"/>
        </g>
        <g class="leg-b" style="transform-origin:82px 58px">
          <path d="M82,58 L83,78 L82,92" stroke="#a8734a" stroke-width="5.5" fill="none"/><path d="M79.5,94 L85,94" stroke="#2c2018" stroke-width="4.5"/>
        </g>
        <path d="M78,44 L90,26 L101,31 L92,53 Z" fill="#a8734a" stroke="${OUT}" stroke-width="1.4"/>
        <path d="M84,35 L96,42" stroke="${RED}" stroke-width="3.2"/>
        <circle cx="91" cy="43.5" r="2.6" fill="${GOLD}" stroke="${OUT}" stroke-width="0.8"/>
        <g stroke="#8a6a3f" stroke-width="2.6" fill="none">
          <path d="M104,19 Q106,9 110,3 M106,11 L112,10 M108,7 L113,3"/>
          <path d="M100,19 Q95,10 98,3 M96.5,12 L90,9 M97,7 L91,3"/>
        </g>
        <path d="M97,22 L90,14 L102,17 Z" fill="#7d5232" stroke="${OUT}" stroke-width="1"/>
        <ellipse cx="104" cy="26" rx="10" ry="7.5" transform="rotate(18 104 26)" fill="#a8734a" stroke="${OUT}" stroke-width="1.4"/>
        <ellipse cx="112" cy="30" rx="5.5" ry="4.5" fill="#c79565" stroke="${OUT}" stroke-width="1"/>
        <circle cx="106.5" cy="24" r="1.6" fill="#1d130d"/>
        <circle class="nose-glow" cx="115.5" cy="30" r="8" fill="#ff4b3a" opacity="0.35"/>
        <circle class="nose" cx="115.5" cy="30" r="3.4" fill="#ff3b30"/>
        <circle cx="114.6" cy="29" r="1" fill="#ffd9d0"/>
      </g>`,
  },

  elf: {
    speed: 0.8, scale: 0.75,
    vb: [60, 100], ground: true,
    svg: `
      <g class="bob" style="transform-origin:30px 96px" stroke-linecap="round" stroke-linejoin="round">
        <g class="leg-a" style="transform-origin:27px 66px">
          <path d="M27,66 L26,87" stroke="${RED}" stroke-width="6" fill="none"/><path d="M26.6,78 L26.4,81" stroke="${CREAM}" stroke-width="6.4"/>
          <path d="M20,91 Q27,85 33,90 Q38,92 36,95 L20,95 Z" fill="#6b4226" stroke="#3b2414" stroke-width="1"/>
        </g>
        <g class="leg-b" style="transform-origin:34px 66px">
          <path d="M34,66 L35,87" stroke="${RED}" stroke-width="6" fill="none"/><path d="M34.8,78 L34.9,81" stroke="${CREAM}" stroke-width="6.4"/>
          <path d="M28,91 Q35,85 41,90 Q46,92 44,95 L28,95 Z" fill="#6b4226" stroke="#3b2414" stroke-width="1"/>
        </g>
        <g class="arm-b" style="transform-origin:22px 42px">
          <path d="M22,42 L17,57" stroke="#1f6e3a" stroke-width="5" fill="none"/><circle cx="17" cy="58" r="2.6" fill="${SKIN}"/>
        </g>
        <path d="M17,64 L21,70 L25,64 L30,70 L35,64 L39,70 L43,64 Z" fill="${GREEN}" stroke="#1f5e35" stroke-width="1.2"/>
        <path d="M18,64 L22,40 L38,40 L42,64 Z" fill="${GREEN}" stroke="#1f5e35" stroke-width="1.4"/>
        <rect x="19.5" y="52" width="21" height="3.6" fill="#6b4226"/><rect x="27" y="51.4" width="6" height="4.8" fill="${GOLD}"/>
        <g class="arm-a" style="transform-origin:38px 42px">
          <path d="M38,42 L46,54" stroke="${GREEN}" stroke-width="5" fill="none"/><circle cx="46.5" cy="55" r="2.6" fill="${SKIN}"/>
          <rect x="42" y="54" width="15" height="13" rx="1.4" fill="${RED}" stroke="#7d1f19" stroke-width="1.2"/>
          <path d="M49.5,54 L49.5,67 M42,60.5 L57,60.5" stroke="${GOLD}" stroke-width="2.2"/>
          <path d="M49.5,54 C45,48 42,52 49.5,54 C54,48 57,52 49.5,54" fill="${GOLD}" stroke="#7d1f19" stroke-width="0.8"/>
        </g>
        <path d="M21,31 L14,26 L22,35 Z M39,31 L46,26 L38,35 Z" fill="${SKIN}" stroke="#b98a63" stroke-width="1"/>
        <circle cx="30" cy="31" r="9" fill="${SKIN}" stroke="#b98a63" stroke-width="1.2"/>
        <circle cx="26.5" cy="30" r="1.2" fill="#2b1b12"/><circle cx="33.5" cy="30" r="1.2" fill="#2b1b12"/>
        <circle cx="24.5" cy="34" r="1.8" fill="#f09a8a" opacity="0.7"/><circle cx="35.5" cy="34" r="1.8" fill="#f09a8a" opacity="0.7"/>
        <path d="M27,34 Q30,37 33,34" stroke="#8a3b2b" stroke-width="1" fill="none"/>
        <path d="M20,27 Q30,21 40,27 Q38,13 47,3 Q30,6 20,27 Z" fill="${GREEN}" stroke="#1f5e35" stroke-width="1.4"/>
        <path d="M19,27 Q30,22 41,27 Q30,32 19,27 Z" fill="${CREAM}" stroke="#a89c86" stroke-width="1"/>
        <circle cx="47.5" cy="3.5" r="2.8" fill="${GOLD}" stroke="${OUT}" stroke-width="0.8"/>
      </g>`,
  },

  nisse: {
    speed: 0.6, scale: 0.8,
    vb: [70, 100], ground: true,
    svg: `
      <g class="sway" style="transform-origin:35px 96px" stroke-linecap="round" stroke-linejoin="round">
        <g class="leg-a" style="transform-origin:29px 78px">
          <path d="M29,78 L29,90" stroke="#5f6772" stroke-width="7" fill="none"/>
          <path d="M22,91 Q29,88 36,91 L37,95 L22,95 Z" fill="#6b4226" stroke="#3b2414" stroke-width="1"/>
        </g>
        <g class="leg-b" style="transform-origin:41px 78px">
          <path d="M41,78 L41,90" stroke="#5f6772" stroke-width="7" fill="none"/>
          <path d="M34,91 Q41,88 48,91 L49,95 L34,95 Z" fill="#6b4226" stroke="#3b2414" stroke-width="1"/>
        </g>
        <path d="M18,52 Q35,46 52,52 L55,82 L15,82 Z" fill="#7d8590" stroke="#4d545e" stroke-width="1.4"/>
        <path d="M18,52 Q35,56 52,52" fill="none" stroke="#4d545e" stroke-width="1"/>
        <path d="M17,34 Q16,52 24,66 Q27,74 35,72 Q43,74 46,66 Q54,52 53,34 Z" fill="#f1eee6" stroke="#9a958c" stroke-width="1.4"/>
        <path d="M26,56 Q30,64 28,70 M35,58 L35,70 M44,56 Q40,64 42,70" stroke="#c9c4b8" stroke-width="1" fill="none"/>
        <circle cx="35" cy="39" r="4" fill="#e8a595" stroke="#b9786b" stroke-width="0.8"/>
        <g class="arm-a" style="transform-origin:48px 54px">
          <path d="M48,54 L56,62" stroke="#7d8590" stroke-width="6" fill="none"/><circle cx="58" cy="63" r="3" fill="${SKIN}"/>
          <path d="M52,63 Q64,63 66,63 Q64,74 59,74 Q54,74 52,63 Z" fill="#f4f1ea" stroke="#3b6ea8" stroke-width="1.4"/>
          <path d="M53,63 Q59,55 65,63 Z" fill="#fff8e8" stroke="#c9c4b8" stroke-width="0.8"/>
          <circle cx="59" cy="60.5" r="1.5" fill="#f3d27a"/>
          <path d="M55.5,59 L56,60.6 M62,59.5 L62.6,61" stroke="#a8573b" stroke-width="0.9"/>
        </g>
        <path d="M17,36 C16,20 24,10 36,8 C46,6 54,10 61,24 C53,18 47,20 54,36 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.5"/>
        <path d="M17,36 Q35,31 54,36" fill="none" stroke="#7d1f19" stroke-width="1"/>
        <circle cx="61.5" cy="24.5" r="2.2" fill="${CREAM}"/>
      </g>`,
  },

  snowman: {
    speed: 0.6, scale: 0.85,
    vb: [80, 100], ground: true,
    svg: `
      <g class="glide" style="transform-origin:40px 98px" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24,46 L6,32 M13,35 L7,38 M10,33 L10,27 M56,46 L74,32 M67,35 L73,38 M70,33 L70,27" stroke="#6b4a2e" stroke-width="2.4" fill="none"/>
        <circle cx="40" cy="76" r="22" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
        <circle cx="40" cy="46" r="16" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
        <circle cx="40" cy="25" r="11.5" fill="#f7fafd" stroke="#8ea4bd" stroke-width="1.6"/>
        <circle cx="40" cy="62" r="2.2" fill="#2c2c34"/><circle cx="40" cy="72" r="2.2" fill="#2c2c34"/><circle cx="40" cy="82" r="2.2" fill="#2c2c34"/>
        <circle cx="36" cy="22.5" r="1.5" fill="#2c2c34"/><circle cx="44" cy="22.5" r="1.5" fill="#2c2c34"/>
        <path d="M41,26 L52,28.5 L41,30 Z" fill="#f08a24" stroke="#b5600f" stroke-width="0.8"/>
        <circle cx="34.5" cy="32" r="0.9" fill="#2c2c34"/><circle cx="37.5" cy="34" r="0.9" fill="#2c2c34"/><circle cx="41" cy="34.6" r="0.9" fill="#2c2c34"/><circle cx="44.5" cy="34" r="0.9" fill="#2c2c34"/>
        <path d="M26,38 Q40,46 54,38 L53,44 Q40,52 27,44 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.2"/>
        <path d="M32,40 L33,47 M40,43 L40,50 M48,40 L47,47" stroke="${CREAM}" stroke-width="1.4"/>
        <path d="M46,44 L50,62 L43,62 L41,48 Z" fill="${RED}" stroke="#7d1f19" stroke-width="1.2"/>
        <path d="M45,53 L47.6,55 M44.3,58 L47.2,60" stroke="${CREAM}" stroke-width="1.4"/>
        <ellipse cx="40" cy="16" rx="15" ry="3" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
        <path d="M30,16 L31,2 L49,2 L50,16 Z" fill="#2c2c34" stroke="#7a7a8a" stroke-width="1"/>
        <path d="M30.2,12 L49.8,12" stroke="${RED}" stroke-width="3.4"/>
      </g>`,
  },

  gingerbread: {
    speed: 0.9, scale: 0.65,
    vb: [60, 100], ground: true,
    svg: `
      <g class="bob" style="transform-origin:30px 96px" stroke-linecap="round" stroke-linejoin="round">
        ${gbLimb("leg-a", 24, 60, "M24,60 L15,89", 9, "M12.7,82.8 L20.3,85.2")}
        ${gbLimb("leg-b", 36, 60, "M36,60 L45,89", 9, "M39.7,85.2 L47.3,82.8")}
        ${gbLimb("arm-a", 22, 42, "M22,42 L8,50", 9, "M9.9,46.4 L12.1,50.2")}
        ${gbLimb("arm-b", 38, 42, "M38,42 L52,50", 9, "M50.1,46.4 L47.9,50.2")}
        <ellipse cx="30" cy="50" rx="13" ry="17" fill="${GB_FILL}" stroke="${GB_EDGE}" stroke-width="1.8"/>
        <circle cx="30" cy="20" r="12" fill="${GB_FILL}" stroke="${GB_EDGE}" stroke-width="1.8"/>
        <path d="M21,33 q3,3.4 4.5,0 q3,3.4 4.5,0 q3,3.4 4.5,0 q3,3.4 4.5,0" fill="none" stroke="${CREAM}" stroke-width="2"/>
        <circle cx="25.5" cy="18" r="1.6" fill="${CREAM}"/><circle cx="34.5" cy="18" r="1.6" fill="${CREAM}"/>
        <path d="M24.5,24 Q30,29 35.5,24" fill="none" stroke="${CREAM}" stroke-width="1.8"/>
        <circle cx="30" cy="42" r="2.6" fill="${RED}"/><circle cx="30" cy="50" r="2.6" fill="${GREEN}"/><circle cx="30" cy="58" r="2.6" fill="${RED}"/>
      </g>`,
  },

  angel: {
    speed: 0.7, scale: 0.8, maxTop: 38,
    vb: [100, 100], ground: false,
    svg: `
      <g class="float" style="transform-origin:50px 50px" stroke-linecap="round" stroke-linejoin="round">
        <g class="wing" style="transform-origin:46px 50px">
          <path d="M46,52 C28,56 10,48 4,22 C12,28 20,28 26,25 C25,31 33,36 38,35 C36,39 42,43 46,44 Z" fill="#fffdf6" stroke="#d9a93a" stroke-width="1.6"/>
          <path d="M14,32 Q26,40 40,42 M10,26 Q22,34 34,36" fill="none" stroke="#ead9a8" stroke-width="1.1"/>
        </g>
        <g class="wing" style="transform-origin:54px 50px;animation-direction:alternate-reverse">
          <path d="M54,52 C72,56 90,48 96,22 C88,28 80,28 74,25 C75,31 67,36 62,35 C64,39 58,43 54,44 Z" fill="#fffdf6" stroke="#d9a93a" stroke-width="1.6"/>
          <path d="M86,32 Q74,40 60,42 M90,26 Q78,34 66,36" fill="none" stroke="#ead9a8" stroke-width="1.1"/>
        </g>
        <path d="M40,46 L60,46 L73,92 Q50,98 27,92 Z" fill="${CREAM}" stroke="#d9a93a" stroke-width="1.6"/>
        <path d="M44,60 Q50,64 56,60 M42,74 Q50,79 58,74" fill="none" stroke="#ead9a8" stroke-width="1.1"/>
        <path d="M40,50 Q44,60 48,58 M60,50 Q56,60 52,58" fill="none" stroke="${CREAM}" stroke-width="6"/>
        <path d="M40,50 Q44,60 48,58 M60,50 Q56,60 52,58" fill="none" stroke="#d9a93a" stroke-width="0.8"/>
        <circle cx="50" cy="58" r="3" fill="${SKIN}"/>
        <circle cx="50" cy="33" r="9.5" fill="${SKIN}" stroke="#b98a63" stroke-width="1.2"/>
        <path d="M40.5,32 Q42,21 50,21.5 Q58,21 59.5,32 Q55,26 50,27 Q45,26 40.5,32 Z" fill="#e8c26a" stroke="#b98a30" stroke-width="1"/>
        <path d="M45.5,34 Q47,35.4 48.5,34 M51.5,34 Q53,35.4 54.5,34" fill="none" stroke="#2b1b12" stroke-width="1.1"/>
        <path d="M47.5,38.2 Q50,40 52.5,38.2" fill="none" stroke="#8a3b2b" stroke-width="1"/>
        <circle cx="44.5" cy="37" r="1.8" fill="#f09a8a" opacity="0.6"/><circle cx="55.5" cy="37" r="1.8" fill="#f09a8a" opacity="0.6"/>
        <ellipse class="halo" cx="50" cy="19" rx="11.5" ry="3.4" fill="none" stroke="${GOLD}" stroke-width="2.4"/>
      </g>`,
  },

  presents: {
    speed: 1.0, sizeKey: "present_size", swarm: true,
    vb: [60, 60], ground: true,
    svg: parcelSvg,
  },
};

const CSS = `
  .wrap { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          pointer-events: none; overflow: hidden;
          /* The host sits on document.body, so this competes with other body-level layers. Above the
             snow of christmas-card (2147483645), below its shovel (2147483647). */
          z-index: 2147483646; }
  .fig { position: absolute; left: 0; will-change: transform; }
  /* Ground figures walk on top of the snow bank of christmas-card (var unset: on the screen edge).
     The 22px lets the feet sink into the snow; the figure drawings have a little air under the feet. */
  .fig.ground { bottom: max(0px, calc(var(--christmas-snow-height, 0px) - 22px)); transition: bottom 1s linear; }
  .flip, .flip svg { width: 100%; height: 100%; display: block; overflow: visible; }
  svg * { transform-box: view-box; }

  .leg-a { animation: swing 1.8s ease-in-out infinite alternate; }
  .leg-b { animation: swing 1.8s ease-in-out infinite alternate-reverse; }
  .arm-a { animation: swing-s 1.8s ease-in-out infinite alternate-reverse; }
  .arm-b { animation: swing-s 1.8s ease-in-out infinite alternate; }
  .bob   { animation: bob 0.9s ease-in-out infinite alternate; }
  .sway  { animation: sway 2.2s ease-in-out infinite alternate; }
  .glide { animation: glide 3s ease-in-out infinite alternate; }
  .float { animation: float 4s ease-in-out infinite alternate; }
  .wing  { animation: flap 3s ease-in-out infinite alternate; }
  .skip  { animation: skip 1.6s cubic-bezier(.3,0,.7,1) infinite; }
  .gallop { animation: gallop 0.8s ease-in-out infinite alternate; }
  .wave  { animation: wave 1.1s ease-in-out infinite alternate; }
  .nose, .nose-glow, .halo { animation: glow 2.6s ease-in-out infinite alternate; }

  .reindeer .leg-a, .reindeer .leg-b { animation-duration: 1.6s; }
  .reindeer .bob { animation-duration: 0.8s; }
  .nisse .leg-a, .nisse .leg-b, .nisse .arm-a { animation-duration: 2.2s; }
  .nisse .leg-a, .nisse .leg-b { animation-name: swing-s; }

  .santa svg, .reindeer svg, .elf svg, .nisse svg, .gingerbread svg { filter: drop-shadow(0 0 8px rgba(255, 200, 120, 0.45)); }
  .snowman svg { filter: drop-shadow(0 0 10px rgba(255, 245, 220, 0.6)); }
  .angel svg { filter: drop-shadow(0 0 16px rgba(255, 215, 120, 0.75)); }
  .presents svg { filter: drop-shadow(0 0 6px rgba(255, 200, 120, 0.45)); }

  @keyframes swing   { from { transform: rotate(-18deg); } to { transform: rotate(18deg); } }
  @keyframes swing-s { from { transform: rotate(-10deg); } to { transform: rotate(10deg); } }
  @keyframes bob     { from { transform: translateY(0); } to { transform: translateY(-1.5px); } }
  @keyframes sway    { from { transform: rotate(-2.5deg); } to { transform: rotate(2.5deg); } }
  @keyframes glide   { from { transform: translateY(0) rotate(-2deg); } to { transform: translateY(-2px) rotate(2deg); } }
  @keyframes float   { from { transform: translateY(-5px) rotate(-2deg); } to { transform: translateY(5px) rotate(2deg); } }
  @keyframes gallop  { from { transform: translateY(1.5px) rotate(2deg); } to { transform: translateY(-2.5px) rotate(-4deg); } }
  @keyframes wave    { from { transform: rotate(-14deg); } to { transform: rotate(12deg); } }
  @keyframes flap    { from { transform: rotate(-4deg) scaleX(0.96); } to { transform: rotate(3deg) scaleX(1); } }
  @keyframes skip    { 0%, 100% { transform: translateY(0) rotate(0) scale(1.04, 0.94); }
                       50% { transform: translateY(-16px) rotate(6deg) scale(0.98, 1.03); } }
  @keyframes glow    { from { opacity: 0.55; } to { opacity: 1; } }
`;

class ChristmasFiguresCard extends HTMLElement {
  constructor() {
    super();
    this._anims = new Set();
  }

  setConfig(config) {
    this._config = {
      min_interval: 240, max_interval: 540, size: 450, speed_factor: 0.35, opacity: 0.95,
      present_size: 110, max_presents: 6,
      figures: Object.keys(FIGURES).filter((f) => f !== "santa"), first_delay: null,
      ...config,
    };
    this._figures = this._config.figures.filter((f) => FIGURES[f]);
    if (!this._figures.length) throw new Error(`figures must include one of: ${Object.keys(FIGURES).join(", ")}`);
  }

  set hass(_hass) {}

  getCardSize() { return 0; }

  // The figures live on a host on document.body with its own shadow root. Inside the dashboard, the card sits in
  // stacking contexts that would put its z-index below the body-level layers of the snow.
  connectedCallback() {
    if (!this._host) {
      const host = document.createElement("div");
      host.setAttribute("data-christmas-figures", "");
      host.attachShadow({ mode: "open" }).innerHTML = `<style>${CSS}</style><div class="wrap" aria-hidden="true"></div>`;
      document.body.appendChild(host);
      this._host = host;
      this._wrap = host.shadowRoot.querySelector(".wrap");
    }
    this._schedule(this._config.first_delay);
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
    this._timer = null;
    for (const anim of [...this._anims]) anim.cancel();
    this._host?.remove();
    this._host = this._wrap = null;
  }

  _schedule(delay) {
    clearTimeout(this._timer);
    const c = this._config;
    const sec = delay ?? c.min_interval + Math.random() * (c.max_interval - c.min_interval);
    this._timer = setTimeout(() => this._spawn(), sec * 1000);
  }

  _pick() {
    // Random, but never the same figure twice in a row.
    const pool = this._figures.length > 1 ? this._figures.filter((f) => f !== this._last) : this._figures;
    this._last = pool[Math.floor(Math.random() * pool.length)];
    return this._last;
  }

  _spawn() {
    this._schedule();
    if (document.hidden) return;
    const c = this._config;
    const name = this._pick();
    const fig = FIGURES[name];
    const size = c[fig.sizeKey || "size"] * (fig.scale || 1);
    if (!fig.swarm) {
      this._launch(name, fig, size, 0);
      return;
    }
    // A swarm of 2..max_presents, each a bit different in size and staggered in time.
    const n = 2 + Math.floor(Math.random() * (Math.max(2, c.max_presents) - 1));
    for (let i = 0; i < n; i++) this._launch(name, fig, size * (0.7 + Math.random() * 0.3), i && Math.random() * 10);
  }

  _launch(name, fig, size, delaySec) {
    const c = this._config;
    const [vbW, vbH] = fig.vb;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const h = Math.min((size * vbH) / Math.max(vbW, vbH), vh * 0.8);
    const w = (h * vbW) / vbH;
    const ltr = Math.random() < 0.5;

    const el = document.createElement("div");
    el.className = `fig ${fig.look || name}`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.opacity = c.opacity;
    if (fig.ground) el.classList.add("ground");
    else el.style.top = `${3 + Math.random() * Math.max(0, (fig.maxTop || 92) - (100 * h) / vh)}vh`;
    el.innerHTML = `<div class="flip" style="transform:scaleX(${ltr ? 1 : -1})">
      <svg viewBox="0 0 ${vbW} ${vbH}" xmlns="http://www.w3.org/2000/svg">${typeof fig.svg === "function" ? fig.svg() : fig.svg}</svg></div>`;
    this._wrap.appendChild(el);

    // Bats cross (100vw + 180px) in ~18 s on average; figures move at speed_factor of that.
    const batSpeed = (vw + 180) / 18;
    const speed = batSpeed * c.speed_factor * fig.speed * (0.7 + Math.random() * 0.7);
    const startX = ltr ? -w : vw;
    const endX = ltr ? vw : -w;
    const anim = el.animate(
      [{ transform: `translate(${startX}px, 0px)` }, { transform: `translate(${endX}px, 0px)` }],
      {
        duration: (Math.abs(endX - startX) / speed) * 1000,
        delay: delaySec * 1000,
        easing: "linear",
        fill: "backwards",
      },
    );
    this._anims.add(anim);
    const done = () => {
      el.remove();
      this._anims.delete(anim);
    };
    anim.onfinish = done;
    anim.oncancel = done;
  }
}

if (!customElements.get("christmas-figures-card")) {
  customElements.define("christmas-figures-card", ChristmasFiguresCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "christmas-figures-card",
    name: "Christmas Figures",
    description: "Calm Christmas figures (reindeer, elf, nisse, snowman and more) crossing the screen at random intervals",
  });
}
