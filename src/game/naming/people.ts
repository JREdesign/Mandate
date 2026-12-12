import { countryProfiles } from './data/countries';
import { cultures, type Culture } from './profiles';
import { nameDraw } from './random';
import type { PersonContext, PersonalName } from './types';
import { chooseName, nameKey, type NameStats } from './validation';

function grammaticalForm(value: string, gender: PersonContext['gender']) {
  const [male, female] = value.split('~');
  return gender === 'f' && female ? female : male;
}

function relativeForm(value: string, pool: string[], gender: PersonContext['gender']) {
  const pair = pool.find(entry => entry.includes('~') && entry.split('~').includes(value));
  return pair ? grammaticalForm(pair, gender) : value;
}

export function countryCulture(input: PersonContext): Culture {
  if (input.culture) return input.culture;
  const country = input.nationId ?? input.residenceId ?? '724';
  const options = countryProfiles.get(country);
  return options ? nameDraw(input, 'person/' + country).weighted(options, 'profile') : 'anglosajon';
}

export function generatePersonName(input: PersonContext, registry?: Set<string>, stats?: NameStats): PersonalName | undefined {
  const culture = countryCulture(input);
  const origin = input.familyCulture && input.familyCulture !== culture
    ? { culture, familyCulture: input.familyCulture } : { culture };
  const givenNames = cultures[culture][input.gender];
  const family = cultures[input.familyCulture ?? culture];
  const { order, surnames, patronymics } = family;
  if (!givenNames.length || !surnames.length) return;
  const inherited = input.inherited?.map(value => relativeForm(value, surnames, input.gender)) ?? [];
  const prefix = 'person/' + culture + '/' + input.gender;
  return chooseName<PersonalName>(attempt => {
    const draw = nameDraw(input, prefix, attempt);
    const given = draw.pick(givenNames, 'given');
    const take = (key: string) => grammaticalForm(draw.pick(surnames, key), input.gender);
    const first = inherited[0] ?? take('family');
    const names = [first];
    let patronymic: string | undefined;
    if (order === 'double' || order === 'portuguese') names.push(inherited[1] ?? take('second'));
    const invalid = { ...origin, name: '', given, surnames: [] };
    if (nameKey(given) === nameKey(first)) return invalid;
    if (names.length === 2 && inherited.length < 2) {
      const firstWords = first.split(' ').map(nameKey);
      if (names[1].split(' ').some(word => word.length > 2 && firstWords.includes(nameKey(word)))) return invalid;
    }
    if (order === 'personal') return { ...origin, name: given + ' ' + first, given: given + ' ' + first, surnames: [] };
    if (order === 'lineage' || order === 'patronymic' || order === 'patronymicFirst') {
      patronymic = input.patronymic ? relativeForm(input.patronymic, surnames, input.gender) : first;
      if (order === 'lineage' && !input.patronymic) {
        const grandparent = take('grandparent');
        if (grandparent === first || grandparent === given) return invalid;
        patronymic += ' ' + grandparent;
      }
      names.length = 0;
    } else if (patronymics) {
      patronymic = input.patronymic ? relativeForm(input.patronymic, patronymics, input.gender)
        : grammaticalForm(draw.pick(patronymics, 'parent'), input.gender);
    }
    const parts = order === 'familyFirst' ? [...names, given] : order === 'patronymicFirst'
      ? [patronymic, given] : [given, patronymic, ...names];
    return { ...origin, name: parts.filter(Boolean).join(' '), given, surnames: names, ...(patronymic && { patronymic }) };
  }, registry, false, stats);
}

/** Match a known family unit before falling back to the last word of a legacy leader label. */
export function leaderSurname(name: string) {
  const suffix = cultures.hispano.surnames.filter(entry => name.endsWith(' ' + entry)).sort((a, b) => b.length - a.length)[0];
  return suffix ?? name.trim().split(/\s+/).at(-1)!;
}
