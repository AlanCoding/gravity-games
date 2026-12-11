import { definition, itemName } from '../runtime/content';
import { display } from '../runtime/exact';
import { locations } from '../data/catalog';
export const esc = (value: unknown) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const placeName = (id: string) => locations.find(l => l.id === id)?.label ?? id;
export const amount = (id: string, q: number) => `${display(q)} ${(definition(id).discrete||definition(id).kgPerUnit!==1) ? (q === 1 ? 'unit' : 'units') : 'kg'}`;
export const itemLabel = (id: string, q: number) => `${amount(id, q)} ${itemName(id)}`;
