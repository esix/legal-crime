// A packed map point: the original keeps a point (a map cell, a unit's cell, a start position, a message location,
// a corner of an area box, a line endpoint) as one 32-bit value, x in the low 16 bits and y in the high 16 bits:
// x | y << 16, each half a 16-bit word. The port keeps that form, because it is state (class fields such as cellPos
// and mobileCellPos hold the dword, and the replay digest hashes it as it is) and because the original passes and
// copies a point whole, as one argument or one field.
// These are the runtime/mem.ts sub-word helpers under names that say which half is x and which is y; each is that
// helper itself, so the arithmetic is the same: posX / posXu read x signed / unsigned, posY / posYu read y signed
// (>> 16) / unsigned (>>> 16 & 0xffff), packPos packs (x, y), withPosX / withPosY replace one half.
// Names: a packed point is `pos` / `...Pos` (cellPos, startPos) or `packed...` (packedCell, packedCenter); cellX /
// cellY are a cell's coordinates. The object id CWorld.getCellObjectId reads from a cell is `objectId` / `...Id`, and
// the static object there (CWorld.getStaticObjectAt) is `cellObj` / `cellObject` or a name for its role (road,
// building, target). A bare `cell` names none of them.
// <imports>
import { highInt16, highUint16, int16, pack16, setHi16, setLo16, uint16 } from "../../runtime/mem.ts";
// </imports>

/** A map point packed as x | y << 16 (x: low 16 bits, y: high 16 bits). */
export type PackedPos = number;

/** x of a packed point, signed (int16). */
export const posX: (p: PackedPos) => number = int16;
/** x of a packed point, unsigned (uint16). */
export const posXu: (p: PackedPos) => number = uint16;
/** y of a packed point, signed (highInt16: p >> 16). */
export const posY: (p: PackedPos) => number = highInt16;
/** y of a packed point, unsigned (highUint16: (p >>> 16) & 0xffff). */
export const posYu: (p: PackedPos) => number = highUint16;
/** The packed point (x, y): pack16(x, y). */
export const packPos: (x: number, y: number) => PackedPos = pack16;
/** p with x replaced (setLo16). */
export const withPosX: (p: PackedPos, x: number) => PackedPos = setLo16;
/** p with y replaced (setHi16). */
export const withPosY: (p: PackedPos, y: number) => PackedPos = setHi16;
