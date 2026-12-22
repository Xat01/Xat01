import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const assetsDir = join(rootDir, 'assets');
const profilePath = join(rootDir, 'profile.json');

const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
mkdirSync(assetsDir, { recursive: true });

let avatarDataUri = null;
if (profile.avatarFile) {
  const avPath = join(rootDir, profile.avatarFile);
  const avBuf = readFileSync(avPath);
  avatarDataUri = `data:image/png;base64,${avBuf.toString('base64')}`;
}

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
    track: '#EFE6DA',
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
    track: '#252336',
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
      current = word;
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
    case 'compass':
      return wrap(`
        <circle cx="12" cy="12" r="8.5" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="1.8"/>
        <path d="M15.8 8.2L13.5 13.5L8.2 15.8L10.5 10.5L15.8 8.2Z" fill="${color}" opacity="0.45" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>
      `);
    case 'layers':
      return wrap(`
        <path d="M12 4L20 8L12 12L4 8L12 4Z" fill="${color}" opacity="0.24" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M4 12.2L12 16.2L20 12.2" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M4 16.4L12 20.4L20 16.4" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      `);
    case 'chart':
      return wrap(`
        <rect x="4" y="13" width="3.8" height="7" rx="1.2" fill="${color}" opacity="0.5"/>
        <rect x="10.1" y="8" width="3.8" height="12" rx="1.2" fill="${color}" opacity="0.75"/>
        <rect x="16.2" y="4.5" width="3.8" height="15.5" rx="1.2" fill="${color}"/>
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
    const ac = [lavender, coral, amber][idx % 3];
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
  const waveX = Math.round(122 + estimateTextWidth(greetText, 14) + 10);

  const lines = (profile.tickerLines && profile.tickerLines.length === 3)
    ? profile.tickerLines
    : [profile.tagline, 'Building thoughtful open-source projects', 'Always happy to chat & collaborate'];

  const avatarMarkup = avatarDataUri
    ? `<!-- Avatar with rotating pastel halo ring and live dot -->
  <g>
    <g class="halo-spin">
      <circle cx="68" cy="106" r="39" fill="none" stroke="url(#avatarHalo-${p.name})" stroke-width="3.2" stroke-dasharray="14 6" stroke-linecap="round"/>
    </g>
    <circle cx="68" cy="106" r="35.5" fill="${p.card}" stroke="${p.card}" stroke-width="2.5"/>
    <image x="34" y="72" width="68" height="68" href="${avatarDataUri}" xlink:href="${avatarDataUri}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip-${p.name})"/>
    <circle class="pulse-dot" cx="93" cy="131" r="6" fill="${mint.dot}" stroke="${p.card}" stroke-width="2.5"/>
  </g>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="840" height="220" viewBox="0 0 840 220" fill="none" role="img" aria-label="${escapeXml(profile.name)} — ${escapeXml(profile.tagline)}">
  <defs>
    <linearGradient id="heroBg-${p.name}" x1="0" y1="0" x2="840" y2="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.heroA}"/>
      <stop offset="52%" stop-color="${p.heroB}"/>
      <stop offset="100%" stop-color="${p.heroC}"/>
    </linearGradient>
    <linearGradient id="avatarHalo-${p.name}" x1="29" y1="67" x2="107" y2="145" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${coral.dot}"/>
      <stop offset="35%" stop-color="${amber.dot}"/>
      <stop offset="70%" stop-color="${mint.dot}"/>
      <stop offset="100%" stop-color="${lavender.dot}"/>
    </linearGradient>
    <clipPath id="avatarClip-${p.name}">
      <circle cx="68" cy="106" r="34"/>
    </clipPath>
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
    <clipPath id="tickerClip-${p.name}">
      <rect x="120" y="126" width="468" height="26"/>
    </clipPath>
    <style>
      @keyframes spinHalo {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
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
      @keyframes cloudDriftA {
        0%, 100% { transform: translateX(0px); }
        50% { transform: translateX(9px); }
      }
      @keyframes cloudDriftB {
        0%, 100% { transform: translateX(0px); }
        50% { transform: translateX(-8px); }
      }
      @keyframes swayLeaf {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(3deg); }
      }
      @keyframes tickerCycle {
        0% { opacity: 0; transform: translateY(8px); }
        5% { opacity: 1; transform: translateY(0px); }
        28% { opacity: 1; transform: translateY(0px); }
        33.33% { opacity: 0; transform: translateY(-8px); }
        100% { opacity: 0; transform: translateY(-8px); }
      }
      .halo-spin { transform-origin: 68px 106px; animation: spinHalo 16s linear infinite; }
      .wave-hand { transform-origin: 10px 14px; animation: wave 3.2s ease-in-out infinite; }
      .pulse-dot { transform-box: fill-box; transform-origin: center; animation: pulseDot 2.4s ease-in-out infinite; }
      .twinkle-a { transform-box: fill-box; transform-origin: center; animation: twinkle 3.1s ease-in-out infinite; }
      .twinkle-b { transform-box: fill-box; transform-origin: center; animation: twinkle 3.8s ease-in-out 0.9s infinite; }
      .twinkle-c { transform-box: fill-box; transform-origin: center; animation: twinkle 2.7s ease-in-out 1.4s infinite; }
      .float-scene { animation: floatSlow 5.2s ease-in-out infinite; }
      .cloud-a { animation: cloudDriftA 7.5s ease-in-out infinite; }
      .cloud-b { animation: cloudDriftB 8.2s ease-in-out infinite; }
      .sway-plant { transform-origin: 698px 142px; animation: swayLeaf 4.4s ease-in-out infinite; }
      .ticker-1 { animation: tickerCycle 12s ease-in-out -0.6s infinite; }
      .ticker-2 { animation: tickerCycle 12s ease-in-out -8.6s infinite; }
      .ticker-3 { animation: tickerCycle 12s ease-in-out -4.6s infinite; }
      @media (prefers-reduced-motion: reduce) {
        .halo-spin, .wave-hand, .pulse-dot, .twinkle-a, .twinkle-b, .twinkle-c, .float-scene, .cloud-a, .cloud-b, .sway-plant, .ticker-1, .ticker-2, .ticker-3 { animation: none !important; }
        .ticker-1 { opacity: 1 !important; transform: none !important; }
        .ticker-2, .ticker-3 { opacity: 0 !important; }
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

    <!-- Cozy animated scene: rising sun, drifting clouds, potted sprout, twinkling sparkles -->
    <g class="float-scene">
      <circle cx="700" cy="108" r="82" fill="url(#sunAura-${p.name})"/>
      <circle cx="700" cy="104" r="46" fill="${p.sunCore}" opacity="${p.name === 'dark' ? '0.28' : '0.55'}"/>
      <circle cx="700" cy="104" r="34" fill="${p.sunCore}" opacity="${p.name === 'dark' ? '0.48' : '0.88'}"/>

      <g class="cloud-a" opacity="${p.name === 'dark' ? '0.68' : '0.86'}">
        <path d="M604 126C604 119.4 609.4 114 616 114C617.3 114 618.5 114.2 619.7 114.6C621.8 109.6 626.8 106 632.6 106C640.3 106 646.6 112.3 646.6 120C646.6 120.3 646.6 120.7 646.5 121H649C653.4 121 657 124.6 657 129C657 133.4 653.4 137 649 137H615C608.9 137 604 132.1 604 126Z" fill="${p.cloud}"/>
      </g>
      <g class="cloud-b" opacity="${p.name === 'dark' ? '0.58' : '0.78'}">
        <path d="M744 82C744 77.6 747.6 74 752 74C753.2 74 754.3 74.3 755.3 74.7C757 71.3 760.5 69 764.5 69C770.2 69 774.8 73.6 774.8 79.3C774.8 79.5 774.8 79.8 774.7 80H777C780.3 80 783 82.7 783 86C783 89.3 780.3 92 777 92H752C747.6 92 744 88.4 744 84V82Z" fill="${p.cloud}"/>
      </g>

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

      <rect x="614" y="182" width="168" height="4" rx="2" fill="${p.border}" opacity="0.85"/>

      <g class="sway-plant">
        <path d="M698 144V104" stroke="${p.leaf}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M698 124C684 124 672 114 672 100C686 100 698 110 698 124Z" fill="${p.leafLight}"/>
        <path d="M698 115C712 115 724 104 724 89C710 89 698 100 698 115Z" fill="${p.leaf}"/>
        <path d="M698 124C689 120 682 113 678 106" stroke="${p.leaf}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
        <path d="M698 115C707 110 714 103 718 96" stroke="${p.leafLight}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
      </g>

      <ellipse cx="698" cy="144" rx="24" ry="5" fill="${p.soil}"/>
      <path d="M674 146H722L716 182H680L674 146Z" fill="${p.pot}"/>
      <rect x="669" y="139" width="58" height="10" rx="5" fill="${p.potRim}"/>
      <circle cx="690" cy="162" r="2.1" fill="#3B231D"/>
      <circle cx="706" cy="162" r="2.1" fill="#3B231D"/>
      <path d="M693.5 167.5C695.2 170 700.8 170 702.5 167.5" stroke="#3B231D" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="685" cy="166" rx="2.6" ry="1.4" fill="#F7B5A5" opacity="0.65"/>
      <ellipse cx="711" cy="166" rx="2.6" ry="1.4" fill="#F7B5A5" opacity="0.65"/>
    </g>
  </g>

  <!-- Status Pill -->
  <g>
    <rect x="32" y="24" width="${statusWidth}" height="26" rx="13" fill="${mint.bg}" stroke="${mint.border}" stroke-width="1"/>
    <circle class="pulse-dot" cx="46" cy="37" r="4" fill="${mint.dot}"/>
    <text x="58" y="41" font-family="${SANS}" font-size="11.5" font-weight="600" fill="${mint.fg}">${escapeXml(profile.status)}</text>
  </g>

  ${avatarMarkup}

  <!-- Greeting + Animated waving hand -->
  <text x="122" y="81" font-family="${SANS}" font-size="14" font-weight="500" fill="${p.muted}">${escapeXml(greetText)}</text>
  <g transform="translate(${waveX}, 64)">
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
  <text x="122" y="117" font-family="${SANS}" font-size="33" font-weight="800" letter-spacing="-0.7" fill="${p.ink}">${escapeXml(profile.name)}</text>

  <!-- Animated cycling 3-line ticker -->
  <g clip-path="url(#tickerClip-${p.name})">
    <text class="ticker-1" x="122" y="143" font-family="${SANS}" font-size="13.2" font-weight="400" fill="${p.inkSoft}">${escapeXml(lines[0])}</text>
    <text class="ticker-2" x="122" y="143" font-family="${SANS}" font-size="13.2" font-weight="400" fill="${p.inkSoft}">${escapeXml(lines[1])}</text>
    <text class="ticker-3" x="122" y="143" font-family="${SANS}" font-size="13.2" font-weight="400" fill="${p.inkSoft}">${escapeXml(lines[2])}</text>
  </g>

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

  const innerStartX = rightCardX + 24;
  const innerMaxX = rightCardX + cardW - 24;
  let pillX = innerStartX;
  let pillY = 66;
  const pillH = 30;
  const gapX = 8;
  const gapY = 10;

  const stackPills = (profile.stack || []).map((item, idx) => {
    const ac = getAccent(p, item.accent);
    const w = Math.ceil(estimateTextWidth(item.name, 12) + 32);
    if (pillX + w > innerMaxX && pillX > innerStartX) {
      pillX = innerStartX;
      pillY += pillH + gapY;
    }
    const x = pillX;
    const y = pillY;
    pillX += w + gapX;
    const delay = (idx * 0.35).toFixed(2);
    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${pillH}" rx="15" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
        <circle class="breathe-dot" style="animation-delay:${delay}s" cx="${x + 13}" cy="${y + 15}" r="3.4" fill="${ac.dot}"/>
        <text x="${x + 22}" y="${y + 19}" font-family="${SANS}" font-size="12" font-weight="600" fill="${ac.fg}">${escapeXml(item.name)}</text>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="244" viewBox="0 0 840 244" fill="none" role="img" aria-label="${escapeXml(profile.aboutTitle)} and ${escapeXml(profile.stackTitle)}">
  <defs>
    <linearGradient id="midSweep-${p.name}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${p.name === 'dark' ? '0.07' : '0.35'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="midLeftClip-${p.name}"><rect x="${leftCardX}" y="1" width="${cardW}" height="${cardH}" rx="16"/></clipPath>
    <clipPath id="midRightClip-${p.name}"><rect x="${rightCardX}" y="1" width="${cardW}" height="${cardH}" rx="16"/></clipPath>
    <style>
      @keyframes breathe {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(1.3); }
      }
      @keyframes shimmerSweep {
        0% { transform: translateX(-180px); }
        38%, 100% { transform: translateX(520px); }
      }
      .breathe-dot { transform-box: fill-box; transform-origin: center; animation: breathe 3.4s ease-in-out infinite; }
      .shimmer-bar { animation: shimmerSweep 6.5s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .breathe-dot, .shimmer-bar { animation: none !important; }
        .shimmer-bar { opacity: 0 !important; }
      }
    </style>
  </defs>

  <!-- Left Card: About -->
  <rect x="${leftCardX}" y="1" width="${cardW}" height="${cardH}" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <g clip-path="url(#midLeftClip-${p.name})">
    <rect class="shimmer-bar" x="0" y="0" width="120" height="52" fill="url(#midSweep-${p.name})"/>
  </g>
  <text x="24" y="39" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.ink}">${escapeXml(profile.aboutTitle)}</text>
  <rect x="${leftCardX + cardW - 24 - aboutTagW}" y="22" width="${aboutTagW}" height="22" rx="11" fill="${mint.bg}" stroke="${mint.border}" stroke-width="1"/>
  <text x="${leftCardX + cardW - 24 - aboutTagW / 2}" y="36.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${mint.fg}">${escapeXml(profile.aboutTag || 'currently')}</text>
  <line x1="24" y1="53" x2="${leftCardX + cardW - 24}" y2="53" stroke="${p.borderSoft}" stroke-width="1"/>
  ${aboutRows}

  <!-- Right Card: Tech Stack -->
  <rect x="${rightCardX}" y="1" width="${cardW}" height="${cardH}" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <g clip-path="url(#midRightClip-${p.name})">
    <rect class="shimmer-bar" style="animation-delay:1.4s" x="${rightCardX}" y="0" width="120" height="52" fill="url(#midSweep-${p.name})"/>
  </g>
  <text x="${rightCardX + 24}" y="39" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.ink}">${escapeXml(profile.stackTitle)}</text>
  <rect x="${rightCardX + cardW - 24 - stackTagW}" y="22" width="${stackTagW}" height="22" rx="11" fill="${coral.bg}" stroke="${coral.border}" stroke-width="1"/>
  <text x="${rightCardX + cardW - 24 - stackTagW / 2}" y="36.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${coral.fg}">${escapeXml(profile.stackTag || 'toolbox')}</text>
  <line x1="${rightCardX + 24}" y1="53" x2="${rightCardX + cardW - 24}" y2="53" stroke="${p.borderSoft}" stroke-width="1"/>
  ${stackPills}
  <line x1="${rightCardX + 24}" y1="198" x2="${rightCardX + cardW - 24}" y2="198" stroke="${p.borderSoft}" stroke-width="1"/>
  <circle class="breathe-dot" cx="${rightCardX + 30}" cy="218" r="3" fill="${getAccent(p, 'amber').dot}"/>
  <text x="${rightCardX + 41}" y="222" font-family="${SANS}" font-size="11.5" font-style="italic" fill="${p.muted}">${escapeXml(profile.stackFooter)}</text>
</svg>`;
}

function buildQuestsSvg(p) {
  const lavender = getAccent(p, 'lavender');
  const tagW = Math.round(estimateTextWidth(profile.questsTag || 'leveling up', 10.5) + 18);
  const quests = (profile.quests || []).slice(0, 4);

  const clipDefs = [];
  const tiles = quests.map((q, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 24 + col * 400;
    const y = 64 + row * 52;
    const w = 392;
    const h = 44;
    const ac = getAccent(p, q.accent);
    const badgeW = Math.max(66, Math.round(estimateTextWidth(q.status, 10) + 16));
    const barX = x + 14;
    const barY = y + 30;
    const barW = w - 28;
    const pct = Math.max(5, Math.min(100, Number(q.progress) || 0));
    const fillW = Math.round((barW * pct) / 100);
    const clipId = `qFill-${i}-${p.name}`;
    const delay = (i * 0.65).toFixed(2);

    clipDefs.push(`<clipPath id="${clipId}"><rect x="${barX}" y="${barY}" width="${fillW}" height="6" rx="3"/></clipPath>`);

    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${p.cardAlt}" stroke="${p.borderSoft}" stroke-width="1"/>
        <circle cx="${x + 18}" cy="${y + 16}" r="3.4" fill="${ac.dot}"/>
        <text x="${x + 28}" y="${y + 20}" font-family="${SANS}" font-size="12" font-weight="600" fill="${p.ink}">${escapeXml(q.name)}</text>
        <rect x="${x + w - 12 - badgeW}" y="${y + 7}" width="${badgeW}" height="18" rx="9" fill="${ac.bg}" stroke="${ac.border}" stroke-width="0.9"/>
        <text x="${x + w - 12 - badgeW / 2}" y="${y + 19}" text-anchor="middle" font-family="${MONO}" font-size="9.5" font-weight="600" fill="${ac.fg}">${escapeXml(q.status)}</text>
        <rect x="${barX}" y="${barY}" width="${barW}" height="6" rx="3" fill="${p.track}"/>
        <rect x="${barX}" y="${barY}" width="${fillW}" height="6" rx="3" fill="${ac.dot}"/>
        <g clip-path="url(#${clipId})">
          <rect class="bar-shine" style="animation-delay:${delay}s" x="${barX - 70}" y="${barY}" width="70" height="6" fill="url(#qShine-${p.name})"/>
        </g>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="174" viewBox="0 0 840 174" fill="none" role="img" aria-label="${escapeXml(profile.questsTitle)}">
  <defs>
    <linearGradient id="qShine-${p.name}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${p.name === 'dark' ? '0.52' : '0.68'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    ${clipDefs.join('\n    ')}
    <style>
      @keyframes barShine {
        0% { transform: translateX(0px); }
        55%, 100% { transform: translateX(460px); }
      }
      .bar-shine { animation: barShine 4.2s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .bar-shine { animation: none !important; opacity: 0 !important; }
      }
    </style>
  </defs>

  <rect x="1" y="1" width="838" height="172" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  ${iconPath('compass', lavender.fg, 18, 34, 32)}
  <text x="50" y="37" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.ink}">${escapeXml(profile.questsTitle)}</text>
  <rect x="${816 - tagW}" y="21" width="${tagW}" height="22" rx="11" fill="${lavender.bg}" stroke="${lavender.border}" stroke-width="1"/>
  <text x="${816 - tagW / 2}" y="35.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${lavender.fg}">${escapeXml(profile.questsTag || 'leveling up')}</text>
  <line x1="24" y1="51" x2="816" y2="51" stroke="${p.borderSoft}" stroke-width="1"/>
  ${tiles}
</svg>`;
}

function buildSectionHeaderSvg(p, heading, sub, iconName, accentKey) {
  const ac = getAccent(p, accentKey);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="36" viewBox="0 0 840 36" fill="none" role="img" aria-label="${escapeXml(heading)}">
  <rect x="1" y="1" width="838" height="34" rx="12" fill="${p.cardAlt}" stroke="${p.borderSoft}" stroke-width="1"/>
  ${iconPath(iconName, ac.fg, 16, 22, 18)}
  <text x="38" y="22.5" font-family="${SANS}" font-size="12.5" font-weight="700" letter-spacing="1" fill="${p.ink}">${escapeXml((heading || '').toUpperCase())}</text>
  <text x="820" y="22" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.muted}">${escapeXml(sub || 'Click any card to explore')} &#8594;</text>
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
    <rect x="0" y="0" width="412" height="4.5" fill="${ac.dot}"/>
  </g>

  <rect x="22" y="20" width="34" height="34" rx="11" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  ${iconPath(project.icon, ac.fg, 18, 39, 37)}
  <text x="66" y="42" font-family="${SANS}" font-size="16" font-weight="700" fill="${p.ink}">${escapeXml(project.name)}</text>

  <rect x="${390 - tagW}" y="26" width="${tagW}" height="22" rx="11" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  <text x="${390 - tagW / 2}" y="40.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${ac.fg}">${escapeXml(project.tag || 'Project')}</text>

  ${descNodes}

  <!-- Bottom divider and metadata row -->
  <line x1="22" y1="116" x2="390" y2="116" stroke="${p.borderSoft}" stroke-width="1"/>
  <circle cx="28" cy="133" r="4" fill="${ac.dot}"/>
  <text x="39" y="137" font-family="${MONO}" font-size="11.5" font-weight="500" fill="${p.inkSoft}">${escapeXml(project.language)}</text>
  <text x="390" y="137" text-anchor="end" font-family="${SANS}" font-size="11.5" font-weight="600" fill="${ac.fg}">Explore repo &#8599;</text>
</svg>`;
}

function buildActionCardSvg(p, action, index) {
  const ac = getAccent(p, action.accent);
  const clipId = `actClip-${index}-${p.name}`;
  const glowId = `actGlow-${index}-${p.name}`;
  const delay = (index * 0.45).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="272" height="96" viewBox="0 0 272 96" fill="none" role="img" aria-label="${escapeXml(action.title)} — ${escapeXml(action.subtitle)}">
  <defs>
    <clipPath id="${clipId}">
      <rect x="1" y="1" width="270" height="94" rx="15"/>
    </clipPath>
    <radialGradient id="${glowId}" cx="100%" cy="0%" r="85%">
      <stop offset="0%" stop-color="${ac.dot}" stop-opacity="${p.name === 'dark' ? '0.2' : '0.15'}"/>
      <stop offset="100%" stop-color="${ac.dot}" stop-opacity="0"/>
    </radialGradient>
    <style>
      @keyframes nudgeArrow {
        0%, 60%, 100% { transform: translateX(0px); }
        30% { transform: translateX(3.5px); }
      }
      .nudge-arrow { animation: nudgeArrow 2.8s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .nudge-arrow { animation: none !important; }
      }
    </style>
  </defs>

  <rect x="1" y="1" width="270" height="94" rx="15" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <g clip-path="url(#${clipId})">
    <rect x="1" y="1" width="270" height="94" fill="url(#${glowId})"/>
    <rect x="0" y="0" width="272" height="4" fill="${ac.dot}"/>
  </g>

  <rect x="16" y="16" width="32" height="32" rx="10" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  ${iconPath(action.icon, ac.fg, 17, 32, 32)}
  <text x="58" y="30" font-family="${SANS}" font-size="13.5" font-weight="700" fill="${p.ink}">${escapeXml(action.title)}</text>
  <text x="58" y="45" font-family="${SANS}" font-size="11.2" font-weight="400" fill="${p.muted}">${escapeXml(action.subtitle)}</text>

  <line x1="16" y1="62" x2="256" y2="62" stroke="${p.borderSoft}" stroke-width="1"/>
  <text x="16" y="81" font-family="${SANS}" font-size="11.5" font-weight="600" fill="${ac.fg}">${escapeXml(action.cta)}</text>
  <g class="nudge-arrow" style="animation-delay:${delay}s">
    <text x="252" y="81" text-anchor="end" font-family="${SANS}" font-size="13" font-weight="700" fill="${ac.fg}">&#8594;</text>
  </g>
</svg>`;
}

function buildDrawerBarSvg(p, label, iconName, accentKey, idx) {
  const ac = getAccent(p, accentKey);
  const pillW = 132;
  const pillX = 800 - 16 - pillW;
  const delay = (idx * 0.6).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="46" viewBox="0 0 800 46" fill="none" role="img" aria-label="${escapeXml(label)}">
  <defs>
    <style>
      @keyframes bounceChev {
        0%, 60%, 100% { transform: translateY(0px); }
        30% { transform: translateY(2.2px); }
      }
      .bounce-chev { animation: bounceChev 2.6s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .bounce-chev { animation: none !important; }
      }
    </style>
  </defs>

  <rect x="1" y="1" width="798" height="44" rx="13" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  <rect x="14" y="9" width="28" height="28" rx="9" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  ${iconPath(iconName, ac.fg, 16, 28, 23)}
  <text x="52" y="27.5" font-family="${SANS}" font-size="13" font-weight="700" fill="${p.ink}">${escapeXml(label)}</text>

  <rect x="${pillX}" y="11" width="${pillW}" height="24" rx="12" fill="${ac.bg}" stroke="${ac.border}" stroke-width="1"/>
  <text x="${pillX + 56}" y="26.5" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${ac.fg}">Click to expand</text>
  <g class="bounce-chev" style="animation-delay:${delay}s">
    <text x="${pillX + 114}" y="26.5" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="700" fill="${ac.fg}">&#9662;</text>
  </g>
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

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="98" viewBox="0 0 840 98" fill="none" role="img" aria-label="${escapeXml(profile.footerTitle)}">
  <defs>
    <linearGradient id="footBg-${p.name}" x1="0" y1="0" x2="840" y2="98" gradientUnits="userSpaceOnUse">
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

  <rect x="1" y="1" width="838" height="96" rx="16" fill="url(#footBg-${p.name})" stroke="${p.border}" stroke-width="1.2"/>

  <!-- Left decorative sparkles and heart -->
  <g class="f-spark-a">
    <path d="M52 24L54.2 30.2L60.4 32.4L54.2 34.6L52 40.8L49.8 34.6L43.6 32.4L49.8 30.2L52 24Z" fill="${amber.dot}"/>
  </g>
  <g class="f-heart">
    ${iconPath('heart', coral.dot, 22, 90, 58)}
  </g>
  <circle cx="118" cy="30" r="3" fill="${mint.dot}" opacity="0.8"/>

  <!-- Center wholesome message -->
  <text x="420" y="37" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="700" fill="${p.ink}">${escapeXml(profile.footerTitle)}</text>
  <text x="420" y="57" text-anchor="middle" font-family="${SANS}" font-size="12.5" font-weight="400" fill="${p.inkSoft}">${escapeXml(profile.footerSub)}</text>

  <!-- Inviting Say hi CTA pill -->
  <rect x="376" y="66" width="88" height="22" rx="11" fill="${coral.bg}" stroke="${coral.border}" stroke-width="1"/>
  <text x="420" y="80.5" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="700" fill="${coral.fg}">Say hi &#8599;</text>

  <!-- Right decorative sparkles and heart -->
  <circle cx="722" cy="66" r="3" fill="${lavender.dot}" opacity="0.8"/>
  <g class="f-heart">
    ${iconPath('heart', mint.dot, 20, 750, 34)}
  </g>
  <g class="f-spark-b">
    <path d="M788 52L790.2 58.2L796.4 60.4L790.2 62.6L788 68.8L785.8 62.6L779.6 60.4L785.8 58.2L788 52Z" fill="${coral.dot}"/>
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
generated.push(...writeSvgPair('quests', buildQuestsSvg));
generated.push(...writeSvgPair('section-projects', (p) => buildSectionHeaderSvg(p, profile.projectsHeading, profile.projectsSub, 'spark', 'amber')));

const projects = (profile.projects || []).slice(0, 4);
projects.forEach((proj, idx) => {
  generated.push(...writeSvgPair(`project-${idx + 1}`, (p) => buildProjectCardSvg(p, proj, idx + 1)));
});

generated.push(...writeSvgPair('section-actions', (p) => buildSectionHeaderSvg(p, profile.actionsHeading, profile.actionsSub, 'chat', 'coral')));

const actions = (profile.actions || []).slice(0, 3);
actions.forEach((action, idx) => {
  generated.push(...writeSvgPair(`action-${idx + 1}`, (p) => buildActionCardSvg(p, action, idx + 1)));
});

generated.push(...writeSvgPair('drawer-toolkit', (p) => buildDrawerBarSvg(p, profile.drawers?.toolkitLabel || 'Explore Full Toolkit', 'layers', 'sky', 0)));
generated.push(...writeSvgPair('drawer-stats', (p) => buildDrawerBarSvg(p, profile.drawers?.statsLabel || 'Peek at Live GitHub Stats', 'chart', 'mint', 1)));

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

const toolkitRows = (profile.toolkitMatrix || [])
  .map(([area, tools]) => `| **${area}** | ${tools} |`)
  .join('\n');

const courseBullets = (profile.courses || [])
  .map((c) => `- ${c}`)
  .join('\n');

const username = profile.username || 'Xat01';
const gsHeroUrl = profile.gitskins?.heroUrl || '';
const gsSocialUrl = profile.gitskins?.socialUrl || '';

const gsHeroBlock = gsHeroUrl
  ? [
      `<p align="center">`,
      `  <a href="https://github.com/${username}">`,
      `    <img src="${escapeXml(gsHeroUrl)}" alt="${username} GitSkins live neon hero card" width="820" />`,
      `  </a>`,
      `</p>`,
      ``
    ]
  : [];

const gsSocialBlock = gsSocialUrl
  ? [
      `<p align="center">`,
      `  <a href="https://github.com/${username}">`,
      `    <img src="${escapeXml(gsSocialUrl)}" alt="${username} GitSkins social banner" width="840" />`,
      `  </a>`,
      `</p>`,
      ``
    ]
  : [];

const readmeLines = [
  `<!--`,
  `  ✨ Interactive Lively & Wholesome Bento Grid — GitHub Profile README`,
  `  --------------------------------------------------------------------`,
  `  To customize:`,
  `    1. Edit profile.json with your bio, quests, projects, actions, and links.`,
  `    2. Run: node scripts/build.mjs`,
  `    3. Push README.md and assets/ to your username/username repository!`,
  `  All core graphics are static local SVGs with automatic GitHub Dark/Light mode support.`,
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
  pictureTag('quests', 840, profile.questsTitle),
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
  pictureTag('section-actions', 840, profile.actionsHeading),
  `</p>`,
  ``,
  `<p align="center">`,
  actions.map((a, idx) => linkedPicture(`action-${idx + 1}`, 272, `${a.title} — ${a.subtitle}`, a.url)).join('\n&nbsp;\n'),
  `</p>`,
  ``,
  `<details>`,
  `<summary>`,
  pictureTag('drawer-toolkit', 800, profile.drawers?.toolkitLabel || 'Explore Full Toolkit'),
  `</summary>`,
  ``,
  `| Area | Tools & Topics |`,
  `| --- | --- |`,
  toolkitRows,
  ``,
  `**Selected Coursework**`,
  ``,
  courseBullets,
  ``,
  `</details>`,
  ``,
  `<details>`,
  `<summary>`,
  pictureTag('drawer-stats', 800, profile.drawers?.statsLabel || 'Peek at Live GitHub Stats'),
  `</summary>`,
  ``,
  ...gsHeroBlock,
  `<p align="center">`,
  `  <picture>`,
  `    <source media="(prefers-color-scheme: dark)" srcset="https://github-readme-stats.vercel.app/api?username=${username}&show_icons=true&hide_border=true&bg_color=171622&title_color=FAF7F2&text_color=C9C2BA&icon_color=6EE0AE" />`,
  `    <source media="(prefers-color-scheme: light)" srcset="https://github-readme-stats.vercel.app/api?username=${username}&show_icons=true&hide_border=true&bg_color=FFFDF9&title_color=292524&text_color=57504A&icon_color=237A55" />`,
  `    <img height="158" alt="GitHub profile stats for ${username}" src="https://github-readme-stats.vercel.app/api?username=${username}&show_icons=true&hide_border=true&bg_color=FFFDF9&title_color=292524&text_color=57504A&icon_color=237A55" />`,
  `  </picture>`,
  `  &nbsp;`,
  `  <picture>`,
  `    <source media="(prefers-color-scheme: dark)" srcset="https://github-readme-stats.vercel.app/api/top-langs/?username=${username}&layout=compact&hide_border=true&bg_color=171622&title_color=FAF7F2&text_color=C9C2BA" />`,
  `    <source media="(prefers-color-scheme: light)" srcset="https://github-readme-stats.vercel.app/api/top-langs/?username=${username}&layout=compact&hide_border=true&bg_color=FFFDF9&title_color=292524&text_color=57504A" />`,
  `    <img height="158" alt="Top languages for ${username}" src="https://github-readme-stats.vercel.app/api/top-langs/?username=${username}&layout=compact&hide_border=true&bg_color=FFFDF9&title_color=292524&text_color=57504A" />`,
  `  </picture>`,
  `</p>`,
  ``,
  `<p align="center">`,
  `  <picture>`,
  `    <source media="(prefers-color-scheme: dark)" srcset="https://github-readme-streak-stats.demolab.com?user=${username}&hide_border=true&background=171622&ring=6EE0AE&fire=FF9E87&currStreakLabel=6EE0AE&sideLabels=C9C2BA&dates=928AA1&currStreakNum=FAF7F2&sideNums=FAF7F2" />`,
  `    <source media="(prefers-color-scheme: light)" srcset="https://github-readme-streak-stats.demolab.com?user=${username}&hide_border=true&background=FFFDF9&ring=39A978&fire=E8735A&currStreakLabel=237A55&sideLabels=57504A&dates=847A72&currStreakNum=292524&sideNums=292524" />`,
  `    <img alt="GitHub contribution streak for ${username}" src="https://github-readme-streak-stats.demolab.com?user=${username}&hide_border=true&background=FFFDF9&ring=39A978&fire=E8735A&currStreakLabel=237A55&sideLabels=57504A&dates=847A72&currStreakNum=292524&sideNums=292524" />`,
  `  </picture>`,
  `</p>`,
  ``,
  `</details>`,
  ``,
  ...gsSocialBlock,
  `<p align="center">`,
  socials.map((s, idx) => linkedPicture(`social-${idx + 1}`, 200, `${s.label} — ${s.sublabel}`, s.url)).join('\n&nbsp;\n'),
  `</p>`,
  ``,
  `<p align="center">`,
  linkedPicture('footer', 840, profile.footerTitle, profile.footerUrl || `https://github.com/${username}`),
  `</p>`,
  ``
];

writeFileSync(join(rootDir, 'README.md'), readmeLines.join('\n'), 'utf8');

console.log(`Built ${generated.length} validated SVGs in assets/ and updated README.md.`);
generated.forEach((f) => console.log(`  - assets/${f}`));
