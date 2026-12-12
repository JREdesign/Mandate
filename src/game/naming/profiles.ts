import { original } from './data/people/original';
import { europeAndAmericas } from './data/people/europe';
import { asia } from './data/people/asia';
import { africaAndPacific } from './data/people/africa';

export const cultures = { ...original, ...europeAndAmericas, ...asia, ...africaAndPacific };
export type Culture = keyof typeof cultures;
