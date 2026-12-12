import { countryProfiles, multilingualMarkets } from './data/countries';
import { legalForms } from './data/legalForms';
import { familyByActivity } from './data/companies/families';
import { corporate, evocative, geographical, lexicalFields } from './data/companies/lexicon';
import { markets } from './data/companies/markets';
import { cultures } from './profiles';
import { nameDraw } from './random';
import type { BrandLength, BrandStyle, CompanyContext } from './types';
import { chooseName, monogram, type NameStats } from './validation';

const classical: BrandStyle[] = ['clasico', 'clasico', 'tradicional', 'tradicional', 'moderno'];
const contemporary: BrandStyle[] = ['tradicional', 'moderno', 'moderno', 'vanguardista', 'vanguardista'];
const allStyles: BrandStyle[] = ['clasico', 'tradicional', 'moderno', 'vanguardista'];
const lengths: BrandLength[] = ['corto', 'medio', 'medio', 'medio', 'largo'];
const vowels = /[aeiouáéíóú]/iu;

// Frontera de morfemas de Nomenclátor. Evita repetir letras y encadenar grupos consonánticos.
export function blendMorphemes(prefix: string, suffix: string): string {
  let left = prefix.trim();
  if (!left || !suffix.trim()) return left || suffix.trim().toLowerCase();
  let right = suffix.trim().toLowerCase();
  const end = left.slice(-1).toLowerCase();
  if (end === right[0]) right = right.slice(1);
  else if (vowels.test(end) && vowels.test(right[0])) left = left.slice(0, -1);
  else if (/[^aeiou]{2}$/iu.test(left) && /^[^aeiou]/iu.test(right)) left += 'i';
  const word = left + right;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function geographicalLink(locality: string) {
  return locality.startsWith('El ') ? 'del ' + locality.slice(3) : 'de ' + locality;
}

export function generateCompanyName(input: CompanyContext, registry?: Set<string>, stats?: NameStats) {
  const family = familyByActivity.get(input.activityId);
  if (!family) return;
  const { originId, locality, cooperative, stateControlled } = input;
  const key = 'company/' + originId + '/' + input.activityId + '/' + (locality ?? '');
  const draw = nameDraw(input, key);
  const choices = countryProfiles.get(originId);
  // Commercial language follows the home market. Multilingual markets can use several conventions.
  const culture = choices && multilingualMarkets.has(originId)
    ? draw.weighted(choices, 'market') : choices?.[0][0] ?? 'anglosajon';
  const { language, surnames, order } = cultures[culture];
  const spanish = language === 'es';
  const market = markets[language];
  const field = lexicalFields[family.sector];
  const tech = family.sector === 'tech';
  const styles = (input.ageYears ?? 0) >= 50 ? classical : tech || (input.ageYears ?? 10) < 5
    ? contemporary : ['agro', 'construction', 'food'].includes(family.sector) ? classical : allStyles;
  const style = input.style ?? draw.pick(styles, 'style');
  const forms = legalForms(originId, cooperative, input.activityId);
  const legalForm = input.legalForm && forms.includes(input.legalForm) ? input.legalForm
    : forms.length ? draw.pick(forms, 'form') : undefined;

  const result = chooseName(attempt => {
    const { pick, chance } = nameDraw(input, key + '/' + style, attempt);
    const length = input.length ?? pick(lengths, 'length');
    const local = pick(family.local, 'local');
    const international = pick(family.international, 'export');
    const native = market?.descriptors && (length === 'largo' || chance(75, 'native'));
    const descriptor = native ? market.descriptors![family.sector] : international;
    const prefix = pick(chance(75, 'specific') ? family.roots : field.prefixes, 'root');
    const coined = blendMorphemes(prefix, pick(field.endings, 'ending'));
    const surname = pick(surnames, 'founder').split('~')[0];
    const canUseSurname = ['single', 'double', 'portuguese', 'familyFirst'].includes(order) && !surname.includes(' ');
    const root = spanish ? pick(chance(55, 'evoke') ? evocative : field.brand, 'brand')
      : market ? pick(market.roots, 'brand') : canUseSurname ? surname : coined;
    const founder = canUseSurname ? surname : root;
    const brand = style === 'vanguardista' || attempt >= 10 ? coined : style === 'clasico' ? founder : root;
    const label = (name: string, pattern: string) => {
      const badFusion = name.includes(coined) && (coined.length < 5 || /([aeiou])\1|([a-z]{2})\2|[aeiou]{3}|[^aeiou]{4}/iu.test(coined));
      return { name: badFusion ? '' : name, pattern };
    };
    const traditional = style === 'tradicional';
    const long = length === 'largo';

    if (length === 'corto') {
      if (brand === coined || style === 'moderno' || chance(35, 'coined')) return label(coined, 'fusión');
      return label(brand, style === 'clasico' ? 'apellido' : 'evocación');
    }
    if (spanish) {
      if (cooperative) return label('Cooperativa ' + (long ? 'de ' + family.purpose + ' ' : '') + brand, 'cooperativa');
      if (stateControlled && long && chance(60, 'state')) {
        const institution = pick(['Empresa Nacional', 'Corporación Pública', 'Sociedad Estatal'], 'institution');
        return label(institution + ' de ' + family.purpose, 'pública');
      }
      if (long && locality && chance(36, 'locality')) {
        return label(local + ' ' + brand + ' ' + geographicalLink(locality), 'sede');
      }
      if (long && originId === '724' && chance(40, 'place')) {
        return label(local + ' ' + brand + ' ' + pick(geographical, 'region'), 'geográfica');
      }
      if (style === 'clasico') {
        const second = pick(surnames, 'partner');
        return label(local + ' ' + brand + (long ? (/^i|^hi[^e]/iu.test(second) ? ' e ' : ' y ') + second : ''), 'fundadores');
      }
      if (traditional) {
        const group = pick(corporate, 'group');
        return label(group + ' ' + brand + (long ? ' de ' + family.purpose : ''), 'grupo');
      }
      if (!long && chance(tech ? 50 : 12, 'export')) return label(brand + ' ' + international, 'internacional');
      return label(long ? 'Grupo ' + brand + ' de ' + family.purpose : local + ' ' + brand, 'sector');
    }

    const before = ['fr', 'it', 'pt', 'pl', 'ru'].includes(language);
    const group = market?.group ?? 'Group';
    if (traditional || long) {
      const base = long ? brand + ' ' + descriptor : brand;
      return label(before ? group + ' ' + base : base + ' ' + group, 'grupo');
    }
    return label(brand + ' ' + descriptor, descriptor === international ? 'internacional' : 'sector');
  }, registry, true, stats);
  if (!result) return;
  const { name } = result;
  const separator = ['724', '620', '840'].includes(originId) ? ', ' : ' ';
  return {
    ...result, mark: monogram(name), style, language, originId,
    ...(legalForm && { legalForm, legalName: name + separator + legalForm }),
  };
}
