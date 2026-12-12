export type NameOrder = 'single' | 'double' | 'portuguese' | 'familyFirst' | 'patronymic' | 'patronymicFirst' | 'lineage' | 'personal';

interface Options {
  order?: NameOrder;
  neutral?: string;
  patronymics?: string;
}

// "|" separa unidades, incluso cuando contienen espacios. "~" une las formas masculina y femenina.
export function vocabulary(language: string, male: string, female: string, surnames: string, options: Options = {}) {
  return {
    language, order: options.order ?? 'single',
    m: male.split('|'), f: female.split('|'), n: options.neutral?.split('|') ?? [],
    surnames: surnames.split('|'), patronymics: options.patronymics?.split('|'),
  };
}

export type Vocabulary = ReturnType<typeof vocabulary>;
