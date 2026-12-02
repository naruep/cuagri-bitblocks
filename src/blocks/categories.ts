import * as Blockly from 'blockly';

/**
 * Category colours follow MakeCode (Basic blue, Input magenta, Music red, Loops green, Logic teal,
 * Variables crimson, Math purple) so students see the same colours there; kit-specific categories use
 * their own colours (sensors sand, OLED indigo, servo orange, RTC brown, IoT faculty pink).
 */
export const CAT = {
  basic: '#1E90FF',
  input: '#D400D4',
  music: '#E63022',
  sensors: '#9C7A14',
  oled: '#5B67D6',
  servo: '#D2620F',
  loops: '#00A600',
  logic: '#00A4A6',
  variables: '#DC143C',
  math: '#A700D4',
  advanced: '#66778F',
  time: '#8D6E63',
  iot: '#DB598B',
  text: '#9A6B00',
} as const;
export type CatId = keyof typeof CAT;

/** Blockly theme so the built-in blocks (loops, logic, math, ...) use the same colours */
export const cuagriTheme = Blockly.Theme.defineTheme('cuagri', {
  name: 'cuagri',
  base: Blockly.Themes.Classic,
  blockStyles: {
    logic_blocks: { colourPrimary: CAT.logic },
    loop_blocks: { colourPrimary: CAT.loops },
    math_blocks: { colourPrimary: CAT.math },
    text_blocks: { colourPrimary: CAT.text },
    variable_blocks: { colourPrimary: CAT.variables },
    variable_dynamic_blocks: { colourPrimary: CAT.variables },
  },
});

/* ---------- small hand-drawn icons (24x24), one per category ---------- */
const S = (c: string) => `fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;

const ICON_BODY: Record<CatId, (c: string) => string> = {
  basic: (c) =>
    [0, 1, 2].flatMap((r) => [0, 1, 2].map((q) => `<rect x="${2 + q * 7.4}" y="${2 + r * 7.4}" width="5.6" height="5.6" rx="1.2" fill="${c}"/>`)).join(''),
  input: (c) => `<circle cx="12" cy="12" r="8.5" ${S(c)}/><circle cx="12" cy="12" r="3.2" fill="${c}"/>`,
  music: (c) =>
    `<path d="M4.5 14a7.5 7.5 0 0 1 15 0" ${S(c)}/><rect x="2.5" y="13" width="5" height="8" rx="2" fill="${c}"/><rect x="16.5" y="13" width="5" height="8" rx="2" fill="${c}"/>`,
  sensors: (c) => `<rect x="9.8" y="2.5" width="4.4" height="12" rx="2.2" ${S(c)}/><circle cx="12" cy="17.6" r="3.9" fill="${c}"/>`,
  oled: (c) =>
    `<rect x="3" y="4.5" width="18" height="15" rx="2.5" ${S(c)}/><rect x="6.5" y="8.5" width="11" height="2" rx="1" fill="${c}"/><rect x="6.5" y="13" width="7" height="2" rx="1" fill="${c}"/>`,
  servo: (c) => `<path d="M3.5 18a8.5 8.5 0 0 1 17 0" ${S(c)}/><path d="M12 18l5-7.5" ${S(c)}/><circle cx="12" cy="18" r="2.2" fill="${c}"/>`,
  loops: (c) => `<path d="M19.5 12a7.5 7.5 0 1 1-3-6" ${S(c)}/><polygon points="14.5,1.8 21,6.2 14,9" fill="${c}"/>`,
  logic: (c) => `<path d="M3 7h5l7 10h4M3 17h5l7-10h4" ${S(c)}/><polygon points="19,3.6 23,7 19,10.4" fill="${c}"/><polygon points="19,13.6 23,17 19,20.4" fill="${c}"/>`,
  variables: (c) => [5, 10.5, 16].map((y) => `<rect x="3.5" y="${y}" width="17" height="3.2" rx="1.4" fill="${c}"/>`).join(''),
  math: (c) =>
    `<rect x="4.5" y="2.5" width="15" height="19" rx="2.5" ${S(c)}/><rect x="7" y="5" width="10" height="4" rx="1" fill="${c}"/>` +
    [0, 1, 2].flatMap((r) => [0, 1, 2].map((q) => `<circle cx="${8.2 + q * 3.8}" cy="${12.6 + r * 3.2}" r="1.1" fill="${c}"/>`)).join(''),
  advanced: (c) => `<path d="M5.5 9.5l6.5 6.5 6.5-6.5" ${S(c)}/>`,
  time: (c) => `<circle cx="12" cy="12" r="8.8" ${S(c)}/><path d="M12 6.5V12l3.8 2.4" ${S(c)}/>`,
  iot: (c) => `<path d="M2.8 9a13 13 0 0 1 18.4 0M6 12.4a8.6 8.6 0 0 1 12 0M9.2 15.7a4.3 4.3 0 0 1 5.6 0" ${S(c)}/><circle cx="12" cy="19.4" r="1.7" fill="${c}"/>`,
  text: (c) => `<path d="M5 5.5h14M12 5.5V20M8.5 20h7" ${S(c)}/>`,
};

const uri = (id: CatId) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${ICON_BODY[id](CAT[id])}</svg>`)}")`;

/** inject icon + label colour CSS for the toolbox categories (once) */
export function installCategoryStyles() {
  if (document.getElementById('cuagri-cat-styles')) return;
  const css = (Object.keys(CAT) as CatId[])
    .map(
      (id) =>
        `.cat-ico-${id}{background:${uri(id)} center/22px 22px no-repeat !important;width:26px;height:26px;display:inline-block;flex:none;margin-right:2px}` +
        `.cat-lbl-${id}{color:${CAT[id]} !important}` +
        // dark theme: lighten the label colour so it stays readable on the dark panel
        `@media (prefers-color-scheme: dark){:root:not([data-theme='light']) .cat-lbl-${id}{color:color-mix(in srgb, ${CAT[id]} 55%, #fff) !important}}` +
        `:root[data-theme='dark'] .cat-lbl-${id}{color:color-mix(in srgb, ${CAT[id]} 55%, #fff) !important}`,
    )
    .join('\n');
  const el = document.createElement('style');
  el.id = 'cuagri-cat-styles';
  el.textContent = css;
  document.head.appendChild(el);
}

/** toolbox category cssConfig for a category id */
export const catCss = (id: CatId) => ({ icon: `cat-ico-${id}`, label: `cat-lbl-${id}` });
