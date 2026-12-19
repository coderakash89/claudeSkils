// The flat file: everything about one flat. The rest of the engine asks here and knows nothing about a particular flat.
// Plan metres: u to the right, v towards the front (the main balcony or window side). Heights in metres from the floor.
export const F = JSON.parse(document.getElementById('data').textContent);
export { shape, SIDES, TYPES } from './shape.js';
import { shape, TYPES } from './shape.js';
export const SH = shape(F), HT = SH.H;
const [U0, U1, V0, V1] = SH.ext;
export const CX = (U0 + U1) / 2, CY = -(V0 + V1) / 2, X = b => b - CX, Z = b => -b - CY, bx = x => x + CX, by = z => -z - CY;
export const EXT = { w: U1 - U0, d: V1 - V0, u0: U0, u1: U1, v0: V0, v1: V1 };
export const NR = F.rooms.length;
const T_ = Object.fromEntries(F.rooms.map(r => [r.name, r.type]));
export const typeOf = n => T_[n] || '', is = (n, ...t) => t.includes(T_[n]);
export const wet = n => is(n, 'toilet'), airy = n => is(n, 'balcony', 'utility'), bedroom = n => is(n, 'bedroom', 'master', 'kids', 'study'), living = n => is(n, 'living', 'dining');
export const first = (...t) => F.rooms.findIndex(r => t.includes(r.type));
