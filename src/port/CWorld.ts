// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 1: accessors, ctors, dtor, map grid and object table.
//
// Representation of the raw buffers (WorldScheduler.md §B; they are not classes in _layouts.json),
// _conventions.md §12c (a raw `operator new` buffer is never a {}; no call to the sub_46a378 shim):
//   cellGridRows (+0xe)   -> grid row table (B.1), new(H*4): a JS Array of H pointers (elements 0 = NULL until
//                  written). Pointers cannot be stored in a typed array, so it is an Array (§12b "scalar
//                  array stored as Array"); element i (C table + 4*i) is cellGridRows (+0xe)[i].
//   row         -> (B.2), new(W*2): Uint16Array(W) of object ids (0xea60 = empty); only ever accessed
//                  as words (0x43a982 write, 0x43ab18 read).
//   objectTable (+0x12)  -> object table (B.3), new(0x3a980): a JS Array of 0xea60 object pointers. The original
//                  does not initialise it (B.3) makes new memory zero (NULL).
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A).
// Part 2: object removal, scheduler tick, per-category lists, random name picks, ready flags,
// notification callback, command issue/receive, player-counter controls.
//
// categoryLists (+0x1a) is the embedded CObList[0x10] array (stride 0x14, _layouts.json CWorld 0x1a): the C
// expression `this + 0x1a + k*0x14` is the element object arg1.categoryLists (+0x1a)[k].
// scheduler (+0x15a) is the CScheduler / CScheduler10 pointer; [ebx] with ebx = &this->scheduler (+0x15a) re-reads
// the field, so it is written arg1.scheduler (+0x15a) at every use.
// notifyCallback (+0x17a) is a code pointer (cdecl fn(ctx, a, b)) stored as its VA and called with callAddr.
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 3: object removal / end-of-game messages, spiral cell searches, start positions, map bounds,
// per-category levels (+0x4f2), game time (+0x166) and local-player (+0x162) accessors.
//
// Packed coordinates (WorldScheduler.md §B.2): one dword, low int16 = x (column), high int16 = y (row);
// built with pack16(x, y) and read with lo16s / hi16s.
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 4: episode result check (sub_43c1b2), episode load (sub_43c2b1, vtable slot +0x0) and the
// dtor of the embedded CObList[0x10] array at +0x1a (sub_43c300).
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { cbyte, hi16s, hi16u, i16, i8, idiv32, irem32, lo16s, lo16u, localRef, pack16, rd16s, rd32, setHi16, setLo16, u16, ugt, wr16, wr32 } from "../runtime/mem.js";
import { abs, add, fcomSW, fromDouble, fromInt32, sqrt, toDouble, toFloat32 } from "../runtime/x87.js";
import { CCadillac, CCharacter, CCommand_Id42, CControl_Id01, CControl_Id02, CControl_Id02Ex, CControl_Id05, CControl_Id07, CControl_Id19, CControl_Id50, CEmptyLot, CGameInput_Packet, CGameObject_Kind8, CGameOutput_Text, CNetMsg_49137c, CNetMsg_491394, CNetMsg_4913ac, CNetMsg_4913b8, CNetMsg_4913c4, CNetMsg_4913d0, CNetMsg_4913dc, CNetMsg_4913e8, CNetMsg_49140c, CNetMsg_491418, CNetMsg_491424, CPtr, CScheduler, CScheduler10, setClass } from "./classes.ts";
import { crtChkstk, crtExit, crtOperatorDelete, crtSleep, crtVecCtor, crtVecDtor, fclose, feof, fopen, fscanf, memmove, pow, rand, sprintf, strcmp } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { getAppTicksPerSecond, isNetPlayerStatusNegative, postGameMessage, queryCommError, readTickCount } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { isUnsignedLess } from "./free_41bf1c.js";
import { pointToLineDistance, stepCellInDirection } from "./free_427c28.js";
import { appendErrorLog } from "./free_433b20.js";
import { cellTest_448640 } from "./free_448640.js";
import { spreadVisibilityRadius8 } from "./free_44c237.js";
import { spreadVisibilityRadius9 } from "./free_453bf1.js";
import { cellTest_4565be, spreadVisibilityRadius3 } from "./free_4565be.js";
import { propagateVisibilityRadius4 } from "./free_457d79.js";
import { FR, readEpisodeSection, stackDwordRef, stackFloatRef } from "./free_4670a5.js";
// </imports>

// vtable 0x48d2f0
export class CWorld {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43ab22 at 0x43ab22
    // CWorld vtable slot +0x4 (0x48d2f4, reko line 6691). thiscall (this, s0 = id (read as word)), ret 4.
    // Object lookup: returns objectTable (+0x12)[id] if id < objectCount (+0x16), else 0.
    /** Return world object for id from the object table, or 0 if out of range */
    getObjectById(id: any): any {
        if (u16(this.objectCount) > u16(id)) {
            return this.objectTable[u16(id)];
        }
        return 0;
    }

    // Original: sub_43c2b1 at 0x43c2b1
    // CWorld vtable slot +0x0 (0x48d2f0). thiscall (this, s0, s1), ret 8 (0x43c2e0); s1 is never read.
    // Clears +0x4ca, stores the episode index (low word of s0) in +0x50a and loads episode file
    // data_48d1f4[ep] (WorldScheduler.md line 95).
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: any, unused: any): any {
        this.isRandomStart = 0;
        const epIndex = lo16s(episode);
        this.episodeIndex = epIndex;
        return this.parseEpisodeFile(ro_u32((0x48d1f4 + epIndex * 4) | 0));
    }

    // Original: sub_404b50 at 0x404b50
    // thiscall (this, s0), ret 4 (0x404b66). Stores s0 into +0x4ea.
    /** Stores the allied-victory flag (+0x4ea) checked by the end-of-game test */
    setAlliedVictoryMode(enabled: any): any {
        this.isAlliedVictory = enabled | 0;
        return enabled;
    }

    // Original: sub_404b70 at 0x404b70
    // thiscall (this, s0), ret 4 (0x404b86). Stores s0 into +0x4fe.
    /** Stores the starting money amount (+0x4fe) given to newly created players */
    setStartingMoney(amount: any): any {
        this.startingMoney = amount | 0;
        return amount;
    }

    // Original: sub_404c00 at 0x404c00
    // thiscall (this), ret (0x404c14). Returns word +0x18a in ax (ax-only).
    /** Returns the local player's number (+0x18a) */
    getLocalPlayerNumber(): any {
        // mov ax, word [eax+0x18a]. Upper eax bits = this pointer's upper half (stale)
        // only ax is the computed value (_conventions.md §7a ax-only).
        return this.localPlayerNumber;
    }

    // Original: sub_404c20 at 0x404c20
    // thiscall (this), ret (0x404c33). Returns dword +0x4fe.
    /** Returns the starting money amount (+0x4fe) */
    getStartingMoney(): any {
        return this.startingMoney;
    }

    // Original: sub_404c40 at 0x404c40
    // thiscall (this, s0), ret 4 (0x404c56). Stores the pointer s0 into +0x162 (local player object).
    /** Stores the local player object pointer (+0x162) */
    setLocalPlayer(player: any): any {
        this.localPlayer = player;
        return player;
    }

    // Original: sub_414ba0 at 0x414ba0
    // thiscall (this), ret (0x414bb3). Returns byte +0x1a6 in al (al-only).
    /** Returns the current lockstep sync phase byte (+0x1a6) */
    getSyncPhase(): any {
        // mov al, byte [eax+0x1a6]. Upper eax bits = this pointer's upper bytes (stale)
        // only al is the computed value (_conventions.md §7a al-only).
        return this.syncPhase;
    }

    // Original: sub_414cd0 at 0x414cd0
    // thiscall (this), ret (0x414ce1). Returns word +0x6 (map width W) in ax (ax-only).
    /** Returns the map width in cells (+0x6) */
    getMapWidth(): any {
        return this.mapWidth;              // upper eax bits stale
    }

    // Original: sub_414cf0 at 0x414cf0
    // thiscall (this), ret (0x414d01). Returns word +0x8 (map height H) in ax (ax-only).
    /** Returns the map height in cells (+0x8) */
    getMapHeight(): any {
        return this.mapHeight;              // upper eax bits stale
    }

    // Original: sub_414da0 at 0x414da0
    // thiscall (this), ret (0x414db3). Returns dword +0x186.
    /** Returns the flag (+0x186) that makes issued commands go to the output channel */
    isCommandRelayEnabled(): any {
        return this.isRelayMode;
    }

    // Original: sub_414de0 at 0x414de0
    // thiscall (this, s0 = float* out, s1 = index (read as word)), ret 8 (0x414dfd).
    // The callers pass the address of a stack float (e.g. 0x40c3d2 `lea ecx,[ebp-0x58]; push ecx`) and
    // then `fld dword [eax]`: s0 is a ref and the function returns it.
    /** Writes per-category float factor [index] (+0x4d6) to outValue and returns it */
    getCategoryFactor(outValue: any, index: any): any {
        const st0 = fromDouble(this.categoryFactorTable[i16(index)]);
        outValue.set(toFloat32(st0));
        return outValue;
    }

    // Original: sub_414ed0 at 0x414ed0
    // __thiscall (ecx = CWorld*, loaded from CGameScreen+0x8b4 at all 3 call sites 0x414a42/0x414aa8/0x414ae7).
    // Returns the int16 CWorld +0xa in ax; every caller extends it with cwde.
    /** Returns the int16 half map width (+0xa = W/2). */
    getHalfMapWidth(): any {
        // UNVERIFIED: _abi.json returns "eax" but only ax is written — the upper 16 bits of eax hold the upper half of
        // the `this` pointer (eax = this @0x414ed7); all 3 callers use only ax (cwde @0x414a47/0x414aad/0x414aec).
        return this.halfMapWidth;
    }

    // Original: sub_427be3 at 0x427be3
    // cdecl (s0 = CWorld*, s1 = argument for the block's slot 0x15c, s2 = packed cell (x | y<<16)), plain ret.
    // Returns 1 if the cell is valid and the block at that cell answers non-zero to vtable slot 0x15c(s1).
    // Stack sharing: s1 is pushed at 0x427bf8 before sub_43ab00 (ret 4, pops only s2) and stays on the stack;
    // eax pushed at 0x427c05 is popped by the CWorld slot +0x4 (sub_43ab22, ret 4, _vtables.json 0x48d2f0);
    // s1 is then consumed by slot 0x15c of the returned block (the function ends with pop ebx; pop ebp; ret
    // with no esp restore, so the two virtual calls together pop exactly these 2 slots).
    /** Returns 1 if the cell is in bounds and its grid object lets mover enter (vt+0x15c), else 0. */
    canObjectEnterCell(mover: any, packedCell: any): any {
        if (this.isCellInMapBounds(packedCell) !== 0) {
            // s1, left for slot 0x15c
            const eax1 = this.getCellObjectId(packedCell);
            const blk = this.getObjectById(eax1);
            // Split of the 2 pushed slots: ebx is a CWorld. It is used as `this` of the direct CWorld methods
            // sub_43bfb0 (0x427bef; reads the world dims +0x6/+0x8) and sub_43ab00 (0x427c00; reads the grid +0xe);
            // vtable 0x48d2f0 (CWorld, stored only by its ctors/dtor 0x43a12a/0x43a38f/0x43a5d0/0x43a7cb) is the only
            // vtable whose slot +0x4 is sub_43ab22 (ret 4 @0x43ab43 / 0x43ab4b); _vtables.json has no class derived from CWorld.
            // So slot +0x4 pops eax and slot 0x15c pops s1 (_abi.json indirect_call_pops_unproven: 2 settled this way).
            if (blk.canBeEnteredBy(mover) !== 0) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_427c58 at 0x427c58
    // cdecl (s0 = CWorld*, s1 = object, s2 = direction), plain ret.
    // Returns sub_427be3(s0, s1, <s1's position (slot 0x60) stepped in direction s2>).
    /** Returns whether mover can enter the cell one step from its position in direction. */
    canObjectStepInDirection(mover: any, direction: any): any {
        // s2; stays on the stack for sub_427c28, _abi.md §8 0x427c6a
        const pos = mover.getPosition();
        const nextCell = stepCellInDirection(pos, direction);
        return this.canObjectEnterCell(mover, nextCell);
    }

    // Original: sub_427cc0 at 0x427cc0
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed target cell, s3 = packed goal cell), plain ret.
    // Classifies the target cell s2: 0 invalid/blocked, 1..5 occupant classes, 6 = s2 is the goal s3.
    /** Classifies a path cell: 0 blocked, 1..5 occupancy classes, 6 when the cell is the goal. */
    classifyPathCellForMover(mover: any, packedCell: any, packedGoal: any): any {
        const intervalPtr = new CPtr();                 // [ebp-0x10] stack CPtr (decision X2 / X3)
        const timestampPtr = new CPtr();                 // [ebp-0x14] stack CPtr
        const gameTimePtr = new CPtr();                  // [ebp-0xc] stack CPtr
        const periodPtr = new CPtr();                  // [ebp-0x8] stack CPtr
        const deadlinePtr = new CPtr();                  // [ebp-0x4] stack CPtr
        if (this.isCellInMapBounds(packedCell) === 0) {
            return 0;
        }
        const objectId = this.getCellObjectId(packedCell);
        const cellObj = this.getObjectById(objectId);
        if (lo16s(packedCell) === lo16s(packedGoal) && hi16s(packedCell) === hi16s(packedGoal)) {
            return 6;
        }
        if (this.canObjectEnterCell(mover, packedCell) === 0) {
            return 0;
        }
        const occupantCount = u16(cellObj.countLiveOccupants());
        if (occupantCount === 0) {
            if (cellObj.getKind() === 2) {
                return 5;
            }
            return 4;
        }
        if (occupantCount !== 1) {
            return 1;
        }
        const occupant = cellObj.getFirstOccupant();
        const command = occupant.getCurrentCommand();
        if (!command) {
            return 2;
        }
        if ((command.getFactoryId() & 0xff) === 0x17) {
            // stays on the stack for sub_429870, _abi.md §8 0x427d8b
            const gameTime = this.copyGameTimeTo(gameTimePtr);
            const periodEnd = gameTime.roundUpToNextPeriod(periodPtr);
            // stays on the stack for sub_420b10, _abi.md §8 0x427dc3
            const push_d90 = periodEnd.value;
            const baseInterval = getBaseTimeInterval();
            const intervalRef = intervalPtr.setValue(baseInterval);
            // stays on the stack for sub_402d20, _abi.md §8 0x427db0
            const push_da0 = intervalRef.value;
            const timestamp = command.getTimestamp(timestampPtr);
            // pops [eax] and push_da0
            const deadlineValue = addGameTime(timestamp.value, push_da0);
            const deadline = deadlinePtr.setValue(deadlineValue);
            // pops [eax] and push_d90
            if (isUnsignedLess(deadline.value, push_d90) !== 0) {
                return 4;
            }
        }
        return 3;
    }

    // Original: sub_427df6 at 0x427df6
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed cell, s3 = packed goal cell, s4 = direction (read as
    // word)), plain ret. Tries the two perpendicular directions (random order) around s4; returns the first
    // direction whose step is passable and whose further step in direction s4 is valid, else 5.
    /** Tries both perpendicular directions (random order) to get around; returns one, or 5 if none. */
    findSidestepDirection(mover: any, packedCell: any, packedGoal: any, direction: any): any {
        // mov bx, word [ebp+0x18]. Only bx is loaded; the upper half of ebx is the caller's stale ebx.
        const dir = lo16s(direction);
        let turn: any = randomBelow(0x2);
        turn = (turn + turn) | 0;
        turn = (turn + 1) | 0;
        // s3; stays on the stack for sub_427cc0, _abi.md §8 0x427e3b
        const sideDir = (((dir + lo16s(turn)) | 0) % 4) | 0;     // edx (signed remainder; | 0 keeps int32, no -0)
        const sideCell = stepCellInDirection(packedCell, sideDir);
        // preserved by sub_427c28
        const sideClass = this.classifyPathCellForMover(mover, sideCell, packedGoal);
        if (lo16s(sideClass) > 0x3) {
            // push ebx (stays on the stack for the second sub_427c28, _abi.md §8 0x427e5a). That callee
            // reads only word [ebp+0xc] (movsx), so the stale upper half of ebx is never used: bx is passed.
            const sideCell2 = stepCellInDirection(packedCell, sideDir);
            const sideNext = stepCellInDirection(sideCell2, dir);
            if (this.canObjectEnterCell(mover, sideNext) !== 0) {
                return sideDir;
            }
        }
        // s3; stays on the stack for sub_427cc0, _abi.md §8 0x427ea7
        const altDir = (((((dir + lo16s(turn)) | 0) + 0x2) | 0) % 4) | 0; // edx (signed remainder; int32, no -0)
        const altCell = stepCellInDirection(packedCell, altDir);
        const altClass = this.classifyPathCellForMover(mover, altCell, packedGoal);
        if (lo16s(altClass) > 0x3) {
            // stays on the stack for the second sub_427c28, _abi.md §8 0x427ec6; low word read only
            const altCell2 = stepCellInDirection(packedCell, altDir);
            const altNext = stepCellInDirection(altCell2, dir);
            if (this.canObjectEnterCell(mover, altNext) !== 0) {
                return altDir;
            }
        }
        return 5;
    }

    // Original: sub_427ef5 at 0x427ef5
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed current cell, s3 = packed goal cell, s4/s5 = packed
    // cells forwarded to sub_428116), plain ret. Picks the next step direction (0..3) toward s3; 4 = at the goal or
    // blocked, 5 = no move. Returns eax at 0x42800e/0x428060/0x42808a and ax only (word of the local array) at
    // 0x42806b/0x4280f9/0x428115 (_abi.json returns_detail): the ax-only results are returned as the 16-bit value
    // (upper eax bits = stale register contents, see the comments at those returns).
    /** Picks next step direction 0..3 toward goal (4 at goal/blocked, 5 no move), tie-broken by route line. */
    chooseStepDirectionTowardGoal(mover: any, packedCell: any, packedGoal: any, packedLineStart: any, packedLineEnd: any): any {
        let dirCount: any = 0;                                          // only si is used
        const w = new Int16Array(4);                         // [ebp-0x20], [ebp-0x1e], [ebp-0x1c], [ebp-0x1a]
        if (lo16s(packedCell) === lo16s(packedGoal) && hi16s(packedCell) === hi16s(packedGoal)) {
            return 4;
        }
        w[0] = 5;
        w[1] = 5;
        if (lo16s(packedCell) < lo16s(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[lo16s(i)] = 0x2;
        }
        if (lo16s(packedCell) > lo16s(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[lo16s(i)] = 0x0;
        }
        if (hi16s(packedCell) < hi16s(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[lo16s(i)] = 0x1;
        }
        if (hi16s(packedCell) > hi16s(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[lo16s(i)] = 0x3;
        }
        w[2] = 0;
        w[3] = 0;
        let j: any = 0;
        if (lo16s(dirCount) > 0) {
            do {
                // s3; stays on the stack for sub_427cc0, _abi.md §8 0x427fb7
                // push dword [ebp+ecx-0x20] (w[bx] | w[bx+1]<<16;
                // sub_427c28 reads only the low word)
                const slot = lo16s(j);
                const nextCell = stepCellInDirection(packedCell, pack16(w[slot], w[slot + 1]));
                const cellClass = this.classifyPathCellForMover(mover, nextCell, packedGoal);
                w[2 + slot] = cellClass;
                j = (j + 1) & 0xffff;
            } while (lo16s(j) < lo16s(dirCount));
        }
        if (w[2] < w[3]) {
            const savedClass = w[2];
            const savedDir = w[0];
            w[2] = w[3];
            w[0] = w[1];
            w[3] = savedClass;
            w[1] = savedDir;
        }
        if (w[2] === 0x6) {
            if (this.canObjectStepInDirection(mover, pack16(w[0], w[1])) !== 0) {
                // ax-only (upper eax = upper half of sub_427c58's result)
                return w[0];
            }
            return 4;
        }
        if (w[2] === 0) {
            return 5;
        }
        if (w[2] !== w[3]) {
            // jne 0x428061. 0x42801e: cmp word [ebp-0x1c], 4
            if (w[3] === 0 && w[2] < 0x4) {
                const phaseMod = i8(this.getSyncPhase()) % 3;
                if (phaseMod !== 0) {
                    const sidestep = this.findSidestepDirection(mover, packedCell, packedGoal, pack16(w[0], w[1]));
                    if (lo16s(sidestep) !== 0x5) {
                        return sidestep;
                    }
                }
            }
            // ax-only (upper eax = stale: from w[3]'s load / sub_414ba0 /
            // the idiv quotient / sub_427df6's result, depending on the path)
            return w[0];
        }
        const pos = mover.getPosition();
        // no cleanup here
        const cellA = stepCellInDirection(pos, pack16(w[0], w[1]));
        const cellB = stepCellInDirection(pos, pack16(w[1], w[2]));
        // cleans the 7 slots of the three calls
        const distA = toFloat32(pointToLineDistance(packedLineStart, packedLineEnd, cellA));
        const st0 = pointToLineDistance(packedLineStart, packedLineEnd, cellB);
        const distB = toFloat32(st0);
        // st0 = var_c vs st1 = the unrounded second result
        const sw = fcomSW(fromDouble(distA), st0);
        // ZF = C3; PF = C2
        if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
            // does not read ecx
            const pick = randomBelow(0x2);
            // ax-only (upper eax = sign of the cwde)
            // sub_43b187(2) is rand() % 2 (0x43b18a..0x43b196), so the index is 0 or 1.
            return w[lo16s(pick)];
        }
        const sw_2 = fcomSW(fromDouble(distA), fromDouble(distB));
        if ((sw_2 & 0x400) === 0) {
            if ((sw_2 & 0x100) !== 0) {                      // CF = C0
                // ax-only (upper eax = upper half of the fnstsw eax)
                return w[0];
            }
        }
        // ax-only (upper eax = upper half of the fnstsw eax)
        return w[1];
    }

    // Original: sub_428244 at 0x428244
    // cdecl helper (6 slots, caller cleanup): s0 = world, s1 = actor, s2 = packed start point (x | y<<16),
    // s3 = packed goal point, s4 = out int32* (detour waypoint), s5 = CCommandEx* (history owner) or 0.
    // Searches a detour step around an obstacle. Returns 1 and stores the waypoint through s4, or returns 0.
    // Stack frame [ebp-0x3c..ebp-0x1c) is a raw byte buffer: +0x00 int16 dirFlag[4] ([ebp-0x3c]),
    // +0x08 int16 done[4] ([ebp-0x34]), +0x10 int32 point[4] ([ebp-0x2c], each {int16 x, int16 y}).
    /** Searches a detour step around an obstacle from start toward goal; stores waypoint, returns 1 or 0 */
    findDetourWaypoint(actor: any, startPos: any, goalPos: any, outWaypoint: any, historyOwner: any): any {
      const fr = new Uint8Array(0x20);        // [ebp-0x3c..ebp-0x1c): frame bytes; offset = 0x3c - disp
      // read-only data, init 0
      wr32(fr, 0x0, ro_u32(0x4837f8));
      wr32(fr, 0x4, ro_u32(0x4837fc));
      // read-only data, init 0
      wr32(fr, 0x8, ro_u32(0x483800));
      wr32(fr, 0xc, ro_u32(0x483804));
      let radius: any = 0;
      let i: any = 0;
      do {
        const slotOff = ((i << 16) >> 16) << 2;
        wr16(fr, 0x10 + slotOff, lo16s(startPos));
        wr16(fr, 0x12 + slotOff, hi16s(startPos));
        i = (i + 1) & 0xffff;
      } while (i < 0x4);
      // ax still holds word [ebp+0x12] (last load @0x4282da)
      if (hi16s(startPos) < hi16s(goalPos)) {
        wr16(fr, 0x2, 1);
      }
      if (hi16s(startPos) > hi16s(goalPos)) {
        wr16(fr, 0x6, 1);
      }
      if (lo16s(startPos) < lo16s(goalPos)) {
        wr16(fr, 0x4, 1);
      }
      if (lo16s(startPos) > lo16s(goalPos)) {
        wr16(fr, 0x0, 1);
      }
      if (!(((this.getMapWidth() << 16) >> 16) > 0)) {
        return 0;
      }
      let sideDir: any = 0;                         // [ebp-0x1a] int16 direction temp
      let candA: any = 0;                         // [ebp-0x18] int32 candidate (always written before it is read)
      let candB: any = 0;                         // [ebp-0x14] int32 candidate (always written before it is read)
      let curDir: any = 0;                         // [ebp-0x10] int32 = movsx(di)
      let dirCopy: any = 0;                          // [ebp-0x4] int32 = movsx(di)
      do {
        let dir: any = 0;                           // upper half of edi stays 0
        do {
          L_42841d: {
            const dirIdx = (dir << 16) >> 16;
            const ebxOff = 0x8 + 2 * dirIdx;
            curDir = dirIdx;
            if (rd16s(fr, ebxOff) !== 0) {
              break L_42841d;
            }
            // eax+1; signed remainder in edx
            let neighDir: any = ((dirIdx + 1) % 4) | 0;
            if (rd16s(fr, 2 * neighDir) === 0) {
              neighDir = ((curDir + 3) % 4) | 0;
              if (rd16s(fr, 2 * neighDir) === 0) {
                break L_42841d;
              }
            }
            const esiOff = 0x10 + 4 * curDir;
            const nextPos = stepCellInDirection(rd32(fr, esiOff), dir);
            wr32(fr, esiOff, nextPos);
            if (this.canObjectEnterCell(actor, nextPos) !== 0) {
              sideDir = ((((curDir + 1) % 4) | 0) << 16) >> 16;
              if (rd16s(fr, 2 * sideDir) !== 0) {
                // The dword push carries [ebp-0x18]'s low word in its upper half; sub_427c28 reads only
                // `movsx word [ebp+0xc]` (0x427c2c), so only the int16 direction is passed (X1).
                candA = stepCellInDirection(rd32(fr, esiOff), sideDir);
                if (this.canObjectEnterCell(actor, candA) !== 0) {
                  if (historyOwner === 0) {
                    outWaypoint.set(candA);
                    return 1;
                  }
                  if ((historyOwner.countPositionInHistory(candA) & 0xffff) === 0) {
                    outWaypoint.set(candA);
                    return 1;
                  }
                  wr16(fr, ebxOff, 1);
                }
              }
              dirCopy = (dir << 16) >> 16;
              // eax + 3
              sideDir = ((((dirCopy + 3) % 4) | 0) << 16) >> 16;
              if (rd16s(fr, 2 * sideDir) === 0) {
                break L_42841d;
              }
              // only the int16 is read, X1
              candB = stepCellInDirection(rd32(fr, 0x10 + 4 * dirCopy), sideDir);
              if (this.canObjectEnterCell(actor, candB) === 0) {
                break L_42841d;
              }
              if (historyOwner === 0) {
                outWaypoint.set(candB);
                return 1;
              }
              if ((historyOwner.countPositionInHistory(candB) & 0xffff) === 0) {
                outWaypoint.set(candB);
                return 1;
              }
            }
            wr16(fr, 0x8 + 2 * ((dir << 16) >> 16), 1);
          }
          dir = (dir + 1) & 0xffff;
        } while (dir < 0x4);
        radius = ((radius + 1) << 16) >> 16;
      } while (((this.getMapWidth() << 16) >> 16) > radius);
      return 0;
    }

    // Original: sub_437260 at 0x437260
    // thiscall (this), ret (0x437273). Returns dword +0x16a.
    /** Returns the sync phase interval in ms (+0x16a, initially 1000) */
    getSyncIntervalMs(): any {
        return this.syncIntervalMs;
    }

    // Original: sub_438540 at 0x438540
    // thiscall (this), ret (0x438552). Returns &this->categoryFactorTable (+0x4d6) (the embedded float[5] array).
    /** Returns the embedded array of 5 per-category float factors (+0x4d6) */
    getCategoryFactors(): any {
        return this.categoryFactorTable;            // mov eax, this; §4: pointer to embedded array
    }

    // Original: sub_43a7c0 at 0x43a7c0
    // CWorld dtor, non-deleting (thiscall (this), ret at 0x43a872).
    /** Destructor: frees all objects, object table, map grid, scheduler and category lists */
    destroy(): any {
        setClass(this, CWorld);
        let i: any = 0;
        if (u16(this.objectCount) !== 0) {
            do {
                // raw operator delete, no virtual dtor; WorldScheduler.md §B.3
                crtOperatorDelete(this.objectTable[u16(i)]);
                i = i16(i + 1);
            } while (u16(this.objectCount) > u16(i));
        }
        this.objectCount = 0;
        const table = this.objectTable;
        if (table) {
            crtOperatorDelete(table);
        }
        if (this.cellGridRows !== 0) {
            i = 0;
            if (i16(this.mapHeight) > 0) {
                do {
                    // free one grid row
                    crtOperatorDelete(this.cellGridRows[u16(i)]);
                    i = i16(i + 1);
                } while (u16(i) < i16(this.mapHeight));
            }
            crtOperatorDelete(this.cellGridRows);
        }
        // call sub_46af0c (plain delete, no virtual dtor;
        // the push is popped by the `add esp, 4` at 0x43a869)
        crtOperatorDelete(this.scheduler);
        // destroys the 16 embedded CObList
        // eax is not written after this call, so sub_43c300's eax is what the dtor returns.
        return destroyWorldObListArray(this.categoryLists);
    }

    // Original: sub_43a873 at 0x43a873
    // thiscall (this, s0 = W (read as word), s1 = H (read as word)), ret 8 (0x43a943).
    // Allocates the map grid (WorldScheduler.md §B.1/§B.2) and fills every cell with 0xea60 (empty).
    /** Allocates the width x height map grid and fills every cell with the empty id */
    initMapGrid(width: any, height: any): any {
        const h = i16(height);
        const w = i16(width);
        this.mapWidth = w;
        this.mapHeight = h;
        this.halfMapWidth = i16((w - (w >> 31)) >> 1);
        this.halfMapHeight = i16((h - (h >> 31)) >> 1);
        // operator new(H*4) @0x43a8ad: raw buffer of H row pointers, see the file header.
        // UNVERIFIED: a negative H (operator new of a huge unsigned size) is not modelled; new Array throws.
        this.cellGridRows = new Array(h).fill(0);
        let rowIdx: any = 0;
        if (h > rowIdx) {
            const rowBytes = (i16(width) + i16(width)) | 0;
            do {
                // operator new(W*2) @0x43a8d1: raw buffer of W uint16 cells, see the file header.
                // UNVERIFIED: a negative W (operator new of a huge unsigned size) is not modelled; Uint16Array throws.
                this.cellGridRows[rowIdx] = new Uint16Array(rowBytes >> 1);
                rowIdx = i16(rowIdx + 1);
            } while (rowIdx < h);
        }
        let result: any = 0;
        let cellX: any = 0;                     // x, low word of the packed dword
        if (i16(this.mapWidth) > 0) {
            do {
                let cellY: any = 0;             // y, high word
                if (i16(this.mapHeight) > 0) {
                    do {
                        result = this.setCellObjectId(pack16(cellX, cellY), 0xea60);
                        cellY = i16(cellY + 1);
                    } while (i16(this.mapHeight) > cellY);
                }
                cellX = i16(cellX + 1);
            } while (i16(this.mapWidth) > cellX);
        }
        // eax = 0 (0x43a8eb) or the ax value left by the last sub_43a965 call; no caller uses it (0x4036ae)
        return result;
    }

    // Original: sub_43a946 at 0x43a946
    // thiscall (this), ret (0x43a964).
    /** Activates the timer object (+0x172) and seeks the scheduler to its first event */
    startWorldTimers(): any {
        this.timerObject.onAddedToWorld();
        return this.scheduler.seekFirstEvent();
    }

    // Original: sub_43a965 at 0x43a965
    // thiscall (this, s0 = packed x | y<<16, s1 = object id (read as word)), ret 8 (0x43a98a).
    // Writes one map cell: row y, column x (WorldScheduler.md §B.2).
    /** Writes an object id into the map cell at packed (x,y) */
    setCellObjectId(packedPos: any, objectId: any): any {
        const id = lo16u(objectId);
        const x = lo16s(packedPos);
        const y = hi16s(packedPos);
        this.cellGridRows[y][x] = id;
        // ax-only return: upper eax bits are the caller's stale eax
        return id;
    }

    // Original: sub_43a990 at 0x43a990
    // thiscall (this, s0 = object), ret 4 (0x43aaf6). Registers the object in the object table, gives it
    // the next id and, for kind-1 objects, stamps its id over its map footprint. Returns the id in ax.
    /** Assigns the next object id, stores it in the table, stamps static footprints; returns id */
    registerObject(object: any): any {
        if (!(u16(this.objectCount) < 0xea60)) {
            // "Maximum number of objects exceeded."
            appendErrorLog(0x48d25c, 0x525);
            crtExit(1);
        }
        // The dword push also covers the +0x18 gap; per decision X1 it is ported as the 16-bit field.
        object.setObjectId(this.objectCount);
        let newId: any = this.objectCount;
        this.objectCount = u16(this.objectCount + 1);
        newId = newId & 0xffff;
        this.objectTable[newId] = object;
        object.onAddedToWorld();
        if (lo16u(object.getPlacementKind()) === 1) {
            let block: any = 0;
            const footSize = lo16s(object.getFootprintSize());
            // packed x | y<<16
            const pos = object.getPosition();
            let cellX: any = lo16s(pos);
            const originY = hi16s(pos);
            const originX = cellX;
            const minX = (originX - footSize) | 0;
            if (minX < originX) {
                // jl +2
                const hasRows = (((originY - footSize) | 0) < originY) ? 1 : 0;
                do {
                    let cellY: any = originY;
                    if (hasRows !== 0) {
                        // var_1c = &+0x16
                        const minY = (originY - footSize) | 0;
                        do {
                            // = x | y<<16, var_24 low, var_22 high
                            const cellId = this.getCellObjectId(pack16(cellX, cellY));
                            if (u16(cellId) !== 0xea60) {
                                // (sub_43ab22 reads only the low word); mov edi, eax
                                const occupant = this.getObjectById(cellId);
                                block = occupant.getParentBlock();
                                if (block) {
                                    block.removeOccupant(occupant);
                                }
                            }
                            // push dword [ebp-0x24]; mov ecx, ebx; call sub_43a965 (ret 8; it reads only the
                            // low word of the id slot, whose upper half is the stale pointer half of ecx)
                            this.setCellObjectId(pack16(cellX, cellY), u16(this.objectCount - 1));
                            cellY = i16(cellY - 1);
                        } while (cellY > minY);
                    }
                    cellX = i16(cellX - 1);
                } while (cellX > minX);
            }
            object.setParentBlock(block);
            if (block) {
                block.addOccupant(object);
            }
        }
        // dec ax. ax-only return:
        // the upper eax bits are stale.
        return u16(this.objectCount - 1);
    }

    // Original: sub_43ab00 at 0x43ab00
    // thiscall (this, s0 = packed x | y<<16), ret 4 (0x43ab1f). Reads one map cell (object id) in ax.
    /** Returns the object id stored in the map cell at packed (x,y) */
    getCellObjectId(packedPos: any): any {
        const cellX = lo16s(packedPos);
        const cellY = hi16s(packedPos);
        // ax-only return: the upper eax bits are the sign extension of x.
        return this.cellGridRows[cellY][cellX];
    }

    // Original: sub_43ab50 at 0x43ab50
    // thiscall (this, s0 = object), ret 4 (0x43abcd). Removes the object from the object table and from
    // the scheduler (WorldScheduler.md §B.3).
    /** Clears the object's table slot, detaches it from its host and removes its events */
    unregisterObject(object: any): any {
        if (lo16u(object.getObjectId()) !== 0) {
            const id = object.getObjectId() & 0xffff;
            this.objectTable[id] = 0;
        }
        object.onRemovedFromWorld();
        const placement = lo16s(object.getPlacementKind());
        switch (placement) {
            case 1:
                break;
            case 2: {
                object.getHostObject();
                // push ebx (argument of the [edi]+0x84 call below; slot +0x12c takes no stack
                // argument: the first call at 0x43aba0 pushes nothing)
                const host = object.getHostObject();
                host.removeOccupant(object); // pops the 0x43aba6 push
                break;
            }
            case 0:
                break;
            default:
                break;
        }
        // (scheduler slot +0x18: remove every event of this target); eax = its return value
        return this.scheduler.removeEventsFor(object);
    }

    // Original: sub_43abd0 at 0x43abd0
    // thiscall (this, s0 = time budget in ticks), ret 4 (0x43ad03). CWorld tick: dispatches due
    // scheduler events (WorldScheduler.md §M) until the GetTickCount budget or the per-tick event budget
    // (eventsPerTickBudget (+0x506)) is exhausted.
    /** Dispatches due scheduler events until the tick time or per-tick event budget runs out */
    runSchedulerTick(timeBudget: any): any {
        let keepGoing: any = 1;
        const lastPhase = this.lastAppliedSyncPhase;
        if ((lastPhase & 0xff) !== (this.syncPhase & 0xff)) {
            if ((lastPhase & 0xff) !== 0xff) {
                this.scheduler.advanceCursorHour();
            }
            this.lastAppliedSyncPhase = i8(this.syncPhase);
            const pending = this.scheduler.countPendingEventsInHour();
            const numer = (((getAppTicksPerSecond() + pending) | 0) - 1) | 0;
            const ticksPerSec = getAppTicksPerSecond();
            this.eventsPerTickBudget = idiv32(numer, ticksPerSec, 0x43ac2a);
        }
        const pendingAtStart = this.scheduler.countPendingEventsInHour();
        // caching of field addresses only; every use below re-reads the field)
        // [ebp-0x14], [ebp-0x10]: stack CPtr temporaries (decision X2 / X3)
        const timeTmp = new CPtr();
        const timeCopy = new CPtr();
        let processed: any = 0;
        do {
            const deadline = (readTickCount() + timeBudget) | 0;
            let handled: any = 1;
            G.data_48d284 = readTickCount() | 0;
            if ((readTickCount() | 0) < deadline) {
                for (;;) {
                    // push ecx (argument of sub_4175e0 below;
                    // scheduler slot +0x8 takes no stack argument, _abi.json sub_416b30 / sub_416fc8)
                    const curEvent = this.scheduler.getCurrentEvent();
                    const eventTime = curEvent.getEventTime(timeTmp);
                    // gameTime (+0x166) = event time
                    this.gameTime.setValueAndCopyTo(timeCopy, eventTime.value);
                    const eventCode = curEvent.getEventCode();
                    const eventTarget = curEvent.getEventTarget();
                    // sub_417600 sets only ax (0x41760a: mov ax, word [eax+0x10]). The upper half of the dword
                    // pushed at 0x43ad3e is the high word of the event pointer esi. Every slot +0x2c handler
                    // reads only that word, or nothing. Some read it directly; others forward it with
                    // `push dword [ebp+8]` to parents that read only the word: sub_423ee0 @0x423f26 and sub_428500
                    // @0x4286c3 -> sub_4279e7; sub_429375 @0x4293b8 -> sub_428500; sub_42a535 @0x42a777 ->
                    // sub_439620; sub_438490 @0x43852c and sub_462590 @0x4626a3 -> sub_430a58; sub_429c60 @0x429d02
                    // -> sub_414f40, which does not read it. The exception is CNetPlayerSlot sub_45ada7: it pushes
                    // the full dword (0x45adcc / 0x45ae3b) and leaves it on the stack across sub_45a8b5 (no stack
                    // param). Its vt+0x90 sub_45b170 then compares it as a dword (cmp eax, dword [ebp+0xc] @0x45b176).
                    // UNVERIFIED: if a CNetPlayerSlot is ever a timer target, the original compares the stale
                    // upper 16 bits too.
                    const handlerResult = eventTarget.onTimerEvent(eventCode);
                    handled = handlerResult;
                    if (handlerResult !== 0) {
                        if (this.scheduler.getCurrentEvent() === curEvent) {
                            // delete current event
                            this.scheduler.removeCurrentEvent();
                        }
                    }
                    if ((readTickCount() | 0) >= deadline) {
                        break;
                    }
                    if (handled !== 1) {
                        break;
                    }
                }
            }
            G.data_48d288 = (G.data_48d288 + ((readTickCount() - G.data_48d284) | 0)) | 0;
            const now = readTickCount() | 0;
            if (now > ((G.data_48d280 + 0x44c) | 0)) {
                G.data_48d288 = 0;
                G.data_48d280 = readTickCount() | 0;
            }
            if (((this.scheduler.countPendingEventsInHour() | 0) < 1) || handled === 0) {
                keepGoing = 0;
            }
            const pendingNow = this.scheduler.countPendingEventsInHour();
            processed = (pendingAtStart - pendingNow) | 0;
            // = eventsPerTickBudget (+0x506)
            if (!(processed < (this.eventsPerTickBudget | 0))) {
                keepGoing = 0;
            }
        } while (keepGoing !== 0);
        return processed;                         // unchanged to 0x43ad03
    }

    // Original: sub_43ae61 at 0x43ae61
    // thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43ae81). Appends the object to list k.
    /** Appends the object to per-category object list listIndex */
    addToCategoryList(object: any, listIndex: any): any {
        const list = this.categoryLists[listIndex];
        // CObList insert, mode 8 = append
        return list.insert(8, object);
    }

    // Original: sub_43ae84 at 0x43ae84
    // thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43aeed). Removes the object from list k.
    /** Finds and removes the object from per-category object list listIndex */
    removeFromCategoryList(object: any, listIndex: any): any {
        const list = this.categoryLists[listIndex];
        let cur: any = list.seek(4, 0);
        if (cur !== object && cur !== 0) {
            do {
                cur = list.seek(5, 0);  // same CObList
            } while (cur !== object && cur !== 0);
        }
        if (cur !== 0) {
            const listRef = this.categoryLists[listIndex];
            return listRef.removeCurrent();
        }
        return cur;                         // 0x43aeaa / 0x43aec8: mov ebx, eax
    }

    // Original: sub_43aef0 at 0x43aef0
    // thiscall (this, s0 = list index k), ret 4 (0x43af06). Returns &this->categoryLists (+0x1a)[k] (a CObList).
    /** Returns the per-category object list at listIndex (+0x1a) */
    getCategoryList(listIndex: any): any {
        // (pointer to offset 0 of the element struct = the element object, _conventions.md §12b)
        return this.categoryLists[listIndex];
    }

    // Original: sub_43af10 at 0x43af10
    // thiscall (this, s0 = target, s1 = code, s2 = time), ret 0xc (0x43af31). Schedules an event.
    /** Schedules a timer event with code for target at the given game time */
    scheduleEvent(target: any, eventCode: any, time: any): any {
        return this.scheduler.scheduleEvent(target, eventCode, time);
    }

    // Original: sub_43af34 at 0x43af34
    // thiscall (this, s0 = callback VA, s1 = callback context), ret 8 (0x43af53).
    /** Stores the notification callback code pointer and its context */
    setNotifyCallback(callbackAddr: any, context: any): any {
        this.notifyCallback = callbackAddr;             // code pointer VA
        this.notifyContext = context;
        return context;
    }

    // Original: sub_43b000 at 0x43b000
    // thiscall (this, s0 = kind (read as word), s1), ret 8 (0x43b184). Picks a random name string (image
    // char* table entry) for kind 1..6 that is not yet used in the matching CWorld list; at most 5 picks
    // (the 5th pick is returned untested). Returns the string VA (0 for a kind outside 1..6).
    /** Picks a random name of kind 1..6 not already used by owner's objects (max 5 tries) */
    pickUniqueRandomName(nameKind: any, owner: any): any {
        let name: any = 0;
        let tries: any = 5;
        const kindIdx = (lo16s(nameKind) - 1) | 0;
        if (!ugt(kindIdx, 5)) {
            // jmp dword [4*ebx + 0x48d294] (jump table, 6 entries, _globals.md: 43b027 43b064
            // 43b0a1 43b0de 43b117 43b14c)
            switch (ro_u32(0x48d294 + Math.imul(kindIdx, 4))) {
                case 0x43b027:
                    for (;;) {
                        // image char* table
                        name = ro_u32(0x48c590 + Math.imul((rand() % 0xc6) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(1).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b064:
                    for (;;) {
                        // rand()
                        name = ro_u32(0x48c95c + Math.imul((rand() % 8) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0a1:
                    for (;;) {
                        // rand()
                        name = ro_u32(0x48c9f0 + Math.imul((rand() % 0xa) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0de:
                    for (;;) {
                        // rand()
                        name = ro_u32(0x48cb68 + Math.imul((rand() % 0x1c) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b117:
                    for (;;) {
                        // rand()
                        name = ro_u32(0x48cc84 + Math.imul((rand() % 0x10) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b14c:
                    for (;;) {
                        // rand()
                        name = ro_u32(0x48c8ec + Math.imul((rand() % 5) | 0, 4));
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(2).containsTypeName(name);
                        if (taken === 0) break;       // falls to 0x43b17c
                    }
                    break;
            }
        }
        return name;
    }

    // Original: sub_43b1d8 at 0x43b1d8
    // thiscall (this), ret (0x43b20a). Sets ready flag A (+0x19a); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag A; notifies callback(0,0x400) when all three ready flags are set */
    markEpisodeLoaded(): any {
        this.isEpisodeLoaded = 1;
        if (this.isLocalPlayerJoined !== 0 && this.isMapLoaded !== 0) {
            this.invokeNotifyCallback(0, 0x400);
        }
        // eax not set: original returns caller's stale eax (_abi.json returns "none"; on the call path
        // eax is sub_43b271's return value)
        return;
    }

    // Original: sub_43b210 at 0x43b210
    // thiscall (this), ret (0x43b247). Sets ready flag C (+0x1a2); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag C; notifies callback(0,0x400) when all three ready flags are set */
    markMapLoaded(): any {
        let result: any = 1;
        this.isMapLoaded = result;
        if (this.isEpisodeLoaded !== 0 && this.isLocalPlayerJoined !== 0 && result !== 0) {
            result = this.invokeNotifyCallback(0, 0x400);
        }
        return result;
    }

    // Original: sub_43b248 at 0x43b248
    // thiscall (this), ret (0x43b270). Returns (isLocalPlayerJoined (+0x19e) && isEpisodeLoaded (+0x19a)) ? 1 : 0.
    /** Returns 1 if ready flags A and B are both set, else 0 */
    isEpisodeLoadedAndJoined(): any {
        if (this.isLocalPlayerJoined !== 0 && this.isEpisodeLoaded !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43b271 at 0x43b271
    // thiscall (this, s0, s1), ret 8 (0x43b294). Calls the notification callback fn(ctx, s0, s1) if set.
    /** Calls the notification callback fn(context, param, code) if one is set */
    invokeNotifyCallback(param: any, eventCode: any): any {
        let result: any = this.notifyCallback;
        if (result !== 0) {
            // (cdecl code pointer, values stored: 0x4192f5 / 0x419310, WorldScheduler.md §A +0x17a)
            result = callAddr(result, this.notifyContext, param, eventCode);
        }
        return result;
    }

    // Original: sub_43b297 at 0x43b297
    // thiscall (this, s0 = command object), ret 4 (0x43b33b). Issues a command: forwards it to the output
    // channel (+0x4ce) when isRelayMode (+0x186) is set, otherwise executes it now or schedules it for the next
    // whole hour (code 1).
    /** Relays the command to the output channel or executes it now / schedules it next hour */
    issueCommand(command: any): any {
        let esi: any = this;
        // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
        const nowTime = new CPtr();
        const nextHour = new CPtr();
        if (esi.isRelayMode !== 0) {
            command.onBeforeIssue();
            // cdecl; popped at 0x43b2cd
            esi.field_0x4ce.writeCommand(command);
            command.onAfterIssue();
            // crt.js: the original leaves p - 4; no caller reads it
            return crtOperatorDelete(command);
        }
        command.setWorld(esi);
        command.onBeforeIssue();
        if (command.executesImmediately() !== 0) {
            esi = command.onTimerEvent(1);
            // call [edx+0x68]. Slot +0x68 returns "none"
            // for every CCommand/CControl class, so eax keeps slot +0x2c's value (= esi).
            command.onAfterIssue();
            if (esi !== 0) {
                return crtOperatorDelete(command);
            }
            return esi;
        }
        const gameTime = esi.copyGameTimeTo(nowTime);
        // call sub_429870 (ret 4, pops the &var_4 pushed at 0x43b310;
        // *var_4 = next whole hour)
        const nextPeriod = gameTime.roundUpToNextPeriod(nextHour);
        const result = esi.scheduleEvent(command, 1, nextPeriod.field_0x0);
        // call [edx+0x68]. Slot +0x68 returns "none"
        // for every CCommand/CControl class, so eax keeps sub_43af10's return value.
        command.onAfterIssue();
        return result;
    }

    // Original: sub_43b340 at 0x43b340
    // thiscall (this), ret (0x43b353). Returns dword +0x16e.
    /** Returns the game-over/result flag (+0x16e) */
    isGameOver(): any {
        return this.gameOverFlag;
    }

    // Original: sub_43b354 at 0x43b354
    // thiscall (this), ret (0x43b3d8 / 0x43b3e0). When isRelayMode (+0x186) is set, reads one command from the input
    // channel (+0x4d2) and executes or schedules it. Returns 1 if a command was read, else 0.
    /** Reads one command from the input channel and executes or schedules it; 1 if read */
    receiveRelayedCommand(): any {
        // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
        const nowTime = new CPtr();
        const nextHour = new CPtr();
        if (this.isRelayMode === 0) {
            return 0;
        }
        let gotCommand: any = 0;
        const cmdRef = localRef(gotCommand);        // CCommand* out-param
        this.commandInput.readCommand(cmdRef);
        if (cmdRef.get() !== gotCommand) {
            gotCommand = 1;
            let cmd: any = cmdRef.get();
            if (cmd.executesImmediately() !== 0) {
                cmd = cmdRef.get();
                if (cmd.onTimerEvent(gotCommand) !== 0) {
                    crtOperatorDelete(cmdRef.get());
                }
            } else {
                const gameTime = this.copyGameTimeTo(nowTime);
                const nextPeriod = gameTime.roundUpToNextPeriod(nextHour);
                this.scheduleEvent(cmdRef.get(), gotCommand, nextPeriod.field_0x0);
            }
        }
        return gotCommand;
    }

    // Original: sub_43b3e1 at 0x43b3e1
    // thiscall (this, s0 (never read), s1 = phase (read as byte)), ret 8 (0x43b459).
    /** Counts a player ack of phase; when all acked and ready, issues next-phase command */
    acknowledgeSyncPhase(unused1: any, phase: any): any {
        if (this.isHost !== 0) {
            if ((this.syncPhase & 0xff) === (phase & 0xff)) {
                this.phaseAckCount = i16(this.phaseAckCount + 1);
                if (u16(this.phaseAckCount) === u16(this.playerCount)) {
                    if (this.isLocalTurnDone !== 0) {
                        // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b3e4); sub_4047e2
                        // reads only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
                        const nextPhase = i8(((i8(this.syncPhase) + 1) | 0) % 0x80);
                        let cmd: any = new CControl_Id05().initControlId05(nextPhase);  // decision X2 (ctor sub_4047e2 = CControl_Id05)
                        this.issueCommand(cmd);
                    }
                }
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Original: sub_43b460 at 0x43b460
    // thiscall (this, s0 = phase (read as byte)), ret 4 (0x43b48d). al-only return.
    /** If turnIndex differs from the current sync turn (+0x1a6), adopts it and resets ack count/ready flag. */
    beginLockstepTurn(turnIndex: any): any {
        let phase: any = this.syncPhase;
        if ((phase & 0xff) !== (turnIndex & 0xff)) {
            phase = i8(turnIndex);
            this.syncPhase = phase;
            this.phaseAckCount = 0;
            this.isLocalTurnDone = 0;
        }
        // al-only return: upper eax bits are the caller's stale eax
        return phase;
    }

    // Original: sub_43b490 at 0x43b490
    // thiscall (this), ret (0x43b4fc).
    /** In net mode sets local-ready; if all players acked, issues CControl_Id05 with the next turn index. */
    markLocalTurnDoneAndBroadcastNext(): any {
        if (this.isHost !== 0) {
            const doneFlag: number = 1;
            this.isLocalTurnDone = doneFlag;
            if (u16(this.phaseAckCount) === u16(this.playerCount) && doneFlag !== 0) {
                // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b493); sub_4047e2 reads
                // only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
                const nextPhase = i8(((i8(this.syncPhase) + 1) | 0) % 0x80);
                let control: any = new CControl_Id05().initControlId05(nextPhase);  // decision X2 (ctor sub_4047e2 = CControl_Id05)
                this.issueCommand(control);
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Original: sub_43b677 at 0x43b677
    // thiscall (this, s0 = object), ret 4 (0x43b70e). Notifies the callback (code 0x1000), prints the
    // "object lost" message when +0x186 is set, then removes the object through sub_43b711.
    /** Notifies callback, posts defeat (local) or 'X was destroyed' message, then removes the player. */
    eliminatePlayerWithMessage(player: any): any {
        const msgBuffer = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43b67a: sub esp, 0x100)
        const msgPos = ro_i32(0x48d2c0);       // _globals.json 0x48d2c0: read-only, init -1
        this.invokeNotifyCallback(player, 0x1000);
        if (this.isRelayMode !== 0) {
            if (this.getLocalPlayer() === player) {
                postGameMessage(2, msgPos, G.data_4a0cc0.getString(0x13, 1));
            } else {
                const playerName = player.getName();
                const fmt = G.data_4a0cc0.getString(0x13, 2);
                // Stack-sharing: the name pushed at 0x43b6d2 survived sub_467000 and is sprintf's 3rd slot.
                sprintf(msgBuffer, fmt, playerName);
                // sprintf's 3 + sub_408a70's 3 slots
                postGameMessage(5, msgPos, msgBuffer);
            }
        }
        // eax not written afterwards
        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43b711 at 0x43b711
    // thiscall (this, s0 = object), ret 4 (0x43b825). Removes the object from the world; when +0x186 is set
    // it then checks the remaining entries of list 2 (game-over tests, messages 0x13/3 and 0x13/4).
    /** Removes the player; if <2 alive or all survivors allied, posts victory text and clears callbacks. */
    removePlayerAndCheckVictory(player: any): any {
        const msgPos = ro_i32(0x48d2c4);
        const timeTmp = new CPtr();    // [ebp-0x10] stack CPtr temporary (decision X2 / X3)
        this.unregisterObject(player);
        if (this.isRelayMode === 0) {
            return this;                  // loaded at 0x43b730
        }
        let n: any = 0;                         // 16-bit counter in si
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
        const players = this.getCategoryList(2);
        let cand: any = players.seek(4, 0);
        if (cand !== 0) {
            do {
                if (cand.isAlive() !== 0) {
                    n = u16(n + 1);
                }
                cand = players.seek(5, 0);
            } while (cand !== 0);
        }
        if (u16(n) < 2) {
            if (this.localPlayer.isAlive() !== 0) {
                const playerNum = this.localPlayer.getPlayerNumber();
                let print: any = 1;
                if (lo16u(isNetPlayerStatusNegative(playerNum)) !== 0) {
                    const gameTime = this.copyGameTimeTo(timeTmp).getValue();
                    const endTime = Math.imul(getBaseTimeInterval(), 0x384);
                    if ((gameTime | 0) === (endTime | 0)) {
                        print = 0;
                    }
                }
                if (print) {
                    postGameMessage(3, msgPos, G.data_4a0cc0.getString(0x13, 3));
                }
            }
            this.gameOverFlag = 0;
            this.notifyCallback = 0;
            return this;
        }
        if (this.isAlliedVictory === 0) {
            return this;
        }
        n = 0;
        let alliedFound: any = 0;
        let hasMore: any = 1;
        let index: any = 0;                      // word [ebp-0x4]
        for (;;) {
            index = 0;
            cand = players.seek(4, 0);
            if (cand !== 0) {
                if (i16(n) > 0 || cand.isAlive() === 0) {
                    for (;;) {
                        index = i16(index + 1);
                        cand = players.seek(5, 0);
                        if (cand === 0) {
                            break;
                        }
                        if (index < i16(n)) {
                            continue;
                        }
                        if (cand.isAlive() === 0) {
                            continue;
                        }
                        break;
                    }
                }
            }
            if (cand !== 0) {
                let other: any = players.seek(4, 0);
                while (other !== 0) {
                    if (other.isAlive() !== 0) {
                        if ((other.getRelation(cand) | 0) === 1) {
                            alliedFound = 1;
                        } else if ((cand.getRelation(other) | 0) === 1) {
                            alliedFound = 1;
                        }
                    }
                    other = players.seek(5, 0);
                }
                // esi = eax = 0 here; only si is reloaded at 0x43b7c2 (the upper half of esi is not used)
            } else {
                hasMore = 0;
            }
            n = i16(index + 1);
            if (hasMore === 0 || alliedFound !== 0) {
                break;
            }
        }
        if (alliedFound !== 0) {
            // var_c is only set inside the 0x43b909 loop, which exits to 0x43b7c2 with eax = 0 (the list
            // call at 0x43b947 returned 0); 0x43b7c2..0x43b7d8 do not write eax.
            return 0;
        }
        if (this.localPlayer.isAlive() !== 0) {
            postGameMessage(3, msgPos, G.data_4a0cc0.getString(0x13, 4));
        }
        this.gameOverFlag = 0;
        this.notifyCallback = 0;
        return this;
    }

    // Original: sub_43b955 at 0x43b955
    // thiscall (this, s0 = object), ret 4 (0x43ba0e). Spiral search outward from the object's position
    // (vt+0x60, packed x | y<<16) for a cell whose object answers vt+0x158 == 1 and vt+0x130 == 0.
    // The loop has no other exit (the ring counters are int16 and wrap).
    /** Spiral search from the object's cell for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearObject(object: any): any {
        const origin = object.getPosition();
        let radius: any = 1;
        let negRadius: any = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                // low word: var_10 + y
                const maxY = i16(radius + hi16s(origin));
                let cellX: any = i16(negRadius + lo16s(origin));
                const minY = i16(negRadius + hi16s(origin));
                const maxX = i16(radius + lo16s(origin));
                do {
                    if (!(negRadius > radius)) {
                        let cellY: any = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                // (sub_43ab22 reads only the low word of the pushed id)
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0) {
                                    return road;
                                }
                            }
                            cellY = i16(cellY + 1);
                        } while (cellY <= maxY);
                    }
                    cellX = i16(cellX + 1);
                } while (maxX >= cellX);
            }
            negRadius = i16(negRadius - 1);
            radius = i16(radius + 1);
        }
    }

    // Original: sub_43ba34 at 0x43ba34
    // thiscall (this, s0 = object), ret 4 (0x43bafb). Same spiral search as sub_43b955 with the extra
    // condition vt+0x170 == 0.
    /** Spiral search from the object's cell for an unoccupied, unrestricted road cell; returns it. */
    findFreeUnrestrictedRoadCellNearObject(object: any): any {
        const origin = object.getPosition();
        let radius: any = 1;
        let negRadius: any = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                const maxY = i16(radius + hi16s(origin));
                let cellX: any = i16(negRadius + lo16s(origin));
                const minY = i16(negRadius + hi16s(origin));
                const maxX = i16(radius + lo16s(origin));
                do {
                    if (!(negRadius > radius)) {
                        let cellY: any = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                // vt+0x170 likewise runs only on CRoad (sub_420c50) / CRoad_S (sub_420c60), which take no
                                // stack arg (_abi.json stack_slots 0).
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0 &&
                                    road.isRestrictedRoad() === 0) {
                                    return road;
                                }
                            }
                            cellY = i16(cellY + 1);
                        } while (cellY <= maxY);
                    }
                    cellX = i16(cellX + 1);
                } while (maxX >= cellX);
            }
            negRadius = i16(negRadius - 1);
            radius = i16(radius + 1);
        }
    }

    // Original: sub_43bc06 at 0x43bc06
    // thiscall (this, s0 = x (low word used), s1 = y (low word used)), ret 8 (0x43bcb4). Spiral search
    // outward from (x, y) with the sub_43b955 condition (vt+0x158 == 1, vt+0x130 == 0).
    /** Spiral search outward from (x, y) for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearXY(x: any, y: any): any {
        let radius: any = 1;
        let negRadius: any = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                const maxY = i16(radius + lo16s(y));
                let cellX: any = i16(negRadius + lo16s(x));
                const minY = i16(negRadius + lo16s(y));
                const maxX = i16(radius + lo16s(x));
                do {
                    if (!(negRadius > radius)) {
                        let cellY: any = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0) {
                                    return road;
                                }
                            }
                            cellY = i16(cellY + 1);
                        } while (cellY <= maxY);
                    }
                    cellX = i16(cellX + 1);
                } while (maxX >= cellX);
            }
            negRadius = i16(negRadius - 1);
            radius = i16(radius + 1);
        }
    }

    // Original: sub_43bce0 at 0x43bce0
    // thiscall (this, s0 = object), ret 4 (0x43bd7d). Fills the object's square footprint (size vt+0x64,
    // anchored at vt+0x60, extending to lower x/y) with new CEmptyLot objects, then removes the object.
    /** Fills the building's square footprint with new CEmptyLot objects, then removes the building. */
    replaceBuildingWithEmptyLots(building: any): any {
        let offX: any = 0;
        if (lo16s(building.getFootprintSize()) > 0) {
            do {
                let offY: any = 0;
                if (lo16s(building.getFootprintSize()) > offY) {
                    do {
                        let lotPos: any = building.getPosition();
                        lotPos = setLo16(lotPos, lo16s(lotPos) - offX);
                        lotPos = setHi16(lotPos, hi16s(lotPos) - offY);
                        let lot: any = new CEmptyLot().initEmptyLot(this, lotPos);
                        this.registerObject(lot);
                        offY = i16(offY + 1);
                    } while (lo16s(building.getFootprintSize()) > offY);
                }
                offX = i16(offX + 1);
            } while (lo16s(building.getFootprintSize()) > offX);
        }
        // eax not written afterwards
        return this.unregisterObject(building);
    }

    // Original: sub_43bd80 at 0x43bd80
    // thiscall (this, s0 = source of packed start positions, s1 = count (read as word)), ret 8 (0x43bdb4).
    // Copies count dwords into +0x1a8 (no bound check against its 200 entries) and stores count in +0x4c8.
    /** Copies count packed start positions into +0x1a8 and stores the count in +0x4c8. */
    setStartPositions(packedPositions: any, count: any): any {
        const byteCount = i16(count) << 2;
        // (memcpy, cdecl; its 0xc bytes are popped at 0x43bdae). &this->startPositions (+0x1a8) is the embedded array itself.
        // UNVERIFIED: original can overflow startPositions (+0x1a8) here when count > 200.
        // The only caller (sub_403690 0x4036bd) passes elemPtr(CControl_Id01.field_0x754e, 0, 4), an array of 4-byte
        // {int16, int16} structs; startPositions (+0x1a8) is a Uint32Array per _layouts.json, so sub_469380 serializes the records
        // into its bytes (struct<->bytes, §12b).
        memmove(this.startPositions, packedPositions, byteCount);
        const count16 = lo16s(count);
        this.startPositionCount = count16;
        // eax = upper half of sub_469380's return (the dst pointer) | ax; the pointer half is not representable.
        // No caller uses the result (CControl_Id01 sub_403690 0x4036bd). Returns the ax value.
        return count16;
    }

    // Original: sub_43bdb7 at 0x43bdb7
    // thiscall (this, s0 = uint32* out (ref, §4)), ret 4 (0x43be80 / 0x43be98). Picks a start position
    // whose cell object has vt+0x78 == 0 (random pick when +0x4ca != 0, else the first). Returns 1 and
    // writes the packed position to *out, or returns 0 if every position is taken.
    /** Picks an unowned start position (random or first); writes it to out, returns 1, or 0 if none. */
    pickFreeStartPosition(outPackedPos: any): any {
        let freeCount: any = 0;
        let idx: any = 0;
        if (i16(this.startPositionCount) > 0) {
            // register caching only
            do {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[i16(idx)] | 0));
                if (cellObj.getOwner() === 0) {
                    freeCount = i16(freeCount + 1);
                }
                idx = i16(idx + 1);
            } while (i16(this.startPositionCount) > idx);
        }
        if (freeCount === 0) {
            return 0;
        }
        if (i16(this.isRandomStart) !== 0) {
            let cellObj: any;
            do {
                // (the dword push also covers +0x4ca; sub_43b187 reads only the low word — decision X1)
                idx = randomBelow(this.startPositionCount);
                cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[i16(idx)] | 0));
            } while (cellObj.getOwner() !== 0);
        } else {
            idx = 0;
            if (!(i16(this.startPositionCount) > 0)) {
                return 0;
            }
            // lea of +0x1a8 / +0x4c8 into [ebp-0xc] / [ebp-0x8] (register caching only)
            for (;;) {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[i16(idx)] | 0));
                if (cellObj.getOwner() === 0) {
                    break;                  // -> 0x43be66
                }
                idx = i16(idx + 1);
                if (!(i16(this.startPositionCount) > idx)) {
                    return 0;
                }
            }
        }
        outPackedPos.set(this.startPositions[i16(idx)]);
        return 1;
    }

    // Original: sub_43bee0 at 0x43bee0
    // thiscall (this), ret (0x43bfac); _abi.json returns "none". Sets +0x16e = 1 and prints the end-of-game
    // message (string 0x13/5 with the local player's name) at the local player's kind-9 object position.
    /** Sets game-started flag (+0x16e) and posts 'Welcome to Chicago' at the local player's HQ position. */
    showWelcomeMessageAtLocalHq(): any {
        const msgBuffer = new Int8Array(0x100);   // [ebp-0x104] stack char buffer (0x43bee3: sub esp, 0x104)
        this.gameOverFlag = 1;
        // _globals.json 0x48d2cc: read-only, init 0
        let hqPos: any = ro_i32(0x48d2cc);
        if (this.getLocalPlayer() !== 0) {
            // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
            const list = this.getCategoryList(0);
            let object: any = list.seek(4, 0);
            while (object !== 0) {
                if ((object.getKind() | 0) === 9) {
                    const owner = object.getOwner();
                    if (owner === this.getLocalPlayer()) {
                        hqPos = object.getPosition();
                    }
                }
                object = list.seek(5, 0);
            }
        }
        const localPlayer = this.getLocalPlayer();
        const playerName = localPlayer.getName();
        // image cstr "«Чикаго, 1932: ..." in cp1251, reko 0x476950
        const format = G.data_4a0cc0.getString(0x13, 5);
        // Stack-sharing: 0x476950 (0x43bf72) and the name (0x43bf71) survived sub_467000 and are
        // sprintf's 3rd and 4th slots.
        sprintf(msgBuffer, format, 0x476950, playerName);
        // sprintf's 4 + sub_408a70's 3 slots
        postGameMessage(0, hqPos, msgBuffer);
        return; // eax not set: original returns caller's stale eax (sub_408a70 returns none)
    }

    // Original: sub_43bfb0 at 0x43bfb0
    // thiscall (this, s0 = packed x | y<<16), ret 4 (0x43bfee). InBounds: 0 <= x < W and 0 <= y < H.
    /** Returns 1 if packed (x, y) satisfies 0 <= x < width and 0 <= y < height, else 0. */
    isCellInMapBounds(packedCell: any): any {
        let ax: any = lo16s(packedCell);
        if (ax < 0) {
            return 0;
        }
        const y = hi16s(packedCell);
        if (y < 0) {
            return 0;
        }
        const width = i16(this.mapWidth);
        if (width <= ax) {
            return 0;
        }
        ax = i16(this.mapHeight);
        if (ax > y) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43c113 at 0x43c113
    // thiscall (this, s0 = index (full dword)), ret 4 (0x43c12b). Returns word +0x4f2[index] in ax.
    /** Returns the per-category level word +0x4f2[categoryIndex]. */
    getCategoryLevel(categoryIndex: any): any {
        // eax keeps the upper half of the index (callers use only ax).
        return ((categoryIndex & 0xffff0000) | lo16u(this.categoryLevels[categoryIndex])) | 0;
    }

    // Original: sub_43c150 at 0x43c150
    // thiscall (this, s0 = CPtr* out), ret 4 (0x43c16a). Copies the game time (+0x166) to *out; returns out.
    /** Copies the current game time (+0x166) into the out CPtr and returns it. */
    copyGameTimeTo(outTime: any): any {
        const time = this.gameTime.value;
        outTime.value = time;
        return outTime;
    }

    // Original: sub_43c170 at 0x43c170
    // thiscall (this), ret (0x43c183). Returns the game time value (+0x166).
    /** Returns the current game time value in minutes (+0x166). */
    getGameTimeValue(): any {
        return this.gameTime.value;
    }

    // Original: sub_43c184 at 0x43c184
    // thiscall (this), ret (0x43c197). Returns the local player object (+0x162).
    /** Returns the local player object (+0x162). */
    getLocalPlayer(): any {
        return this.localPlayer;
    }

    // Original: sub_43c198 at 0x43c198
    // thiscall (this, s0 = object), ret 4 (0x43c1af). Inserts the object into list 0xe (sub_43ae61).
    /** Inserts a victory-condition object into object list 0xe. */
    addVictoryCondition(condition: any): any {
        // eax not written afterwards
        return this.addToCategoryList(condition, 0xe);
    }

    // Original: sub_43c1b2 at 0x43c1b2
    // thiscall (this = CWorld in ecx, `mov edi, ecx` 0x43c1c2), plain `ret` (0x43c200 / 0x43c2b0).
    // Walks object list 0xe (this+0x1a+0xe*0x14) with CObList slot 0 (op 4 = first, op 5 = next) until an
    // object's slot 0 (called with the world) returns nonzero; then that object's slot +4 (called with the
    // local player +0x162) selects SUCCESSTEXT (type 3) or FAILURETEXT (type 2) from the current episode file
    // data_48d1f4[+0x50a], which is posted through sub_408a70. Finally +0x16e and +0x17a are cleared.
    /** On the first met victory condition posts episode SUCCESSTEXT/FAILURETEXT and clears callbacks. */
    checkVictoryConditionsAndEndEpisode(): any {
        crtChkstk();
        const list = this.getCategoryList(0xe);                   // CObList this+0x1a+0xe*0x14
        // CObList sub_4169b0, ret 8; stack sharing (§7a,
        // _abi.md §8 proven): the `push 4` @0x43c1c6 and `push 0` @0x43c1c4 left by sub_43aef0 are its arguments.
        let cond: any = list.seek(4, 0);
        if (cond === 0) {
            return cond;
        }
        for (;;) {
            // List 0xe is filled only by sub_43c198 (0x43c19f push 0xe; the only sub_43ae61 call with index 0xe, and no
            // other code inserts into this+0x132 = this+0x1a+0xe*0x14). Its callers (0x40456d, 0x4674c5..0x467cc5) insert only CNetMsg_49xxxx
            // objects (base 0x491370: 0x49137c 0x491394 0x4913ac 0x4913b8 0x4913c4 0x4913d0 0x4913dc 0x4913e8 0x491400
            // 0x49140c 0x491418 0x491424), whose slot +0x0 and slot +0x4 all pop exactly one slot (_abi.json stack_slots 1),
            // so the one pushed slot (edi) is the whole argument.
            const met = cond.isEpisodeEndMet(this);
            if (met !== 0) break;
            // CObList sub_4169b0, ret 8
            cond = list.seek(5, 0);
            if (cond === 0) {
                return cond;
            }
        }
        const msgParam = ro_i32(0x48d2d4);                  // read-only, init 0xffffffff
        // Same CNetMsg_49xxxx classes as above: slot +0x4 pops exactly the one pushed slot.
        if (cond.isVictoryFor(this.localPlayer) !== 0) {
            // [ebp-0x2008] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
            // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
            // cannot be opened or has no SUCCESSTEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
            // sub_408a70 then reads stack garbage; zero-filled here.
            const successText = new Uint8Array(0x1000);
            // episode file name ptr
            const fileName = ro_u32((0x48d1f4 + i16(this.episodeIndex) * 4) | 0);
            // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c256)
            readEpisodeSection(0x48d2d8, fileName, successText, 0x1000);
            // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2d8/file/buf/0x1000 — stack-sharing, §7a)
            postGameMessage(3, msgParam, successText, 0x48d2d8, fileName, successText, 0x1000);
        } else {
            // [ebp-0x1004] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
            // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
            // cannot be opened or has no FAILURETEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
            // sub_408a70 then reads stack garbage; zero-filled here.
            const failureText = new Uint8Array(0x1000);
            // episode file name ptr
            const fileName = ro_u32((0x48d1f4 + i16(this.episodeIndex) * 4) | 0);
            // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c293)
            readEpisodeSection(0x48d2e4, fileName, failureText, 0x1000);
            // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2e4/file/buf/0x1000 — stack-sharing, §7a)
            postGameMessage(2, msgParam, failureText, 0x48d2e4, fileName, failureText, 0x1000);
        }
        this.gameOverFlag = 0;
        this.notifyCallback = 0;
        return; // eax not set: original returns caller's stale eax (0x43c2b0; eax last set by sub_408a70's path / lea buf)
    }

    // Original: sub_43c2e3 at 0x43c2e3
    // thiscall (ecx = CWorld, set by the only caller 0x46724a in sub_4670a5), 1 stack slot (ret 4 @0x43c2fb):
    // s0 = int16 value → CWorld isRandomStart (+0x4ca) (WorldScheduler.md: nonzero → random start in sub_43bdb7).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax.
    /** Stores the episode RANDOM flag (+0x4ca) selecting random vs first-free start positions. */
    setRandomStartPositions(randomFlag: any): any {
        const flag = lo16s(randomFlag);
        this.isRandomStart = flag;
        return flag;                                          // ax-only result
    }

    // Original: sub_4470d0 at 0x4470d0
    // cdecl, 6 slots: s0 = world (CWorld), s1 = visibility buffer (byte buffer, (2r+1)^2), s2 = packed centre cell
    // (lo16 x @[ebp+0x10], hi16 y @[ebp+0x12]), s3 = dx (word), s4 = dy (word), s5 = r (word). Returns 1 when
    // buf[(dy+r)*(2r+1) + dx + r] == 1, the cell (x+dx, y+dy) is valid, the cell's object answers vtable +0x168 nonzero
    // and sqrt(pow(dx',2) + pow(dy',2)) <= r; else 0.
    /** Returns 1 if buffer cell (dx,dy) is set, in bounds, see-through and within radius, else 0. */
    isVisibilityCellLit(visBuffer: any, packedCenter: any, dx: any, dy: any, radius: any): any {
      const rad = lo16s(radius);
      let idx: any = lo16s(dy);
      idx = (idx + rad) | 0;
      const rowStride = (2 * rad + 1) | 0;
      idx = Math.imul(idx, rowStride);
      idx = (idx + lo16s(dx)) | 0;
      if (cbyte(visBuffer, (idx + rad) | 0) !== 1) {
        return 0;
      }
      const cellX = (lo16s(packedCenter) + dx) & 0xffff;
      const cellY = (hi16s(packedCenter) + dy) & 0xffff;
      const pos = pack16(cellX, cellY);                  // dword [ebp-0x14]
      if (this.isCellInMapBounds(pos) === 0) {
        return 0;
      }
      idx = this.getCellObjectId(pos);
      const cell = this.getObjectById(idx);
      if (cell.isSeeThrough() === 0) {
        return 0;
      }
      // push 0 → y = 2.0 (double)
      // add esp, 0x10 @0x447175
      const st0_1 = pow(toDouble(fromInt32((lo16s(cellX) - lo16s(packedCenter)) | 0)), 2.0);
      // 0x447196: fstp tbyte [ebp-0x10] (first result kept)
      const st0_2 = pow(toDouble(fromInt32((lo16s(cellY) - hi16s(packedCenter)) | 0)), 2.0);
      // fld tbyte [ebp-0x10]
      const st = sqrt(add(st0_2, st0_1));
      // ficomp dword [ebp-0x1c]
      const sw = fcomSW(st, fromInt32(rad));
      if ((sw & 0x4100) === 0) {
        return 0;
      }
      if ((sw & 0x400) !== 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_4471d0 at 0x4471d0
    // cdecl, 6 slots, same meaning as sub_4470d0 (s3 = dx, s4 = dy, s5 = r, all read as words). Tests the neighbour
    // cell(s) one step closer to the centre with sub_4470d0; if none is visible, clears buf[(dy+r)*(2r+1) + dx + r].
    // Return value (no caller reads it: sub_447660 discards it): sub_4470d0's nonzero result, or the x87 status word
    // (ax only) on the early exits, or the buffer address (edi + offset) after the clear.
    /** Clears buffer cell (dx,dy) unless a neighbour one step closer to the centre is visible. */
    occludeVisibilityCell(visBuffer: any, packedCenter: any, dx_: any, dy_: any, radius: any): any {
      const rad = lo16s(radius);
      const rowStride = lo16s(2 * rad + 1);
      const dx = lo16s(dx_);                                // word [ebp+0x14]
      const dy = lo16s(dy_);                                // word [ebp+0x18]
      let r: any = 0;
      let sw: any = 0;
      clear: {
        if (dx === 0) {
          if (dy > 0) {
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, lo16s(dy - 1), rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, lo16s(dy + 1), rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        if (dy === 0) {
          if (dx > 0) {
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), dy_, rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), dy_, rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        if ((sw & 0x400) === 0 && (sw & 0x4000) !== 0) {
          // ---- 0x447334: diagonal ----
          if (dx < 0 && dy < 0) {
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), lo16s(dy + 1), rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          if (dx > 0 && dy > 0) {
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), lo16s(dy - 1), rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          if (dx > 0 && dy < 0) {
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), lo16s(dy + 1), rad);
            if (lo16s(r) !== 0) return r;
            break clear;                                   // falls into 0x447639
          }
          if (dx >= 0 || dy <= 0) {
            // UNVERIFIED: eax = fnstsw result of 0x44725b; only ax is defined (upper 16 bits are the caller's eax).
            return sw;
          }
          // dx' = dy - 1
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), lo16s(dy - 1), rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        if ((sw & 0x4100) === 0) {
          if (dx > 0) {
            if (dy > 0) {
              const yDec1 = lo16s(dy - 1);
              r = this.isVisibilityCellLit(visBuffer, packedCenter, dx, yDec1, rad);
              if (lo16s(r) !== 0) return r;
              r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), yDec1, rad);
              if (lo16s(r) !== 0) return r;
              break clear;
            }
            const yInc1 = lo16s(dy + 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yInc1, rad);
            if (lo16s(r) !== 0) return r;
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), yInc1, rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          if (dy > 0) {
            const yDec2 = lo16s(dy - 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yDec2, rad);
            if (lo16s(r) !== 0) return r;
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), yDec2, rad);
            if (lo16s(r) !== 0) return r;
            break clear;
          }
          const yInc2 = lo16s(dy + 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yInc2, rad);
          if (lo16s(r) !== 0) return r;
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), yInc2, rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        sw = fcomSW(abs(fromInt32(dx)), abs(fromInt32(dy)));
        if ((sw & 0x4100) !== 0) {
          // UNVERIFIED: eax = fnstsw result of 0x447287; only ax is defined (upper 16 bits are the caller's eax).
          return sw;
        }
        // ---- |dx| > |dy| ----
        if (dy > 0) {
          if (dx > 0) {
            const xDec1 = lo16s(dx - 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec1, lo16s(dy - 1), rad);
            if (lo16s(r) !== 0) return r;
            r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec1, dy_, rad);
            if (lo16s(r) === 0) break clear;
            return r;                                      // return eax
          }
          const xInc1 = lo16s(dx + 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc1, lo16s(dy - 1), rad);
          if (lo16s(r) !== 0) return r;
          r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc1, dy_, rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        if (dx > 0) {
          // dx' = dy + 1
          const xDec2 = lo16s(dx - 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec2, lo16s(dy + 1), rad);
          if (lo16s(r) !== 0) return r;
          r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec2, dy_, rad);
          if (lo16s(r) !== 0) return r;
          break clear;
        }
        const xInc2 = lo16s(dx + 1);
        r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc2, lo16s(dy + 1), rad);
        if (lo16s(r) !== 0) return r;
        r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc2, dy_, rad);
        if (lo16s(r) !== 0) return r;
      }
      let idx: any = Math.imul((dy + rad) | 0, rowStride);
      idx = (idx + dx) | 0;
      visBuffer[(idx + rad) | 0] = 0;
      // UNVERIFIED: the original returns the pointer edi + eax (0x447654: jmp 0x4472e4); no caller reads it, the byte
      // offset from the buffer start is returned instead.
      return idx;
    }

    // Original: sub_447660 at 0x447660
    // cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = r (word). Fills the
    // (2r+1)^2 buffer with 1, then walks the square rings i = 2..r and lets sub_4471d0 clear the occluded cells.
    // Returns eax: (2r+1)^2 when r < 2, else the last sub_4471d0 result (sub_447870 passes it on; no caller reads it).
    /** Fills a (2r+1)^2 visibility buffer, then clears occluded cells ring by ring outward. */
    computeVisibilityByRings(visBuffer: any, packedCenter: any, radius: any): any {
      const r = lo16s(radius);
      const side = lo16s(2 * r + 1);
      let ring: any = 0;
      let result: any = Math.imul(side, side);
      if (result > ring) {
        const cellCount = result;
        do {
          visBuffer[ring] = 1;
          ring = lo16s(ring + 1);
        } while (ring < cellCount);
      }
      ring = 2;
      if (r < ring) {
        return result;
      }
      let minOff: any = lo16s(0xfffe);
      do {
        let dy: any = minOff;
        if (dy <= ring) {
          do {
            this.occludeVisibilityCell(visBuffer, packedCenter, minOff, dy, r);
            result = this.occludeVisibilityCell(visBuffer, packedCenter, ring, dy, r);
            dy = lo16s(dy + 1);                      // add esp, 0x30 @0x4476fc
          } while (dy <= ring);
        }
        let dx: any = minOff;
        if (dx <= ring) {
          do {
            this.occludeVisibilityCell(visBuffer, packedCenter, dx, minOff, r);
            result = this.occludeVisibilityCell(visBuffer, packedCenter, dx, ring, r);
            dx = lo16s(dx + 1);                      // add esp, 0x30 @0x447732
          } while (dx <= ring);
        }
        minOff = lo16s(minOff - 1);
        ring = lo16s(ring + 1);
      } while (ring <= r);
      return result;
    }

    // Original: sub_447870 at 0x447870
    // cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = radius / shape (word).
    // Radii 8, 4, 3 and 9 use precomputed shape routines on the scratch grid 0x4e3058 (G.data_4e3058, uint8[31*31],
    // _globals.md); any other value runs the ray walk sub_447660. Returns eax of the last call.
    /** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9. */
    computeVisibilityArea(visBuffer: any, packedCenter: any, radius: any): any {
      if (lo16s(radius) === 0x8) {
        this.computeVisibilityShapeRadius8(G.data_4e3058, packedCenter);
        // add esp, 0x14 @0x44789f
        return spreadVisibilityRadius8(visBuffer, G.data_4e3058);
      }
      const r = lo16s(radius);
      if (r === 0x4) {
        this.computeVisibilityShapeRadius4(G.data_4e3058, packedCenter);
        // add esp, 0x14 @0x4478e4
        return propagateVisibilityRadius4(visBuffer, G.data_4e3058);
      }
      if (r === 0x3) {
        this.computeVisibilityShapeRadius3(G.data_4e3058, packedCenter);
        // add esp, 0x14 @0x447902
        return spreadVisibilityRadius3(visBuffer, G.data_4e3058);
      }
      if (r === 0x9) {
        this.computeVisibilityShapeRadius9(G.data_4e3058, packedCenter);
        // add esp, 0x14 @0x447920
        return spreadVisibilityRadius9(visBuffer, G.data_4e3058);
      }
      // low word = cx; sub_447660 reads it as a word @0x44766c
      // push ebx; call sub_447660; add esp, 0x10 @0x4478c3
      return this.computeVisibilityByRings(visBuffer, packedCenter, r);
    }

    // Original: sub_448640 at 0x448640..0x44c236
    // cdecl (caller cleans: sub_447870 0x44789f add esp, 0x14 covers this call's 3 slots + the next call's 2).
    // s0 = CWorld* (esi, 0x448647), s1 = byte grid (edi, 0x44864a), s2 = packed (x = [ebp+0x10], y = [ebp+0x12]).
    // Fully unrolled in the original: 193 cell probes + 96 constant-zero cells = 289 bytes (17x17, stride 0x11).
    // Returns eax = the result of the last probe (0x44c1a0/0x44c19c), unchanged by the trailing zero stores.
    /** Unrolled 17x17 visibility shape probe (radius 8) of see-through cells around the centre. */
    computeVisibilityShapeRadius8(grid: any, packedCenter: any): any {
        // enter 0x74, 0
        let seen: any = 0, ax: any = 0, yM3: any = 0, cx: any = 0, dx: any = 0;
        let cellX: any = 0, cellY: any = 0;                   // [ebp-0x74] lo / [ebp-0x72] hi (packed coordinate slot)
        let xM7: any = 0, yM2: any = 0, yM1: any = 0, yP1: any = 0, yP2: any = 0, yP3: any = 0, xM6: any = 0, yM5: any = 0,
            yM4: any = 0, yP4: any = 0, yP5: any = 0, xM5: any = 0, yM6: any = 0, yP6: any = 0, xM4: any = 0, xM3: any = 0,
            yM7: any = 0, yP7: any = 0, xM2: any = 0, xM1: any = 0, xP1: any = 0, xP2: any = 0, xP3: any = 0, xP4: any = 0,
            xP5: any = 0, xP6: any = 0, xP7: any = 0;   // dword stack locals [ebp-N] (low word only)
        seen = 0;
        grid[0x0] = seen;
        grid[0x11] = seen;
        grid[0x22] = seen;
        grid[0x33] = seen;
        grid[0x44] = seen;
        grid[0x55] = seen;
        grid[0x66] = seen;
        grid[0x77] = seen;
        grid[0x88] = seen;
        grid[0x99] = seen;
        grid[0xaa] = seen;
        grid[0xbb] = seen;
        grid[0xcc] = seen;
        grid[0xdd] = seen;
        grid[0xee] = seen;
        grid[0xff] = seen;
        grid[0x110] = seen;
        grid[0x1] = seen;
        grid[0x12] = seen;
        grid[0x23] = seen;
        grid[0x34] = seen;
        grid[0x45] = seen;
        dx = lo16s(packedCenter);
        dx = lo16s(dx + -7);
        cellX = dx;
        yM3 = hi16s(packedCenter);
        yM3 = lo16s(yM3 + -3);
        cellY = yM3;
        xM7 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x56] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -2);
        cellY = dx;
        yM2 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x67] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -1);
        cellY = dx;
        yM1 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x78] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x89] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + 1);
        cellY = dx;
        yP1 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9a] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + 2);
        cellY = dx;
        yP2 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xab] = seen;
        ax = xM7;                                // low word used
        cellX = ax;
        ax = hi16s(packedCenter);
        ax = lo16s(ax + 3);
        cellY = ax;
        yP3 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xbc] = seen;
        grid[0xcd] = 0;
        grid[0xde] = 0;
        grid[0xef] = 0;
        grid[0x100] = 0;
        grid[0x111] = 0;
        grid[0x2] = 0;
        grid[0x13] = 0;
        grid[0x24] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -6);
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -5);
        cellY = dx;
        xM6 = ax;                                // only the low word is ever read back
        yM5 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x35] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -4);
        cellY = dx;
        yM4 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x46] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x57] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x68] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x79] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8a] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9b] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xac] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xbd] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + 4);
        cellY = dx;
        yP4 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xce] = seen;
        ax = xM6;                                // low word used
        cellX = ax;
        ax = hi16s(packedCenter);
        ax = lo16s(ax + 5);
        cellY = ax;
        yP5 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xdf] = seen;
        grid[0xf0] = 0;
        grid[0x101] = 0;
        grid[0x112] = 0;
        grid[0x3] = 0;
        grid[0x14] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -5);
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -6);
        cellY = dx;
        xM5 = ax;                                // only the low word is ever read back
        yM6 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x25] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x36] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x47] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x58] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x69] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7a] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8b] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9c] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xad] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xbe] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xcf] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe0] = seen;
        ax = xM5;                                // low word used
        cellX = ax;
        ax = hi16s(packedCenter);
        ax = lo16s(ax + 6);
        cellY = ax;
        yP6 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf1] = seen;
        grid[0x102] = 0;
        grid[0x113] = 0;
        grid[0x4] = 0;
        grid[0x15] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -4);
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        xM4 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x26] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x37] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x48] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x59] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6a] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7b] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8c] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9d] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xae] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xbf] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd0] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe1] = seen;
        ax = xM4;                                // low word used
        cellX = ax;
        ax = yP6;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf2] = seen;
        grid[0x103] = 0;
        grid[0x114] = 0;
        grid[0x5] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -3);
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -7);
        cellY = dx;
        xM3 = ax;                                // only the low word is ever read back
        yM7 = dx;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x16] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x27] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x38] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x49] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5a] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6b] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7c] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8d] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9e] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xaf] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc0] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd1] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe2] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf3] = seen;
        ax = xM3;                                // low word used
        cellX = ax;
        ax = hi16s(packedCenter);
        ax = lo16s(ax + 7);
        cellY = ax;
        yP7 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x104] = seen;
        grid[0x115] = 0;
        grid[0x6] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -2);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        xM2 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x17] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x28] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x39] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4a] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5b] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6c] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7d] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8e] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x9f] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb0] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc1] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd2] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe3] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf4] = seen;
        ax = xM2;                                // low word used
        cellX = ax;
        ax = yP7;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x105] = seen;
        grid[0x116] = 0;
        grid[0x7] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -1);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        xM1 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x18] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x29] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3a] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4b] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5c] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6d] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7e] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x8f] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa0] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb1] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc2] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd3] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe4] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf5] = seen;
        ax = xM1;                                // low word used
        cellX = ax;
        ax = yP7;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x106] = seen;
        grid[0x117] = 0;
        grid[0x8] = 0;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x19] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2a] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3b] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4c] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5d] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6e] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x7f] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x90] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa1] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb2] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc3] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd4] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe5] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf6] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP7;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x107] = seen;
        grid[0x118] = 0;
        grid[0x9] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 1);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        xP1 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x1a] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2b] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3c] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4d] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5e] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x6f] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x80] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x91] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa2] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb3] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc4] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd5] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe6] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf7] = seen;
        ax = xP1;                                // low word used
        cellX = ax;
        ax = yP7;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x108] = seen;
        grid[0x119] = 0;
        grid[0xa] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 2);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        xP2 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x1b] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2c] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3d] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4e] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x5f] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x70] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x81] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x92] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa3] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb4] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc5] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd6] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe7] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf8] = seen;
        ax = xP2;                                // low word used
        cellX = ax;
        ax = yP7;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x109] = seen;
        grid[0x11a] = 0;
        grid[0xb] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 3);
        cellX = ax;
        dx = yM7;                                // low word used
        cellY = dx;
        xP3 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x1c] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2d] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3e] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x4f] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x60] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x71] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x82] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x93] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa4] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb5] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc6] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd7] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe8] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        dx = yP6;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xf9] = seen;
        ax = xP3;                                // low word used
        cellX = ax;
        ax = yP7;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x10a] = seen;
        grid[0x11b] = 0;
        grid[0xc] = 0;
        grid[0x1d] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 4);
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        xP4 = ax;                                // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2e] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x3f] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x50] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x61] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x72] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x83] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x94] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa5] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb6] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc7] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd8] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xe9] = seen;
        ax = xP4;                                // low word used
        cellX = ax;
        ax = yP6;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xfa] = seen;
        grid[0x10b] = 0;
        grid[0x11c] = 0;
        grid[0xd] = 0;
        grid[0x1e] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 5);
        cellX = ax;
        dx = yM6;                                // low word used
        cellY = dx;
        xP5 = ax;                                 // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x2f] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x40] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x51] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x62] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x73] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x84] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x95] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa6] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb7] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc8] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xd9] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        dx = yP5;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xea] = seen;
        ax = xP5;                                 // low word used
        cellX = ax;
        ax = yP6;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xfb] = seen;
        grid[0x10c] = 0;
        grid[0x11d] = 0;
        grid[0xe] = 0;
        grid[0x1f] = 0;
        grid[0x30] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 6);
        cellX = ax;
        dx = yM5;                                // low word used
        cellY = dx;
        xP6 = ax;                                 // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x41] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yM4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x52] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        cellY = yM3;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x63] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x74] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x85] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x96] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa7] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb8] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yP3;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xc9] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        dx = yP4;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xda] = seen;
        ax = xP6;                                 // low word used
        cellX = ax;
        ax = yP5;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xeb] = seen;
        grid[0xfc] = 0;
        grid[0x10d] = 0;
        grid[0x11e] = 0;
        grid[0xf] = 0;
        grid[0x20] = 0;
        grid[0x31] = 0;
        grid[0x42] = 0;
        grid[0x53] = 0;
        cx = lo16s(packedCenter);
        cx = lo16s(cx + 7);
        cellX = cx;
        cellY = yM3;
        xP7 = cx;                                 // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x64] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        dx = yM2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x75] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        dx = yM1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x86] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0x97] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        dx = yP1;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xa8] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        dx = yP2;                                // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xb9] = seen;
        ax = xP7;                                 // low word used
        cellX = ax;
        ax = yP3;                                // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_448640(this, pack16(cellX, cellY));
        grid[0xca] = seen;
        grid[0xdb] = 0;
        grid[0xec] = 0;
        grid[0xfd] = 0;
        grid[0x10e] = 0;
        grid[0x11f] = 0;
        grid[0x10] = 0;
        grid[0x21] = 0;
        grid[0x32] = 0;
        grid[0x43] = 0;
        grid[0x54] = 0;
        grid[0x65] = 0;
        grid[0x76] = 0;
        grid[0x87] = 0;
        grid[0x98] = 0;
        grid[0xa9] = 0;
        grid[0xba] = 0;
        grid[0xcb] = 0;
        grid[0xdc] = 0;
        grid[0xed] = 0;
        grid[0xfe] = 0;
        grid[0x10f] = 0;
        grid[0x120] = 0;
        return seen;
    }

    // Original: sub_44e2ec at 0x44e2ec
    // cdecl (caller cleanup, 3 slots; _abi.json params [s0, s1, s2]); returns eax (see file header for the model).
    /** Unrolled 19x19 visibility shape probe (radius 9) of see-through cells around the centre. */
    computeVisibilityShapeRadius9(grid: any, packedCenter: any): any {
      let eax: any = 0, yM4: any = 0, ecx: any = 0, edx: any = 0;   // register low halves (see header); every read follows a write
      let obj: any = 0;                              // eax after `call [vtbl+0x4]` (object whose vtbl+0x168 is called)
      let cellX: any = 0, cellY: any = 0;               // [ebp-0x84] word x / [ebp-0x82] word y of the packed point
      let xM8: any = 0, yM3: any = 0, yM2: any = 0, yM1: any = 0, yP1: any = 0, yP2: any = 0, yP3: any = 0, yP4: any = 0, xM7: any = 0, yM5: any = 0, yP5: any = 0, xM6: any = 0, yM6: any = 0, yP6: any = 0, xM5: any = 0, yM7: any = 0, yP7: any = 0, xM4: any = 0, yM8: any = 0, yP8: any = 0, xM3: any = 0, xM2: any = 0, xM1: any = 0, xP1: any = 0, xP2: any = 0, xP3: any = 0, xP4: any = 0, xP5: any = 0, xP6: any = 0, xP7: any = 0, xP8: any = 0;   // dword locals [ebp-0x80..-0x4] (low 16 bits used)
      // enter 0x84,0 / push ebx / push esi / push edi
      eax = 0;
      grid[0x0] = eax & 0xff;
      grid[0x13] = eax & 0xff;
      grid[0x26] = eax & 0xff;
      grid[0x39] = eax & 0xff;
      grid[0x4c] = eax & 0xff;
      grid[0x5f] = eax & 0xff;
      grid[0x72] = eax & 0xff;
      grid[0x85] = eax & 0xff;
      grid[0x98] = eax & 0xff;
      grid[0xab] = eax & 0xff;
      grid[0xbe] = eax & 0xff;
      grid[0xd1] = eax & 0xff;
      grid[0xe4] = eax & 0xff;
      grid[0xf7] = eax & 0xff;
      grid[0x10a] = eax & 0xff;
      grid[0x11d] = eax & 0xff;
      grid[0x130] = eax & 0xff;
      grid[0x143] = eax & 0xff;
      grid[0x156] = eax & 0xff;
      grid[0x1] = eax & 0xff;
      grid[0x14] = eax & 0xff;
      grid[0x27] = eax & 0xff;
      grid[0x3a] = eax & 0xff;
      grid[0x4d] = eax & 0xff;
      edx = (lo16u(packedCenter) - 0x8) & 0xffff;
      cellX = edx;
      yM4 = (hi16u(packedCenter) - 0x4) & 0xffff;
      cellY = yM4;
      xM8 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x60] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x3) & 0xffff;
      cellY = edx;
      yM3 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x73] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x2) & 0xffff;
      cellY = edx;
      yM2 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x86] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) - 1) & 0xffff;
      cellY = edx;
      yM1 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x99] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xac] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) + 1) & 0xffff;
      cellY = edx;
      yP1 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbf] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) + 0x2) & 0xffff;
      cellY = edx;
      yP2 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd2] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (hi16u(packedCenter) + 0x3) & 0xffff;
      cellY = edx;
      yP3 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe5] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      eax = (hi16u(packedCenter) + 0x4) & 0xffff;
      cellY = eax;
      yP4 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf8] = eax & 0xff;
      grid[0x10b] = 0;
      grid[0x11e] = 0;
      grid[0x131] = 0;
      grid[0x144] = 0;
      grid[0x157] = 0;
      grid[0x2] = 0;
      grid[0x15] = 0;
      grid[0x28] = 0;
      grid[0x3b] = 0;
      eax = (lo16u(packedCenter) - 0x7) & 0xffff;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x5) & 0xffff;
      cellY = edx;
      xM7 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      yM5 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x4e] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x61] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x74] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x87] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9a] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xad] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc0] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd3] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe6] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf9] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      eax = (hi16u(packedCenter) + 0x5) & 0xffff;
      cellY = eax;
      yP5 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10c] = eax & 0xff;
      grid[0x11f] = 0;
      grid[0x132] = 0;
      grid[0x145] = 0;
      grid[0x158] = 0;
      grid[0x3] = 0;
      grid[0x16] = 0;
      grid[0x29] = 0;
      eax = (lo16u(packedCenter) - 0x6) & 0xffff;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x6) & 0xffff;
      cellY = edx;
      xM6 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      yM6 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3c] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x4f] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x62] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x75] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x88] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9b] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xae] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc1] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd4] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe7] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfa] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10d] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      eax = (hi16u(packedCenter) + 0x6) & 0xffff;
      cellY = eax;
      yP6 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x120] = eax & 0xff;
      grid[0x133] = 0;
      grid[0x146] = 0;
      grid[0x159] = 0;
      grid[0x4] = 0;
      grid[0x17] = 0;
      eax = (lo16u(packedCenter) - 0x5) & 0xffff;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x7) & 0xffff;
      cellY = edx;
      xM5 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      yM7 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2a] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3d] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x50] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x63] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x76] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x89] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9c] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xaf] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc2] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd5] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe8] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfb] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10e] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x121] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      eax = (hi16u(packedCenter) + 0x7) & 0xffff;
      cellY = eax;
      yP7 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x134] = eax & 0xff;
      grid[0x147] = 0;
      grid[0x15a] = 0;
      grid[0x5] = 0;
      eax = (lo16u(packedCenter) - 0x4) & 0xffff;
      cellX = eax;
      edx = (hi16u(packedCenter) - 0x8) & 0xffff;
      cellY = edx;
      xM4 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      yM8 = edx;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x18] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2b] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3e] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x51] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x64] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x77] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8a] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9d] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb0] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc3] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd6] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe9] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfc] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10f] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x122] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x135] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      eax = (hi16u(packedCenter) + 0x8) & 0xffff;
      cellY = eax;
      yP8 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x148] = eax & 0xff;
      grid[0x15b] = 0;
      grid[0x6] = 0;
      eax = (lo16u(packedCenter) - 0x3) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM3 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x19] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2c] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3f] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x52] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x65] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x78] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8b] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9e] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb1] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc4] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd7] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xea] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfd] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x110] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x123] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x136] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x149] = eax & 0xff;
      grid[0x15c] = 0;
      grid[0x7] = 0;
      eax = (lo16u(packedCenter) - 0x2) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM2 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1a] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2d] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x40] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x53] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x66] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x79] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8c] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9f] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb2] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc5] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd8] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xeb] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfe] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x111] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x124] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x137] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14a] = eax & 0xff;
      grid[0x15d] = 0;
      grid[0x8] = 0;
      eax = (lo16u(packedCenter) - 1) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM1 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1b] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2e] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x41] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x54] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x67] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7a] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8d] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa0] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb3] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc6] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd9] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xec] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xff] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x112] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x125] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x138] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14b] = eax & 0xff;
      grid[0x15e] = 0;
      grid[0x9] = 0;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM8;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1c] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2f] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x42] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x55] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x68] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7b] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8e] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa1] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb4] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc7] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xda] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xed] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x100] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x113] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x126] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x139] = eax & 0xff;
      eax = lo16u(packedCenter);
      cellX = eax;
      edx = yP8;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14c] = eax & 0xff;
      grid[0x15f] = 0;
      grid[0xa] = 0;
      eax = (lo16u(packedCenter) + 1) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP1 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1d] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x30] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x43] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x56] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x69] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7c] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8f] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa2] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb5] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc8] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdb] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xee] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x101] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x114] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x127] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13a] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14d] = eax & 0xff;
      grid[0x160] = 0;
      grid[0xb] = 0;
      eax = (lo16u(packedCenter) + 0x2) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP2 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1e] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x31] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x44] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x57] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6a] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7d] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x90] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa3] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb6] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc9] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdc] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xef] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x102] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x115] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x128] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13b] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14e] = eax & 0xff;
      grid[0x161] = 0;
      grid[0xc] = 0;
      eax = (lo16u(packedCenter) + 0x3) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP3 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1f] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x32] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x45] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x58] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6b] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7e] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x91] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa4] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb7] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xca] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdd] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf0] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x103] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x116] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x129] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13c] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14f] = eax & 0xff;
      grid[0x162] = 0;
      grid[0xd] = 0;
      eax = (lo16u(packedCenter) + 0x4) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP4 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x20] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x33] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x46] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x59] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6c] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7f] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x92] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa5] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      ecx = hi16u(packedCenter);
      cellY = ecx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb8] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcb] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xde] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf1] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x104] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x117] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12a] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13d] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x150] = eax & 0xff;
      grid[0x163] = 0;
      grid[0xe] = 0;
      grid[0x21] = 0;
      eax = (lo16u(packedCenter) + 0x5) & 0xffff;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      xP5 = eax;                                               // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x34] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x47] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5a] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6d] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x80] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x93] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa6] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb9] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcc] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdf] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf2] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x105] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x118] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12b] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      eax = yP7;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13e] = eax & 0xff;
      grid[0x151] = 0;
      grid[0x164] = 0;
      grid[0xf] = 0;
      grid[0x22] = 0;
      grid[0x35] = 0;
      eax = (lo16u(packedCenter) + 0x6) & 0xffff;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      xP6 = eax;                                                // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x48] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5b] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6e] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x81] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x94] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa7] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xba] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcd] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe0] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf3] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x106] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x119] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      eax = yP6;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12c] = eax & 0xff;
      grid[0x13f] = 0;
      grid[0x152] = 0;
      grid[0x165] = 0;
      grid[0x10] = 0;
      grid[0x23] = 0;
      grid[0x36] = 0;
      grid[0x49] = 0;
      eax = (lo16u(packedCenter) + 0x7) & 0xffff;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      xP7 = eax;                                                // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5c] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6f] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x82] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x95] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa8] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbb] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xce] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe1] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf4] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x107] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      eax = yP5;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x11a] = eax & 0xff;
      grid[0x12d] = 0;
      grid[0x140] = 0;
      grid[0x153] = 0;
      grid[0x166] = 0;
      grid[0x11] = 0;
      grid[0x24] = 0;
      grid[0x37] = 0;
      grid[0x4a] = 0;
      grid[0x5d] = 0;
      eax = (lo16u(packedCenter) + 0x8) & 0xffff;
      cellX = eax;
      cellY = yM4;
      xP8 = eax;                                                // between the push and the call; only the low 16 bits are ever read back
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x70] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x83] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x96] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa9] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = hi16u(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbc] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcf] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe2] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf5] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      eax = yP4;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x108] = eax & 0xff;
      grid[0x11b] = 0;
      grid[0x12e] = 0;
      grid[0x141] = 0;
      grid[0x154] = 0;
      grid[0x167] = 0;
      grid[0x12] = 0;
      grid[0x25] = 0;
      grid[0x38] = 0;
      grid[0x4b] = 0;
      grid[0x5e] = 0;
      grid[0x71] = 0;
      grid[0x84] = 0;
      grid[0x97] = 0;
      grid[0xaa] = 0;
      grid[0xbd] = 0;
      grid[0xd0] = 0;
      grid[0xe3] = 0;
      grid[0xf6] = 0;
      grid[0x109] = 0;
      grid[0x11c] = 0;
      grid[0x12f] = 0;
      grid[0x142] = 0;
      grid[0x155] = 0;
      grid[0x168] = 0;
      return eax;                                                 // pop edi/esi/ebx
    }

    // Original: sub_4565be at 0x4565be..0x456d97
    // cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14 covers this call's 3 slots + the next call's 2).
    // s0 = CWorld* (esi, 0x4565c5), s1 = byte grid (edi, 0x4565c8), s2 = packed (x = [ebp+0x10], y = [ebp+0x12]).
    // Fully unrolled in the original: 25 cell probes (x-2..x+2 by y-2..y+2) + 24 constant-zero border cells
    // = 49 bytes (7x7, stride 7). Returns eax = the result of the last probe (0x456d70), unchanged by the
    // trailing zero stores (0x456d73..0x456d8f store the immediate 0x0, not al).
    /** Unrolled 7x7 visibility shape probe (radius 3) of see-through cells around the centre. */
    computeVisibilityShapeRadius3(grid: any, packedCenter: any): any {
        // enter 0x24, 0
        let seen: any = 0, ax: any = 0, yM2: any = 0, dx: any = 0;
        let cellX: any = 0, cellY: any = 0;                   // [ebp-0x24] lo / [ebp-0x22] hi (packed coordinate slot)
        let xM2: any = 0, yM1: any = 0, yP1: any = 0, yP2: any = 0, xM1: any = 0, xP1: any = 0, xP2: any = 0; // dword locals [ebp-N] (low word only)
        seen = 0;
        grid[0x0] = seen;
        grid[0x7] = seen;
        grid[0xe] = seen;
        grid[0x15] = seen;
        grid[0x1c] = seen;
        grid[0x23] = seen;
        grid[0x2a] = seen;
        grid[0x1] = seen;
        dx = lo16s(packedCenter);
        dx = lo16s(dx + -2);
        cellX = dx;
        yM2 = hi16s(packedCenter);
        yM2 = lo16s(yM2 + -2);
        cellY = yM2;
        xM2 = dx;                            // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x8] = seen;
        ax = xM2;                            // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + -1);
        cellY = dx;
        yM1 = dx;                            // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0xf] = seen;
        ax = xM2;                            // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x16] = seen;
        ax = xM2;                            // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        dx = lo16s(dx + 1);
        cellY = dx;
        yP1 = dx;                            // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x1d] = seen;
        ax = xM2;                            // low word used
        cellX = ax;
        ax = hi16s(packedCenter);
        ax = lo16s(ax + 2);
        cellY = ax;
        yP2 = ax;                            // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x24] = seen;
        grid[0x2b] = 0;
        grid[0x2] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + -1);
        cellX = ax;
        cellY = yM2;
        xM1 = ax;                             // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x9] = seen;
        ax = xM1;                             // low word used
        cellX = ax;
        dx = yM1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x10] = seen;
        ax = xM1;                             // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x17] = seen;
        ax = xM1;                             // low word used
        cellX = ax;
        dx = yP1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x1e] = seen;
        ax = xM1;                             // low word used
        cellX = ax;
        ax = yP2;                            // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x25] = seen;
        grid[0x2c] = 0;
        grid[0x3] = 0;
        ax = lo16s(packedCenter);
        cellX = ax;
        cellY = yM2;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0xa] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yM1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x11] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x18] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x1f] = seen;
        ax = lo16s(packedCenter);
        cellX = ax;
        dx = yP2;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x26] = seen;
        grid[0x2d] = 0;
        grid[0x4] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 1);
        cellX = ax;
        cellY = yM2;
        xP1 = ax;                             // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0xb] = seen;
        ax = xP1;                             // low word used
        cellX = ax;
        dx = yM1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x12] = seen;
        ax = xP1;                             // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x19] = seen;
        ax = xP1;                             // low word used
        cellX = ax;
        dx = yP1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x20] = seen;
        ax = xP1;                             // low word used
        cellX = ax;
        ax = yP2;                            // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x27] = seen;
        grid[0x2e] = 0;
        grid[0x5] = 0;
        ax = lo16s(packedCenter);
        ax = lo16s(ax + 2);
        cellX = ax;
        cellY = yM2;
        xP2 = ax;                             // only the low word is ever read back
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0xc] = seen;
        ax = xP2;                             // low word used
        cellX = ax;
        dx = yM1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x13] = seen;
        ax = xP2;                             // low word used
        cellX = ax;
        dx = hi16s(packedCenter);
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x1a] = seen;
        ax = xP2;                             // low word used
        cellX = ax;
        dx = yP1;                            // low word used
        cellY = dx;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x21] = seen;
        ax = xP2;                             // low word used
        cellX = ax;
        ax = yP2;                            // low word used
        cellY = ax;
        // sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        seen = cellTest_4565be(this, pack16(cellX, cellY));
        grid[0x28] = seen;
        grid[0x2f] = 0;
        grid[0x6] = 0;
        grid[0xd] = 0;
        grid[0x14] = 0;
        grid[0x1b] = 0;
        grid[0x22] = 0;
        grid[0x29] = 0;
        grid[0x30] = 0;
        // pop edi/esi/ebx
        return seen;
    }

    // Original: sub_456f8c at 0x456f8c
    /** Unrolled 9x9 visibility shape probe (radius 4) of see-through cells around the centre. */
    computeVisibilityShapeRadius4(grid: any, packedCenter: any): any {
      const x = lo16s(packedCenter); // word [ebp+0x10]
      const y = hi16s(packedCenter); // word [ebp+0x12]
      let cell: any = 0; // dword [ebp-0x34]; both words are written before its first use
      let result: any;
      let obj: any;
      result = 0;
      grid[0x0] = result;
      grid[0x9] = result;
      grid[0x12] = result;
      grid[0x1b] = result;
      grid[0x24] = result;
      grid[0x2d] = result;
      grid[0x36] = result;
      grid[0x3f] = result;
      grid[0x48] = result;
      grid[0x1] = result;
      grid[0xa] = result;
      cell = pack16(x - 3, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x13] = result;
      cell = pack16(x - 3, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x1c] = result;
      cell = pack16(x - 3, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x25] = result;
      cell = pack16(x - 3, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x2e] = result;
      cell = pack16(x - 3, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x37] = result;
      grid[0x40] = 0;
      grid[0x49] = 0;
      grid[0x2] = 0;
      cell = pack16(x - 2, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0xb] = result;
      cell = pack16(x - 2, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x14] = result;
      cell = pack16(x - 2, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x1d] = result;
      cell = pack16(x - 2, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x26] = result;
      cell = pack16(x - 2, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x2f] = result;
      cell = pack16(x - 2, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x38] = result;
      cell = pack16(x - 2, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x41] = result;
      grid[0x4a] = 0;
      grid[0x3] = 0;
      cell = pack16(x - 1, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0xc] = result;
      cell = pack16(x - 1, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x15] = result;
      cell = pack16(x - 1, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x1e] = result;
      cell = pack16(x - 1, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x27] = result;
      cell = pack16(x - 1, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x30] = result;
      cell = pack16(x - 1, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x39] = result;
      cell = pack16(x - 1, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x42] = result;
      grid[0x4b] = 0;
      grid[0x4] = 0;
      cell = pack16(x, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0xd] = result;
      cell = pack16(x, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x16] = result;
      cell = pack16(x, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x1f] = result;
      cell = pack16(x, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x28] = result;
      cell = pack16(x, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x31] = result;
      cell = pack16(x, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x3a] = result;
      cell = pack16(x, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x43] = result;
      grid[0x4c] = 0;
      grid[0x5] = 0;
      cell = pack16(x + 1, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0xe] = result;
      cell = pack16(x + 1, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x17] = result;
      cell = pack16(x + 1, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x20] = result;
      cell = pack16(x + 1, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x29] = result;
      cell = pack16(x + 1, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x32] = result;
      cell = pack16(x + 1, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x3b] = result;
      cell = pack16(x + 1, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x44] = result;
      grid[0x4d] = 0;
      grid[0x6] = 0;
      cell = pack16(x + 2, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0xf] = result;
      cell = pack16(x + 2, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x18] = result;
      cell = pack16(x + 2, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x21] = result;
      cell = pack16(x + 2, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x2a] = result;
      cell = pack16(x + 2, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x33] = result;
      cell = pack16(x + 2, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x3c] = result;
      cell = pack16(x + 2, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x45] = result;
      grid[0x4e] = 0;
      grid[0x7] = 0;
      grid[0x10] = 0;
      cell = pack16(x + 3, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x19] = result;
      cell = pack16(x + 3, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x22] = result;
      cell = pack16(x + 3, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x2b] = result;
      cell = pack16(x + 3, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x34] = result;
      cell = pack16(x + 3, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0; // jne -> mov eax, 0x1; else xor eax, eax
      } else {
        result = 0;
      }
      grid[0x3d] = result;
      grid[0x46] = 0;
      grid[0x4f] = 0;
      grid[0x8] = 0;
      grid[0x11] = 0;
      grid[0x1a] = 0;
      grid[0x23] = 0;
      grid[0x2c] = 0;
      grid[0x35] = 0;
      grid[0x3e] = 0;
      grid[0x47] = 0;
      grid[0x50] = 0;
      return result; // pop edi/esi/ebx
    }

    // Original: sub_467050 at 0x467050
    // cdecl (s0 = world object, s1 = id read as a word), plain `ret`. Walks list 2 of s0 (sub_43aef0) and returns the
    // first element whose vtable[0x98] word equals s1, or 0.
    /** Returns the first player in list 2 whose episode-file id (vt+0x98) equals episodeId, or 0. */
    findPlayerByEpisodeId(episodeId: any): any {
      const wantedId = lo16u(episodeId);
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] at 0x46706e
      // (§7a stack-sharing; the list method pops them, as sub_467050 never restores esp before its pops).
      const players = this.getCategoryList(2);
      let player: any = players.seek(4, 0);
      for (;;) {
        if (player === 0) {
          return 0;
        }
        if (lo16u(player.getEpisodeId()) === wantedId) {
          return player;
        }
        player = players.seek(5, 0);
      }
    }

    // Original: sub_4670a5 at 0x4670a5
    // cdecl (plain ret): s0 = world (CWorld*, kept in esi), s1 = episode file name (char*).
    // Parses the ".epi" episode file: EPI_VER10, FUNDS, MAP, RANDOM, PLAYER*, VCOND*, UNIT*, ALLIANCE*, BRIBEADVANCE*.
    // Returns 1 on success, 0 on any error (after logging it through sub_437280).
    /** Parses an .epi episode file (funds, map, players, vconds, units, alliances); 1 on success. */
    parseEpisodeFile(fileName: any): any {
        // UNVERIFIED: the original frame bytes are uninitialised stack garbage; zero-filled here. They matter only where a
        // word is pushed that no fscanf assigned in this call (fscanf assigning fewer fields in VCOND cases 1..4, which
        // do not check the count, and the FUNDS [ebp-0x288] / RANDOM [ebp-0x284] reads, whose count is not checked either;
        // only the low word of [ebp-0x284] is preset to 0 at 0x4670b4).
        const frame = new Uint8Array(FR);
        let obj: any = 0;
        let obj2: any = 0;
        let res: any = 0;
        let lastUnit: any = 0;                                                  // [ebp-0x18]: last unit created (object*)
        wr16(frame, FR - 0x284, 0);
        res = fopen(fileName, 0x49ec30);
        const epFile = res;
        if (res === 0) {
            appendErrorLog(0x49ec32, 0x26);                                  // "Couldn't open episode file.", 0x26
            return 0;
        }
        const buf = frame.subarray(FR - 0x488);                          // [ebp-0x488]: token buffer (0x100 bytes)
        // fscanf(fp, 0x49ec58 " %s \n ", &[ebp-0x488])
        fscanf(epFile, 0x49ec58, buf);
        // strcmp(&[ebp-0x488], 0x49ec4e "EPI_VER10")
        if (strcmp(buf, 0x49ec4e) !== 0) {
            // sub_437280(0x49ecea "Unknown episode file version.", 0x2e); fclose(fp)
            appendErrorLog(0x49ecea, 0x2e);
            fclose(epFile);
            return 0;
        }
        // fscanf(fp, 0x49ec65 " %s %ld \n ", &[ebp-0x488], &[ebp-0x288])
        fscanf(epFile, 0x49ec65, buf, stackDwordRef(frame, FR - 0x288));
        // strcmp(buf, 0x49ec5f "FUNDS")
        if (strcmp(buf, 0x49ec5f) !== 0) {
            appendErrorLog(0x49ed08, 0x37);                                  // "Funds label missing.", 0x37
            fclose(epFile);                                         // fclose(fp)
            return 0;
        }
        const map388 = frame.subarray(FR - 0x388);                       // [ebp-0x388]: map name (0x100 bytes)
        // fscanf(fp, 0x49ec74 " %s %s \n ", buf, &[ebp-0x388])
        // UNVERIFIED: original can overflow [ebp-0x488]/[ebp-0x388] here (unbounded %s, X8)
        fscanf(epFile, 0x49ec74, buf, map388);
        // strcmp(buf, 0x49ec70 "MAP")
        if (strcmp(buf, 0x49ec70) !== 0) {
            appendErrorLog(0x49ed1d, 0x40);                                  // "Map label missing.", 0x40
            fclose(epFile);                                         // fclose(fp)
            return 0;
        }
        // sprintf(buf, 0x49ec7e "Maps\\%s", &[ebp-0x388]) (3 slots left on the stack until 0x4671dc)
        sprintf(buf, 0x49ec7e, map388);
        obj = new CControl_Id01().initControlId01(this, rd32(frame, FR - 0x288), 0);
        if (obj === 0 || obj.loadMapFile(buf) === 0) {
            appendErrorLog(0x49ed30, 0x49);                                  // "World creation failed! Episode map!", 0x49
            fclose(epFile);                                         // fclose(fp)
            return 0;
        }
        this.issueCommand(obj);
        // fscanf(fp, 0x49ec8d " %s %d \n ", buf, &[ebp-0x284])
        fscanf(epFile, 0x49ec8d, buf, stackDwordRef(frame, FR - 0x284));
        // strcmp(buf, 0x49ec86 "RANDOM")
        if (strcmp(buf, 0x49ec86) !== 0) {
            appendErrorLog(0x49ed54, 0x53);                                  // "Random label missing.", 0x53
            fclose(epFile);                                         // fclose(fp)
            return 0;
        }
        // ax-only result unused
        this.setRandomStartPositions(rd32(frame, FR - 0x284));
        // fscanf(fp, 0x49ec97 " %s ", buf)
        fscanf(epFile, 0x49ec97, buf);

        // ---- PLAYER section ----
        // strcmp(buf, 0x49ec08 "PLAYER")
        // feof(fp) (sub_404b90)
        if (strcmp(buf, 0x49ec08) === 0 && feof(epFile) === 0) {
            do {
                // fscanf(fp, 0x49ec9c " %d %d %d %[^\n] \n", &[ebp-0x280], &[ebp-0x27e], &[ebp-0x27c],
                // &[ebp-0x278]); add esp, 0x18
                // UNVERIFIED: original can overflow [ebp-0x278] (0x100 bytes) here (unbounded %[, X8)
                res = fscanf(epFile, 0x49ec9c, stackDwordRef(frame, FR - 0x280), stackDwordRef(frame, FR - 0x27e),
                    stackDwordRef(frame, FR - 0x27c), frame.subarray(FR - 0x278));
                if (res !== 4) {
                    appendErrorLog(0x49ed6a, 0x61);                          // "Syntax error in player desc.", 0x61
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                if (rd16s(frame, FR - 0x27e) === 0) {
                    obj2 = new CControl_Id02Ex().initControlId02Ex(1, 0, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                        rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                    obj = obj2;
                } else {
                    obj2 = new CControl_Id02Ex().initControlId02Ex(1, 1, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                        rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                    obj = obj2;
                }
                if (obj === 0) {
                    appendErrorLog(0x49ed87, 0x6d);                          // "Add player failed!", 0x6d (no fclose)
                    return 0;
                }
                this.issueCommand(obj);
                // fscanf(fp, 0x49ecae "%s ", buf)
                fscanf(epFile, 0x49ecae, buf);
                // strcmp(buf, "PLAYER")
                // feof(fp)
            } while (strcmp(buf, 0x49ec08) === 0 && feof(epFile) === 0);
        }

        // ---- VCOND section ----
        // strcmp(buf, 0x49ec0f "VCOND")
        // feof(fp)
        if (strcmp(buf, 0x49ec0f) === 0 && feof(epFile) === 0) {
            do {
                // fscanf(fp, 0x49ecb2 " %d ", &[ebp-0x178])
                fscanf(epFile, 0x49ecb2, stackDwordRef(frame, FR - 0x178));
                const condType = rd16s(frame, FR - 0x178);
                if (condType === 0x1) {
                    // fscanf(fp, 0x49ed9a " %d %ld ", &[ebp-0x176], &[ebp-0x174]) (4 slots left until 0x46793f)
                    fscanf(epFile, 0x49ed9a, stackDwordRef(frame, FR - 0x176), stackDwordRef(frame, FR - 0x174));
                    obj = new CNetMsg_49137c();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x176));
                    obj = obj.initNetMsg49137c(res, rd32(frame, FR - 0x174));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x2) {
                    // fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x170], &[ebp-0x16e], &[ebp-0x16c])
                    fscanf(epFile, 0x49ecb7, stackDwordRef(frame, FR - 0x170), stackDwordRef(frame, FR - 0x16e),
                        stackDwordRef(frame, FR - 0x16c));
                    obj = new CNetMsg_4913c4();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x170));
                    obj = obj.initNetMsg4913c4(res, rd32(frame, FR - 0x16e), rd16s(frame, FR - 0x16c));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x3) {
                    // fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x168], &[ebp-0x166])
                    fscanf(epFile, 0x49ece2, stackDwordRef(frame, FR - 0x168), stackDwordRef(frame, FR - 0x166));
                    obj = new CNetMsg_4913d0();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x168));
                    obj = obj.initNetMsg4913d0(res, rd16s(frame, FR - 0x166));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x4) {
                    // fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x164], &[ebp-0x162])
                    fscanf(epFile, 0x49ece2, stackDwordRef(frame, FR - 0x164), stackDwordRef(frame, FR - 0x162));
                    obj = new CNetMsg_491394();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x164));
                    obj = obj.initNetMsg491394(res, rd16s(frame, FR - 0x162));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x5) {
                    // fscanf(fp, 0x49eda3 " %d %f %d ", &[ebp-0x15c], &[ebp-0x160], &[ebp-0x15a])
                    res = fscanf(epFile, 0x49eda3, stackDwordRef(frame, FR - 0x15c), stackFloatRef(frame, FR - 0x160),
                        stackDwordRef(frame, FR - 0x15a));
                    if (res !== 3) {
                        appendErrorLog(0x49ee3c, 0x99);                      // "Syntax error in vcond 5", 0x99
                        fclose(epFile);                             // fclose(fp)
                        return 0;
                    }
                    obj = new CNetMsg_4913b8();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x15c));
                    obj = obj.initNetMsg4913b8(res, stackFloatRef(frame, FR - 0x160).get(), rd16s(frame, FR - 0x15a));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x6) {
                    // fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x158], &[ebp-0x156])
                    res = fscanf(epFile, 0x49ece2, stackDwordRef(frame, FR - 0x158), stackDwordRef(frame, FR - 0x156));
                    if (res !== 2) {
                        appendErrorLog(0x49ee54, 0xa5);                      // "Syntax error in vcond 6", 0xa5
                        fclose(epFile);                             // fclose(fp)
                        return 0;
                    }
                    obj = new CNetMsg_4913ac();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x158));
                    obj = obj.initNetMsg4913ac(res, rd16s(frame, FR - 0x156));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x7) {
                    // fscanf(fp, 0x49edae " %d %d %d %d %d ", &[ebp-0x154], &[ebp-0x152], &[ebp-0x150],
                    // &[ebp-0x14e], &[ebp-0x14c]); add esp, 0x1c
                    res = fscanf(epFile, 0x49edae, stackDwordRef(frame, FR - 0x154), stackDwordRef(frame, FR - 0x152),
                        stackDwordRef(frame, FR - 0x150), stackDwordRef(frame, FR - 0x14e), stackDwordRef(frame, FR - 0x14c));
                    if (res !== 5) {
                        appendErrorLog(0x49ee6c, 0xb0);                      // "Syntax error in vcond 7", 0xb0
                        fclose(epFile);                             // fclose(fp)
                        return 0;
                    }
                    wr16(frame, FR - 0x148, rd16s(frame, FR - 0x152));
                    wr16(frame, FR - 0x146, rd16s(frame, FR - 0x150));
                    obj = new CNetMsg_4913dc();
                    const wordArg = rd16s(frame, FR - 0x14c);
                    const floatArg = toFloat32(fromInt32(rd16s(frame, FR - 0x14e)));
                    const s1v = rd32(frame, FR - 0x148);
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x154));
                    obj = obj.initNetMsg4913dc(res, s1v, floatArg, wordArg);
                    this.addVictoryCondition(obj);
                } else if (condType === 0x8) {
                    // fscanf(fp, 0x49edbf " %d %d %d %d %d %d %d ", &[ebp-0x144], &[ebp-0x142], &[ebp-0x140],
                    // &[ebp-0x13e], &[ebp-0x13c], &[ebp-0x13a], &[ebp-0x138]); add esp, 0x24
                    res = fscanf(epFile, 0x49edbf, stackDwordRef(frame, FR - 0x144), stackDwordRef(frame, FR - 0x142),
                        stackDwordRef(frame, FR - 0x140), stackDwordRef(frame, FR - 0x13e), stackDwordRef(frame, FR - 0x13c),
                        stackDwordRef(frame, FR - 0x13a), stackDwordRef(frame, FR - 0x138));
                    if (res !== 7) {
                        appendErrorLog(0x49ee84, 0xbf);                      // "Syntax error in vcond 8", 0xbf
                        fclose(epFile);                             // fclose(fp)
                        return 0;
                    }
                    wr16(frame, FR - 0x134, rd16s(frame, FR - 0x142));
                    wr16(frame, FR - 0x132, rd16s(frame, FR - 0x140));
                    wr16(frame, FR - 0x130, rd16s(frame, FR - 0x13e));
                    wr16(frame, FR - 0x12e, rd16s(frame, FR - 0x13c));
                    obj = new CNetMsg_4913e8();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x144));
                    obj = obj.initNetMsg4913e8(res, rd32(frame, FR - 0x134), rd32(frame, FR - 0x130), rd16s(frame, FR - 0x13a),
                        rd32(frame, FR - 0x138));
                    this.addVictoryCondition(obj);
                } else if (condType === 0x9) {
                    // fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x12c], &[ebp-0x12a], &[ebp-0x128])
                    res = fscanf(epFile, 0x49ecb7, stackDwordRef(frame, FR - 0x12c), stackDwordRef(frame, FR - 0x12a),
                        stackDwordRef(frame, FR - 0x128));
                    if (res !== 3) {
                        appendErrorLog(0x49edd6, 0xcf);                      // "Syntax error in vcond 9", 0xcf
                        fclose(epFile);                             // fclose(fp)
                        return 0;
                    }
                    obj = new CNetMsg_491418();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x12c));
                    obj = obj.initNetMsg491418(res, rd16s(frame, FR - 0x12a), rd32(frame, FR - 0x128));
                    this.addVictoryCondition(obj);
                }
                // fscanf(fp, 0x49ec97 " %s ", buf)
                fscanf(epFile, 0x49ec97, buf);
                // strcmp(buf, "VCOND")
                // feof(fp)
            } while (strcmp(buf, 0x49ec0f) === 0 && feof(epFile) === 0);
        }

        // ---- UNIT section ----
        // strcmp(buf, 0x49ec15 "UNIT")
        // feof(fp)
        if (strcmp(buf, 0x49ec15) === 0 && feof(epFile) === 0) {
            do {
                // fscanf(fp, 0x49ecc2 " %d %d %d %d %d %d", &[ebp-0x124], &[ebp-0x122], &[ebp-0x120],
                // &[ebp-0x11e], &[ebp-0x11c], &[ebp-0x11a]); add esp, 0x20
                res = fscanf(epFile, 0x49ecc2, stackDwordRef(frame, FR - 0x124), stackDwordRef(frame, FR - 0x122),
                    stackDwordRef(frame, FR - 0x120), stackDwordRef(frame, FR - 0x11e), stackDwordRef(frame, FR - 0x11c),
                    stackDwordRef(frame, FR - 0x11a));
                if (res !== 6) {
                    appendErrorLog(0x49edee, 0xe1);                          // "Syntax error in unit desc.", 0xe1
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                if (rd16s(frame, FR - 0x124) === 0x5) {
                    obj2 = new CCadillac();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                    // (ret 8 pops only [ebp-0x120]/[ebp-0x11e]; the pushed sub_467050 result stays as a slot of the next call)
                    const owner = res;
                    res = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                    obj2 = obj2.initCadillac(this, res, owner);
                    lastUnit = obj2;
                    if (rd16s(frame, FR - 0x11c) === 0) {
                        obj2.setSalary(0);
                    }
                    obj2.setAiControlDisabled(rd32(frame, FR - 0x11a));
                    this.registerObject(obj2);
                    let passengerIdx: any = 0;
                    do {
                        obj = new CCharacter();
                        res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                        const owner = res;                         // stays for sub_42a150
                        // stays for sub_42a150
                        res = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                        // (ret 0x10: esi, eax, slot @0x467f9d = 2, slot @0x467f9c = sub_467050 result)
                        obj = obj.initCharacter(this, res, 2, owner);
                        if (rd16s(frame, FR - 0x11c) === 0) {
                            obj.setSalary(0);
                        }
                        obj.setAiControlDisabled(1);
                        this.registerObject(obj);
                        obj2.boardPassenger(obj);
                        passengerIdx = (passengerIdx + 1) & 0xffff;
                    } while (!(passengerIdx >= 4));
                } else {
                    obj = new CCharacter();
                    res = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                    const owner = res;                             // stays for sub_42a150
                    const unitType = rd16s(frame, FR - 0x124);
                    res = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                    // (ret 0x10: esi, eax, slot @0x4675c2 = movsx word [ebp-0x124], slot @0x4675ba = sub_467050 result)
                    obj = obj.initCharacter(this, res, unitType, owner);
                    lastUnit = obj;
                    if (rd16s(frame, FR - 0x11c) === 0) {
                        obj.setSalary(0);
                    }
                    obj.setAiControlDisabled(rd32(frame, FR - 0x11a));
                    this.registerObject(obj);
                }
                // fscanf(fp, 0x49ecd5 "%*[ ]%[^\n] \n", &[ebp-0x118])
                // UNVERIFIED: original can overflow [ebp-0x118] (0x100 bytes) into [ebp-0x18] here (unbounded %[, X8)
                res = fscanf(epFile, 0x49ecd5, frame.subarray(FR - 0x118));
                if (res > 0) {
                    lastUnit.setUnitName(frame.subarray(FR - 0x118));
                }
                // fscanf(fp, 0x49ec97 " %s ", buf)
                fscanf(epFile, 0x49ec97, buf);
                // strcmp(buf, "UNIT")
                // feof(fp)
            } while (strcmp(buf, 0x49ec15) === 0 && feof(epFile) === 0);
        }

        // ---- ALLIANCE section ----
        // strcmp(buf, 0x49ec1a "ALLIANCE")
        // feof(fp)
        if (strcmp(buf, 0x49ec1a) === 0 && feof(epFile) === 0) {
            do {
                // fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x10], &[ebp-0xe])
                res = fscanf(epFile, 0x49ece2, stackDwordRef(frame, FR - 0x10), stackDwordRef(frame, FR - 0xe));
                if (res !== 2) {
                    appendErrorLog(0x49ee09, 0x10b);                         // "Syntax error in alliance desc.", 0x10b
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                obj = this.findPlayerByEpisodeId(rd32(frame, FR - 0x10));
                obj2 = this.findPlayerByEpisodeId(rd32(frame, FR - 0xe));
                if (obj === 0 || obj2 === 0) {                            // test ebx/edi
                    appendErrorLog(0x49ee09, 0x116);                         // "Syntax error in alliance desc.", 0x116
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                obj.setRelation(obj2, 2);
                obj2.setRelation(obj, 2);
                // fscanf(fp, 0x49ec97 " %s ", buf)
                fscanf(epFile, 0x49ec97, buf);
                // strcmp(buf, "ALLIANCE")
                // feof(fp)
            } while (strcmp(buf, 0x49ec1a) === 0 && feof(epFile) === 0);
        }

        // ---- BRIBEADVANCE section ----
        // strcmp(buf, 0x49ec23 "BRIBEADVANCE")
        // feof(fp)
        if (strcmp(buf, 0x49ec23) === 0 && feof(epFile) === 0) {
            do {
                // fscanf(fp, 0x49ee28 " %d %d %f %ld ", &[ebp-0xc], &[ebp-0xa], &[ebp-0x4], &[ebp-0x8])
                res = fscanf(epFile, 0x49ee28, stackDwordRef(frame, FR - 0xc), stackDwordRef(frame, FR - 0xa),
                    stackFloatRef(frame, FR - 0x4), stackDwordRef(frame, FR - 0x8));
                if (res !== 4) {
                    appendErrorLog(0x49ee9c, 0x128);                         // "Syntax error in bribeadvance desc.", 0x128
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                obj = this.findPlayerByEpisodeId(rd32(frame, FR - 0xc));
                if (obj === 0) {
                    appendErrorLog(0x49eebf, 0x132);                         // "Invalid player id in bribeadvance desc.", 0x132
                    fclose(epFile);                                 // fclose(fp)
                    return 0;
                }
                obj.setFavourPoints(rd16s(frame, FR - 0xa), stackFloatRef(frame, FR - 0x4).get());
                obj.setBribeTotal(rd16s(frame, FR - 0xa), rd32(frame, FR - 0x8));
                // fscanf(fp, 0x49ee37 " %s ", buf)
                fscanf(epFile, 0x49ee37, buf);
                // strcmp(buf, 0x49ec23 "BRIBEADVANCE")
                // feof(fp)
            } while (strcmp(buf, 0x49ec23) === 0 && feof(epFile) === 0);
        }

        // slot cleaned at 0x4677f1
        fclose(epFile);
        obj = new CNetMsg_49140c().initNetMsg49140c();
        this.addVictoryCondition(obj);
        obj2 = new CNetMsg_491424().initNetMsg491424();
        this.addVictoryCondition(obj2);
        this.markEpisodeLoaded();
        return 1;
    }

    // Original: sub_43a100 at 0x43a100
    // CWorld ctor A (thiscall (this, s0), ret 4 at 0x43a362). Alloc site 0x41e296 in sub_41e140.
    /** Constructor (CWorld). */
    initWorld(comm: any): any {
        // [ebp-0x14], [ebp-0x10], [ebp-0xc] stack CPtr temporaries (decision X2 / X3)
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        // (cdecl; its 0x14 bytes are popped later at 0x43a1d1). 16 CObList, ctor sub_414bc0, no dtor.
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.field_0x0);
        this.syncIntervalMs = 0x3e8;
        this.isHost = 0;
        this.gameOverFlag = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.initError = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i: any = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = i16(i + 1);
        } while (u16(i) < 5);
        // 100.0f, reko line 6681
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let j: any = 0;
        do {
            this.categoryLevels[j] = 0;
            j = i16(j + 1);
        } while (u16(j) < 6);
        if (lo16u(queryCommError()) === 0) {
            let sched: any = new CScheduler().initScheduler();     // ctor sub_416a97 = CScheduler
            this.scheduler = sched;
        } else {
            let sched: any = new CScheduler10().initScheduler10();     // ctor sub_416f10 = CScheduler10
            this.scheduler = sched;
        }
        // call operator new (its push is left on the stack until the
        // `add esp, 4` at 0x43a357); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a255: raw buffer of 0xea60 object pointers, see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer: any = new CGameObject_Kind8().initGameObjectKind8(this);       // ctor sub_436f80 = CGameObject_Kind8
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.field_0x0);
        // no stack args
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 1;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        let input: any = new CGameInput_Packet().initGameInputPacket(this, comm);        // ctor sub_405176 = CGameInput_Packet
        this.commandInput = input;
        let output: any = new CGameOutput_Text().initGameOutputText(comm);      // ctor sub_4053d4 = CGameOutput_Text
        this.commandOutput = output;
        let control: any = new CControl_Id50().initControlId50();       // ctor sub_404a80 = CControl_Id50
        this.issueCommand(control);
        // pops the 0x3a980 push of 0x43a255
        return this;
    }

    // Original: sub_43a365 at 0x43a365
    // CWorld ctor B (thiscall (this, s0, s1), ret 8 at 0x43a5a4). s1 is never read (the only caller,
    // 0x41e3fe, pushes 0). Alloc site 0x41e3f0 in sub_41e140.
    /** Constructor (CWorld). */
    initWorldB(comm: any, unused: any): any {
        // [ebp-0x10], [ebp-0xc], [ebp-0x8] stack CPtr temporaries (decision X2 / X3)
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        // (cdecl; popped at 0x43a436)
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.field_0x0);
        this.syncIntervalMs = 0x3e8;
        this.isHost = 0;
        this.gameOverFlag = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.initError = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i: any = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = i16(i + 1);
        } while (u16(i) < 5);
        // 100.0f, reko line 6681
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let j: any = 0;
        do {
            this.categoryLevels[j] = 0;
            j = i16(j + 1);
        } while (u16(j) < 6);
        if (lo16u(queryCommError()) === 0) {
            let sched: any = new CScheduler().initScheduler();     // ctor sub_416a97 = CScheduler
            this.scheduler = sched;
        } else {
            let sched: any = new CScheduler10().initScheduler10();     // ctor sub_416f10 = CScheduler10
            this.scheduler = sched;
        }
        // call operator new (its push is left on the stack and is
        // popped by the `add esp, 8` at 0x43a599); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a4ba: raw buffer of 0xea60 object pointers, see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer: any = new CGameObject_Kind8().initGameObjectKind8(this);       // ctor sub_436f80 = CGameObject_Kind8
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.field_0x0);
        // no stack args
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 0;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        let input: any = new CGameInput_Packet().initGameInputPacket(this, comm);        // ctor sub_405176 = CGameInput_Packet
        this.commandInput = input;
        let output: any = new CGameOutput_Text().initGameOutputText(comm);      // ctor sub_4053d4 = CGameOutput_Text
        this.commandOutput = output;
        // call sub_46c310 (sleep(seconds), crt-library.md; reads only
        crtSleep(1);
        return this;
    }

    // Original: sub_43a5a7 at 0x43a5a7
    // CWorld ctor C (thiscall (this, s0, s1, s2), ret 0xc at 0x43a7bd). s1 ([ebp+0xc]) is never read.
    // Alloc sites 0x41c087 in sub_41bf1c and 0x41e638 in sub_41e590.
    /** Constructor (CWorld). */
    initWorldC(hostFlag: any, unused: any, relayFlag: any): any {
        // [ebp-0xc], [ebp-0x8], [ebp-0x4] stack CPtr temporaries (decision X2 / X3)
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        // (cdecl; popped at 0x43a674)
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.value);
        this.syncIntervalMs = 0x3e8;
        this.isHost = hostFlag | 0;
        this.gameOverFlag = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i: any = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = i16(i + 1);
        } while (u16(i) < 5);
        // 100.0f, reko line 6681
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let j: any = 0;
        do {
            this.categoryLevels[j] = 0;
            j = i16(j + 1);
        } while (u16(j) < 6);
        if (lo16u(queryCommError()) === 0) {
            let sched: any = new CScheduler().initScheduler();     // ctor sub_416a97 = CScheduler
            this.scheduler = sched;
        } else {
            let sched: any = new CScheduler10().initScheduler10();     // ctor sub_416f10 = CScheduler10
            this.scheduler = sched;
        }
        // call operator new (its push is popped by the `add esp, 4`
        // at 0x43a755); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a6f8: raw buffer of 0xea60 object pointers, see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer: any = new CGameObject_Kind8().initGameObjectKind8(this);       // ctor sub_436f80 = CGameObject_Kind8
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.value);
        // no stack args
        this.scheduler.seekFirstEvent();
        if (relayFlag === 0) {
            this.isRelayMode = 0;
            if (this.isHost !== 0) {
                this.localPlayerNumber = 1;
            } else {
                this.localPlayerNumber = 0;
            }
            this.syncPhase = 0;
            this.playerCount = 1;
            this.phaseAckCount = 0;
            this.isLocalTurnDone = 0;
            this.localSessionId = 0;
            this.isLocalPlayerJoined = 1;
        }
        return this;
    }

    // Original: sub_404c80 at 0x404c80
    // thiscall (this), ret (0x404c93). Returns dword +0x196.
    /** Returns the local session id stored at +0x196. */
    getLocalSessionId(): any {
        return this.localSessionId;
    }

    // Original: sub_414cb0 at 0x414cb0
    // thiscall (this, s0 = index (read as word), s1 = float32), ret 8 (0x414ccb).
    /** Stores a float32 factor into the per-category factor array at +0x4d6. */
    setCategoryFactor(category: any, factor: any): any {
        const st0 = fromDouble(factor);       // s1 holds a float32 value; exact, §12a
        this.categoryFactorTable[i16(category)] = toFloat32(st0);
        // eax = movsx index (0x414cba); no caller uses it
        return i16(category);
    }

    // Original: sub_41f140 at 0x41f140
    // thiscall (this), ret (0x41f153). Returns dword +0x4ee.
    /** Returns the init error value at +0x4ee checked right after construction. */
    getInitError(): any {
        return this.initError;
    }

    // Original: sub_43b1a0 at 0x43b1a0
    // thiscall (this), ret (0x43b1d7). Sets ready flag B (+0x19e); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag B; notifies callback(0, 0x400) when all three ready flags are set. */
    markLocalPlayerJoined(): any {
        let result: any = 1;
        this.isLocalPlayerJoined = result;
        if (this.isEpisodeLoaded !== 0 && result !== 0 && this.isMapLoaded !== 0) {
            result = this.invokeNotifyCallback(0, 0x400);
        }
        return result;
    }

    // Original: sub_43b500 at 0x43b500
    // thiscall (this, s0), ret 4 (0x43b5ab). Adds a player: issues CControl_Id07, CControl_Id02 ("Player")
    // and CControl_Id19 commands with the incremented player counter (+0x18c).
    /** Host only: issues player-creation commands with the next player number for a session. */
    addNetworkPlayer(sessionId: any): any {
        if (this.isHost !== 0) {
            let cmd07: any = new CControl_Id07();  // decision X2 (ctor sub_4049e0 = CControl_Id07)
            this.playerCount = i16(this.playerCount + 1);
            // (upper half of the ecx slot is stale; sub_4049e0 reads only the word: 0x4049ff mov ax, word [ebp+0xc])
            cmd07 = cmd07.initControlId07(sessionId, this.playerCount);
            this.issueCommand(cmd07);
            let cmd02: any = new CControl_Id02().initControlId02(this.playerCount, 0, 0x48d2ac);  // decision X2 (ctor sub_404352 = CControl_Id02)
            this.issueCommand(cmd02);
            let cmd19: any = new CControl_Id19().initControlId19(sessionId, this.playerCount);    // decision X2 (ctor sub_43c340 = CControl_Id19)
            this.issueCommand(cmd19);
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Original: sub_43b5b0 at 0x43b5b0
    // thiscall (this, s0, s1 (read as word)), ret 8 (0x43b5d5).
    /** Client only: stores the player number when the session id matches the local one. */
    assignLocalPlayerNumber(sessionId: any, playerNumber: any): any {
        if (this.isHost === 0) {
            if ((this.localSessionId | 0) === (sessionId | 0)) {
                this.localPlayerNumber = lo16s(playerNumber);
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Original: sub_43b626 at 0x43b626
    // thiscall (this, s0 = target object), ret 4 (0x43b674). Schedules a CCommand_Id42 for this object
    // sub_416790() * 0x384 minutes from time 0 (code 1).
    /** Schedules a CCommand_Id42 for the player 0x3c*0x384 time units from time 0. */
    schedulePlayerTimeoutCommand(player: any): any {
        const delay = new CPtr(); // [ebp-0x4]: stack CPtr temporary (decision X2 / X3)
        let command: any = new CCommand_Id42().initCommandId42(this, player);  // decision X2 (ctor sub_429620 = CCommand_Id42)

        const ticks = Math.imul(getBaseTimeInterval(), 0x384);
        const delayRef = delay.setValue(ticks);
        return this.scheduleEvent(command, 1, delayRef.field_0x0);
    }

    // Original: sub_43bff1 at 0x43bff1
    // thiscall (this, s0 = id (read as word)), ret 4 (0x43c023 / 0x43c03d). Returns the first object of
    // list 2 whose vt+0x88 equals the id (16-bit compare), or 0.
    /** Returns the first list-2 object whose vt+0x88 id matches (16-bit), or 0. */
    findPlayerById(playerId: any): any {
        const wantedId = lo16u(playerId);
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
        const players = this.getCategoryList(2);
        let player: any = players.seek(4, 0);
        while (player !== 0) {
            if (lo16u(player.getPlayerNumber()) === wantedId) {
                return player;
            }
            player = players.seek(5, 0);
        }
        return 0;
    }

    // Original: sub_43c052 at 0x43c052
    // thiscall (this, s0 = id, s1 = flag (read as word)), ret 8 (0x43c110). Finds the list-2 object with
    // that id; if it is alive, prints message 0x13/6 (flag != 0) or 0x13/7 and removes it (sub_43b711).
    /** Prints a left/dropped message for a live player with that id and removes it. */
    dropPlayerById(playerId: any, reasonFlag: any): any {
        const kickMsg = new Int8Array(0x100);   // [ebp-0x200] stack char[0x100]
        const leaveMsg = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43c055: sub esp, 0x204)
        const player = this.findPlayerById(playerId);
        const msgParam = ro_i32(0x48d2d0);       // _globals.json 0x48d2d0: read-only, init -1
        if (player === 0) {
            return player;
        }

        const alive = player.isAlive();
        if (alive === 0) {
            return alive;                  // the vt+0x54 result
        }

        if (lo16u(reasonFlag) !== 0) {
            const name = player.getName();
            const fmt = G.data_4a0cc0.getString(0x13, 6);
            // Stack-sharing: the name pushed at 0x43c09a is sprintf's 3rd slot.
            sprintf(kickMsg, fmt, name);
            postGameMessage(1, msgParam, kickMsg);
        } else {
            const name = player.getName();
            const fmt = G.data_4a0cc0.getString(0x13, 7);
            // Stack-sharing: the name pushed at 0x43c0d1 is sprintf's 3rd slot.
            sprintf(leaveMsg, fmt, name);
            postGameMessage(1, msgParam, leaveMsg);
        }

        // eax not written afterwards
        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43c130 at 0x43c130
    // thiscall (this, s0 = index (full dword), s1 = value (read as word)), ret 8 (0x43c14c). ax-only return.
    /** Stores a 16-bit level into the per-category level array at +0x4f2. */
    setCategoryLevel(category: any, level: any): any {
        const level16 = lo16s(level);
        this.categoryLevels[category] = level16;
        // ax-only return: upper eax bits are the caller's stale eax
        return lo16u(level16);
    }


}

// Original: sub_43ad83 at 0x43ad83
// No register or stack inputs (_abi.json params []; does not read ecx). Returns rand() / 0x3fff.
/** Returns rand() / 0x3fff, used as a random tie-break (mostly 0 or 1). */
export function randomCoinFlip() {
    const r = rand();
    // signed, truncating; quotient in eax
    return (r / 0x3fff) | 0;
}

// Original: sub_43b187 at 0x43b187
// stdcall-style (s0 = n (read as word)), ret 4 (0x43b199); does not read ecx. Returns rand() % n.
/** Returns rand() modulo the int16 limit. */
export function randomBelow(limit: any) {
    const r = rand();
    const n = lo16s(limit);
    return irem32(r, n, 0x43b194);
}

// Original: sub_43b5d8 at 0x43b5d8
// thiscall (this), ret (0x43b625). No direct call site (_abi.json Q10: ecx taken as the param).
/** Notifies, posts the local defeat message and removes the local player, checking victory. */
export function eliminateLocalPlayer(world: any) {
    const noPos = ro_i32(0x48d2bc);       // read-only, 0xffffffff, _globals.md
    // stays on the stack across sub_43c184 (which pops nothing) and becomes
    // the s1 slot of sub_43b271 (stack sharing, _conventions.md §7a)
    const player = world.getLocalPlayer();
    world.invokeNotifyCallback(player, 0x1000);
    const message = G.data_4a0cc0.getString(0x13, 0);
    // call sub_408a70 (cdecl; 3 slots popped by the
    // add esp, 0xc at 0x43b61f)
    postGameMessage(2, noPos, message);
    const localPlayer = world.getLocalPlayer();
    return world.removePlayerAndCheckVictory(localPlayer);      // 0x43b61f..0x43b625 leave it
}

// Original: sub_43bb25 at 0x43bb25
// thiscall (this, s0 = object, s1), ret 8 (0x43bbe0). _abi.json q10_ecx_added (no direct call site).
// Spiral search like sub_43b955; the condition is vt+0x15c(s1) != 0 and vt+0x130 == 0.
/** Spiral search from an object for an unoccupied grid object the mobile may enter. */
export function findEnterableFreeCellNearObject(world: any, object: any, mobile: any) {
    const center = object.getPosition();
    let radius: any = 1;
    let negRadius: any = -1;
    for (;;) {
        if (!(negRadius > radius)) {
            const maxY = i16(radius + hi16s(center));
            let cellX: any = i16(negRadius + lo16s(center));
            const minY = i16(negRadius + hi16s(center));
            const maxX = i16(radius + lo16s(center));
            do {
                if (!(negRadius > radius)) {
                    let cellY: any = minY;
                    do {
                        const cell = pack16(cellX, cellY);
                        if (world.isCellInMapBounds(cell) !== 0) {
                            const candidate = world.getObjectById(world.getCellObjectId(cell));
                            // je 0x43bbe3.
                            // Stack-sharing: s1 pushed at 0x43bba5 survives sub_43ab00 and [edx+0x4] and is the
                            // stack arg of [edx+0x15c] (its targets in _vtables.json, e.g. sub_402c10, take (ecx, s0), ret 4).
                            // ebx is always a grid object, i.e. a sub_402870 class (see sub_43b955: the grid holds only ids of
                            // objects whose vt+0xc returns 1). Their +0x15c targets (sub_402c10, sub_42a143, sub_432e13,
                            // sub_432e80, sub_420c80, sub_422e57) all take one stack slot (ret 4), so s1 is consumed here;
                            // the 0-slot target sub_42b500 belongs to mobiles, which are never in the grid.
                            if (candidate.canBeEnteredBy(mobile) !== 0 && candidate.getFirstOccupant() === 0) {
                                return candidate;
                            }
                        }
                        cellY = i16(cellY + 1);
                    } while (cellY <= maxY);
                }
                cellX = i16(cellX + 1);
            } while (maxX >= cellX);
        }
        negRadius = i16(negRadius - 1);
        radius = i16(radius + 1);
    }
}

// Original: sub_43c300 at 0x43c300
// thiscall; ecx = &CWorld+0x1a (the embedded CObList[0x10] array, WorldScheduler.md line 622; only call
// 0x43a864), i.e. the JS Array categoryLists (+0x1a). Destroys the 16 elements with the deleting dtor sub_414c40.
/** Destroys the world's 16 embedded CObList elements. */
export function destroyWorldObListArray(obLists: any) {
    // -> (p, size 0x14, count 0x10, dtor 0x414c40)
    crtVecDtor(obLists, 0x14, 0x10, 0x414c40);
    return; // eax not set: original returns caller's stale eax (0x43c31e)
}
