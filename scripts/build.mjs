import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const assetsDir = join(rootDir, 'assets');
const profilePath = join(rootDir, 'profile.json');

const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
mkdirSync(assetsDir, { recursive: true });

const SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'Cascadia Code', Menlo, Monaco, Consolas, monospace";

const PALETTES = {
  light: {
    name: 'light',
    card: '#FFFDF9',
    cardAlt: '#FFF8F0',
    heroA: '#FFF9F0',
    heroB: '#FDEEE4',
    heroC: '#EDF8F2',
    footerA: '#FFF6EE',
    footerB: '#F2F0FF',
    footerC: '#ECF9F3',
    border: '#E8DDD0',
    borderSoft: '#EFE6DA',
    ink: '#292524',
    inkSoft: '#57504A',
    muted: '#847A72',
    pillBg: '#FFFDF9',
    pillBorder: '#E6DACE',
    sunCore: '#FFD27D',
    sunGlow: '#FFE8B8',
    pot: '#E07A5F',
    potRim: '#C9654B',
    soil: '#6D4C41',
    leaf: '#4EAB78',
    leafLight: '#7CCFA0',
    cloud: '#FFFFFF',
    accents: {
      coral:    { fg: '#C95A42', bg: '#FDECE7', border: '#F5CFC6', dot: '#E8735A' },
      amber:    { fg: '#A36610', bg: '#FEF3DF', border: '#F6DFB3', dot: '#E5A032' },
      mint:     { fg: '#237A55', bg: '#E7F6EE', border: '#BFE4D0', dot: '#39A978' },
      sky:      { fg: '#1D6FA5', bg: '#E8F4FC', border: '#BEDDF2', dot: '#3B97D3' },
      lavender: { fg: '#6248A8', bg: '#F1ECFC', border: '#D7C9F6', dot: '#866CD1' },
      rose:     { fg: '#B5456D', bg: '#FDEBF2', border: '#F3C7D8', dot: '#DE6993' }
    }
  },
  dark: {
    name: 'dark',
    card: '#171622',
    cardAlt: '#1D1B2B',
    heroA: '#1B1829',
    heroB: '#261D29',
    heroC: '#162524',
    footerA: '#1D1A2B',
    footerB: '#1E1B30',
    footerC: '#162426',
    border: '#2E2B42',
    borderSoft: '#252336',
    ink: '#FAF7F2',
    inkSoft: '#C9C2BA',
    muted: '#928AA1',
    pillBg: '#201E2F',
    pillBorder: '#35314C',
    sunCore: '#F6BE65',
    sunGlow: '#6E4F28',
    pot: '#D97B62',
    potRim: '#E8957E',
    soil: '#3E2C27',
    leaf: '#5CC990',
    leafLight: '#8AE0B2',
    cloud: '#28253A',
    accents: {
      coral:    { fg: '#FF9E87', bg: '#301F20', border: '#543232', dot: '#FF8A70' },
      amber:    { fg: '#F7C66E', bg: '#2B2318', border: '#4F3D22', dot: '#F4B94E' },
      mint:     { fg: '#6EE0AE', bg: '#152924', border: '#264A40', dot: '#4FD19A' },
      sky:      { fg: '#7CC8FA', bg: '#162535', border: '#27435E', dot: '#5AB4F0' },
      lavender: { fg: '#BBA6FF', bg: '#231E36', border: '#3E3561', dot: '#A38BF5' },
      rose:     { fg: '#FA9ABE', bg: '#2E1C28', border: '#522E45', dot: '#F07EAA' }
    }
  }
};

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function estimateTextWidth(text, fontSize = 12, extraPerChar = 0.56) {
  let width = 0;
  for (const ch of String(text)) {
    if ('ilIjt.,:;!| '.includes(ch)) width += fontSize * 0.34;
    else if ('mwMW@%&'.includes(ch)) width += fontSize * 0.84;
    else if (ch >= 'A' && ch <= 'Z') width += fontSize * 0.66;
    else if (ch >= '0' && ch <= '9') width += fontSize * 0.58;
    else width += fontSize * extraPerChar;
  }
  return width;
}

function wrapLines(text, maxChars = 44, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    if (last.length > maxChars - 1) {
      last = last.slice(0, maxChars - 1).trimEnd();
    }
    kept[maxLines - 1] = `${last.replace(/[.,;:\s]+$/, '')}...`;
    return kept;
  }
  return lines;
}

function getAccent(palette, key) {
  return palette.accents[key] || palette.accents.mint;
}

function iconPath(name, color, size = 16, cx = 0, cy = 0) {
  const s = size / 24;
  const tx = cx - size / 2;
  const ty = cy - size / 2;
  const wrap = (inner) => `<g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${s.toFixed(4)})">${inner}</g>`;

  switch (name) {
    case 'sprout':
      return wrap(`
        <path d="M12 21V11" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 13C12 8.5 8.5 6 4.5 6C4.5 10.5 7.5 13 12 13Z" fill="${color}" opacity="0.22" stroke="${color}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M12 11C12 6.8 15.2 4.5 19.5 4.5C19.5 8.8 16.5 11 12 11Z" fill="${color}" opacity="0.22" stroke="${color}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M7.5 21H16.5" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
      `);
    case 'spark':
      return wrap(`
        <path d="M12 3L14.2 9.4L20.5 11.5L14.2 13.8L12 20.5L9.8 13.8L3.5 11.5L9.8 9.4L12 3Z" fill="${color}" opacity="0.24" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="19" cy="5" r="1.4" fill="${color}"/>
      `);
    case 'chat':
      return wrap(`
        <path d="M5 6.5C5 5.4 5.9 4.5 7 4.5H17C18.1 4.5 19 5.4 19 6.5V14C19 15.1 18.1 16 17 16H11L6.5 19.5V16H7C5.9 16 5 15.1 5 14V6.5Z" fill="${color}" opacity="0.2" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="9.2" cy="10.3" r="1.15" fill="${color}"/>
        <circle cx="12" cy="10.3" r="1.15" fill="${color}"/>
        <circle cx="14.8" cy="10.3" r="1.15" fill="${color}"/>
      `);
    case 'cup':
      return wrap(`
        <path d="M5 9.5H16V15C16 17.8 13.8 20 11 20H10C7.2 20 5 17.8 5 15V9.5Z" fill="${color}" opacity="0.2" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M16 11H18C19.4 11 20.5 12.1 20.5 13.5C20.5 14.9 19.4 16 18 16H16" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M8.5 6.5C8.5 5.5 9.2 5 9.2 4" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M12.5 6.5C12.5 5.5 13.2 5 13.2 4" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>
      `);
    case 'heart':
      return wrap(`
        <path d="M12 19.8C12 19.8 4.5 15 4.5 9.4C4.5 6.7 6.6 4.8 9 4.8C10.5 4.8 11.4 5.6 12 6.6C12.6 5.6 13.5 4.8 15 4.8C17.4 4.8 19.5 6.7 19.5 9.4C19.5 15 12 19.8 12 19.8Z" fill="${color}" opacity="0.25" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
    case 'github':
      return wrap(`
        <path d="M12 3C7.03 3 3 7.03 3 12C3 15.98 5.58 19.35 9.16 20.54C9.61 20.62 9.77 20.34 9.77 20.11V18.42C7.27 18.96 6.74 17.36 6.74 17.36C6.33 16.32 5.74 16.05 5.74 16.05C4.92 15.49 5.8 15.5 5.8 15.5C6.71 15.56 7.18 16.43 7.18 16.43C7.98 17.81 9.29 17.41 9.81 17.18C9.89 16.6 10.12 16.2 10.38 15.98C8.38 15.75 6.28 14.98 6.28 11.53C6.28 10.55 6.63 9.74 7.21 9.11C7.12 8.88 6.81 7.97 7.3 6.73C7.3 6.73 8.05 6.49 9.77 7.65C10.49 7.45 11.25 7.35 12.01 7.35C12.77 7.35 13.53 7.45 14.25 7.65C15.97 6.49 16.72 6.73 16.72 6.73C17.21 7.97 16.9 8.88 16.81 9.11C17.39 9.74 17.74 10.55 17.74 11.53C17.74 14.99 15.63 15.75 13.63 15.97C13.95 16.25 14.24 16.8 14.24 17.64V20.11C14.24 20.34 14.4 20.63 14.86 20.54C18.43 19.35 21 15.98 21 12C21 7.03 16.97 3 12 3Z" fill="${color}"/>
      `);
    case 'globe':
      return wrap(`
        <circle cx="12" cy="12" r="8.2" fill="${color}" opacity="0.16" stroke="${color}" stroke-width="1.8"/>
        <ellipse cx="12" cy="12" rx="3.8" ry="8.2" stroke="${color}" stroke-width="1.6"/>
        <path d="M4.2 12H19.8" stroke="${color}" stroke-width="1.6"/>
        <path d="M5.5 8.2H18.5" stroke="${color}" stroke-width="1.3" opacity="0.7"/>
        <path d="M5.5 15.8H18.5" stroke="${color}" stroke-width="1.3" opacity="0.7"/>
      `);
    case 'link':
      return wrap(`
        <path d="M10 14L14 10" stroke="${color}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M8.5 11L6.6 12.9C5.1 14.4 5.1 16.9 6.6 18.4C8.1 19.9 10.6 19.9 12.1 18.4L14 16.5" stroke="${color}" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M15.5 13L17.4 11.1C18.9 9.6 18.9 7.1 17.4 5.6C15.9 4.1 13.4 4.1 11.9 5.6L10 7.5" stroke="${color}" stroke-width="1.9" stroke-linecap="round"/>
      `);
    case 'mail':
    default:
      return wrap(`
        <rect x="3.8" y="6" width="16.4" height="12" rx="2.5" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="1.8"/>
        <path d="M4.8 7.5L12 13L19.2 7.5" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      `);
  }
}

function buildHeroSvg(p) {
  const mint = getAccent(p, 'mint');
  const coral = getAccent(p, 'coral');
  const amber = getAccent(p, 'amber');
  const lavender = getAccent(p, 'lavender');

  const statusWidth = Math.max(196, Math.round(estimateTextWidth(profile.status, 11.5) + 38));

  let badgeX = 32;
  const badgeNodes = (profile.badges || []).slice(0, 3).map((label, idx) => {
    const accents = [lavender, coral, amber];
    const ac = accents[idx % accents.length];
    const w = Math.round(estimateTextWidth(label, 11.5) + 30);
    const x = badgeX;
    badgeX += w + 8;
    return `
      <g>
        <rect x="${x}" y="168" width="${w}" height="28" rx="14" fill="${p.pillBg}" stroke="${p.pillBorder}" stroke-width="1"/>
        <circle cx="${x + 13}" cy="182" r="3.5" fill="${ac.dot}"/>
        <text x="${x + 23}" y="186" font-family="${SANS}" font-size="11.5" font-weight="500" fill="${p.inkSoft}">${escapeXml(label)}</text>
      </g>`;
  }).join('');

  const greetText = profile.greeting || "Hey there, I'm";
  const waveX = Math.round(32 + estimateTextWidth(greetText, 14) + 12);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="220" viewBox="0 0 840 220" fill="none" role="img" aria-label="${escapeXml(profile.name)} — ${escapeXml(profile.tagline)}">
  <defs>
    <linearGradient id="heroBg-${p.name}" x1="0" y1="0" x2="840" y2="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.heroA}"/>
      <stop offset="52%" stop-color="${p.heroB}"/>
      <stop offset="100%" stop-color="${p.heroC}"/>
    </linearGradient>
    <radialGradient id="sunAura-${p.name}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${p.sunGlow}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${p.sunGlow}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cornerGlow-${p.name}" cx="0%" cy="0%" r="100%">
      <stop offset="0%" stop-color="${coral.dot}" stop-opacity="${p.name === 'dark' ? '0.16' : '0.12'}"/>
      <stop offset="100%" stop-color="${coral.dot}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="heroClip-${p.name}">
      <rect x="1" y="1" width="838" height="218" rx="18"/>
    </clipPath>
    <style>
      @keyframes wave {
        0%, 60%, 100% { transform: rotate(0deg); }
        12% { transform: rotate(18deg); }
        24% { transform: rotate(-10deg); }
        36% { transform: rotate(16deg); }
        48% { transform: rotate(-6deg); }
      }
      @keyframes pulseDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(1.45); }
      }
      @keyframes twinkle {
        0%, 100% { opacity: 0.95; transform: scale(1); }
        50% { opacity: 0.35; transform: scale(0.76); }
      }
      @keyframes floatSlow {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-5px); }
      }
      @keyframes swayLeaf {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(3deg); }
      }
      .wave-hand { transform-origin: 10px 14px; animation: wave 3.2s ease-in-out infinite; }
      .pulse-dot { transform-box: fill-box; transform-origin: center; animation: pulseDot 2.4s ease-in-out infinite; }
      .twinkle-a { transform-box: fill-box; transform-origin: center; animation: twinkle 3.1s ease-in-out infinite; }
      .twinkle-b { transform-box: fill-box; transform-origin: center; animation: twinkle 3.8s ease-in-out 0.9s infinite; }
      .twinkle-c { transform-box: fill-box; transform-origin: center; animation: twinkle 2.7s ease-in-out 1.4s infinite; }
      .float-scene { animation: floatSlow 5.2s ease-in-out infinite; }
      .sway-plant { transform-origin: 698px 142px; animation: swayLeaf 4.4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .wave-hand, .pulse-dot, .twinkle-a, .twinkle-b, .twinkle-c, .float-scene, .sway-plant { animation: none !important; }
      }
    </style>
  </defs>

  <rect x="1" y="1" width="838" height="218" rx="18" fill="url(#heroBg-${p.name})" stroke="${p.border}" stroke-width="1.2"/>

  <g clip-path="url(#heroClip-${p.name})">
    <ellipse cx="40" cy="20" rx="220" ry="140" fill="url(#cornerGlow-${p.name})"/>
    <!-- Decorative soft dot grid -->
    <g fill="${p.border}" opacity="${p.name === 'dark' ? '0.45' : '0.55'}">
      <circle cx="540" cy="30" r="1.5"/><circle cx="562" cy="30" r="1.5"/><circle cx="584" cy="30" r="1.5"/>
      <circle cx="540" cy="52" r="1.5"/><circle cx="562" cy="52" r="1.5"/><circle cx="584" cy="52" r="1.5"/>
      <circle cx="786" cy="176" r="1.5"/><circle cx="808" cy="176" r="1.5"/>
      <circle cx="786" cy="198" r="1.5"/><circle cx="808" cy="198" r="1.5"/>
    </g>

    <!-- Cozy right-side illustration: rising sun + soft clouds + potted sprout + twinkling sparkles -->
    <g class="float-scene">
      <circle cx="700" cy="108" r="82" fill="url(#sunAura-${p.name})"/>
      <circle cx="700" cy="104" r="46" fill="${p.sunCore}" opacity="${p.name === 'dark' ? '0.28' : '0.55'}"/>
      <circle cx="700" cy="104" r="34" fill="${p.sunCore}" opacity="${p.name === 'dark' ? '0.48' : '0.88'}"/>

      <!-- Soft cloud left -->
      <g opacity="${p.name === 'dark' ? '0.68' : '0.86'}">
        <path d="M604 126C604 119.4 609.4 114 616 114C617.3 114 618.5 114.2 619.7 114.6C621.8 109.6 626.8 106 632.6 106C640.3 106 646.6 112.3 646.6 120C646.6 120.3 646.6 120.7 646.5 121H649C653.4 121 657 124.6 657 129C657 133.4 653.4 137 649 137H615C608.9 137 604 132.1 604 126Z" fill="${p.cloud}"/>
      </g>
      <!-- Soft cloud right -->
      <g opacity="${p.name === 'dark' ? '0.58' : '0.78'}">
        <path d="M744 82C744 77.6 747.6 74 752 74C753.2 74 754.3 74.3 755.3 74.7C757 71.3 760.5 69 764.5 69C770.2 69 774.8 73.6 774.8 79.3C774.8 79.5 774.8 79.8 774.7 80H777C780.3 80 783 82.7 783 86C783 89.3 780.3 92 777 92H752C747.6 92 744 88.4 744 84V82Z" fill="${p.cloud}"/>
      </g>

      <!-- Twinkling sparkles -->
      <g class="twinkle-a">
        <path d="M626 58L628.6 65.4L636 68L628.6 70.6L626 78L623.4 70.6L616 68L623.4 65.4L626 58Z" fill="${amber.dot}"/>
      </g>
      <g class="twinkle-b">
        <path d="M764 130L766 135.5L771.5 137.5L766 139.5L764 145L762 139.5L756.5 137.5L762 135.5L764 130Z" fill="${coral.dot}"/>
      </g>
      <g class="twinkle-c">
        <circle cx="654" cy="48" r="3" fill="${mint.dot}"/>
        <circle cx="748" cy="46" r="2.5" fill="${lavender.dot}"/>
      </g>

      <!-- Cozy horizon line -->
      <rect x="614" y="182" width="168" height="4" rx="2" fill="${p.border}" opacity="0.85"/>

      <!-- Swaying sprout inside terracotta pot -->
      <g class="sway-plant">
        <path d="M698 144V104" stroke="${p.leaf}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M698 124C684 124 672 114 672 100C686 100 698 110 698 124Z" fill="${p.leafLight}"/>
        <path d="M698 115C712 115 724 104 724 89C710 89 698 100 698 115Z" fill="${p.leaf}"/>
        <path d="M698 124C689 120 682 113 678 106" stroke="${p.leaf}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
        <path d="M698 115C707 110 714 103 718 96" stroke="${p.leafLight}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
      </g>

      <!-- Terracotta pot -->
      <ellipse cx="698" cy="144" rx="24" ry="5" fill="${p.soil}"/>
      <path d="M674 146H722L716 182H680L674 146Z" fill="${p.pot}"/>
      <rect x="669" y="139" width="58" height="10" rx="5" fill="${p.potRim}"/>
      <!-- Cute happy face on the pot -->
      <circle cx="690" cy="162" r="2.1" fill="#3B231D"/>
      <circle cx="706" cy="162" r="2.1" fill="#3B231D"/>
      <path d="M693.5 167.5C695.2 170 700.8 170 702.5 167.5" stroke="#3B231D" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="685" cy="166" rx="2.6" ry="1.4" fill="#F7B5A5" opacity="0.65"/>
      <ellipse cx="711" cy="166" rx="2.6" ry="1.4" fill="#F7B5A5" opacity="0.65"/>
    </g>
  </g>

  <!-- Status Pill -->
  <g>
    <rect x="32" y="28" width="${statusWidth}" height="26" rx="13" fill="${mint.bg}" stroke="${mint.border}" stroke-width="1"/>
    <circle class="pulse-dot" cx="46" cy="41" r="4" fill="${mint.dot}"/>
    <text x="58" y="45" font-family="${SANS}" font-size="11.5" font-weight="600" fill="${mint.fg}">${escapeXml(profile.status)}</text>
  </g>

  <!-- Greeting + Animated waving vector hand -->
  <text x="32" y="84" font-family="${SANS}" font-size="14" font-weight="500" fill="${p.muted}">${escapeXml(greetText)}</text>
  <g transform="translate(${waveX}, 67)">
    <g class="wave-hand">
      <rect x="4" y="6" width="11" height="10" rx="4.5" fill="#F6BE65"/>
      <rect x="4.5" y="1.5" width="2.7" height="7" rx="1.35" fill="#F6BE65"/>
      <rect x="7.8" y="0.5" width="2.7" height="7.5" rx="1.35" fill="#F6BE65"/>
      <rect x="11.1" y="1.5" width="2.7" height="7" rx="1.35" fill="#F6BE65"/>
      <rect x="1.2" y="6.8" width="3.8" height="6.2" rx="1.8" transform="rotate(-24 1.2 6.8)" fill="#F6BE65"/>
      <path d="M5.5 11.5C6.8 13.5 12.2 13.5 13.5 11.5" stroke="#D99430" stroke-width="1" stroke-linecap="round" opacity="0.65"/>
    </g>
  </g>

  <!-- Display Name -->
  <text x="32" y="124" font-family="${SANS}" font-size="38" font-weight="800" letter-spacing="-0.8" fill="${p.ink}">${escapeXml(profile.name)}</text>

  <!-- Tagline -->
  <text x="32" y="150" font-family="${SANS}" font-size="14.5" font-weight="400" fill="${p.inkSoft}">${escapeXml(profile.tagline)}</text>

  <!-- Micro-badges -->
  ${badgeNodes}
</svg>`;
}

function buildMidBentoSvg(p) {
  const leftCardX = 1;
  const rightCardX = 427;
  const cardW = 412;
  const cardH = 242;

  const aboutTagW = Math.round(estimateTextWidth(profile.aboutTag || 'currently', 10.5) + 18);
  const stackTagW = Math.round(estimateTextWidth(profile.stackTag || 'toolbox', 10.5) + 18);
  const mint = getAccent(p, 'mint');
  const coral = getAccent(p, 'coral');

  const aboutRows = (profile.aboutItems || []).slice(0, 4).map((item, i) => {
    const ac = getAccent(p, item.accent);
    const y = 66 + i * 41;
    const text = item.text.length > 48 ? `${item.text.slice(0, 46).trimEnd()}...` : item.text;
    return `
      <g>
        <rect x="24" y="${y}" width="32" height="32" rx="10" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
        ${iconPath(item.icon, ac.fg, 17, 40, y + 16)}
        <text x="68" y="${y + 20}" font-family="${SANS}" font-size="12.5" font-weight="500" fill="${p.inkSoft}">${escapeXml(text)}</text>
      </g>`;
  }).join('');

  // Auto-wrap tech stack pills cleanly inside the right tile
  const innerStartX = rightCardX + 24;
  const innerMaxX = rightCardX + cardW - 24;
  let pillX = innerStartX;
  let pillY = 66;
  const pillH = 30;
  const gapX = 8;
  const gapY = 10;

  const stackPills = (profile.stack || []).map((item) => {
    const ac = getAccent(p, item.accent);
    const w = Math.ceil(estimateTextWidth(item.name, 12) + 32);
    if (pillX + w > innerMaxX && pillX > innerStartX) {
      pillX = innerStartX;
      pillY += pillH + gapY;
    }
    const x = pillX;
    const y = pillY;
    pillX += w + gapX;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${pillH}" rx="15" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
        <circle cx="${x + 13}" cy="${y + 15}" r="3.4" fill="${ac.dot}"/>
        <text x="${x + 22}" y="${y + 19}" font-family="${SANS}" font-size="12" font-weight="600" fill="${ac.fg}">${escapeXml(item.name)}</text>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="244" viewBox="0 0 840 244" fill="none" role="img" aria-label="${escapeXml(profile.aboutTitle)} and ${escapeXml(profile.stackTitle)}">
  <!-- Left Card: About -->
  <rect x="${leftCardX}" y="1" width="${cardW}" height="${cardH}" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <text x="24" y="39" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.ink}">${escapeXml(profile.aboutTitle)}</text>
  <rect x="${leftCardX + cardW - 24 - aboutTagW}" y="22" width="${aboutTagW}" height="22" rx="11" fill="${mint.bg}" stroke="${mint.border}" stroke-width="1"/>
  <text x="${leftCardX + cardW - 24 - aboutTagW / 2}" y="36.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${mint.fg}">${escapeXml(profile.aboutTag || 'currently')}</text>
  <line x1="24" y1="53" x2="${leftCardX + cardW - 24}" y2="53" stroke="${p.borderSoft}" stroke-width="1"/>
  ${aboutRows}

  <!-- Right Card: Tech Stack -->
  <rect x="${rightCardX}" y="1" width="${cardW}" height="${cardH}" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <text x="${rightCardX + 24}" y="39" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.ink}">${escapeXml(profile.stackTitle)}</text>
  <rect x="${rightCardX + cardW - 24 - stackTagW}" y="22" width="${stackTagW}" height="22" rx="11" fill="${coral.bg}" stroke="${coral.border}" stroke-width="1"/>
  <text x="${rightCardX + cardW - 24 - stackTagW / 2}" y="36.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${coral.fg}">${escapeXml(profile.stackTag || 'toolbox')}</text>
  <line x1="${rightCardX + 24}" y1="53" x2="${rightCardX + cardW - 24}" y2="53" stroke="${p.borderSoft}" stroke-width="1"/>
  ${stackPills}
  <line x1="${rightCardX + 24}" y1="198" x2="${rightCardX + cardW - 24}" y2="198" stroke="${p.borderSoft}" stroke-width="1"/>
  <circle cx="${rightCardX + 30}" cy="218" r="3" fill="${getAccent(p, 'amber').dot}"/>
  <text x="${rightCardX + 41}" y="222" font-family="${SANS}" font-size="11.5" font-style="italic" fill="${p.muted}">${escapeXml(profile.stackFooter)}</text>
</svg>`;
}

function buildSectionHeaderSvg(p) {
  const amber = getAccent(p, 'amber');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="36" viewBox="0 0 840 36" fill="none" role="img" aria-label="${escapeXml(profile.projectsHeading)}">
  <rect x="1" y="1" width="838" height="34" rx="12" fill="${p.cardAlt}" stroke="${p.borderSoft}" stroke-width="1"/>
  ${iconPath('spark', amber.fg, 16, 22, 18)}
  <text x="38" y="22.5" font-family="${SANS}" font-size="12.5" font-weight="700" letter-spacing="1" fill="${p.ink}">${escapeXml((profile.projectsHeading || '').toUpperCase())}</text>
  <text x="820" y="22" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.muted}">${escapeXml(profile.projectsSub || 'Click any card to explore')} &#8594;</text>
</svg>`;
}

function buildProjectCardSvg(p, project, index) {
  const ac = getAccent(p, project.accent);
  const tagW = Math.max(66, Math.round(estimateTextWidth(project.tag || 'Project', 10.5) + 18));
  const lines = wrapLines(project.description, 46, 2);
  const clipId = `projClip-${index}-${p.name}`;
  const glowId = `projGlow-${index}-${p.name}`;

  const descNodes = lines.map((line, i) =>
    `<text x="22" y="${80 + i * 19}" font-family="${SANS}" font-size="12.5" font-weight="400" fill="${p.inkSoft}">${escapeXml(line)}</text>`
  ).join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="412" height="152" viewBox="0 0 412 152" fill="none" role="img" aria-label="${escapeXml(project.name)} — ${escapeXml(project.description)}">
  <defs>
    <clipPath id="${clipId}">
      <rect x="1" y="1" width="410" height="150" rx="16"/>
    </clipPath>
    <radialGradient id="${glowId}" cx="100%" cy="0%" r="85%">
      <stop offset="0%" stop-color="${ac.dot}" stop-opacity="${p.name === 'dark' ? '0.18' : '0.14'}"/>
      <stop offset="100%" stop-color="${ac.dot}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="410" height="150" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <g clip-path="url(#${clipId})">
    <rect x="1" y="1" width="410" height="150" fill="url(#${glowId})"/>
    <!-- Colored top accent bar -->
    <rect x="0" y="0" width="412" height="4.5" fill="${ac.dot}"/>
  </g>

  <!-- Icon badge + repo name -->
  <rect x="22" y="20" width="34" height="34" rx="11" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  ${iconPath(project.icon, ac.fg, 18, 39, 37)}
  <text x="66" y="42" font-family="${SANS}" font-size="16" font-weight="700" fill="${p.ink}">${escapeXml(project.name)}</text>

  <!-- Tag pill -->
  <rect x="${390 - tagW}" y="26" width="${tagW}" height="22" rx="11" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  <text x="${390 - tagW / 2}" y="40.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${ac.fg}">${escapeXml(project.tag || 'Project')}</text>

  <!-- Description -->
  ${descNodes}

  <!-- Bottom divider and metadata row -->
  <line x1="22" y1="116" x2="390" y2="116" stroke="${p.borderSoft}" stroke-width="1"/>
  <circle cx="28" cy="133" r="4" fill="${ac.dot}"/>
  <text x="39" y="137" font-family="${MONO}" font-size="11.5" font-weight="500" fill="${p.inkSoft}">${escapeXml(project.language)}</text>
  <text x="390" y="137" text-anchor="end" font-family="${SANS}" font-size="11.5" font-weight="600" fill="${ac.fg}">Explore repo &#8599;</text>
</svg>`;
}

function buildSocialPillSvg(p, social) {
  const ac = getAccent(p, social.accent);
  const sub = social.sublabel.length > 21 ? `${social.sublabel.slice(0, 19)}...` : social.sublabel;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="54" viewBox="0 0 200 54" fill="none" role="img" aria-label="${escapeXml(social.label)} — ${escapeXml(social.sublabel)}">
  <rect x="1" y="1" width="198" height="52" rx="14" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <circle cx="28" cy="27" r="15" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  ${iconPath(social.icon, ac.fg, 16, 28, 27)}
  <text x="52" y="24" font-family="${SANS}" font-size="12.5" font-weight="700" fill="${p.ink}">${escapeXml(social.label)}</text>
  <text x="52" y="39" font-family="${SANS}" font-size="11" font-weight="400" fill="${p.muted}">${escapeXml(sub)}</text>
</svg>`;
}

function buildFooterSvg(p) {
  const coral = getAccent(p, 'coral');
  const amber = getAccent(p, 'amber');
  const mint = getAccent(p, 'mint');
  const lavender = getAccent(p, 'lavender');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="94" viewBox="0 0 840 94" fill="none" role="img" aria-label="${escapeXml(profile.footerTitle)}">
  <defs>
    <linearGradient id="footBg-${p.name}" x1="0" y1="0" x2="840" y2="94" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.footerA}"/>
      <stop offset="50%" stop-color="${p.footerB}"/>
      <stop offset="100%" stop-color="${p.footerC}"/>
    </linearGradient>
    <style>
      @keyframes floatHeart {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      @keyframes softTwinkle {
        0%, 100% { opacity: 0.9; transform: scale(1); }
        50% { opacity: 0.35; transform: scale(0.75); }
      }
      .f-heart { animation: floatHeart 3.4s ease-in-out infinite; }
      .f-spark-a { transform-box: fill-box; transform-origin: center; animation: softTwinkle 2.8s ease-in-out infinite; }
      .f-spark-b { transform-box: fill-box; transform-origin: center; animation: softTwinkle 3.5s ease-in-out 0.8s infinite; }
      @media (prefers-reduced-motion: reduce) {
        .f-heart, .f-spark-a, .f-spark-b { animation: none !important; }
      }
    </style>
  </defs>

  <rect x="1" y="1" width="838" height="92" rx="16" fill="url(#footBg-${p.name})" stroke="${p.border}" stroke-width="1.2"/>

  <!-- Left decorative sparkles and heart -->
  <g class="f-spark-a">
    <path d="M52 24L54.2 30.2L60.4 32.4L54.2 34.6L52 40.8L49.8 34.6L43.6 32.4L49.8 30.2L52 24Z" fill="${amber.dot}"/>
  </g>
  <g class="f-heart">
    ${iconPath('heart', coral.dot, 22, 92, 56)}
  </g>
  <circle cx="122" cy="30" r="3" fill="${mint.dot}" opacity="0.8"/>

  <!-- Center wholesome message -->
  <text x="420" y="42" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="700" fill="${p.ink}">${escapeXml(profile.footerTitle)}</text>
  <text x="420" y="65" text-anchor="middle" font-family="${SANS}" font-size="12.5" font-weight="400" fill="${p.inkSoft}">${escapeXml(profile.footerSub)}</text>

  <!-- Right decorative sparkles and heart -->
  <circle cx="718" cy="64" r="3" fill="${lavender.dot}" opacity="0.8"/>
  <g class="f-heart">
    ${iconPath('heart', mint.dot, 20, 748, 34)}
  </g>
  <g class="f-spark-b">
    <path d="M788 50L790.2 56.2L796.4 58.4L790.2 60.6L788 66.8L785.8 60.6L779.6 58.4L785.8 56.2L788 50Z" fill="${coral.dot}"/>
  </g>
</svg>`;
}

function validateSvg(filename, svg) {
  const trimmed = svg.trim();
  if (!trimmed.startsWith('<svg ') || !trimmed.endsWith('</svg>')) {
    throw new Error(`${filename}: missing <svg> root wrapper`);
  }
  const badAmp = trimmed.match(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g);
  if (badAmp) {
    throw new Error(`${filename}: found unescaped '&' entity`);
  }
  const tagRegex = /<\/?([a-zA-Z][\w:-]*)(?:\s[^<>]*?)?(\/?)>/g;
  const stack = [];
  let match;
  while ((match = tagRegex.exec(trimmed)) !== null) {
    const [full, tag, selfClose] = match;
    if (full.startsWith('<!--')) continue;
    if (selfClose === '/') continue;
    if (full.startsWith('</')) {
      const top = stack.pop();
      if (top !== tag) {
        throw new Error(`${filename}: mismatched closing tag </${tag}> (expected </${top}>)`);
      }
    } else {
      stack.push(tag);
    }
  }
  if (stack.length) {
    throw new Error(`${filename}: unclosed tags: ${stack.join(', ')}`);
  }
}

function writeSvgPair(baseName, renderer) {
  const files = [];
  for (const mode of ['dark', 'light']) {
    const filename = `${baseName}-${mode}.svg`;
    const svg = renderer(PALETTES[mode]);
    validateSvg(filename, svg);
    writeFileSync(join(assetsDir, filename), svg, 'utf8');
    files.push(filename);
  }
  return files;
}

const generated = [];
generated.push(...writeSvgPair('hero', buildHeroSvg));
generated.push(...writeSvgPair('bento-mid', buildMidBentoSvg));
generated.push(...writeSvgPair('section-projects', buildSectionHeaderSvg));

const projects = (profile.projects || []).slice(0, 4);
projects.forEach((proj, idx) => {
  generated.push(...writeSvgPair(`project-${idx + 1}`, (p) => buildProjectCardSvg(p, proj, idx + 1)));
});

const socials = (profile.socials || []).slice(0, 4);
socials.forEach((social, idx) => {
  generated.push(...writeSvgPair(`social-${idx + 1}`, (p) => buildSocialPillSvg(p, social)));
});

generated.push(...writeSvgPair('footer', buildFooterSvg));

function pictureTag(baseName, width, alt) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="./assets/${baseName}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="./assets/${baseName}-light.svg" />`,
    `  <img alt="${escapeXml(alt)}" src="./assets/${baseName}-light.svg" width="${width}" />`,
    `</picture>`
  ].join('\n');
}

function linkedPicture(baseName, width, alt, url) {
  return [
    `<a href="${escapeXml(url)}">`,
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="./assets/${baseName}-dark.svg" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="./assets/${baseName}-light.svg" />`,
    `    <img alt="${escapeXml(alt)}" src="./assets/${baseName}-light.svg" width="${width}" />`,
    `  </picture>`,
    `</a>`
  ].join('\n');
}

const readmeLines = [
  `<!--`,
  `  ✨ Lively & Wholesome Bento Grid — GitHub Profile README`,
  `  --------------------------------------------------------`,
  `  To customize:`,
  `    1. Edit profile.json with your name, bio, stack, projects, and links.`,
  `    2. Run: node scripts/build.mjs`,
  `    3. Push README.md and assets/ to your username/username repository!`,
  `  All graphics are static local SVGs with automatic GitHub Dark/Light mode support.`,
  `-->`,
  ``,
  `<p align="center">`,
  pictureTag('hero', 840, `${profile.name} — ${profile.tagline}`),
  `</p>`,
  ``,
  `<p align="center">`,
  pictureTag('bento-mid', 840, `${profile.aboutTitle} and ${profile.stackTitle}`),
  `</p>`,
  ``,
  `<p align="center">`,
  pictureTag('section-projects', 840, profile.projectsHeading),
  `</p>`,
  ``,
  `<p align="center">`,
  linkedPicture('project-1', 412, projects[0]?.name || 'Project 1', projects[0]?.url || '#'),
  `&nbsp;`,
  linkedPicture('project-2', 412, projects[1]?.name || 'Project 2', projects[1]?.url || '#'),
  `</p>`,
  ``,
  `<p align="center">`,
  linkedPicture('project-3', 412, projects[2]?.name || 'Project 3', projects[2]?.url || '#'),
  `&nbsp;`,
  linkedPicture('project-4', 412, projects[3]?.name || 'Project 4', projects[3]?.url || '#'),
  `</p>`,
  ``,
  `<p align="center">`,
  socials.map((s, idx) => linkedPicture(`social-${idx + 1}`, 200, `${s.label} — ${s.sublabel}`, s.url)).join('\n&nbsp;\n'),
  `</p>`,
  ``,
  `<p align="center">`,
  pictureTag('footer', 840, profile.footerTitle),
  `</p>`,
  ``
];

writeFileSync(join(rootDir, 'README.md'), readmeLines.join('\n'), 'utf8');

console.log(`Built ${generated.length} validated SVGs in assets/ and updated README.md.`);
generated.forEach((f) => console.log(`  - assets/${f}`));
