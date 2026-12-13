import type { CustomNationFlag, DiplomaticBloc, GeopoliticalRegion, MapRegionMeta, Nation } from './types';

// The atlas and the library share ISO territory codes. The three exceptional IDs have no file.
export const ISO_NUMERIC_TO_ALPHA2: Record<string, string> = {
  '004': 'af', '008': 'al', '010': 'aq', '012': 'dz', '016': 'as', '020': 'ad', '024': 'ao', '028': 'ag',
  '031': 'az', '032': 'ar', '036': 'au', '040': 'at', '044': 'bs', '048': 'bh', '050': 'bd', '051': 'am',
  '052': 'bb', '056': 'be', '060': 'bm', '064': 'bt', '068': 'bo', '070': 'ba', '072': 'bw', '074': 'bv',
  '076': 'br', '084': 'bz', '086': 'io', '090': 'sb', '092': 'vg', '096': 'bn', '100': 'bg', '104': 'mm',
  '108': 'bi', '112': 'by', '116': 'kh', '120': 'cm', '124': 'ca', '132': 'cv', '136': 'ky', '140': 'cf',
  '144': 'lk', '148': 'td', '152': 'cl', '156': 'cn', '158': 'tw', '162': 'cx', '166': 'cc', '170': 'co',
  '174': 'km', '175': 'yt', '178': 'cg', '180': 'cd', '184': 'ck', '188': 'cr', '191': 'hr', '192': 'cu',
  '196': 'cy', '203': 'cz', '204': 'bj', '208': 'dk', '212': 'dm', '214': 'do', '218': 'ec', '222': 'sv',
  '226': 'gq', '231': 'et', '232': 'er', '233': 'ee', '234': 'fo', '238': 'fk', '239': 'gs', '242': 'fj',
  '246': 'fi', '248': 'ax', '250': 'fr', '254': 'gf', '258': 'pf', '260': 'tf', '262': 'dj', '266': 'ga',
  '268': 'ge', '270': 'gm', '275': 'ps', '276': 'de', '288': 'gh', '292': 'gi', '296': 'ki', '300': 'gr',
  '304': 'gl', '308': 'gd', '312': 'gp', '316': 'gu', '320': 'gt', '324': 'gn', '328': 'gy', '332': 'ht',
  '334': 'hm', '336': 'va', '340': 'hn', '344': 'hk', '348': 'hu', '352': 'is', '356': 'in', '360': 'id',
  '364': 'ir', '368': 'iq', '372': 'ie', '376': 'il', '380': 'it', '384': 'ci', '388': 'jm', '392': 'jp',
  '398': 'kz', '400': 'jo', '404': 'ke', '408': 'kp', '410': 'kr', '414': 'kw', '417': 'kg', '418': 'la',
  '422': 'lb', '426': 'ls', '428': 'lv', '430': 'lr', '434': 'ly', '438': 'li', '440': 'lt', '442': 'lu',
  '446': 'mo', '450': 'mg', '454': 'mw', '458': 'my', '462': 'mv', '466': 'ml', '470': 'mt', '474': 'mq',
  '478': 'mr', '480': 'mu', '484': 'mx', '492': 'mc', '496': 'mn', '498': 'md', '499': 'me', '500': 'ms',
  '504': 'ma', '508': 'mz', '512': 'om', '516': 'na', '520': 'nr', '524': 'np', '528': 'nl', '531': 'cw',
  '533': 'aw', '534': 'sx', '535': 'bq', '540': 'nc', '548': 'vu', '554': 'nz', '558': 'ni', '562': 'ne',
  '566': 'ng', '570': 'nu', '574': 'nf', '578': 'no', '580': 'mp', '583': 'fm', '584': 'mh', '585': 'pw',
  '586': 'pk', '591': 'pa', '598': 'pg', '600': 'py', '604': 'pe', '608': 'ph', '612': 'pn', '616': 'pl',
  '620': 'pt', '624': 'gw', '626': 'tl', '630': 'pr', '634': 'qa', '638': 're', '642': 'ro', '643': 'ru',
  '646': 'rw', '652': 'bl', '654': 'sh', '659': 'kn', '660': 'ai', '662': 'lc', '663': 'mf', '666': 'pm',
  '670': 'vc', '674': 'sm', '678': 'st', '682': 'sa', '686': 'sn', '688': 'rs', '690': 'sc', '694': 'sl',
  '702': 'sg', '703': 'sk', '704': 'vn', '705': 'si', '706': 'so', '710': 'za', '716': 'zw', '724': 'es',
  '728': 'ss', '729': 'sd', '732': 'eh', '740': 'sr', '744': 'sj', '748': 'sz', '752': 'se', '756': 'ch',
  '760': 'sy', '762': 'tj', '764': 'th', '768': 'tg', '772': 'tk', '776': 'to', '780': 'tt', '784': 'ae',
  '788': 'tn', '792': 'tr', '795': 'tm', '796': 'tc', '798': 'tv', '800': 'ug', '804': 'ua', '807': 'mk',
  '818': 'eg', '826': 'gb', '831': 'gg', '832': 'je', '833': 'im', '834': 'tz', '840': 'us', '850': 'vi',
  '854': 'bf', '858': 'uy', '860': 'uz', '862': 've', '876': 'wf', '882': 'ws', '887': 'ye', '894': 'zm',
  '903': 'xk', '904': 'io',
};

// Source folders in Jorge's collection. Geography classes and asset folders are independent.
const FLAG_COUNTRIES = {
  Africa: 'ao bf bi bj bw cd cf cg ci cm cv dj dz eg eh er et ga gh gm gn gq gw ke km lr ls ly ma mg ml mr mu mw mz na ne ng rw sc sd sh sl sn so ss st sz td tg tn tz ug za zm zw',
  America: 'ag ai ar aw bb bl bm bo br bs bz ca cl co cr cu cw dm do ec fk gd gl gs gt gy hn ht jm kn ky lc mf ms mx ni pa pe pm pr py sr sv sx tc tt us uy vc ve vg vi',
  Asia: 'ae af am az bd bh bn bt cn ge hk id il in io iq ir jo jp kg kh kp kr kw kz la lb lk mm mn mo mv my np om ph pk ps qa sa sg sy th tj tl tm tr tw uz vn ye',
  Europa: 'ad al at ax ba be bg by ch cy cz de dk ee es fi fo fr gb gg gr hr hu ie im is it je li lt lu lv mc md me mk mt nl no pl pt ro rs ru se si sk sm ua va xk',
  Oceania: 'as au ck fj fm gu hm ki mh mp nc nf nr nu nz pf pg pn pw sb tf to vu wf ws',
};
const continentByCountry = new Map(Object.entries(FLAG_COUNTRIES).flatMap(([continent,countries]) =>
  countries.split(' ').map(country => [country,continent] as const)));

export function getNationalFlagUrl(nationId: string): string | null {
  const country = ISO_NUMERIC_TO_ALPHA2[nationId];
  const continent = continentByCountry.get(country);
  return continent ? `/flags/${continent}/${country}.svg` : null;
}

export function getRegionFlagUrl(region: Pick<MapRegionMeta, 'id' | 'nationId' | 'parentRegionId'>): string | null {
  if (region.parentRegionId || !/^[A-Z0-9_-]+$/i.test(region.id)) return null;
  const country = ISO_NUMERIC_TO_ALPHA2[region.nationId];
  const continent = continentByCountry.get(country);
  if (!continent || continent === 'Oceania') return null;
  return `/flags/${continent}/regiones/${country}/${region.id}.svg`;
}

export function resolveNationFlag(nationId: string, custom?: CustomNationFlag | null, preview?: string | null) {
  const src = (preview && svgToDataUrl(preview)) || (custom?.svg && svgToDataUrl(custom.svg));
  return src
    ? { src, custom: true }
    : { src: getNationalFlagUrl(nationId), custom: false };
}

/**
 * Cleans custom flag SVGs before
 * encoding as a safe `data:image/svg+xml` URI for <img> rendering.
 */
export function sanitizeSvgMarkup(raw: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const svgMatch = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  if (!svgMatch) return null;

  let svg = svgMatch[0];
  // Strip any active/dangerous tags
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed|style|link|meta)[\s\S]*?<\/\1>/gi, '');
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed|link|meta)[^>]*\/?>/gi, '');
  // Strip event handlers & javascript:/data: links
  svg = svg.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/(?:xlink:)?href\s*=\s*["']\s*(?:javascript:|https?:|data:)[^"']*["']/gi, '');

  // Use the provided dimensions for older custom SVGs that lack a viewBox.
  if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const root = svg.match(/<svg\b[^>]*>/i)?.[0];
  if (root && !/\bviewBox\s*=/i.test(root)) {
    const width = Number(root.match(/\swidth\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1]);
    const height = Number(root.match(/\sheight\s*=\s*["']([\d.]+)(?:px)?["']/i)?.[1]);
    const dimensions = width > 0 && height > 0 ? `${width} ${height}` : '600 400';
    svg = svg.replace(/<svg/i, `<svg viewBox="0 0 ${dimensions}"`);
  }

  return svg;
}

export function svgToDataUrl(svg: string): string | null {
  const safe = sanitizeSvgMarkup(svg);
  if (!safe) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(safe)}`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Builds a clean, lightweight generic regional heraldic SVG flag for territories
 * without an official ISO flag (e.g. Somalilandia, Chipre del Norte, Glaciar de Siachen)
 * or as an instant visual fallback if an SVG file is unavailable.
 */
export function buildGenericRegionalFlagSvg(
  nation: Pick<Nation, 'id' | 'color'> & {
    region?: GeopoliticalRegion;
    bloc?: DiplomaticBloc;
  }
): string {
  // Hand-crafted approximate vector designs for the 3 known non-ISO territories in our map
  if (nation.id === '901') {
    // Chipre del Norte (red stripes + crescent & star on white field)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#ffffff"/>
      <rect y="36" width="600" height="42" fill="#e30a17"/>
      <rect y="322" width="600" height="42" fill="#e30a17"/>
      <circle cx="278" cy="200" r="76" fill="#e30a17"/>
      <circle cx="298" cy="200" r="61" fill="#ffffff"/>
      <polygon points="354,166 363,190 388,190 368,205 375,229 354,215 333,229 340,205 320,190 345,190" fill="#e30a17"/>
    </svg>`;
  }

  if (nation.id === '902') {
    // Somalilandia (green-white-red horizontal tricolor with central black star)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <rect width="600" height="134" fill="#006d21"/>
      <rect y="134" width="600" height="132" fill="#ffffff"/>
      <rect y="266" width="600" height="134" fill="#d21034"/>
      <polygon points="300,152 313,189 352,189 321,212 332,249 300,226 268,249 279,212 248,189 287,189" fill="#111111"/>
    </svg>`;
  }

  if (nation.id === '905') {
    // Glaciar de Siachen (alpine blue, snow white, mountain silhouette chevron)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#1e4469"/>
      <rect y="266" width="600" height="134" fill="#eef4fa"/>
      <polygon points="120,266 250,118 335,212 395,146 495,266" fill="#dce7f2"/>
      <polygon points="250,118 292,165 250,152 212,165" fill="#ffffff"/>
      <circle cx="475" cy="96" r="34" fill="#e6b85c"/>
    </svg>`;
  }

  // Deterministic regional generic flag matching geopolitical heraldry traditions
  const seed = hashString(nation.id || '000');
  const primary = nation.color || '#3b6c94';
  const region = nation.region;

  const secondary =
    region === 'Oriente Medio' || region === 'África del Norte'
      ? '#1d5c3a'
      : region === 'América Latina'
      ? '#e0b34c'
      : region === 'Asia Oriental' || region === 'Asia Meridional'
      ? '#c84b31'
      : '#e8e2d5';

  const accent =
    region === 'Europa Occidental' || region === 'Europa Oriental'
      ? '#d8ab4e'
      : '#f3efe6';

  const variant = seed % 3;
  if (variant === 0) {
    // Horizontal tricolor + central star/shield
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <rect width="600" height="134" fill="${primary}"/>
      <rect y="134" width="600" height="132" fill="${accent}"/>
      <rect y="266" width="600" height="134" fill="${secondary}"/>
      <circle cx="300" cy="200" r="44" fill="${primary}" stroke="${accent}" stroke-width="6"/>
      <polygon points="300,168 309,191 334,191 314,206 321,229 300,215 279,229 286,206 266,191 291,191" fill="${accent}"/>
    </svg>`;
  }
  if (variant === 1) {
    // Canton + stripes
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="${primary}"/>
      <rect y="160" width="600" height="80" fill="${accent}"/>
      <rect width="230" height="200" fill="${secondary}"/>
      <polygon points="115,52 129,90 170,90 137,114 149,152 115,129 81,152 93,114 60,90 101,90" fill="${accent}"/>
    </svg>`;
  }
  // Vertical tricolor + heraldic diamond
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
    <rect width="200" height="400" fill="${primary}"/>
    <rect x="200" width="200" height="400" fill="${accent}"/>
    <rect x="400" width="200" height="400" fill="${secondary}"/>
    <polygon points="300,132 356,200 300,268 244,200" fill="${primary}"/>
    <circle cx="300" cy="200" r="22" fill="${accent}"/>
  </svg>`;
}
