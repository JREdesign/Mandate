import { ACTIVITY_BY_ID } from '../economy/activities';
import { RESOURCES, type ResourceId } from '../resources/catalog';

export const productName = (id: string) => id === '*' ? 'Todos los productos' : id === 'viajes' ? 'Viajes internacionales'
  : id === 'electricidad' ? 'Electricidad' : id.startsWith('act/') ? ACTIVITY_BY_ID[id.slice(4)]?.name
    : RESOURCES[id as ResourceId]?.name;
