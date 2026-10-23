// free_427c28.js — free functions (no owning class per _owners_final.json), batch B_427c28.
// Strict port of: sub_427c28, sub_427c58, sub_427c82, sub_427cc0, sub_427df6, sub_427ef5, sub_428116,
// sub_428686 (fragment stub), sub_4298b0, sub_4298d0, sub_429b50, sub_42fc20, sub_42fd50, sub_42fd72,
// sub_42fd94, sub_42fdb6, sub_42fe20, and the sub_42fe20 jump-table fragments sub_42fe3f, sub_42fe62,
// sub_42fe82, sub_42fea2, sub_42fec2, sub_42fee2, sub_42ff02, sub_42ff22 (stubs; their code is inlined in sub_42fe20).
//
// Representations used in this file:
//  - A packed cell position (x | y<<16 in one stack slot) is one JS int32; x = lo16s(v), y = hi16s(v).
//  - The 4-word stack array [ebp-0x20..ebp-0x1a] of sub_427ef5 is an Int16Array(4) (w[0] = [ebp-0x20]).
//    A `push dword ptr [ebp-0x20+2*i]` pushes w[i] | w[i+1]<<16, ported as pack16(w[i], w[i+1]).
//  - Stack CPtr locals are zeroInit({}, 'CPtr') (decision X2 / X3).
//  - x87 values are X87 objects.
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { highInt16, int16, setHi16, setLo16, ugt, ult, unported } from "../runtime/mem.js";
import { abs, add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { CBuyBusinessCommand, CUpgradeBusinessCommand, CRecruitCommand, CUnitOrderCommand, CObjectActionCommand, CBribeAllocationCommand, CBuildHQCommand, CRepairCommand, CPoliceRaidCommand, CExtortCommand, CVoiceMessageCommand, CSetAllianceCommand, CBoardCarCommand, CPatrolCommand, CStealCommand, CGiveMoneyCommand, CDemoTimeoutCommand, CMapSetupControl, CAddPlayerControl, CStartGameControl, CTurnAckControl, CTurnBeginControl, CJoinRequestControl, CAssignPlayerNumberControl, CJoinConfirmedControl, CMapBlockChunkControl, CMapStartPointChunkControl, CNoOpControl, CEmptyLot, CResidentialBuilding, CRoad } from "./classes.ts";
import { crtAssert, pow, strcmp } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// Original: sub_427c28 at 0x427c28
// cdecl (s0 = packed cell x | y<<16, s1 = direction (read as word)), plain ret. Steps the cell one square in
// direction s1 and returns the modified packed dword. Jump table 0x4837e8 (4 entries, read from the image):
/** Returns the packed cell moved one square in direction 0..3 (x-1, y+1, x+1, y-1). */
export function stepCellInDirection(packedCell, direction) {
    let v = packedCell;                                          // [ebp+0x8] (modified in place by the original)
    const dir = int16(direction);
    if (!ugt(dir, 3)) {
        switch (ro_u32(0x4837e8 + (dir * 4))) {
            case 0x427c3c:
                v = setLo16(v, int16(v) - 1);
                break;
            case 0x427c42:
                v = setLo16(v, int16(v) + 1);
                break;
            case 0x427c48:
                v = setHi16(v, highInt16(v) + 1);
                break;
            case 0x427c4e:
                v = setHi16(v, highInt16(v) - 1);
                break;
            default:
                throw new Error('sub_427c28: unexpected jump target in table 0x4837e8');
        }
    }
    return v;
}

// Original: sub_427c82 at 0x427c82
// cdecl (s0 = packed cell, s1 = packed cell, s2 = direction), plain ret. No reference to 0x427c82 exists in
// the binary (no call, no code pointer); it is not listed in _open_questions.md §X6, so it is ported.
// Returns 1 if stepping s0 in direction s2 gives s1, else 0.
/** Returns 1 if stepping packedFrom in the given direction lands on packedTo, else 0. */
export function isCellStepInDirection(packedFrom, packedTo, direction) {
    const stepped = stepCellInDirection(packedFrom, direction);
    let result;
    if (int16(stepped) === int16(packedTo) && highInt16(stepped) === highInt16(packedTo)) {
        result = 1;
    } else {
        result = 0;
    }
    result = ((result < 1) ? -1 : 0) + 1;
    return result;
}

// Original: sub_428116 at 0x428116
// cdecl (s0 = packed (a, b), s1 = packed (c, d), s2 = packed (e, f); all words signed), plain ret.
// Returns st0 (X87): the distance from point (e, f) to the line through (a, b) and (c, d) (|c-e| / |d-f| for
// the axis-parallel cases). Every intermediate x87 step is one X87 operation; float32 locals are
// stored with toFloat32 and reloaded exactly.
/** Returns (X87) the distance from a point to the line through two packed points. */
export function pointToLineDistance(packedLineA, packedLineB, packedPoint) {
    const a = int16(packedLineA);                                 // word [ebp+0x8]
    const b = highInt16(packedLineA);                                 // word [ebp+0xa]
    const c = int16(packedLineB);                                 // word [ebp+0xc]
    const d = highInt16(packedLineB);                                 // word [ebp+0xe]
    const e = int16(packedPoint);                                 // word [ebp+0x10]
    const f = highInt16(packedPoint);                                 // word [ebp+0x12]
    if (a === c) {
        return abs(fromInt32(c - e));
    }
    if (b === d) {
        return abs(fromInt32(d - f));
    }
    // fsubp st(1), st  → b - d
    const t1 = sub(fromInt32(b), fromInt32(d));
    // c, eax = movsx c kept; fsubp st(1), st → a - c
    const t2 = sub(fromInt32(a), fromInt32(c));
    // fdivp st(1), st → (b - d) / (a - c)
    const slope = toFloat32(div(t1, t2));
    const t3 = mul(fromDouble(slope), fromDouble(slope));
    const t4 = mul(t3, fromInt32(f));
    const t5 = mul(fromInt32(e), fromDouble(slope));
    const t6 = add(t4, t5);
    const t7 = mul(fromInt32(d), fromInt32(a));
    const cb = c * b;
    const t8 = sub(t7, fromInt32(cb));
    // fsubp st(1), st → a - c
    const t9 = sub(fromInt32(a), fromInt32(c));
    const t10 = div(t8, t9);
    const intercept = toFloat32(t10);
    const t11 = add(t6, t10);
    const t12 = mul(fromDouble(slope), fromDouble(slope));
    const t13 = add(t12, fromInt32(1));
    const t14 = div(t11, t13);
    const footY = toFloat32(t14);
    const t15 = sub(t14, fromDouble(intercept));
    const t16 = div(t15, fromDouble(slope));
    const footX = toFloat32(t16);
    // push 0 → second pow argument = 2.0 (double)
    const x1 = toDouble(sub(fromInt32(e), fromDouble(footX)));
    const st0_1 = pow(x1, 2.0);                   // pow, X87 result
    const x2 = toDouble(sub(fromInt32(f), fromDouble(footY)));
    // fstp tbyte [ebp-0x18] (first pow result kept as the X87 value)
    const st0_2 = pow(x2, 2.0);
    // fld tbyte [ebp-0x18] → st0 = var_18, st1 = st0_2
    return sqrt(add(st0_2, st0_1));
}

// Original: sub_428686 at 0x428686
// Not a function: _abi.json "fragment_of": ["sub_428500"] (reached only by jumps / the jump table inside
// sub_428500). Its code belongs to sub_428500's port; kept as a throwing stub (not an entry point).
export const sub_428686 = unported('sub_428686'); // fragment of sub_428500, not an entry point

// Original: sub_4298d0 at 0x4298d0
// No params; returns sub_416790()'s eax.
/** Returns sub_416790()'s constant 0x3c (60). */
export function getConst60Indirect() {
    return getBaseTimeInterval();                                 // eax passed through
}

// Original: sub_429b50 at 0x429b50
// cdecl (s0, s1), plain ret. Returns 1 if s0 > s1 (unsigned), else 0.
/** Returns 1 if a > b as unsigned 32-bit values, else 0. */
export function isUnsignedGreater(lhs, rhs) {
    if (ugt(lhs, rhs)) {
        return 1;
    }
    return 0;
}

// Original: sub_42fc20 at 0x42fc20
// No params; returns sub_402cd0()'s eax.
/** Returns sub_402cd0()'s constant 0x2760 (10080). */
export function getConst10080Indirect() {
    return getMinutesPerWeek();                                 // eax passed through
}

// Original: sub_42fd50 at 0x42fd50
// No params. Factory entry 0 of the table 0x485858 (+4 code pointer 0x42fd50 in the file): new CResidentialBuilding.
/** Factory: allocates and default-constructs a CResidentialBuilding (tag table entry 0). */
export function createResidentialBuilding() {
    let building = new CResidentialBuilding().initResidentialBuildingDefault();
    return building;
}

// Original: sub_42fd72 at 0x42fd72
// No params. Factory entry 1 of the table 0x485858 (+4 code pointer 0x42fd72 in the file): new CRoad.
/** Factory: allocates and default-constructs a CRoad (tag table entry 1). */
export function createRoad() {
    let road = new CRoad().initRoadDefault();
    return road;
}

// Original: sub_42fd94 at 0x42fd94
// No params. Factory entry 2 of the table 0x485858 (+4 code pointer 0x42fd94 in the file): new CEmptyLot.
/** Factory: allocates and default-constructs a CEmptyLot (tag table entry 2). */
export function createEmptyLot() {
    let lot = new CEmptyLot().initEmptyLotDefault();
    return lot;
}

// Original: sub_42fdb6 at 0x42fdb6
// cdecl (s0 = char* tag), plain ret. Looks s0 up in the {char* tag; code ptr} table 0x485858 (G.data_485858,
// _globals.md: tags patched by sub_4301d6, terminator {0,0}) with strcmp and calls the matching factory
// (no arguments); returns its eax, or 0 if no tag matches.
/** Looks the tag up in the factory table 0x485858 and returns the created object, or 0. */
export function createCityObjectByTag(tag) {
    let index = 0;                                          // only bx is used
    if (G.data_485858[0].field_0x0 !== 0) {
        if (strcmp(G.data_485858[0].field_0x0, tag) !== 0) {
            for (;;) {
                index = (index + 1) & 0xffff;
                const entryTag = G.data_485858[int16(index)].field_0x0;
                if (entryTag === 0) {
                    break;
                }
                if (strcmp(entryTag, tag) === 0) {
                    break;
                }
            }
        }
    }
    if (G.data_485858[int16(index)].field_0x0 === 0) {
        return 0;
    }
    // code pointer, no arguments
    return callAddr(G.data_485858[int16(index)].field_0x4);
}

// Original: sub_42fe20 at 0x42fe20
// cdecl (s0 = object type id, read as byte), plain ret. Object factory (World\OBJCREAT.CPP): allocates and
// constructs the control/command class for the id via the jump table 0x485890 (50 entries, index id-1, read
// from the image). Unknown ids hit __assert("0", "World\\OBJCREAT.CPP", 0x103). The jump-table cases
// (fragments sub_42fe3f, sub_42fe62, sub_42fe82, sub_42fea2, sub_42fec2, sub_42fee2, sub_42ff02, sub_42ff22
// and the further unnamed ones up to 0x43019f) are ported inline below.
/** OBJCREAT.CPP factory: allocates and constructs the control/command class for a type id. */
export function createObjectByTypeId(typeId) {
    let obj = 0;
    const caseIndex = (typeId & 0xff) - 1;
    const target = ugt(caseIndex, 0x31) ? 0x4301bc : ro_u32(0x485890 + (caseIndex * 4));
    let p;
    switch (target) {
        case 0x42fe3f:                                   // ---- 0x42fe3f (fragment sub_42fe3f), id 1 ----
            p = new CMapSetupControl().initMapSetupControlDefault();
            obj = p;
            break;
        case 0x42fe62:                                   // ---- 0x42fe62 (fragment sub_42fe62), id 2 ----
            p = new CAddPlayerControl().initAddPlayerControlDefault();
            obj = p;
            break;
        case 0x42fe82:                                   // ---- 0x42fe82 (fragment sub_42fe82), id 3 ----
            p = new CStartGameControl().initStartGameControl();
            obj = p;
            break;
        case 0x42fea2:                                   // ---- 0x42fea2 (fragment sub_42fea2), id 4 ----
            p = new CTurnAckControl().initTurnAckControlDefault();
            obj = p;
            break;
        case 0x42fec2:                                   // ---- 0x42fec2 (fragment sub_42fec2), id 5 ----
            p = new CTurnBeginControl().initTurnBeginControlDefault();
            obj = p;
            break;
        case 0x42fee2:                                   // ---- 0x42fee2 (fragment sub_42fee2), id 6 ----
            p = new CJoinRequestControl().initJoinRequestControlDefault();
            obj = p;
            break;
        case 0x42ff02:                                   // ---- 0x42ff02 (fragment sub_42ff02), id 7 ----
            p = new CAssignPlayerNumberControl().initAssignPlayerNumberControlDefault();
            obj = p;
            break;
        case 0x42ff22:                                   // ---- 0x42ff22 (fragment sub_42ff22), id 19 ----
            p = new CJoinConfirmedControl().initJoinConfirmedControlDefault();
            obj = p;
            break;
        case 0x42ff42:                                   // ---- 0x42ff42, id 20 ----
            p = new CBuyBusinessCommand().initBuyBusinessCommandDefault();
            obj = p;
            break;
        case 0x42ff62:                                   // ---- 0x42ff62, id 21 ----
            p = new CUpgradeBusinessCommand().initUpgradeBusinessCommandDefault();
            obj = p;
            break;
        case 0x42ff82:                                   // ---- 0x42ff82, id 22 ----
            p = new CRecruitCommand().initRecruitCommandDefault();
            obj = p;
            break;
        case 0x42ffa2:                                   // ---- 0x42ffa2, id 23 ----
            p = new CUnitOrderCommand().initUnitOrderCommandDefault();
            obj = p;
            break;
        case 0x42ffc2:                                   // ---- 0x42ffc2, id 24 ----
            p = new CObjectActionCommand().initObjectActionCommandDefault();
            obj = p;
            break;
        case 0x42ffe2:                                   // ---- 0x42ffe2, id 26 ----
            p = new CBribeAllocationCommand().initBribeAllocationCommandDefault();
            obj = p;
            break;
        case 0x430002:                                   // ---- 0x430002, id 27 ----
            p = new CBuildHQCommand().initBuildHQCommandDefault();
            obj = p;
            break;
        case 0x430022:                                   // ---- 0x430022, id 30 ----
            p = new CRepairCommand().initRepairCommandDefault();
            obj = p;
            break;
        case 0x430042:                                   // ---- 0x430042, id 31 ----
            p = new CMapBlockChunkControl().initMapBlockChunkControlDefault();
            obj = p;
            break;
        case 0x430065:                                   // ---- 0x430065, id 32 ----
            p = new CMapStartPointChunkControl().initMapStartPointChunkControlDefault();
            obj = p;
            break;
        case 0x430088:                                   // ---- 0x430088, id 33 ----
            p = new CPoliceRaidCommand().initPoliceRaidCommandDefault();
            obj = p;
            break;
        case 0x4300a8:                                   // ---- 0x4300a8, id 34 ----
            p = new CExtortCommand().initExtortCommandDefault();
            obj = p;
            break;
        case 0x4300c8:                                   // ---- 0x4300c8, id 36 ----
            p = new CVoiceMessageCommand().initVoiceMessageCommandDefault();
            obj = p;
            break;
        case 0x4300e8:                                   // ---- 0x4300e8, id 37 ----
            p = new CSetAllianceCommand().initSetAllianceCommandDefault();
            obj = p;
            break;
        case 0x430108:                                   // ---- 0x430108, id 38 ----
            p = new CBoardCarCommand().initBoardCarCommandDefault();
            obj = p;
            break;
        case 0x430128:                                   // ---- 0x430128, id 39 ----
            p = new CPatrolCommand().initPatrolCommandDefault();
            obj = p;
            break;
        case 0x430148:                                   // ---- 0x430148, id 40 ----
            p = new CStealCommand().initStealCommandDefault();
            obj = p;
            break;
        case 0x430165:                                   // ---- 0x430165, id 41 ----
            p = new CGiveMoneyCommand().initGiveMoneyCommandDefault();
            obj = p;
            break;
        case 0x430182:                                   // ---- 0x430182, id 42 ----
            p = new CDemoTimeoutCommand().initDemoTimeoutCommandDefault();
            obj = p;
            break;
        case 0x43019f:                                   // ---- 0x43019f, id 50 ----
            p = new CNoOpControl().initNoOpControl();
            obj = p;
            break;
        case 0x4301bc:                                   // ---- 0x4301bc: default (ids 8..18, 25, 28, 29, 35, 43..49, other) ----
            // __assert, noreturn: throws HostExit, §12e
            crtAssert(0x485878, 0x48587a, 0x103);
            break;                                       // falls through to 0x4301d0 (never reached)
        default:
            throw new Error('sub_42fe20: unexpected jump target in table 0x485890');
    }
    return obj;
}

// Original: sub_42fe3f at 0x42fe3f
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 0 of the jump table at 0x485890 (id 1).
// Its code is ported inline in sub_42fe20.
export const sub_42fe3f = unported('sub_42fe3f'); // fragment of sub_42fe20 (jump-table case 0), not an entry point

// Original: sub_42fe62 at 0x42fe62
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 1 of the jump table at 0x485890 (id 2).
export const sub_42fe62 = unported('sub_42fe62'); // fragment of sub_42fe20 (jump-table case 1), not an entry point

// Original: sub_42fe82 at 0x42fe82
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 2 of the jump table at 0x485890 (id 3).
export const sub_42fe82 = unported('sub_42fe82'); // fragment of sub_42fe20 (jump-table case 2), not an entry point

// Original: sub_42fea2 at 0x42fea2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 3 of the jump table at 0x485890 (id 4).
export const sub_42fea2 = unported('sub_42fea2'); // fragment of sub_42fe20 (jump-table case 3), not an entry point

// Original: sub_42fec2 at 0x42fec2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 4 of the jump table at 0x485890 (id 5).
export const sub_42fec2 = unported('sub_42fec2'); // fragment of sub_42fe20 (jump-table case 4), not an entry point

// Original: sub_42fee2 at 0x42fee2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 5 of the jump table at 0x485890 (id 6).
export const sub_42fee2 = unported('sub_42fee2'); // fragment of sub_42fe20 (jump-table case 5), not an entry point

// Original: sub_42ff02 at 0x42ff02
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 6 of the jump table at 0x485890 (id 7).
export const sub_42ff02 = unported('sub_42ff02'); // fragment of sub_42fe20 (jump-table case 6), not an entry point

// Original: sub_42ff22 at 0x42ff22
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 18 of the jump table at 0x485890 (id 19).
export const sub_42ff22 = unported('sub_42ff22'); // fragment of sub_42fe20 (jump-table case 18), not an entry point
