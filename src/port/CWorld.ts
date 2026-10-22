// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 1: accessors, ctors, dtor, map grid and object table.
//
// Representation of the raw buffers (WorldScheduler.md §B; they are not classes in _layouts.json),
// _conventions.md §12c (a raw `operator new` buffer is never a {}; no call to the sub_46a378 shim):
//   field_0xe   -> grid row table (B.1), new(H*4): a JS Array of H pointers (elements 0 = NULL until
//                  written). Pointers cannot be stored in a typed array, so it is an Array (§12b "scalar
//                  array stored as Array"); element i (C table + 4*i) is field_0xe[i].
//   row         -> (B.2), new(W*2): Uint16Array(W) of object ids (0xea60 = empty); only ever accessed
//                  as words (0x43a982 write, 0x43ab18 read).
//   field_0x12  -> object table (B.3), new(0x3a980): a JS Array of 0xea60 object pointers. The original
//                  does not initialise it (B.3); decision X2 makes new memory zero (NULL).
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A).
// Part 2: object removal, scheduler tick, per-category lists, random name picks, ready flags,
// notification callback, command issue/receive, player-counter controls.
//
// field_0x1a is the embedded CObList[0x10] array (stride 0x14, _layouts.json CWorld 0x1a): the C
// expression `this + 0x1a + k*0x14` is the element object arg1.field_0x1a[k] (_conventions.md §4/§7b).
// field_0x15a is the CScheduler / CScheduler10 pointer; [ebx] with ebx = &this->field_0x15a re-reads
// the field, so it is written arg1.field_0x15a at every use.
// field_0x17a is a code pointer (cdecl fn(ctx, a, b)) stored as its VA and called with callAddr (§4).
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
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, hi16s, hi16u, i16, i8, idiv32, irem32, lo16s, lo16u, localRef, pack16, rd16s, rd32, setHi16, setLo16, u16, ugt, wr16, wr32 } from "../runtime/mem.js";
import { abs, add, fcomSW, fromDouble, fromInt32, sqrt, toDouble, toFloat32 } from "../runtime/x87.js";
import { setClass } from "./classes.ts";
import { feof, strcmp, memmove, sprintf, pow, crtOperatorNew, fscanf, fclose, crtOperatorDelete, fopen, rand, crtVecDtor, crtVecCtor, crtSleep, crtChkstk, crtExit } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { postGameMessage, readTickCount, getAppTicksPerSecond, isNetPlayerStatusNegative, queryCommError } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { isUnsignedLess } from "./free_41bf1c.js";
import { stepCellInDirection, pointToLineDistance } from "./free_427c28.js";
import { appendErrorLog } from "./free_433b20.js";
import { cellTest_448640 } from "./free_448640.js";
import { spreadVisibilityRadius8 } from "./free_44c237.js";
import { spreadVisibilityRadius9 } from "./free_453bf1.js";
import { cellTest_4565be, spreadVisibilityRadius3 } from "./free_4565be.js";
import { propagateVisibilityRadius4 } from "./free_457d79.js";
import { FR, stackDwordRef, stackFloatRef, readEpisodeSection } from "./free_4670a5.js";
// </imports>

// vtable 0x48d2f0
export class CWorld {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_43ab22 — PseudoC-result/sub_43ab22.c; ghidra fcn.0043ab22.c (absent); disasm 0x43ab22
    // CWorld vtable slot +0x4 (0x48d2f4, reko line 6691). thiscall (this, s0 = id (read as word)), ret 4.
    // Object lookup: returns field_0x12[id] if id < field_0x16, else 0.
    /** Return world object for id from the object table, or 0 if out of range */
    getObjectById(id: any): any {
        // 0x43ab2c..0x43ab34: mov cx, word [eax+0x16]; cmp cx, word [ebp+8]; jbe 0x43ab46 (unsigned)
        if (u16(this.objectCount) > u16(id)) {
            // 0x43ab36..0x43ab3d: movzx ecx, word [ebp+8]; mov eax, [eax+0x12]; mov eax, [eax+4*ecx]
            return this.objectTable[u16(id)];
        }
        return 0;                           // 0x43ab46: xor eax, eax
    }

    // Port of sub_43c2b1 — PseudoC-result/sub_43c2b1.c; ghidra fcn.0043c2b1.c; disasm 0x43c2b1
    // CWorld vtable slot +0x0 (0x48d2f0). thiscall (this, s0, s1), ret 8 (0x43c2e0); s1 is never read.
    // Clears +0x4ca, stores the episode index (low word of s0) in +0x50a and loads episode file
    // data_48d1f4[ep] (WorldScheduler.md line 95).
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: any, unused: any): any {
        this.isRandomStart = 0;                                // 0x43c2b7: mov word [ebx+0x4ca], 0x0
        const ax = lo16s(episode);                               // 0x43c2c0: mov ax, word [ebp+0x8]
        this.episodeIndex = ax;                               // 0x43c2c4: mov word [ebx+0x50a], ax
        const idx = ax;                                     // 0x43c2cb: movsx ecx, ax
        // 0x43c2ce..0x43c2d6: push dword [4*ecx+0x48d1f4]; push ebx; call sub_4670a5; 0x43c2db: add esp, 0x8
        return this.parseEpisodeFile(ro_u32((0x48d1f4 + idx * 4) | 0)); // eax = sub_4670a5's result (0x43c2de..0x43c2e0)
    }

    // Port of sub_404b50 — PseudoC-result/sub_404b50.c; ghidra fcn.00404b50.c; disasm 0x404b50
    // thiscall (this, s0), ret 4 (0x404b66). Stores s0 into +0x4ea.
    /** Stores the allied-victory flag (+0x4ea) checked by the end-of-game test */
    setAlliedVictoryMode(enabled: any): any {
        this.isAlliedVictory = enabled | 0;        // 0x404b57..0x404b5d: mov eax, [ebp+8]; mov [ecx+0x4ea], eax
        return enabled;                        // eax = s0 (0x404b57), not changed afterwards
    }

    // Port of sub_404b70 — PseudoC-result/sub_404b70.c; ghidra fcn.00404b70.c; disasm 0x404b70
    // thiscall (this, s0), ret 4 (0x404b86). Stores s0 into +0x4fe.
    /** Stores the starting money amount (+0x4fe) given to newly created players */
    setStartingMoney(amount: any): any {
        this.startingMoney = amount | 0;        // 0x404b77..0x404b7d: mov eax, [ebp+8]; mov [ecx+0x4fe], eax
        return amount;                        // eax = s0 (0x404b77), not changed afterwards
    }

    // Port of sub_404c00 — PseudoC-result/sub_404c00.c; ghidra fcn.00404c00.c; disasm 0x404c00
    // thiscall (this), ret (0x404c14). Returns word +0x18a in ax (ax-only).
    /** Returns the local player's number (+0x18a) */
    getLocalPlayerNumber(): any {
        // 0x404c0a: mov ax, word [eax+0x18a]. Upper eax bits = this pointer's upper half (stale);
        // only ax is the computed value (_conventions.md §7a ax-only).
        return this.localPlayerNumber;
    }

    // Port of sub_404c20 — PseudoC-result/sub_404c20.c; ghidra fcn.00404c20.c; disasm 0x404c20
    // thiscall (this), ret (0x404c33). Returns dword +0x4fe.
    /** Returns the starting money amount (+0x4fe) */
    getStartingMoney(): any {
        return this.startingMoney;            // 0x404c2a: mov eax, [eax+0x4fe]
    }

    // Port of sub_404c40 — PseudoC-result/sub_404c40.c; ghidra fcn.00404c40.c; disasm 0x404c40
    // thiscall (this, s0), ret 4 (0x404c56). Stores the pointer s0 into +0x162 (local player object).
    /** Stores the local player object pointer (+0x162) */
    setLocalPlayer(player: any): any {
        this.localPlayer = player;            // 0x404c47..0x404c4d: mov eax, [ebp+8]; mov [ecx+0x162], eax
        return player;                        // eax = s0 (0x404c47), not changed afterwards
    }

    // Port of sub_414ba0 — PseudoC-result/sub_414ba0.c; ghidra fcn.00414ba0.c; disasm 0x414ba0
    // thiscall (this), ret (0x414bb3). Returns byte +0x1a6 in al (al-only).
    /** Returns the current lockstep sync phase byte (+0x1a6) */
    getSyncPhase(): any {
        // 0x414baa: mov al, byte [eax+0x1a6]. Upper eax bits = this pointer's upper bytes (stale);
        // only al is the computed value (_conventions.md §7a al-only).
        return this.syncPhase;
    }

    // Port of sub_414cd0 — PseudoC-result/sub_414cd0.c; ghidra fcn.00414cd0.c; disasm 0x414cd0
    // thiscall (this), ret (0x414ce1). Returns word +0x6 (map width W) in ax (ax-only).
    /** Returns the map width in cells (+0x6) */
    getMapWidth(): any {
        return this.mapWidth;              // 0x414cda: mov ax, word [eax+0x6] (upper eax bits stale)
    }

    // Port of sub_414cf0 — PseudoC-result/sub_414cf0.c; ghidra fcn.00414cf0.c; disasm 0x414cf0
    // thiscall (this), ret (0x414d01). Returns word +0x8 (map height H) in ax (ax-only).
    /** Returns the map height in cells (+0x8) */
    getMapHeight(): any {
        return this.mapHeight;              // 0x414cfa: mov ax, word [eax+0x8] (upper eax bits stale)
    }

    // Port of sub_414da0 — PseudoC-result/sub_414da0.c; ghidra fcn.00414da0.c; disasm 0x414da0
    // thiscall (this), ret (0x414db3). Returns dword +0x186.
    /** Returns the flag (+0x186) that makes issued commands go to the output channel */
    isCommandRelayEnabled(): any {
        return this.isRelayMode;            // 0x414daa: mov eax, [eax+0x186]
    }

    // Port of sub_414de0 — PseudoC-result/sub_414de0.c; ghidra fcn.00414de0.c; disasm 0x414de0
    // thiscall (this, s0 = float* out, s1 = index (read as word)), ret 8 (0x414dfd).
    // The callers pass the address of a stack float (e.g. 0x40c3d2 `lea ecx,[ebp-0x58]; push ecx`) and
    // then `fld dword [eax]`: s0 is a ref (_conventions.md §4) and the function returns it.
    /** Writes per-category float factor [index] (+0x4d6) to outValue and returns it */
    getCategoryFactor(outValue: any, index: any): any {
        // 0x414de7: movsx eax, word [ebp+0xc]; 0x414dee: fld dword [ecx + 4*eax + 0x4d6]
        const st0 = fromDouble(this.categoryFactorTable[i16(index)]);
        // 0x414df5: mov eax, [ebp+8]; 0x414df8: fstp dword [eax]
        outValue.set(toFloat32(st0));
        return outValue;                        // eax = s0 (0x414df5)
    }

    // Port of sub_414ed0 — PseudoC-result/sub_414ed0.c; ghidra fcn.00414ed0.c (absent); disasm 0x414ed0
    // __thiscall (ecx = CWorld*, loaded from CGameScreen+0x8b4 at all 3 call sites 0x414a42/0x414aa8/0x414ae7).
    // Returns the int16 CWorld +0xa in ax; every caller extends it with cwde.
    /** Returns the int16 half map width (+0xa = W/2). */
    getHalfMapWidth(): any {
        // 0x414ed7: mov eax, [ebp-0x4]; 0x414eda: mov ax, word ptr [eax+0xa]
        // UNVERIFIED: _abi.json returns "eax" but only ax is written — the upper 16 bits of eax hold the upper half of
        // the `this` pointer (eax = this @0x414ed7); all 3 callers use only ax (cwde @0x414a47/0x414aad/0x414aec).
        return this.halfMapWidth;
        // 0x414ede..0x414ee1: mov esp,ebp; pop ebp; ret
    }

    // Port of sub_427be3 — PseudoC-result/sub_427be3.c; ghidra fcn.00427be3.c; disasm 0x427be3
    // cdecl (s0 = CWorld*, s1 = argument for the block's slot 0x15c, s2 = packed cell (x | y<<16)), plain ret.
    // Returns 1 if the cell is valid and the block at that cell answers non-zero to vtable slot 0x15c(s1).
    // Stack sharing: s1 is pushed at 0x427bf8 before sub_43ab00 (ret 4, pops only s2) and stays on the stack;
    // eax pushed at 0x427c05 is popped by the CWorld slot +0x4 (sub_43ab22, ret 4, _vtables.json 0x48d2f0);
    // s1 is then consumed by slot 0x15c of the returned block (the function ends with pop ebx; pop ebp; ret
    // with no esp restore, so the two virtual calls together pop exactly these 2 slots).
    /** Returns 1 if the cell is in bounds and its grid object lets mover enter (vt+0x15c), else 0. */
    canObjectEnterCell(mover: any, packedCell: any): any {
        // 0x427bea..0x427bef: push [ebp+0x10]; mov ecx, ebx; call 0x43bfb0
        if (this.isCellInMapBounds(packedCell) !== 0) {                    // 0x427bf4: test eax,eax; je 0x427c23
            // 0x427bf8: push [ebp+0xc] (s1, left for slot 0x15c); 0x427bfb..0x427c00: push [ebp+0x10]; call 0x43ab00
            const eax1 = this.getCellObjectId(packedCell);
            // 0x427c05..0x427c0a: push eax; mov ecx, ebx; mov eax,[ebx]; call [eax+0x4]
            const blk = this.getObjectById(eax1);
            // Split of the 2 pushed slots: ebx is a CWorld. It is used as `this` of the direct CWorld methods
            // sub_43bfb0 (0x427bef; reads the world dims +0x6/+0x8) and sub_43ab00 (0x427c00; reads the grid +0xe);
            // vtable 0x48d2f0 (CWorld, stored only by its ctors/dtor 0x43a12a/0x43a38f/0x43a5d0/0x43a7cb) is the only
            // vtable whose slot +0x4 is sub_43ab22 (ret 4 @0x43ab43 / 0x43ab4b); _vtables.json has no class derived from CWorld.
            // So slot +0x4 pops eax and slot 0x15c pops s1 (_abi.json indirect_call_pops_unproven: 2 settled this way).
            // 0x427c0d..0x427c11: mov ecx, eax; mov eax,[ecx]; call [eax+0x15c]
            if (blk.canBeEnteredBy(mover) !== 0) {         // 0x427c17: test eax,eax; je 0x427c23
                return 1;                                   // 0x427c1b: mov eax, 1
            }
        }
        return 0;                                           // 0x427c23: xor eax, eax
    }

    // Port of sub_427c58 — PseudoC-result/sub_427c58.c; ghidra fcn.00427c58.c; disasm 0x427c58
    // cdecl (s0 = CWorld*, s1 = object, s2 = direction), plain ret.
    // Returns sub_427be3(s0, s1, <s1's position (slot 0x60) stepped in direction s2>).
    /** Returns whether mover can enter the cell one step from its position in direction. */
    canObjectStepInDirection(mover: any, direction: any): any {
        // 0x427c5f: push [ebp+0x10] (s2; stays on the stack for sub_427c28, _abi.md §8 0x427c6a)
        // 0x427c62..0x427c66: mov ecx, ebx; mov eax,[ebx]; call [eax+0x60]
        const eax_60 = mover.getPosition();
        const eax_1 = stepCellInDirection(eax_60, direction);                // 0x427c69..0x427c6f: push eax; call 0x427c28; add esp, 8
        // 0x427c72..0x427c7c: push eax; push ebx; push [ebp+0x8]; call 0x427be3; add esp, 0xc
        return this.canObjectEnterCell(mover, eax_1);                   // eax = sub_427be3 result
    }

    // Port of sub_427cc0 — PseudoC-result/sub_427cc0.c; ghidra fcn.00427cc0.c; disasm 0x427cc0
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed target cell, s3 = packed goal cell), plain ret.
    // Classifies the target cell s2: 0 invalid/blocked, 1..5 occupant classes, 6 = s2 is the goal s3.
    /** Classifies a path cell: 0 blocked, 1..5 occupancy classes, 6 when the cell is the goal. */
    classifyPathCellForMover(mover: any, packedCell: any, packedGoal: any): any {
        const var_10 = zeroInit({}, 'CPtr');                 // [ebp-0x10] stack CPtr (decision X2 / X3)
        const var_14 = zeroInit({}, 'CPtr');                 // [ebp-0x14] stack CPtr
        const var_c = zeroInit({}, 'CPtr');                  // [ebp-0xc] stack CPtr
        const var_8 = zeroInit({}, 'CPtr');                  // [ebp-0x8] stack CPtr
        const var_4 = zeroInit({}, 'CPtr');                  // [ebp-0x4] stack CPtr
        // 0x427cc6..0x427ccc: push [ebp+0x10]; mov ecx, [ebp+0x8]; call 0x43bfb0
        if (this.isCellInMapBounds(packedCell) === 0) {                      // 0x427cd1: test eax, eax; je 0x427d1e
            return 0;                                        // 0x427d1e: xor eax, eax
        }
        // 0x427cd5..0x427cdb: push [ebp+0x10]; mov ecx, [ebp+0x8]; call 0x43ab00
        const eax_1 = this.getCellObjectId(packedCell);
        // 0x427ce0..0x427ce6: push eax; mov ecx, [ebp+0x8]; mov eax, [ecx]; call [eax+0x4]
        const var_1c = this.getObjectById(eax_1);            // 0x427ce9: mov [ebp-0x1c], eax
        // 0x427cec..0x427cf4: mov ax, word [ebp+0x10]; cmp ax, word [ebp+0x14]; jne 0x427d09
        // 0x427cf6..0x427cfe: mov ax, word [ebp+0x12]; cmp ax, word [ebp+0x16]; jne 0x427d09
        if (lo16s(packedCell) === lo16s(packedGoal) && hi16s(packedCell) === hi16s(packedGoal)) {
            return 6;                                        // 0x427d00: mov eax, 6
        }
        // 0x427d09..0x427d17: push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x8]; call 0x427be3; add esp, 0xc
        if (this.canObjectEnterCell(mover, packedCell) === 0) {                  // 0x427d1a: test eax, eax; jne 0x427d24
            return 0;                                        // 0x427d1e: xor eax, eax
        }
        // 0x427d24..0x427d29: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax+0x134]
        const ax_134 = u16(var_1c.countLiveOccupants());
        if (ax_134 === 0) {                                  // 0x427d2f: test ax, ax; je 0x427dd8
            // 0x427dd8..0x427ddd: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax]
            if (var_1c.getKind() === 2) {          // 0x427ddf: cmp eax, 2; jne 0x427ded
                return 5;                                    // 0x427de4: mov eax, 5
            }
            return 4;                                        // 0x427ded: mov eax, 4
        }
        if (ax_134 !== 1) {                                  // 0x427d38..0x427d40: mov ecx, 1; cmp ax, cx; je 0x427d48
            return 1;                                        // 0x427d42: mov eax, ecx
        }
        // 0x427d48..0x427d4d: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax+0x130]
        const eax_130 = var_1c.getFirstOccupant();
        // 0x427d53..0x427d57: mov ecx, eax; mov eax, [ecx]; call [eax+0xa0]
        const var_18 = eax_130.getCurrentCommand();        // 0x427d5f: mov [ebp-0x18], eax
        if (!var_18) {                                       // 0x427d5d: test eax, eax; jne 0x427d6d
            return 2;                                        // 0x427d64: mov eax, 2
        }
        // 0x427d6d..0x427d72: mov ecx, [ebp-0x18]; mov eax, [ecx]; call [eax+0x50]
        if ((var_18.getFactoryId() & 0xff) === 0x17) { // 0x427d75: cmp al, 0x17; jne 0x427dcf
            // 0x427d79..0x427d7c: lea eax, [ebp-0x8]; push eax (stays on the stack for sub_429870, _abi.md §8 0x427d8b)
            // 0x427d7d..0x427d84: lea eax, [ebp-0xc]; push eax; mov ecx, [ebp+0x8]; call 0x43c150 (ret 4, pops &var_c)
            const eax_2 = this.copyGameTimeTo(var_c);
            // 0x427d89..0x427d8b: mov ecx, eax; call 0x429870 (ret 4, pops &var_8 pushed at 0x427d7c)
            const eax_3 = eax_2.roundUpToNextPeriod(var_8);
            // 0x427d90: push dword [eax] (stays on the stack for sub_420b10, _abi.md §8 0x427dc3)
            const push_d90 = eax_3.field_0x0;
            const eax_4 = getBaseTimeInterval();                      // 0x427d92: call 0x416790
            // 0x427d97..0x427d9b: push eax; lea ecx, [ebp-0x10]; call 0x402cb0 (ret 4)
            const eax_5 = var_10.setValue(eax_4);
            // 0x427da0: push dword [eax] (stays on the stack for sub_402d20, _abi.md §8 0x427db0)
            const push_da0 = eax_5.field_0x0;
            // 0x427da2..0x427da9: lea eax, [ebp-0x14]; push eax; mov ecx, [ebp-0x18]; call 0x4298b0 (ret 4)
            const eax_6 = var_18.getTimestamp(var_14);
            // 0x427dae..0x427db5: push dword [eax]; call 0x402d20; add esp, 8 (pops [eax] and push_da0)
            const eax_7 = addGameTime(eax_6.field_0x0, push_da0);
            // 0x427db8..0x427dbc: push eax; lea ecx, [ebp-0x4]; call 0x402cb0 (ret 4)
            const eax_8 = var_4.setValue(eax_7);
            // 0x427dc1..0x427dc8: push dword [eax]; call 0x420b10; add esp, 8 (pops [eax] and push_d90)
            if (isUnsignedLess(eax_8.field_0x0, push_d90) !== 0) { // 0x427dcb: test eax, eax; jne 0x427ded
                return 4;                                    // 0x427ded: mov eax, 4
            }
        }
        return 3;                                            // 0x427dcf: mov eax, 3
    }

    // Port of sub_427df6 — PseudoC-result/sub_427df6.c; ghidra fcn.00427df6.c; disasm 0x427df6
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed cell, s3 = packed goal cell, s4 = direction (read as
    // word)), plain ret. Tries the two perpendicular directions (random order) around s4; returns the first
    // direction whose step is passable and whose further step in direction s4 is valid, else 5.
    /** Tries both perpendicular directions (random order) to get around; returns one, or 5 if none. */
    findSidestepDirection(mover: any, packedCell: any, packedGoal: any, direction: any): any {
        // 0x427e02: mov bx, word [ebp+0x18]. Only bx is loaded; the upper half of ebx is the caller's stale ebx.
        const bx = lo16s(direction);
        // 0x427e06..0x427e0a: push 2; mov ecx, edi; call 0x43b187 (ret 4; does not read ecx, _abi.json params [s0])
        let esi: any = randomBelow(0x2);
        esi = (esi + esi) | 0;                               // 0x427e11: add esi, esi
        esi = (esi + 1) | 0;                                 // 0x427e13: inc esi
        // 0x427e14: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427e3b)
        // 0x427e17..0x427e25: movsx eax, bx; movsx ecx, si; add eax, ecx; mov ecx, 4; cdq; idiv ecx
        const var_8 = (((bx + lo16s(esi)) | 0) % 4) | 0;     // edx (signed remainder; | 0 keeps int32, no -0)
        // 0x427e27..0x427e30: push edx; push [ebp+0x10]; call 0x427c28; add esp, 8
        const eax_1 = stepCellInDirection(packedCell, var_8);
        // 0x427e33..0x427e40: push eax; push [ebp+0xc]; push edi; [ebp-0x8] = edx (preserved by sub_427c28);
        // call 0x427cc0; add esp, 0x10
        const eax_2 = this.classifyPathCellForMover(mover, eax_1, packedGoal);
        if (lo16s(eax_2) > 0x3) {                            // 0x427e43: cmp ax, 3; jle 0x427e7d (signed)
            // 0x427e49: push ebx (stays on the stack for the second sub_427c28, _abi.md §8 0x427e5a). That callee
            // reads only word [ebp+0xc] (movsx), so the stale upper half of ebx is never used: bx is passed.
            // 0x427e4a..0x427e56: mov ecx, [ebp-0x8]; push ecx; push [ebp+0x10]; call 0x427c28; add esp, 8
            const eax_3 = stepCellInDirection(packedCell, var_8);
            const eax_4 = stepCellInDirection(eax_3, bx);             // 0x427e59..0x427e5f: push eax; call 0x427c28; add esp, 8
            // 0x427e62..0x427e6c: push eax; push [ebp+0xc]; push edi; call 0x427be3; add esp, 0xc
            if (this.canObjectEnterCell(mover, eax_4) !== 0) {          // 0x427e6f: test eax, eax; je 0x427e7d
                return var_8;                                // 0x427e73: mov eax, [ebp-0x8]
            }
        }
        // 0x427e7d: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427ea7)
        // 0x427e80..0x427e91: movsx eax, bx; movsx ecx, si; add eax, ecx; add eax, 2; mov ecx, 4; cdq; idiv ecx
        const var_4 = (((((bx + lo16s(esi)) | 0) + 0x2) | 0) % 4) | 0; // edx (signed remainder; int32, no -0)
        // 0x427e93..0x427e9c: push edx; push [ebp+0x10]; call 0x427c28; add esp, 8
        const eax_5 = stepCellInDirection(packedCell, var_4);
        // 0x427e9f..0x427eac: push eax; push [ebp+0xc]; push edi; [ebp-0x4] = edx; call 0x427cc0; add esp, 0x10
        const eax_6 = this.classifyPathCellForMover(mover, eax_5, packedGoal);
        if (lo16s(eax_6) > 0x3) {                            // 0x427eaf: cmp ax, 3; jle 0x427ee9 (signed)
            // 0x427eb5: push ebx (stays on the stack for the second sub_427c28, _abi.md §8 0x427ec6; low word read only)
            // 0x427eb6..0x427ec2: mov ecx, [ebp-0x4]; push ecx; push [ebp+0x10]; call 0x427c28; add esp, 8
            const eax_7 = stepCellInDirection(packedCell, var_4);
            const eax_8 = stepCellInDirection(eax_7, bx);             // 0x427ec5..0x427ecb: push eax; call 0x427c28; add esp, 8
            // 0x427ece..0x427ed8: push eax; push [ebp+0xc]; push edi; call 0x427be3; add esp, 0xc
            if (this.canObjectEnterCell(mover, eax_8) !== 0) {          // 0x427edb: test eax, eax; je 0x427ee9
                return var_4;                                // 0x427edf: mov eax, [ebp-0x4]
            }
        }
        return 5;                                            // 0x427ee9: mov eax, 5
    }

    // Port of sub_427ef5 — PseudoC-result/sub_427ef5.c; ghidra fcn.00427ef5.c; disasm 0x427ef5
    // cdecl (s0 = CWorld*, s1 = moving object, s2 = packed current cell, s3 = packed goal cell, s4/s5 = packed
    // cells forwarded to sub_428116), plain ret. Picks the next step direction (0..3) toward s3; 4 = at the goal or
    // blocked, 5 = no move. Returns eax at 0x42800e/0x428060/0x42808a and ax only (word of the local array) at
    // 0x42806b/0x4280f9/0x428115 (_abi.json returns_detail): the ax-only results are returned as the 16-bit value
    // (upper eax bits = stale register contents, see the comments at those returns).
    /** Picks next step direction 0..3 toward goal (4 at goal/blocked, 5 no move), tie-broken by route line. */
    chooseStepDirectionTowardGoal(mover: any, packedCell: any, packedGoal: any, packedLineStart: any, packedLineEnd: any): any {
        let si: any = 0;                                          // 0x427f01: xor esi, esi (only si is used)
        const w = new Int16Array(4);                         // [ebp-0x20], [ebp-0x1e], [ebp-0x1c], [ebp-0x1a]
        // 0x427f03..0x427f0b: mov cx, word [ebp+0x14]; cmp word [ebp+0x10], cx; jne 0x427f1b
        // 0x427f0d..0x427f15: mov dx, word [ebp+0x12]; cmp dx, word [ebp+0x16]; je 0x42807f
        if (lo16s(packedCell) === lo16s(packedGoal) && hi16s(packedCell) === hi16s(packedGoal)) {
            return 4;                                        // 0x42807f: mov eax, 4
        }
        w[0] = 5;                                            // 0x427f1b..0x427f20: mov edx, 5; mov word [ebp-0x20], dx
        w[1] = 5;                                            // 0x427f24: mov word [ebp-0x1e], dx
        if (lo16s(packedCell) < lo16s(packedGoal)) {                         // 0x427f28: cmp word [ebp+0x10], cx; jge 0x427f3c (signed)
            // 0x427f2e..0x427f35: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 2
            const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x2;
        }
        if (lo16s(packedCell) > lo16s(packedGoal)) {                         // 0x427f3c..0x427f44: cmp cx, word [ebp+0x14]; jle (signed)
            // 0x427f46..0x427f4d: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 0
            const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x0;
        }
        if (hi16s(packedCell) < hi16s(packedGoal)) {                         // 0x427f54..0x427f5c: cmp cx, word [ebp+0x16]; jge (signed)
            // 0x427f5e..0x427f6a: mov ecx, 1; mov edx, esi; inc si; movsx edx, dx; mov word [ebp+2*edx-0x20], cx
            const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x1;
        }
        if (hi16s(packedCell) > hi16s(packedGoal)) {                         // 0x427f6f..0x427f77: cmp cx, word [ebp+0x16]; jle (signed)
            // 0x427f79..0x427f80: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 3
            const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x3;
        }
        w[2] = 0;                                            // 0x427f87..0x427f89: xor ecx, ecx; mov word [ebp-0x1c], cx
        w[3] = 0;                                            // 0x427f8d: mov word [ebp-0x1a], cx
        let bx: any = 0;                                          // 0x427f91: mov ebx, ecx
        if (lo16s(si) > 0) {                                 // 0x427f93: cmp si, cx; jle 0x427fce (signed)
            do {
                // 0x427f98: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427fb7)
                // 0x427f9b..0x427fa0: movsx ecx, bx; add ecx, ecx; push dword [ebp+ecx-0x20] (w[bx] | w[bx+1]<<16;
                // sub_427c28 reads only the low word)
                const ecx = lo16s(bx);
                // 0x427fa4..0x427fac: push [ebp+0x10]; call 0x427c28; add esp, 8
                const eax_1 = stepCellInDirection(packedCell, pack16(w[ecx], w[ecx + 1]));
                // 0x427faf..0x427fb7: push eax; push [ebp+0xc]; push edi; [ebp-0x4] = ecx; call 0x427cc0
                const eax_2 = this.classifyPathCellForMover(mover, eax_1, packedGoal);
                w[2 + ecx] = eax_2;                          // 0x427fbc..0x427fbf: mov word [ebp+ecx-0x1c], ax (ecx = 2*bx)
                bx = (bx + 1) & 0xffff;                      // 0x427fc4: inc bx; 0x427fc6: add esp, 0x10
            } while (lo16s(bx) < lo16s(si));                 // 0x427fc9: cmp bx, si; jl 0x427f98 (signed)
        }
        // 0x427fce..0x427fd6: mov ax, word [ebp-0x1a]; cmp word [ebp-0x1c], ax; jge 0x427ff4 (signed)
        if (w[2] < w[3]) {
            const bx_1 = w[2];                               // 0x427fd8: mov bx, word [ebp-0x1c]
            const si_1 = w[0];                               // 0x427fdc: mov si, word [ebp-0x20]
            w[2] = w[3];                                     // 0x427fe0: mov word [ebp-0x1c], ax
            w[0] = w[1];                                     // 0x427fe4..0x427fe8: mov cx, word [ebp-0x1e]; mov word [ebp-0x20], cx
            w[3] = bx_1;                                     // 0x427fec: mov word [ebp-0x1a], bx
            w[1] = si_1;                                     // 0x427ff0: mov word [ebp-0x1e], si
        }
        // 0x427ff4: mov ax, word [ebp-0x1c]
        if (w[2] === 0x6) {                                  // 0x427ff8: cmp ax, 6; je 0x42806c
            // ---- 0x42806c ----
            // 0x42806c..0x428078: push dword [ebp-0x20] (w[0] | w[1]<<16); push [ebp+0xc]; push edi; call 0x427c58; add esp, 0xc
            if (this.canObjectStepInDirection(mover, pack16(w[0], w[1])) !== 0) { // 0x42807b: test eax, eax; jne 0x428061
                // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = upper half of sub_427c58's result)
                return w[0];
            }
            return 4;                                        // 0x42807f: mov eax, 4
        }
        if (w[2] === 0) {                                    // 0x427ffe: test ax, ax; jne 0x42800f
            return 5;                                        // 0x428003: mov eax, 5
        }
        // 0x42800f..0x428017: mov ax, word [ebp-0x1a]; cmp word [ebp-0x1c], ax; je 0x42808b
        if (w[2] !== w[3]) {
            // 0x428019: test ax, ax; jne 0x428061. 0x42801e: cmp word [ebp-0x1c], 4; jge 0x428061 (signed)
            if (w[3] === 0 && w[2] < 0x4) {
                // 0x428025..0x428027: mov ecx, edi; call 0x414ba0 (al-only result)
                // 0x42802c..0x428035: movsx eax, al; mov ecx, 3; cdq; idiv ecx
                const edx = i8(this.getSyncPhase()) % 3;
                if (edx !== 0) {                             // 0x428037: test edx, edx; je 0x428061
                    // 0x42803b..0x42804d: push dword [ebp-0x20] (w[0] | w[1]<<16); push [ebp+0x14]; push [ebp+0x10];
                    // push [ebp+0xc]; push edi; call 0x427df6; add esp, 0x14
                    const ebx = this.findSidestepDirection(mover, packedCell, packedGoal, pack16(w[0], w[1])); // 0x428050: mov ebx, eax
                    if (lo16s(ebx) !== 0x5) {                // 0x428052: cmp bx, 5; je 0x428061
                        return ebx;                          // 0x428058: mov eax, ebx
                    }
                }
            }
            // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = stale: from w[3]'s load / sub_414ba0 /
            // the idiv quotient / sub_427df6's result, depending on the path)
            return w[0];
        }
        // ---- 0x42808b ----
        // 0x42808b..0x428090: mov ecx, [ebp+0xc]; mov eax, [ecx]; call [eax+0x60]
        const var_10 = mover.getPosition();                  // 0x428093: mov [ebp-0x10], eax
        // 0x428096..0x42809a: push dword [ebp-0x20] (w[0] | w[1]<<16); push eax; call 0x427c28 (no cleanup here)
        const var_18 = stepCellInDirection(var_10, pack16(w[0], w[1])); // 0x42809f: mov [ebp-0x18], eax
        // 0x4280a2..0x4280a8: push dword [ebp-0x1e] (w[1] | w[2]<<16); push [ebp-0x10]; call 0x427c28
        const var_14 = stepCellInDirection(var_10, pack16(w[1], w[2])); // 0x4280ad: mov [ebp-0x14], eax
        // 0x4280b0..0x4280b9: push [ebp-0x18]; push [ebp+0x1c]; push [ebp+0x18]; call 0x428116
        // 0x4280be: fstp dword [ebp-0xc]; 0x4280c1: add esp, 0x1c (cleans the 7 slots of the three calls)
        const var_c = toFloat32(pointToLineDistance(packedLineStart, packedLineEnd, var_18));
        // 0x4280c4..0x4280d2: push [ebp-0x14]; push [ebp+0x1c]; push [ebp+0x18]; call 0x428116; add esp, 0xc
        const st0 = pointToLineDistance(packedLineStart, packedLineEnd, var_14);
        const var_8 = toFloat32(st0);                        // 0x4280d5: fst dword [ebp-0x8] (st0 kept)
        // 0x4280d8: fld dword [ebp-0xc]; 0x4280db: fucompp (st0 = var_c vs st1 = the unrounded second result)
        const sw = fcomSW(fromDouble(var_c), st0);           // 0x4280dd..0x4280df: fnstsw ax; sahf
        // 0x4280e0: jne 0x4280fa (ZF = C3); 0x4280e2: jp 0x4280fa (PF = C2)
        if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
            // 0x4280e4..0x4280e8: push 2; mov ecx, edi; call 0x43b187 (does not read ecx)
            const eax_r = randomBelow(0x2);
            // 0x4280ed: cwde; 0x4280ee: mov ax, word [ebp+2*eax-0x20] — ax-only (upper eax = sign of the cwde)
            // sub_43b187(2) is rand() % 2 (0x43b18a..0x43b196), so the index is 0 or 1.
            return w[lo16s(eax_r)];
        }
        // 0x4280fa: fld dword [ebp-0xc]; 0x4280fd: fcomp dword [ebp-0x8]; 0x428100..0x428102: fnstsw ax; sahf
        const sw_2 = fcomSW(fromDouble(var_c), fromDouble(var_8));
        if ((sw_2 & 0x400) === 0) {                          // 0x428103: jp 0x42810b
            if ((sw_2 & 0x100) !== 0) {                      // 0x428105: jb 0x428061 (CF = C0)
                // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = upper half of the fnstsw eax)
                return w[0];
            }
        }
        // 0x42810b: mov ax, word [ebp-0x1e] — ax-only (upper eax = upper half of the fnstsw eax)
        return w[1];
    }

    // Port of sub_428244 — PseudoC-result/sub_428244.c; ghidra fcn.00428244.c; disasm 0x428244
    // cdecl helper (6 slots, caller cleanup): s0 = world, s1 = actor, s2 = packed start point (x | y<<16),
    // s3 = packed goal point, s4 = out int32* (detour waypoint), s5 = CCommandEx* (history owner) or 0.
    // Searches a detour step around an obstacle. Returns 1 and stores the waypoint through s4, or returns 0.
    // Stack frame [ebp-0x3c..ebp-0x1c) is a raw byte buffer (§12b): +0x00 int16 dirFlag[4] ([ebp-0x3c]),
    // +0x08 int16 done[4] ([ebp-0x34]), +0x10 int32 point[4] ([ebp-0x2c], each {int16 x, int16 y}).
    /** Searches a detour step around an obstacle from start toward goal; stores waypoint, returns 1 or 0 */
    findDetourWaypoint(actor: any, startPos: any, goalPos: any, outWaypoint: any, historyOwner: any): any {
      const fr = new Uint8Array(0x20);        // [ebp-0x3c..ebp-0x1c): frame bytes; offset = 0x3c - disp
      // 0x42824d..0x42825b: edx = [0x4837fc]; eax = [0x4837f8]; [ebp-0x3c] = eax; [ebp-0x38] = edx (read-only data, init 0)
      wr32(fr, 0x0, ro_u32(0x4837f8));
      wr32(fr, 0x4, ro_u32(0x4837fc));
      // 0x42825e..0x42826c: edx = [0x483804]; eax = [0x483800]; [ebp-0x34] = eax; [ebp-0x30] = edx (read-only data, init 0)
      wr32(fr, 0x8, ro_u32(0x483800));
      wr32(fr, 0xc, ro_u32(0x483804));
      let var_1c: any = 0;                         // 0x42826f..0x428271: xor eax, eax; mov word [ebp-0x1c], ax
      let bx: any = 0;                             // 0x428275: mov ebx, eax; jmp 0x4282cb
      do {
        const ecx = ((bx << 16) >> 16) << 2;  // 0x4282cf..0x4282d2: movsx ecx, bx; shl ecx, 2
        wr16(fr, 0x10 + ecx, lo16s(startPos));      // 0x4282cb..0x4282d5: ax = word [ebp+0x10]; word [ebp+ecx-0x2c] = ax
        wr16(fr, 0x12 + ecx, hi16s(startPos));      // 0x4282da..0x4282de: ax = word [ebp+0x12]; word [ebp+ecx-0x2a] = ax
        bx = (bx + 1) & 0xffff;               // 0x4282e3: inc bx
      } while (bx < 0x4);                     // 0x4282e5..0x4282e9: cmp bx, 4; jb 0x4282cb (unsigned); jmp 0x428279
      // 0x428279: ax still holds word [ebp+0x12] (last load @0x4282da)
      if (hi16s(startPos) < hi16s(goalPos)) {            // 0x428279..0x42827d: cmp ax, word [ebp+0x16]; jge 0x428285 (signed)
        wr16(fr, 0x2, 1);                     // 0x42827f: mov word [ebp-0x3a], 1
      }
      if (hi16s(startPos) > hi16s(goalPos)) {            // 0x428285..0x42828d: ax = word [ebp+0x12]; cmp ax, word [ebp+0x16]; jle
        wr16(fr, 0x6, 1);                     // 0x42828f: mov word [ebp-0x36], 1
      }
      if (lo16s(startPos) < lo16s(goalPos)) {            // 0x428295..0x42829d: ax = word [ebp+0x10]; cmp ax, word [ebp+0x14]; jge
        wr16(fr, 0x4, 1);                     // 0x42829f: mov word [ebp-0x38], 1
      }
      if (lo16s(startPos) > lo16s(goalPos)) {            // 0x4282a5..0x4282ad: ax = word [ebp+0x10]; cmp ax, word [ebp+0x14]; jle
        wr16(fr, 0x0, 1);                     // 0x4282af: mov word [ebp-0x3c], 1
      }
      // 0x4282b5..0x4282c0: ecx = [ebp+8] (world); call sub_414cd0; test ax, ax; jg 0x4282ed (signed)
      if (!(((this.getMapWidth() << 16) >> 16) > 0)) {
        return 0;                             // 0x4282c2: xor eax, eax
      }
      let var_1a: any = 0;                         // [ebp-0x1a] int16 direction temp
      let var_18: any = 0;                         // [ebp-0x18] int32 candidate (always written before it is read)
      let var_14: any = 0;                         // [ebp-0x14] int32 candidate (always written before it is read)
      let var_10: any = 0;                         // [ebp-0x10] int32 = movsx(di)
      let var_4: any = 0;                          // [ebp-0x4] int32 = movsx(di)
      do {
        let di: any = 0;                           // 0x4282ed: xor edi, edi (upper half of edi stays 0)
        do {
          L_42841d: {
            const eax = (di << 16) >> 16;     // 0x4282ef: movsx eax, di
            const ebxOff = 0x8 + 2 * eax;     // 0x4282f2: lea ebx, [ebp+2*eax-0x34] (&done[di])
            // 0x4282f6..0x4282fd: cmp word [ebx], 0; [ebp-0x10] = eax; jne 0x42841d
            var_10 = eax;
            if (rd16s(fr, ebxOff) !== 0) {
              break L_42841d;
            }
            // 0x428303..0x42830a: eax+1; ecx = 4; cdq; idiv ecx (signed remainder in edx)
            let edx: any = ((eax + 1) % 4) | 0;
            // 0x42830c..0x428312: cmp word [ebp+2*edx-0x3c], 0; jne 0x428329
            if (rd16s(fr, 2 * edx) === 0) {
              // 0x428314..0x42831b: eax = [ebp-0x10] + 3; cdq; idiv ecx
              edx = ((var_10 + 3) % 4) | 0;
              // 0x42831d..0x428323: cmp word [ebp+2*edx-0x3c], 0; je 0x42841d
              if (rd16s(fr, 2 * edx) === 0) {
                break L_42841d;
              }
            }
            // 0x428329..0x428333: push edi; esi = &point[[ebp-0x10]] ([ebp+4*eax-0x2c]); push dword [esi]; call sub_427c28
            const esiOff = 0x10 + 4 * var_10;
            const eax_1 = stepCellInDirection(rd32(fr, esiOff), di);
            wr32(fr, esiOff, eax_1);          // 0x428338: mov [esi], eax; 0x42833a: add esp, 8
            // 0x42833d..0x428349: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
            if (this.canObjectEnterCell(actor, eax_1) !== 0) {   // 0x42834c..0x42834e: test eax, eax; je 0x428413
              // 0x428354..0x42835e: eax = [ebp-0x10] + 1; ecx = 4; cdq; idiv ecx
              var_1a = ((((var_10 + 1) % 4) | 0) << 16) >> 16;   // 0x428360: mov word [ebp-0x1a], dx
              // 0x428364..0x42836d: movsx edx, dx; cmp word [ebp+2*edx-0x3c], 0; je 0x4283b5
              if (rd16s(fr, 2 * var_1a) !== 0) {
                // 0x42836f..0x428374: push dword [ebp-0x1a]; push dword [esi]; call sub_427c28; add esp, 8
                // The dword push carries [ebp-0x18]'s low word in its upper half; sub_427c28 reads only
                // `movsx word [ebp+0xc]` (0x427c2c), so only the int16 direction is passed (X1).
                var_18 = stepCellInDirection(rd32(fr, esiOff), var_1a);   // 0x42837c: mov [ebp-0x18], eax
                // 0x42837f..0x42838b: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
                if (this.canObjectEnterCell(actor, var_18) !== 0) {          // 0x42838e..0x428390: test eax, eax; je 0x4283b5
                  if (historyOwner === 0) {             // 0x428392..0x428396: cmp dword [ebp+0x1c], 0; je 0x428458
                    outWaypoint.set(var_18);           // 0x428458..0x42845e: eax = [ebp-0x18]; ecx = [ebp+0x18]; mov [ecx], eax
                    return 1;                 // 0x428460: mov eax, 1
                  }
                  // 0x42839c..0x4283a2: push dword [ebp-0x18]; ecx = [ebp+0x1c]; call sub_4279b0 (ret 4)
                  if ((historyOwner.countPositionInHistory(var_18) & 0xffff) === 0) {  // 0x4283a7..0x4283aa: test ax, ax; je 0x428458
                    outWaypoint.set(var_18);           // 0x428458..0x42845e
                    return 1;                 // 0x428460
                  }
                  wr16(fr, ebxOff, 1);        // 0x4283b0: mov word [ebx], 1
                }
              }
              // 0x4283b5..0x4283b8: movsx eax, di; [ebp-4] = eax
              var_4 = (di << 16) >> 16;
              // 0x4283bb..0x4283c4: eax + 3; ecx = 4; cdq; idiv ecx
              var_1a = ((((var_4 + 3) % 4) | 0) << 16) >> 16;    // 0x4283c6: mov word [ebp-0x1a], dx
              // 0x4283ca..0x4283d3: movsx edx, dx; cmp word [ebp+2*edx-0x3c], 0; je 0x42841d
              if (rd16s(fr, 2 * var_1a) === 0) {
                break L_42841d;
              }
              // 0x4283d5..0x4283df: push dword [ebp-0x1a] (only the int16 is read, X1); push dword [ebp+4*[ebp-4]-0x2c];
              // call sub_427c28; add esp, 8
              var_14 = stepCellInDirection(rd32(fr, 0x10 + 4 * var_4), var_1a);   // 0x4283e7: mov [ebp-0x14], eax
              // 0x4283ea..0x4283f6: push eax; push [ebp+0xc]; push [ebp+8]; call sub_427be3; add esp, 0xc
              if (this.canObjectEnterCell(actor, var_14) === 0) {            // 0x4283f9..0x4283fb: test eax, eax; je 0x42841d
                break L_42841d;
              }
              if (historyOwner === 0) {                 // 0x4283fd..0x428401: cmp dword [ebp+0x1c], 0; je 0x428444
                outWaypoint.set(var_14);               // 0x428444..0x42844a: eax = [ebp-0x14]; ecx = [ebp+0x18]; mov [ecx], eax
                return 1;                     // 0x42844c: mov eax, 1
              }
              // 0x428403..0x428409: push dword [ebp-0x14]; ecx = [ebp+0x1c]; call sub_4279b0 (ret 4)
              if ((historyOwner.countPositionInHistory(var_14) & 0xffff) === 0) {      // 0x42840e..0x428411: test ax, ax; je 0x428444
                outWaypoint.set(var_14);               // 0x428444..0x42844a
                return 1;                     // 0x42844c
              }
            }
            // 0x428413..0x428416: movsx eax, di; mov word [ebp+2*eax-0x34], 1
            wr16(fr, 0x8 + 2 * ((di << 16) >> 16), 1);
          }
          di = (di + 1) & 0xffff;             // 0x42841d: inc di
        } while (di < 0x4);                   // 0x42841f..0x428423: cmp di, 4; jb 0x4282ef (unsigned)
        var_1c = ((var_1c + 1) << 16) >> 16;  // 0x428429: inc word [ebp-0x1c]
        // 0x42842d..0x428439: ecx = [ebp+8]; call sub_414cd0; cmp ax, word [ebp-0x1c]; jg 0x4282ed (signed)
      } while (((this.getMapWidth() << 16) >> 16) > var_1c);
      return 0;                               // 0x42843f: jmp 0x4282c2 (xor eax, eax)
    }

    // Port of sub_437260 — PseudoC-result/sub_437260.c; ghidra fcn.00437260.c; disasm 0x437260
    // thiscall (this), ret (0x437273). Returns dword +0x16a.
    /** Returns the sync phase interval in ms (+0x16a, initially 1000) */
    getSyncIntervalMs(): any {
        return this.syncIntervalMs;            // 0x43726a: mov eax, [eax+0x16a]
    }

    // Port of sub_438540 — PseudoC-result/sub_438540.c; ghidra fcn.00438540.c; disasm 0x438540
    // thiscall (this), ret (0x438552). Returns &this->field_0x4d6 (the embedded float[5] array).
    /** Returns the embedded array of 5 per-category float factors (+0x4d6) */
    getCategoryFactors(): any {
        return this.categoryFactorTable;            // 0x438547..0x43854a: mov eax, this; add eax, 0x4d6 (§4: pointer to embedded array)
    }

    // Port of sub_43a7c0 — PseudoC-result/sub_43a7c0.c; ghidra fcn.0043a7c0.c; disasm 0x43a7c0
    // CWorld dtor, non-deleting (thiscall (this), ret at 0x43a872).
    /** Destructor: frees all objects, object table, map grid, scheduler and category lists */
    destroy(): any {
        setClass(this, CWorld);            // 0x43a7cb: mov dword [esi], 0x48d2f0
        let bx: any = 0;                         // 0x43a7d1: xor ebx, ebx
        if (u16(this.objectCount) !== 0) {   // 0x43a7d3..0x43a7d7: cmp word [esi+0x16], bx; je 0x43a7ff
            do {
                // 0x43a7e2..0x43a7ea: movzx ecx, bx; mov edx, [edi] (= [esi+0x12]); push dword [edx+4*ecx];
                // call sub_46af0c (raw operator delete, no virtual dtor; WorldScheduler.md §B.3)
                crtOperatorDelete(this.objectTable[u16(bx)]);
                bx = i16(bx + 1);           // 0x43a7ef: inc bx; 0x43a7f1: add esp, 4
                // 0x43a7f4..0x43a7fd: mov cx, word [esi+0x16]; cmp cx, bx; ja 0x43a7e2 (unsigned)
            } while (u16(this.objectCount) > u16(bx));
        }
        this.objectCount = 0;                // 0x43a7ff: mov word [esi+0x16], 0
        const eax = this.objectTable;        // 0x43a805: mov eax, [esi+0x12]
        if (eax) {                          // 0x43a808..0x43a80a: test eax, eax; je 0x43a815
            crtOperatorDelete(eax);                // 0x43a80c..0x43a812: push eax; call sub_46af0c; add esp, 4
        }
        if (this.cellGridRows !== 0) {         // 0x43a815..0x43a819: cmp dword [esi+0xe], 0; je 0x43a856
            bx = 0;                         // 0x43a81b: xor ebx, ebx
            if (i16(this.mapHeight) > 0) {  // 0x43a81d..0x43a821: cmp word [esi+0x8], bx; jle 0x43a84b (signed)
                do {
                    // 0x43a82c..0x43a834: movzx ecx, bx; mov edx, [edi] (= [esi+0xe]); push dword [edx+4*ecx];
                    // call sub_46af0c (free one grid row)
                    crtOperatorDelete(this.cellGridRows[u16(bx)]);
                    bx = i16(bx + 1);       // 0x43a839: inc bx; 0x43a83b: add esp, 4
                    // 0x43a83e..0x43a849: movzx ecx, bx; movsx edx, word [esi+0x8]; cmp ecx, edx; jl (signed)
                } while (u16(bx) < i16(this.mapHeight));
            }
            crtOperatorDelete(this.cellGridRows);     // 0x43a84b..0x43a853: push dword [esi+0xe]; call sub_46af0c; add esp, 4
        }
        // 0x43a856..0x43a85c: push dword [esi+0x15a]; call sub_46af0c (plain delete, no virtual dtor;
        // the push is popped by the `add esp, 4` at 0x43a869)
        crtOperatorDelete(this.scheduler);
        // 0x43a861..0x43a864: lea ecx, [esi+0x1a]; call sub_43c300 (destroys the 16 embedded CObList).
        // eax is not written after this call, so sub_43c300's eax is what the dtor returns.
        return destroyWorldObListArray(this.categoryLists);
    }

    // Port of sub_43a873 — PseudoC-result/sub_43a873.c; ghidra fcn.0043a873.c; disasm 0x43a873
    // thiscall (this, s0 = W (read as word), s1 = H (read as word)), ret 8 (0x43a943).
    // Allocates the map grid (WorldScheduler.md §B.1/§B.2) and fills every cell with 0xea60 (empty).
    /** Allocates the width x height map grid and fills every cell with the empty id */
    initMapGrid(width: any, height: any): any {
        const di = i16(height);               // 0x43a87e: mov di, word [ebp+0xc]
        const cx = i16(width);               // 0x43a882: mov cx, word [ebp+8]
        this.mapWidth = cx;                // 0x43a886: mov word [ebx+0x6], cx
        this.mapHeight = di;                // 0x43a88a: mov word [ebx+0x8], di
        // 0x43a88e..0x43a896: movsx eax, cx; cdq; sub eax, edx; sar eax; mov word [ebx+0xa], ax
        this.halfMapWidth = i16((cx - (cx >> 31)) >> 1);
        // 0x43a89a..0x43a8a2: movsx eax, di; cdq; sub eax, edx; sar eax; mov word [ebx+0xc], ax
        this.halfMapHeight = i16((di - (di >> 31)) >> 1);
        // 0x43a8a6..0x43a8b2: movsx edx, di; shl edx, 2; push edx; call operator new; mov [ebx+0xe], eax
        // operator new(H*4) @0x43a8ad: raw buffer of H row pointers (§12c), see the file header.
        // UNVERIFIED: a negative H (operator new of a huge unsigned size) is not modelled; new Array throws.
        this.cellGridRows = new Array(di).fill(0);
        let si: any = 0;                         // 0x43a8b5: xor esi, esi; 0x43a8b7: add esp, 4
        if (di > si) {                      // 0x43a8ba..0x43a8bd: cmp di, si; jle 0x43a8eb (signed)
            const var_10 = (i16(width) + i16(width)) | 0;  // 0x43a8bf..0x43a8c5: movsx ecx, word [ebp+8]; add ecx, ecx
            do {
                // 0x43a8ce..0x43a8de: push dword [ebp-0x10]; call operator new; movsx ecx, si;
                // mov edx, [[ebp-0xc]] (= [ebx+0xe]); mov [edx+4*ecx], eax
                // operator new(W*2) @0x43a8d1: raw buffer of W uint16 cells (§12c), see the file header.
                // UNVERIFIED: a negative W (operator new of a huge unsigned size) is not modelled; Uint16Array throws.
                this.cellGridRows[si] = new Uint16Array(var_10 >> 1);
                si = i16(si + 1);           // 0x43a8e1: inc si; 0x43a8e3: add esp, 4
            } while (si < di);              // 0x43a8e6..0x43a8e9: cmp si, di; jl (signed)
        }
        let eax: any = 0;                        // 0x43a8eb: xor eax, eax
        let var_14: any = 0;                     // 0x43a8ed: mov word [ebp-0x14], ax (x, low word of the packed dword)
        if (i16(this.mapWidth) > 0) {      // 0x43a8f1..0x43a8f5: cmp word [ebx+0x6], ax; jle 0x43a93d (signed)
            do {
                let var_12: any = 0;             // 0x43a906..0x43a908: xor ecx, ecx; mov word [ebp-0x12], cx (y, high word)
                if (i16(this.mapHeight) > 0) {  // 0x43a90c..0x43a90f: cmp word [edi], cx (edi = &+0x8); jle 0x43a92d (signed)
                    do {
                        // 0x43a911..0x43a91b: push 0xea60; push dword [ebp-0x14] (= x | y<<16); mov ecx, ebx;
                        // call sub_43a965 (ret 8)
                        eax = this.setCellObjectId(pack16(var_14, var_12), 0xea60);
                        var_12 = i16(var_12 + 1);   // 0x43a920: inc word [ebp-0x12]
                        // 0x43a924..0x43a92b: mov cx, word [esi] (esi = &+0x8); cmp cx, word [ebp-0x12]; jg (signed)
                    } while (i16(this.mapHeight) > var_12);
                }
                var_14 = i16(var_14 + 1);   // 0x43a92d: inc word [ebp-0x14]
                // 0x43a931..0x43a93b: mov ecx, [ebp-0x8] (= &+0x6); mov cx, word [ecx]; cmp cx, word [ebp-0x14]; jg (signed)
            } while (i16(this.mapWidth) > var_14);
        }
        // eax = 0 (0x43a8eb) or the ax value left by the last sub_43a965 call; no caller uses it (0x4036ae)
        return eax;
    }

    // Port of sub_43a946 — PseudoC-result/sub_43a946.c; ghidra fcn.0043a946.c; disasm 0x43a946
    // thiscall (this), ret (0x43a964).
    /** Activates the timer object (+0x172) and seeks the scheduler to its first event */
    startWorldTimers(): any {
        // 0x43a94c..0x43a954: mov ecx, [ebx+0x172]; mov eax, [ecx]; call [eax+0x24]
        this.timerObject.onAddedToWorld();
        // 0x43a957..0x43a95f: mov ecx, [ebx+0x15a]; mov eax, [ecx]; call [eax+4]
        return this.scheduler.seekFirstEvent();  // eax = the slot's return value
    }

    // Port of sub_43a965 — PseudoC-result/sub_43a965.c; ghidra fcn.0043a965.c; disasm 0x43a965
    // thiscall (this, s0 = packed x | y<<16, s1 = object id (read as word)), ret 8 (0x43a98a).
    // Writes one map cell: row y, column x (WorldScheduler.md §B.2).
    /** Writes an object id into the map cell at packed (x,y) */
    setCellObjectId(packedPos: any, objectId: any): any {
        const ax = lo16u(objectId);             // 0x43a96d: mov ax, word [ebp+0xc]
        const ecx = lo16s(packedPos);            // 0x43a971: movsx ecx, word [ebp+8] (x)
        const edx = hi16s(packedPos);            // 0x43a975: movsx edx, word [ebp+0xa] (y)
        // 0x43a979..0x43a982: mov ebx, [this+0xe]; mov edx, [ebx+4*edx]; mov word [edx+2*ecx], ax
        this.cellGridRows[edx][ecx] = ax;
        // ax-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
        return ax;
    }

    // Port of sub_43a990 — PseudoC-result/sub_43a990.c; ghidra fcn.0043a990.c; disasm 0x43a990
    // thiscall (this, s0 = object), ret 4 (0x43aaf6). Registers the object in the object table, gives it
    // the next id and, for kind-1 objects, stamps its id over its map footprint. Returns the id in ax.
    /** Assigns the next object id, stores it in the table, stamps static footprints; returns id */
    registerObject(object: any): any {
        // 0x43a99b..0x43a9a1: cmp word [ebx+0x16], 0xea60; jb 0x43a9bc (unsigned)
        if (!(u16(this.objectCount) < 0xea60)) {
            // 0x43a9a3..0x43a9ad: push 0x525; push 0x48d25c ("Maximum number of objects exceeded."); call sub_437280
            appendErrorLog(0x48d25c, 0x525);
            crtExit(1);                  // 0x43a9b2..0x43a9b4: push 1; call sub_46ca50 (exit); 0x43a9b9: add esp, 0xc
        }
        // 0x43a9bc..0x43a9c4: push dword [ebx+0x16]; mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+4].
        // The dword push also covers the +0x18 gap; per decision X1 it is ported as the 16-bit field.
        object.setObjectId(this.objectCount);
        let ecx: any = this.objectCount;          // 0x43a9ca: mov cx, word [ebx+0x16]
        this.objectCount = u16(this.objectCount + 1);     // 0x43a9ce: inc word [ebx+0x16]
        ecx = ecx & 0xffff;                 // 0x43a9d2: and ecx, 0xffff
        this.objectTable[ecx] = object;         // 0x43a9d8..0x43a9db: mov edx, [ebx+0x12]; mov [edx+4*ecx], eax
        object.onAddedToWorld();              // 0x43a9de..0x43a9e2: mov ecx, eax; mov edx, [eax]; call [edx+0x24]
        // 0x43a9e5..0x43a9f1: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0xc]; cmp ax, 1; jne 0x43aaea
        if (lo16u(object.getPlacementKind()) === 1) {
            let esi: any = 0;                    // 0x43a9f7: xor esi, esi
            // 0x43a9f9..0x43aa02: call [vt+0x64]; cwde; mov [ebp-0x28], eax
            const var_28 = lo16s(object.getFootprintSize());
            // 0x43aa05..0x43aa0d: call [vt+0x60]; mov [ebp-0x20], eax (packed x | y<<16)
            const var_20 = object.getPosition();
            let var_24: any = lo16s(var_20);     // 0x43aa10..0x43aa14: mov cx, word [ebp-0x20]; mov word [ebp-0x24], cx
            const var_1e = hi16s(var_20);   // word [ebp-0x1e] = high word of [ebp-0x20]
            const var_c = var_24;           // 0x43aa18..0x43aa1b: movsx edx, cx; mov [ebp-0xc], edx
            const edx = (var_c - var_28) | 0;   // 0x43aa1e: sub edx, [ebp-0x28]
            if (edx < var_c) {              // 0x43aa21..0x43aa26: mov ecx, [ebp-0xc]; cmp edx, ecx; jge 0x43aacd (signed)
                const var_14 = edx;         // 0x43aa2c: mov [ebp-0x14], edx
                const var_4 = var_1e;       // 0x43aa2f..0x43aa33: movsx ecx, word [ebp-0x1e]; mov [ebp-0x4], ecx
                // 0x43aa36..0x43aa47: sub ecx, [ebp-0x28]; cmp ecx, [ebp-0x4]; mov ecx, 1; jl +2; xor ecx, ecx;
                // mov [ebp-0x10], ecx (signed)
                const var_10 = (((var_4 - var_28) | 0) < var_4) ? 1 : 0;
                do {
                    let var_22: any = var_1e;    // 0x43aa4a..0x43aa4e: mov cx, word [ebp-0x1e]; mov word [ebp-0x22], cx
                    if (var_10 !== 0) {     // 0x43aa52..0x43aa56: cmp dword [ebp-0x10], 0; je 0x43aabc
                        // 0x43aa58..0x43aa64: var_1c = &+0x16; movsx edx, cx; sub edx, [ebp-0x28]; mov [ebp-0x18], edx
                        const var_18 = (var_1e - var_28) | 0;
                        do {
                            // 0x43aa67..0x43aa6c: push dword [ebp-0x24] (= x | y<<16, var_24 low, var_22 high);
                            // mov ecx, ebx; call sub_43ab00 (ret 4)
                            const ax = this.getCellObjectId(pack16(var_24, var_22));
                            if (u16(ax) !== 0xea60) {   // 0x43aa71..0x43aa75: cmp ax, 0xea60; je 0x43aa9c
                                // 0x43aa77..0x43aa7f: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+4]
                                // (sub_43ab22 reads only the low word); mov edi, eax
                                const edi = this.getObjectById(ax);
                                // 0x43aa81..0x43aa8b: mov ecx, edi; mov edx, [edi]; call [edx+0x8c]; mov esi, eax
                                esi = edi.getParentBlock();
                                if (esi) {          // 0x43aa8d..0x43aa8f: test esi, esi; je 0x43aa9c
                                    esi.removeOccupant(edi);     // 0x43aa91..0x43aa96: push edi; mov ecx, esi; call [edx+0x84]
                                }
                            }
                            // 0x43aa9c..0x43aaaa: mov ecx, [ebp-0x1c]; mov cx, word [ecx]; dec cx; push ecx;
                            // push dword [ebp-0x24]; mov ecx, ebx; call sub_43a965 (ret 8; it reads only the
                            // low word of the id slot, whose upper half is the stale pointer half of ecx)
                            this.setCellObjectId(pack16(var_24, var_22), u16(this.objectCount - 1));
                            var_22 = i16(var_22 - 1);       // 0x43aaaf: dec word [ebp-0x22]
                            // 0x43aab3..0x43aaba: movsx ecx, word [ebp-0x22]; cmp ecx, [ebp-0x18]; jg (signed)
                        } while (var_22 > var_18);
                    }
                    var_24 = i16(var_24 - 1);       // 0x43aabc: dec word [ebp-0x24]
                    // 0x43aac0..0x43aac7: movsx ecx, word [ebp-0x24]; cmp ecx, [ebp-0x14]; jg 0x43aa4a (signed)
                } while (var_24 > var_14);
            }
            // 0x43aacd..0x43aad3: push esi; mov ecx, [ebp+8]; mov edx, [ecx]; call [edx+0x13c]
            object.setParentBlock(esi);
            if (esi) {                      // 0x43aad9..0x43aadb: test esi, esi; je 0x43aaea
                esi.addOccupant(object);    // 0x43aadd..0x43aae4: push dword [ebp+8]; mov ecx, esi; call [edx+0x80]
            }
        }
        // 0x43aaea..0x43aaee: mov ax, word [ebx+0x16]; dec ax. ax-only return (_conventions.md §7a):
        // the upper eax bits are stale.
        return u16(this.objectCount - 1);
    }

    // Port of sub_43ab00 — PseudoC-result/sub_43ab00.c; ghidra fcn.0043ab00.c; disasm 0x43ab00
    // thiscall (this, s0 = packed x | y<<16), ret 4 (0x43ab1f). Reads one map cell (object id) in ax.
    /** Returns the object id stored in the map cell at packed (x,y) */
    getCellObjectId(packedPos: any): any {
        const eax = lo16s(packedPos);            // 0x43ab07: movsx eax, word [ebp+8] (x)
        const ecx = hi16s(packedPos);            // 0x43ab0b: movsx ecx, word [ebp+0xa] (y)
        // 0x43ab0f..0x43ab18: mov edx, [this+0xe]; mov ecx, [edx+4*ecx]; mov ax, word [ecx+2*eax]
        // ax-only return (_conventions.md §7a): the upper eax bits are the sign extension of x.
        return this.cellGridRows[ecx][eax];
    }

    // Port of sub_43ab50 — PseudoC-result/sub_43ab50.c; ghidra fcn.0043ab50.c; disasm 0x43ab50
    // thiscall (this, s0 = object), ret 4 (0x43abcd). Removes the object from the object table and from
    // the scheduler (WorldScheduler.md §B.3).
    /** Clears the object's table slot, detaches it from its host and removes its events */
    unregisterObject(object: any): any {
        // 0x43ab5b..0x43ab65: mov ecx, ebx; mov edx, [ebx]; call [edx+0x8]; test ax, ax; je 0x43ab7d
        if (lo16u(object.getObjectId()) !== 0) {
            // 0x43ab67..0x43ab6e: mov ecx, ebx; mov edx, [ebx]; call [edx+0x8]; and eax, 0xffff
            const eax = object.getObjectId() & 0xffff;
            this.objectTable[eax] = 0;        // 0x43ab73..0x43ab76: mov ecx, [esi+0x12]; mov dword [ecx+4*eax], 0
        }
        object.onRemovedFromWorld();              // 0x43ab7d..0x43ab81: mov ecx, ebx; mov edx, [ebx]; call [edx+0x28]
        // 0x43ab84..0x43ab8b: mov ecx, ebx; mov edx, [ebx]; call [edx+0xc]; cwde
        const eax_1 = lo16s(object.getPlacementKind());
        switch (eax_1) {
            case 1:                         // 0x43ab8c..0x43ab8f: cmp eax, 1; je 0x43abbd
                break;
            case 2: {                       // 0x43ab91..0x43ab94: cmp eax, 2; je 0x43ab9c
                object.getHostObject();     // 0x43ab9c..0x43aba0: mov ecx, ebx; mov edx, [ebx]; call [edx+0x12c]
                // 0x43aba6: push ebx (argument of the [edi]+0x84 call below; slot +0x12c takes no stack
                // argument: the first call at 0x43aba0 pushes nothing)
                // 0x43aba7..0x43abb1: mov ecx, ebx; mov edx, [ebx]; call [edx+0x12c]; mov edi, eax
                const edi = object.getHostObject();
                edi.removeOccupant(object); // 0x43abb3..0x43abb7: mov ecx, edi; mov edx, [edi]; call [edx+0x84] (pops the 0x43aba6 push)
                break;
            }
            case 0:                         // 0x43ab96..0x43ab98: test eax, eax; je 0x43abbd
                break;
            default:                        // 0x43ab9a: jmp 0x43abbd
                break;
        }
        // 0x43abbd..0x43abc6: push ebx; mov ecx, [esi+0x15a]; mov edx, [ecx]; call [edx+0x18]
        // (scheduler slot +0x18: remove every event of this target); eax = its return value
        return this.scheduler.removeEventsFor(object);
    }

    // Port of sub_43abd0 — PseudoC-result/sub_43abd0.c; ghidra fcn.0043abd0.c; disasm 0x43abd0
    // thiscall (this, s0 = time budget in ticks), ret 4 (0x43ad03). CWorld tick: dispatches due
    // scheduler events (WorldScheduler.md §M) until the GetTickCount budget or the per-tick event budget
    // (field_0x506) is exhausted.
    /** Dispatches due scheduler events until the tick time or per-tick event budget runs out */
    runSchedulerTick(timeBudget: any): any {
        let var_20: any = 1;                     // 0x43abdb: mov dword [ebp-0x20], 1
        const al = this.lastAppliedSyncPhase;         // 0x43abe2: mov al, byte [edi+0x502]
        // 0x43abe8..0x43abee: cmp al, byte [edi+0x1a6]; je 0x43ac32
        if ((al & 0xff) !== (this.syncPhase & 0xff)) {
            if ((al & 0xff) !== 0xff) {     // 0x43abf0..0x43abf2: cmp al, -1; je 0x43abff
                // 0x43abf4..0x43abfc: mov ecx, [edi+0x15a]; mov eax, [ecx]; call [eax+0x10]
                this.scheduler.advanceCursorHour();
            }
            // 0x43abff..0x43ac05: mov cl, byte [edi+0x1a6]; mov byte [edi+0x502], cl
            this.lastAppliedSyncPhase = i8(this.syncPhase);
            // 0x43ac0b..0x43ac16: mov ecx, [edi+0x15a]; mov edx, [ecx]; call [edx+0xc]; mov ebx, eax
            const ebx = this.scheduler.countPendingEventsInHour();
            // 0x43ac18..0x43ac1f: call sub_408b92; add eax, ebx; dec eax
            const eax_1 = (((getAppTicksPerSecond() + ebx) | 0) - 1) | 0;
            const ecx_1 = getAppTicksPerSecond();     // 0x43ac20..0x43ac26: push eax; call sub_408b92; mov ecx, eax; pop eax
            // 0x43ac29..0x43ac2c: cdq; idiv ecx; mov [edi+0x506], eax (signed, truncating)
            this.eventsPerTickBudget = idiv32(eax_1, ecx_1, 0x43ac2a);
        }
        // 0x43ac32..0x43ac3d: mov ecx, [edi+0x15a]; mov eax, [ecx]; call [eax+0xc]; mov [ebp-0x24], eax
        const var_24 = this.scheduler.countPendingEventsInHour();
        // 0x43ac40..0x43ac4f: [ebp-0x8] = &edi->field_0x15a; [ebp-0x4] = &edi->field_0x506 (register
        // caching of field addresses only; every use below re-reads the field)
        // [ebp-0x14], [ebp-0x10]: stack CPtr temporaries (decision X2 / X3)
        const var_14 = zeroInit({}, 'CPtr');
        const var_10 = zeroInit({}, 'CPtr');
        let eax: any = 0;
        do {
            // 0x43ac52..0x43ac5a: call sub_408b87; add eax, [ebp+8]; mov [ebp-0x1c], eax
            const var_1c = (readTickCount() + timeBudget) | 0;
            let var_18: any = 1;                 // 0x43ac5d: mov dword [ebp-0x18], 1
            G.data_48d284 = readTickCount() | 0;   // 0x43ac64..0x43ac69: call sub_408b87; mov [0x48d284], eax
            // 0x43ac6e..0x43ac76: call sub_408b87; cmp eax, [ebp-0x1c]; jl 0x43ad06 (signed)
            if ((readTickCount() | 0) < var_1c) {
                // 0x43ad06..0x43ad0f: [ebp-0xc] = &edi->field_0x166; ebx = &edi->field_0x15a
                for (;;) {
                    // 0x43ad15..0x43ad18: lea ecx, [ebp-0x14]; push ecx (argument of sub_4175e0 below;
                    // scheduler slot +0x8 takes no stack argument, _abi.json sub_416b30 / sub_416fc8)
                    // 0x43ad19..0x43ad20: mov ecx, [ebx]; mov edx, [ecx]; call [edx+0x8]; mov esi, eax
                    const esi = this.scheduler.getCurrentEvent();
                    // 0x43ad22..0x43ad24: mov ecx, esi; call sub_4175e0 (ret 4, pops the 0x43ad18 push)
                    const eax_2 = esi.getEventTime(var_14);
                    // 0x43ad29..0x43ad32: push dword [eax]; lea ecx, [ebp-0x10]; push ecx;
                    // mov ecx, [ebp-0xc]; call sub_420a90 (field_0x166 = event time)
                    this.gameTime.setValueAndCopyTo(var_10, eax_2.field_0x0);
                    const eax_3 = esi.getEventCode();  // 0x43ad37..0x43ad3e: mov ecx, esi; call sub_417600; push eax
                    const ecx_3 = esi.getEventTarget();  // 0x43ad3f..0x43ad41: mov ecx, esi; call sub_43c320
                    // 0x43ad46..0x43ad4a: mov ecx, eax; mov edx, [ecx]; call [edx+0x2c] (timer handler(code))
                    // sub_417600 sets only ax (0x41760a: mov ax, word [eax+0x10]). The upper half of the dword
                    // pushed at 0x43ad3e is the high word of the event pointer esi. Every slot +0x2c handler
                    // (_vtables.json) reads only that word, or nothing. Some read it directly; others forward it with
                    // `push dword [ebp+8]` to parents that read only the word: sub_423ee0 @0x423f26 and sub_428500
                    // @0x4286c3 -> sub_4279e7; sub_429375 @0x4293b8 -> sub_428500; sub_42a535 @0x42a777 ->
                    // sub_439620; sub_438490 @0x43852c and sub_462590 @0x4626a3 -> sub_430a58; sub_429c60 @0x429d02
                    // -> sub_414f40, which does not read it. The exception is CNetPlayerSlot sub_45ada7: it pushes
                    // the full dword (0x45adcc / 0x45ae3b) and leaves it on the stack across sub_45a8b5 (no stack
                    // param). Its vt+0x90 sub_45b170 then compares it as a dword (cmp eax, dword [ebp+0xc] @0x45b176).
                    // UNVERIFIED: if a CNetPlayerSlot is ever a timer target, the original compares the stale
                    // upper 16 bits too.
                    const eax_4 = ecx_3.onTimerEvent(eax_3);
                    var_18 = eax_4;         // 0x43ad4d..0x43ad4f: test eax, eax; mov [ebp-0x18], eax
                    if (eax_4 !== 0) {      // 0x43ad52: je 0x43ad6a
                        // 0x43ad54..0x43ad61: mov ecx, [edi+0x15a]; mov edx, [ecx]; call [edx+0x8];
                        // cmp eax, esi; jne 0x43ad6a
                        if (this.scheduler.getCurrentEvent() === esi) {
                            // 0x43ad63..0x43ad67: mov ecx, [ebx]; mov edx, [ecx]; call [edx+0x14] (delete current event)
                            this.scheduler.removeCurrentEvent();
                        }
                    }
                    // 0x43ad6a..0x43ad72: call sub_408b87; cmp eax, [ebp-0x1c]; jge 0x43ac7c (signed)
                    if ((readTickCount() | 0) >= var_1c) {
                        break;
                    }
                    // 0x43ad78..0x43ad7e: cmp dword [ebp-0x18], 1; je 0x43ad15; jmp 0x43ac7c
                    if (var_18 !== 1) {
                        break;
                    }
                }
            }
            // 0x43ac7c..0x43ac87: call sub_408b87; sub eax, [0x48d284]; add [0x48d288], eax
            G.data_48d288 = (G.data_48d288 + ((readTickCount() - G.data_48d284) | 0)) | 0;
            // 0x43ac8d..0x43aca0: call sub_408b87; mov ecx, [0x48d280]; add ecx, 0x44c; cmp eax, ecx; jle 0x43acb6 (signed)
            const eax_5 = readTickCount() | 0;
            if (eax_5 > ((G.data_48d280 + 0x44c) | 0)) {
                G.data_48d288 = 0;          // 0x43aca2: mov dword [0x48d288], 0
                G.data_48d280 = readTickCount() | 0;   // 0x43acac..0x43acb1: call sub_408b87; mov [0x48d280], eax
            }
            // 0x43acb6..0x43acc9: mov eax, [ebp-0x8]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0xc];
            // cmp eax, 1; jl 0x43accb (signed); cmp dword [ebp-0x18], 0; jne 0x43acd2
            if (((this.scheduler.countPendingEventsInHour() | 0) < 1) || var_18 === 0) {
                var_20 = 0;                 // 0x43accb: mov dword [ebp-0x20], 0
            }
            // 0x43acd2..0x43ace3: mov eax, [ebp-0x24]; push eax; mov ecx, [ebp-0x8]; mov ecx, [ecx];
            // mov edx, [ecx]; call [edx+0xc]; mov ecx, eax; pop eax; sub eax, ecx
            const ecx_6 = this.scheduler.countPendingEventsInHour();
            eax = (var_24 - ecx_6) | 0;
            // 0x43ace5..0x43acea: mov ecx, [ebp-0x4]; cmp eax, [ecx] (= field_0x506); jl 0x43acf3 (signed)
            if (!(eax < (this.eventsPerTickBudget | 0))) {
                var_20 = 0;                 // 0x43acec: mov dword [ebp-0x20], 0
            }
        } while (var_20 !== 0);             // 0x43acf3..0x43acf7: cmp dword [ebp-0x20], 0; jne 0x43ac52
        return eax;                         // eax = the difference computed at 0x43ace3 (unchanged to 0x43ad03)
    }

    // Port of sub_43ae61 — PseudoC-result/sub_43ae61.c; ghidra fcn.0043ae61.c; disasm 0x43ae61
    // thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43ae81). Appends the object to list k.
    /** Appends the object to per-category object list listIndex */
    addToCategoryList(object: any, listIndex: any): any {
        // 0x43ae68..0x43ae6b: push dword [ebp+8]; push 8
        // 0x43ae6d..0x43ae76: mov eax, [ebp+0xc]; imul ecx, eax, 0x14; add ecx, [ebp-0x4]; add ecx, 0x1a
        const ecx = this.categoryLists[listIndex];
        // 0x43ae79..0x43ae7b: mov eax, [ecx]; call [eax+0x4] (CObList insert, mode 8 = append)
        return ecx.insert(8, object);
    }

    // Port of sub_43ae84 — PseudoC-result/sub_43ae84.c; ghidra fcn.0043ae84.c; disasm 0x43ae84
    // thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43aeed). Removes the object from list k.
    /** Finds and removes the object from per-category object list listIndex */
    removeFromCategoryList(object: any, listIndex: any): any {
        // 0x43ae93..0x43aea5: push 0; push 4; mov ecx, [ebp+0xc]; imul ecx, ecx, 0x14; add ecx, [ebp-0xc];
        // add ecx, 0x1a; mov edx, [ecx]; mov [ebp-0x4], ecx
        const var_4 = this.categoryLists[listIndex];
        let ebx: any = var_4.seek(4, 0);   // 0x43aea8..0x43aeaa: call [edx]; mov ebx, eax (op 4: first)
        if (ebx !== object && ebx !== 0) {     // 0x43aeac..0x43aeb2: cmp ebx, esi; je 0x43aed2; test ebx, ebx; je 0x43aed2
            const edi = var_4;              // 0x43aeb4: mov edi, [ebp-0x4]
            const var_8 = var_4;            // 0x43aeb7..0x43aeba: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
            do {
                // 0x43aebd..0x43aec8: push 0; push 5; mov ecx, [ebp-0x8]; mov edx, [edi]; call [edx]; mov ebx, eax (op 5: next)
                ebx = edi.seek(5, 0);  // ecx = var_8 = edi (same CObList)
                // 0x43aeca..0x43aed0: cmp ebx, esi; je 0x43aed2; test ebx, ebx; jne 0x43aebd
            } while (ebx !== object && ebx !== 0);
        }
        if (ebx !== 0) {                    // 0x43aed2..0x43aed4: test ebx, ebx; je 0x43aee7
            // 0x43aed6..0x43aedf: mov eax, [ebp+0xc]; imul ecx, eax, 0x14; add ecx, [ebp-0xc]; add ecx, 0x1a
            const ecx = this.categoryLists[listIndex];
            return ecx.removeCurrent();    // 0x43aee2..0x43aee4: mov eax, [ecx]; call [eax+0xc] (remove cursor)
        }
        return ebx;                         // eax = ebx = 0 (0x43aeaa / 0x43aec8: mov ebx, eax)
    }

    // Port of sub_43aef0 — PseudoC-result/sub_43aef0.c; ghidra fcn.0043aef0.c; disasm 0x43aef0
    // thiscall (this, s0 = list index k), ret 4 (0x43af06). Returns &this->field_0x1a[k] (a CObList).
    /** Returns the per-category object list at listIndex (+0x1a) */
    getCategoryList(listIndex: any): any {
        // 0x43aef7..0x43af00: mov eax, [ebp+8]; imul eax, eax, 0x14; add eax, [ebp-0x4]; add eax, 0x1a
        // (pointer to offset 0 of the element struct = the element object, _conventions.md §12b)
        return this.categoryLists[listIndex];
    }

    // Port of sub_43af10 — PseudoC-result/sub_43af10.c; ghidra fcn.0043af10.c; disasm 0x43af10
    // thiscall (this, s0 = target, s1 = code, s2 = time), ret 0xc (0x43af31). Schedules an event.
    /** Schedules a timer event with code for target at the given game time */
    scheduleEvent(target: any, eventCode: any, time: any): any {
        // 0x43af17..0x43af2b: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; mov eax, [ebp-0x4];
        // mov ecx, [eax+0x15a]; mov eax, [ecx]; call [eax+0x1c]
        return this.scheduler.scheduleEvent(target, eventCode, time);
    }

    // Port of sub_43af34 — PseudoC-result/sub_43af34.c; ghidra fcn.0043af34.c; disasm 0x43af34
    // thiscall (this, s0 = callback VA, s1 = callback context), ret 8 (0x43af53).
    /** Stores the notification callback code pointer and its context */
    setNotifyCallback(callbackAddr: any, context: any): any {
        this.notifyCallback = callbackAddr;             // 0x43af3b..0x43af41: mov eax, [ebp+8]; mov [ecx+0x17a], eax (code pointer VA)
        this.notifyContext = context;             // 0x43af47..0x43af4a: mov eax, [ebp+0xc]; mov [ecx+0x17e], eax
        return context;                        // eax = s1 (0x43af47)
    }

    // Port of sub_43b000 — PseudoC-result/sub_43b000.c; ghidra fcn.0043b000.c; disasm 0x43b000
    // thiscall (this, s0 = kind (read as word), s1), ret 8 (0x43b184). Picks a random name string (image
    // char* table entry) for kind 1..6 that is not yet used in the matching CWorld list; at most 5 picks
    // (the 5th pick is returned untested). Returns the string VA (0 for a kind outside 1..6).
    /** Picks a random name of kind 1..6 not already used by owner's objects (max 5 tries) */
    pickUniqueRandomName(nameKind: any, owner: any): any {
        let esi: any = 0;                        // 0x43b00a: xor esi, esi
        let di: any = 5;                         // 0x43b00c: mov edi, 5
        const ebx = (lo16s(nameKind) - 1) | 0;  // 0x43b011..0x43b015: movsx ebx, word [ebp+8]; sub ebx, 1
        // 0x43b018..0x43b01a: cmp ebx, edi; ja 0x43b17c (unsigned)
        if (!ugt(ebx, 5)) {
            // 0x43b020: jmp dword [4*ebx + 0x48d294] (jump table, 6 entries, _globals.md: 43b027 43b064
            // 43b0a1 43b0de 43b117 43b14c)
            switch (ro_u32(0x48d294 + Math.imul(ebx, 4))) {
                case 0x43b027:
                    for (;;) {
                        // 0x43b027..0x43b034: call sub_46afb4 (rand); mov ecx, 0xc6; cdq; idiv ecx;
                        // mov esi, [4*edx + 0x48c590] (image char* table)
                        esi = ro_u32(0x48c590 + Math.imul((rand() % 0xc6) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b03b: dec di
                        if (di === 0) break;        // 0x43b03d: je 0x43b17c
                        // 0x43b043..0x43b04c: push [ebp+0xc]; push esi; push 1; mov ecx, [ebp-0x4];
                        // call sub_43aef0 (ret 4, pops the 1); 0x43b051..0x43b057: push eax; call sub_43afa5; add esp, 0xc
                        const eax = this.getCategoryList(1).containsNamedObjectOfOwner(esi, owner);
                        if (eax === 0) break;       // 0x43b05a..0x43b05c: test eax, eax; je 0x43b17c
                    }                               // 0x43b062: jmp 0x43b027
                    break;
                case 0x43b064:
                    for (;;) {
                        // 0x43b064..0x43b071: rand(); mov ecx, 8; cdq; idiv ecx; mov esi, [4*edx + 0x48c95c]
                        esi = ro_u32(0x48c95c + Math.imul((rand() % 8) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b078: dec di
                        if (di === 0) break;        // 0x43b07a: je 0x43b17c
                        // 0x43b080..0x43b094: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                        // call sub_43afa5; add esp, 0xc
                        const eax = this.getCategoryList(0).containsNamedObjectOfOwner(esi, owner);
                        if (eax === 0) break;       // 0x43b097..0x43b099: test eax, eax; je 0x43b17c
                    }                               // 0x43b09f: jmp 0x43b064
                    break;
                case 0x43b0a1:
                    for (;;) {
                        // 0x43b0a1..0x43b0ae: rand(); mov ecx, 0xa; cdq; idiv ecx; mov esi, [4*edx + 0x48c9f0]
                        esi = ro_u32(0x48c9f0 + Math.imul((rand() % 0xa) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b0b5: dec di
                        if (di === 0) break;        // 0x43b0b7: je 0x43b17c
                        // 0x43b0bd..0x43b0d1: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                        // call sub_43afa5; add esp, 0xc
                        const eax = this.getCategoryList(0).containsNamedObjectOfOwner(esi, owner);
                        if (eax === 0) break;       // 0x43b0d4..0x43b0d6: test eax, eax; je 0x43b17c
                    }                               // 0x43b0dc: jmp 0x43b0a1
                    break;
                case 0x43b0de:
                    for (;;) {
                        // 0x43b0de..0x43b0eb: rand(); mov ecx, 0x1c; cdq; idiv ecx; mov esi, [4*edx + 0x48cb68]
                        esi = ro_u32(0x48cb68 + Math.imul((rand() % 0x1c) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b0f2: dec di
                        if (di === 0) break;        // 0x43b0f4: je 0x43b17c
                        // 0x43b0fa..0x43b10e: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                        // call sub_43afa5; add esp, 0xc
                        const eax = this.getCategoryList(0).containsNamedObjectOfOwner(esi, owner);
                        if (eax === 0) break;       // 0x43b111..0x43b113: test eax, eax; je 0x43b17c
                    }                               // 0x43b115: jmp 0x43b0de
                    break;
                case 0x43b117:
                    for (;;) {
                        // 0x43b117..0x43b124: rand(); mov ecx, 0x10; cdq; idiv ecx; mov esi, [4*edx + 0x48cc84]
                        esi = ro_u32(0x48cc84 + Math.imul((rand() % 0x10) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b12b: dec di
                        if (di === 0) break;        // 0x43b12d: je 0x43b17c
                        // 0x43b12f..0x43b143: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                        // call sub_43afa5; add esp, 0xc
                        const eax = this.getCategoryList(0).containsNamedObjectOfOwner(esi, owner);
                        if (eax === 0) break;       // 0x43b146..0x43b148: test eax, eax; je 0x43b17c
                    }                               // 0x43b14a: jmp 0x43b117
                    break;
                case 0x43b14c:
                    for (;;) {
                        // 0x43b14c..0x43b159: rand(); mov ecx, 5; cdq; idiv ecx; mov esi, [4*edx + 0x48c8ec]
                        esi = ro_u32(0x48c8ec + Math.imul((rand() % 5) | 0, 4));
                        di = (di - 1) & 0xffff;     // 0x43b160: dec di
                        if (di === 0) break;        // 0x43b162: je 0x43b17c
                        // 0x43b164..0x43b175: push esi; push 2; mov ecx, [ebp-0x4]; call sub_43aef0 (pops the 2);
                        // push eax; call sub_43af56; add esp, 8
                        const eax = this.getCategoryList(2).containsTypeName(esi);
                        if (eax === 0) break;       // 0x43b178..0x43b17a: test eax, eax; jne 0x43b14c (falls to 0x43b17c)
                    }
                    break;
            }
        }
        return esi;                         // 0x43b17c: mov eax, esi
    }

    // Port of sub_43b1d8 — PseudoC-result/sub_43b1d8.c; ghidra fcn.0043b1d8.c; disasm 0x43b1d8
    // thiscall (this), ret (0x43b20a). Sets ready flag A (+0x19a); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag A; notifies callback(0,0x400) when all three ready flags are set */
    markEpisodeLoaded(): any {
        this.isEpisodeLoaded = 1;                // 0x43b1de: mov dword [ebx+0x19a], 1
        // 0x43b1e8..0x43b1f8: cmp dword [ebx+0x19e], 0; je 0x43b208; cmp dword [ebx+0x1a2], 0; je 0x43b208
        if (this.isLocalPlayerJoined !== 0 && this.isMapLoaded !== 0) {
            // 0x43b1fa..0x43b203: push 0x400; push 0; mov ecx, ebx; call sub_43b271
            this.invokeNotifyCallback(0, 0x400);
        }
        // eax not set: original returns caller's stale eax (_abi.json returns "none"; on the call path
        // eax is sub_43b271's return value)
        return;
    }

    // Port of sub_43b210 — PseudoC-result/sub_43b210.c; ghidra fcn.0043b210.c; disasm 0x43b210
    // thiscall (this), ret (0x43b247). Sets ready flag C (+0x1a2); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag C; notifies callback(0,0x400) when all three ready flags are set */
    markMapLoaded(): any {
        let eax: any = 1;                        // 0x43b216: mov eax, 1
        this.isMapLoaded = eax;              // 0x43b21b: mov [ebx+0x1a2], eax
        // 0x43b221..0x43b235: cmp dword [ebx+0x19a], 0; je; cmp dword [ebx+0x19e], 0; je; test eax, eax; je 0x43b245
        if (this.isEpisodeLoaded !== 0 && this.isLocalPlayerJoined !== 0 && eax !== 0) {
            // 0x43b237..0x43b240: push 0x400; push 0; mov ecx, ebx; call sub_43b271
            eax = this.invokeNotifyCallback(0, 0x400);
        }
        return eax;                         // eax = 1 (0x43b216) or sub_43b271's return
    }

    // Port of sub_43b248 — PseudoC-result/sub_43b248.c; ghidra fcn.0043b248.c; disasm 0x43b248
    // thiscall (this), ret (0x43b270). Returns (field_0x19e && field_0x19a) ? 1 : 0.
    /** Returns 1 if ready flags A and B are both set, else 0 */
    isEpisodeLoadedAndJoined(): any {
        // 0x43b252..0x43b262: cmp dword [eax+0x19e], 0; je 0x43b264; cmp dword [eax+0x19a], 0; jne 0x43b268
        if (this.isLocalPlayerJoined !== 0 && this.isEpisodeLoaded !== 0) {
            return 1;                       // 0x43b268: mov eax, 1
        }
        return 0;                           // 0x43b264: xor eax, eax
    }

    // Port of sub_43b271 — PseudoC-result/sub_43b271.c; ghidra fcn.0043b271.c; disasm 0x43b271
    // thiscall (this, s0, s1), ret 8 (0x43b294). Calls the notification callback fn(ctx, s0, s1) if set.
    /** Calls the notification callback fn(context, param, code) if one is set */
    invokeNotifyCallback(param: any, eventCode: any): any {
        let eax: any = this.notifyCallback;          // 0x43b277: mov eax, [ebx+0x17a]
        if (eax !== 0) {                    // 0x43b27d..0x43b27f: test eax, eax; je 0x43b292
            // 0x43b281..0x43b28f: push [ebp+0xc]; push [ebp+8]; push [ebx+0x17e]; call eax; add esp, 0xc
            // (cdecl code pointer, values stored: 0x4192f5 / 0x419310, WorldScheduler.md §A +0x17a)
            eax = callAddr(eax, this.notifyContext, param, eventCode);
        }
        return eax;                         // eax = 0 or the callback's return value
    }

    // Port of sub_43b297 — PseudoC-result/sub_43b297.c; ghidra fcn.0043b297.c; disasm 0x43b297
    // thiscall (this, s0 = command object), ret 4 (0x43b33b). Issues a command: forwards it to the output
    // channel (+0x4ce) when field_0x186 is set, otherwise executes it now or schedules it for the next
    // whole hour (code 1).
    /** Relays the command to the output channel or executes it now / schedules it next hour */
    issueCommand(command: any): any {
        let esi: any = this;                     // 0x43b29f: mov esi, ecx
        // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
        const var_8 = zeroInit({}, 'CPtr');
        const var_4 = zeroInit({}, 'CPtr');
        if (esi.field_0x186 !== 0) {        // 0x43b2a4..0x43b2ab: cmp dword [esi+0x186], 0; je 0x43b2d2
            command.onBeforeIssue();          // 0x43b2ad..0x43b2b1: mov ecx, ebx; mov edx, [ebx]; call [edx+0x60]
            // 0x43b2b4..0x43b2bb: push ebx; push [esi+0x4ce]; call sub_415044 (cdecl; popped at 0x43b2cd)
            esi.field_0x4ce.writeCommand(command);
            command.onAfterIssue();          // 0x43b2c0..0x43b2c4: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]
            // 0x43b2c7..0x43b2cd: push ebx; call sub_46af0c (operator delete); add esp, 0xc
            // eax = operator delete's eax (crt.js: the original leaves p - 4; no caller reads it)
            return crtOperatorDelete(command);
        }
        command.setWorld(esi);         // 0x43b2d2..0x43b2d7: push esi; mov ecx, ebx; mov edx, [ebx]; call [edx+0x20]
        command.onBeforeIssue();              // 0x43b2da..0x43b2de: mov ecx, ebx; mov edx, [ebx]; call [edx+0x60]
        // 0x43b2e1..0x43b2ea: mov ecx, ebx; mov edx, [ebx]; call [edx+0x64]; test eax, eax; je 0x43b30d
        if (command.executesImmediately() !== 0) {
            // 0x43b2ec..0x43b2f5: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx+0x2c]; mov esi, eax
            esi = command.onTimerEvent(1);
            // 0x43b2f7..0x43b2fb: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]. Slot +0x68 returns "none"
            // for every CCommand/CControl class (_abi.json), so eax keeps slot +0x2c's value (= esi).
            command.onAfterIssue();
            if (esi !== 0) {                // 0x43b2fe..0x43b300: test esi, esi; je 0x43b336
                // 0x43b302..0x43b308: push ebx; call sub_46af0c (operator delete); add esp, 4
                return crtOperatorDelete(command);     // eax = operator delete's eax (see above)
            }
            return esi;                     // eax = slot +0x2c's return value (0), untouched by slot +0x68
        }
        // 0x43b30d..0x43b317: lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x8]; push ecx; mov ecx, esi;
        // call sub_43c150 (ret 4, pops &var_8; *var_8 = current game time)
        const eax_1 = esi.copyGameTimeTo(var_8);
        // 0x43b31c..0x43b31e: mov ecx, eax; call sub_429870 (ret 4, pops the &var_4 pushed at 0x43b310;
        // *var_4 = next whole hour)
        const eax_2 = eax_1.roundUpToNextPeriod(var_4);
        // 0x43b323..0x43b32a: push dword [eax]; push 1; push ebx; mov ecx, esi; call sub_43af10
        const eax_3 = esi.scheduleEvent(command, 1, eax_2.field_0x0);
        // 0x43b32f..0x43b333: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]. Slot +0x68 returns "none"
        // for every CCommand/CControl class (_abi.json), so eax keeps sub_43af10's return value.
        command.onAfterIssue();
        return eax_3;
    }

    // Port of sub_43b340 — PseudoC-result/sub_43b340.c; ghidra fcn.0043b340.c; disasm 0x43b340
    // thiscall (this), ret (0x43b353). Returns dword +0x16e.
    /** Returns the game-over/result flag (+0x16e) */
    isGameOver(): any {
        return this.gameOverFlag;             // 0x43b34a: mov eax, [eax+0x16e]
    }

    // Port of sub_43b354 — PseudoC-result/sub_43b354.c; ghidra fcn.0043b354.c; disasm 0x43b354
    // thiscall (this), ret (0x43b3d8 / 0x43b3e0). When field_0x186 is set, reads one command from the input
    // channel (+0x4d2) and executes or schedules it. Returns 1 if a command was read, else 0.
    /** Reads one command from the input channel and executes or schedules it; 1 if read */
    receiveRelayedCommand(): any {
        // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
        const var_8 = zeroInit({}, 'CPtr');
        const var_4 = zeroInit({}, 'CPtr');
        if (this.isRelayMode === 0) {        // 0x43b35e..0x43b365: cmp dword [ebx+0x186], 0; je 0x43b3d9
            return 0;                       // 0x43b3d9: xor eax, eax
        }
        let esi: any = 0;                        // 0x43b367: xor esi, esi
        const var_c = localRef(esi);        // 0x43b369: mov [ebp-0xc], esi (CCommand* out-param)
        // 0x43b36c..0x43b37b: lea ecx, [ebp-0xc]; push ecx; push [ebx+0x4d2]; call sub_414fd0; add esp, 8
        this.commandInput.readCommand(var_c);
        if (var_c.get() !== esi) {          // 0x43b37e..0x43b381: cmp [ebp-0xc], esi; je 0x43b3d1
            esi = 1;                        // 0x43b383: mov esi, 1
            let ecx: any = var_c.get();          // 0x43b388: mov ecx, [ebp-0xc]
            // 0x43b38b..0x43b392: mov edx, [ecx]; call [edx+0x64]; test eax, eax; je 0x43b3ae
            if (ecx.executesImmediately() !== 0) {
                ecx = var_c.get();          // 0x43b395: mov ecx, [ebp-0xc]
                // 0x43b394..0x43b39f: push esi; mov eax, [ecx]; call [eax+0x2c]; test eax, eax; je 0x43b3d1
                if (ecx.onTimerEvent(esi) !== 0) {
                    // 0x43b3a1..0x43b3a9: push [ebp-0xc]; call sub_46af0c (operator delete); add esp, 4
                    crtOperatorDelete(var_c.get());
                }
            } else {
                // 0x43b3ae..0x43b3b8: lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x8]; push ecx; mov ecx, ebx;
                // call sub_43c150 (ret 4, pops &var_8)
                const eax_1 = this.copyGameTimeTo(var_8);
                // 0x43b3bd..0x43b3bf: mov ecx, eax; call sub_429870 (ret 4, pops the &var_4 pushed at 0x43b3b1)
                const eax_2 = eax_1.roundUpToNextPeriod(var_4);
                // 0x43b3c4..0x43b3cc: push dword [eax]; push esi; push [ebp-0xc]; mov ecx, ebx; call sub_43af10
                this.scheduleEvent(var_c.get(), esi, eax_2.field_0x0);
            }
        }
        return esi;                         // 0x43b3d1: mov eax, esi
    }

    // Port of sub_43b3e1 — PseudoC-result/sub_43b3e1.c; ghidra fcn.0043b3e1.c; disasm 0x43b3e1
    // thiscall (this, s0 (never read), s1 = phase (read as byte)), ret 8 (0x43b459).
    /** Counts a player ack of phase; when all acked and ready, issues next-phase command */
    acknowledgeSyncPhase(unused1: any, phase: any): any {
        // 0x43b3e9..0x43b3f0: cmp dword [ebx+0x182], 0; je 0x43b454
        if (this.isHost !== 0) {
            // 0x43b3f2..0x43b3fb: mov al, byte [ebx+0x1a6]; cmp al, byte [ebp+0xc]; jne 0x43b454
            if ((this.syncPhase & 0xff) === (phase & 0xff)) {
                this.phaseAckCount = i16(this.phaseAckCount + 1);     // 0x43b3fd: inc word [ebx+0x18e]
                // 0x43b404..0x43b412: mov ax, word [ebx+0x18e]; cmp ax, word [ebx+0x18c]; jne 0x43b454
                if (u16(this.phaseAckCount) === u16(this.playerCount)) {
                    if (this.isLocalTurnDone !== 0) {    // 0x43b414..0x43b41b: cmp dword [ebx+0x192], 0; je 0x43b454
                        // 0x43b41d..0x43b42d: movsx eax, byte [ebx+0x1a6]; inc eax; mov ecx, 0x80; cdq; idiv ecx;
                        // mov byte [ebp-0x4], dl (signed remainder)
                        // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b3e4); sub_4047e2
                        // reads only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
                        const var_4 = i8(((i8(this.syncPhase) + 1) | 0) % 0x80);
                        // 0x43b430..0x43b43a: push 0x14; call operator new; add esp, 4; mov esi, eax
                        let esi: any = zeroInit(crtOperatorNew(0x14), 'CControl_Id05');  // decision X2 (ctor sub_4047e2 = CControl_Id05)
                        if (esi) {                  // 0x43b43c..0x43b43e: test esi, esi; je 0x43b44c
                            // 0x43b440..0x43b44a: push [ebp-0x4]; mov ecx, esi; call sub_4047e2; mov esi, eax
                            esi = esi.initControlId05(var_4);
                        }
                        this.issueCommand(esi);       // 0x43b44c..0x43b44f: push esi; mov ecx, ebx; call sub_43b297
                    }
                }
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Port of sub_43b460 — PseudoC-result/sub_43b460.c; ghidra fcn.0043b460.c; disasm 0x43b460
    // thiscall (this, s0 = phase (read as byte)), ret 4 (0x43b48d). al-only return.
    /** If turnIndex differs from the current sync turn (+0x1a6), adopts it and resets ack count/ready flag. */
    beginLockstepTurn(turnIndex: any): any {
        let al: any = this.syncPhase;           // 0x43b465: mov al, byte [edx+0x1a6]
        // 0x43b46b..0x43b46e: cmp al, byte [ebp+8]; je 0x43b48c
        if ((al & 0xff) !== (turnIndex & 0xff)) {
            al = i8(turnIndex);                  // 0x43b470: mov al, byte [ebp+8]
            this.syncPhase = al;           // 0x43b473: mov byte [edx+0x1a6], al
            this.phaseAckCount = 0;            // 0x43b479: mov word [edx+0x18e], 0
            this.isLocalTurnDone = 0;            // 0x43b482: mov dword [edx+0x192], 0
        }
        // al-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
        return al;
    }

    // Port of sub_43b490 — PseudoC-result/sub_43b490.c; ghidra fcn.0043b490.c; disasm 0x43b490
    // thiscall (this), ret (0x43b4fc).
    /** In net mode sets local-ready; if all players acked, issues CControl_Id05 with the next turn index. */
    markLocalTurnDoneAndBroadcastNext(): any {
        // 0x43b498..0x43b49f: cmp dword [ebx+0x182], 0; je 0x43b4f7
        if (this.isHost !== 0) {
            const eax: number = 1;          // 0x43b4a1: mov eax, 1
            this.isLocalTurnDone = eax;          // 0x43b4a6: mov [ebx+0x192], eax
            // 0x43b4ac..0x43b4be: mov cx, word [ebx+0x18e]; cmp cx, word [ebx+0x18c]; jne 0x43b4f7;
            // test eax, eax; je 0x43b4f7
            if (u16(this.phaseAckCount) === u16(this.playerCount) && eax !== 0) {
                // 0x43b4c0..0x43b4d0: movsx eax, byte [ebx+0x1a6]; inc eax; mov ecx, 0x80; cdq; idiv ecx;
                // mov byte [ebp-0x4], dl (signed remainder)
                // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b493); sub_4047e2 reads
                // only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
                const var_4 = i8(((i8(this.syncPhase) + 1) | 0) % 0x80);
                // 0x43b4d3..0x43b4dd: push 0x14; call operator new; add esp, 4; mov esi, eax
                let esi: any = zeroInit(crtOperatorNew(0x14), 'CControl_Id05');  // decision X2 (ctor sub_4047e2 = CControl_Id05)
                if (esi) {                  // 0x43b4df..0x43b4e1: test esi, esi; je 0x43b4ef
                    // 0x43b4e3..0x43b4ed: push [ebp-0x4]; mov ecx, esi; call sub_4047e2; mov esi, eax
                    esi = esi.initControlId05(var_4);
                }
                this.issueCommand(esi);       // 0x43b4ef..0x43b4f2: push esi; mov ecx, ebx; call sub_43b297
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Port of sub_43b677 — PseudoC-result/sub_43b677.c; ghidra fcn.0043b677.c; disasm 0x43b677
    // thiscall (this, s0 = object), ret 4 (0x43b70e). Notifies the callback (code 0x1000), prints the
    // "object lost" message when +0x186 is set, then removes the object through sub_43b711.
    /** Notifies callback, posts defeat (local) or 'X was destroyed' message, then removes the player. */
    eliminatePlayerWithMessage(player: any): any {
        const var_100 = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43b67a: sub esp, 0x100)
        const edi = ro_i32(0x48d2c0);       // 0x43b688: mov edi, [0x48d2c0] (_globals.json 0x48d2c0: read-only, init -1)
        this.invokeNotifyCallback(player, 0x1000);       // 0x43b68e..0x43b696: push 0x1000; push ebx; mov ecx, esi; call sub_43b271 (ret 8)
        if (this.isRelayMode !== 0) {        // 0x43b69b..0x43b6a2: cmp dword [esi+0x186], 0; je 0x43b700
            // 0x43b6a4..0x43b6ad: mov ecx, esi; call sub_43c184; cmp eax, ebx; jne 0x43b6cb
            if (this.getLocalPlayer() === player) {
                // 0x43b6af..0x43b6b8: push 1; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/1)
                // 0x43b6bd..0x43b6c6: push eax; push edi; push 2; call sub_408a70; add esp, 0xc (3 slots)
                postGameMessage(2, edi, G.data_4a0cc0.getString(0x13, 1));
            } else {
                // 0x43b6cb..0x43b6cf: mov ecx, ebx; mov edx, [ebx]; call [edx+0x74]; 0x43b6d2: push eax
                const eax_name = player.getName();
                // 0x43b6d3..0x43b6dc: push 2; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/2)
                const eax_fmt = G.data_4a0cc0.getString(0x13, 2);
                // 0x43b6e1..0x43b6e9: push eax; lea ecx, [ebp-0x100]; push ecx; call sub_46956c (sprintf).
                // Stack-sharing (_abi.md §8): the name pushed at 0x43b6d2 survived sub_467000 and is sprintf's 3rd slot.
                sprintf(var_100, eax_fmt, eax_name);
                // 0x43b6ee..0x43b6fd: lea ecx, [ebp-0x100]; push ecx; push edi; push 5; call sub_408a70;
                // add esp, 0x18 (sprintf's 3 + sub_408a70's 3 slots)
                postGameMessage(5, edi, var_100);
            }
        }
        // 0x43b700..0x43b703: push ebx; mov ecx, esi; call sub_43b711 (ret 4); eax not written afterwards
        return this.removePlayerAndCheckVictory(player);
    }

    // Port of sub_43b711 — PseudoC-result/sub_43b711.c; ghidra fcn.0043b711.c; disasm 0x43b711
    // thiscall (this, s0 = object), ret 4 (0x43b825). Removes the object from the world; when +0x186 is set
    // it then checks the remaining entries of list 2 (game-over tests, messages 0x13/3 and 0x13/4).
    /** Removes the player; if <2 alive or all survivors allied, posts victory text and clears callbacks. */
    removePlayerAndCheckVictory(player: any): any {
        const var_14 = ro_i32(0x48d2c4);    // 0x43b71d..0x43b722: mov eax, [0x48d2c4]; mov [ebp-0x14], eax (read-only, init -1)
        const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr temporary (decision X2 / X3)
        this.unregisterObject(player);           // 0x43b725..0x43b72b: push dword [ebp+8]; mov ecx, [ebp-0x18]; call sub_43ab50 (ret 4)
        // 0x43b730..0x43b73a: mov eax, [ebp-0x18]; cmp dword [eax+0x186], 0; je 0x43b81f
        if (this.isRelayMode === 0) {
            return this;                  // 0x43b81f: eax = [ebp-0x18] (loaded at 0x43b730)
        }
        let si: any = 0;                         // 0x43b740: xor esi, esi (16-bit counter in si)
        // 0x43b742..0x43b749: push esi (0); push 4; push 2; mov ecx, eax; call sub_43aef0 (ret 4: pops only the 2).
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
        const edi = this.getCategoryList(2);  // 0x43b74e: mov edi, eax
        let ebx: any = edi.seek(4, 0);   // 0x43b750..0x43b756: mov ecx, edi; mov edx, [edi]; call [edx]; mov ebx, eax
        if (ebx !== 0) {                    // 0x43b758..0x43b75a: test ebx, ebx; jne 0x43b828
            do {
                // 0x43b828..0x43b833: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b835; inc si
                if (ebx.isAlive() !== 0) {
                    si = u16(si + 1);
                }
                ebx = edi.seek(5, 0);   // 0x43b835..0x43b83f: push 0; push 5; mov ecx, edi; call [edx]; mov ebx, eax
            } while (ebx !== 0);            // 0x43b841..0x43b843: test ebx, ebx; jne 0x43b828; 0x43b845: jmp 0x43b760
        }
        // 0x43b760..0x43b764: cmp si, 2; jb 0x43b84a (unsigned)
        if (u16(si) < 2) {
            // 0x43b84a..0x43b85a: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov edx, [ecx]; call [edx+0x54];
            // test eax, eax; je 0x43b808
            if (this.localPlayer.isAlive() !== 0) {
                // 0x43b85c..0x43b867: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov edx, [ecx]; call [edx+0x88]
                const eax_88 = this.localPlayer.getPlayerNumber();
                // 0x43b86d..0x43b879: push eax; call sub_408ca0; add esp, 4; test ax, ax; je 0x43b8a3
                let print: any = 1;
                if (lo16u(isNetPlayerStatusNegative(eax_88)) !== 0) {
                    // 0x43b87b..0x43b889: lea eax, [ebp-0x10]; push eax; mov ecx, [ebp-0x18]; call sub_43c150 (ret 4);
                    // mov ecx, eax; call sub_403430; 0x43b88e: push eax
                    const eax_t = this.copyGameTimeTo(var_10).getValue();
                    // 0x43b88f..0x43b894: call sub_416790; imul ecx, eax, 0x384
                    const ecx_t = Math.imul(getBaseTimeInterval(), 0x384);
                    // 0x43b89a..0x43b89d: pop eax; cmp eax, ecx; je 0x43b808
                    if ((eax_t | 0) === (ecx_t | 0)) {
                        print = 0;
                    }
                }
                if (print) {
                    // 0x43b8a3..0x43b8ac: push 3; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/3)
                    // 0x43b8b1..0x43b8bc: push eax; push dword [ebp-0x14]; push 3; call sub_408a70; add esp, 0xc
                    postGameMessage(3, var_14, G.data_4a0cc0.getString(0x13, 3));
                }                           // 0x43b8bf: jmp 0x43b808
            }
            // 0x43b808..0x43b815: mov eax, [ebp-0x18]; mov dword [eax+0x16e], 0; mov dword [eax+0x17a], 0
            this.gameOverFlag = 0;
            this.notifyCallback = 0;
            return this;                  // eax = [ebp-0x18] (0x43b808)
        }
        // 0x43b76a..0x43b774: mov eax, [ebp-0x18]; cmp dword [eax+0x4ea], 0; je 0x43b81f
        if (this.isAlliedVictory === 0) {
            return this;                  // eax = [ebp-0x18] (0x43b76a)
        }
        si = 0;                             // 0x43b77a: xor esi, esi
        let var_c: any = 0;                      // 0x43b77c: mov [ebp-0xc], esi
        let var_8: any = 1;                      // 0x43b77f: mov dword [ebp-0x8], 1
        let var_4: any = 0;                      // word [ebp-0x4]
        for (;;) {
            // 0x43b786
            var_4 = 0;                      // 0x43b786..0x43b788: xor ecx, ecx; mov word [ebp-0x4], cx
            ebx = edi.seek(4, 0);   // 0x43b78c..0x43b795: push ecx (0); push 4; mov ecx, edi; call [edx]; mov ebx, eax
            if (ebx !== 0) {                // 0x43b797..0x43b799: test ebx, ebx; je 0x43b7b3
                // 0x43b79b..0x43b79e: test si, si; jg 0x43b8c4 (signed);
                // 0x43b7a4..0x43b7ad: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b8c4
                if (i16(si) > 0 || ebx.isAlive() === 0) {
                    for (;;) {
                        var_4 = i16(var_4 + 1);         // 0x43b8c4: inc word [ebp-0x4]
                        ebx = edi.seek(5, 0);   // 0x43b8c8..0x43b8d2: push 0; push 5; mov ecx, edi; call [edx]; mov ebx, eax
                        if (ebx === 0) {    // 0x43b8d4..0x43b8d6: test ebx, ebx; je 0x43b7b3
                            break;
                        }
                        // 0x43b8dc..0x43b8e3: mov cx, word [ebp-0x4]; cmp cx, si; jl 0x43b8c4 (signed)
                        if (var_4 < i16(si)) {
                            continue;
                        }
                        // 0x43b8e5..0x43b8ee: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b8c4
                        if (ebx.isAlive() === 0) {
                            continue;
                        }
                        break;              // 0x43b8f0: jmp 0x43b7b3
                    }
                }
            }
            // 0x43b7b3..0x43b7b5: test ebx, ebx; jne 0x43b8f5
            if (ebx !== 0) {
                // 0x43b8f5..0x43b8ff: push 0; push 4; mov ecx, edi; call [edx]; mov esi, eax
                let esi: any = edi.seek(4, 0);
                // 0x43b901..0x43b903: test esi, esi; je 0x43b7c2
                while (esi !== 0) {
                    // 0x43b909..0x43b912: mov ecx, esi; call [edx+0x54]; test eax, eax; je 0x43b93f
                    if (esi.isAlive() !== 0) {
                        // 0x43b914..0x43b926: push ebx; mov ecx, esi; call [edx+0xe0]; mov ecx, 1; cmp eax, ecx; je 0x43b93c
                        if ((esi.getRelation(ebx) | 0) === 1) {
                            var_c = 1;      // 0x43b93c: mov [ebp-0xc], ecx (1)
                        // 0x43b928..0x43b93a: push esi; mov ecx, ebx; call [edx+0xe0]; mov ecx, 1; cmp eax, ecx; jne 0x43b93f
                        } else if ((ebx.getRelation(esi) | 0) === 1) {
                            var_c = 1;      // 0x43b93c: mov [ebp-0xc], ecx (1)
                        }
                    }
                    // 0x43b93f..0x43b949: push 0; push 5; mov ecx, edi; call [edx]; mov esi, eax
                    esi = edi.seek(5, 0);
                    // 0x43b94b..0x43b953: test esi, esi; je 0x43b7c2; jmp 0x43b909
                }
                // esi = eax = 0 here; only si is reloaded at 0x43b7c2 (the upper half of esi is not used)
            } else {
                var_8 = 0;                  // 0x43b7bb: mov dword [ebp-0x8], 0
            }
            // 0x43b7c2..0x43b7c6: mov si, word [ebp-0x4]; inc si
            si = i16(var_4 + 1);
            // 0x43b7c8..0x43b7d2: cmp dword [ebp-0x8], 0; je 0x43b7d4; cmp dword [ebp-0xc], 0; je 0x43b786
            if (var_8 === 0 || var_c !== 0) {
                break;
            }
        }
        // 0x43b7d4..0x43b7d8: cmp dword [ebp-0xc], 0; jne 0x43b81f
        if (var_c !== 0) {
            // var_c is only set inside the 0x43b909 loop, which exits to 0x43b7c2 with eax = 0 (the list
            // call at 0x43b947 returned 0); 0x43b7c2..0x43b7d8 do not write eax.
            return 0;
        }
        // 0x43b7da..0x43b7ea: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov eax, [ecx]; call [eax+0x54];
        // test eax, eax; je 0x43b808
        if (this.localPlayer.isAlive() !== 0) {
            // 0x43b7ec..0x43b7f5: push 4; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/4)
            // 0x43b7fa..0x43b805: push eax; push dword [ebp-0x14]; push 3; call sub_408a70; add esp, 0xc
            postGameMessage(3, var_14, G.data_4a0cc0.getString(0x13, 4));
        }
        // 0x43b808..0x43b815: mov eax, [ebp-0x18]; mov dword [eax+0x16e], 0; mov dword [eax+0x17a], 0
        this.gameOverFlag = 0;
        this.notifyCallback = 0;
        return this;                      // eax = [ebp-0x18] (0x43b808)
    }

    // Port of sub_43b955 — PseudoC-result/sub_43b955.c; ghidra fcn.0043b955.c; disasm 0x43b955
    // thiscall (this, s0 = object), ret 4 (0x43ba0e). Spiral search outward from the object's position
    // (vt+0x60, packed x | y<<16) for a cell whose object answers vt+0x158 == 1 and vt+0x130 == 0.
    // The loop has no other exit (the ring counters are int16 and wrap).
    /** Spiral search from the object's cell for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearObject(object: any): any {
        // 0x43b960..0x43b968: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
        const var_18 = object.getPosition();
        let var_10: any = 1;                     // 0x43b96b: mov word [ebp-0x10], 1
        let var_8: any = -1;                     // 0x43b971: mov word [ebp-0x8], 0xffff
        for (;;) {
            // 0x43b977..0x43b97f: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43ba27 (signed)
            if (!(var_8 > var_10)) {
                // 0x43b985..0x43b988: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax (low word: var_10 + y)
                const var_c = i16(var_10 + hi16s(var_18));
                // 0x43b98c..0x43b993: mov ax, word [ebp-0x8]; add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax (var_8 + x)
                let var_a: any = i16(var_8 + lo16s(var_18));
                // 0x43b997..0x43b99e: mov ax, word [ebp-0x8]; add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax (var_8 + y)
                const var_6 = i16(var_8 + hi16s(var_18));
                // 0x43b9a2..0x43b9a9: mov ax, word [ebp-0x10]; add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax (var_10 + x)
                const var_4 = i16(var_10 + lo16s(var_18));
                do {
                    // 0x43b9ad..0x43b9b5: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43ba19 (signed)
                    if (!(var_8 > var_10)) {
                        let di: any = var_6;     // 0x43b9b7: mov di, word [ebp-0x6]
                        do {
                            // 0x43b9bb..0x43b9c3: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                            const var_14 = pack16(var_a, di);
                            // 0x43b9c7..0x43b9d3: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43ba11
                            if (this.isCellInMapBounds(var_14) !== 0) {
                                // 0x43b9d5..0x43b9da: push dword [ebp-0x14]; mov ecx, esi; call sub_43ab00
                                // 0x43b9df..0x43b9e7: push eax; mov ecx, esi; mov edx, [esi]; call [edx+0x4]; mov ebx, eax
                                // (sub_43ab22 reads only the low word of the pushed id)
                                const ebx = this.getObjectById(this.getCellObjectId(var_14));
                                // 0x43b9e9..0x43b9f6: mov ecx, ebx; call [edx+0x158]; cmp eax, 1; jne 0x43ba11
                                // 0x43b9f8..0x43ba04: mov ecx, ebx; call [edx+0x130]; test eax, eax; jne 0x43ba11
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0) {
                                    return ebx;     // 0x43ba06: mov eax, ebx
                                }
                            }
                            di = i16(di + 1);       // 0x43ba11: inc di
                        } while (di <= var_c);      // 0x43ba13..0x43ba17: cmp di, word [ebp-0xc]; jle 0x43b9bb (signed)
                    }
                    var_a = i16(var_a + 1);         // 0x43ba19: inc word [ebp-0xa]
                    // 0x43ba1d..0x43ba25: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43b9ad (signed)
                } while (var_4 >= var_a);
            }
            var_8 = i16(var_8 - 1);         // 0x43ba27: dec word [ebp-0x8]
            var_10 = i16(var_10 + 1);       // 0x43ba2b: inc word [ebp-0x10]; 0x43ba2f: jmp 0x43b977
        }
    }

    // Port of sub_43ba34 — PseudoC-result/sub_43ba34.c; ghidra fcn.0043ba34.c; disasm 0x43ba34
    // thiscall (this, s0 = object), ret 4 (0x43bafb). Same spiral search as sub_43b955 with the extra
    // condition vt+0x170 == 0.
    /** Spiral search from the object's cell for an unoccupied, unrestricted road cell; returns it. */
    findFreeUnrestrictedRoadCellNearObject(object: any): any {
        // 0x43ba3f..0x43ba47: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
        const var_18 = object.getPosition();
        let var_10: any = 1;                     // 0x43ba4a: mov word [ebp-0x10], 1
        let var_8: any = -1;                     // 0x43ba50: mov word [ebp-0x8], 0xffff
        for (;;) {
            // 0x43ba56..0x43ba5e: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bb18 (signed)
            if (!(var_8 > var_10)) {
                const var_c = i16(var_10 + hi16s(var_18));  // 0x43ba64..0x43ba67: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax
                let var_a: any = i16(var_8 + lo16s(var_18));     // 0x43ba6b..0x43ba72: add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax
                const var_6 = i16(var_8 + hi16s(var_18));   // 0x43ba76..0x43ba7d: add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax
                const var_4 = i16(var_10 + lo16s(var_18));  // 0x43ba81..0x43ba88: add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax
                do {
                    // 0x43ba8c..0x43ba94: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bb06 (signed)
                    if (!(var_8 > var_10)) {
                        let di: any = var_6;     // 0x43ba96: mov di, word [ebp-0x6]
                        do {
                            // 0x43ba9a..0x43baa2: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                            const var_14 = pack16(var_a, di);
                            // 0x43baa6..0x43bab2: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bafe
                            if (this.isCellInMapBounds(var_14) !== 0) {
                                // 0x43bab4..0x43bac6: push dword [ebp-0x14]; call sub_43ab00; push eax; call [edx+0x4]; mov ebx, eax
                                const ebx = this.getObjectById(this.getCellObjectId(var_14));
                                // 0x43bac8..0x43bad5: call [edx+0x158]; cmp eax, 1; jne 0x43bafe
                                // 0x43bad7..0x43bae3: call [edx+0x130]; test eax, eax; jne 0x43bafe
                                // 0x43bae5..0x43baf1: call [edx+0x170]; test eax, eax; jne 0x43bafe
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                // vt+0x170 likewise runs only on CRoad (sub_420c50) / CRoad_S (sub_420c60), which take no
                                // stack arg (_abi.json stack_slots 0).
                                if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0 &&
                                    ebx.isRestrictedRoad() === 0) {
                                    return ebx;     // 0x43baf3: mov eax, ebx
                                }
                            }
                            di = i16(di + 1);       // 0x43bafe: inc di
                        } while (di <= var_c);      // 0x43bb00..0x43bb04: cmp di, word [ebp-0xc]; jle 0x43ba9a (signed)
                    }
                    var_a = i16(var_a + 1);         // 0x43bb06: inc word [ebp-0xa]
                    // 0x43bb0a..0x43bb12: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43ba8c (signed)
                } while (var_4 >= var_a);
            }
            var_8 = i16(var_8 - 1);         // 0x43bb18: dec word [ebp-0x8]
            var_10 = i16(var_10 + 1);       // 0x43bb1c: inc word [ebp-0x10]; 0x43bb20: jmp 0x43ba56
        }
    }

    // Port of sub_43bc06 — PseudoC-result/sub_43bc06.c; ghidra fcn.0043bc06.c; disasm 0x43bc06
    // thiscall (this, s0 = x (low word used), s1 = y (low word used)), ret 8 (0x43bcb4). Spiral search
    // outward from (x, y) with the sub_43b955 condition (vt+0x158 == 1, vt+0x130 == 0).
    /** Spiral search outward from (x, y) for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearXY(x: any, y: any): any {
        let var_10: any = 1;                     // 0x43bc11: mov word [ebp-0x10], 1
        let var_8: any = -1;                     // 0x43bc17: mov word [ebp-0x8], 0xffff
        for (;;) {
            // 0x43bc1d..0x43bc25: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bccd (signed)
            if (!(var_8 > var_10)) {
                const var_c = i16(var_10 + lo16s(y));    // 0x43bc2b..0x43bc2e: add eax, dword [ebp+0xc]; mov word [ebp-0xc], ax
                let var_a: any = i16(var_8 + lo16s(x));       // 0x43bc32..0x43bc39: add eax, dword [ebp+0x8]; mov word [ebp-0xa], ax
                const var_6 = i16(var_8 + lo16s(y));     // 0x43bc3d..0x43bc44: add eax, dword [ebp+0xc]; mov word [ebp-0x6], ax
                const var_4 = i16(var_10 + lo16s(x));    // 0x43bc48..0x43bc4f: add eax, dword [ebp+0x8]; mov word [ebp-0x4], ax
                do {
                    // 0x43bc53..0x43bc5b: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bcbf (signed)
                    if (!(var_8 > var_10)) {
                        let di: any = var_6;     // 0x43bc5d: mov di, word [ebp-0x6]
                        do {
                            // 0x43bc61..0x43bc69: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                            const var_14 = pack16(var_a, di);
                            // 0x43bc6d..0x43bc79: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bcb7
                            if (this.isCellInMapBounds(var_14) !== 0) {
                                // 0x43bc7b..0x43bc8d: push dword [ebp-0x14]; call sub_43ab00; push eax; call [edx+0x4]; mov ebx, eax
                                const ebx = this.getObjectById(this.getCellObjectId(var_14));
                                // 0x43bc8f..0x43bc9c: call [edx+0x158]; cmp eax, 1; jne 0x43bcb7
                                // 0x43bc9e..0x43bcaa: call [edx+0x130]; test eax, eax; jne 0x43bcb7
                                // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                                // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                                // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                                // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                                // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                                // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                                if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0) {
                                    return ebx;     // 0x43bcac: mov eax, ebx
                                }
                            }
                            di = i16(di + 1);       // 0x43bcb7: inc di
                        } while (di <= var_c);      // 0x43bcb9..0x43bcbd: cmp di, word [ebp-0xc]; jle 0x43bc61 (signed)
                    }
                    var_a = i16(var_a + 1);         // 0x43bcbf: inc word [ebp-0xa]
                    // 0x43bcc3..0x43bccb: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43bc53 (signed)
                } while (var_4 >= var_a);
            }
            var_8 = i16(var_8 - 1);         // 0x43bccd: dec word [ebp-0x8]
            var_10 = i16(var_10 + 1);       // 0x43bcd1: inc word [ebp-0x10]; 0x43bcd5: jmp 0x43bc1d
        }
    }

    // Port of sub_43bce0 — PseudoC-result/sub_43bce0.c; ghidra fcn.0043bce0.c; disasm 0x43bce0
    // thiscall (this, s0 = object), ret 4 (0x43bd7d). Fills the object's square footprint (size vt+0x64,
    // anchored at vt+0x60, extending to lower x/y) with new CEmptyLot objects, then removes the object.
    /** Fills the building's square footprint with new CEmptyLot objects, then removes the building. */
    replaceBuildingWithEmptyLots(building: any): any {
        let var_8: any = 0;                      // 0x43bcef..0x43bcf1: xor eax, eax; mov word [ebp-0x8], ax
        // 0x43bcf5..0x43bd01: mov ecx, ebx; call [edx+0x64]; xor ecx, ecx; cmp ax, cx; jle 0x43bd6e (signed)
        if (lo16s(building.getFootprintSize()) > 0) {
            do {
                let di: any = 0;                 // 0x43bd03: xor edi, edi
                // 0x43bd05..0x43bd0f: mov ecx, ebx; call [edx+0x64]; cmp ax, di; jle 0x43bd5d (signed)
                if (lo16s(building.getFootprintSize()) > di) {
                    do {
                        // 0x43bd11..0x43bd18: mov ecx, ebx; call [edx+0x60]; mov [ebp-0x4], eax
                        let var_4: any = building.getPosition();
                        // 0x43bd1b..0x43bd1f: mov cx, word [ebp-0x8]; sub word [ebp-0x4], cx
                        var_4 = setLo16(var_4, lo16s(var_4) - var_8);
                        // 0x43bd23: sub word [ebp-0x2], di
                        var_4 = setHi16(var_4, hi16s(var_4) - di);
                        // 0x43bd27..0x43bd2e: push 0x44; call operator new; add esp, 4
                        let esi: any = crtOperatorNew(0x44);
                        if (esi) {          // 0x43bd31..0x43bd35: mov esi, eax; test esi, esi; je 0x43bd46
                            zeroInit(esi, 'CEmptyLot');     // decision X2 (ctor sub_420940 = CEmptyLot)
                            // 0x43bd37..0x43bd44: push dword [ebp-0x4]; push dword [ebp-0xc]; mov ecx, esi;
                            // call sub_420940 (ret 8); mov esi, eax
                            esi = esi.initEmptyLot(this, var_4);
                        }
                        // 0x43bd46..0x43bd4a: push esi; mov ecx, [ebp-0xc]; call sub_43a990 (ret 4)
                        this.registerObject(esi);
                        di = i16(di + 1);   // 0x43bd4f: inc di
                        // 0x43bd51..0x43bd5b: mov ecx, ebx; call [edx+0x64]; cmp ax, di; jg 0x43bd11 (signed)
                    } while (lo16s(building.getFootprintSize()) > di);
                }
                var_8 = i16(var_8 + 1);     // 0x43bd5d: inc word [ebp-0x8]
                // 0x43bd61..0x43bd6c: mov ecx, ebx; call [eax+0x64]; cmp ax, word [ebp-0x8]; jg 0x43bd03 (signed)
            } while (lo16s(building.getFootprintSize()) > var_8);
        }
        // 0x43bd6e..0x43bd72: push ebx; mov ecx, [ebp-0xc]; call sub_43ab50 (ret 4); eax not written afterwards
        return this.unregisterObject(building);
    }

    // Port of sub_43bd80 — PseudoC-result/sub_43bd80.c; ghidra fcn.0043bd80.c; disasm 0x43bd80
    // thiscall (this, s0 = source of packed start positions, s1 = count (read as word)), ret 8 (0x43bdb4).
    // Copies count dwords into +0x1a8 (no bound check against its 200 entries) and stores count in +0x4c8.
    /** Copies count packed start positions into +0x1a8 and stores the count in +0x4c8. */
    setStartPositions(packedPositions: any, count: any): any {
        // 0x43bd87..0x43bd8e: movsx eax, word [ebp+0xc]; shl eax, 2; push eax
        const eax_n = i16(count) << 2;
        // 0x43bd8f..0x43bd9b: push dword [ebp+8]; mov eax, [ebp-0x4]; add eax, 0x1a8; push eax; call sub_469380
        // (memcpy, cdecl; its 0xc bytes are popped at 0x43bdae). &this->field_0x1a8 is the embedded array itself (§4).
        // UNVERIFIED: original can overflow field_0x1a8 here when count > 200 (decision X8).
        // The only caller (sub_403690 0x4036bd) passes elemPtr(CControl_Id01.field_0x754e, 0, 4), an array of 4-byte
        // {int16, int16} structs; field_0x1a8 is a Uint32Array per _layouts.json, so sub_469380 serializes the records
        // into its bytes (struct<->bytes, §12b).
        memmove(this.startPositions, packedPositions, eax_n);
        const ax = lo16s(count);             // 0x43bda0: mov ax, word [ebp+0xc]
        this.startPositionCount = ax;             // 0x43bda4..0x43bda7: mov ecx, [ebp-0x4]; mov word [ecx+0x4c8], ax
        // eax = upper half of sub_469380's return (the dst pointer) | ax; the pointer half is not representable.
        // No caller uses the result (CControl_Id01 sub_403690 0x4036bd). Returns the ax value.
        return ax;
    }

    // Port of sub_43bdb7 — PseudoC-result/sub_43bdb7.c; ghidra fcn.0043bdb7.c; disasm 0x43bdb7
    // thiscall (this, s0 = uint32* out (ref, §4)), ret 4 (0x43be80 / 0x43be98). Picks a start position
    // whose cell object has vt+0x78 == 0 (random pick when +0x4ca != 0, else the first). Returns 1 and
    // writes the packed position to *out, or returns 0 if every position is taken.
    /** Picks an unowned start position (random or first); writes it to out, returns 1, or 0 if none. */
    pickFreeStartPosition(outPackedPos: any): any {
        let var_14: any = 0;                     // 0x43bdc2..0x43bdc4: xor ecx, ecx; mov word [ebp-0x14], cx
        let si: any = 0;                         // 0x43bdc8: mov esi, ecx
        // 0x43bdca..0x43bdd1: cmp word [ebx+0x4c8], cx; jle 0x43be13 (signed)
        if (i16(this.startPositionCount) > 0) {
            // 0x43bdd3..0x43bdd9: lea ecx, [ebx+0x4c8]; mov [ebp-0x10], ecx (register caching only)
            do {
                // 0x43bddc..0x43bde8: movsx ecx, si; push dword [ebx+4*ecx+0x1a8]; mov ecx, ebx; call sub_43ab00
                // 0x43bded..0x43bdf5: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+0x4]; mov edi, eax
                const edi = this.getObjectById(this.getCellObjectId(this.startPositions[i16(si)] | 0));
                // 0x43bdf7..0x43be02: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43be06; inc word [ebp-0x14]
                if (edi.getOwner() === 0) {
                    var_14 = i16(var_14 + 1);
                }
                si = i16(si + 1);           // 0x43be06: inc si
                // 0x43be08..0x43be11: mov ecx, [ebp-0x10]; mov cx, word [ecx]; cmp cx, si; jg 0x43bddc (signed)
            } while (i16(this.startPositionCount) > si);
        }
        // 0x43be13..0x43be18: cmp word [ebp-0x14], 0; je 0x43be90
        if (var_14 === 0) {
            return 0;                       // 0x43be90: xor eax, eax
        }
        // 0x43be1a..0x43be22: cmp word [ebx+0x4ca], 0; jne 0x43be9b
        if (i16(this.isRandomStart) !== 0) {
            let edi: any;
            do {
                // 0x43be9b..0x43bea7: lea eax, [ebx+0x4c8]; mov [ebp-0x4], eax; mov ecx, [ebp-0x4]; push dword [ecx]
                // (the dword push also covers +0x4ca; sub_43b187 reads only the low word — decision X1)
                // 0x43bea9..0x43beb0: mov ecx, ebx; call sub_43b187 (ret 4; ecx not read); mov esi, eax
                si = randomBelow(this.startPositionCount);
                // 0x43beb2..0x43beca: mov ecx, esi; movsx ecx, cx; push dword [ebx+4*ecx+0x1a8]; call sub_43ab00;
                // push eax; mov ecx, ebx; call [edx+0x4]; mov edi, eax
                edi = this.getObjectById(this.getCellObjectId(this.startPositions[i16(si)] | 0));
                // 0x43becf..0x43bed8: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43bea4
            } while (edi.getOwner() !== 0);
            // 0x43beda: jmp 0x43be66
        } else {
            si = 0;                         // 0x43be24: xor esi, esi
            // 0x43be26..0x43be2d: cmp word [ebx+0x4c8], si; jle 0x43be90 (signed)
            if (!(i16(this.startPositionCount) > 0)) {
                return 0;                   // 0x43be90: xor eax, eax
            }
            // 0x43be2f..0x43be3e: lea of +0x1a8 / +0x4c8 into [ebp-0xc] / [ebp-0x8] (register caching only)
            for (;;) {
                // 0x43be41..0x43be4c: movsx ecx, si; mov edx, [ebp-0xc]; push dword [edx+4*ecx]; mov ecx, ebx; call sub_43ab00
                // 0x43be51..0x43be59: push eax; mov ecx, ebx; call [edx+0x4]; mov edi, eax
                const edi = this.getObjectById(this.getCellObjectId(this.startPositions[i16(si)] | 0));
                // 0x43be5b..0x43be64: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43be83
                if (edi.getOwner() === 0) {
                    break;                  // -> 0x43be66
                }
                si = i16(si + 1);           // 0x43be83: inc si
                // 0x43be85..0x43be8e: mov ecx, [ebp-0x8]; mov cx, word [ecx]; cmp cx, si; jg 0x43be41 (signed)
                if (!(i16(this.startPositionCount) > si)) {
                    return 0;               // 0x43be90: xor eax, eax
                }
            }
        }
        // 0x43be66..0x43be73: movsx ecx, si; mov ecx, [ebx+4*ecx+0x1a8]; mov edx, [ebp+8]; mov [edx], ecx
        outPackedPos.set(this.startPositions[i16(si)]);
        return 1;                           // 0x43be75: mov eax, 1
    }

    // Port of sub_43bee0 — PseudoC-result/sub_43bee0.c; ghidra fcn.0043bee0.c; disasm 0x43bee0
    // thiscall (this), ret (0x43bfac); _abi.json returns "none". Sets +0x16e = 1 and prints the end-of-game
    // message (string 0x13/5 with the local player's name) at the local player's kind-9 object position.
    /** Sets game-started flag (+0x16e) and posts 'Welcome to Chicago' at the local player's HQ position. */
    showWelcomeMessageAtLocalHq(): any {
        const var_104 = new Int8Array(0x100);   // [ebp-0x104] stack char buffer (0x43bee3: sub esp, 0x104)
        this.gameOverFlag = 1;                // 0x43beee: mov dword [edi+0x16e], 1
        // 0x43bef8..0x43befd: mov eax, [0x48d2cc]; mov [ebp-0x4], eax (_globals.json 0x48d2cc: read-only, init 0)
        let var_4: any = ro_i32(0x48d2cc);
        // 0x43bf00..0x43bf09: mov ecx, edi; call sub_43c184; test eax, eax; je 0x43bf61
        if (this.getLocalPlayer() !== 0) {
            // 0x43bf0b..0x43bf13: push 0; push 4; push 0; mov ecx, edi; call sub_43aef0 (ret 4: pops only the 0).
            // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
            const esi = this.getCategoryList(0);     // 0x43bf18: mov esi, eax
            let ebx: any = esi.seek(4, 0);   // 0x43bf1a..0x43bf20: mov ecx, esi; call [edx]; mov ebx, eax
            // 0x43bf22..0x43bf24: test ebx, ebx; je 0x43bf61
            while (ebx !== 0) {
                // 0x43bf26..0x43bf2f: mov ecx, ebx; mov edx, [ebx]; call [edx]; cmp eax, 9; jne 0x43bf51
                if ((ebx.getKind() | 0) === 9) {
                    // 0x43bf31..0x43bf38: mov ecx, ebx; call [edx+0x78]; push eax
                    const eax_78 = ebx.getOwner();
                    // 0x43bf39..0x43bf45: mov ecx, edi; call sub_43c184; mov ecx, eax; pop eax; cmp eax, ecx; jne 0x43bf51
                    if (eax_78 === this.getLocalPlayer()) {
                        var_4 = ebx.getPosition();  // 0x43bf47..0x43bf4e: mov ecx, ebx; call [edx+0x60]; mov [ebp-0x4], eax
                    }
                }
                // 0x43bf51..0x43bf5b: push 0; push 5; mov ecx, esi; call [edx]; mov ebx, eax
                ebx = esi.seek(5, 0);
                // 0x43bf5d..0x43bf5f: test ebx, ebx; jne 0x43bf26
            }
        }
        const ebx_p = this.getLocalPlayer();      // 0x43bf61..0x43bf68: mov ecx, edi; call sub_43c184; mov ebx, eax
        // 0x43bf6a..0x43bf71: mov ecx, ebx; mov edx, [ebx]; call [edx+0x74]; push eax
        const eax_name = ebx_p.getName();
        // 0x43bf72: push 0x476950 (image cstr "«Чикаго, 1932: ..." in cp1251, reko 0x476950)
        // 0x43bf77..0x43bf80: push 5; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/5)
        const eax_fmt = G.data_4a0cc0.getString(0x13, 5);
        // 0x43bf85..0x43bf8d: push eax; lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf).
        // Stack-sharing (_abi.md §8): 0x476950 (0x43bf72) and the name (0x43bf71) survived sub_467000 and are
        // sprintf's 3rd and 4th slots.
        sprintf(var_104, eax_fmt, 0x476950, eax_name);
        // 0x43bf92..0x43bfa3: lea ecx, [ebp-0x104]; push ecx; push dword [ebp-0x4]; push 0; call sub_408a70;
        // add esp, 0x1c (sprintf's 4 + sub_408a70's 3 slots)
        postGameMessage(0, var_4, var_104);
        return; // eax not set: original returns caller's stale eax (sub_408a70 returns none)
    }

    // Port of sub_43bfb0 — PseudoC-result/sub_43bfb0.c; ghidra fcn.0043bfb0.c; disasm 0x43bfb0
    // thiscall (this, s0 = packed x | y<<16), ret 4 (0x43bfee). InBounds: 0 <= x < W and 0 <= y < H.
    /** Returns 1 if packed (x, y) satisfies 0 <= x < width and 0 <= y < height, else 0. */
    isCellInMapBounds(packedCell: any): any {
        let ax: any = lo16s(packedCell);               // 0x43bfb8: mov ax, word [ebp+8]
        // 0x43bfbc..0x43bfc1: xor ecx, ecx; cmp ax, cx; js 0x43bfe1
        if (ax < 0) {
            return 0;                       // 0x43bfe1: xor eax, eax
        }
        const dx = hi16s(packedCell);             // 0x43bfc3: mov dx, word [ebp+0xa]
        if (dx < 0) {                       // 0x43bfc7..0x43bfca: cmp dx, cx; js 0x43bfe1
            return 0;
        }
        const bx = i16(this.mapWidth);     // 0x43bfcc..0x43bfcf: mov ecx, [ebp-0x4]; mov bx, word [ecx+0x6]
        if (bx <= ax) {                     // 0x43bfd3..0x43bfd6: cmp bx, ax; jle 0x43bfe1 (signed)
            return 0;
        }
        ax = i16(this.mapHeight);           // 0x43bfd8: mov ax, word [ecx+0x8]
        if (ax > dx) {                      // 0x43bfdc..0x43bfdf: cmp ax, dx; jg 0x43bfe5 (signed)
            return 1;                       // 0x43bfe5: mov eax, 1
        }
        return 0;                           // 0x43bfe1: xor eax, eax
    }

    // Port of sub_43c113 — PseudoC-result/sub_43c113.c; ghidra fcn.0043c113.c; disasm 0x43c113
    // thiscall (this, s0 = index (full dword)), ret 4 (0x43c12b). Returns word +0x4f2[index] in ax.
    /** Returns the per-category level word +0x4f2[categoryIndex]. */
    getCategoryLevel(categoryIndex: any): any {
        // 0x43c11d..0x43c120: mov ecx, [ebp-0x4]; mov ax, word [ecx+2*eax+0x4f2]
        // eax keeps the upper half of the index (callers use only ax).
        return ((categoryIndex & 0xffff0000) | lo16u(this.categoryLevels[categoryIndex])) | 0;
    }

    // Port of sub_43c150 — PseudoC-result/sub_43c150.c; ghidra fcn.0043c150.c; disasm 0x43c150
    // thiscall (this, s0 = CPtr* out), ret 4 (0x43c16a). Copies the game time (+0x166) to *out; returns out.
    /** Copies the current game time (+0x166) into the out CPtr and returns it. */
    copyGameTimeTo(outTime: any): any {
        // 0x43c157..0x43c15a: mov eax, [ebp-0x4]; mov eax, [eax+0x166]
        const eax = this.gameTime.field_0x0;
        outTime.field_0x0 = eax;               // 0x43c160..0x43c163: mov ecx, [ebp+8]; mov [ecx], eax
        return outTime;                        // 0x43c165: mov eax, ecx
    }

    // Port of sub_43c170 — PseudoC-result/sub_43c170.c; ghidra fcn.0043c170.c; disasm 0x43c170
    // thiscall (this), ret (0x43c183). Returns the game time value (+0x166).
    /** Returns the current game time value in minutes (+0x166). */
    getGameTimeValue(): any {
        return this.gameTime.field_0x0;  // 0x43c177..0x43c17a: mov eax, [ebp-0x4]; mov eax, [eax+0x166]
    }

    // Port of sub_43c184 — PseudoC-result/sub_43c184.c; ghidra fcn.0043c184.c; disasm 0x43c184
    // thiscall (this), ret (0x43c197). Returns the local player object (+0x162).
    /** Returns the local player object (+0x162). */
    getLocalPlayer(): any {
        return this.localPlayer;            // 0x43c18b..0x43c18e: mov eax, [ebp-0x4]; mov eax, [eax+0x162]
    }

    // Port of sub_43c198 — PseudoC-result/sub_43c198.c; ghidra fcn.0043c198.c; disasm 0x43c198
    // thiscall (this, s0 = object), ret 4 (0x43c1af). Inserts the object into list 0xe (sub_43ae61).
    /** Inserts a victory-condition object into object list 0xe. */
    addVictoryCondition(condition: any): any {
        // 0x43c19f..0x43c1a7: push 0xe; push dword [ebp+8]; mov ecx, [ebp-0x4]; call sub_43ae61 (ret 8);
        // eax not written afterwards
        return this.addToCategoryList(condition, 0xe);
    }

    // Port of sub_43c1b2 — PseudoC-result/sub_43c1b2.c; ghidra fcn.0043c1b2.c; disasm 0x43c1b2
    // thiscall (this = CWorld in ecx, `mov edi, ecx` 0x43c1c2), plain `ret` (0x43c200 / 0x43c2b0).
    // Walks object list 0xe (this+0x1a+0xe*0x14) with CObList slot 0 (op 4 = first, op 5 = next) until an
    // object's slot 0 (called with the world) returns nonzero; then that object's slot +4 (called with the
    // local player +0x162) selects SUCCESSTEXT (type 3) or FAILURETEXT (type 2) from the current episode file
    // data_48d1f4[+0x50a], which is posted through sub_408a70. Finally +0x16e and +0x17a are cleared.
    /** On the first met victory condition posts episode SUCCESSTEXT/FAILURETEXT and clears callbacks. */
    checkVictoryConditionsAndEndEpisode(): any {
        crtChkstk();                                       // 0x43c1b5..0x43c1ba: mov eax, 0x200c; call sub_46ca33 (stack probe)
        // 0x43c1c4..0x43c1cc: push 0; push 4; push 0xe; ecx = edi; call sub_43aef0 (ret 4: pops 0xe only)
        const esi = this.getCategoryList(0xe);                   // 0x43c1d1: mov esi, eax (CObList this+0x1a+0xe*0x14)
        // 0x43c1d3..0x43c1d7: ecx = esi; call [vt+0x0] (CObList sub_4169b0, ret 8) — stack sharing (§7a,
        // _abi.md §8 proven): the `push 4` @0x43c1c6 and `push 0` @0x43c1c4 left by sub_43aef0 are its arguments.
        let ebx: any = esi.seek(4, 0);              // 0x43c1d9: mov ebx, eax
        if (ebx === 0) {                                    // 0x43c1db..0x43c1dd: test ebx, ebx; je 0x43c1fa
            return ebx;                                     // 0x43c1fa..0x43c200: eax = ebx = 0
        }
        for (;;) {
            // 0x43c1df..0x43c1e4: push edi; ecx = ebx; call [vt+0x0]
            // List 0xe is filled only by sub_43c198 (0x43c19f push 0xe; the only sub_43ae61 call with index 0xe, and no
            // other code inserts into this+0x132 = this+0x1a+0xe*0x14). Its callers (0x40456d, 0x4674c5..0x467cc5) insert only CNetMsg_49xxxx
            // objects (base 0x491370: 0x49137c 0x491394 0x4913ac 0x4913b8 0x4913c4 0x4913d0 0x4913dc 0x4913e8 0x491400
            // 0x49140c 0x491418 0x491424), whose slot +0x0 and slot +0x4 all pop exactly one slot (_abi.json stack_slots 1),
            // so the one pushed slot (edi) is the whole argument.
            const eax = ebx.isEpisodeEndMet(this);
            if (eax !== 0) break;                           // 0x43c1e6..0x43c1e8: test eax, eax; jne 0x43c201
            // 0x43c1ea..0x43c1f2: push 0; push 5; ecx = esi; call [vt+0x0] (CObList sub_4169b0, ret 8)
            ebx = esi.seek(5, 0);               // 0x43c1f4: mov ebx, eax
            if (ebx === 0) {                                // 0x43c1f6..0x43c1f8: test ebx, ebx; jne 0x43c1df
                return ebx;                                 // 0x43c1fa..0x43c200: eax = ebx = 0
            }
        }
        const var_200c = ro_i32(0x48d2d4);                  // 0x43c201..0x43c207: mov ecx, [0x48d2d4]; mov [ebp-0x200c], ecx (read-only, init 0xffffffff)
        // 0x43c20d..0x43c217: push dword [edi+0x162]; ecx = ebx; call [vt+0x4]
        // Same CNetMsg_49xxxx classes as above: slot +0x4 pops exactly the one pushed slot.
        if (ebx.isVictoryFor(this.localPlayer) !== 0) { // 0x43c21a..0x43c21c: test eax, eax; je 0x43c25b
            // [ebp-0x2008] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
            // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
            // cannot be opened or has no SUCCESSTEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
            // sub_408a70 then reads stack garbage; zero-filled here.
            const var_2008 = new Uint8Array(0x1000);
            // 0x43c22a..0x43c231: movsx ecx, word [edi+0x50a]; push dword [4*ecx+0x48d1f4] (episode file name ptr)
            const fileName = ro_u32((0x48d1f4 + i16(this.episodeIndex) * 4) | 0);
            // 0x43c21e..0x43c23d: push 0x1000; push buf; push file; push 0x48d2d8 ("SUCCESSTEXT"); call sub_468006
            // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c256)
            readEpisodeSection(0x48d2d8, fileName, var_2008, 0x1000);
            // 0x43c242..0x43c251: push buf; push [ebp-0x200c]; push 3; call sub_408a70; 0x43c256: add esp, 0x1c
            // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2d8/file/buf/0x1000 — stack-sharing, §7a)
            postGameMessage(3, var_200c, var_2008, 0x48d2d8, fileName, var_2008, 0x1000);
        } else {
            // [ebp-0x1004] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
            // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
            // cannot be opened or has no FAILURETEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
            // sub_408a70 then reads stack garbage; zero-filled here.
            const var_1004 = new Uint8Array(0x1000);
            // 0x43c267..0x43c26e: movsx ecx, word [edi+0x50a]; push dword [4*ecx+0x48d1f4] (episode file name ptr)
            const fileName = ro_u32((0x48d1f4 + i16(this.episodeIndex) * 4) | 0);
            // 0x43c25b..0x43c27a: push 0x1000; push buf; push file; push 0x48d2e4 ("FAILURETEXT"); call sub_468006
            // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c293)
            readEpisodeSection(0x48d2e4, fileName, var_1004, 0x1000);
            // 0x43c27f..0x43c28e: push buf; push [ebp-0x200c]; push 2; call sub_408a70; 0x43c293: add esp, 0x1c
            // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2e4/file/buf/0x1000 — stack-sharing, §7a)
            postGameMessage(2, var_200c, var_1004, 0x48d2e4, fileName, var_1004, 0x1000);
        }
        this.gameOverFlag = 0;                                // 0x43c296: mov dword [edi+0x16e], 0x0
        this.notifyCallback = 0;                                // 0x43c2a0: mov dword [edi+0x17a], 0x0 (callback = NULL)
        return; // eax not set: original returns caller's stale eax (0x43c2b0; eax last set by sub_408a70's path / lea buf)
    }

    // Port of sub_43c2e3 — PseudoC-result/sub_43c2e3.c; ghidra fcn.0043c2e3.c; disasm 0x43c2e3
    // thiscall (ecx = CWorld, set by the only caller 0x46724a in sub_4670a5), 1 stack slot (ret 4 @0x43c2fb):
    // s0 = int16 value → CWorld field_0x4ca (WorldScheduler.md: nonzero → random start in sub_43bdb7).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax.
    /** Stores the episode RANDOM flag (+0x4ca) selecting random vs first-free start positions. */
    setRandomStartPositions(randomFlag: any): any {
        const ax = lo16s(randomFlag);                             // 0x43c2ea: mov ax, word [ebp+0x8]
        this.isRandomStart = ax;                              // 0x43c2ee..0x43c2f1: mov ecx, [ebp-0x4]; mov word [ecx+0x4ca], ax (i16)
        return ax;                                          // ax-only result
    }

    // Port of sub_4470d0 — PseudoC-result/sub_4470d0.c; ghidra fcn.004470d0.c; disasm 0x4470d0
    // cdecl, 6 slots: s0 = world (CWorld), s1 = visibility buffer (byte buffer, (2r+1)^2), s2 = packed centre cell
    // (lo16 x @[ebp+0x10], hi16 y @[ebp+0x12]), s3 = dx (word), s4 = dy (word), s5 = r (word). Returns 1 when
    // buf[(dy+r)*(2r+1) + dx + r] == 1, the cell (x+dx, y+dy) is valid, the cell's object answers vtable +0x168 nonzero
    // and sqrt(pow(dx',2) + pow(dy',2)) <= r; else 0.
    /** Returns 1 if buffer cell (dx,dy) is set, in bounds, see-through and within radius, else 0. */
    isVisibilityCellLit(visBuffer: any, packedCenter: any, dx: any, dy: any, radius: any): any {
      const di = lo16s(radius);                                // 0x4470dc: mov di, word [ebp+0x1c]
      let eax: any = lo16s(dy);                                 // 0x4470e0: movsx eax, word [ebp+0x18]
      const ecx = di;                                      // 0x4470e4: movsx ecx, di
      eax = (eax + ecx) | 0;                               // 0x4470e7: add eax, ecx
      const ebx = (2 * ecx + 1) | 0;                       // 0x4470e9: lea ebx, [2*ecx + 0x1]
      eax = Math.imul(eax, ebx);                           // 0x4470f0: imul ebx (low 32 bits)
      // 0x4470f2..0x4470f9: add eax, [ebp+0xc] (buffer); movsx edx, word [ebp+0x14]; add eax, edx
      eax = (eax + lo16s(dx)) | 0;
      const var_4 = ecx;                                   // 0x4470ff: mov [ebp-0x4], ecx
      if (cbyte(visBuffer, (eax + ecx) | 0) !== 1) {              // 0x4470fb / 0x447102: cmp byte [eax+ecx], 0x1; jne 0x4471c4
        return 0;                                          // 0x4471c4: xor eax, eax
      }
      // 0x447108..0x44710f: mov dx, word [ebp+0x10]; add edx, [ebp+0x14]; mov word [ebp-0x14], dx
      const var_14 = (lo16s(packedCenter) + dx) & 0xffff;
      // 0x447113..0x44711a: mov dx, word [ebp+0x12]; add edx, [ebp+0x18]; mov word [ebp-0x12], dx
      const var_12 = (hi16s(packedCenter) + dy) & 0xffff;
      const pos = pack16(var_14, var_12);                  // dword [ebp-0x14]
      // 0x44711e..0x447123: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0
      if (this.isCellInMapBounds(pos) === 0) {                    // 0x447128..0x44712a: test eax, eax; je 0x4471c4
        return 0;
      }
      eax = this.getCellObjectId(pos);                          // 0x447130..0x447135: push dword [ebp-0x14]; mov ecx, esi; call sub_43ab00
      const cell = this.getObjectById(eax);              // 0x44713a..0x447142: push eax; mov ecx, esi; call [vt+0x4]; mov ebx, eax
      if (cell.isSeeThrough() === 0) {                // 0x447144..0x447150: call [vt+0x168]; test eax, eax; je 0x4471c4
        return 0;
      }
      // 0x447152..0x447157: push 0x40000000; push 0 → y = 2.0 (double)
      // 0x447159..0x447166: movsx ecx, word [ebp-0x14]; movsx edx, word [ebp+0x10]; sub ecx, edx; fild dword [ebp-0x1c]
      // 0x447169..0x447170: sub esp, 8; fstp qword [esp]; call sub_469fd4 (pow); add esp, 0x10 @0x447175
      const st0_1 = pow(toDouble(fromInt32((lo16s(var_14) - lo16s(packedCenter)) | 0)), 2.0);
      // 0x447178..0x44718c: push 0x40000000; push 0; movsx ecx, word [ebp-0x12]; movsx edx, word [ebp+0x12]; sub; fild
      // 0x44718f..0x447192: fstp qword [esp]; 0x447196: fstp tbyte [ebp-0x10] (first result kept); 0x447199: call sub_469fd4
      const st0_2 = pow(toDouble(fromInt32((lo16s(var_12) - hi16s(packedCenter)) | 0)), 2.0);
      // 0x4471a1..0x4471a6: fld tbyte [ebp-0x10]; faddp st(1), st (st1 + st0); fsqrt
      const st = sqrt(add(st0_2, st0_1));
      // 0x4471a8..0x4471b3: [ebp-0x1c] = var_4 (r); ficomp dword [ebp-0x1c]; fnstsw ax; sahf
      const sw = fcomSW(st, fromInt32(var_4));
      if ((sw & 0x4100) === 0) {                           // 0x4471b4: ja 0x4471c4
        return 0;
      }
      if ((sw & 0x400) !== 0) {                            // 0x4471b6: jp 0x4471c4
        return 0;
      }
      return 1;                                            // 0x4471b8: mov eax, 0x1
    }

    // Port of sub_4471d0 — PseudoC-result/sub_4471d0.c; ghidra fcn.004471d0.c; disasm 0x4471d0
    // cdecl, 6 slots, same meaning as sub_4470d0 (s3 = dx, s4 = dy, s5 = r, all read as words). Tests the neighbour
    // cell(s) one step closer to the centre with sub_4470d0; if none is visible, clears buf[(dy+r)*(2r+1) + dx + r].
    // Return value (no caller reads it: sub_447660 discards it): sub_4470d0's nonzero result, or the x87 status word
    // (ax only) on the early exits, or the buffer address (edi + offset) after the clear.
    /** Clears buffer cell (dx,dy) unless a neighbour one step closer to the centre is visible. */
    occludeVisibilityCell(visBuffer: any, packedCenter: any, dx_: any, dy_: any, radius: any): any {
      const si = lo16s(radius);                                // 0x4471df: mov si, word [ebp+0x1c]
      // 0x4471e3..0x4471e8: mov ecx, esi; add ecx, ecx; inc ecx; mov word [ebp-0x24], cx
      const var_24 = lo16s(2 * si + 1);
      const dx = lo16s(dx_);                                // word [ebp+0x14]
      const dy = lo16s(dy_);                                // word [ebp+0x18]
      let r: any = 0;
      let sw: any = 0;
      clear: {
        if (dx === 0) {                                    // 0x4471ec..0x4471f1: cmp word [ebp+0x14], 0x0; jne 0x447244
          if (dy > 0) {                                    // 0x4471f3..0x4471fa: mov cx, word [ebp+0x18]; test cx, cx; jle 0x44721e
            // 0x4471fc..0x447208: push esi; dec cx; push ecx; push [ebp+0x14]; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, lo16s(dy - 1), si);
            if (lo16s(r) !== 0) return r;                  // 0x447210..0x447213: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x447219: jmp 0x447639
          }
          // 0x44721e..0x44722e: push esi; mov cx, word [ebp+0x18]; inc cx; push ecx; push [ebp+0x14]; ...; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, lo16s(dy + 1), si);
          if (lo16s(r) !== 0) return r;                    // 0x447236..0x447239: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x44723f: jmp 0x447639
        }
        if (dy === 0) {                                    // 0x447244..0x447249: cmp word [ebp+0x18], 0x0; je 0x4472eb
          if (dx > 0) {                                    // 0x4472eb..0x4472f2: mov cx, word [ebp+0x14]; test cx, cx; jle 0x447312
            // 0x4472f4..0x447300: push esi; push [ebp+0x18]; dec cx; push ecx; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), dy_, si);
            if (lo16s(r) !== 0) return r;                  // 0x447308..0x44730b: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x44730d: jmp 0x447639
          }
          // 0x447312..0x447322: push esi; push [ebp+0x18]; mov cx, word [ebp+0x14]; inc cx; push ecx; ...; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), dy_, si);
          if (lo16s(r) !== 0) return r;                    // 0x44732a..0x44732d: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x44732f: jmp 0x447639
        }
        // 0x44724f..0x44725d: fild word [ebp+0x14]; fabs; fild word [ebp+0x18]; fabs; fucompp; fnstsw ax; sahf
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        // 0x44725e: jp 0x447266; 0x447260: je 0x447334 (|dy| == |dx|)
        if ((sw & 0x400) === 0 && (sw & 0x4000) !== 0) {
          // ---- 0x447334: diagonal ----
          // 0x447334..0x447343: mov cx, word [ebp+0x14]; xor edx, edx; cmp cx, dx; jns 0x447349; cmp word [ebp+0x18], dx; js 0x4475c6
          if (dx < 0 && dy < 0) {
            // 0x4475c6..0x4475da: push esi; cx = dy + 1; push ecx; cx = dx + 1; push ecx; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), lo16s(dy + 1), si);
            if (lo16s(r) !== 0) return r;                  // 0x4475e2..0x4475e5: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x4475eb: jmp 0x447639
          }
          if (dx > 0 && dy > 0) {                          // 0x447349..0x447352: cmp cx, dx; jle 0x447358; cmp word [ebp+0x18], dx; jg 0x4475ed
            // 0x4475ed..0x447601: push esi; cx = dy - 1; push ecx; cx = dx - 1; push ecx; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), lo16s(dy - 1), si);
            if (lo16s(r) !== 0) return r;                  // 0x447609..0x44760c: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x447612: jmp 0x447639
          }
          if (dx > 0 && dy < 0) {                          // 0x447358..0x447361: cmp cx, dx; jle 0x447367; cmp word [ebp+0x18], dx; js 0x447614
            // 0x447614..0x447628: push esi; cx = dy + 1; push ecx; cx = dx - 1; push ecx; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), lo16s(dy + 1), si);
            if (lo16s(r) !== 0) return r;                  // 0x447630..0x447633: test ax, ax; jne 0x4472e4
            break clear;                                   // falls into 0x447639
          }
          // 0x447367..0x447374: cmp cx, dx; jns 0x4472e4; cmp word [ebp+0x18], dx; jle 0x4472e4
          if (dx >= 0 || dy <= 0) {
            // UNVERIFIED: eax = fnstsw result of 0x44725b; only ax is defined (upper 16 bits are the caller's eax).
            return sw;
          }
          // 0x44737a..0x44738a: push esi; dx' = dy - 1; push edx; inc cx (dx + 1); push ecx; push [ebp+0x10]; push edi; push ebx; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), lo16s(dy - 1), si);
          if (lo16s(r) !== 0) return r;                    // 0x447392..0x447395: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x44739b: jmp 0x447639
        }
        // 0x447266..0x447274: fild word [ebp+0x14]; fabs; fild word [ebp+0x18]; fabs; fcompp; fnstsw ax; sahf
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        if ((sw & 0x4100) === 0) {                         // 0x447275: ja 0x4473a0 (|dy| > |dx|)
          // ---- 0x4473a0 ----
          // 0x4473a0..0x4473a9: mov cx, word [ebp+0x14]; xor edx, edx; cmp cx, dx; jle 0x447448
          if (dx > 0) {
            // 0x4473af..0x4473b6: mov ax, word [ebp+0x18]; cmp ax, dx; jle 0x4473fd
            if (dy > 0) {
              // 0x4473b8..0x4473c5: push esi; dec ax; push eax; push ecx (dx); push [ebp+0x10]; push edi; push ebx;
              // mov [ebp-0x10], eax; call
              const var_10 = lo16s(dy - 1);
              r = this.isVisibilityCellLit(visBuffer, packedCenter, dx, var_10, si);
              if (lo16s(r) !== 0) return r;                // 0x4473cd..0x4473d0: test ax, ax; jne 0x4472e4
              // 0x4473d6..0x4473e7: push esi; push [ebp-0x10]; mov cx, word [ebp+0x14]; dec cx; push ecx; ...; call
              r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), var_10, si);
              if (lo16s(r) !== 0) return r;                // 0x4473ef..0x4473f2: test ax, ax; jne 0x4472e4
              break clear;                                 // 0x4473f8: jmp 0x447639
            }
            // 0x4473fd..0x447410: push esi; mov cx, word [ebp+0x18]; inc cx; push ecx; push [ebp+0x14]; push [ebp+0x10];
            // push edi; push ebx; mov [ebp-0xc], ecx; call
            const var_c = lo16s(dy + 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, var_c, si);
            if (lo16s(r) !== 0) return r;                  // 0x447418..0x44741b: test ax, ax; jne 0x4472e4
            // 0x447421..0x447432: push esi; push [ebp-0xc]; mov cx, word [ebp+0x14]; dec cx; push ecx; ...; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx - 1), var_c, si);
            if (lo16s(r) !== 0) return r;                  // 0x44743a..0x44743d: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x447443: jmp 0x447639
          }
          // 0x447448..0x44744f: mov cx, word [ebp+0x18]; cmp cx, dx; jle 0x447498
          if (dy > 0) {
            // 0x447451..0x447460: push esi; dec cx; push ecx; push [ebp+0x14]; push [ebp+0x10]; push edi; push ebx;
            // mov [ebp-0x8], ecx; call
            const var_8 = lo16s(dy - 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, var_8, si);
            if (lo16s(r) !== 0) return r;                  // 0x447468..0x44746b: test ax, ax; jne 0x4472e4
            // 0x447471..0x447482: push esi; push [ebp-0x8]; mov cx, word [ebp+0x14]; inc cx; push ecx; ...; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), var_8, si);
            if (lo16s(r) !== 0) return r;                  // 0x44748a..0x44748d: test ax, ax; jne 0x4472e4
            break clear;                                   // 0x447493: jmp 0x447639
          }
          // 0x447498..0x4474ab: push esi; mov cx, word [ebp+0x18]; inc cx; push ecx; push [ebp+0x14]; push [ebp+0x10];
          // push edi; push ebx; mov [ebp-0x4], ecx; call
          const var_4 = lo16s(dy + 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, var_4, si);
          if (lo16s(r) !== 0) return r;                    // 0x4474b3..0x4474b6: test ax, ax; jne 0x4472e4
          // 0x4474bc..0x4474cd: push esi; push [ebp-0x4]; mov cx, word [ebp+0x14]; inc cx; push ecx; ...; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, lo16s(dx + 1), var_4, si);
          if (lo16s(r) !== 0) return r;                    // 0x4474d5..0x4474d8: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x4474de: jmp 0x447639
        }
        // 0x44727b..0x447289: fild word [ebp+0x18]; fabs; fild word [ebp+0x14]; fabs; fcompp; fnstsw ax; sahf
        sw = fcomSW(abs(fromInt32(dx)), abs(fromInt32(dy)));
        if ((sw & 0x4100) !== 0) {                         // 0x44728a: jbe 0x4472e4
          // UNVERIFIED: eax = fnstsw result of 0x447287; only ax is defined (upper 16 bits are the caller's eax).
          return sw;
        }
        // ---- |dx| > |dy| ----
        // 0x44728c..0x447292: xor ecx, ecx; cmp word [ebp+0x18], cx; jle 0x44752e
        if (dy > 0) {
          // 0x447298..0x44729c: cmp word [ebp+0x14], cx; jle 0x4474e3
          if (dx > 0) {
            // 0x4472a2..0x4472b9: push esi; cx = dy - 1; push ecx; cx = dx - 1; push ecx; push [ebp+0x10]; push edi;
            // push ebx; mov [ebp-0x20], ecx; call
            const var_20 = lo16s(dx - 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, var_20, lo16s(dy - 1), si);
            if (lo16s(r) !== 0) return r;                  // 0x4472c1..0x4472c4: test ax, ax; jne 0x4472e4
            // 0x4472c6..0x4472d3: push esi; push [ebp+0x18]; push [ebp-0x20]; push [ebp+0x10]; push edi; push ebx; call
            r = this.isVisibilityCellLit(visBuffer, packedCenter, var_20, dy_, si);
            if (lo16s(r) === 0) break clear;               // 0x4472db..0x4472de: test ax, ax; je 0x447639
            return r;                                      // 0x4472e4: return eax
          }
          // ---- 0x4474e3 ----
          // 0x4474e3..0x4474fa: push esi; cx = dy - 1; push ecx; cx = dx + 1; push ecx; push [ebp+0x10]; push edi;
          // push ebx; mov [ebp-0x1c], ecx; call
          const var_1c = lo16s(dx + 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, var_1c, lo16s(dy - 1), si);
          if (lo16s(r) !== 0) return r;                    // 0x447502..0x447505: test ax, ax; jne 0x4472e4
          // 0x44750b..0x447518: push esi; push [ebp+0x18]; push [ebp-0x1c]; push [ebp+0x10]; push edi; push ebx; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, var_1c, dy_, si);
          if (lo16s(r) !== 0) return r;                    // 0x447520..0x447523: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x447529: jmp 0x447639
        }
        // ---- 0x44752e ----
        // 0x44752e..0x447535: mov cx, word [ebp+0x14]; test cx, cx; jle 0x44757e
        if (dx > 0) {
          // 0x447537..0x44754a: push esi; dx' = dy + 1; push edx; dec cx; push ecx; push [ebp+0x10]; push edi; push ebx;
          // mov [ebp-0x18], ecx; call
          const var_18 = lo16s(dx - 1);
          r = this.isVisibilityCellLit(visBuffer, packedCenter, var_18, lo16s(dy + 1), si);
          if (lo16s(r) !== 0) return r;                    // 0x447552..0x447555: test ax, ax; jne 0x4472e4
          // 0x44755b..0x447568: push esi; push [ebp+0x18]; push [ebp-0x18]; push [ebp+0x10]; push edi; push ebx; call
          r = this.isVisibilityCellLit(visBuffer, packedCenter, var_18, dy_, si);
          if (lo16s(r) !== 0) return r;                    // 0x447570..0x447573: test ax, ax; jne 0x4472e4
          break clear;                                     // 0x447579: jmp 0x447639
        }
        // 0x44757e..0x447595: push esi; cx = dy + 1; push ecx; cx = dx + 1; push ecx; push [ebp+0x10]; push edi; push ebx;
        // mov [ebp-0x14], ecx; call
        const var_14 = lo16s(dx + 1);
        r = this.isVisibilityCellLit(visBuffer, packedCenter, var_14, lo16s(dy + 1), si);
        if (lo16s(r) !== 0) return r;                      // 0x44759d..0x4475a0: test ax, ax; jne 0x4472e4
        // 0x4475a6..0x4475b3: push esi; push [ebp+0x18]; push [ebp-0x14]; push [ebp+0x10]; push edi; push ebx; call
        r = this.isVisibilityCellLit(visBuffer, packedCenter, var_14, dy_, si);
        if (lo16s(r) !== 0) return r;                      // 0x4475bb..0x4475be: test ax, ax; jne 0x4472e4
        // 0x4475c4: jmp 0x447639
      }
      // ---- 0x447639 ----
      // 0x447639..0x447646: movsx eax, word [ebp+0x18]; movsx ecx, si; add eax, ecx; movsx ebx, word [ebp-0x24]; imul ebx
      let eax: any = Math.imul((dy + si) | 0, var_24);
      eax = (eax + dx) | 0;                                // 0x447648..0x44764e: add eax, edi; movsx edx, word [ebp+0x14]; add eax, edx
      visBuffer[(eax + si) | 0] = 0;                             // 0x447650: mov byte [eax+ecx], 0x0
      // UNVERIFIED: the original returns the pointer edi + eax (0x447654: jmp 0x4472e4); no caller reads it, the byte
      // offset from the buffer start is returned instead.
      return eax;
    }

    // Port of sub_447660 — PseudoC-result/sub_447660.c; ghidra fcn.00447660.c; disasm 0x447660
    // cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = r (word). Fills the
    // (2r+1)^2 buffer with 1, then walks the square rings i = 2..r and lets sub_4471d0 clear the occluded cells.
    // Returns eax: (2r+1)^2 when r < 2, else the last sub_4471d0 result (sub_447870 passes it on; no caller reads it).
    /** Fills a (2r+1)^2 visibility buffer, then clears occluded cells ring by ring outward. */
    computeVisibilityByRings(visBuffer: any, packedCenter: any, radius: any): any {
      const si = lo16s(radius);                                // 0x44766c: mov si, word [ebp+0x14]
      // 0x447670..0x447675: mov ecx, esi; add ecx, ecx; inc ecx; mov word [ebp-0xc], cx
      const cx = lo16s(2 * si + 1);
      let bx: any = 0;                                          // 0x447679: xor ebx, ebx
      let eax: any = Math.imul(cx, cx);                         // 0x44767b..0x447680: movsx eax, cx; mov ecx, eax; imul ecx
      if (eax > bx) {                                      // 0x447682..0x447684: cmp eax, ebx; jle 0x447698
        const edx = eax;                                   // 0x447686: mov edx, eax
        do {
          visBuffer[bx] = 1;                                     // 0x447688..0x44768b: movsx ecx, bx; mov byte [ecx+edi], 0x1
          bx = lo16s(bx + 1);                              // 0x44768f: inc bx
        } while (bx < edx);                                // 0x447691..0x447696: movsx ecx, bx; cmp ecx, edx; jl 0x447688
      }
      bx = 2;                                              // 0x447698: mov ebx, 0x2
      if (si < bx) {                                       // 0x44769d..0x4476a0: cmp si, bx; jl 0x4476cd
        return eax;                                        // 0x4476cd..0x4476d3: ret (eax = imul result)
      }
      let var_4: any = lo16s(0xfffe);                           // 0x4476a2: mov word [ebp-0x4], 0xfffe
      do {
        let var_8: any = var_4;                                 // 0x4476a8..0x4476ac: mov cx, word [ebp-0x4]; mov word [ebp-0x8], cx
        if (var_8 <= bx) {                                 // 0x4476b0..0x4476b3: cmp cx, bx; jle 0x4476d4
          do {
            // 0x4476d4..0x4476e2: push esi; push [ebp-0x8]; push [ebp-0x4]; push [ebp+0x10]; push edi; push [ebp+0x8]; call
            this.occludeVisibilityCell(visBuffer, packedCenter, var_4, var_8, si);
            // 0x4476e7..0x4476f3: push esi; push [ebp-0x8]; push ebx; push [ebp+0x10]; push edi; push [ebp+0x8]; call
            eax = this.occludeVisibilityCell(visBuffer, packedCenter, bx, var_8, si);
            var_8 = lo16s(var_8 + 1);                      // 0x4476f8: inc word [ebp-0x8] (add esp, 0x30 @0x4476fc)
          } while (var_8 <= bx);                           // 0x4476ff..0x447706: mov cx, word [ebp-0x8]; cmp cx, bx; jle 0x4476d4
          // 0x447708: jmp 0x4476b5
        }
        let var_a: any = var_4;                                 // 0x4476b5..0x4476b9: mov cx, word [ebp-0x4]; mov word [ebp-0xa], cx
        if (var_a <= bx) {                                 // 0x4476bd..0x4476c0: cmp cx, bx; jle 0x44770a
          do {
            // 0x44770a..0x447718: push esi; push [ebp-0x4]; push [ebp-0xa]; push [ebp+0x10]; push edi; push [ebp+0x8]; call
            this.occludeVisibilityCell(visBuffer, packedCenter, var_a, var_4, si);
            // 0x44771d..0x447729: push esi; push ebx; push [ebp-0xa]; push [ebp+0x10]; push edi; push [ebp+0x8]; call
            eax = this.occludeVisibilityCell(visBuffer, packedCenter, var_a, bx, si);
            var_a = lo16s(var_a + 1);                      // 0x44772e: inc word [ebp-0xa] (add esp, 0x30 @0x447732)
          } while (var_a <= bx);                           // 0x447735..0x44773c: mov cx, word [ebp-0xa]; cmp cx, bx; jle 0x44770a
          // 0x44773e: jmp 0x4476c2
        }
        var_4 = lo16s(var_4 - 1);                          // 0x4476c2: dec word [ebp-0x4]
        bx = lo16s(bx + 1);                                // 0x4476c6: inc bx
      } while (bx <= si);                                  // 0x4476c8..0x4476cb: cmp bx, si; jle 0x4476a8
      return eax;                                          // 0x4476cd..0x4476d3: ret (eax = last sub_4471d0 result)
    }

    // Port of sub_447870 — PseudoC-result/sub_447870.c; ghidra fcn.00447870.c; disasm 0x447870
    // cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = radius / shape (word).
    // Radii 8, 4, 3 and 9 use precomputed shape routines on the scratch grid 0x4e3058 (G.data_4e3058, uint8[31*31],
    // _globals.md); any other value runs the ray walk sub_447660. Returns eax of the last call.
    /** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9. */
    computeVisibilityArea(visBuffer: any, packedCenter: any, radius: any): any {
      if (lo16s(radius) === 0x8) {                             // 0x44787f..0x447884: cmp word [ebp+0x14], 0x8; jne 0x4478a4
        // 0x447886..0x44788e: push edi; mov ecx, 0x4e3058; push ecx; push ebx; call sub_448640
        this.computeVisibilityShapeRadius8(G.data_4e3058, packedCenter);
        // 0x447893..0x44789a: mov ecx, 0x4e3058; push ecx; push esi; call sub_44c237; add esp, 0x14 @0x44789f
        return spreadVisibilityRadius8(visBuffer, G.data_4e3058);             // 0x4478a2: jmp 0x4478c6 (ret)
      }
      const cx = lo16s(radius);                                // 0x4478a4: mov cx, word [ebp+0x14]
      if (cx === 0x4) {                                    // 0x4478a8..0x4478ac: cmp cx, 0x4; je 0x4478cb
        // 0x4478cb..0x4478d3: push edi; mov ecx, 0x4e3058; push ecx; push ebx; call sub_456f8c
        this.computeVisibilityShapeRadius4(G.data_4e3058, packedCenter);
        // 0x4478d8..0x4478df: mov ecx, 0x4e3058; push ecx; push esi; call sub_457d79; add esp, 0x14 @0x4478e4
        return propagateVisibilityRadius4(visBuffer, G.data_4e3058);             // 0x4478e7: jmp 0x4478c6
      }
      if (cx === 0x3) {                                    // 0x4478ae..0x4478b2: cmp cx, 0x3; je 0x4478e9
        // 0x4478e9..0x4478f1: push edi; mov ecx, 0x4e3058; push ecx; push ebx; call sub_4565be
        this.computeVisibilityShapeRadius3(G.data_4e3058, packedCenter);
        // 0x4478f6..0x4478fd: mov ecx, 0x4e3058; push ecx; push esi; call sub_456d98; add esp, 0x14 @0x447902
        return spreadVisibilityRadius3(visBuffer, G.data_4e3058);             // 0x447905: jmp 0x4478c6
      }
      if (cx === 0x9) {                                    // 0x4478b4..0x4478b8: cmp cx, 0x9; je 0x447907
        // 0x447907..0x44790f: push edi; mov ecx, 0x4e3058; push ecx; push ebx; call sub_44e2ec
        this.computeVisibilityShapeRadius9(G.data_4e3058, packedCenter);
        // 0x447914..0x44791b: mov ecx, 0x4e3058; push ecx; push esi; call sub_453bf1; add esp, 0x14 @0x447920
        return spreadVisibilityRadius9(visBuffer, G.data_4e3058);             // 0x447923: jmp 0x4478c6
      }
      // 0x4478ba..0x4478be: push ecx (low word = cx; sub_447660 reads it as a word @0x44766c); push edi; push esi;
      // push ebx; call sub_447660; add esp, 0x10 @0x4478c3
      return this.computeVisibilityByRings(visBuffer, packedCenter, cx);
    }

    // Port of sub_448640 — PseudoC-result/sub_448640.c; ghidra fcn.00448640.c; disasm 0x448640..0x44c236
    // cdecl (caller cleans: sub_447870 0x44789f add esp, 0x14 covers this call's 3 slots + the next call's 2).
    // s0 = CWorld* (esi, 0x448647), s1 = byte grid (edi, 0x44864a), s2 = packed (x = [ebp+0x10], y = [ebp+0x12]).
    // Fully unrolled in the original: 193 cell probes + 96 constant-zero cells = 289 bytes (17x17, stride 0x11).
    // Returns eax = the result of the last probe (0x44c1a0/0x44c19c), unchanged by the trailing zero stores.
    /** Unrolled 17x17 visibility shape probe (radius 8) of see-through cells around the centre. */
    computeVisibilityShapeRadius8(grid: any, packedCenter: any): any {
        // 0x448640: enter 0x74, 0; push ebx/esi/edi; 0x448647: esi = s0; 0x44864a: edi = s1
        let eax: any = 0, ax: any = 0, bx: any = 0, cx: any = 0, dx: any = 0;
        let var_74: any = 0, var_72: any = 0;                   // [ebp-0x74] lo / [ebp-0x72] hi (packed coordinate slot)
        let var_70: any = 0, var_68: any = 0, var_64: any = 0, var_60: any = 0, var_5c: any = 0, var_58: any = 0, var_54: any = 0, var_50: any = 0,
            var_4c: any = 0, var_48: any = 0, var_44: any = 0, var_40: any = 0, var_3c: any = 0, var_38: any = 0, var_34: any = 0, var_30: any = 0,
            var_2c: any = 0, var_28: any = 0, var_24: any = 0, var_20: any = 0, var_1c: any = 0, var_18: any = 0, var_14: any = 0, var_10: any = 0,
            var_c: any = 0, var_8: any = 0, var_4: any = 0;   // dword stack locals [ebp-N] (low word only)
        eax = 0;                                      // 0x44864d: xor eax, eax
        grid[0x0] = eax;                             // 0x448651: mov byte [ecx+0x0], al
        grid[0x11] = eax;                             // 0x448653: mov byte [ecx+0x11], al
        grid[0x22] = eax;                             // 0x448656: mov byte [ecx+0x22], al
        grid[0x33] = eax;                             // 0x448659: mov byte [ecx+0x33], al
        grid[0x44] = eax;                             // 0x44865c: mov byte [ecx+0x44], al
        grid[0x55] = eax;                             // 0x44865f: mov byte [ecx+0x55], al
        grid[0x66] = eax;                             // 0x448662: mov byte [ecx+0x66], al
        grid[0x77] = eax;                             // 0x448665: mov byte [ecx+0x77], al
        grid[0x88] = eax;                             // 0x448668: mov byte [ecx+0x88], al
        grid[0x99] = eax;                             // 0x44866e: mov byte [ecx+0x99], al
        grid[0xaa] = eax;                             // 0x448674: mov byte [ecx+0xaa], al
        grid[0xbb] = eax;                             // 0x44867a: mov byte [ecx+0xbb], al
        grid[0xcc] = eax;                             // 0x448680: mov byte [ecx+0xcc], al
        grid[0xdd] = eax;                             // 0x448686: mov byte [ecx+0xdd], al
        grid[0xee] = eax;                             // 0x44868c: mov byte [ecx+0xee], al
        grid[0xff] = eax;                             // 0x448692: mov byte [ecx+0xff], al
        grid[0x110] = eax;                             // 0x448698: mov byte [ecx+0x110], al
        grid[0x1] = eax;                             // 0x44869e: mov byte [ecx+0x1], al
        grid[0x12] = eax;                             // 0x4486a1: mov byte [ecx+0x12], al
        grid[0x23] = eax;                             // 0x4486a4: mov byte [ecx+0x23], al
        grid[0x34] = eax;                             // 0x4486a7: mov byte [ecx+0x34], al
        grid[0x45] = eax;                             // 0x4486aa: mov byte [ecx+0x45], al
        dx = lo16s(packedCenter);                             // 0x4486ad: mov dx, word [ebp+0x10]
        dx = lo16s(dx + -7);                        // 0x4486b1: add dx, -0x7
        var_74 = dx;                                // 0x4486b5: mov word ptr [ebp - 0x74], dx
        bx = hi16s(packedCenter);                             // 0x4486b9: mov bx, word [ebp+0x12]
        bx = lo16s(bx + -3);                        // 0x4486bd: add bx, -0x3
        var_72 = bx;                                // 0x4486c1: mov word ptr [ebp - 0x72], bx
        var_70 = dx;                                // 0x4486ca: mov dword ptr [ebp - 0x70], edx (only the low word is ever read back)
        // 0x4486c5..0x4486fa: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x56] = eax;                             // 0x4486ff..0x448701: mov ecx, edi; mov byte [ecx+0x56], al
        ax = var_70;                                // 0x448704: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x448707: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44870b: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -2);                        // 0x44870f: add dx, -0x2
        var_72 = dx;                                // 0x448713: mov word ptr [ebp - 0x72], dx
        var_68 = dx;                                // 0x44871c: mov dword ptr [ebp - 0x68], edx (only the low word is ever read back)
        // 0x448717..0x44874c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x67] = eax;                             // 0x448751..0x448753: mov ecx, edi; mov byte [ecx+0x67], al
        ax = var_70;                                // 0x448756: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x448759: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44875d: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -1);                        // 0x448761: dec dx
        var_72 = dx;                                // 0x448763: mov word ptr [ebp - 0x72], dx
        var_64 = dx;                                // 0x44876c: mov dword ptr [ebp - 0x64], edx (only the low word is ever read back)
        // 0x448767..0x44879c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x78] = eax;                             // 0x4487a1..0x4487a3: mov ecx, edi; mov byte [ecx+0x78], al
        ax = var_70;                                // 0x4487a6: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x4487a9: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x4487ad: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x4487b1: mov word ptr [ebp - 0x72], dx
        // 0x4487b5..0x4487e7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x89] = eax;                             // 0x4487ec..0x4487ee: mov ecx, edi; mov byte [ecx+0x89], al
        ax = var_70;                                // 0x4487f4: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x4487f7: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x4487fb: mov dx, word [ebp+0x12]
        dx = lo16s(dx + 1);                         // 0x4487ff: inc dx
        var_72 = dx;                                // 0x448801: mov word ptr [ebp - 0x72], dx
        var_60 = dx;                                // 0x44880a: mov dword ptr [ebp - 0x60], edx (only the low word is ever read back)
        // 0x448805..0x44883a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9a] = eax;                             // 0x44883f..0x448841: mov ecx, edi; mov byte [ecx+0x9a], al
        ax = var_70;                                // 0x448847: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x44884a: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44884e: mov dx, word [ebp+0x12]
        dx = lo16s(dx + 2);                         // 0x448852: add dx, 0x2
        var_72 = dx;                                // 0x448856: mov word ptr [ebp - 0x72], dx
        var_5c = dx;                                // 0x44885f: mov dword ptr [ebp - 0x5c], edx (only the low word is ever read back)
        // 0x44885a..0x44888f: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xab] = eax;                             // 0x448894..0x448896: mov ecx, edi; mov byte [ecx+0xab], al
        ax = var_70;                                // 0x44889c: mov eax, dword ptr [ebp - 0x70] (low word used)
        var_74 = ax;                                // 0x44889f: mov word ptr [ebp - 0x74], ax
        ax = hi16s(packedCenter);                             // 0x4488a3: mov ax, word [ebp+0x12]
        ax = lo16s(ax + 3);                         // 0x4488a7: add ax, 0x3
        var_72 = ax;                                // 0x4488ab: mov word ptr [ebp - 0x72], ax
        var_58 = ax;                                // 0x4488b4: mov dword ptr [ebp - 0x58], eax (only the low word is ever read back)
        // 0x4488af..0x4488e4: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xbc] = eax;                             // 0x4488e9..0x4488eb: mov ecx, edi; mov byte [ecx+0xbc], al
        grid[0xcd] = 0;                               // 0x4488f1: mov byte [ecx+0xcd], 0x0
        grid[0xde] = 0;                               // 0x4488f8: mov byte [ecx+0xde], 0x0
        grid[0xef] = 0;                               // 0x4488ff: mov byte [ecx+0xef], 0x0
        grid[0x100] = 0;                               // 0x448906: mov byte [ecx+0x100], 0x0
        grid[0x111] = 0;                               // 0x44890d: mov byte [ecx+0x111], 0x0
        grid[0x2] = 0;                               // 0x448914: mov byte [ecx+0x2], 0x0
        grid[0x13] = 0;                               // 0x448918: mov byte [ecx+0x13], 0x0
        grid[0x24] = 0;                               // 0x44891c: mov byte [ecx+0x24], 0x0
        ax = lo16s(packedCenter);                             // 0x448920: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -6);                        // 0x448924: add ax, -0x6
        var_74 = ax;                                // 0x448928: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44892c: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -5);                        // 0x448930: add dx, -0x5
        var_72 = dx;                                // 0x448934: mov word ptr [ebp - 0x72], dx
        var_54 = ax;                                // 0x44893d: mov dword ptr [ebp - 0x54], eax (only the low word is ever read back)
        var_50 = dx;                                // 0x448940: mov dword ptr [ebp - 0x50], edx (only the low word is ever read back)
        // 0x448938..0x448970: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x35] = eax;                             // 0x448975..0x448977: mov ecx, edi; mov byte [ecx+0x35], al
        ax = var_54;                                // 0x44897a: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x44897d: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x448981: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -4);                        // 0x448985: add dx, -0x4
        var_72 = dx;                                // 0x448989: mov word ptr [ebp - 0x72], dx
        var_4c = dx;                                // 0x448992: mov dword ptr [ebp - 0x4c], edx (only the low word is ever read back)
        // 0x44898d..0x4489c2: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x46] = eax;                             // 0x4489c7..0x4489c9: mov ecx, edi; mov byte [ecx+0x46], al
        ax = var_54;                                // 0x4489cc: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x4489cf: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x4489d3: mov word ptr [ebp - 0x72], bx
        // 0x4489d7..0x448a09: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x57] = eax;                             // 0x448a0e..0x448a10: mov ecx, edi; mov byte [ecx+0x57], al
        ax = var_54;                                // 0x448a13: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448a16: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x448a1a: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x448a1d: mov word ptr [ebp - 0x72], dx
        // 0x448a21..0x448a53: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x68] = eax;                             // 0x448a58..0x448a5a: mov ecx, edi; mov byte [ecx+0x68], al
        ax = var_54;                                // 0x448a5d: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448a60: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x448a64: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x448a67: mov word ptr [ebp - 0x72], dx
        // 0x448a6b..0x448a9d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x79] = eax;                             // 0x448aa2..0x448aa4: mov ecx, edi; mov byte [ecx+0x79], al
        ax = var_54;                                // 0x448aa7: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448aaa: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x448aae: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x448ab2: mov word ptr [ebp - 0x72], dx
        // 0x448ab6..0x448ae8: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8a] = eax;                             // 0x448aed..0x448aef: mov ecx, edi; mov byte [ecx+0x8a], al
        ax = var_54;                                // 0x448af5: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448af8: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x448afc: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x448aff: mov word ptr [ebp - 0x72], dx
        // 0x448b03..0x448b35: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9b] = eax;                             // 0x448b3a..0x448b3c: mov ecx, edi; mov byte [ecx+0x9b], al
        ax = var_54;                                // 0x448b42: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448b45: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x448b49: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x448b4c: mov word ptr [ebp - 0x72], dx
        // 0x448b50..0x448b82: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xac] = eax;                             // 0x448b87..0x448b89: mov ecx, edi; mov byte [ecx+0xac], al
        ax = var_54;                                // 0x448b8f: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448b92: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x448b96: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x448b99: mov word ptr [ebp - 0x72], dx
        // 0x448b9d..0x448bcf: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xbd] = eax;                             // 0x448bd4..0x448bd6: mov ecx, edi; mov byte [ecx+0xbd], al
        ax = var_54;                                // 0x448bdc: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448bdf: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x448be3: mov dx, word [ebp+0x12]
        dx = lo16s(dx + 4);                         // 0x448be7: add dx, 0x4
        var_72 = dx;                                // 0x448beb: mov word ptr [ebp - 0x72], dx
        var_48 = dx;                                // 0x448bf4: mov dword ptr [ebp - 0x48], edx (only the low word is ever read back)
        // 0x448bef..0x448c24: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xce] = eax;                             // 0x448c29..0x448c2b: mov ecx, edi; mov byte [ecx+0xce], al
        ax = var_54;                                // 0x448c31: mov eax, dword ptr [ebp - 0x54] (low word used)
        var_74 = ax;                                // 0x448c34: mov word ptr [ebp - 0x74], ax
        ax = hi16s(packedCenter);                             // 0x448c38: mov ax, word [ebp+0x12]
        ax = lo16s(ax + 5);                         // 0x448c3c: add ax, 0x5
        var_72 = ax;                                // 0x448c40: mov word ptr [ebp - 0x72], ax
        var_44 = ax;                                // 0x448c49: mov dword ptr [ebp - 0x44], eax (only the low word is ever read back)
        // 0x448c44..0x448c79: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xdf] = eax;                             // 0x448c7e..0x448c80: mov ecx, edi; mov byte [ecx+0xdf], al
        grid[0xf0] = 0;                               // 0x448c86: mov byte [ecx+0xf0], 0x0
        grid[0x101] = 0;                               // 0x448c8d: mov byte [ecx+0x101], 0x0
        grid[0x112] = 0;                               // 0x448c94: mov byte [ecx+0x112], 0x0
        grid[0x3] = 0;                               // 0x448c9b: mov byte [ecx+0x3], 0x0
        grid[0x14] = 0;                               // 0x448c9f: mov byte [ecx+0x14], 0x0
        ax = lo16s(packedCenter);                             // 0x448ca3: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -5);                        // 0x448ca7: add ax, -0x5
        var_74 = ax;                                // 0x448cab: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x448caf: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -6);                        // 0x448cb3: add dx, -0x6
        var_72 = dx;                                // 0x448cb7: mov word ptr [ebp - 0x72], dx
        var_40 = ax;                                // 0x448cc0: mov dword ptr [ebp - 0x40], eax (only the low word is ever read back)
        var_3c = dx;                                // 0x448cc3: mov dword ptr [ebp - 0x3c], edx (only the low word is ever read back)
        // 0x448cbb..0x448cf3: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x25] = eax;                             // 0x448cf8..0x448cfa: mov ecx, edi; mov byte [ecx+0x25], al
        ax = var_40;                                // 0x448cfd: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448d00: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x448d04: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x448d07: mov word ptr [ebp - 0x72], dx
        // 0x448d0b..0x448d3d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x36] = eax;                             // 0x448d42..0x448d44: mov ecx, edi; mov byte [ecx+0x36], al
        ax = var_40;                                // 0x448d47: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448d4a: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x448d4e: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x448d51: mov word ptr [ebp - 0x72], dx
        // 0x448d55..0x448d87: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x47] = eax;                             // 0x448d8c..0x448d8e: mov ecx, edi; mov byte [ecx+0x47], al
        ax = var_40;                                // 0x448d91: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448d94: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x448d98: mov word ptr [ebp - 0x72], bx
        // 0x448d9c..0x448dce: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x58] = eax;                             // 0x448dd3..0x448dd5: mov ecx, edi; mov byte [ecx+0x58], al
        ax = var_40;                                // 0x448dd8: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448ddb: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x448ddf: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x448de2: mov word ptr [ebp - 0x72], dx
        // 0x448de6..0x448e18: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x69] = eax;                             // 0x448e1d..0x448e1f: mov ecx, edi; mov byte [ecx+0x69], al
        ax = var_40;                                // 0x448e22: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448e25: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x448e29: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x448e2c: mov word ptr [ebp - 0x72], dx
        // 0x448e30..0x448e62: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7a] = eax;                             // 0x448e67..0x448e69: mov ecx, edi; mov byte [ecx+0x7a], al
        ax = var_40;                                // 0x448e6c: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448e6f: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x448e73: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x448e77: mov word ptr [ebp - 0x72], dx
        // 0x448e7b..0x448ead: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8b] = eax;                             // 0x448eb2..0x448eb4: mov ecx, edi; mov byte [ecx+0x8b], al
        ax = var_40;                                // 0x448eba: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448ebd: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x448ec1: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x448ec4: mov word ptr [ebp - 0x72], dx
        // 0x448ec8..0x448efa: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9c] = eax;                             // 0x448eff..0x448f01: mov ecx, edi; mov byte [ecx+0x9c], al
        ax = var_40;                                // 0x448f07: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448f0a: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x448f0e: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x448f11: mov word ptr [ebp - 0x72], dx
        // 0x448f15..0x448f47: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xad] = eax;                             // 0x448f4c..0x448f4e: mov ecx, edi; mov byte [ecx+0xad], al
        ax = var_40;                                // 0x448f54: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448f57: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x448f5b: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x448f5e: mov word ptr [ebp - 0x72], dx
        // 0x448f62..0x448f94: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xbe] = eax;                             // 0x448f99..0x448f9b: mov ecx, edi; mov byte [ecx+0xbe], al
        ax = var_40;                                // 0x448fa1: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448fa4: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x448fa8: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x448fab: mov word ptr [ebp - 0x72], dx
        // 0x448faf..0x448fe1: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xcf] = eax;                             // 0x448fe6..0x448fe8: mov ecx, edi; mov byte [ecx+0xcf], al
        ax = var_40;                                // 0x448fee: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x448ff1: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x448ff5: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x448ff8: mov word ptr [ebp - 0x72], dx
        // 0x448ffc..0x44902e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe0] = eax;                             // 0x449033..0x449035: mov ecx, edi; mov byte [ecx+0xe0], al
        ax = var_40;                                // 0x44903b: mov eax, dword ptr [ebp - 0x40] (low word used)
        var_74 = ax;                                // 0x44903e: mov word ptr [ebp - 0x74], ax
        ax = hi16s(packedCenter);                             // 0x449042: mov ax, word [ebp+0x12]
        ax = lo16s(ax + 6);                         // 0x449046: add ax, 0x6
        var_72 = ax;                                // 0x44904a: mov word ptr [ebp - 0x72], ax
        var_38 = ax;                                // 0x449053: mov dword ptr [ebp - 0x38], eax (only the low word is ever read back)
        // 0x44904e..0x449083: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf1] = eax;                             // 0x449088..0x44908a: mov ecx, edi; mov byte [ecx+0xf1], al
        grid[0x102] = 0;                               // 0x449090: mov byte [ecx+0x102], 0x0
        grid[0x113] = 0;                               // 0x449097: mov byte [ecx+0x113], 0x0
        grid[0x4] = 0;                               // 0x44909e: mov byte [ecx+0x4], 0x0
        grid[0x15] = 0;                               // 0x4490a2: mov byte [ecx+0x15], 0x0
        ax = lo16s(packedCenter);                             // 0x4490a6: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -4);                        // 0x4490aa: add ax, -0x4
        var_74 = ax;                                // 0x4490ae: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x4490b2: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x4490b5: mov word ptr [ebp - 0x72], dx
        var_34 = ax;                                // 0x4490be: mov dword ptr [ebp - 0x34], eax (only the low word is ever read back)
        // 0x4490b9..0x4490ee: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x26] = eax;                             // 0x4490f3..0x4490f5: mov ecx, edi; mov byte [ecx+0x26], al
        ax = var_34;                                // 0x4490f8: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x4490fb: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x4490ff: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x449102: mov word ptr [ebp - 0x72], dx
        // 0x449106..0x449138: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x37] = eax;                             // 0x44913d..0x44913f: mov ecx, edi; mov byte [ecx+0x37], al
        ax = var_34;                                // 0x449142: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x449145: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x449149: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44914c: mov word ptr [ebp - 0x72], dx
        // 0x449150..0x449182: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x48] = eax;                             // 0x449187..0x449189: mov ecx, edi; mov byte [ecx+0x48], al
        ax = var_34;                                // 0x44918c: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x44918f: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x449193: mov word ptr [ebp - 0x72], bx
        // 0x449197..0x4491c9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x59] = eax;                             // 0x4491ce..0x4491d0: mov ecx, edi; mov byte [ecx+0x59], al
        ax = var_34;                                // 0x4491d3: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x4491d6: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x4491da: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x4491dd: mov word ptr [ebp - 0x72], dx
        // 0x4491e1..0x449213: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6a] = eax;                             // 0x449218..0x44921a: mov ecx, edi; mov byte [ecx+0x6a], al
        ax = var_34;                                // 0x44921d: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x449220: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x449224: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x449227: mov word ptr [ebp - 0x72], dx
        // 0x44922b..0x44925d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7b] = eax;                             // 0x449262..0x449264: mov ecx, edi; mov byte [ecx+0x7b], al
        ax = var_34;                                // 0x449267: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x44926a: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44926e: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x449272: mov word ptr [ebp - 0x72], dx
        // 0x449276..0x4492a8: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8c] = eax;                             // 0x4492ad..0x4492af: mov ecx, edi; mov byte [ecx+0x8c], al
        ax = var_34;                                // 0x4492b5: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x4492b8: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x4492bc: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x4492bf: mov word ptr [ebp - 0x72], dx
        // 0x4492c3..0x4492f5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9d] = eax;                             // 0x4492fa..0x4492fc: mov ecx, edi; mov byte [ecx+0x9d], al
        ax = var_34;                                // 0x449302: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x449305: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x449309: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44930c: mov word ptr [ebp - 0x72], dx
        // 0x449310..0x449342: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xae] = eax;                             // 0x449347..0x449349: mov ecx, edi; mov byte [ecx+0xae], al
        ax = var_34;                                // 0x44934f: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x449352: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x449356: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x449359: mov word ptr [ebp - 0x72], dx
        // 0x44935d..0x44938f: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xbf] = eax;                             // 0x449394..0x449396: mov ecx, edi; mov byte [ecx+0xbf], al
        ax = var_34;                                // 0x44939c: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x44939f: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x4493a3: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x4493a6: mov word ptr [ebp - 0x72], dx
        // 0x4493aa..0x4493dc: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd0] = eax;                             // 0x4493e1..0x4493e3: mov ecx, edi; mov byte [ecx+0xd0], al
        ax = var_34;                                // 0x4493e9: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x4493ec: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x4493f0: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x4493f3: mov word ptr [ebp - 0x72], dx
        // 0x4493f7..0x449429: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe1] = eax;                             // 0x44942e..0x449430: mov ecx, edi; mov byte [ecx+0xe1], al
        ax = var_34;                                // 0x449436: mov eax, dword ptr [ebp - 0x34] (low word used)
        var_74 = ax;                                // 0x449439: mov word ptr [ebp - 0x74], ax
        ax = var_38;                                // 0x44943d: mov eax, dword ptr [ebp - 0x38] (low word used)
        var_72 = ax;                                // 0x449440: mov word ptr [ebp - 0x72], ax
        // 0x449444..0x449476: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf2] = eax;                             // 0x44947b..0x44947d: mov ecx, edi; mov byte [ecx+0xf2], al
        grid[0x103] = 0;                               // 0x449483: mov byte [ecx+0x103], 0x0
        grid[0x114] = 0;                               // 0x44948a: mov byte [ecx+0x114], 0x0
        grid[0x5] = 0;                               // 0x449491: mov byte [ecx+0x5], 0x0
        ax = lo16s(packedCenter);                             // 0x449495: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -3);                        // 0x449499: add ax, -0x3
        var_74 = ax;                                // 0x44949d: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x4494a1: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -7);                        // 0x4494a5: add dx, -0x7
        var_72 = dx;                                // 0x4494a9: mov word ptr [ebp - 0x72], dx
        var_30 = ax;                                // 0x4494b2: mov dword ptr [ebp - 0x30], eax (only the low word is ever read back)
        var_2c = dx;                                // 0x4494b5: mov dword ptr [ebp - 0x2c], edx (only the low word is ever read back)
        // 0x4494ad..0x4494e5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x16] = eax;                             // 0x4494ea..0x4494ec: mov ecx, edi; mov byte [ecx+0x16], al
        ax = var_30;                                // 0x4494ef: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4494f2: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x4494f6: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x4494f9: mov word ptr [ebp - 0x72], dx
        // 0x4494fd..0x44952f: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x27] = eax;                             // 0x449534..0x449536: mov ecx, edi; mov byte [ecx+0x27], al
        ax = var_30;                                // 0x449539: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x44953c: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x449540: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x449543: mov word ptr [ebp - 0x72], dx
        // 0x449547..0x449579: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x38] = eax;                             // 0x44957e..0x449580: mov ecx, edi; mov byte [ecx+0x38], al
        ax = var_30;                                // 0x449583: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x449586: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44958a: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44958d: mov word ptr [ebp - 0x72], dx
        // 0x449591..0x4495c3: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x49] = eax;                             // 0x4495c8..0x4495ca: mov ecx, edi; mov byte [ecx+0x49], al
        ax = var_30;                                // 0x4495cd: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4495d0: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x4495d4: mov word ptr [ebp - 0x72], bx
        // 0x4495d8..0x44960a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5a] = eax;                             // 0x44960f..0x449611: mov ecx, edi; mov byte [ecx+0x5a], al
        ax = var_30;                                // 0x449614: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x449617: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44961b: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44961e: mov word ptr [ebp - 0x72], dx
        // 0x449622..0x449654: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6b] = eax;                             // 0x449659..0x44965b: mov ecx, edi; mov byte [ecx+0x6b], al
        ax = var_30;                                // 0x44965e: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x449661: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x449665: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x449668: mov word ptr [ebp - 0x72], dx
        // 0x44966c..0x44969e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7c] = eax;                             // 0x4496a3..0x4496a5: mov ecx, edi; mov byte [ecx+0x7c], al
        ax = var_30;                                // 0x4496a8: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4496ab: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x4496af: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x4496b3: mov word ptr [ebp - 0x72], dx
        // 0x4496b7..0x4496e9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8d] = eax;                             // 0x4496ee..0x4496f0: mov ecx, edi; mov byte [ecx+0x8d], al
        ax = var_30;                                // 0x4496f6: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4496f9: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x4496fd: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x449700: mov word ptr [ebp - 0x72], dx
        // 0x449704..0x449736: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9e] = eax;                             // 0x44973b..0x44973d: mov ecx, edi; mov byte [ecx+0x9e], al
        ax = var_30;                                // 0x449743: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x449746: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44974a: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44974d: mov word ptr [ebp - 0x72], dx
        // 0x449751..0x449783: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xaf] = eax;                             // 0x449788..0x44978a: mov ecx, edi; mov byte [ecx+0xaf], al
        ax = var_30;                                // 0x449790: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x449793: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x449797: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44979a: mov word ptr [ebp - 0x72], dx
        // 0x44979e..0x4497d0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc0] = eax;                             // 0x4497d5..0x4497d7: mov ecx, edi; mov byte [ecx+0xc0], al
        ax = var_30;                                // 0x4497dd: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4497e0: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x4497e4: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x4497e7: mov word ptr [ebp - 0x72], dx
        // 0x4497eb..0x44981d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd1] = eax;                             // 0x449822..0x449824: mov ecx, edi; mov byte [ecx+0xd1], al
        ax = var_30;                                // 0x44982a: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x44982d: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x449831: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x449834: mov word ptr [ebp - 0x72], dx
        // 0x449838..0x44986a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe2] = eax;                             // 0x44986f..0x449871: mov ecx, edi; mov byte [ecx+0xe2], al
        ax = var_30;                                // 0x449877: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x44987a: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44987e: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x449881: mov word ptr [ebp - 0x72], dx
        // 0x449885..0x4498b7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf3] = eax;                             // 0x4498bc..0x4498be: mov ecx, edi; mov byte [ecx+0xf3], al
        ax = var_30;                                // 0x4498c4: mov eax, dword ptr [ebp - 0x30] (low word used)
        var_74 = ax;                                // 0x4498c7: mov word ptr [ebp - 0x74], ax
        ax = hi16s(packedCenter);                             // 0x4498cb: mov ax, word [ebp+0x12]
        ax = lo16s(ax + 7);                         // 0x4498cf: add ax, 0x7
        var_72 = ax;                                // 0x4498d3: mov word ptr [ebp - 0x72], ax
        var_28 = ax;                                // 0x4498dc: mov dword ptr [ebp - 0x28], eax (only the low word is ever read back)
        // 0x4498d7..0x44990c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x104] = eax;                             // 0x449911..0x449913: mov ecx, edi; mov byte [ecx+0x104], al
        grid[0x115] = 0;                               // 0x449919: mov byte [ecx+0x115], 0x0
        grid[0x6] = 0;                               // 0x449920: mov byte [ecx+0x6], 0x0
        ax = lo16s(packedCenter);                             // 0x449924: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -2);                        // 0x449928: add ax, -0x2
        var_74 = ax;                                // 0x44992c: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x449930: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x449933: mov word ptr [ebp - 0x72], dx
        var_24 = ax;                                // 0x44993c: mov dword ptr [ebp - 0x24], eax (only the low word is ever read back)
        // 0x449937..0x44996c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x17] = eax;                             // 0x449971..0x449973: mov ecx, edi; mov byte [ecx+0x17], al
        ax = var_24;                                // 0x449976: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449979: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44997d: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x449980: mov word ptr [ebp - 0x72], dx
        // 0x449984..0x4499b6: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x28] = eax;                             // 0x4499bb..0x4499bd: mov ecx, edi; mov byte [ecx+0x28], al
        ax = var_24;                                // 0x4499c0: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x4499c3: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x4499c7: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x4499ca: mov word ptr [ebp - 0x72], dx
        // 0x4499ce..0x449a00: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x39] = eax;                             // 0x449a05..0x449a07: mov ecx, edi; mov byte [ecx+0x39], al
        ax = var_24;                                // 0x449a0a: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449a0d: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x449a11: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x449a14: mov word ptr [ebp - 0x72], dx
        // 0x449a18..0x449a4a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4a] = eax;                             // 0x449a4f..0x449a51: mov ecx, edi; mov byte [ecx+0x4a], al
        ax = var_24;                                // 0x449a54: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449a57: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x449a5b: mov word ptr [ebp - 0x72], bx
        // 0x449a5f..0x449a91: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5b] = eax;                             // 0x449a96..0x449a98: mov ecx, edi; mov byte [ecx+0x5b], al
        ax = var_24;                                // 0x449a9b: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449a9e: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x449aa2: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x449aa5: mov word ptr [ebp - 0x72], dx
        // 0x449aa9..0x449adb: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6c] = eax;                             // 0x449ae0..0x449ae2: mov ecx, edi; mov byte [ecx+0x6c], al
        ax = var_24;                                // 0x449ae5: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449ae8: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x449aec: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x449aef: mov word ptr [ebp - 0x72], dx
        // 0x449af3..0x449b25: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7d] = eax;                             // 0x449b2a..0x449b2c: mov ecx, edi; mov byte [ecx+0x7d], al
        ax = var_24;                                // 0x449b2f: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449b32: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x449b36: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x449b3a: mov word ptr [ebp - 0x72], dx
        // 0x449b3e..0x449b70: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8e] = eax;                             // 0x449b75..0x449b77: mov ecx, edi; mov byte [ecx+0x8e], al
        ax = var_24;                                // 0x449b7d: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449b80: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x449b84: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x449b87: mov word ptr [ebp - 0x72], dx
        // 0x449b8b..0x449bbd: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x9f] = eax;                             // 0x449bc2..0x449bc4: mov ecx, edi; mov byte [ecx+0x9f], al
        ax = var_24;                                // 0x449bca: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449bcd: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x449bd1: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x449bd4: mov word ptr [ebp - 0x72], dx
        // 0x449bd8..0x449c0a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb0] = eax;                             // 0x449c0f..0x449c11: mov ecx, edi; mov byte [ecx+0xb0], al
        ax = var_24;                                // 0x449c17: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449c1a: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x449c1e: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x449c21: mov word ptr [ebp - 0x72], dx
        // 0x449c25..0x449c57: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc1] = eax;                             // 0x449c5c..0x449c5e: mov ecx, edi; mov byte [ecx+0xc1], al
        ax = var_24;                                // 0x449c64: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449c67: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x449c6b: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x449c6e: mov word ptr [ebp - 0x72], dx
        // 0x449c72..0x449ca4: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd2] = eax;                             // 0x449ca9..0x449cab: mov ecx, edi; mov byte [ecx+0xd2], al
        ax = var_24;                                // 0x449cb1: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449cb4: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x449cb8: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x449cbb: mov word ptr [ebp - 0x72], dx
        // 0x449cbf..0x449cf1: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe3] = eax;                             // 0x449cf6..0x449cf8: mov ecx, edi; mov byte [ecx+0xe3], al
        ax = var_24;                                // 0x449cfe: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449d01: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x449d05: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x449d08: mov word ptr [ebp - 0x72], dx
        // 0x449d0c..0x449d3e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf4] = eax;                             // 0x449d43..0x449d45: mov ecx, edi; mov byte [ecx+0xf4], al
        ax = var_24;                                // 0x449d4b: mov eax, dword ptr [ebp - 0x24] (low word used)
        var_74 = ax;                                // 0x449d4e: mov word ptr [ebp - 0x74], ax
        ax = var_28;                                // 0x449d52: mov eax, dword ptr [ebp - 0x28] (low word used)
        var_72 = ax;                                // 0x449d55: mov word ptr [ebp - 0x72], ax
        // 0x449d59..0x449d8b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x105] = eax;                             // 0x449d90..0x449d92: mov ecx, edi; mov byte [ecx+0x105], al
        grid[0x116] = 0;                               // 0x449d98: mov byte [ecx+0x116], 0x0
        grid[0x7] = 0;                               // 0x449d9f: mov byte [ecx+0x7], 0x0
        ax = lo16s(packedCenter);                             // 0x449da3: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -1);                        // 0x449da7: dec ax
        var_74 = ax;                                // 0x449da9: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x449dad: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x449db0: mov word ptr [ebp - 0x72], dx
        var_20 = ax;                                // 0x449db9: mov dword ptr [ebp - 0x20], eax (only the low word is ever read back)
        // 0x449db4..0x449de9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x18] = eax;                             // 0x449dee..0x449df0: mov ecx, edi; mov byte [ecx+0x18], al
        ax = var_20;                                // 0x449df3: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449df6: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x449dfa: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x449dfd: mov word ptr [ebp - 0x72], dx
        // 0x449e01..0x449e33: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x29] = eax;                             // 0x449e38..0x449e3a: mov ecx, edi; mov byte [ecx+0x29], al
        ax = var_20;                                // 0x449e3d: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449e40: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x449e44: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x449e47: mov word ptr [ebp - 0x72], dx
        // 0x449e4b..0x449e7d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3a] = eax;                             // 0x449e82..0x449e84: mov ecx, edi; mov byte [ecx+0x3a], al
        ax = var_20;                                // 0x449e87: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449e8a: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x449e8e: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x449e91: mov word ptr [ebp - 0x72], dx
        // 0x449e95..0x449ec7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4b] = eax;                             // 0x449ecc..0x449ece: mov ecx, edi; mov byte [ecx+0x4b], al
        ax = var_20;                                // 0x449ed1: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449ed4: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x449ed8: mov word ptr [ebp - 0x72], bx
        // 0x449edc..0x449f0e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5c] = eax;                             // 0x449f13..0x449f15: mov ecx, edi; mov byte [ecx+0x5c], al
        ax = var_20;                                // 0x449f18: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449f1b: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x449f1f: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x449f22: mov word ptr [ebp - 0x72], dx
        // 0x449f26..0x449f58: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6d] = eax;                             // 0x449f5d..0x449f5f: mov ecx, edi; mov byte [ecx+0x6d], al
        ax = var_20;                                // 0x449f62: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449f65: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x449f69: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x449f6c: mov word ptr [ebp - 0x72], dx
        // 0x449f70..0x449fa2: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7e] = eax;                             // 0x449fa7..0x449fa9: mov ecx, edi; mov byte [ecx+0x7e], al
        ax = var_20;                                // 0x449fac: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449faf: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x449fb3: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x449fb7: mov word ptr [ebp - 0x72], dx
        // 0x449fbb..0x449fed: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x8f] = eax;                             // 0x449ff2..0x449ff4: mov ecx, edi; mov byte [ecx+0x8f], al
        ax = var_20;                                // 0x449ffa: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x449ffd: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44a001: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44a004: mov word ptr [ebp - 0x72], dx
        // 0x44a008..0x44a03a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa0] = eax;                             // 0x44a03f..0x44a041: mov ecx, edi; mov byte [ecx+0xa0], al
        ax = var_20;                                // 0x44a047: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a04a: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44a04e: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44a051: mov word ptr [ebp - 0x72], dx
        // 0x44a055..0x44a087: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb1] = eax;                             // 0x44a08c..0x44a08e: mov ecx, edi; mov byte [ecx+0xb1], al
        ax = var_20;                                // 0x44a094: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a097: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44a09b: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44a09e: mov word ptr [ebp - 0x72], dx
        // 0x44a0a2..0x44a0d4: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc2] = eax;                             // 0x44a0d9..0x44a0db: mov ecx, edi; mov byte [ecx+0xc2], al
        ax = var_20;                                // 0x44a0e1: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a0e4: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44a0e8: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44a0eb: mov word ptr [ebp - 0x72], dx
        // 0x44a0ef..0x44a121: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd3] = eax;                             // 0x44a126..0x44a128: mov ecx, edi; mov byte [ecx+0xd3], al
        ax = var_20;                                // 0x44a12e: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a131: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44a135: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44a138: mov word ptr [ebp - 0x72], dx
        // 0x44a13c..0x44a16e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe4] = eax;                             // 0x44a173..0x44a175: mov ecx, edi; mov byte [ecx+0xe4], al
        ax = var_20;                                // 0x44a17b: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a17e: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44a182: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x44a185: mov word ptr [ebp - 0x72], dx
        // 0x44a189..0x44a1bb: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf5] = eax;                             // 0x44a1c0..0x44a1c2: mov ecx, edi; mov byte [ecx+0xf5], al
        ax = var_20;                                // 0x44a1c8: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_74 = ax;                                // 0x44a1cb: mov word ptr [ebp - 0x74], ax
        ax = var_28;                                // 0x44a1cf: mov eax, dword ptr [ebp - 0x28] (low word used)
        var_72 = ax;                                // 0x44a1d2: mov word ptr [ebp - 0x72], ax
        // 0x44a1d6..0x44a208: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x106] = eax;                             // 0x44a20d..0x44a20f: mov ecx, edi; mov byte [ecx+0x106], al
        grid[0x117] = 0;                               // 0x44a215: mov byte [ecx+0x117], 0x0
        grid[0x8] = 0;                               // 0x44a21c: mov byte [ecx+0x8], 0x0
        ax = lo16s(packedCenter);                             // 0x44a220: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a224: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x44a228: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x44a22b: mov word ptr [ebp - 0x72], dx
        // 0x44a22f..0x44a261: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x19] = eax;                             // 0x44a266..0x44a268: mov ecx, edi; mov byte [ecx+0x19], al
        ax = lo16s(packedCenter);                             // 0x44a26b: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a26f: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44a273: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44a276: mov word ptr [ebp - 0x72], dx
        // 0x44a27a..0x44a2ac: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2a] = eax;                             // 0x44a2b1..0x44a2b3: mov ecx, edi; mov byte [ecx+0x2a], al
        ax = lo16s(packedCenter);                             // 0x44a2b6: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a2ba: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44a2be: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44a2c1: mov word ptr [ebp - 0x72], dx
        // 0x44a2c5..0x44a2f7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3b] = eax;                             // 0x44a2fc..0x44a2fe: mov ecx, edi; mov byte [ecx+0x3b], al
        ax = lo16s(packedCenter);                             // 0x44a301: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a305: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44a309: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44a30c: mov word ptr [ebp - 0x72], dx
        // 0x44a310..0x44a342: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4c] = eax;                             // 0x44a347..0x44a349: mov ecx, edi; mov byte [ecx+0x4c], al
        ax = lo16s(packedCenter);                             // 0x44a34c: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a350: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44a354: mov word ptr [ebp - 0x72], bx
        // 0x44a358..0x44a38a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5d] = eax;                             // 0x44a38f..0x44a391: mov ecx, edi; mov byte [ecx+0x5d], al
        ax = lo16s(packedCenter);                             // 0x44a394: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a398: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44a39c: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44a39f: mov word ptr [ebp - 0x72], dx
        // 0x44a3a3..0x44a3d5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6e] = eax;                             // 0x44a3da..0x44a3dc: mov ecx, edi; mov byte [ecx+0x6e], al
        ax = lo16s(packedCenter);                             // 0x44a3df: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a3e3: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44a3e7: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44a3ea: mov word ptr [ebp - 0x72], dx
        // 0x44a3ee..0x44a420: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x7f] = eax;                             // 0x44a425..0x44a427: mov ecx, edi; mov byte [ecx+0x7f], al
        ax = lo16s(packedCenter);                             // 0x44a42a: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a42e: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44a432: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44a436: mov word ptr [ebp - 0x72], dx
        // 0x44a43a..0x44a46c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x90] = eax;                             // 0x44a471..0x44a473: mov ecx, edi; mov byte [ecx+0x90], al
        ax = lo16s(packedCenter);                             // 0x44a479: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a47d: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44a481: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44a484: mov word ptr [ebp - 0x72], dx
        // 0x44a488..0x44a4ba: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa1] = eax;                             // 0x44a4bf..0x44a4c1: mov ecx, edi; mov byte [ecx+0xa1], al
        ax = lo16s(packedCenter);                             // 0x44a4c7: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a4cb: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44a4cf: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44a4d2: mov word ptr [ebp - 0x72], dx
        // 0x44a4d6..0x44a508: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb2] = eax;                             // 0x44a50d..0x44a50f: mov ecx, edi; mov byte [ecx+0xb2], al
        ax = lo16s(packedCenter);                             // 0x44a515: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a519: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44a51d: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44a520: mov word ptr [ebp - 0x72], dx
        // 0x44a524..0x44a556: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc3] = eax;                             // 0x44a55b..0x44a55d: mov ecx, edi; mov byte [ecx+0xc3], al
        ax = lo16s(packedCenter);                             // 0x44a563: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a567: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44a56b: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44a56e: mov word ptr [ebp - 0x72], dx
        // 0x44a572..0x44a5a4: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd4] = eax;                             // 0x44a5a9..0x44a5ab: mov ecx, edi; mov byte [ecx+0xd4], al
        ax = lo16s(packedCenter);                             // 0x44a5b1: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a5b5: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44a5b9: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44a5bc: mov word ptr [ebp - 0x72], dx
        // 0x44a5c0..0x44a5f2: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe5] = eax;                             // 0x44a5f7..0x44a5f9: mov ecx, edi; mov byte [ecx+0xe5], al
        ax = lo16s(packedCenter);                             // 0x44a5ff: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a603: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44a607: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x44a60a: mov word ptr [ebp - 0x72], dx
        // 0x44a60e..0x44a640: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf6] = eax;                             // 0x44a645..0x44a647: mov ecx, edi; mov byte [ecx+0xf6], al
        ax = lo16s(packedCenter);                             // 0x44a64d: mov ax, word [ebp+0x10]
        var_74 = ax;                                // 0x44a651: mov word ptr [ebp - 0x74], ax
        dx = var_28;                                // 0x44a655: mov edx, dword ptr [ebp - 0x28] (low word used)
        var_72 = dx;                                // 0x44a658: mov word ptr [ebp - 0x72], dx
        // 0x44a65c..0x44a68e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x107] = eax;                             // 0x44a693..0x44a695: mov ecx, edi; mov byte [ecx+0x107], al
        grid[0x118] = 0;                               // 0x44a69b: mov byte [ecx+0x118], 0x0
        grid[0x9] = 0;                               // 0x44a6a2: mov byte [ecx+0x9], 0x0
        ax = lo16s(packedCenter);                             // 0x44a6a6: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 1);                         // 0x44a6aa: inc ax
        var_74 = ax;                                // 0x44a6ac: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x44a6b0: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x44a6b3: mov word ptr [ebp - 0x72], dx
        var_1c = ax;                                // 0x44a6bc: mov dword ptr [ebp - 0x1c], eax (only the low word is ever read back)
        // 0x44a6b7..0x44a6ec: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x1a] = eax;                             // 0x44a6f1..0x44a6f3: mov ecx, edi; mov byte [ecx+0x1a], al
        ax = var_1c;                                // 0x44a6f6: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a6f9: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44a6fd: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44a700: mov word ptr [ebp - 0x72], dx
        // 0x44a704..0x44a736: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2b] = eax;                             // 0x44a73b..0x44a73d: mov ecx, edi; mov byte [ecx+0x2b], al
        ax = var_1c;                                // 0x44a740: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a743: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44a747: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44a74a: mov word ptr [ebp - 0x72], dx
        // 0x44a74e..0x44a780: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3c] = eax;                             // 0x44a785..0x44a787: mov ecx, edi; mov byte [ecx+0x3c], al
        ax = var_1c;                                // 0x44a78a: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a78d: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44a791: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44a794: mov word ptr [ebp - 0x72], dx
        // 0x44a798..0x44a7ca: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4d] = eax;                             // 0x44a7cf..0x44a7d1: mov ecx, edi; mov byte [ecx+0x4d], al
        ax = var_1c;                                // 0x44a7d4: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a7d7: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44a7db: mov word ptr [ebp - 0x72], bx
        // 0x44a7df..0x44a811: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5e] = eax;                             // 0x44a816..0x44a818: mov ecx, edi; mov byte [ecx+0x5e], al
        ax = var_1c;                                // 0x44a81b: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a81e: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44a822: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44a825: mov word ptr [ebp - 0x72], dx
        // 0x44a829..0x44a85b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x6f] = eax;                             // 0x44a860..0x44a862: mov ecx, edi; mov byte [ecx+0x6f], al
        ax = var_1c;                                // 0x44a865: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a868: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44a86c: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44a86f: mov word ptr [ebp - 0x72], dx
        // 0x44a873..0x44a8a5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x80] = eax;                             // 0x44a8aa..0x44a8ac: mov ecx, edi; mov byte [ecx+0x80], al
        ax = var_1c;                                // 0x44a8b2: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a8b5: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44a8b9: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44a8bd: mov word ptr [ebp - 0x72], dx
        // 0x44a8c1..0x44a8f3: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x91] = eax;                             // 0x44a8f8..0x44a8fa: mov ecx, edi; mov byte [ecx+0x91], al
        ax = var_1c;                                // 0x44a900: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a903: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44a907: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44a90a: mov word ptr [ebp - 0x72], dx
        // 0x44a90e..0x44a940: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa2] = eax;                             // 0x44a945..0x44a947: mov ecx, edi; mov byte [ecx+0xa2], al
        ax = var_1c;                                // 0x44a94d: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a950: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44a954: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44a957: mov word ptr [ebp - 0x72], dx
        // 0x44a95b..0x44a98d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb3] = eax;                             // 0x44a992..0x44a994: mov ecx, edi; mov byte [ecx+0xb3], al
        ax = var_1c;                                // 0x44a99a: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a99d: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44a9a1: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44a9a4: mov word ptr [ebp - 0x72], dx
        // 0x44a9a8..0x44a9da: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc4] = eax;                             // 0x44a9df..0x44a9e1: mov ecx, edi; mov byte [ecx+0xc4], al
        ax = var_1c;                                // 0x44a9e7: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44a9ea: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44a9ee: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44a9f1: mov word ptr [ebp - 0x72], dx
        // 0x44a9f5..0x44aa27: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd5] = eax;                             // 0x44aa2c..0x44aa2e: mov ecx, edi; mov byte [ecx+0xd5], al
        ax = var_1c;                                // 0x44aa34: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44aa37: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44aa3b: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44aa3e: mov word ptr [ebp - 0x72], dx
        // 0x44aa42..0x44aa74: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe6] = eax;                             // 0x44aa79..0x44aa7b: mov ecx, edi; mov byte [ecx+0xe6], al
        ax = var_1c;                                // 0x44aa81: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44aa84: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44aa88: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x44aa8b: mov word ptr [ebp - 0x72], dx
        // 0x44aa8f..0x44aac1: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf7] = eax;                             // 0x44aac6..0x44aac8: mov ecx, edi; mov byte [ecx+0xf7], al
        ax = var_1c;                                // 0x44aace: mov eax, dword ptr [ebp - 0x1c] (low word used)
        var_74 = ax;                                // 0x44aad1: mov word ptr [ebp - 0x74], ax
        ax = var_28;                                // 0x44aad5: mov eax, dword ptr [ebp - 0x28] (low word used)
        var_72 = ax;                                // 0x44aad8: mov word ptr [ebp - 0x72], ax
        // 0x44aadc..0x44ab0e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x108] = eax;                             // 0x44ab13..0x44ab15: mov ecx, edi; mov byte [ecx+0x108], al
        grid[0x119] = 0;                               // 0x44ab1b: mov byte [ecx+0x119], 0x0
        grid[0xa] = 0;                               // 0x44ab22: mov byte [ecx+0xa], 0x0
        ax = lo16s(packedCenter);                             // 0x44ab26: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 2);                         // 0x44ab2a: add ax, 0x2
        var_74 = ax;                                // 0x44ab2e: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x44ab32: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x44ab35: mov word ptr [ebp - 0x72], dx
        var_18 = ax;                                // 0x44ab3e: mov dword ptr [ebp - 0x18], eax (only the low word is ever read back)
        // 0x44ab39..0x44ab6e: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x1b] = eax;                             // 0x44ab73..0x44ab75: mov ecx, edi; mov byte [ecx+0x1b], al
        ax = var_18;                                // 0x44ab78: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ab7b: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44ab7f: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44ab82: mov word ptr [ebp - 0x72], dx
        // 0x44ab86..0x44abb8: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2c] = eax;                             // 0x44abbd..0x44abbf: mov ecx, edi; mov byte [ecx+0x2c], al
        ax = var_18;                                // 0x44abc2: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44abc5: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44abc9: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44abcc: mov word ptr [ebp - 0x72], dx
        // 0x44abd0..0x44ac02: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3d] = eax;                             // 0x44ac07..0x44ac09: mov ecx, edi; mov byte [ecx+0x3d], al
        ax = var_18;                                // 0x44ac0c: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ac0f: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44ac13: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44ac16: mov word ptr [ebp - 0x72], dx
        // 0x44ac1a..0x44ac4c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4e] = eax;                             // 0x44ac51..0x44ac53: mov ecx, edi; mov byte [ecx+0x4e], al
        ax = var_18;                                // 0x44ac56: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ac59: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44ac5d: mov word ptr [ebp - 0x72], bx
        // 0x44ac61..0x44ac93: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x5f] = eax;                             // 0x44ac98..0x44ac9a: mov ecx, edi; mov byte [ecx+0x5f], al
        ax = var_18;                                // 0x44ac9d: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44aca0: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44aca4: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44aca7: mov word ptr [ebp - 0x72], dx
        // 0x44acab..0x44acdd: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x70] = eax;                             // 0x44ace2..0x44ace4: mov ecx, edi; mov byte [ecx+0x70], al
        ax = var_18;                                // 0x44ace7: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44acea: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44acee: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44acf1: mov word ptr [ebp - 0x72], dx
        // 0x44acf5..0x44ad27: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x81] = eax;                             // 0x44ad2c..0x44ad2e: mov ecx, edi; mov byte [ecx+0x81], al
        ax = var_18;                                // 0x44ad34: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ad37: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44ad3b: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44ad3f: mov word ptr [ebp - 0x72], dx
        // 0x44ad43..0x44ad75: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x92] = eax;                             // 0x44ad7a..0x44ad7c: mov ecx, edi; mov byte [ecx+0x92], al
        ax = var_18;                                // 0x44ad82: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ad85: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44ad89: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44ad8c: mov word ptr [ebp - 0x72], dx
        // 0x44ad90..0x44adc2: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa3] = eax;                             // 0x44adc7..0x44adc9: mov ecx, edi; mov byte [ecx+0xa3], al
        ax = var_18;                                // 0x44adcf: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44add2: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44add6: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44add9: mov word ptr [ebp - 0x72], dx
        // 0x44addd..0x44ae0f: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb4] = eax;                             // 0x44ae14..0x44ae16: mov ecx, edi; mov byte [ecx+0xb4], al
        ax = var_18;                                // 0x44ae1c: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ae1f: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44ae23: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44ae26: mov word ptr [ebp - 0x72], dx
        // 0x44ae2a..0x44ae5c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc5] = eax;                             // 0x44ae61..0x44ae63: mov ecx, edi; mov byte [ecx+0xc5], al
        ax = var_18;                                // 0x44ae69: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44ae6c: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44ae70: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44ae73: mov word ptr [ebp - 0x72], dx
        // 0x44ae77..0x44aea9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd6] = eax;                             // 0x44aeae..0x44aeb0: mov ecx, edi; mov byte [ecx+0xd6], al
        ax = var_18;                                // 0x44aeb6: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44aeb9: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44aebd: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44aec0: mov word ptr [ebp - 0x72], dx
        // 0x44aec4..0x44aef6: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe7] = eax;                             // 0x44aefb..0x44aefd: mov ecx, edi; mov byte [ecx+0xe7], al
        ax = var_18;                                // 0x44af03: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44af06: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44af0a: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x44af0d: mov word ptr [ebp - 0x72], dx
        // 0x44af11..0x44af43: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf8] = eax;                             // 0x44af48..0x44af4a: mov ecx, edi; mov byte [ecx+0xf8], al
        ax = var_18;                                // 0x44af50: mov eax, dword ptr [ebp - 0x18] (low word used)
        var_74 = ax;                                // 0x44af53: mov word ptr [ebp - 0x74], ax
        ax = var_28;                                // 0x44af57: mov eax, dword ptr [ebp - 0x28] (low word used)
        var_72 = ax;                                // 0x44af5a: mov word ptr [ebp - 0x72], ax
        // 0x44af5e..0x44af90: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x109] = eax;                             // 0x44af95..0x44af97: mov ecx, edi; mov byte [ecx+0x109], al
        grid[0x11a] = 0;                               // 0x44af9d: mov byte [ecx+0x11a], 0x0
        grid[0xb] = 0;                               // 0x44afa4: mov byte [ecx+0xb], 0x0
        ax = lo16s(packedCenter);                             // 0x44afa8: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 3);                         // 0x44afac: add ax, 0x3
        var_74 = ax;                                // 0x44afb0: mov word ptr [ebp - 0x74], ax
        dx = var_2c;                                // 0x44afb4: mov edx, dword ptr [ebp - 0x2c] (low word used)
        var_72 = dx;                                // 0x44afb7: mov word ptr [ebp - 0x72], dx
        var_14 = ax;                                // 0x44afc0: mov dword ptr [ebp - 0x14], eax (only the low word is ever read back)
        // 0x44afbb..0x44aff0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x1c] = eax;                             // 0x44aff5..0x44aff7: mov ecx, edi; mov byte [ecx+0x1c], al
        ax = var_14;                                // 0x44affa: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44affd: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44b001: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44b004: mov word ptr [ebp - 0x72], dx
        // 0x44b008..0x44b03a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2d] = eax;                             // 0x44b03f..0x44b041: mov ecx, edi; mov byte [ecx+0x2d], al
        ax = var_14;                                // 0x44b044: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b047: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44b04b: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44b04e: mov word ptr [ebp - 0x72], dx
        // 0x44b052..0x44b084: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3e] = eax;                             // 0x44b089..0x44b08b: mov ecx, edi; mov byte [ecx+0x3e], al
        ax = var_14;                                // 0x44b08e: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b091: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44b095: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44b098: mov word ptr [ebp - 0x72], dx
        // 0x44b09c..0x44b0ce: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x4f] = eax;                             // 0x44b0d3..0x44b0d5: mov ecx, edi; mov byte [ecx+0x4f], al
        ax = var_14;                                // 0x44b0d8: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b0db: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44b0df: mov word ptr [ebp - 0x72], bx
        // 0x44b0e3..0x44b115: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x60] = eax;                             // 0x44b11a..0x44b11c: mov ecx, edi; mov byte [ecx+0x60], al
        ax = var_14;                                // 0x44b11f: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b122: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44b126: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44b129: mov word ptr [ebp - 0x72], dx
        // 0x44b12d..0x44b15f: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x71] = eax;                             // 0x44b164..0x44b166: mov ecx, edi; mov byte [ecx+0x71], al
        ax = var_14;                                // 0x44b169: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b16c: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44b170: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44b173: mov word ptr [ebp - 0x72], dx
        // 0x44b177..0x44b1a9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x82] = eax;                             // 0x44b1ae..0x44b1b0: mov ecx, edi; mov byte [ecx+0x82], al
        ax = var_14;                                // 0x44b1b6: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b1b9: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44b1bd: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44b1c1: mov word ptr [ebp - 0x72], dx
        // 0x44b1c5..0x44b1f7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x93] = eax;                             // 0x44b1fc..0x44b1fe: mov ecx, edi; mov byte [ecx+0x93], al
        ax = var_14;                                // 0x44b204: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b207: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44b20b: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44b20e: mov word ptr [ebp - 0x72], dx
        // 0x44b212..0x44b244: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa4] = eax;                             // 0x44b249..0x44b24b: mov ecx, edi; mov byte [ecx+0xa4], al
        ax = var_14;                                // 0x44b251: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b254: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44b258: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44b25b: mov word ptr [ebp - 0x72], dx
        // 0x44b25f..0x44b291: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb5] = eax;                             // 0x44b296..0x44b298: mov ecx, edi; mov byte [ecx+0xb5], al
        ax = var_14;                                // 0x44b29e: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b2a1: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44b2a5: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44b2a8: mov word ptr [ebp - 0x72], dx
        // 0x44b2ac..0x44b2de: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc6] = eax;                             // 0x44b2e3..0x44b2e5: mov ecx, edi; mov byte [ecx+0xc6], al
        ax = var_14;                                // 0x44b2eb: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b2ee: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44b2f2: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44b2f5: mov word ptr [ebp - 0x72], dx
        // 0x44b2f9..0x44b32b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd7] = eax;                             // 0x44b330..0x44b332: mov ecx, edi; mov byte [ecx+0xd7], al
        ax = var_14;                                // 0x44b338: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b33b: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44b33f: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44b342: mov word ptr [ebp - 0x72], dx
        // 0x44b346..0x44b378: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe8] = eax;                             // 0x44b37d..0x44b37f: mov ecx, edi; mov byte [ecx+0xe8], al
        ax = var_14;                                // 0x44b385: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b388: mov word ptr [ebp - 0x74], ax
        dx = var_38;                                // 0x44b38c: mov edx, dword ptr [ebp - 0x38] (low word used)
        var_72 = dx;                                // 0x44b38f: mov word ptr [ebp - 0x72], dx
        // 0x44b393..0x44b3c5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xf9] = eax;                             // 0x44b3ca..0x44b3cc: mov ecx, edi; mov byte [ecx+0xf9], al
        ax = var_14;                                // 0x44b3d2: mov eax, dword ptr [ebp - 0x14] (low word used)
        var_74 = ax;                                // 0x44b3d5: mov word ptr [ebp - 0x74], ax
        ax = var_28;                                // 0x44b3d9: mov eax, dword ptr [ebp - 0x28] (low word used)
        var_72 = ax;                                // 0x44b3dc: mov word ptr [ebp - 0x72], ax
        // 0x44b3e0..0x44b412: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x10a] = eax;                             // 0x44b417..0x44b419: mov ecx, edi; mov byte [ecx+0x10a], al
        grid[0x11b] = 0;                               // 0x44b41f: mov byte [ecx+0x11b], 0x0
        grid[0xc] = 0;                               // 0x44b426: mov byte [ecx+0xc], 0x0
        grid[0x1d] = 0;                               // 0x44b42a: mov byte [ecx+0x1d], 0x0
        ax = lo16s(packedCenter);                             // 0x44b42e: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 4);                         // 0x44b432: add ax, 0x4
        var_74 = ax;                                // 0x44b436: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44b43a: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44b43d: mov word ptr [ebp - 0x72], dx
        var_10 = ax;                                // 0x44b446: mov dword ptr [ebp - 0x10], eax (only the low word is ever read back)
        // 0x44b441..0x44b476: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2e] = eax;                             // 0x44b47b..0x44b47d: mov ecx, edi; mov byte [ecx+0x2e], al
        ax = var_10;                                // 0x44b480: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b483: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44b487: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44b48a: mov word ptr [ebp - 0x72], dx
        // 0x44b48e..0x44b4c0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x3f] = eax;                             // 0x44b4c5..0x44b4c7: mov ecx, edi; mov byte [ecx+0x3f], al
        ax = var_10;                                // 0x44b4ca: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b4cd: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44b4d1: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44b4d4: mov word ptr [ebp - 0x72], dx
        // 0x44b4d8..0x44b50a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x50] = eax;                             // 0x44b50f..0x44b511: mov ecx, edi; mov byte [ecx+0x50], al
        ax = var_10;                                // 0x44b514: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b517: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44b51b: mov word ptr [ebp - 0x72], bx
        // 0x44b51f..0x44b551: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x61] = eax;                             // 0x44b556..0x44b558: mov ecx, edi; mov byte [ecx+0x61], al
        ax = var_10;                                // 0x44b55b: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b55e: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44b562: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44b565: mov word ptr [ebp - 0x72], dx
        // 0x44b569..0x44b59b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x72] = eax;                             // 0x44b5a0..0x44b5a2: mov ecx, edi; mov byte [ecx+0x72], al
        ax = var_10;                                // 0x44b5a5: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b5a8: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44b5ac: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44b5af: mov word ptr [ebp - 0x72], dx
        // 0x44b5b3..0x44b5e5: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x83] = eax;                             // 0x44b5ea..0x44b5ec: mov ecx, edi; mov byte [ecx+0x83], al
        ax = var_10;                                // 0x44b5f2: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b5f5: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44b5f9: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44b5fd: mov word ptr [ebp - 0x72], dx
        // 0x44b601..0x44b633: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x94] = eax;                             // 0x44b638..0x44b63a: mov ecx, edi; mov byte [ecx+0x94], al
        ax = var_10;                                // 0x44b640: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b643: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44b647: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44b64a: mov word ptr [ebp - 0x72], dx
        // 0x44b64e..0x44b680: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa5] = eax;                             // 0x44b685..0x44b687: mov ecx, edi; mov byte [ecx+0xa5], al
        ax = var_10;                                // 0x44b68d: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b690: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44b694: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44b697: mov word ptr [ebp - 0x72], dx
        // 0x44b69b..0x44b6cd: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb6] = eax;                             // 0x44b6d2..0x44b6d4: mov ecx, edi; mov byte [ecx+0xb6], al
        ax = var_10;                                // 0x44b6da: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b6dd: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44b6e1: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44b6e4: mov word ptr [ebp - 0x72], dx
        // 0x44b6e8..0x44b71a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc7] = eax;                             // 0x44b71f..0x44b721: mov ecx, edi; mov byte [ecx+0xc7], al
        ax = var_10;                                // 0x44b727: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b72a: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44b72e: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44b731: mov word ptr [ebp - 0x72], dx
        // 0x44b735..0x44b767: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd8] = eax;                             // 0x44b76c..0x44b76e: mov ecx, edi; mov byte [ecx+0xd8], al
        ax = var_10;                                // 0x44b774: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b777: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44b77b: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44b77e: mov word ptr [ebp - 0x72], dx
        // 0x44b782..0x44b7b4: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xe9] = eax;                             // 0x44b7b9..0x44b7bb: mov ecx, edi; mov byte [ecx+0xe9], al
        ax = var_10;                                // 0x44b7c1: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_74 = ax;                                // 0x44b7c4: mov word ptr [ebp - 0x74], ax
        ax = var_38;                                // 0x44b7c8: mov eax, dword ptr [ebp - 0x38] (low word used)
        var_72 = ax;                                // 0x44b7cb: mov word ptr [ebp - 0x72], ax
        // 0x44b7cf..0x44b801: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xfa] = eax;                             // 0x44b806..0x44b808: mov ecx, edi; mov byte [ecx+0xfa], al
        grid[0x10b] = 0;                               // 0x44b80e: mov byte [ecx+0x10b], 0x0
        grid[0x11c] = 0;                               // 0x44b815: mov byte [ecx+0x11c], 0x0
        grid[0xd] = 0;                               // 0x44b81c: mov byte [ecx+0xd], 0x0
        grid[0x1e] = 0;                               // 0x44b820: mov byte [ecx+0x1e], 0x0
        ax = lo16s(packedCenter);                             // 0x44b824: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 5);                         // 0x44b828: add ax, 0x5
        var_74 = ax;                                // 0x44b82c: mov word ptr [ebp - 0x74], ax
        dx = var_3c;                                // 0x44b830: mov edx, dword ptr [ebp - 0x3c] (low word used)
        var_72 = dx;                                // 0x44b833: mov word ptr [ebp - 0x72], dx
        var_c = ax;                                 // 0x44b83c: mov dword ptr [ebp - 0xc], eax (only the low word is ever read back)
        // 0x44b837..0x44b86c: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x2f] = eax;                             // 0x44b871..0x44b873: mov ecx, edi; mov byte [ecx+0x2f], al
        ax = var_c;                                 // 0x44b876: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b879: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44b87d: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44b880: mov word ptr [ebp - 0x72], dx
        // 0x44b884..0x44b8b6: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x40] = eax;                             // 0x44b8bb..0x44b8bd: mov ecx, edi; mov byte [ecx+0x40], al
        ax = var_c;                                 // 0x44b8c0: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b8c3: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44b8c7: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44b8ca: mov word ptr [ebp - 0x72], dx
        // 0x44b8ce..0x44b900: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x51] = eax;                             // 0x44b905..0x44b907: mov ecx, edi; mov byte [ecx+0x51], al
        ax = var_c;                                 // 0x44b90a: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b90d: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44b911: mov word ptr [ebp - 0x72], bx
        // 0x44b915..0x44b947: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x62] = eax;                             // 0x44b94c..0x44b94e: mov ecx, edi; mov byte [ecx+0x62], al
        ax = var_c;                                 // 0x44b951: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b954: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44b958: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44b95b: mov word ptr [ebp - 0x72], dx
        // 0x44b95f..0x44b991: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x73] = eax;                             // 0x44b996..0x44b998: mov ecx, edi; mov byte [ecx+0x73], al
        ax = var_c;                                 // 0x44b99b: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b99e: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44b9a2: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44b9a5: mov word ptr [ebp - 0x72], dx
        // 0x44b9a9..0x44b9db: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x84] = eax;                             // 0x44b9e0..0x44b9e2: mov ecx, edi; mov byte [ecx+0x84], al
        ax = var_c;                                 // 0x44b9e8: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44b9eb: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44b9ef: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44b9f3: mov word ptr [ebp - 0x72], dx
        // 0x44b9f7..0x44ba29: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x95] = eax;                             // 0x44ba2e..0x44ba30: mov ecx, edi; mov byte [ecx+0x95], al
        ax = var_c;                                 // 0x44ba36: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44ba39: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44ba3d: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44ba40: mov word ptr [ebp - 0x72], dx
        // 0x44ba44..0x44ba76: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa6] = eax;                             // 0x44ba7b..0x44ba7d: mov ecx, edi; mov byte [ecx+0xa6], al
        ax = var_c;                                 // 0x44ba83: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44ba86: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44ba8a: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44ba8d: mov word ptr [ebp - 0x72], dx
        // 0x44ba91..0x44bac3: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb7] = eax;                             // 0x44bac8..0x44baca: mov ecx, edi; mov byte [ecx+0xb7], al
        ax = var_c;                                 // 0x44bad0: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44bad3: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44bad7: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44bada: mov word ptr [ebp - 0x72], dx
        // 0x44bade..0x44bb10: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc8] = eax;                             // 0x44bb15..0x44bb17: mov ecx, edi; mov byte [ecx+0xc8], al
        ax = var_c;                                 // 0x44bb1d: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44bb20: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44bb24: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44bb27: mov word ptr [ebp - 0x72], dx
        // 0x44bb2b..0x44bb5d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xd9] = eax;                             // 0x44bb62..0x44bb64: mov ecx, edi; mov byte [ecx+0xd9], al
        ax = var_c;                                 // 0x44bb6a: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44bb6d: mov word ptr [ebp - 0x74], ax
        dx = var_44;                                // 0x44bb71: mov edx, dword ptr [ebp - 0x44] (low word used)
        var_72 = dx;                                // 0x44bb74: mov word ptr [ebp - 0x72], dx
        // 0x44bb78..0x44bbaa: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xea] = eax;                             // 0x44bbaf..0x44bbb1: mov ecx, edi; mov byte [ecx+0xea], al
        ax = var_c;                                 // 0x44bbb7: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_74 = ax;                                // 0x44bbba: mov word ptr [ebp - 0x74], ax
        ax = var_38;                                // 0x44bbbe: mov eax, dword ptr [ebp - 0x38] (low word used)
        var_72 = ax;                                // 0x44bbc1: mov word ptr [ebp - 0x72], ax
        // 0x44bbc5..0x44bbf7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xfb] = eax;                             // 0x44bbfc..0x44bbfe: mov ecx, edi; mov byte [ecx+0xfb], al
        grid[0x10c] = 0;                               // 0x44bc04: mov byte [ecx+0x10c], 0x0
        grid[0x11d] = 0;                               // 0x44bc0b: mov byte [ecx+0x11d], 0x0
        grid[0xe] = 0;                               // 0x44bc12: mov byte [ecx+0xe], 0x0
        grid[0x1f] = 0;                               // 0x44bc16: mov byte [ecx+0x1f], 0x0
        grid[0x30] = 0;                               // 0x44bc1a: mov byte [ecx+0x30], 0x0
        ax = lo16s(packedCenter);                             // 0x44bc1e: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 6);                         // 0x44bc22: add ax, 0x6
        var_74 = ax;                                // 0x44bc26: mov word ptr [ebp - 0x74], ax
        dx = var_50;                                // 0x44bc2a: mov edx, dword ptr [ebp - 0x50] (low word used)
        var_72 = dx;                                // 0x44bc2d: mov word ptr [ebp - 0x72], dx
        var_8 = ax;                                 // 0x44bc36: mov dword ptr [ebp - 0x8], eax (only the low word is ever read back)
        // 0x44bc31..0x44bc66: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x41] = eax;                             // 0x44bc6b..0x44bc6d: mov ecx, edi; mov byte [ecx+0x41], al
        ax = var_8;                                 // 0x44bc70: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bc73: mov word ptr [ebp - 0x74], ax
        dx = var_4c;                                // 0x44bc77: mov edx, dword ptr [ebp - 0x4c] (low word used)
        var_72 = dx;                                // 0x44bc7a: mov word ptr [ebp - 0x72], dx
        // 0x44bc7e..0x44bcb0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x52] = eax;                             // 0x44bcb5..0x44bcb7: mov ecx, edi; mov byte [ecx+0x52], al
        ax = var_8;                                 // 0x44bcba: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bcbd: mov word ptr [ebp - 0x74], ax
        var_72 = bx;                                // 0x44bcc1: mov word ptr [ebp - 0x72], bx
        // 0x44bcc5..0x44bcf7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x63] = eax;                             // 0x44bcfc..0x44bcfe: mov ecx, edi; mov byte [ecx+0x63], al
        ax = var_8;                                 // 0x44bd01: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bd04: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44bd08: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44bd0b: mov word ptr [ebp - 0x72], dx
        // 0x44bd0f..0x44bd41: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x74] = eax;                             // 0x44bd46..0x44bd48: mov ecx, edi; mov byte [ecx+0x74], al
        ax = var_8;                                 // 0x44bd4b: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bd4e: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44bd52: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44bd55: mov word ptr [ebp - 0x72], dx
        // 0x44bd59..0x44bd8b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x85] = eax;                             // 0x44bd90..0x44bd92: mov ecx, edi; mov byte [ecx+0x85], al
        ax = var_8;                                 // 0x44bd98: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bd9b: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44bd9f: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44bda3: mov word ptr [ebp - 0x72], dx
        // 0x44bda7..0x44bdd9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x96] = eax;                             // 0x44bdde..0x44bde0: mov ecx, edi; mov byte [ecx+0x96], al
        ax = var_8;                                 // 0x44bde6: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bde9: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44bded: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44bdf0: mov word ptr [ebp - 0x72], dx
        // 0x44bdf4..0x44be26: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa7] = eax;                             // 0x44be2b..0x44be2d: mov ecx, edi; mov byte [ecx+0xa7], al
        ax = var_8;                                 // 0x44be33: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44be36: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44be3a: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44be3d: mov word ptr [ebp - 0x72], dx
        // 0x44be41..0x44be73: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb8] = eax;                             // 0x44be78..0x44be7a: mov ecx, edi; mov byte [ecx+0xb8], al
        ax = var_8;                                 // 0x44be80: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44be83: mov word ptr [ebp - 0x74], ax
        dx = var_58;                                // 0x44be87: mov edx, dword ptr [ebp - 0x58] (low word used)
        var_72 = dx;                                // 0x44be8a: mov word ptr [ebp - 0x72], dx
        // 0x44be8e..0x44bec0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xc9] = eax;                             // 0x44bec5..0x44bec7: mov ecx, edi; mov byte [ecx+0xc9], al
        ax = var_8;                                 // 0x44becd: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bed0: mov word ptr [ebp - 0x74], ax
        dx = var_48;                                // 0x44bed4: mov edx, dword ptr [ebp - 0x48] (low word used)
        var_72 = dx;                                // 0x44bed7: mov word ptr [ebp - 0x72], dx
        // 0x44bedb..0x44bf0d: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xda] = eax;                             // 0x44bf12..0x44bf14: mov ecx, edi; mov byte [ecx+0xda], al
        ax = var_8;                                 // 0x44bf1a: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_74 = ax;                                // 0x44bf1d: mov word ptr [ebp - 0x74], ax
        ax = var_44;                                // 0x44bf21: mov eax, dword ptr [ebp - 0x44] (low word used)
        var_72 = ax;                                // 0x44bf24: mov word ptr [ebp - 0x72], ax
        // 0x44bf28..0x44bf5a: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xeb] = eax;                             // 0x44bf5f..0x44bf61: mov ecx, edi; mov byte [ecx+0xeb], al
        grid[0xfc] = 0;                               // 0x44bf67: mov byte [ecx+0xfc], 0x0
        grid[0x10d] = 0;                               // 0x44bf6e: mov byte [ecx+0x10d], 0x0
        grid[0x11e] = 0;                               // 0x44bf75: mov byte [ecx+0x11e], 0x0
        grid[0xf] = 0;                               // 0x44bf7c: mov byte [ecx+0xf], 0x0
        grid[0x20] = 0;                               // 0x44bf82: mov byte [eax+0x20], 0x0
        grid[0x31] = 0;                               // 0x44bf86: mov byte [eax+0x31], 0x0
        grid[0x42] = 0;                               // 0x44bf8a: mov byte [eax+0x42], 0x0
        grid[0x53] = 0;                               // 0x44bf8e: mov byte [eax+0x53], 0x0
        cx = lo16s(packedCenter);                             // 0x44bf92: mov cx, word [ebp+0x10]
        cx = lo16s(cx + 7);                         // 0x44bf96: add cx, 0x7
        var_74 = cx;                                // 0x44bf9a: mov word ptr [ebp - 0x74], cx
        var_72 = bx;                                // 0x44bf9e: mov word ptr [ebp - 0x72], bx
        var_4 = cx;                                 // 0x44bfa5: mov dword ptr [ebp - 0x4], ecx (only the low word is ever read back)
        // 0x44bfa2..0x44bfd7: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x64] = eax;                             // 0x44bfdc..0x44bfde: mov ecx, edi; mov byte [ecx+0x64], al
        ax = var_4;                                 // 0x44bfe1: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44bfe4: mov word ptr [ebp - 0x74], ax
        dx = var_68;                                // 0x44bfe8: mov edx, dword ptr [ebp - 0x68] (low word used)
        var_72 = dx;                                // 0x44bfeb: mov word ptr [ebp - 0x72], dx
        // 0x44bfef..0x44c021: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x75] = eax;                             // 0x44c026..0x44c028: mov ecx, edi; mov byte [ecx+0x75], al
        ax = var_4;                                 // 0x44c02b: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44c02e: mov word ptr [ebp - 0x74], ax
        dx = var_64;                                // 0x44c032: mov edx, dword ptr [ebp - 0x64] (low word used)
        var_72 = dx;                                // 0x44c035: mov word ptr [ebp - 0x72], dx
        // 0x44c039..0x44c06b: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x86] = eax;                             // 0x44c070..0x44c072: mov ecx, edi; mov byte [ecx+0x86], al
        ax = var_4;                                 // 0x44c078: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44c07b: mov word ptr [ebp - 0x74], ax
        dx = hi16s(packedCenter);                             // 0x44c07f: mov dx, word [ebp+0x12]
        var_72 = dx;                                // 0x44c083: mov word ptr [ebp - 0x72], dx
        // 0x44c087..0x44c0b9: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0x97] = eax;                             // 0x44c0be..0x44c0c0: mov ecx, edi; mov byte [ecx+0x97], al
        ax = var_4;                                 // 0x44c0c6: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44c0c9: mov word ptr [ebp - 0x74], ax
        dx = var_60;                                // 0x44c0cd: mov edx, dword ptr [ebp - 0x60] (low word used)
        var_72 = dx;                                // 0x44c0d0: mov word ptr [ebp - 0x72], dx
        // 0x44c0d4..0x44c106: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xa8] = eax;                             // 0x44c10b..0x44c10d: mov ecx, edi; mov byte [ecx+0xa8], al
        ax = var_4;                                 // 0x44c113: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44c116: mov word ptr [ebp - 0x74], ax
        dx = var_5c;                                // 0x44c11a: mov edx, dword ptr [ebp - 0x5c] (low word used)
        var_72 = dx;                                // 0x44c11d: mov word ptr [ebp - 0x72], dx
        // 0x44c121..0x44c153: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xb9] = eax;                             // 0x44c158..0x44c15a: mov ecx, edi; mov byte [ecx+0xb9], al
        ax = var_4;                                 // 0x44c160: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_74 = ax;                                // 0x44c163: mov word ptr [ebp - 0x74], ax
        ax = var_58;                                // 0x44c167: mov eax, dword ptr [ebp - 0x58] (low word used)
        var_72 = ax;                                // 0x44c16a: mov word ptr [ebp - 0x72], ax
        // 0x44c16e..0x44c1a0: push dword [ebp-0x74] (packed var_74/var_72); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_448640(this, pack16(var_74, var_72));
        grid[0xca] = eax;                             // 0x44c1a5..0x44c1a7: mov ecx, edi; mov byte [ecx+0xca], al
        grid[0xdb] = 0;                               // 0x44c1ad: mov byte [ecx+0xdb], 0x0
        grid[0xec] = 0;                               // 0x44c1b4: mov byte [ecx+0xec], 0x0
        grid[0xfd] = 0;                               // 0x44c1bb: mov byte [ecx+0xfd], 0x0
        grid[0x10e] = 0;                               // 0x44c1c2: mov byte [ecx+0x10e], 0x0
        grid[0x11f] = 0;                               // 0x44c1c9: mov byte [ecx+0x11f], 0x0
        grid[0x10] = 0;                               // 0x44c1d0: mov byte [ecx+0x10], 0x0
        grid[0x21] = 0;                               // 0x44c1d4: mov byte [ecx+0x21], 0x0
        grid[0x32] = 0;                               // 0x44c1d8: mov byte [ecx+0x32], 0x0
        grid[0x43] = 0;                               // 0x44c1dc: mov byte [ecx+0x43], 0x0
        grid[0x54] = 0;                               // 0x44c1e0: mov byte [ecx+0x54], 0x0
        grid[0x65] = 0;                               // 0x44c1e4: mov byte [ecx+0x65], 0x0
        grid[0x76] = 0;                               // 0x44c1e8: mov byte [ecx+0x76], 0x0
        grid[0x87] = 0;                               // 0x44c1ec: mov byte [ecx+0x87], 0x0
        grid[0x98] = 0;                               // 0x44c1f3: mov byte [ecx+0x98], 0x0
        grid[0xa9] = 0;                               // 0x44c1fa: mov byte [ecx+0xa9], 0x0
        grid[0xba] = 0;                               // 0x44c201: mov byte [ecx+0xba], 0x0
        grid[0xcb] = 0;                               // 0x44c208: mov byte [ecx+0xcb], 0x0
        grid[0xdc] = 0;                               // 0x44c20f: mov byte [ecx+0xdc], 0x0
        grid[0xed] = 0;                               // 0x44c216: mov byte [ecx+0xed], 0x0
        grid[0xfe] = 0;                               // 0x44c21d: mov byte [ecx+0xfe], 0x0
        grid[0x10f] = 0;                               // 0x44c224: mov byte [ecx+0x10f], 0x0
        grid[0x120] = 0;                               // 0x44c22b: mov byte [ecx+0x120], 0x0
        return eax;                                   // 0x44c236: ret (eax = last cell result)
    }

    // Port of sub_44e2ec — PseudoC-result/sub_44e2ec.c; ghidra fcn.0044e2ec.c; disasm 0x44e2ec
    // cdecl (caller cleanup, 3 slots; _abi.json params [s0, s1, s2]); returns eax (see file header for the model).
    /** Unrolled 19x19 visibility shape probe (radius 9) of see-through cells around the centre. */
    computeVisibilityShapeRadius9(grid: any, packedCenter: any): any {
      let eax: any = 0, ebx: any = 0, ecx: any = 0, edx: any = 0;   // register low halves (see header); every read follows a write
      let obj: any = 0;                              // eax after `call [vtbl+0x4]` (object whose vtbl+0x168 is called)
      let var_84: any = 0, var_82: any = 0;               // [ebp-0x84] word x / [ebp-0x82] word y of the packed point
      let var_80: any = 0, var_78: any = 0, var_74: any = 0, var_70: any = 0, var_6c: any = 0, var_68: any = 0, var_64: any = 0, var_60: any = 0, var_5c: any = 0, var_58: any = 0, var_54: any = 0, var_50: any = 0, var_4c: any = 0, var_48: any = 0, var_44: any = 0, var_40: any = 0, var_3c: any = 0, var_38: any = 0, var_34: any = 0, var_30: any = 0, var_2c: any = 0, var_28: any = 0, var_24: any = 0, var_20: any = 0, var_1c: any = 0, var_18: any = 0, var_14: any = 0, var_10: any = 0, var_c: any = 0, var_8: any = 0, var_4: any = 0;   // dword locals [ebp-0x80..-0x4] (low 16 bits used)
      // 0x44e2ec: enter 0x84,0 / push ebx / push esi / push edi
      // 0x44e2f3: mov esi, [ebp+0x8] (esi = s0, CWorld)
      // 0x44e2f6: mov edi, [ebp+0xc] (edi = s1, byte grid)
      eax = 0;                                                    // 0x44e2f9: xor eax, eax
      // 0x44e2fb: mov ecx, edi (ecx = s1)
      grid[0x0] = eax & 0xff;                                       // 0x44e2fd: mov byte [ecx], al
      grid[0x13] = eax & 0xff;                                      // 0x44e2ff: mov byte [ecx + 0x13], al
      grid[0x26] = eax & 0xff;                                      // 0x44e302: mov byte [ecx + 0x26], al
      grid[0x39] = eax & 0xff;                                      // 0x44e305: mov byte [ecx + 0x39], al
      grid[0x4c] = eax & 0xff;                                      // 0x44e308: mov byte [ecx + 0x4c], al
      grid[0x5f] = eax & 0xff;                                      // 0x44e30b: mov byte [ecx + 0x5f], al
      grid[0x72] = eax & 0xff;                                      // 0x44e30e: mov byte [ecx + 0x72], al
      grid[0x85] = eax & 0xff;                                      // 0x44e311: mov byte [ecx + 0x85], al
      grid[0x98] = eax & 0xff;                                      // 0x44e317: mov byte [ecx + 0x98], al
      grid[0xab] = eax & 0xff;                                      // 0x44e31d: mov byte [ecx + 0xab], al
      grid[0xbe] = eax & 0xff;                                      // 0x44e323: mov byte [ecx + 0xbe], al
      grid[0xd1] = eax & 0xff;                                      // 0x44e329: mov byte [ecx + 0xd1], al
      grid[0xe4] = eax & 0xff;                                      // 0x44e32f: mov byte [ecx + 0xe4], al
      grid[0xf7] = eax & 0xff;                                      // 0x44e335: mov byte [ecx + 0xf7], al
      grid[0x10a] = eax & 0xff;                                     // 0x44e33b: mov byte [ecx + 0x10a], al
      grid[0x11d] = eax & 0xff;                                     // 0x44e341: mov byte [ecx + 0x11d], al
      grid[0x130] = eax & 0xff;                                     // 0x44e347: mov byte [ecx + 0x130], al
      grid[0x143] = eax & 0xff;                                     // 0x44e34d: mov byte [ecx + 0x143], al
      grid[0x156] = eax & 0xff;                                     // 0x44e353: mov byte [ecx + 0x156], al
      grid[0x1] = eax & 0xff;                                       // 0x44e359: mov byte [ecx + 0x1], al
      grid[0x14] = eax & 0xff;                                      // 0x44e35c: mov byte [ecx + 0x14], al
      grid[0x27] = eax & 0xff;                                      // 0x44e35f: mov byte [ecx + 0x27], al
      grid[0x3a] = eax & 0xff;                                      // 0x44e362: mov byte [ecx + 0x3a], al
      grid[0x4d] = eax & 0xff;                                      // 0x44e365: mov byte [ecx + 0x4d], al
      edx = (lo16u(packedCenter) - 0x8) & 0xffff;                           // 0x44e368: mov dx, word [ebp+0x10]; 0x44e36c: add dx, -0x8
      var_84 = edx;                                               // 0x44e370: mov word [ebp-0x84], dx
      ebx = (hi16u(packedCenter) - 0x4) & 0xffff;                           // 0x44e377: mov bx, word [ebp+0x12]; 0x44e37b: add bx, -0x4
      var_82 = ebx;                                               // 0x44e37f: mov word [ebp-0x82], bx
      var_80 = edx;                                               // 0x44e38e: mov dword [ebp-0x80], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e386: push dword [ebp-0x84]; 0x44e38c: mov ecx,esi; 0x44e391: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e396: test eax,eax; 0x44e398: je 0x44e3bd
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e39a: push dword [ebp-0x84]; 0x44e3a0: mov ecx,esi; 0x44e3a2: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e3a7: push eax; 0x44e3a8..0x44e3ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e3af: mov ecx,eax; 0x44e3b1..0x44e3b3: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e3b9: test eax,eax; 0x44e3bb: jne 0x44e3c1; 0x44e3bd: xor eax,eax; 0x44e3bf: jmp; 0x44e3c1: mov eax,1
      // 0x44e3c6: mov ecx, edi (ecx = s1)
      grid[0x60] = eax & 0xff;                                      // 0x44e3c8: mov byte [ecx + 0x60], al
      eax = var_80;                                               // 0x44e3cb: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e3ce: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x3) & 0xffff;                           // 0x44e3d5: mov dx, word [ebp+0x12]; 0x44e3d9: add dx, -0x3
      var_82 = edx;                                               // 0x44e3dd: mov word [ebp-0x82], dx
      var_78 = edx;                                               // 0x44e3ec: mov dword [ebp-0x78], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e3e4: push dword [ebp-0x84]; 0x44e3ea: mov ecx,esi; 0x44e3ef: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e3f4: test eax,eax; 0x44e3f6: je 0x44e41b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e3f8: push dword [ebp-0x84]; 0x44e3fe: mov ecx,esi; 0x44e400: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e405: push eax; 0x44e406..0x44e40a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e40d: mov ecx,eax; 0x44e40f..0x44e411: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e417: test eax,eax; 0x44e419: jne 0x44e41f; 0x44e41b: xor eax,eax; 0x44e41d: jmp; 0x44e41f: mov eax,1
      // 0x44e424: mov ecx, edi (ecx = s1)
      grid[0x73] = eax & 0xff;                                      // 0x44e426: mov byte [ecx + 0x73], al
      eax = var_80;                                               // 0x44e429: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e42c: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x2) & 0xffff;                           // 0x44e433: mov dx, word [ebp+0x12]; 0x44e437: add dx, -0x2
      var_82 = edx;                                               // 0x44e43b: mov word [ebp-0x82], dx
      var_74 = edx;                                               // 0x44e44a: mov dword [ebp-0x74], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e442: push dword [ebp-0x84]; 0x44e448: mov ecx,esi; 0x44e44d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e452: test eax,eax; 0x44e454: je 0x44e479
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e456: push dword [ebp-0x84]; 0x44e45c: mov ecx,esi; 0x44e45e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e463: push eax; 0x44e464..0x44e468: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e46b: mov ecx,eax; 0x44e46d..0x44e46f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e475: test eax,eax; 0x44e477: jne 0x44e47d; 0x44e479: xor eax,eax; 0x44e47b: jmp; 0x44e47d: mov eax,1
      // 0x44e482: mov ecx, edi (ecx = s1)
      grid[0x86] = eax & 0xff;                                      // 0x44e484: mov byte [ecx + 0x86], al
      eax = var_80;                                               // 0x44e48a: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e48d: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 1) & 0xffff;                             // 0x44e494: mov dx, word [ebp+0x12]; 0x44e498: dec dx
      var_82 = edx;                                               // 0x44e49a: mov word [ebp-0x82], dx
      var_70 = edx;                                               // 0x44e4a9: mov dword [ebp-0x70], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e4a1: push dword [ebp-0x84]; 0x44e4a7: mov ecx,esi; 0x44e4ac: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e4b1: test eax,eax; 0x44e4b3: je 0x44e4d8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e4b5: push dword [ebp-0x84]; 0x44e4bb: mov ecx,esi; 0x44e4bd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e4c2: push eax; 0x44e4c3..0x44e4c7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e4ca: mov ecx,eax; 0x44e4cc..0x44e4ce: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e4d4: test eax,eax; 0x44e4d6: jne 0x44e4dc; 0x44e4d8: xor eax,eax; 0x44e4da: jmp; 0x44e4dc: mov eax,1
      // 0x44e4e1: mov ecx, edi (ecx = s1)
      grid[0x99] = eax & 0xff;                                      // 0x44e4e3: mov byte [ecx + 0x99], al
      eax = var_80;                                               // 0x44e4e9: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e4ec: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44e4f3: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44e4f7: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e4fe: push dword [ebp-0x84]; 0x44e504: mov ecx,esi; 0x44e506: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e50b: test eax,eax; 0x44e50d: je 0x44e532
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e50f: push dword [ebp-0x84]; 0x44e515: mov ecx,esi; 0x44e517: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e51c: push eax; 0x44e51d..0x44e521: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e524: mov ecx,eax; 0x44e526..0x44e528: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e52e: test eax,eax; 0x44e530: jne 0x44e536; 0x44e532: xor eax,eax; 0x44e534: jmp; 0x44e536: mov eax,1
      // 0x44e53b: mov ecx, edi (ecx = s1)
      grid[0xac] = eax & 0xff;                                      // 0x44e53d: mov byte [ecx + 0xac], al
      eax = var_80;                                               // 0x44e543: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e546: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) + 1) & 0xffff;                             // 0x44e54d: mov dx, word [ebp+0x12]; 0x44e551: inc dx
      var_82 = edx;                                               // 0x44e553: mov word [ebp-0x82], dx
      var_6c = edx;                                               // 0x44e562: mov dword [ebp-0x6c], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e55a: push dword [ebp-0x84]; 0x44e560: mov ecx,esi; 0x44e565: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e56a: test eax,eax; 0x44e56c: je 0x44e591
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e56e: push dword [ebp-0x84]; 0x44e574: mov ecx,esi; 0x44e576: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e57b: push eax; 0x44e57c..0x44e580: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e583: mov ecx,eax; 0x44e585..0x44e587: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e58d: test eax,eax; 0x44e58f: jne 0x44e595; 0x44e591: xor eax,eax; 0x44e593: jmp; 0x44e595: mov eax,1
      // 0x44e59a: mov ecx, edi (ecx = s1)
      grid[0xbf] = eax & 0xff;                                      // 0x44e59c: mov byte [ecx + 0xbf], al
      eax = var_80;                                               // 0x44e5a2: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e5a5: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) + 0x2) & 0xffff;                           // 0x44e5ac: mov dx, word [ebp+0x12]; 0x44e5b0: add dx, 0x2
      var_82 = edx;                                               // 0x44e5b4: mov word [ebp-0x82], dx
      var_68 = edx;                                               // 0x44e5c3: mov dword [ebp-0x68], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e5bb: push dword [ebp-0x84]; 0x44e5c1: mov ecx,esi; 0x44e5c6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e5cb: test eax,eax; 0x44e5cd: je 0x44e5f2
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e5cf: push dword [ebp-0x84]; 0x44e5d5: mov ecx,esi; 0x44e5d7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e5dc: push eax; 0x44e5dd..0x44e5e1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e5e4: mov ecx,eax; 0x44e5e6..0x44e5e8: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e5ee: test eax,eax; 0x44e5f0: jne 0x44e5f6; 0x44e5f2: xor eax,eax; 0x44e5f4: jmp; 0x44e5f6: mov eax,1
      // 0x44e5fb: mov ecx, edi (ecx = s1)
      grid[0xd2] = eax & 0xff;                                      // 0x44e5fd: mov byte [ecx + 0xd2], al
      eax = var_80;                                               // 0x44e603: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e606: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) + 0x3) & 0xffff;                           // 0x44e60d: mov dx, word [ebp+0x12]; 0x44e611: add dx, 0x3
      var_82 = edx;                                               // 0x44e615: mov word [ebp-0x82], dx
      var_64 = edx;                                               // 0x44e624: mov dword [ebp-0x64], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e61c: push dword [ebp-0x84]; 0x44e622: mov ecx,esi; 0x44e627: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e62c: test eax,eax; 0x44e62e: je 0x44e653
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e630: push dword [ebp-0x84]; 0x44e636: mov ecx,esi; 0x44e638: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e63d: push eax; 0x44e63e..0x44e642: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e645: mov ecx,eax; 0x44e647..0x44e649: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e64f: test eax,eax; 0x44e651: jne 0x44e657; 0x44e653: xor eax,eax; 0x44e655: jmp; 0x44e657: mov eax,1
      // 0x44e65c: mov ecx, edi (ecx = s1)
      grid[0xe5] = eax & 0xff;                                      // 0x44e65e: mov byte [ecx + 0xe5], al
      eax = var_80;                                               // 0x44e664: mov eax, dword [ebp-0x80]
      var_84 = eax;                                               // 0x44e667: mov word [ebp-0x84], ax
      eax = (hi16u(packedCenter) + 0x4) & 0xffff;                           // 0x44e66e: mov ax, word [ebp+0x12]; 0x44e672: add ax, 0x4
      var_82 = eax;                                               // 0x44e676: mov word [ebp-0x82], ax
      var_60 = eax;                                               // 0x44e685: mov dword [ebp-0x60], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e67d: push dword [ebp-0x84]; 0x44e683: mov ecx,esi; 0x44e688: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e68d: test eax,eax; 0x44e68f: je 0x44e6b4
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e691: push dword [ebp-0x84]; 0x44e697: mov ecx,esi; 0x44e699: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e69e: push eax; 0x44e69f..0x44e6a3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e6a6: mov ecx,eax; 0x44e6a8..0x44e6aa: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e6b0: test eax,eax; 0x44e6b2: jne 0x44e6b8; 0x44e6b4: xor eax,eax; 0x44e6b6: jmp; 0x44e6b8: mov eax,1
      // 0x44e6bd: mov ecx, edi (ecx = s1)
      grid[0xf8] = eax & 0xff;                                      // 0x44e6bf: mov byte [ecx + 0xf8], al
      grid[0x10b] = 0;                                              // 0x44e6c5: mov byte [ecx + 0x10b], 0x0
      grid[0x11e] = 0;                                              // 0x44e6cc: mov byte [ecx + 0x11e], 0x0
      grid[0x131] = 0;                                              // 0x44e6d3: mov byte [ecx + 0x131], 0x0
      grid[0x144] = 0;                                              // 0x44e6da: mov byte [ecx + 0x144], 0x0
      grid[0x157] = 0;                                              // 0x44e6e1: mov byte [ecx + 0x157], 0x0
      grid[0x2] = 0;                                                // 0x44e6e8: mov byte [ecx + 0x2], 0x0
      grid[0x15] = 0;                                               // 0x44e6ec: mov byte [ecx + 0x15], 0x0
      grid[0x28] = 0;                                               // 0x44e6f0: mov byte [ecx + 0x28], 0x0
      grid[0x3b] = 0;                                               // 0x44e6f4: mov byte [ecx + 0x3b], 0x0
      eax = (lo16u(packedCenter) - 0x7) & 0xffff;                           // 0x44e6f8: mov ax, word [ebp+0x10]; 0x44e6fc: add ax, -0x7
      var_84 = eax;                                               // 0x44e700: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x5) & 0xffff;                           // 0x44e707: mov dx, word [ebp+0x12]; 0x44e70b: add dx, -0x5
      var_82 = edx;                                               // 0x44e70f: mov word [ebp-0x82], dx
      var_5c = eax;                                               // 0x44e71e: mov dword [ebp-0x5c], eax (between the push and the call; only the low 16 bits are ever read back)
      var_58 = edx;                                               // 0x44e721: mov dword [ebp-0x58], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e716: push dword [ebp-0x84]; 0x44e71c: mov ecx,esi; 0x44e724: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e729: test eax,eax; 0x44e72b: je 0x44e750
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e72d: push dword [ebp-0x84]; 0x44e733: mov ecx,esi; 0x44e735: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e73a: push eax; 0x44e73b..0x44e73f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e742: mov ecx,eax; 0x44e744..0x44e746: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e74c: test eax,eax; 0x44e74e: jne 0x44e754; 0x44e750: xor eax,eax; 0x44e752: jmp; 0x44e754: mov eax,1
      // 0x44e759: mov ecx, edi (ecx = s1)
      grid[0x4e] = eax & 0xff;                                      // 0x44e75b: mov byte [ecx + 0x4e], al
      eax = var_5c;                                               // 0x44e75e: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e761: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x44e768: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e76f: push dword [ebp-0x84]; 0x44e775: mov ecx,esi; 0x44e777: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e77c: test eax,eax; 0x44e77e: je 0x44e7a3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e780: push dword [ebp-0x84]; 0x44e786: mov ecx,esi; 0x44e788: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e78d: push eax; 0x44e78e..0x44e792: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e795: mov ecx,eax; 0x44e797..0x44e799: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e79f: test eax,eax; 0x44e7a1: jne 0x44e7a7; 0x44e7a3: xor eax,eax; 0x44e7a5: jmp; 0x44e7a7: mov eax,1
      // 0x44e7ac: mov ecx, edi (ecx = s1)
      grid[0x61] = eax & 0xff;                                      // 0x44e7ae: mov byte [ecx + 0x61], al
      eax = var_5c;                                               // 0x44e7b1: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e7b4: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x44e7bb: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x44e7be: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e7c5: push dword [ebp-0x84]; 0x44e7cb: mov ecx,esi; 0x44e7cd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e7d2: test eax,eax; 0x44e7d4: je 0x44e7f9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e7d6: push dword [ebp-0x84]; 0x44e7dc: mov ecx,esi; 0x44e7de: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e7e3: push eax; 0x44e7e4..0x44e7e8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e7eb: mov ecx,eax; 0x44e7ed..0x44e7ef: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e7f5: test eax,eax; 0x44e7f7: jne 0x44e7fd; 0x44e7f9: xor eax,eax; 0x44e7fb: jmp; 0x44e7fd: mov eax,1
      // 0x44e802: mov ecx, edi (ecx = s1)
      grid[0x74] = eax & 0xff;                                      // 0x44e804: mov byte [ecx + 0x74], al
      eax = var_5c;                                               // 0x44e807: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e80a: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x44e811: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x44e814: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e81b: push dword [ebp-0x84]; 0x44e821: mov ecx,esi; 0x44e823: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e828: test eax,eax; 0x44e82a: je 0x44e84f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e82c: push dword [ebp-0x84]; 0x44e832: mov ecx,esi; 0x44e834: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e839: push eax; 0x44e83a..0x44e83e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e841: mov ecx,eax; 0x44e843..0x44e845: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e84b: test eax,eax; 0x44e84d: jne 0x44e853; 0x44e84f: xor eax,eax; 0x44e851: jmp; 0x44e853: mov eax,1
      // 0x44e858: mov ecx, edi (ecx = s1)
      grid[0x87] = eax & 0xff;                                      // 0x44e85a: mov byte [ecx + 0x87], al
      eax = var_5c;                                               // 0x44e860: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e863: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x44e86a: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x44e86d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e874: push dword [ebp-0x84]; 0x44e87a: mov ecx,esi; 0x44e87c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e881: test eax,eax; 0x44e883: je 0x44e8a8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e885: push dword [ebp-0x84]; 0x44e88b: mov ecx,esi; 0x44e88d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e892: push eax; 0x44e893..0x44e897: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e89a: mov ecx,eax; 0x44e89c..0x44e89e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e8a4: test eax,eax; 0x44e8a6: jne 0x44e8ac; 0x44e8a8: xor eax,eax; 0x44e8aa: jmp; 0x44e8ac: mov eax,1
      // 0x44e8b1: mov ecx, edi (ecx = s1)
      grid[0x9a] = eax & 0xff;                                      // 0x44e8b3: mov byte [ecx + 0x9a], al
      eax = var_5c;                                               // 0x44e8b9: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e8bc: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44e8c3: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44e8c7: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e8ce: push dword [ebp-0x84]; 0x44e8d4: mov ecx,esi; 0x44e8d6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e8db: test eax,eax; 0x44e8dd: je 0x44e902
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e8df: push dword [ebp-0x84]; 0x44e8e5: mov ecx,esi; 0x44e8e7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e8ec: push eax; 0x44e8ed..0x44e8f1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e8f4: mov ecx,eax; 0x44e8f6..0x44e8f8: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e8fe: test eax,eax; 0x44e900: jne 0x44e906; 0x44e902: xor eax,eax; 0x44e904: jmp; 0x44e906: mov eax,1
      // 0x44e90b: mov ecx, edi (ecx = s1)
      grid[0xad] = eax & 0xff;                                      // 0x44e90d: mov byte [ecx + 0xad], al
      eax = var_5c;                                               // 0x44e913: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e916: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x44e91d: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x44e920: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e927: push dword [ebp-0x84]; 0x44e92d: mov ecx,esi; 0x44e92f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e934: test eax,eax; 0x44e936: je 0x44e95b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e938: push dword [ebp-0x84]; 0x44e93e: mov ecx,esi; 0x44e940: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e945: push eax; 0x44e946..0x44e94a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e94d: mov ecx,eax; 0x44e94f..0x44e951: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e957: test eax,eax; 0x44e959: jne 0x44e95f; 0x44e95b: xor eax,eax; 0x44e95d: jmp; 0x44e95f: mov eax,1
      // 0x44e964: mov ecx, edi (ecx = s1)
      grid[0xc0] = eax & 0xff;                                      // 0x44e966: mov byte [ecx + 0xc0], al
      eax = var_5c;                                               // 0x44e96c: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e96f: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x44e976: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x44e979: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e980: push dword [ebp-0x84]; 0x44e986: mov ecx,esi; 0x44e988: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e98d: test eax,eax; 0x44e98f: je 0x44e9b4
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e991: push dword [ebp-0x84]; 0x44e997: mov ecx,esi; 0x44e999: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e99e: push eax; 0x44e99f..0x44e9a3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e9a6: mov ecx,eax; 0x44e9a8..0x44e9aa: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44e9b0: test eax,eax; 0x44e9b2: jne 0x44e9b8; 0x44e9b4: xor eax,eax; 0x44e9b6: jmp; 0x44e9b8: mov eax,1
      // 0x44e9bd: mov ecx, edi (ecx = s1)
      grid[0xd3] = eax & 0xff;                                      // 0x44e9bf: mov byte [ecx + 0xd3], al
      eax = var_5c;                                               // 0x44e9c5: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44e9c8: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x44e9cf: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x44e9d2: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44e9d9: push dword [ebp-0x84]; 0x44e9df: mov ecx,esi; 0x44e9e1: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44e9e6: test eax,eax; 0x44e9e8: je 0x44ea0d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44e9ea: push dword [ebp-0x84]; 0x44e9f0: mov ecx,esi; 0x44e9f2: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44e9f7: push eax; 0x44e9f8..0x44e9fc: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44e9ff: mov ecx,eax; 0x44ea01..0x44ea03: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ea09: test eax,eax; 0x44ea0b: jne 0x44ea11; 0x44ea0d: xor eax,eax; 0x44ea0f: jmp; 0x44ea11: mov eax,1
      // 0x44ea16: mov ecx, edi (ecx = s1)
      grid[0xe6] = eax & 0xff;                                      // 0x44ea18: mov byte [ecx + 0xe6], al
      eax = var_5c;                                               // 0x44ea1e: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44ea21: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x44ea28: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x44ea2b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ea32: push dword [ebp-0x84]; 0x44ea38: mov ecx,esi; 0x44ea3a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ea3f: test eax,eax; 0x44ea41: je 0x44ea66
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ea43: push dword [ebp-0x84]; 0x44ea49: mov ecx,esi; 0x44ea4b: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ea50: push eax; 0x44ea51..0x44ea55: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ea58: mov ecx,eax; 0x44ea5a..0x44ea5c: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ea62: test eax,eax; 0x44ea64: jne 0x44ea6a; 0x44ea66: xor eax,eax; 0x44ea68: jmp; 0x44ea6a: mov eax,1
      // 0x44ea6f: mov ecx, edi (ecx = s1)
      grid[0xf9] = eax & 0xff;                                      // 0x44ea71: mov byte [ecx + 0xf9], al
      eax = var_5c;                                               // 0x44ea77: mov eax, dword [ebp-0x5c]
      var_84 = eax;                                               // 0x44ea7a: mov word [ebp-0x84], ax
      eax = (hi16u(packedCenter) + 0x5) & 0xffff;                           // 0x44ea81: mov ax, word [ebp+0x12]; 0x44ea85: add ax, 0x5
      var_82 = eax;                                               // 0x44ea89: mov word [ebp-0x82], ax
      var_54 = eax;                                               // 0x44ea98: mov dword [ebp-0x54], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ea90: push dword [ebp-0x84]; 0x44ea96: mov ecx,esi; 0x44ea9b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44eaa0: test eax,eax; 0x44eaa2: je 0x44eac7
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44eaa4: push dword [ebp-0x84]; 0x44eaaa: mov ecx,esi; 0x44eaac: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44eab1: push eax; 0x44eab2..0x44eab6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44eab9: mov ecx,eax; 0x44eabb..0x44eabd: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44eac3: test eax,eax; 0x44eac5: jne 0x44eacb; 0x44eac7: xor eax,eax; 0x44eac9: jmp; 0x44eacb: mov eax,1
      // 0x44ead0: mov ecx, edi (ecx = s1)
      grid[0x10c] = eax & 0xff;                                     // 0x44ead2: mov byte [ecx + 0x10c], al
      grid[0x11f] = 0;                                              // 0x44ead8: mov byte [ecx + 0x11f], 0x0
      grid[0x132] = 0;                                              // 0x44eadf: mov byte [ecx + 0x132], 0x0
      grid[0x145] = 0;                                              // 0x44eae6: mov byte [ecx + 0x145], 0x0
      grid[0x158] = 0;                                              // 0x44eaed: mov byte [ecx + 0x158], 0x0
      grid[0x3] = 0;                                                // 0x44eaf4: mov byte [ecx + 0x3], 0x0
      grid[0x16] = 0;                                               // 0x44eaf8: mov byte [ecx + 0x16], 0x0
      grid[0x29] = 0;                                               // 0x44eafc: mov byte [ecx + 0x29], 0x0
      eax = (lo16u(packedCenter) - 0x6) & 0xffff;                           // 0x44eb00: mov ax, word [ebp+0x10]; 0x44eb04: add ax, -0x6
      var_84 = eax;                                               // 0x44eb08: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x6) & 0xffff;                           // 0x44eb0f: mov dx, word [ebp+0x12]; 0x44eb13: add dx, -0x6
      var_82 = edx;                                               // 0x44eb17: mov word [ebp-0x82], dx
      var_50 = eax;                                               // 0x44eb26: mov dword [ebp-0x50], eax (between the push and the call; only the low 16 bits are ever read back)
      var_4c = edx;                                               // 0x44eb29: mov dword [ebp-0x4c], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44eb1e: push dword [ebp-0x84]; 0x44eb24: mov ecx,esi; 0x44eb2c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44eb31: test eax,eax; 0x44eb33: je 0x44eb58
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44eb35: push dword [ebp-0x84]; 0x44eb3b: mov ecx,esi; 0x44eb3d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44eb42: push eax; 0x44eb43..0x44eb47: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44eb4a: mov ecx,eax; 0x44eb4c..0x44eb4e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44eb54: test eax,eax; 0x44eb56: jne 0x44eb5c; 0x44eb58: xor eax,eax; 0x44eb5a: jmp; 0x44eb5c: mov eax,1
      // 0x44eb61: mov ecx, edi (ecx = s1)
      grid[0x3c] = eax & 0xff;                                      // 0x44eb63: mov byte [ecx + 0x3c], al
      eax = var_50;                                               // 0x44eb66: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44eb69: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x44eb70: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x44eb73: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44eb7a: push dword [ebp-0x84]; 0x44eb80: mov ecx,esi; 0x44eb82: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44eb87: test eax,eax; 0x44eb89: je 0x44ebae
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44eb8b: push dword [ebp-0x84]; 0x44eb91: mov ecx,esi; 0x44eb93: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44eb98: push eax; 0x44eb99..0x44eb9d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44eba0: mov ecx,eax; 0x44eba2..0x44eba4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ebaa: test eax,eax; 0x44ebac: jne 0x44ebb2; 0x44ebae: xor eax,eax; 0x44ebb0: jmp; 0x44ebb2: mov eax,1
      // 0x44ebb7: mov ecx, edi (ecx = s1)
      grid[0x4f] = eax & 0xff;                                      // 0x44ebb9: mov byte [ecx + 0x4f], al
      eax = var_50;                                               // 0x44ebbc: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ebbf: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x44ebc6: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ebcd: push dword [ebp-0x84]; 0x44ebd3: mov ecx,esi; 0x44ebd5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ebda: test eax,eax; 0x44ebdc: je 0x44ec01
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ebde: push dword [ebp-0x84]; 0x44ebe4: mov ecx,esi; 0x44ebe6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ebeb: push eax; 0x44ebec..0x44ebf0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ebf3: mov ecx,eax; 0x44ebf5..0x44ebf7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ebfd: test eax,eax; 0x44ebff: jne 0x44ec05; 0x44ec01: xor eax,eax; 0x44ec03: jmp; 0x44ec05: mov eax,1
      // 0x44ec0a: mov ecx, edi (ecx = s1)
      grid[0x62] = eax & 0xff;                                      // 0x44ec0c: mov byte [ecx + 0x62], al
      eax = var_50;                                               // 0x44ec0f: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ec12: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x44ec19: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x44ec1c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ec23: push dword [ebp-0x84]; 0x44ec29: mov ecx,esi; 0x44ec2b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ec30: test eax,eax; 0x44ec32: je 0x44ec57
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ec34: push dword [ebp-0x84]; 0x44ec3a: mov ecx,esi; 0x44ec3c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ec41: push eax; 0x44ec42..0x44ec46: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ec49: mov ecx,eax; 0x44ec4b..0x44ec4d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ec53: test eax,eax; 0x44ec55: jne 0x44ec5b; 0x44ec57: xor eax,eax; 0x44ec59: jmp; 0x44ec5b: mov eax,1
      // 0x44ec60: mov ecx, edi (ecx = s1)
      grid[0x75] = eax & 0xff;                                      // 0x44ec62: mov byte [ecx + 0x75], al
      eax = var_50;                                               // 0x44ec65: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ec68: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x44ec6f: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x44ec72: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ec79: push dword [ebp-0x84]; 0x44ec7f: mov ecx,esi; 0x44ec81: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ec86: test eax,eax; 0x44ec88: je 0x44ecad
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ec8a: push dword [ebp-0x84]; 0x44ec90: mov ecx,esi; 0x44ec92: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ec97: push eax; 0x44ec98..0x44ec9c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ec9f: mov ecx,eax; 0x44eca1..0x44eca3: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44eca9: test eax,eax; 0x44ecab: jne 0x44ecb1; 0x44ecad: xor eax,eax; 0x44ecaf: jmp; 0x44ecb1: mov eax,1
      // 0x44ecb6: mov ecx, edi (ecx = s1)
      grid[0x88] = eax & 0xff;                                      // 0x44ecb8: mov byte [ecx + 0x88], al
      eax = var_50;                                               // 0x44ecbe: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ecc1: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x44ecc8: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x44eccb: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ecd2: push dword [ebp-0x84]; 0x44ecd8: mov ecx,esi; 0x44ecda: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ecdf: test eax,eax; 0x44ece1: je 0x44ed06
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ece3: push dword [ebp-0x84]; 0x44ece9: mov ecx,esi; 0x44eceb: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ecf0: push eax; 0x44ecf1..0x44ecf5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ecf8: mov ecx,eax; 0x44ecfa..0x44ecfc: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ed02: test eax,eax; 0x44ed04: jne 0x44ed0a; 0x44ed06: xor eax,eax; 0x44ed08: jmp; 0x44ed0a: mov eax,1
      // 0x44ed0f: mov ecx, edi (ecx = s1)
      grid[0x9b] = eax & 0xff;                                      // 0x44ed11: mov byte [ecx + 0x9b], al
      eax = var_50;                                               // 0x44ed17: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ed1a: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44ed21: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44ed25: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ed2c: push dword [ebp-0x84]; 0x44ed32: mov ecx,esi; 0x44ed34: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ed39: test eax,eax; 0x44ed3b: je 0x44ed60
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ed3d: push dword [ebp-0x84]; 0x44ed43: mov ecx,esi; 0x44ed45: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ed4a: push eax; 0x44ed4b..0x44ed4f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ed52: mov ecx,eax; 0x44ed54..0x44ed56: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ed5c: test eax,eax; 0x44ed5e: jne 0x44ed64; 0x44ed60: xor eax,eax; 0x44ed62: jmp; 0x44ed64: mov eax,1
      // 0x44ed69: mov ecx, edi (ecx = s1)
      grid[0xae] = eax & 0xff;                                      // 0x44ed6b: mov byte [ecx + 0xae], al
      eax = var_50;                                               // 0x44ed71: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ed74: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x44ed7b: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x44ed7e: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ed85: push dword [ebp-0x84]; 0x44ed8b: mov ecx,esi; 0x44ed8d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ed92: test eax,eax; 0x44ed94: je 0x44edb9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ed96: push dword [ebp-0x84]; 0x44ed9c: mov ecx,esi; 0x44ed9e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44eda3: push eax; 0x44eda4..0x44eda8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44edab: mov ecx,eax; 0x44edad..0x44edaf: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44edb5: test eax,eax; 0x44edb7: jne 0x44edbd; 0x44edb9: xor eax,eax; 0x44edbb: jmp; 0x44edbd: mov eax,1
      // 0x44edc2: mov ecx, edi (ecx = s1)
      grid[0xc1] = eax & 0xff;                                      // 0x44edc4: mov byte [ecx + 0xc1], al
      eax = var_50;                                               // 0x44edca: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44edcd: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x44edd4: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x44edd7: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44edde: push dword [ebp-0x84]; 0x44ede4: mov ecx,esi; 0x44ede6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44edeb: test eax,eax; 0x44eded: je 0x44ee12
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44edef: push dword [ebp-0x84]; 0x44edf5: mov ecx,esi; 0x44edf7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44edfc: push eax; 0x44edfd..0x44ee01: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ee04: mov ecx,eax; 0x44ee06..0x44ee08: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ee0e: test eax,eax; 0x44ee10: jne 0x44ee16; 0x44ee12: xor eax,eax; 0x44ee14: jmp; 0x44ee16: mov eax,1
      // 0x44ee1b: mov ecx, edi (ecx = s1)
      grid[0xd4] = eax & 0xff;                                      // 0x44ee1d: mov byte [ecx + 0xd4], al
      eax = var_50;                                               // 0x44ee23: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ee26: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x44ee2d: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x44ee30: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ee37: push dword [ebp-0x84]; 0x44ee3d: mov ecx,esi; 0x44ee3f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ee44: test eax,eax; 0x44ee46: je 0x44ee6b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ee48: push dword [ebp-0x84]; 0x44ee4e: mov ecx,esi; 0x44ee50: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ee55: push eax; 0x44ee56..0x44ee5a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ee5d: mov ecx,eax; 0x44ee5f..0x44ee61: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ee67: test eax,eax; 0x44ee69: jne 0x44ee6f; 0x44ee6b: xor eax,eax; 0x44ee6d: jmp; 0x44ee6f: mov eax,1
      // 0x44ee74: mov ecx, edi (ecx = s1)
      grid[0xe7] = eax & 0xff;                                      // 0x44ee76: mov byte [ecx + 0xe7], al
      eax = var_50;                                               // 0x44ee7c: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ee7f: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x44ee86: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x44ee89: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ee90: push dword [ebp-0x84]; 0x44ee96: mov ecx,esi; 0x44ee98: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ee9d: test eax,eax; 0x44ee9f: je 0x44eec4
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44eea1: push dword [ebp-0x84]; 0x44eea7: mov ecx,esi; 0x44eea9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44eeae: push eax; 0x44eeaf..0x44eeb3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44eeb6: mov ecx,eax; 0x44eeb8..0x44eeba: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44eec0: test eax,eax; 0x44eec2: jne 0x44eec8; 0x44eec4: xor eax,eax; 0x44eec6: jmp; 0x44eec8: mov eax,1
      // 0x44eecd: mov ecx, edi (ecx = s1)
      grid[0xfa] = eax & 0xff;                                      // 0x44eecf: mov byte [ecx + 0xfa], al
      eax = var_50;                                               // 0x44eed5: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44eed8: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x44eedf: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x44eee2: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44eee9: push dword [ebp-0x84]; 0x44eeef: mov ecx,esi; 0x44eef1: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44eef6: test eax,eax; 0x44eef8: je 0x44ef1d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44eefa: push dword [ebp-0x84]; 0x44ef00: mov ecx,esi; 0x44ef02: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ef07: push eax; 0x44ef08..0x44ef0c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ef0f: mov ecx,eax; 0x44ef11..0x44ef13: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ef19: test eax,eax; 0x44ef1b: jne 0x44ef21; 0x44ef1d: xor eax,eax; 0x44ef1f: jmp; 0x44ef21: mov eax,1
      // 0x44ef26: mov ecx, edi (ecx = s1)
      grid[0x10d] = eax & 0xff;                                     // 0x44ef28: mov byte [ecx + 0x10d], al
      eax = var_50;                                               // 0x44ef2e: mov eax, dword [ebp-0x50]
      var_84 = eax;                                               // 0x44ef31: mov word [ebp-0x84], ax
      eax = (hi16u(packedCenter) + 0x6) & 0xffff;                           // 0x44ef38: mov ax, word [ebp+0x12]; 0x44ef3c: add ax, 0x6
      var_82 = eax;                                               // 0x44ef40: mov word [ebp-0x82], ax
      var_48 = eax;                                               // 0x44ef4f: mov dword [ebp-0x48], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ef47: push dword [ebp-0x84]; 0x44ef4d: mov ecx,esi; 0x44ef52: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ef57: test eax,eax; 0x44ef59: je 0x44ef7e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ef5b: push dword [ebp-0x84]; 0x44ef61: mov ecx,esi; 0x44ef63: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ef68: push eax; 0x44ef69..0x44ef6d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ef70: mov ecx,eax; 0x44ef72..0x44ef74: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ef7a: test eax,eax; 0x44ef7c: jne 0x44ef82; 0x44ef7e: xor eax,eax; 0x44ef80: jmp; 0x44ef82: mov eax,1
      // 0x44ef87: mov ecx, edi (ecx = s1)
      grid[0x120] = eax & 0xff;                                     // 0x44ef89: mov byte [ecx + 0x120], al
      grid[0x133] = 0;                                              // 0x44ef8f: mov byte [ecx + 0x133], 0x0
      grid[0x146] = 0;                                              // 0x44ef96: mov byte [ecx + 0x146], 0x0
      grid[0x159] = 0;                                              // 0x44ef9d: mov byte [ecx + 0x159], 0x0
      grid[0x4] = 0;                                                // 0x44efa4: mov byte [ecx + 0x4], 0x0
      grid[0x17] = 0;                                               // 0x44efa8: mov byte [ecx + 0x17], 0x0
      eax = (lo16u(packedCenter) - 0x5) & 0xffff;                           // 0x44efac: mov ax, word [ebp+0x10]; 0x44efb0: add ax, -0x5
      var_84 = eax;                                               // 0x44efb4: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x7) & 0xffff;                           // 0x44efbb: mov dx, word [ebp+0x12]; 0x44efbf: add dx, -0x7
      var_82 = edx;                                               // 0x44efc3: mov word [ebp-0x82], dx
      var_44 = eax;                                               // 0x44efd2: mov dword [ebp-0x44], eax (between the push and the call; only the low 16 bits are ever read back)
      var_40 = edx;                                               // 0x44efd5: mov dword [ebp-0x40], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44efca: push dword [ebp-0x84]; 0x44efd0: mov ecx,esi; 0x44efd8: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44efdd: test eax,eax; 0x44efdf: je 0x44f004
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44efe1: push dword [ebp-0x84]; 0x44efe7: mov ecx,esi; 0x44efe9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44efee: push eax; 0x44efef..0x44eff3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44eff6: mov ecx,eax; 0x44eff8..0x44effa: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f000: test eax,eax; 0x44f002: jne 0x44f008; 0x44f004: xor eax,eax; 0x44f006: jmp; 0x44f008: mov eax,1
      // 0x44f00d: mov ecx, edi (ecx = s1)
      grid[0x2a] = eax & 0xff;                                      // 0x44f00f: mov byte [ecx + 0x2a], al
      eax = var_44;                                               // 0x44f012: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f015: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x44f01c: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x44f01f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f026: push dword [ebp-0x84]; 0x44f02c: mov ecx,esi; 0x44f02e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f033: test eax,eax; 0x44f035: je 0x44f05a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f037: push dword [ebp-0x84]; 0x44f03d: mov ecx,esi; 0x44f03f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f044: push eax; 0x44f045..0x44f049: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f04c: mov ecx,eax; 0x44f04e..0x44f050: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f056: test eax,eax; 0x44f058: jne 0x44f05e; 0x44f05a: xor eax,eax; 0x44f05c: jmp; 0x44f05e: mov eax,1
      // 0x44f063: mov ecx, edi (ecx = s1)
      grid[0x3d] = eax & 0xff;                                      // 0x44f065: mov byte [ecx + 0x3d], al
      eax = var_44;                                               // 0x44f068: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f06b: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x44f072: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x44f075: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f07c: push dword [ebp-0x84]; 0x44f082: mov ecx,esi; 0x44f084: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f089: test eax,eax; 0x44f08b: je 0x44f0b0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f08d: push dword [ebp-0x84]; 0x44f093: mov ecx,esi; 0x44f095: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f09a: push eax; 0x44f09b..0x44f09f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f0a2: mov ecx,eax; 0x44f0a4..0x44f0a6: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f0ac: test eax,eax; 0x44f0ae: jne 0x44f0b4; 0x44f0b0: xor eax,eax; 0x44f0b2: jmp; 0x44f0b4: mov eax,1
      // 0x44f0b9: mov ecx, edi (ecx = s1)
      grid[0x50] = eax & 0xff;                                      // 0x44f0bb: mov byte [ecx + 0x50], al
      eax = var_44;                                               // 0x44f0be: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f0c1: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x44f0c8: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f0cf: push dword [ebp-0x84]; 0x44f0d5: mov ecx,esi; 0x44f0d7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f0dc: test eax,eax; 0x44f0de: je 0x44f103
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f0e0: push dword [ebp-0x84]; 0x44f0e6: mov ecx,esi; 0x44f0e8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f0ed: push eax; 0x44f0ee..0x44f0f2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f0f5: mov ecx,eax; 0x44f0f7..0x44f0f9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f0ff: test eax,eax; 0x44f101: jne 0x44f107; 0x44f103: xor eax,eax; 0x44f105: jmp; 0x44f107: mov eax,1
      // 0x44f10c: mov ecx, edi (ecx = s1)
      grid[0x63] = eax & 0xff;                                      // 0x44f10e: mov byte [ecx + 0x63], al
      eax = var_44;                                               // 0x44f111: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f114: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x44f11b: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x44f11e: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f125: push dword [ebp-0x84]; 0x44f12b: mov ecx,esi; 0x44f12d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f132: test eax,eax; 0x44f134: je 0x44f159
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f136: push dword [ebp-0x84]; 0x44f13c: mov ecx,esi; 0x44f13e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f143: push eax; 0x44f144..0x44f148: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f14b: mov ecx,eax; 0x44f14d..0x44f14f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f155: test eax,eax; 0x44f157: jne 0x44f15d; 0x44f159: xor eax,eax; 0x44f15b: jmp; 0x44f15d: mov eax,1
      // 0x44f162: mov ecx, edi (ecx = s1)
      grid[0x76] = eax & 0xff;                                      // 0x44f164: mov byte [ecx + 0x76], al
      eax = var_44;                                               // 0x44f167: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f16a: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x44f171: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x44f174: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f17b: push dword [ebp-0x84]; 0x44f181: mov ecx,esi; 0x44f183: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f188: test eax,eax; 0x44f18a: je 0x44f1af
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f18c: push dword [ebp-0x84]; 0x44f192: mov ecx,esi; 0x44f194: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f199: push eax; 0x44f19a..0x44f19e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f1a1: mov ecx,eax; 0x44f1a3..0x44f1a5: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f1ab: test eax,eax; 0x44f1ad: jne 0x44f1b3; 0x44f1af: xor eax,eax; 0x44f1b1: jmp; 0x44f1b3: mov eax,1
      // 0x44f1b8: mov ecx, edi (ecx = s1)
      grid[0x89] = eax & 0xff;                                      // 0x44f1ba: mov byte [ecx + 0x89], al
      eax = var_44;                                               // 0x44f1c0: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f1c3: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x44f1ca: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x44f1cd: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f1d4: push dword [ebp-0x84]; 0x44f1da: mov ecx,esi; 0x44f1dc: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f1e1: test eax,eax; 0x44f1e3: je 0x44f208
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f1e5: push dword [ebp-0x84]; 0x44f1eb: mov ecx,esi; 0x44f1ed: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f1f2: push eax; 0x44f1f3..0x44f1f7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f1fa: mov ecx,eax; 0x44f1fc..0x44f1fe: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f204: test eax,eax; 0x44f206: jne 0x44f20c; 0x44f208: xor eax,eax; 0x44f20a: jmp; 0x44f20c: mov eax,1
      // 0x44f211: mov ecx, edi (ecx = s1)
      grid[0x9c] = eax & 0xff;                                      // 0x44f213: mov byte [ecx + 0x9c], al
      eax = var_44;                                               // 0x44f219: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f21c: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44f223: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44f227: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f22e: push dword [ebp-0x84]; 0x44f234: mov ecx,esi; 0x44f236: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f23b: test eax,eax; 0x44f23d: je 0x44f262
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f23f: push dword [ebp-0x84]; 0x44f245: mov ecx,esi; 0x44f247: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f24c: push eax; 0x44f24d..0x44f251: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f254: mov ecx,eax; 0x44f256..0x44f258: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f25e: test eax,eax; 0x44f260: jne 0x44f266; 0x44f262: xor eax,eax; 0x44f264: jmp; 0x44f266: mov eax,1
      // 0x44f26b: mov ecx, edi (ecx = s1)
      grid[0xaf] = eax & 0xff;                                      // 0x44f26d: mov byte [ecx + 0xaf], al
      eax = var_44;                                               // 0x44f273: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f276: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x44f27d: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x44f280: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f287: push dword [ebp-0x84]; 0x44f28d: mov ecx,esi; 0x44f28f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f294: test eax,eax; 0x44f296: je 0x44f2bb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f298: push dword [ebp-0x84]; 0x44f29e: mov ecx,esi; 0x44f2a0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f2a5: push eax; 0x44f2a6..0x44f2aa: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f2ad: mov ecx,eax; 0x44f2af..0x44f2b1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f2b7: test eax,eax; 0x44f2b9: jne 0x44f2bf; 0x44f2bb: xor eax,eax; 0x44f2bd: jmp; 0x44f2bf: mov eax,1
      // 0x44f2c4: mov ecx, edi (ecx = s1)
      grid[0xc2] = eax & 0xff;                                      // 0x44f2c6: mov byte [ecx + 0xc2], al
      eax = var_44;                                               // 0x44f2cc: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f2cf: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x44f2d6: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x44f2d9: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f2e0: push dword [ebp-0x84]; 0x44f2e6: mov ecx,esi; 0x44f2e8: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f2ed: test eax,eax; 0x44f2ef: je 0x44f314
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f2f1: push dword [ebp-0x84]; 0x44f2f7: mov ecx,esi; 0x44f2f9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f2fe: push eax; 0x44f2ff..0x44f303: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f306: mov ecx,eax; 0x44f308..0x44f30a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f310: test eax,eax; 0x44f312: jne 0x44f318; 0x44f314: xor eax,eax; 0x44f316: jmp; 0x44f318: mov eax,1
      // 0x44f31d: mov ecx, edi (ecx = s1)
      grid[0xd5] = eax & 0xff;                                      // 0x44f31f: mov byte [ecx + 0xd5], al
      eax = var_44;                                               // 0x44f325: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f328: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x44f32f: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x44f332: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f339: push dword [ebp-0x84]; 0x44f33f: mov ecx,esi; 0x44f341: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f346: test eax,eax; 0x44f348: je 0x44f36d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f34a: push dword [ebp-0x84]; 0x44f350: mov ecx,esi; 0x44f352: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f357: push eax; 0x44f358..0x44f35c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f35f: mov ecx,eax; 0x44f361..0x44f363: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f369: test eax,eax; 0x44f36b: jne 0x44f371; 0x44f36d: xor eax,eax; 0x44f36f: jmp; 0x44f371: mov eax,1
      // 0x44f376: mov ecx, edi (ecx = s1)
      grid[0xe8] = eax & 0xff;                                      // 0x44f378: mov byte [ecx + 0xe8], al
      eax = var_44;                                               // 0x44f37e: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f381: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x44f388: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x44f38b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f392: push dword [ebp-0x84]; 0x44f398: mov ecx,esi; 0x44f39a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f39f: test eax,eax; 0x44f3a1: je 0x44f3c6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f3a3: push dword [ebp-0x84]; 0x44f3a9: mov ecx,esi; 0x44f3ab: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f3b0: push eax; 0x44f3b1..0x44f3b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f3b8: mov ecx,eax; 0x44f3ba..0x44f3bc: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f3c2: test eax,eax; 0x44f3c4: jne 0x44f3ca; 0x44f3c6: xor eax,eax; 0x44f3c8: jmp; 0x44f3ca: mov eax,1
      // 0x44f3cf: mov ecx, edi (ecx = s1)
      grid[0xfb] = eax & 0xff;                                      // 0x44f3d1: mov byte [ecx + 0xfb], al
      eax = var_44;                                               // 0x44f3d7: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f3da: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x44f3e1: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x44f3e4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f3eb: push dword [ebp-0x84]; 0x44f3f1: mov ecx,esi; 0x44f3f3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f3f8: test eax,eax; 0x44f3fa: je 0x44f41f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f3fc: push dword [ebp-0x84]; 0x44f402: mov ecx,esi; 0x44f404: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f409: push eax; 0x44f40a..0x44f40e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f411: mov ecx,eax; 0x44f413..0x44f415: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f41b: test eax,eax; 0x44f41d: jne 0x44f423; 0x44f41f: xor eax,eax; 0x44f421: jmp; 0x44f423: mov eax,1
      // 0x44f428: mov ecx, edi (ecx = s1)
      grid[0x10e] = eax & 0xff;                                     // 0x44f42a: mov byte [ecx + 0x10e], al
      eax = var_44;                                               // 0x44f430: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f433: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x44f43a: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x44f43d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f444: push dword [ebp-0x84]; 0x44f44a: mov ecx,esi; 0x44f44c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f451: test eax,eax; 0x44f453: je 0x44f478
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f455: push dword [ebp-0x84]; 0x44f45b: mov ecx,esi; 0x44f45d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f462: push eax; 0x44f463..0x44f467: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f46a: mov ecx,eax; 0x44f46c..0x44f46e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f474: test eax,eax; 0x44f476: jne 0x44f47c; 0x44f478: xor eax,eax; 0x44f47a: jmp; 0x44f47c: mov eax,1
      // 0x44f481: mov ecx, edi (ecx = s1)
      grid[0x121] = eax & 0xff;                                     // 0x44f483: mov byte [ecx + 0x121], al
      eax = var_44;                                               // 0x44f489: mov eax, dword [ebp-0x44]
      var_84 = eax;                                               // 0x44f48c: mov word [ebp-0x84], ax
      eax = (hi16u(packedCenter) + 0x7) & 0xffff;                           // 0x44f493: mov ax, word [ebp+0x12]; 0x44f497: add ax, 0x7
      var_82 = eax;                                               // 0x44f49b: mov word [ebp-0x82], ax
      var_3c = eax;                                               // 0x44f4aa: mov dword [ebp-0x3c], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f4a2: push dword [ebp-0x84]; 0x44f4a8: mov ecx,esi; 0x44f4ad: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f4b2: test eax,eax; 0x44f4b4: je 0x44f4d9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f4b6: push dword [ebp-0x84]; 0x44f4bc: mov ecx,esi; 0x44f4be: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f4c3: push eax; 0x44f4c4..0x44f4c8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f4cb: mov ecx,eax; 0x44f4cd..0x44f4cf: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f4d5: test eax,eax; 0x44f4d7: jne 0x44f4dd; 0x44f4d9: xor eax,eax; 0x44f4db: jmp; 0x44f4dd: mov eax,1
      // 0x44f4e2: mov ecx, edi (ecx = s1)
      grid[0x134] = eax & 0xff;                                     // 0x44f4e4: mov byte [ecx + 0x134], al
      grid[0x147] = 0;                                              // 0x44f4ea: mov byte [ecx + 0x147], 0x0
      grid[0x15a] = 0;                                              // 0x44f4f1: mov byte [ecx + 0x15a], 0x0
      grid[0x5] = 0;                                                // 0x44f4f8: mov byte [ecx + 0x5], 0x0
      eax = (lo16u(packedCenter) - 0x4) & 0xffff;                           // 0x44f4fc: mov ax, word [ebp+0x10]; 0x44f500: add ax, -0x4
      var_84 = eax;                                               // 0x44f504: mov word [ebp-0x84], ax
      edx = (hi16u(packedCenter) - 0x8) & 0xffff;                           // 0x44f50b: mov dx, word [ebp+0x12]; 0x44f50f: add dx, -0x8
      var_82 = edx;                                               // 0x44f513: mov word [ebp-0x82], dx
      var_38 = eax;                                               // 0x44f522: mov dword [ebp-0x38], eax (between the push and the call; only the low 16 bits are ever read back)
      var_34 = edx;                                               // 0x44f525: mov dword [ebp-0x34], edx (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f51a: push dword [ebp-0x84]; 0x44f520: mov ecx,esi; 0x44f528: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f52d: test eax,eax; 0x44f52f: je 0x44f554
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f531: push dword [ebp-0x84]; 0x44f537: mov ecx,esi; 0x44f539: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f53e: push eax; 0x44f53f..0x44f543: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f546: mov ecx,eax; 0x44f548..0x44f54a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f550: test eax,eax; 0x44f552: jne 0x44f558; 0x44f554: xor eax,eax; 0x44f556: jmp; 0x44f558: mov eax,1
      // 0x44f55d: mov ecx, edi (ecx = s1)
      grid[0x18] = eax & 0xff;                                      // 0x44f55f: mov byte [ecx + 0x18], al
      eax = var_38;                                               // 0x44f562: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f565: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x44f56c: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x44f56f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f576: push dword [ebp-0x84]; 0x44f57c: mov ecx,esi; 0x44f57e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f583: test eax,eax; 0x44f585: je 0x44f5aa
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f587: push dword [ebp-0x84]; 0x44f58d: mov ecx,esi; 0x44f58f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f594: push eax; 0x44f595..0x44f599: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f59c: mov ecx,eax; 0x44f59e..0x44f5a0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f5a6: test eax,eax; 0x44f5a8: jne 0x44f5ae; 0x44f5aa: xor eax,eax; 0x44f5ac: jmp; 0x44f5ae: mov eax,1
      // 0x44f5b3: mov ecx, edi (ecx = s1)
      grid[0x2b] = eax & 0xff;                                      // 0x44f5b5: mov byte [ecx + 0x2b], al
      eax = var_38;                                               // 0x44f5b8: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f5bb: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x44f5c2: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x44f5c5: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f5cc: push dword [ebp-0x84]; 0x44f5d2: mov ecx,esi; 0x44f5d4: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f5d9: test eax,eax; 0x44f5db: je 0x44f600
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f5dd: push dword [ebp-0x84]; 0x44f5e3: mov ecx,esi; 0x44f5e5: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f5ea: push eax; 0x44f5eb..0x44f5ef: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f5f2: mov ecx,eax; 0x44f5f4..0x44f5f6: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f5fc: test eax,eax; 0x44f5fe: jne 0x44f604; 0x44f600: xor eax,eax; 0x44f602: jmp; 0x44f604: mov eax,1
      // 0x44f609: mov ecx, edi (ecx = s1)
      grid[0x3e] = eax & 0xff;                                      // 0x44f60b: mov byte [ecx + 0x3e], al
      eax = var_38;                                               // 0x44f60e: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f611: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x44f618: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x44f61b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f622: push dword [ebp-0x84]; 0x44f628: mov ecx,esi; 0x44f62a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f62f: test eax,eax; 0x44f631: je 0x44f656
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f633: push dword [ebp-0x84]; 0x44f639: mov ecx,esi; 0x44f63b: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f640: push eax; 0x44f641..0x44f645: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f648: mov ecx,eax; 0x44f64a..0x44f64c: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f652: test eax,eax; 0x44f654: jne 0x44f65a; 0x44f656: xor eax,eax; 0x44f658: jmp; 0x44f65a: mov eax,1
      // 0x44f65f: mov ecx, edi (ecx = s1)
      grid[0x51] = eax & 0xff;                                      // 0x44f661: mov byte [ecx + 0x51], al
      eax = var_38;                                               // 0x44f664: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f667: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x44f66e: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f675: push dword [ebp-0x84]; 0x44f67b: mov ecx,esi; 0x44f67d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f682: test eax,eax; 0x44f684: je 0x44f6a9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f686: push dword [ebp-0x84]; 0x44f68c: mov ecx,esi; 0x44f68e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f693: push eax; 0x44f694..0x44f698: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f69b: mov ecx,eax; 0x44f69d..0x44f69f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f6a5: test eax,eax; 0x44f6a7: jne 0x44f6ad; 0x44f6a9: xor eax,eax; 0x44f6ab: jmp; 0x44f6ad: mov eax,1
      // 0x44f6b2: mov ecx, edi (ecx = s1)
      grid[0x64] = eax & 0xff;                                      // 0x44f6b4: mov byte [ecx + 0x64], al
      eax = var_38;                                               // 0x44f6b7: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f6ba: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x44f6c1: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x44f6c4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f6cb: push dword [ebp-0x84]; 0x44f6d1: mov ecx,esi; 0x44f6d3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f6d8: test eax,eax; 0x44f6da: je 0x44f6ff
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f6dc: push dword [ebp-0x84]; 0x44f6e2: mov ecx,esi; 0x44f6e4: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f6e9: push eax; 0x44f6ea..0x44f6ee: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f6f1: mov ecx,eax; 0x44f6f3..0x44f6f5: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f6fb: test eax,eax; 0x44f6fd: jne 0x44f703; 0x44f6ff: xor eax,eax; 0x44f701: jmp; 0x44f703: mov eax,1
      // 0x44f708: mov ecx, edi (ecx = s1)
      grid[0x77] = eax & 0xff;                                      // 0x44f70a: mov byte [ecx + 0x77], al
      eax = var_38;                                               // 0x44f70d: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f710: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x44f717: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x44f71a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f721: push dword [ebp-0x84]; 0x44f727: mov ecx,esi; 0x44f729: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f72e: test eax,eax; 0x44f730: je 0x44f755
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f732: push dword [ebp-0x84]; 0x44f738: mov ecx,esi; 0x44f73a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f73f: push eax; 0x44f740..0x44f744: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f747: mov ecx,eax; 0x44f749..0x44f74b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f751: test eax,eax; 0x44f753: jne 0x44f759; 0x44f755: xor eax,eax; 0x44f757: jmp; 0x44f759: mov eax,1
      // 0x44f75e: mov ecx, edi (ecx = s1)
      grid[0x8a] = eax & 0xff;                                      // 0x44f760: mov byte [ecx + 0x8a], al
      eax = var_38;                                               // 0x44f766: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f769: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x44f770: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x44f773: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f77a: push dword [ebp-0x84]; 0x44f780: mov ecx,esi; 0x44f782: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f787: test eax,eax; 0x44f789: je 0x44f7ae
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f78b: push dword [ebp-0x84]; 0x44f791: mov ecx,esi; 0x44f793: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f798: push eax; 0x44f799..0x44f79d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f7a0: mov ecx,eax; 0x44f7a2..0x44f7a4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f7aa: test eax,eax; 0x44f7ac: jne 0x44f7b2; 0x44f7ae: xor eax,eax; 0x44f7b0: jmp; 0x44f7b2: mov eax,1
      // 0x44f7b7: mov ecx, edi (ecx = s1)
      grid[0x9d] = eax & 0xff;                                      // 0x44f7b9: mov byte [ecx + 0x9d], al
      eax = var_38;                                               // 0x44f7bf: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f7c2: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44f7c9: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44f7cd: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f7d4: push dword [ebp-0x84]; 0x44f7da: mov ecx,esi; 0x44f7dc: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f7e1: test eax,eax; 0x44f7e3: je 0x44f808
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f7e5: push dword [ebp-0x84]; 0x44f7eb: mov ecx,esi; 0x44f7ed: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f7f2: push eax; 0x44f7f3..0x44f7f7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f7fa: mov ecx,eax; 0x44f7fc..0x44f7fe: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f804: test eax,eax; 0x44f806: jne 0x44f80c; 0x44f808: xor eax,eax; 0x44f80a: jmp; 0x44f80c: mov eax,1
      // 0x44f811: mov ecx, edi (ecx = s1)
      grid[0xb0] = eax & 0xff;                                      // 0x44f813: mov byte [ecx + 0xb0], al
      eax = var_38;                                               // 0x44f819: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f81c: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x44f823: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x44f826: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f82d: push dword [ebp-0x84]; 0x44f833: mov ecx,esi; 0x44f835: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f83a: test eax,eax; 0x44f83c: je 0x44f861
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f83e: push dword [ebp-0x84]; 0x44f844: mov ecx,esi; 0x44f846: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f84b: push eax; 0x44f84c..0x44f850: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f853: mov ecx,eax; 0x44f855..0x44f857: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f85d: test eax,eax; 0x44f85f: jne 0x44f865; 0x44f861: xor eax,eax; 0x44f863: jmp; 0x44f865: mov eax,1
      // 0x44f86a: mov ecx, edi (ecx = s1)
      grid[0xc3] = eax & 0xff;                                      // 0x44f86c: mov byte [ecx + 0xc3], al
      eax = var_38;                                               // 0x44f872: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f875: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x44f87c: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x44f87f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f886: push dword [ebp-0x84]; 0x44f88c: mov ecx,esi; 0x44f88e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f893: test eax,eax; 0x44f895: je 0x44f8ba
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f897: push dword [ebp-0x84]; 0x44f89d: mov ecx,esi; 0x44f89f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f8a4: push eax; 0x44f8a5..0x44f8a9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f8ac: mov ecx,eax; 0x44f8ae..0x44f8b0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f8b6: test eax,eax; 0x44f8b8: jne 0x44f8be; 0x44f8ba: xor eax,eax; 0x44f8bc: jmp; 0x44f8be: mov eax,1
      // 0x44f8c3: mov ecx, edi (ecx = s1)
      grid[0xd6] = eax & 0xff;                                      // 0x44f8c5: mov byte [ecx + 0xd6], al
      eax = var_38;                                               // 0x44f8cb: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f8ce: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x44f8d5: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x44f8d8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f8df: push dword [ebp-0x84]; 0x44f8e5: mov ecx,esi; 0x44f8e7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f8ec: test eax,eax; 0x44f8ee: je 0x44f913
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f8f0: push dword [ebp-0x84]; 0x44f8f6: mov ecx,esi; 0x44f8f8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f8fd: push eax; 0x44f8fe..0x44f902: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f905: mov ecx,eax; 0x44f907..0x44f909: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f90f: test eax,eax; 0x44f911: jne 0x44f917; 0x44f913: xor eax,eax; 0x44f915: jmp; 0x44f917: mov eax,1
      // 0x44f91c: mov ecx, edi (ecx = s1)
      grid[0xe9] = eax & 0xff;                                      // 0x44f91e: mov byte [ecx + 0xe9], al
      eax = var_38;                                               // 0x44f924: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f927: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x44f92e: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x44f931: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f938: push dword [ebp-0x84]; 0x44f93e: mov ecx,esi; 0x44f940: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f945: test eax,eax; 0x44f947: je 0x44f96c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f949: push dword [ebp-0x84]; 0x44f94f: mov ecx,esi; 0x44f951: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f956: push eax; 0x44f957..0x44f95b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f95e: mov ecx,eax; 0x44f960..0x44f962: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f968: test eax,eax; 0x44f96a: jne 0x44f970; 0x44f96c: xor eax,eax; 0x44f96e: jmp; 0x44f970: mov eax,1
      // 0x44f975: mov ecx, edi (ecx = s1)
      grid[0xfc] = eax & 0xff;                                      // 0x44f977: mov byte [ecx + 0xfc], al
      eax = var_38;                                               // 0x44f97d: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f980: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x44f987: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x44f98a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f991: push dword [ebp-0x84]; 0x44f997: mov ecx,esi; 0x44f999: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f99e: test eax,eax; 0x44f9a0: je 0x44f9c5
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f9a2: push dword [ebp-0x84]; 0x44f9a8: mov ecx,esi; 0x44f9aa: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44f9af: push eax; 0x44f9b0..0x44f9b4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44f9b7: mov ecx,eax; 0x44f9b9..0x44f9bb: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44f9c1: test eax,eax; 0x44f9c3: jne 0x44f9c9; 0x44f9c5: xor eax,eax; 0x44f9c7: jmp; 0x44f9c9: mov eax,1
      // 0x44f9ce: mov ecx, edi (ecx = s1)
      grid[0x10f] = eax & 0xff;                                     // 0x44f9d0: mov byte [ecx + 0x10f], al
      eax = var_38;                                               // 0x44f9d6: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44f9d9: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x44f9e0: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x44f9e3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44f9ea: push dword [ebp-0x84]; 0x44f9f0: mov ecx,esi; 0x44f9f2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44f9f7: test eax,eax; 0x44f9f9: je 0x44fa1e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44f9fb: push dword [ebp-0x84]; 0x44fa01: mov ecx,esi; 0x44fa03: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fa08: push eax; 0x44fa09..0x44fa0d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fa10: mov ecx,eax; 0x44fa12..0x44fa14: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fa1a: test eax,eax; 0x44fa1c: jne 0x44fa22; 0x44fa1e: xor eax,eax; 0x44fa20: jmp; 0x44fa22: mov eax,1
      // 0x44fa27: mov ecx, edi (ecx = s1)
      grid[0x122] = eax & 0xff;                                     // 0x44fa29: mov byte [ecx + 0x122], al
      eax = var_38;                                               // 0x44fa2f: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44fa32: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x44fa39: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x44fa3c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fa43: push dword [ebp-0x84]; 0x44fa49: mov ecx,esi; 0x44fa4b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fa50: test eax,eax; 0x44fa52: je 0x44fa77
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fa54: push dword [ebp-0x84]; 0x44fa5a: mov ecx,esi; 0x44fa5c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fa61: push eax; 0x44fa62..0x44fa66: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fa69: mov ecx,eax; 0x44fa6b..0x44fa6d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fa73: test eax,eax; 0x44fa75: jne 0x44fa7b; 0x44fa77: xor eax,eax; 0x44fa79: jmp; 0x44fa7b: mov eax,1
      // 0x44fa80: mov ecx, edi (ecx = s1)
      grid[0x135] = eax & 0xff;                                     // 0x44fa82: mov byte [ecx + 0x135], al
      eax = var_38;                                               // 0x44fa88: mov eax, dword [ebp-0x38]
      var_84 = eax;                                               // 0x44fa8b: mov word [ebp-0x84], ax
      eax = (hi16u(packedCenter) + 0x8) & 0xffff;                           // 0x44fa92: mov ax, word [ebp+0x12]; 0x44fa96: add ax, 0x8
      var_82 = eax;                                               // 0x44fa9a: mov word [ebp-0x82], ax
      var_30 = eax;                                               // 0x44faa9: mov dword [ebp-0x30], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44faa1: push dword [ebp-0x84]; 0x44faa7: mov ecx,esi; 0x44faac: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fab1: test eax,eax; 0x44fab3: je 0x44fad8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fab5: push dword [ebp-0x84]; 0x44fabb: mov ecx,esi; 0x44fabd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fac2: push eax; 0x44fac3..0x44fac7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44faca: mov ecx,eax; 0x44facc..0x44face: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fad4: test eax,eax; 0x44fad6: jne 0x44fadc; 0x44fad8: xor eax,eax; 0x44fada: jmp; 0x44fadc: mov eax,1
      // 0x44fae1: mov ecx, edi (ecx = s1)
      grid[0x148] = eax & 0xff;                                     // 0x44fae3: mov byte [ecx + 0x148], al
      grid[0x15b] = 0;                                              // 0x44fae9: mov byte [ecx + 0x15b], 0x0
      grid[0x6] = 0;                                                // 0x44faf0: mov byte [ecx + 0x6], 0x0
      eax = (lo16u(packedCenter) - 0x3) & 0xffff;                           // 0x44faf4: mov ax, word [ebp+0x10]; 0x44faf8: add ax, -0x3
      var_84 = eax;                                               // 0x44fafc: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x44fb03: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x44fb06: mov word [ebp-0x82], dx
      var_2c = eax;                                               // 0x44fb15: mov dword [ebp-0x2c], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fb0d: push dword [ebp-0x84]; 0x44fb13: mov ecx,esi; 0x44fb18: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fb1d: test eax,eax; 0x44fb1f: je 0x44fb44
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fb21: push dword [ebp-0x84]; 0x44fb27: mov ecx,esi; 0x44fb29: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fb2e: push eax; 0x44fb2f..0x44fb33: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fb36: mov ecx,eax; 0x44fb38..0x44fb3a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fb40: test eax,eax; 0x44fb42: jne 0x44fb48; 0x44fb44: xor eax,eax; 0x44fb46: jmp; 0x44fb48: mov eax,1
      // 0x44fb4d: mov ecx, edi (ecx = s1)
      grid[0x19] = eax & 0xff;                                      // 0x44fb4f: mov byte [ecx + 0x19], al
      eax = var_2c;                                               // 0x44fb52: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fb55: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x44fb5c: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x44fb5f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fb66: push dword [ebp-0x84]; 0x44fb6c: mov ecx,esi; 0x44fb6e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fb73: test eax,eax; 0x44fb75: je 0x44fb9a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fb77: push dword [ebp-0x84]; 0x44fb7d: mov ecx,esi; 0x44fb7f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fb84: push eax; 0x44fb85..0x44fb89: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fb8c: mov ecx,eax; 0x44fb8e..0x44fb90: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fb96: test eax,eax; 0x44fb98: jne 0x44fb9e; 0x44fb9a: xor eax,eax; 0x44fb9c: jmp; 0x44fb9e: mov eax,1
      // 0x44fba3: mov ecx, edi (ecx = s1)
      grid[0x2c] = eax & 0xff;                                      // 0x44fba5: mov byte [ecx + 0x2c], al
      eax = var_2c;                                               // 0x44fba8: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fbab: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x44fbb2: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x44fbb5: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fbbc: push dword [ebp-0x84]; 0x44fbc2: mov ecx,esi; 0x44fbc4: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fbc9: test eax,eax; 0x44fbcb: je 0x44fbf0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fbcd: push dword [ebp-0x84]; 0x44fbd3: mov ecx,esi; 0x44fbd5: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fbda: push eax; 0x44fbdb..0x44fbdf: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fbe2: mov ecx,eax; 0x44fbe4..0x44fbe6: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fbec: test eax,eax; 0x44fbee: jne 0x44fbf4; 0x44fbf0: xor eax,eax; 0x44fbf2: jmp; 0x44fbf4: mov eax,1
      // 0x44fbf9: mov ecx, edi (ecx = s1)
      grid[0x3f] = eax & 0xff;                                      // 0x44fbfb: mov byte [ecx + 0x3f], al
      eax = var_2c;                                               // 0x44fbfe: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fc01: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x44fc08: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x44fc0b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fc12: push dword [ebp-0x84]; 0x44fc18: mov ecx,esi; 0x44fc1a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fc1f: test eax,eax; 0x44fc21: je 0x44fc46
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fc23: push dword [ebp-0x84]; 0x44fc29: mov ecx,esi; 0x44fc2b: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fc30: push eax; 0x44fc31..0x44fc35: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fc38: mov ecx,eax; 0x44fc3a..0x44fc3c: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fc42: test eax,eax; 0x44fc44: jne 0x44fc4a; 0x44fc46: xor eax,eax; 0x44fc48: jmp; 0x44fc4a: mov eax,1
      // 0x44fc4f: mov ecx, edi (ecx = s1)
      grid[0x52] = eax & 0xff;                                      // 0x44fc51: mov byte [ecx + 0x52], al
      eax = var_2c;                                               // 0x44fc54: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fc57: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x44fc5e: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fc65: push dword [ebp-0x84]; 0x44fc6b: mov ecx,esi; 0x44fc6d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fc72: test eax,eax; 0x44fc74: je 0x44fc99
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fc76: push dword [ebp-0x84]; 0x44fc7c: mov ecx,esi; 0x44fc7e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fc83: push eax; 0x44fc84..0x44fc88: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fc8b: mov ecx,eax; 0x44fc8d..0x44fc8f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fc95: test eax,eax; 0x44fc97: jne 0x44fc9d; 0x44fc99: xor eax,eax; 0x44fc9b: jmp; 0x44fc9d: mov eax,1
      // 0x44fca2: mov ecx, edi (ecx = s1)
      grid[0x65] = eax & 0xff;                                      // 0x44fca4: mov byte [ecx + 0x65], al
      eax = var_2c;                                               // 0x44fca7: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fcaa: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x44fcb1: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x44fcb4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fcbb: push dword [ebp-0x84]; 0x44fcc1: mov ecx,esi; 0x44fcc3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fcc8: test eax,eax; 0x44fcca: je 0x44fcef
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fccc: push dword [ebp-0x84]; 0x44fcd2: mov ecx,esi; 0x44fcd4: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fcd9: push eax; 0x44fcda..0x44fcde: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fce1: mov ecx,eax; 0x44fce3..0x44fce5: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fceb: test eax,eax; 0x44fced: jne 0x44fcf3; 0x44fcef: xor eax,eax; 0x44fcf1: jmp; 0x44fcf3: mov eax,1
      // 0x44fcf8: mov ecx, edi (ecx = s1)
      grid[0x78] = eax & 0xff;                                      // 0x44fcfa: mov byte [ecx + 0x78], al
      eax = var_2c;                                               // 0x44fcfd: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fd00: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x44fd07: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x44fd0a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fd11: push dword [ebp-0x84]; 0x44fd17: mov ecx,esi; 0x44fd19: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fd1e: test eax,eax; 0x44fd20: je 0x44fd45
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fd22: push dword [ebp-0x84]; 0x44fd28: mov ecx,esi; 0x44fd2a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fd2f: push eax; 0x44fd30..0x44fd34: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fd37: mov ecx,eax; 0x44fd39..0x44fd3b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fd41: test eax,eax; 0x44fd43: jne 0x44fd49; 0x44fd45: xor eax,eax; 0x44fd47: jmp; 0x44fd49: mov eax,1
      // 0x44fd4e: mov ecx, edi (ecx = s1)
      grid[0x8b] = eax & 0xff;                                      // 0x44fd50: mov byte [ecx + 0x8b], al
      eax = var_2c;                                               // 0x44fd56: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fd59: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x44fd60: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x44fd63: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fd6a: push dword [ebp-0x84]; 0x44fd70: mov ecx,esi; 0x44fd72: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fd77: test eax,eax; 0x44fd79: je 0x44fd9e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fd7b: push dword [ebp-0x84]; 0x44fd81: mov ecx,esi; 0x44fd83: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fd88: push eax; 0x44fd89..0x44fd8d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fd90: mov ecx,eax; 0x44fd92..0x44fd94: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fd9a: test eax,eax; 0x44fd9c: jne 0x44fda2; 0x44fd9e: xor eax,eax; 0x44fda0: jmp; 0x44fda2: mov eax,1
      // 0x44fda7: mov ecx, edi (ecx = s1)
      grid[0x9e] = eax & 0xff;                                      // 0x44fda9: mov byte [ecx + 0x9e], al
      eax = var_2c;                                               // 0x44fdaf: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fdb2: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x44fdb9: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x44fdbd: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fdc4: push dword [ebp-0x84]; 0x44fdca: mov ecx,esi; 0x44fdcc: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fdd1: test eax,eax; 0x44fdd3: je 0x44fdf8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fdd5: push dword [ebp-0x84]; 0x44fddb: mov ecx,esi; 0x44fddd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fde2: push eax; 0x44fde3..0x44fde7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fdea: mov ecx,eax; 0x44fdec..0x44fdee: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fdf4: test eax,eax; 0x44fdf6: jne 0x44fdfc; 0x44fdf8: xor eax,eax; 0x44fdfa: jmp; 0x44fdfc: mov eax,1
      // 0x44fe01: mov ecx, edi (ecx = s1)
      grid[0xb1] = eax & 0xff;                                      // 0x44fe03: mov byte [ecx + 0xb1], al
      eax = var_2c;                                               // 0x44fe09: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fe0c: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x44fe13: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x44fe16: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fe1d: push dword [ebp-0x84]; 0x44fe23: mov ecx,esi; 0x44fe25: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fe2a: test eax,eax; 0x44fe2c: je 0x44fe51
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fe2e: push dword [ebp-0x84]; 0x44fe34: mov ecx,esi; 0x44fe36: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fe3b: push eax; 0x44fe3c..0x44fe40: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fe43: mov ecx,eax; 0x44fe45..0x44fe47: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fe4d: test eax,eax; 0x44fe4f: jne 0x44fe55; 0x44fe51: xor eax,eax; 0x44fe53: jmp; 0x44fe55: mov eax,1
      // 0x44fe5a: mov ecx, edi (ecx = s1)
      grid[0xc4] = eax & 0xff;                                      // 0x44fe5c: mov byte [ecx + 0xc4], al
      eax = var_2c;                                               // 0x44fe62: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44fe65: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x44fe6c: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x44fe6f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fe76: push dword [ebp-0x84]; 0x44fe7c: mov ecx,esi; 0x44fe7e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fe83: test eax,eax; 0x44fe85: je 0x44feaa
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fe87: push dword [ebp-0x84]; 0x44fe8d: mov ecx,esi; 0x44fe8f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fe94: push eax; 0x44fe95..0x44fe99: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fe9c: mov ecx,eax; 0x44fe9e..0x44fea0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44fea6: test eax,eax; 0x44fea8: jne 0x44feae; 0x44feaa: xor eax,eax; 0x44feac: jmp; 0x44feae: mov eax,1
      // 0x44feb3: mov ecx, edi (ecx = s1)
      grid[0xd7] = eax & 0xff;                                      // 0x44feb5: mov byte [ecx + 0xd7], al
      eax = var_2c;                                               // 0x44febb: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44febe: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x44fec5: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x44fec8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44fecf: push dword [ebp-0x84]; 0x44fed5: mov ecx,esi; 0x44fed7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44fedc: test eax,eax; 0x44fede: je 0x44ff03
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44fee0: push dword [ebp-0x84]; 0x44fee6: mov ecx,esi; 0x44fee8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44feed: push eax; 0x44feee..0x44fef2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44fef5: mov ecx,eax; 0x44fef7..0x44fef9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44feff: test eax,eax; 0x44ff01: jne 0x44ff07; 0x44ff03: xor eax,eax; 0x44ff05: jmp; 0x44ff07: mov eax,1
      // 0x44ff0c: mov ecx, edi (ecx = s1)
      grid[0xea] = eax & 0xff;                                      // 0x44ff0e: mov byte [ecx + 0xea], al
      eax = var_2c;                                               // 0x44ff14: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44ff17: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x44ff1e: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x44ff21: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ff28: push dword [ebp-0x84]; 0x44ff2e: mov ecx,esi; 0x44ff30: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ff35: test eax,eax; 0x44ff37: je 0x44ff5c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ff39: push dword [ebp-0x84]; 0x44ff3f: mov ecx,esi; 0x44ff41: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ff46: push eax; 0x44ff47..0x44ff4b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ff4e: mov ecx,eax; 0x44ff50..0x44ff52: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ff58: test eax,eax; 0x44ff5a: jne 0x44ff60; 0x44ff5c: xor eax,eax; 0x44ff5e: jmp; 0x44ff60: mov eax,1
      // 0x44ff65: mov ecx, edi (ecx = s1)
      grid[0xfd] = eax & 0xff;                                      // 0x44ff67: mov byte [ecx + 0xfd], al
      eax = var_2c;                                               // 0x44ff6d: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44ff70: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x44ff77: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x44ff7a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ff81: push dword [ebp-0x84]; 0x44ff87: mov ecx,esi; 0x44ff89: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ff8e: test eax,eax; 0x44ff90: je 0x44ffb5
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ff92: push dword [ebp-0x84]; 0x44ff98: mov ecx,esi; 0x44ff9a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44ff9f: push eax; 0x44ffa0..0x44ffa4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x44ffa7: mov ecx,eax; 0x44ffa9..0x44ffab: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x44ffb1: test eax,eax; 0x44ffb3: jne 0x44ffb9; 0x44ffb5: xor eax,eax; 0x44ffb7: jmp; 0x44ffb9: mov eax,1
      // 0x44ffbe: mov ecx, edi (ecx = s1)
      grid[0x110] = eax & 0xff;                                     // 0x44ffc0: mov byte [ecx + 0x110], al
      eax = var_2c;                                               // 0x44ffc6: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x44ffc9: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x44ffd0: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x44ffd3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x44ffda: push dword [ebp-0x84]; 0x44ffe0: mov ecx,esi; 0x44ffe2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x44ffe7: test eax,eax; 0x44ffe9: je 0x45000e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x44ffeb: push dword [ebp-0x84]; 0x44fff1: mov ecx,esi; 0x44fff3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x44fff8: push eax; 0x44fff9..0x44fffd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450000: mov ecx,eax; 0x450002..0x450004: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45000a: test eax,eax; 0x45000c: jne 0x450012; 0x45000e: xor eax,eax; 0x450010: jmp; 0x450012: mov eax,1
      // 0x450017: mov ecx, edi (ecx = s1)
      grid[0x123] = eax & 0xff;                                     // 0x450019: mov byte [ecx + 0x123], al
      eax = var_2c;                                               // 0x45001f: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x450022: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x450029: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x45002c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450033: push dword [ebp-0x84]; 0x450039: mov ecx,esi; 0x45003b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450040: test eax,eax; 0x450042: je 0x450067
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450044: push dword [ebp-0x84]; 0x45004a: mov ecx,esi; 0x45004c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450051: push eax; 0x450052..0x450056: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450059: mov ecx,eax; 0x45005b..0x45005d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450063: test eax,eax; 0x450065: jne 0x45006b; 0x450067: xor eax,eax; 0x450069: jmp; 0x45006b: mov eax,1
      // 0x450070: mov ecx, edi (ecx = s1)
      grid[0x136] = eax & 0xff;                                     // 0x450072: mov byte [ecx + 0x136], al
      eax = var_2c;                                               // 0x450078: mov eax, dword [ebp-0x2c]
      var_84 = eax;                                               // 0x45007b: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x450082: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x450085: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45008c: push dword [ebp-0x84]; 0x450092: mov ecx,esi; 0x450094: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450099: test eax,eax; 0x45009b: je 0x4500c0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45009d: push dword [ebp-0x84]; 0x4500a3: mov ecx,esi; 0x4500a5: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4500aa: push eax; 0x4500ab..0x4500af: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4500b2: mov ecx,eax; 0x4500b4..0x4500b6: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4500bc: test eax,eax; 0x4500be: jne 0x4500c4; 0x4500c0: xor eax,eax; 0x4500c2: jmp; 0x4500c4: mov eax,1
      // 0x4500c9: mov ecx, edi (ecx = s1)
      grid[0x149] = eax & 0xff;                                     // 0x4500cb: mov byte [ecx + 0x149], al
      grid[0x15c] = 0;                                              // 0x4500d1: mov byte [ecx + 0x15c], 0x0
      grid[0x7] = 0;                                                // 0x4500d8: mov byte [ecx + 0x7], 0x0
      eax = (lo16u(packedCenter) - 0x2) & 0xffff;                           // 0x4500dc: mov ax, word [ebp+0x10]; 0x4500e0: add ax, -0x2
      var_84 = eax;                                               // 0x4500e4: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x4500eb: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x4500ee: mov word [ebp-0x82], dx
      var_28 = eax;                                               // 0x4500fd: mov dword [ebp-0x28], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4500f5: push dword [ebp-0x84]; 0x4500fb: mov ecx,esi; 0x450100: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450105: test eax,eax; 0x450107: je 0x45012c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450109: push dword [ebp-0x84]; 0x45010f: mov ecx,esi; 0x450111: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450116: push eax; 0x450117..0x45011b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45011e: mov ecx,eax; 0x450120..0x450122: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450128: test eax,eax; 0x45012a: jne 0x450130; 0x45012c: xor eax,eax; 0x45012e: jmp; 0x450130: mov eax,1
      // 0x450135: mov ecx, edi (ecx = s1)
      grid[0x1a] = eax & 0xff;                                      // 0x450137: mov byte [ecx + 0x1a], al
      eax = var_28;                                               // 0x45013a: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x45013d: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x450144: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x450147: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45014e: push dword [ebp-0x84]; 0x450154: mov ecx,esi; 0x450156: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45015b: test eax,eax; 0x45015d: je 0x450182
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45015f: push dword [ebp-0x84]; 0x450165: mov ecx,esi; 0x450167: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45016c: push eax; 0x45016d..0x450171: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450174: mov ecx,eax; 0x450176..0x450178: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45017e: test eax,eax; 0x450180: jne 0x450186; 0x450182: xor eax,eax; 0x450184: jmp; 0x450186: mov eax,1
      // 0x45018b: mov ecx, edi (ecx = s1)
      grid[0x2d] = eax & 0xff;                                      // 0x45018d: mov byte [ecx + 0x2d], al
      eax = var_28;                                               // 0x450190: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x450193: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x45019a: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x45019d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4501a4: push dword [ebp-0x84]; 0x4501aa: mov ecx,esi; 0x4501ac: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4501b1: test eax,eax; 0x4501b3: je 0x4501d8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4501b5: push dword [ebp-0x84]; 0x4501bb: mov ecx,esi; 0x4501bd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4501c2: push eax; 0x4501c3..0x4501c7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4501ca: mov ecx,eax; 0x4501cc..0x4501ce: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4501d4: test eax,eax; 0x4501d6: jne 0x4501dc; 0x4501d8: xor eax,eax; 0x4501da: jmp; 0x4501dc: mov eax,1
      // 0x4501e1: mov ecx, edi (ecx = s1)
      grid[0x40] = eax & 0xff;                                      // 0x4501e3: mov byte [ecx + 0x40], al
      eax = var_28;                                               // 0x4501e6: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4501e9: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x4501f0: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x4501f3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4501fa: push dword [ebp-0x84]; 0x450200: mov ecx,esi; 0x450202: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450207: test eax,eax; 0x450209: je 0x45022e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45020b: push dword [ebp-0x84]; 0x450211: mov ecx,esi; 0x450213: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450218: push eax; 0x450219..0x45021d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450220: mov ecx,eax; 0x450222..0x450224: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45022a: test eax,eax; 0x45022c: jne 0x450232; 0x45022e: xor eax,eax; 0x450230: jmp; 0x450232: mov eax,1
      // 0x450237: mov ecx, edi (ecx = s1)
      grid[0x53] = eax & 0xff;                                      // 0x450239: mov byte [ecx + 0x53], al
      eax = var_28;                                               // 0x45023c: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x45023f: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x450246: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45024d: push dword [ebp-0x84]; 0x450253: mov ecx,esi; 0x450255: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45025a: test eax,eax; 0x45025c: je 0x450281
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45025e: push dword [ebp-0x84]; 0x450264: mov ecx,esi; 0x450266: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45026b: push eax; 0x45026c..0x450270: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450273: mov ecx,eax; 0x450275..0x450277: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45027d: test eax,eax; 0x45027f: jne 0x450285; 0x450281: xor eax,eax; 0x450283: jmp; 0x450285: mov eax,1
      // 0x45028a: mov ecx, edi (ecx = s1)
      grid[0x66] = eax & 0xff;                                      // 0x45028c: mov byte [ecx + 0x66], al
      eax = var_28;                                               // 0x45028f: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x450292: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x450299: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x45029c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4502a3: push dword [ebp-0x84]; 0x4502a9: mov ecx,esi; 0x4502ab: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4502b0: test eax,eax; 0x4502b2: je 0x4502d7
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4502b4: push dword [ebp-0x84]; 0x4502ba: mov ecx,esi; 0x4502bc: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4502c1: push eax; 0x4502c2..0x4502c6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4502c9: mov ecx,eax; 0x4502cb..0x4502cd: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4502d3: test eax,eax; 0x4502d5: jne 0x4502db; 0x4502d7: xor eax,eax; 0x4502d9: jmp; 0x4502db: mov eax,1
      // 0x4502e0: mov ecx, edi (ecx = s1)
      grid[0x79] = eax & 0xff;                                      // 0x4502e2: mov byte [ecx + 0x79], al
      eax = var_28;                                               // 0x4502e5: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4502e8: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x4502ef: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x4502f2: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4502f9: push dword [ebp-0x84]; 0x4502ff: mov ecx,esi; 0x450301: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450306: test eax,eax; 0x450308: je 0x45032d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45030a: push dword [ebp-0x84]; 0x450310: mov ecx,esi; 0x450312: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450317: push eax; 0x450318..0x45031c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45031f: mov ecx,eax; 0x450321..0x450323: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450329: test eax,eax; 0x45032b: jne 0x450331; 0x45032d: xor eax,eax; 0x45032f: jmp; 0x450331: mov eax,1
      // 0x450336: mov ecx, edi (ecx = s1)
      grid[0x8c] = eax & 0xff;                                      // 0x450338: mov byte [ecx + 0x8c], al
      eax = var_28;                                               // 0x45033e: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x450341: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x450348: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x45034b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450352: push dword [ebp-0x84]; 0x450358: mov ecx,esi; 0x45035a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45035f: test eax,eax; 0x450361: je 0x450386
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450363: push dword [ebp-0x84]; 0x450369: mov ecx,esi; 0x45036b: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450370: push eax; 0x450371..0x450375: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450378: mov ecx,eax; 0x45037a..0x45037c: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450382: test eax,eax; 0x450384: jne 0x45038a; 0x450386: xor eax,eax; 0x450388: jmp; 0x45038a: mov eax,1
      // 0x45038f: mov ecx, edi (ecx = s1)
      grid[0x9f] = eax & 0xff;                                      // 0x450391: mov byte [ecx + 0x9f], al
      eax = var_28;                                               // 0x450397: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x45039a: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x4503a1: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x4503a5: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4503ac: push dword [ebp-0x84]; 0x4503b2: mov ecx,esi; 0x4503b4: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4503b9: test eax,eax; 0x4503bb: je 0x4503e0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4503bd: push dword [ebp-0x84]; 0x4503c3: mov ecx,esi; 0x4503c5: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4503ca: push eax; 0x4503cb..0x4503cf: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4503d2: mov ecx,eax; 0x4503d4..0x4503d6: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4503dc: test eax,eax; 0x4503de: jne 0x4503e4; 0x4503e0: xor eax,eax; 0x4503e2: jmp; 0x4503e4: mov eax,1
      // 0x4503e9: mov ecx, edi (ecx = s1)
      grid[0xb2] = eax & 0xff;                                      // 0x4503eb: mov byte [ecx + 0xb2], al
      eax = var_28;                                               // 0x4503f1: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4503f4: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x4503fb: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x4503fe: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450405: push dword [ebp-0x84]; 0x45040b: mov ecx,esi; 0x45040d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450412: test eax,eax; 0x450414: je 0x450439
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450416: push dword [ebp-0x84]; 0x45041c: mov ecx,esi; 0x45041e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450423: push eax; 0x450424..0x450428: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45042b: mov ecx,eax; 0x45042d..0x45042f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450435: test eax,eax; 0x450437: jne 0x45043d; 0x450439: xor eax,eax; 0x45043b: jmp; 0x45043d: mov eax,1
      // 0x450442: mov ecx, edi (ecx = s1)
      grid[0xc5] = eax & 0xff;                                      // 0x450444: mov byte [ecx + 0xc5], al
      eax = var_28;                                               // 0x45044a: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x45044d: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x450454: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x450457: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45045e: push dword [ebp-0x84]; 0x450464: mov ecx,esi; 0x450466: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45046b: test eax,eax; 0x45046d: je 0x450492
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45046f: push dword [ebp-0x84]; 0x450475: mov ecx,esi; 0x450477: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45047c: push eax; 0x45047d..0x450481: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450484: mov ecx,eax; 0x450486..0x450488: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45048e: test eax,eax; 0x450490: jne 0x450496; 0x450492: xor eax,eax; 0x450494: jmp; 0x450496: mov eax,1
      // 0x45049b: mov ecx, edi (ecx = s1)
      grid[0xd8] = eax & 0xff;                                      // 0x45049d: mov byte [ecx + 0xd8], al
      eax = var_28;                                               // 0x4504a3: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4504a6: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x4504ad: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x4504b0: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4504b7: push dword [ebp-0x84]; 0x4504bd: mov ecx,esi; 0x4504bf: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4504c4: test eax,eax; 0x4504c6: je 0x4504eb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4504c8: push dword [ebp-0x84]; 0x4504ce: mov ecx,esi; 0x4504d0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4504d5: push eax; 0x4504d6..0x4504da: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4504dd: mov ecx,eax; 0x4504df..0x4504e1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4504e7: test eax,eax; 0x4504e9: jne 0x4504ef; 0x4504eb: xor eax,eax; 0x4504ed: jmp; 0x4504ef: mov eax,1
      // 0x4504f4: mov ecx, edi (ecx = s1)
      grid[0xeb] = eax & 0xff;                                      // 0x4504f6: mov byte [ecx + 0xeb], al
      eax = var_28;                                               // 0x4504fc: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4504ff: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x450506: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x450509: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450510: push dword [ebp-0x84]; 0x450516: mov ecx,esi; 0x450518: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45051d: test eax,eax; 0x45051f: je 0x450544
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450521: push dword [ebp-0x84]; 0x450527: mov ecx,esi; 0x450529: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45052e: push eax; 0x45052f..0x450533: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450536: mov ecx,eax; 0x450538..0x45053a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450540: test eax,eax; 0x450542: jne 0x450548; 0x450544: xor eax,eax; 0x450546: jmp; 0x450548: mov eax,1
      // 0x45054d: mov ecx, edi (ecx = s1)
      grid[0xfe] = eax & 0xff;                                      // 0x45054f: mov byte [ecx + 0xfe], al
      eax = var_28;                                               // 0x450555: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x450558: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x45055f: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x450562: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450569: push dword [ebp-0x84]; 0x45056f: mov ecx,esi; 0x450571: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450576: test eax,eax; 0x450578: je 0x45059d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45057a: push dword [ebp-0x84]; 0x450580: mov ecx,esi; 0x450582: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450587: push eax; 0x450588..0x45058c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45058f: mov ecx,eax; 0x450591..0x450593: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450599: test eax,eax; 0x45059b: jne 0x4505a1; 0x45059d: xor eax,eax; 0x45059f: jmp; 0x4505a1: mov eax,1
      // 0x4505a6: mov ecx, edi (ecx = s1)
      grid[0x111] = eax & 0xff;                                     // 0x4505a8: mov byte [ecx + 0x111], al
      eax = var_28;                                               // 0x4505ae: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x4505b1: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x4505b8: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x4505bb: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4505c2: push dword [ebp-0x84]; 0x4505c8: mov ecx,esi; 0x4505ca: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4505cf: test eax,eax; 0x4505d1: je 0x4505f6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4505d3: push dword [ebp-0x84]; 0x4505d9: mov ecx,esi; 0x4505db: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4505e0: push eax; 0x4505e1..0x4505e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4505e8: mov ecx,eax; 0x4505ea..0x4505ec: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4505f2: test eax,eax; 0x4505f4: jne 0x4505fa; 0x4505f6: xor eax,eax; 0x4505f8: jmp; 0x4505fa: mov eax,1
      // 0x4505ff: mov ecx, edi (ecx = s1)
      grid[0x124] = eax & 0xff;                                     // 0x450601: mov byte [ecx + 0x124], al
      eax = var_28;                                               // 0x450607: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x45060a: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x450611: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x450614: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45061b: push dword [ebp-0x84]; 0x450621: mov ecx,esi; 0x450623: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450628: test eax,eax; 0x45062a: je 0x45064f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45062c: push dword [ebp-0x84]; 0x450632: mov ecx,esi; 0x450634: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450639: push eax; 0x45063a..0x45063e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450641: mov ecx,eax; 0x450643..0x450645: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45064b: test eax,eax; 0x45064d: jne 0x450653; 0x45064f: xor eax,eax; 0x450651: jmp; 0x450653: mov eax,1
      // 0x450658: mov ecx, edi (ecx = s1)
      grid[0x137] = eax & 0xff;                                     // 0x45065a: mov byte [ecx + 0x137], al
      eax = var_28;                                               // 0x450660: mov eax, dword [ebp-0x28]
      var_84 = eax;                                               // 0x450663: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x45066a: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x45066d: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450674: push dword [ebp-0x84]; 0x45067a: mov ecx,esi; 0x45067c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450681: test eax,eax; 0x450683: je 0x4506a8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450685: push dword [ebp-0x84]; 0x45068b: mov ecx,esi; 0x45068d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450692: push eax; 0x450693..0x450697: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45069a: mov ecx,eax; 0x45069c..0x45069e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4506a4: test eax,eax; 0x4506a6: jne 0x4506ac; 0x4506a8: xor eax,eax; 0x4506aa: jmp; 0x4506ac: mov eax,1
      // 0x4506b1: mov ecx, edi (ecx = s1)
      grid[0x14a] = eax & 0xff;                                     // 0x4506b3: mov byte [ecx + 0x14a], al
      grid[0x15d] = 0;                                              // 0x4506b9: mov byte [ecx + 0x15d], 0x0
      grid[0x8] = 0;                                                // 0x4506c0: mov byte [ecx + 0x8], 0x0
      eax = (lo16u(packedCenter) - 1) & 0xffff;                             // 0x4506c4: mov ax, word [ebp+0x10]; 0x4506c8: dec ax
      var_84 = eax;                                               // 0x4506ca: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x4506d1: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x4506d4: mov word [ebp-0x82], dx
      var_24 = eax;                                               // 0x4506e3: mov dword [ebp-0x24], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4506db: push dword [ebp-0x84]; 0x4506e1: mov ecx,esi; 0x4506e6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4506eb: test eax,eax; 0x4506ed: je 0x450712
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4506ef: push dword [ebp-0x84]; 0x4506f5: mov ecx,esi; 0x4506f7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4506fc: push eax; 0x4506fd..0x450701: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450704: mov ecx,eax; 0x450706..0x450708: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45070e: test eax,eax; 0x450710: jne 0x450716; 0x450712: xor eax,eax; 0x450714: jmp; 0x450716: mov eax,1
      // 0x45071b: mov ecx, edi (ecx = s1)
      grid[0x1b] = eax & 0xff;                                      // 0x45071d: mov byte [ecx + 0x1b], al
      eax = var_24;                                               // 0x450720: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450723: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x45072a: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x45072d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450734: push dword [ebp-0x84]; 0x45073a: mov ecx,esi; 0x45073c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450741: test eax,eax; 0x450743: je 0x450768
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450745: push dword [ebp-0x84]; 0x45074b: mov ecx,esi; 0x45074d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450752: push eax; 0x450753..0x450757: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45075a: mov ecx,eax; 0x45075c..0x45075e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450764: test eax,eax; 0x450766: jne 0x45076c; 0x450768: xor eax,eax; 0x45076a: jmp; 0x45076c: mov eax,1
      // 0x450771: mov ecx, edi (ecx = s1)
      grid[0x2e] = eax & 0xff;                                      // 0x450773: mov byte [ecx + 0x2e], al
      eax = var_24;                                               // 0x450776: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450779: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x450780: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x450783: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45078a: push dword [ebp-0x84]; 0x450790: mov ecx,esi; 0x450792: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450797: test eax,eax; 0x450799: je 0x4507be
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45079b: push dword [ebp-0x84]; 0x4507a1: mov ecx,esi; 0x4507a3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4507a8: push eax; 0x4507a9..0x4507ad: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4507b0: mov ecx,eax; 0x4507b2..0x4507b4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4507ba: test eax,eax; 0x4507bc: jne 0x4507c2; 0x4507be: xor eax,eax; 0x4507c0: jmp; 0x4507c2: mov eax,1
      // 0x4507c7: mov ecx, edi (ecx = s1)
      grid[0x41] = eax & 0xff;                                      // 0x4507c9: mov byte [ecx + 0x41], al
      eax = var_24;                                               // 0x4507cc: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x4507cf: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x4507d6: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x4507d9: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4507e0: push dword [ebp-0x84]; 0x4507e6: mov ecx,esi; 0x4507e8: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4507ed: test eax,eax; 0x4507ef: je 0x450814
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4507f1: push dword [ebp-0x84]; 0x4507f7: mov ecx,esi; 0x4507f9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4507fe: push eax; 0x4507ff..0x450803: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450806: mov ecx,eax; 0x450808..0x45080a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450810: test eax,eax; 0x450812: jne 0x450818; 0x450814: xor eax,eax; 0x450816: jmp; 0x450818: mov eax,1
      // 0x45081d: mov ecx, edi (ecx = s1)
      grid[0x54] = eax & 0xff;                                      // 0x45081f: mov byte [ecx + 0x54], al
      eax = var_24;                                               // 0x450822: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450825: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x45082c: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450833: push dword [ebp-0x84]; 0x450839: mov ecx,esi; 0x45083b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450840: test eax,eax; 0x450842: je 0x450867
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450844: push dword [ebp-0x84]; 0x45084a: mov ecx,esi; 0x45084c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450851: push eax; 0x450852..0x450856: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450859: mov ecx,eax; 0x45085b..0x45085d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450863: test eax,eax; 0x450865: jne 0x45086b; 0x450867: xor eax,eax; 0x450869: jmp; 0x45086b: mov eax,1
      // 0x450870: mov ecx, edi (ecx = s1)
      grid[0x67] = eax & 0xff;                                      // 0x450872: mov byte [ecx + 0x67], al
      eax = var_24;                                               // 0x450875: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450878: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x45087f: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x450882: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450889: push dword [ebp-0x84]; 0x45088f: mov ecx,esi; 0x450891: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450896: test eax,eax; 0x450898: je 0x4508bd
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45089a: push dword [ebp-0x84]; 0x4508a0: mov ecx,esi; 0x4508a2: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4508a7: push eax; 0x4508a8..0x4508ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4508af: mov ecx,eax; 0x4508b1..0x4508b3: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4508b9: test eax,eax; 0x4508bb: jne 0x4508c1; 0x4508bd: xor eax,eax; 0x4508bf: jmp; 0x4508c1: mov eax,1
      // 0x4508c6: mov ecx, edi (ecx = s1)
      grid[0x7a] = eax & 0xff;                                      // 0x4508c8: mov byte [ecx + 0x7a], al
      eax = var_24;                                               // 0x4508cb: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x4508ce: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x4508d5: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x4508d8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4508df: push dword [ebp-0x84]; 0x4508e5: mov ecx,esi; 0x4508e7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4508ec: test eax,eax; 0x4508ee: je 0x450913
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4508f0: push dword [ebp-0x84]; 0x4508f6: mov ecx,esi; 0x4508f8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4508fd: push eax; 0x4508fe..0x450902: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450905: mov ecx,eax; 0x450907..0x450909: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45090f: test eax,eax; 0x450911: jne 0x450917; 0x450913: xor eax,eax; 0x450915: jmp; 0x450917: mov eax,1
      // 0x45091c: mov ecx, edi (ecx = s1)
      grid[0x8d] = eax & 0xff;                                      // 0x45091e: mov byte [ecx + 0x8d], al
      eax = var_24;                                               // 0x450924: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450927: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x45092e: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x450931: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450938: push dword [ebp-0x84]; 0x45093e: mov ecx,esi; 0x450940: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450945: test eax,eax; 0x450947: je 0x45096c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450949: push dword [ebp-0x84]; 0x45094f: mov ecx,esi; 0x450951: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450956: push eax; 0x450957..0x45095b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45095e: mov ecx,eax; 0x450960..0x450962: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450968: test eax,eax; 0x45096a: jne 0x450970; 0x45096c: xor eax,eax; 0x45096e: jmp; 0x450970: mov eax,1
      // 0x450975: mov ecx, edi (ecx = s1)
      grid[0xa0] = eax & 0xff;                                      // 0x450977: mov byte [ecx + 0xa0], al
      eax = var_24;                                               // 0x45097d: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450980: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x450987: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x45098b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450992: push dword [ebp-0x84]; 0x450998: mov ecx,esi; 0x45099a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45099f: test eax,eax; 0x4509a1: je 0x4509c6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4509a3: push dword [ebp-0x84]; 0x4509a9: mov ecx,esi; 0x4509ab: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4509b0: push eax; 0x4509b1..0x4509b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4509b8: mov ecx,eax; 0x4509ba..0x4509bc: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4509c2: test eax,eax; 0x4509c4: jne 0x4509ca; 0x4509c6: xor eax,eax; 0x4509c8: jmp; 0x4509ca: mov eax,1
      // 0x4509cf: mov ecx, edi (ecx = s1)
      grid[0xb3] = eax & 0xff;                                      // 0x4509d1: mov byte [ecx + 0xb3], al
      eax = var_24;                                               // 0x4509d7: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x4509da: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x4509e1: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x4509e4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4509eb: push dword [ebp-0x84]; 0x4509f1: mov ecx,esi; 0x4509f3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4509f8: test eax,eax; 0x4509fa: je 0x450a1f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4509fc: push dword [ebp-0x84]; 0x450a02: mov ecx,esi; 0x450a04: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450a09: push eax; 0x450a0a..0x450a0e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450a11: mov ecx,eax; 0x450a13..0x450a15: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450a1b: test eax,eax; 0x450a1d: jne 0x450a23; 0x450a1f: xor eax,eax; 0x450a21: jmp; 0x450a23: mov eax,1
      // 0x450a28: mov ecx, edi (ecx = s1)
      grid[0xc6] = eax & 0xff;                                      // 0x450a2a: mov byte [ecx + 0xc6], al
      eax = var_24;                                               // 0x450a30: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450a33: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x450a3a: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x450a3d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450a44: push dword [ebp-0x84]; 0x450a4a: mov ecx,esi; 0x450a4c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450a51: test eax,eax; 0x450a53: je 0x450a78
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450a55: push dword [ebp-0x84]; 0x450a5b: mov ecx,esi; 0x450a5d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450a62: push eax; 0x450a63..0x450a67: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450a6a: mov ecx,eax; 0x450a6c..0x450a6e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450a74: test eax,eax; 0x450a76: jne 0x450a7c; 0x450a78: xor eax,eax; 0x450a7a: jmp; 0x450a7c: mov eax,1
      // 0x450a81: mov ecx, edi (ecx = s1)
      grid[0xd9] = eax & 0xff;                                      // 0x450a83: mov byte [ecx + 0xd9], al
      eax = var_24;                                               // 0x450a89: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450a8c: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x450a93: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x450a96: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450a9d: push dword [ebp-0x84]; 0x450aa3: mov ecx,esi; 0x450aa5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450aaa: test eax,eax; 0x450aac: je 0x450ad1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450aae: push dword [ebp-0x84]; 0x450ab4: mov ecx,esi; 0x450ab6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450abb: push eax; 0x450abc..0x450ac0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450ac3: mov ecx,eax; 0x450ac5..0x450ac7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450acd: test eax,eax; 0x450acf: jne 0x450ad5; 0x450ad1: xor eax,eax; 0x450ad3: jmp; 0x450ad5: mov eax,1
      // 0x450ada: mov ecx, edi (ecx = s1)
      grid[0xec] = eax & 0xff;                                      // 0x450adc: mov byte [ecx + 0xec], al
      eax = var_24;                                               // 0x450ae2: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450ae5: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x450aec: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x450aef: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450af6: push dword [ebp-0x84]; 0x450afc: mov ecx,esi; 0x450afe: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450b03: test eax,eax; 0x450b05: je 0x450b2a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450b07: push dword [ebp-0x84]; 0x450b0d: mov ecx,esi; 0x450b0f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450b14: push eax; 0x450b15..0x450b19: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450b1c: mov ecx,eax; 0x450b1e..0x450b20: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450b26: test eax,eax; 0x450b28: jne 0x450b2e; 0x450b2a: xor eax,eax; 0x450b2c: jmp; 0x450b2e: mov eax,1
      // 0x450b33: mov ecx, edi (ecx = s1)
      grid[0xff] = eax & 0xff;                                      // 0x450b35: mov byte [ecx + 0xff], al
      eax = var_24;                                               // 0x450b3b: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450b3e: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x450b45: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x450b48: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450b4f: push dword [ebp-0x84]; 0x450b55: mov ecx,esi; 0x450b57: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450b5c: test eax,eax; 0x450b5e: je 0x450b83
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450b60: push dword [ebp-0x84]; 0x450b66: mov ecx,esi; 0x450b68: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450b6d: push eax; 0x450b6e..0x450b72: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450b75: mov ecx,eax; 0x450b77..0x450b79: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450b7f: test eax,eax; 0x450b81: jne 0x450b87; 0x450b83: xor eax,eax; 0x450b85: jmp; 0x450b87: mov eax,1
      // 0x450b8c: mov ecx, edi (ecx = s1)
      grid[0x112] = eax & 0xff;                                     // 0x450b8e: mov byte [ecx + 0x112], al
      eax = var_24;                                               // 0x450b94: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450b97: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x450b9e: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x450ba1: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450ba8: push dword [ebp-0x84]; 0x450bae: mov ecx,esi; 0x450bb0: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450bb5: test eax,eax; 0x450bb7: je 0x450bdc
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450bb9: push dword [ebp-0x84]; 0x450bbf: mov ecx,esi; 0x450bc1: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450bc6: push eax; 0x450bc7..0x450bcb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450bce: mov ecx,eax; 0x450bd0..0x450bd2: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450bd8: test eax,eax; 0x450bda: jne 0x450be0; 0x450bdc: xor eax,eax; 0x450bde: jmp; 0x450be0: mov eax,1
      // 0x450be5: mov ecx, edi (ecx = s1)
      grid[0x125] = eax & 0xff;                                     // 0x450be7: mov byte [ecx + 0x125], al
      eax = var_24;                                               // 0x450bed: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450bf0: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x450bf7: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x450bfa: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450c01: push dword [ebp-0x84]; 0x450c07: mov ecx,esi; 0x450c09: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450c0e: test eax,eax; 0x450c10: je 0x450c35
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450c12: push dword [ebp-0x84]; 0x450c18: mov ecx,esi; 0x450c1a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450c1f: push eax; 0x450c20..0x450c24: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450c27: mov ecx,eax; 0x450c29..0x450c2b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450c31: test eax,eax; 0x450c33: jne 0x450c39; 0x450c35: xor eax,eax; 0x450c37: jmp; 0x450c39: mov eax,1
      // 0x450c3e: mov ecx, edi (ecx = s1)
      grid[0x138] = eax & 0xff;                                     // 0x450c40: mov byte [ecx + 0x138], al
      eax = var_24;                                               // 0x450c46: mov eax, dword [ebp-0x24]
      var_84 = eax;                                               // 0x450c49: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x450c50: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x450c53: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450c5a: push dword [ebp-0x84]; 0x450c60: mov ecx,esi; 0x450c62: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450c67: test eax,eax; 0x450c69: je 0x450c8e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450c6b: push dword [ebp-0x84]; 0x450c71: mov ecx,esi; 0x450c73: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450c78: push eax; 0x450c79..0x450c7d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450c80: mov ecx,eax; 0x450c82..0x450c84: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450c8a: test eax,eax; 0x450c8c: jne 0x450c92; 0x450c8e: xor eax,eax; 0x450c90: jmp; 0x450c92: mov eax,1
      // 0x450c97: mov ecx, edi (ecx = s1)
      grid[0x14b] = eax & 0xff;                                     // 0x450c99: mov byte [ecx + 0x14b], al
      grid[0x15e] = 0;                                              // 0x450c9f: mov byte [ecx + 0x15e], 0x0
      grid[0x9] = 0;                                                // 0x450ca6: mov byte [ecx + 0x9], 0x0
      eax = lo16u(packedCenter);                                            // 0x450caa: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450cae: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x450cb5: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x450cb8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450cbf: push dword [ebp-0x84]; 0x450cc5: mov ecx,esi; 0x450cc7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450ccc: test eax,eax; 0x450cce: je 0x450cf3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450cd0: push dword [ebp-0x84]; 0x450cd6: mov ecx,esi; 0x450cd8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450cdd: push eax; 0x450cde..0x450ce2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450ce5: mov ecx,eax; 0x450ce7..0x450ce9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450cef: test eax,eax; 0x450cf1: jne 0x450cf7; 0x450cf3: xor eax,eax; 0x450cf5: jmp; 0x450cf7: mov eax,1
      // 0x450cfc: mov ecx, edi (ecx = s1)
      grid[0x1c] = eax & 0xff;                                      // 0x450cfe: mov byte [ecx + 0x1c], al
      eax = lo16u(packedCenter);                                            // 0x450d01: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450d05: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x450d0c: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x450d0f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450d16: push dword [ebp-0x84]; 0x450d1c: mov ecx,esi; 0x450d1e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450d23: test eax,eax; 0x450d25: je 0x450d4a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450d27: push dword [ebp-0x84]; 0x450d2d: mov ecx,esi; 0x450d2f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450d34: push eax; 0x450d35..0x450d39: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450d3c: mov ecx,eax; 0x450d3e..0x450d40: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450d46: test eax,eax; 0x450d48: jne 0x450d4e; 0x450d4a: xor eax,eax; 0x450d4c: jmp; 0x450d4e: mov eax,1
      // 0x450d53: mov ecx, edi (ecx = s1)
      grid[0x2f] = eax & 0xff;                                      // 0x450d55: mov byte [ecx + 0x2f], al
      eax = lo16u(packedCenter);                                            // 0x450d58: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450d5c: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x450d63: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x450d66: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450d6d: push dword [ebp-0x84]; 0x450d73: mov ecx,esi; 0x450d75: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450d7a: test eax,eax; 0x450d7c: je 0x450da1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450d7e: push dword [ebp-0x84]; 0x450d84: mov ecx,esi; 0x450d86: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450d8b: push eax; 0x450d8c..0x450d90: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450d93: mov ecx,eax; 0x450d95..0x450d97: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450d9d: test eax,eax; 0x450d9f: jne 0x450da5; 0x450da1: xor eax,eax; 0x450da3: jmp; 0x450da5: mov eax,1
      // 0x450daa: mov ecx, edi (ecx = s1)
      grid[0x42] = eax & 0xff;                                      // 0x450dac: mov byte [ecx + 0x42], al
      eax = lo16u(packedCenter);                                            // 0x450daf: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450db3: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x450dba: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x450dbd: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450dc4: push dword [ebp-0x84]; 0x450dca: mov ecx,esi; 0x450dcc: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450dd1: test eax,eax; 0x450dd3: je 0x450df8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450dd5: push dword [ebp-0x84]; 0x450ddb: mov ecx,esi; 0x450ddd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450de2: push eax; 0x450de3..0x450de7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450dea: mov ecx,eax; 0x450dec..0x450dee: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450df4: test eax,eax; 0x450df6: jne 0x450dfc; 0x450df8: xor eax,eax; 0x450dfa: jmp; 0x450dfc: mov eax,1
      // 0x450e01: mov ecx, edi (ecx = s1)
      grid[0x55] = eax & 0xff;                                      // 0x450e03: mov byte [ecx + 0x55], al
      eax = lo16u(packedCenter);                                            // 0x450e06: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450e0a: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x450e11: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450e18: push dword [ebp-0x84]; 0x450e1e: mov ecx,esi; 0x450e20: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450e25: test eax,eax; 0x450e27: je 0x450e4c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450e29: push dword [ebp-0x84]; 0x450e2f: mov ecx,esi; 0x450e31: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450e36: push eax; 0x450e37..0x450e3b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450e3e: mov ecx,eax; 0x450e40..0x450e42: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450e48: test eax,eax; 0x450e4a: jne 0x450e50; 0x450e4c: xor eax,eax; 0x450e4e: jmp; 0x450e50: mov eax,1
      // 0x450e55: mov ecx, edi (ecx = s1)
      grid[0x68] = eax & 0xff;                                      // 0x450e57: mov byte [ecx + 0x68], al
      eax = lo16u(packedCenter);                                            // 0x450e5a: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450e5e: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x450e65: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x450e68: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450e6f: push dword [ebp-0x84]; 0x450e75: mov ecx,esi; 0x450e77: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450e7c: test eax,eax; 0x450e7e: je 0x450ea3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450e80: push dword [ebp-0x84]; 0x450e86: mov ecx,esi; 0x450e88: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450e8d: push eax; 0x450e8e..0x450e92: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450e95: mov ecx,eax; 0x450e97..0x450e99: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450e9f: test eax,eax; 0x450ea1: jne 0x450ea7; 0x450ea3: xor eax,eax; 0x450ea5: jmp; 0x450ea7: mov eax,1
      // 0x450eac: mov ecx, edi (ecx = s1)
      grid[0x7b] = eax & 0xff;                                      // 0x450eae: mov byte [ecx + 0x7b], al
      eax = lo16u(packedCenter);                                            // 0x450eb1: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450eb5: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x450ebc: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x450ebf: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450ec6: push dword [ebp-0x84]; 0x450ecc: mov ecx,esi; 0x450ece: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450ed3: test eax,eax; 0x450ed5: je 0x450efa
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450ed7: push dword [ebp-0x84]; 0x450edd: mov ecx,esi; 0x450edf: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450ee4: push eax; 0x450ee5..0x450ee9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450eec: mov ecx,eax; 0x450eee..0x450ef0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450ef6: test eax,eax; 0x450ef8: jne 0x450efe; 0x450efa: xor eax,eax; 0x450efc: jmp; 0x450efe: mov eax,1
      // 0x450f03: mov ecx, edi (ecx = s1)
      grid[0x8e] = eax & 0xff;                                      // 0x450f05: mov byte [ecx + 0x8e], al
      eax = lo16u(packedCenter);                                            // 0x450f0b: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450f0f: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x450f16: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x450f19: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450f20: push dword [ebp-0x84]; 0x450f26: mov ecx,esi; 0x450f28: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450f2d: test eax,eax; 0x450f2f: je 0x450f54
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450f31: push dword [ebp-0x84]; 0x450f37: mov ecx,esi; 0x450f39: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450f3e: push eax; 0x450f3f..0x450f43: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450f46: mov ecx,eax; 0x450f48..0x450f4a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450f50: test eax,eax; 0x450f52: jne 0x450f58; 0x450f54: xor eax,eax; 0x450f56: jmp; 0x450f58: mov eax,1
      // 0x450f5d: mov ecx, edi (ecx = s1)
      grid[0xa1] = eax & 0xff;                                      // 0x450f5f: mov byte [ecx + 0xa1], al
      eax = lo16u(packedCenter);                                            // 0x450f65: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450f69: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x450f70: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x450f74: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450f7b: push dword [ebp-0x84]; 0x450f81: mov ecx,esi; 0x450f83: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450f88: test eax,eax; 0x450f8a: je 0x450faf
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450f8c: push dword [ebp-0x84]; 0x450f92: mov ecx,esi; 0x450f94: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450f99: push eax; 0x450f9a..0x450f9e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450fa1: mov ecx,eax; 0x450fa3..0x450fa5: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x450fab: test eax,eax; 0x450fad: jne 0x450fb3; 0x450faf: xor eax,eax; 0x450fb1: jmp; 0x450fb3: mov eax,1
      // 0x450fb8: mov ecx, edi (ecx = s1)
      grid[0xb4] = eax & 0xff;                                      // 0x450fba: mov byte [ecx + 0xb4], al
      eax = lo16u(packedCenter);                                            // 0x450fc0: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x450fc4: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x450fcb: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x450fce: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x450fd5: push dword [ebp-0x84]; 0x450fdb: mov ecx,esi; 0x450fdd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x450fe2: test eax,eax; 0x450fe4: je 0x451009
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x450fe6: push dword [ebp-0x84]; 0x450fec: mov ecx,esi; 0x450fee: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x450ff3: push eax; 0x450ff4..0x450ff8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x450ffb: mov ecx,eax; 0x450ffd..0x450fff: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451005: test eax,eax; 0x451007: jne 0x45100d; 0x451009: xor eax,eax; 0x45100b: jmp; 0x45100d: mov eax,1
      // 0x451012: mov ecx, edi (ecx = s1)
      grid[0xc7] = eax & 0xff;                                      // 0x451014: mov byte [ecx + 0xc7], al
      eax = lo16u(packedCenter);                                            // 0x45101a: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x45101e: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x451025: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x451028: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45102f: push dword [ebp-0x84]; 0x451035: mov ecx,esi; 0x451037: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45103c: test eax,eax; 0x45103e: je 0x451063
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451040: push dword [ebp-0x84]; 0x451046: mov ecx,esi; 0x451048: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45104d: push eax; 0x45104e..0x451052: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451055: mov ecx,eax; 0x451057..0x451059: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45105f: test eax,eax; 0x451061: jne 0x451067; 0x451063: xor eax,eax; 0x451065: jmp; 0x451067: mov eax,1
      // 0x45106c: mov ecx, edi (ecx = s1)
      grid[0xda] = eax & 0xff;                                      // 0x45106e: mov byte [ecx + 0xda], al
      eax = lo16u(packedCenter);                                            // 0x451074: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x451078: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x45107f: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x451082: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451089: push dword [ebp-0x84]; 0x45108f: mov ecx,esi; 0x451091: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451096: test eax,eax; 0x451098: je 0x4510bd
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45109a: push dword [ebp-0x84]; 0x4510a0: mov ecx,esi; 0x4510a2: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4510a7: push eax; 0x4510a8..0x4510ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4510af: mov ecx,eax; 0x4510b1..0x4510b3: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4510b9: test eax,eax; 0x4510bb: jne 0x4510c1; 0x4510bd: xor eax,eax; 0x4510bf: jmp; 0x4510c1: mov eax,1
      // 0x4510c6: mov ecx, edi (ecx = s1)
      grid[0xed] = eax & 0xff;                                      // 0x4510c8: mov byte [ecx + 0xed], al
      eax = lo16u(packedCenter);                                            // 0x4510ce: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x4510d2: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x4510d9: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x4510dc: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4510e3: push dword [ebp-0x84]; 0x4510e9: mov ecx,esi; 0x4510eb: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4510f0: test eax,eax; 0x4510f2: je 0x451117
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4510f4: push dword [ebp-0x84]; 0x4510fa: mov ecx,esi; 0x4510fc: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451101: push eax; 0x451102..0x451106: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451109: mov ecx,eax; 0x45110b..0x45110d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451113: test eax,eax; 0x451115: jne 0x45111b; 0x451117: xor eax,eax; 0x451119: jmp; 0x45111b: mov eax,1
      // 0x451120: mov ecx, edi (ecx = s1)
      grid[0x100] = eax & 0xff;                                     // 0x451122: mov byte [ecx + 0x100], al
      eax = lo16u(packedCenter);                                            // 0x451128: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x45112c: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x451133: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x451136: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45113d: push dword [ebp-0x84]; 0x451143: mov ecx,esi; 0x451145: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45114a: test eax,eax; 0x45114c: je 0x451171
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45114e: push dword [ebp-0x84]; 0x451154: mov ecx,esi; 0x451156: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45115b: push eax; 0x45115c..0x451160: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451163: mov ecx,eax; 0x451165..0x451167: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45116d: test eax,eax; 0x45116f: jne 0x451175; 0x451171: xor eax,eax; 0x451173: jmp; 0x451175: mov eax,1
      // 0x45117a: mov ecx, edi (ecx = s1)
      grid[0x113] = eax & 0xff;                                     // 0x45117c: mov byte [ecx + 0x113], al
      eax = lo16u(packedCenter);                                            // 0x451182: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x451186: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x45118d: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x451190: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451197: push dword [ebp-0x84]; 0x45119d: mov ecx,esi; 0x45119f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4511a4: test eax,eax; 0x4511a6: je 0x4511cb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4511a8: push dword [ebp-0x84]; 0x4511ae: mov ecx,esi; 0x4511b0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4511b5: push eax; 0x4511b6..0x4511ba: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4511bd: mov ecx,eax; 0x4511bf..0x4511c1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4511c7: test eax,eax; 0x4511c9: jne 0x4511cf; 0x4511cb: xor eax,eax; 0x4511cd: jmp; 0x4511cf: mov eax,1
      // 0x4511d4: mov ecx, edi (ecx = s1)
      grid[0x126] = eax & 0xff;                                     // 0x4511d6: mov byte [ecx + 0x126], al
      eax = lo16u(packedCenter);                                            // 0x4511dc: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x4511e0: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x4511e7: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x4511ea: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4511f1: push dword [ebp-0x84]; 0x4511f7: mov ecx,esi; 0x4511f9: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4511fe: test eax,eax; 0x451200: je 0x451225
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451202: push dword [ebp-0x84]; 0x451208: mov ecx,esi; 0x45120a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45120f: push eax; 0x451210..0x451214: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451217: mov ecx,eax; 0x451219..0x45121b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451221: test eax,eax; 0x451223: jne 0x451229; 0x451225: xor eax,eax; 0x451227: jmp; 0x451229: mov eax,1
      // 0x45122e: mov ecx, edi (ecx = s1)
      grid[0x139] = eax & 0xff;                                     // 0x451230: mov byte [ecx + 0x139], al
      eax = lo16u(packedCenter);                                            // 0x451236: mov ax, word [ebp+0x10]
      var_84 = eax;                                               // 0x45123a: mov word [ebp-0x84], ax
      edx = var_30;                                               // 0x451241: mov edx, dword [ebp-0x30]
      var_82 = edx;                                               // 0x451244: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45124b: push dword [ebp-0x84]; 0x451251: mov ecx,esi; 0x451253: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451258: test eax,eax; 0x45125a: je 0x45127f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45125c: push dword [ebp-0x84]; 0x451262: mov ecx,esi; 0x451264: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451269: push eax; 0x45126a..0x45126e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451271: mov ecx,eax; 0x451273..0x451275: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45127b: test eax,eax; 0x45127d: jne 0x451283; 0x45127f: xor eax,eax; 0x451281: jmp; 0x451283: mov eax,1
      // 0x451288: mov ecx, edi (ecx = s1)
      grid[0x14c] = eax & 0xff;                                     // 0x45128a: mov byte [ecx + 0x14c], al
      grid[0x15f] = 0;                                              // 0x451290: mov byte [ecx + 0x15f], 0x0
      grid[0xa] = 0;                                                // 0x451297: mov byte [ecx + 0xa], 0x0
      eax = (lo16u(packedCenter) + 1) & 0xffff;                             // 0x45129b: mov ax, word [ebp+0x10]; 0x45129f: inc ax
      var_84 = eax;                                               // 0x4512a1: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x4512a8: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x4512ab: mov word [ebp-0x82], dx
      var_20 = eax;                                               // 0x4512ba: mov dword [ebp-0x20], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4512b2: push dword [ebp-0x84]; 0x4512b8: mov ecx,esi; 0x4512bd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4512c2: test eax,eax; 0x4512c4: je 0x4512e9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4512c6: push dword [ebp-0x84]; 0x4512cc: mov ecx,esi; 0x4512ce: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4512d3: push eax; 0x4512d4..0x4512d8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4512db: mov ecx,eax; 0x4512dd..0x4512df: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4512e5: test eax,eax; 0x4512e7: jne 0x4512ed; 0x4512e9: xor eax,eax; 0x4512eb: jmp; 0x4512ed: mov eax,1
      // 0x4512f2: mov ecx, edi (ecx = s1)
      grid[0x1d] = eax & 0xff;                                      // 0x4512f4: mov byte [ecx + 0x1d], al
      eax = var_20;                                               // 0x4512f7: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4512fa: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x451301: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x451304: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45130b: push dword [ebp-0x84]; 0x451311: mov ecx,esi; 0x451313: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451318: test eax,eax; 0x45131a: je 0x45133f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45131c: push dword [ebp-0x84]; 0x451322: mov ecx,esi; 0x451324: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451329: push eax; 0x45132a..0x45132e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451331: mov ecx,eax; 0x451333..0x451335: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45133b: test eax,eax; 0x45133d: jne 0x451343; 0x45133f: xor eax,eax; 0x451341: jmp; 0x451343: mov eax,1
      // 0x451348: mov ecx, edi (ecx = s1)
      grid[0x30] = eax & 0xff;                                      // 0x45134a: mov byte [ecx + 0x30], al
      eax = var_20;                                               // 0x45134d: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x451350: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x451357: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x45135a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451361: push dword [ebp-0x84]; 0x451367: mov ecx,esi; 0x451369: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45136e: test eax,eax; 0x451370: je 0x451395
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451372: push dword [ebp-0x84]; 0x451378: mov ecx,esi; 0x45137a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45137f: push eax; 0x451380..0x451384: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451387: mov ecx,eax; 0x451389..0x45138b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451391: test eax,eax; 0x451393: jne 0x451399; 0x451395: xor eax,eax; 0x451397: jmp; 0x451399: mov eax,1
      // 0x45139e: mov ecx, edi (ecx = s1)
      grid[0x43] = eax & 0xff;                                      // 0x4513a0: mov byte [ecx + 0x43], al
      eax = var_20;                                               // 0x4513a3: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4513a6: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x4513ad: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x4513b0: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4513b7: push dword [ebp-0x84]; 0x4513bd: mov ecx,esi; 0x4513bf: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4513c4: test eax,eax; 0x4513c6: je 0x4513eb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4513c8: push dword [ebp-0x84]; 0x4513ce: mov ecx,esi; 0x4513d0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4513d5: push eax; 0x4513d6..0x4513da: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4513dd: mov ecx,eax; 0x4513df..0x4513e1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4513e7: test eax,eax; 0x4513e9: jne 0x4513ef; 0x4513eb: xor eax,eax; 0x4513ed: jmp; 0x4513ef: mov eax,1
      // 0x4513f4: mov ecx, edi (ecx = s1)
      grid[0x56] = eax & 0xff;                                      // 0x4513f6: mov byte [ecx + 0x56], al
      eax = var_20;                                               // 0x4513f9: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4513fc: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x451403: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45140a: push dword [ebp-0x84]; 0x451410: mov ecx,esi; 0x451412: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451417: test eax,eax; 0x451419: je 0x45143e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45141b: push dword [ebp-0x84]; 0x451421: mov ecx,esi; 0x451423: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451428: push eax; 0x451429..0x45142d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451430: mov ecx,eax; 0x451432..0x451434: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45143a: test eax,eax; 0x45143c: jne 0x451442; 0x45143e: xor eax,eax; 0x451440: jmp; 0x451442: mov eax,1
      // 0x451447: mov ecx, edi (ecx = s1)
      grid[0x69] = eax & 0xff;                                      // 0x451449: mov byte [ecx + 0x69], al
      eax = var_20;                                               // 0x45144c: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x45144f: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x451456: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x451459: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451460: push dword [ebp-0x84]; 0x451466: mov ecx,esi; 0x451468: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45146d: test eax,eax; 0x45146f: je 0x451494
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451471: push dword [ebp-0x84]; 0x451477: mov ecx,esi; 0x451479: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45147e: push eax; 0x45147f..0x451483: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451486: mov ecx,eax; 0x451488..0x45148a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451490: test eax,eax; 0x451492: jne 0x451498; 0x451494: xor eax,eax; 0x451496: jmp; 0x451498: mov eax,1
      // 0x45149d: mov ecx, edi (ecx = s1)
      grid[0x7c] = eax & 0xff;                                      // 0x45149f: mov byte [ecx + 0x7c], al
      eax = var_20;                                               // 0x4514a2: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4514a5: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x4514ac: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x4514af: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4514b6: push dword [ebp-0x84]; 0x4514bc: mov ecx,esi; 0x4514be: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4514c3: test eax,eax; 0x4514c5: je 0x4514ea
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4514c7: push dword [ebp-0x84]; 0x4514cd: mov ecx,esi; 0x4514cf: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4514d4: push eax; 0x4514d5..0x4514d9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4514dc: mov ecx,eax; 0x4514de..0x4514e0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4514e6: test eax,eax; 0x4514e8: jne 0x4514ee; 0x4514ea: xor eax,eax; 0x4514ec: jmp; 0x4514ee: mov eax,1
      // 0x4514f3: mov ecx, edi (ecx = s1)
      grid[0x8f] = eax & 0xff;                                      // 0x4514f5: mov byte [ecx + 0x8f], al
      eax = var_20;                                               // 0x4514fb: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4514fe: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x451505: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x451508: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45150f: push dword [ebp-0x84]; 0x451515: mov ecx,esi; 0x451517: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45151c: test eax,eax; 0x45151e: je 0x451543
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451520: push dword [ebp-0x84]; 0x451526: mov ecx,esi; 0x451528: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45152d: push eax; 0x45152e..0x451532: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451535: mov ecx,eax; 0x451537..0x451539: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45153f: test eax,eax; 0x451541: jne 0x451547; 0x451543: xor eax,eax; 0x451545: jmp; 0x451547: mov eax,1
      // 0x45154c: mov ecx, edi (ecx = s1)
      grid[0xa2] = eax & 0xff;                                      // 0x45154e: mov byte [ecx + 0xa2], al
      eax = var_20;                                               // 0x451554: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x451557: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x45155e: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x451562: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451569: push dword [ebp-0x84]; 0x45156f: mov ecx,esi; 0x451571: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451576: test eax,eax; 0x451578: je 0x45159d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45157a: push dword [ebp-0x84]; 0x451580: mov ecx,esi; 0x451582: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451587: push eax; 0x451588..0x45158c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45158f: mov ecx,eax; 0x451591..0x451593: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451599: test eax,eax; 0x45159b: jne 0x4515a1; 0x45159d: xor eax,eax; 0x45159f: jmp; 0x4515a1: mov eax,1
      // 0x4515a6: mov ecx, edi (ecx = s1)
      grid[0xb5] = eax & 0xff;                                      // 0x4515a8: mov byte [ecx + 0xb5], al
      eax = var_20;                                               // 0x4515ae: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4515b1: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x4515b8: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x4515bb: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4515c2: push dword [ebp-0x84]; 0x4515c8: mov ecx,esi; 0x4515ca: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4515cf: test eax,eax; 0x4515d1: je 0x4515f6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4515d3: push dword [ebp-0x84]; 0x4515d9: mov ecx,esi; 0x4515db: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4515e0: push eax; 0x4515e1..0x4515e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4515e8: mov ecx,eax; 0x4515ea..0x4515ec: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4515f2: test eax,eax; 0x4515f4: jne 0x4515fa; 0x4515f6: xor eax,eax; 0x4515f8: jmp; 0x4515fa: mov eax,1
      // 0x4515ff: mov ecx, edi (ecx = s1)
      grid[0xc8] = eax & 0xff;                                      // 0x451601: mov byte [ecx + 0xc8], al
      eax = var_20;                                               // 0x451607: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x45160a: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x451611: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x451614: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45161b: push dword [ebp-0x84]; 0x451621: mov ecx,esi; 0x451623: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451628: test eax,eax; 0x45162a: je 0x45164f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45162c: push dword [ebp-0x84]; 0x451632: mov ecx,esi; 0x451634: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451639: push eax; 0x45163a..0x45163e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451641: mov ecx,eax; 0x451643..0x451645: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45164b: test eax,eax; 0x45164d: jne 0x451653; 0x45164f: xor eax,eax; 0x451651: jmp; 0x451653: mov eax,1
      // 0x451658: mov ecx, edi (ecx = s1)
      grid[0xdb] = eax & 0xff;                                      // 0x45165a: mov byte [ecx + 0xdb], al
      eax = var_20;                                               // 0x451660: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x451663: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x45166a: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x45166d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451674: push dword [ebp-0x84]; 0x45167a: mov ecx,esi; 0x45167c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451681: test eax,eax; 0x451683: je 0x4516a8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451685: push dword [ebp-0x84]; 0x45168b: mov ecx,esi; 0x45168d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451692: push eax; 0x451693..0x451697: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45169a: mov ecx,eax; 0x45169c..0x45169e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4516a4: test eax,eax; 0x4516a6: jne 0x4516ac; 0x4516a8: xor eax,eax; 0x4516aa: jmp; 0x4516ac: mov eax,1
      // 0x4516b1: mov ecx, edi (ecx = s1)
      grid[0xee] = eax & 0xff;                                      // 0x4516b3: mov byte [ecx + 0xee], al
      eax = var_20;                                               // 0x4516b9: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4516bc: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x4516c3: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x4516c6: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4516cd: push dword [ebp-0x84]; 0x4516d3: mov ecx,esi; 0x4516d5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4516da: test eax,eax; 0x4516dc: je 0x451701
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4516de: push dword [ebp-0x84]; 0x4516e4: mov ecx,esi; 0x4516e6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4516eb: push eax; 0x4516ec..0x4516f0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4516f3: mov ecx,eax; 0x4516f5..0x4516f7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4516fd: test eax,eax; 0x4516ff: jne 0x451705; 0x451701: xor eax,eax; 0x451703: jmp; 0x451705: mov eax,1
      // 0x45170a: mov ecx, edi (ecx = s1)
      grid[0x101] = eax & 0xff;                                     // 0x45170c: mov byte [ecx + 0x101], al
      eax = var_20;                                               // 0x451712: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x451715: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x45171c: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x45171f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451726: push dword [ebp-0x84]; 0x45172c: mov ecx,esi; 0x45172e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451733: test eax,eax; 0x451735: je 0x45175a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451737: push dword [ebp-0x84]; 0x45173d: mov ecx,esi; 0x45173f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451744: push eax; 0x451745..0x451749: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45174c: mov ecx,eax; 0x45174e..0x451750: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451756: test eax,eax; 0x451758: jne 0x45175e; 0x45175a: xor eax,eax; 0x45175c: jmp; 0x45175e: mov eax,1
      // 0x451763: mov ecx, edi (ecx = s1)
      grid[0x114] = eax & 0xff;                                     // 0x451765: mov byte [ecx + 0x114], al
      eax = var_20;                                               // 0x45176b: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x45176e: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x451775: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x451778: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45177f: push dword [ebp-0x84]; 0x451785: mov ecx,esi; 0x451787: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45178c: test eax,eax; 0x45178e: je 0x4517b3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451790: push dword [ebp-0x84]; 0x451796: mov ecx,esi; 0x451798: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45179d: push eax; 0x45179e..0x4517a2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4517a5: mov ecx,eax; 0x4517a7..0x4517a9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4517af: test eax,eax; 0x4517b1: jne 0x4517b7; 0x4517b3: xor eax,eax; 0x4517b5: jmp; 0x4517b7: mov eax,1
      // 0x4517bc: mov ecx, edi (ecx = s1)
      grid[0x127] = eax & 0xff;                                     // 0x4517be: mov byte [ecx + 0x127], al
      eax = var_20;                                               // 0x4517c4: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x4517c7: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x4517ce: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x4517d1: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4517d8: push dword [ebp-0x84]; 0x4517de: mov ecx,esi; 0x4517e0: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4517e5: test eax,eax; 0x4517e7: je 0x45180c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4517e9: push dword [ebp-0x84]; 0x4517ef: mov ecx,esi; 0x4517f1: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4517f6: push eax; 0x4517f7..0x4517fb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4517fe: mov ecx,eax; 0x451800..0x451802: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451808: test eax,eax; 0x45180a: jne 0x451810; 0x45180c: xor eax,eax; 0x45180e: jmp; 0x451810: mov eax,1
      // 0x451815: mov ecx, edi (ecx = s1)
      grid[0x13a] = eax & 0xff;                                     // 0x451817: mov byte [ecx + 0x13a], al
      eax = var_20;                                               // 0x45181d: mov eax, dword [ebp-0x20]
      var_84 = eax;                                               // 0x451820: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x451827: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x45182a: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451831: push dword [ebp-0x84]; 0x451837: mov ecx,esi; 0x451839: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45183e: test eax,eax; 0x451840: je 0x451865
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451842: push dword [ebp-0x84]; 0x451848: mov ecx,esi; 0x45184a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45184f: push eax; 0x451850..0x451854: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451857: mov ecx,eax; 0x451859..0x45185b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451861: test eax,eax; 0x451863: jne 0x451869; 0x451865: xor eax,eax; 0x451867: jmp; 0x451869: mov eax,1
      // 0x45186e: mov ecx, edi (ecx = s1)
      grid[0x14d] = eax & 0xff;                                     // 0x451870: mov byte [ecx + 0x14d], al
      grid[0x160] = 0;                                              // 0x451876: mov byte [ecx + 0x160], 0x0
      grid[0xb] = 0;                                                // 0x45187d: mov byte [ecx + 0xb], 0x0
      eax = (lo16u(packedCenter) + 0x2) & 0xffff;                           // 0x451881: mov ax, word [ebp+0x10]; 0x451885: add ax, 0x2
      var_84 = eax;                                               // 0x451889: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x451890: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x451893: mov word [ebp-0x82], dx
      var_1c = eax;                                               // 0x4518a2: mov dword [ebp-0x1c], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45189a: push dword [ebp-0x84]; 0x4518a0: mov ecx,esi; 0x4518a5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4518aa: test eax,eax; 0x4518ac: je 0x4518d1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4518ae: push dword [ebp-0x84]; 0x4518b4: mov ecx,esi; 0x4518b6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4518bb: push eax; 0x4518bc..0x4518c0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4518c3: mov ecx,eax; 0x4518c5..0x4518c7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4518cd: test eax,eax; 0x4518cf: jne 0x4518d5; 0x4518d1: xor eax,eax; 0x4518d3: jmp; 0x4518d5: mov eax,1
      // 0x4518da: mov ecx, edi (ecx = s1)
      grid[0x1e] = eax & 0xff;                                      // 0x4518dc: mov byte [ecx + 0x1e], al
      eax = var_1c;                                               // 0x4518df: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x4518e2: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x4518e9: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x4518ec: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4518f3: push dword [ebp-0x84]; 0x4518f9: mov ecx,esi; 0x4518fb: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451900: test eax,eax; 0x451902: je 0x451927
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451904: push dword [ebp-0x84]; 0x45190a: mov ecx,esi; 0x45190c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451911: push eax; 0x451912..0x451916: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451919: mov ecx,eax; 0x45191b..0x45191d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451923: test eax,eax; 0x451925: jne 0x45192b; 0x451927: xor eax,eax; 0x451929: jmp; 0x45192b: mov eax,1
      // 0x451930: mov ecx, edi (ecx = s1)
      grid[0x31] = eax & 0xff;                                      // 0x451932: mov byte [ecx + 0x31], al
      eax = var_1c;                                               // 0x451935: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451938: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x45193f: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x451942: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451949: push dword [ebp-0x84]; 0x45194f: mov ecx,esi; 0x451951: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451956: test eax,eax; 0x451958: je 0x45197d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45195a: push dword [ebp-0x84]; 0x451960: mov ecx,esi; 0x451962: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451967: push eax; 0x451968..0x45196c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45196f: mov ecx,eax; 0x451971..0x451973: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451979: test eax,eax; 0x45197b: jne 0x451981; 0x45197d: xor eax,eax; 0x45197f: jmp; 0x451981: mov eax,1
      // 0x451986: mov ecx, edi (ecx = s1)
      grid[0x44] = eax & 0xff;                                      // 0x451988: mov byte [ecx + 0x44], al
      eax = var_1c;                                               // 0x45198b: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x45198e: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x451995: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x451998: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45199f: push dword [ebp-0x84]; 0x4519a5: mov ecx,esi; 0x4519a7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4519ac: test eax,eax; 0x4519ae: je 0x4519d3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4519b0: push dword [ebp-0x84]; 0x4519b6: mov ecx,esi; 0x4519b8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4519bd: push eax; 0x4519be..0x4519c2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4519c5: mov ecx,eax; 0x4519c7..0x4519c9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4519cf: test eax,eax; 0x4519d1: jne 0x4519d7; 0x4519d3: xor eax,eax; 0x4519d5: jmp; 0x4519d7: mov eax,1
      // 0x4519dc: mov ecx, edi (ecx = s1)
      grid[0x57] = eax & 0xff;                                      // 0x4519de: mov byte [ecx + 0x57], al
      eax = var_1c;                                               // 0x4519e1: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x4519e4: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x4519eb: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4519f2: push dword [ebp-0x84]; 0x4519f8: mov ecx,esi; 0x4519fa: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4519ff: test eax,eax; 0x451a01: je 0x451a26
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451a03: push dword [ebp-0x84]; 0x451a09: mov ecx,esi; 0x451a0b: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451a10: push eax; 0x451a11..0x451a15: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451a18: mov ecx,eax; 0x451a1a..0x451a1c: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451a22: test eax,eax; 0x451a24: jne 0x451a2a; 0x451a26: xor eax,eax; 0x451a28: jmp; 0x451a2a: mov eax,1
      // 0x451a2f: mov ecx, edi (ecx = s1)
      grid[0x6a] = eax & 0xff;                                      // 0x451a31: mov byte [ecx + 0x6a], al
      eax = var_1c;                                               // 0x451a34: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451a37: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x451a3e: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x451a41: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451a48: push dword [ebp-0x84]; 0x451a4e: mov ecx,esi; 0x451a50: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451a55: test eax,eax; 0x451a57: je 0x451a7c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451a59: push dword [ebp-0x84]; 0x451a5f: mov ecx,esi; 0x451a61: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451a66: push eax; 0x451a67..0x451a6b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451a6e: mov ecx,eax; 0x451a70..0x451a72: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451a78: test eax,eax; 0x451a7a: jne 0x451a80; 0x451a7c: xor eax,eax; 0x451a7e: jmp; 0x451a80: mov eax,1
      // 0x451a85: mov ecx, edi (ecx = s1)
      grid[0x7d] = eax & 0xff;                                      // 0x451a87: mov byte [ecx + 0x7d], al
      eax = var_1c;                                               // 0x451a8a: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451a8d: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x451a94: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x451a97: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451a9e: push dword [ebp-0x84]; 0x451aa4: mov ecx,esi; 0x451aa6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451aab: test eax,eax; 0x451aad: je 0x451ad2
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451aaf: push dword [ebp-0x84]; 0x451ab5: mov ecx,esi; 0x451ab7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451abc: push eax; 0x451abd..0x451ac1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451ac4: mov ecx,eax; 0x451ac6..0x451ac8: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451ace: test eax,eax; 0x451ad0: jne 0x451ad6; 0x451ad2: xor eax,eax; 0x451ad4: jmp; 0x451ad6: mov eax,1
      // 0x451adb: mov ecx, edi (ecx = s1)
      grid[0x90] = eax & 0xff;                                      // 0x451add: mov byte [ecx + 0x90], al
      eax = var_1c;                                               // 0x451ae3: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451ae6: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x451aed: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x451af0: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451af7: push dword [ebp-0x84]; 0x451afd: mov ecx,esi; 0x451aff: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451b04: test eax,eax; 0x451b06: je 0x451b2b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451b08: push dword [ebp-0x84]; 0x451b0e: mov ecx,esi; 0x451b10: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451b15: push eax; 0x451b16..0x451b1a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451b1d: mov ecx,eax; 0x451b1f..0x451b21: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451b27: test eax,eax; 0x451b29: jne 0x451b2f; 0x451b2b: xor eax,eax; 0x451b2d: jmp; 0x451b2f: mov eax,1
      // 0x451b34: mov ecx, edi (ecx = s1)
      grid[0xa3] = eax & 0xff;                                      // 0x451b36: mov byte [ecx + 0xa3], al
      eax = var_1c;                                               // 0x451b3c: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451b3f: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x451b46: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x451b4a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451b51: push dword [ebp-0x84]; 0x451b57: mov ecx,esi; 0x451b59: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451b5e: test eax,eax; 0x451b60: je 0x451b85
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451b62: push dword [ebp-0x84]; 0x451b68: mov ecx,esi; 0x451b6a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451b6f: push eax; 0x451b70..0x451b74: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451b77: mov ecx,eax; 0x451b79..0x451b7b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451b81: test eax,eax; 0x451b83: jne 0x451b89; 0x451b85: xor eax,eax; 0x451b87: jmp; 0x451b89: mov eax,1
      // 0x451b8e: mov ecx, edi (ecx = s1)
      grid[0xb6] = eax & 0xff;                                      // 0x451b90: mov byte [ecx + 0xb6], al
      eax = var_1c;                                               // 0x451b96: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451b99: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x451ba0: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x451ba3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451baa: push dword [ebp-0x84]; 0x451bb0: mov ecx,esi; 0x451bb2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451bb7: test eax,eax; 0x451bb9: je 0x451bde
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451bbb: push dword [ebp-0x84]; 0x451bc1: mov ecx,esi; 0x451bc3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451bc8: push eax; 0x451bc9..0x451bcd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451bd0: mov ecx,eax; 0x451bd2..0x451bd4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451bda: test eax,eax; 0x451bdc: jne 0x451be2; 0x451bde: xor eax,eax; 0x451be0: jmp; 0x451be2: mov eax,1
      // 0x451be7: mov ecx, edi (ecx = s1)
      grid[0xc9] = eax & 0xff;                                      // 0x451be9: mov byte [ecx + 0xc9], al
      eax = var_1c;                                               // 0x451bef: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451bf2: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x451bf9: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x451bfc: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451c03: push dword [ebp-0x84]; 0x451c09: mov ecx,esi; 0x451c0b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451c10: test eax,eax; 0x451c12: je 0x451c37
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451c14: push dword [ebp-0x84]; 0x451c1a: mov ecx,esi; 0x451c1c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451c21: push eax; 0x451c22..0x451c26: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451c29: mov ecx,eax; 0x451c2b..0x451c2d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451c33: test eax,eax; 0x451c35: jne 0x451c3b; 0x451c37: xor eax,eax; 0x451c39: jmp; 0x451c3b: mov eax,1
      // 0x451c40: mov ecx, edi (ecx = s1)
      grid[0xdc] = eax & 0xff;                                      // 0x451c42: mov byte [ecx + 0xdc], al
      eax = var_1c;                                               // 0x451c48: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451c4b: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x451c52: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x451c55: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451c5c: push dword [ebp-0x84]; 0x451c62: mov ecx,esi; 0x451c64: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451c69: test eax,eax; 0x451c6b: je 0x451c90
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451c6d: push dword [ebp-0x84]; 0x451c73: mov ecx,esi; 0x451c75: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451c7a: push eax; 0x451c7b..0x451c7f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451c82: mov ecx,eax; 0x451c84..0x451c86: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451c8c: test eax,eax; 0x451c8e: jne 0x451c94; 0x451c90: xor eax,eax; 0x451c92: jmp; 0x451c94: mov eax,1
      // 0x451c99: mov ecx, edi (ecx = s1)
      grid[0xef] = eax & 0xff;                                      // 0x451c9b: mov byte [ecx + 0xef], al
      eax = var_1c;                                               // 0x451ca1: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451ca4: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x451cab: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x451cae: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451cb5: push dword [ebp-0x84]; 0x451cbb: mov ecx,esi; 0x451cbd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451cc2: test eax,eax; 0x451cc4: je 0x451ce9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451cc6: push dword [ebp-0x84]; 0x451ccc: mov ecx,esi; 0x451cce: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451cd3: push eax; 0x451cd4..0x451cd8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451cdb: mov ecx,eax; 0x451cdd..0x451cdf: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451ce5: test eax,eax; 0x451ce7: jne 0x451ced; 0x451ce9: xor eax,eax; 0x451ceb: jmp; 0x451ced: mov eax,1
      // 0x451cf2: mov ecx, edi (ecx = s1)
      grid[0x102] = eax & 0xff;                                     // 0x451cf4: mov byte [ecx + 0x102], al
      eax = var_1c;                                               // 0x451cfa: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451cfd: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x451d04: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x451d07: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451d0e: push dword [ebp-0x84]; 0x451d14: mov ecx,esi; 0x451d16: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451d1b: test eax,eax; 0x451d1d: je 0x451d42
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451d1f: push dword [ebp-0x84]; 0x451d25: mov ecx,esi; 0x451d27: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451d2c: push eax; 0x451d2d..0x451d31: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451d34: mov ecx,eax; 0x451d36..0x451d38: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451d3e: test eax,eax; 0x451d40: jne 0x451d46; 0x451d42: xor eax,eax; 0x451d44: jmp; 0x451d46: mov eax,1
      // 0x451d4b: mov ecx, edi (ecx = s1)
      grid[0x115] = eax & 0xff;                                     // 0x451d4d: mov byte [ecx + 0x115], al
      eax = var_1c;                                               // 0x451d53: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451d56: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x451d5d: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x451d60: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451d67: push dword [ebp-0x84]; 0x451d6d: mov ecx,esi; 0x451d6f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451d74: test eax,eax; 0x451d76: je 0x451d9b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451d78: push dword [ebp-0x84]; 0x451d7e: mov ecx,esi; 0x451d80: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451d85: push eax; 0x451d86..0x451d8a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451d8d: mov ecx,eax; 0x451d8f..0x451d91: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451d97: test eax,eax; 0x451d99: jne 0x451d9f; 0x451d9b: xor eax,eax; 0x451d9d: jmp; 0x451d9f: mov eax,1
      // 0x451da4: mov ecx, edi (ecx = s1)
      grid[0x128] = eax & 0xff;                                     // 0x451da6: mov byte [ecx + 0x128], al
      eax = var_1c;                                               // 0x451dac: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451daf: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x451db6: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x451db9: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451dc0: push dword [ebp-0x84]; 0x451dc6: mov ecx,esi; 0x451dc8: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451dcd: test eax,eax; 0x451dcf: je 0x451df4
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451dd1: push dword [ebp-0x84]; 0x451dd7: mov ecx,esi; 0x451dd9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451dde: push eax; 0x451ddf..0x451de3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451de6: mov ecx,eax; 0x451de8..0x451dea: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451df0: test eax,eax; 0x451df2: jne 0x451df8; 0x451df4: xor eax,eax; 0x451df6: jmp; 0x451df8: mov eax,1
      // 0x451dfd: mov ecx, edi (ecx = s1)
      grid[0x13b] = eax & 0xff;                                     // 0x451dff: mov byte [ecx + 0x13b], al
      eax = var_1c;                                               // 0x451e05: mov eax, dword [ebp-0x1c]
      var_84 = eax;                                               // 0x451e08: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x451e0f: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x451e12: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451e19: push dword [ebp-0x84]; 0x451e1f: mov ecx,esi; 0x451e21: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451e26: test eax,eax; 0x451e28: je 0x451e4d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451e2a: push dword [ebp-0x84]; 0x451e30: mov ecx,esi; 0x451e32: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451e37: push eax; 0x451e38..0x451e3c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451e3f: mov ecx,eax; 0x451e41..0x451e43: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451e49: test eax,eax; 0x451e4b: jne 0x451e51; 0x451e4d: xor eax,eax; 0x451e4f: jmp; 0x451e51: mov eax,1
      // 0x451e56: mov ecx, edi (ecx = s1)
      grid[0x14e] = eax & 0xff;                                     // 0x451e58: mov byte [ecx + 0x14e], al
      grid[0x161] = 0;                                              // 0x451e5e: mov byte [ecx + 0x161], 0x0
      grid[0xc] = 0;                                                // 0x451e65: mov byte [ecx + 0xc], 0x0
      eax = (lo16u(packedCenter) + 0x3) & 0xffff;                           // 0x451e69: mov ax, word [ebp+0x10]; 0x451e6d: add ax, 0x3
      var_84 = eax;                                               // 0x451e71: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x451e78: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x451e7b: mov word [ebp-0x82], dx
      var_18 = eax;                                               // 0x451e8a: mov dword [ebp-0x18], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451e82: push dword [ebp-0x84]; 0x451e88: mov ecx,esi; 0x451e8d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451e92: test eax,eax; 0x451e94: je 0x451eb9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451e96: push dword [ebp-0x84]; 0x451e9c: mov ecx,esi; 0x451e9e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451ea3: push eax; 0x451ea4..0x451ea8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451eab: mov ecx,eax; 0x451ead..0x451eaf: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451eb5: test eax,eax; 0x451eb7: jne 0x451ebd; 0x451eb9: xor eax,eax; 0x451ebb: jmp; 0x451ebd: mov eax,1
      // 0x451ec2: mov ecx, edi (ecx = s1)
      grid[0x1f] = eax & 0xff;                                      // 0x451ec4: mov byte [ecx + 0x1f], al
      eax = var_18;                                               // 0x451ec7: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x451eca: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x451ed1: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x451ed4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451edb: push dword [ebp-0x84]; 0x451ee1: mov ecx,esi; 0x451ee3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451ee8: test eax,eax; 0x451eea: je 0x451f0f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451eec: push dword [ebp-0x84]; 0x451ef2: mov ecx,esi; 0x451ef4: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451ef9: push eax; 0x451efa..0x451efe: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451f01: mov ecx,eax; 0x451f03..0x451f05: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451f0b: test eax,eax; 0x451f0d: jne 0x451f13; 0x451f0f: xor eax,eax; 0x451f11: jmp; 0x451f13: mov eax,1
      // 0x451f18: mov ecx, edi (ecx = s1)
      grid[0x32] = eax & 0xff;                                      // 0x451f1a: mov byte [ecx + 0x32], al
      eax = var_18;                                               // 0x451f1d: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x451f20: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x451f27: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x451f2a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451f31: push dword [ebp-0x84]; 0x451f37: mov ecx,esi; 0x451f39: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451f3e: test eax,eax; 0x451f40: je 0x451f65
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451f42: push dword [ebp-0x84]; 0x451f48: mov ecx,esi; 0x451f4a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451f4f: push eax; 0x451f50..0x451f54: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451f57: mov ecx,eax; 0x451f59..0x451f5b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451f61: test eax,eax; 0x451f63: jne 0x451f69; 0x451f65: xor eax,eax; 0x451f67: jmp; 0x451f69: mov eax,1
      // 0x451f6e: mov ecx, edi (ecx = s1)
      grid[0x45] = eax & 0xff;                                      // 0x451f70: mov byte [ecx + 0x45], al
      eax = var_18;                                               // 0x451f73: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x451f76: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x451f7d: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x451f80: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451f87: push dword [ebp-0x84]; 0x451f8d: mov ecx,esi; 0x451f8f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451f94: test eax,eax; 0x451f96: je 0x451fbb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451f98: push dword [ebp-0x84]; 0x451f9e: mov ecx,esi; 0x451fa0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451fa5: push eax; 0x451fa6..0x451faa: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x451fad: mov ecx,eax; 0x451faf..0x451fb1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x451fb7: test eax,eax; 0x451fb9: jne 0x451fbf; 0x451fbb: xor eax,eax; 0x451fbd: jmp; 0x451fbf: mov eax,1
      // 0x451fc4: mov ecx, edi (ecx = s1)
      grid[0x58] = eax & 0xff;                                      // 0x451fc6: mov byte [ecx + 0x58], al
      eax = var_18;                                               // 0x451fc9: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x451fcc: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x451fd3: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x451fda: push dword [ebp-0x84]; 0x451fe0: mov ecx,esi; 0x451fe2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x451fe7: test eax,eax; 0x451fe9: je 0x45200e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x451feb: push dword [ebp-0x84]; 0x451ff1: mov ecx,esi; 0x451ff3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x451ff8: push eax; 0x451ff9..0x451ffd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452000: mov ecx,eax; 0x452002..0x452004: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45200a: test eax,eax; 0x45200c: jne 0x452012; 0x45200e: xor eax,eax; 0x452010: jmp; 0x452012: mov eax,1
      // 0x452017: mov ecx, edi (ecx = s1)
      grid[0x6b] = eax & 0xff;                                      // 0x452019: mov byte [ecx + 0x6b], al
      eax = var_18;                                               // 0x45201c: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x45201f: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x452026: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x452029: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452030: push dword [ebp-0x84]; 0x452036: mov ecx,esi; 0x452038: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45203d: test eax,eax; 0x45203f: je 0x452064
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452041: push dword [ebp-0x84]; 0x452047: mov ecx,esi; 0x452049: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45204e: push eax; 0x45204f..0x452053: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452056: mov ecx,eax; 0x452058..0x45205a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452060: test eax,eax; 0x452062: jne 0x452068; 0x452064: xor eax,eax; 0x452066: jmp; 0x452068: mov eax,1
      // 0x45206d: mov ecx, edi (ecx = s1)
      grid[0x7e] = eax & 0xff;                                      // 0x45206f: mov byte [ecx + 0x7e], al
      eax = var_18;                                               // 0x452072: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x452075: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x45207c: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x45207f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452086: push dword [ebp-0x84]; 0x45208c: mov ecx,esi; 0x45208e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452093: test eax,eax; 0x452095: je 0x4520ba
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452097: push dword [ebp-0x84]; 0x45209d: mov ecx,esi; 0x45209f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4520a4: push eax; 0x4520a5..0x4520a9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4520ac: mov ecx,eax; 0x4520ae..0x4520b0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4520b6: test eax,eax; 0x4520b8: jne 0x4520be; 0x4520ba: xor eax,eax; 0x4520bc: jmp; 0x4520be: mov eax,1
      // 0x4520c3: mov ecx, edi (ecx = s1)
      grid[0x91] = eax & 0xff;                                      // 0x4520c5: mov byte [ecx + 0x91], al
      eax = var_18;                                               // 0x4520cb: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x4520ce: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x4520d5: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x4520d8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4520df: push dword [ebp-0x84]; 0x4520e5: mov ecx,esi; 0x4520e7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4520ec: test eax,eax; 0x4520ee: je 0x452113
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4520f0: push dword [ebp-0x84]; 0x4520f6: mov ecx,esi; 0x4520f8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4520fd: push eax; 0x4520fe..0x452102: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452105: mov ecx,eax; 0x452107..0x452109: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45210f: test eax,eax; 0x452111: jne 0x452117; 0x452113: xor eax,eax; 0x452115: jmp; 0x452117: mov eax,1
      // 0x45211c: mov ecx, edi (ecx = s1)
      grid[0xa4] = eax & 0xff;                                      // 0x45211e: mov byte [ecx + 0xa4], al
      eax = var_18;                                               // 0x452124: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x452127: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x45212e: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x452132: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452139: push dword [ebp-0x84]; 0x45213f: mov ecx,esi; 0x452141: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452146: test eax,eax; 0x452148: je 0x45216d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45214a: push dword [ebp-0x84]; 0x452150: mov ecx,esi; 0x452152: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452157: push eax; 0x452158..0x45215c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45215f: mov ecx,eax; 0x452161..0x452163: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452169: test eax,eax; 0x45216b: jne 0x452171; 0x45216d: xor eax,eax; 0x45216f: jmp; 0x452171: mov eax,1
      // 0x452176: mov ecx, edi (ecx = s1)
      grid[0xb7] = eax & 0xff;                                      // 0x452178: mov byte [ecx + 0xb7], al
      eax = var_18;                                               // 0x45217e: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x452181: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x452188: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x45218b: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452192: push dword [ebp-0x84]; 0x452198: mov ecx,esi; 0x45219a: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45219f: test eax,eax; 0x4521a1: je 0x4521c6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4521a3: push dword [ebp-0x84]; 0x4521a9: mov ecx,esi; 0x4521ab: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4521b0: push eax; 0x4521b1..0x4521b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4521b8: mov ecx,eax; 0x4521ba..0x4521bc: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4521c2: test eax,eax; 0x4521c4: jne 0x4521ca; 0x4521c6: xor eax,eax; 0x4521c8: jmp; 0x4521ca: mov eax,1
      // 0x4521cf: mov ecx, edi (ecx = s1)
      grid[0xca] = eax & 0xff;                                      // 0x4521d1: mov byte [ecx + 0xca], al
      eax = var_18;                                               // 0x4521d7: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x4521da: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x4521e1: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x4521e4: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4521eb: push dword [ebp-0x84]; 0x4521f1: mov ecx,esi; 0x4521f3: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4521f8: test eax,eax; 0x4521fa: je 0x45221f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4521fc: push dword [ebp-0x84]; 0x452202: mov ecx,esi; 0x452204: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452209: push eax; 0x45220a..0x45220e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452211: mov ecx,eax; 0x452213..0x452215: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45221b: test eax,eax; 0x45221d: jne 0x452223; 0x45221f: xor eax,eax; 0x452221: jmp; 0x452223: mov eax,1
      // 0x452228: mov ecx, edi (ecx = s1)
      grid[0xdd] = eax & 0xff;                                      // 0x45222a: mov byte [ecx + 0xdd], al
      eax = var_18;                                               // 0x452230: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x452233: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x45223a: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x45223d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452244: push dword [ebp-0x84]; 0x45224a: mov ecx,esi; 0x45224c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452251: test eax,eax; 0x452253: je 0x452278
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452255: push dword [ebp-0x84]; 0x45225b: mov ecx,esi; 0x45225d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452262: push eax; 0x452263..0x452267: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45226a: mov ecx,eax; 0x45226c..0x45226e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452274: test eax,eax; 0x452276: jne 0x45227c; 0x452278: xor eax,eax; 0x45227a: jmp; 0x45227c: mov eax,1
      // 0x452281: mov ecx, edi (ecx = s1)
      grid[0xf0] = eax & 0xff;                                      // 0x452283: mov byte [ecx + 0xf0], al
      eax = var_18;                                               // 0x452289: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x45228c: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x452293: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x452296: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45229d: push dword [ebp-0x84]; 0x4522a3: mov ecx,esi; 0x4522a5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4522aa: test eax,eax; 0x4522ac: je 0x4522d1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4522ae: push dword [ebp-0x84]; 0x4522b4: mov ecx,esi; 0x4522b6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4522bb: push eax; 0x4522bc..0x4522c0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4522c3: mov ecx,eax; 0x4522c5..0x4522c7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4522cd: test eax,eax; 0x4522cf: jne 0x4522d5; 0x4522d1: xor eax,eax; 0x4522d3: jmp; 0x4522d5: mov eax,1
      // 0x4522da: mov ecx, edi (ecx = s1)
      grid[0x103] = eax & 0xff;                                     // 0x4522dc: mov byte [ecx + 0x103], al
      eax = var_18;                                               // 0x4522e2: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x4522e5: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x4522ec: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x4522ef: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4522f6: push dword [ebp-0x84]; 0x4522fc: mov ecx,esi; 0x4522fe: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452303: test eax,eax; 0x452305: je 0x45232a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452307: push dword [ebp-0x84]; 0x45230d: mov ecx,esi; 0x45230f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452314: push eax; 0x452315..0x452319: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45231c: mov ecx,eax; 0x45231e..0x452320: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452326: test eax,eax; 0x452328: jne 0x45232e; 0x45232a: xor eax,eax; 0x45232c: jmp; 0x45232e: mov eax,1
      // 0x452333: mov ecx, edi (ecx = s1)
      grid[0x116] = eax & 0xff;                                     // 0x452335: mov byte [ecx + 0x116], al
      eax = var_18;                                               // 0x45233b: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x45233e: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x452345: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x452348: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45234f: push dword [ebp-0x84]; 0x452355: mov ecx,esi; 0x452357: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45235c: test eax,eax; 0x45235e: je 0x452383
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452360: push dword [ebp-0x84]; 0x452366: mov ecx,esi; 0x452368: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45236d: push eax; 0x45236e..0x452372: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452375: mov ecx,eax; 0x452377..0x452379: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45237f: test eax,eax; 0x452381: jne 0x452387; 0x452383: xor eax,eax; 0x452385: jmp; 0x452387: mov eax,1
      // 0x45238c: mov ecx, edi (ecx = s1)
      grid[0x129] = eax & 0xff;                                     // 0x45238e: mov byte [ecx + 0x129], al
      eax = var_18;                                               // 0x452394: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x452397: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x45239e: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x4523a1: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4523a8: push dword [ebp-0x84]; 0x4523ae: mov ecx,esi; 0x4523b0: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4523b5: test eax,eax; 0x4523b7: je 0x4523dc
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4523b9: push dword [ebp-0x84]; 0x4523bf: mov ecx,esi; 0x4523c1: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4523c6: push eax; 0x4523c7..0x4523cb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4523ce: mov ecx,eax; 0x4523d0..0x4523d2: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4523d8: test eax,eax; 0x4523da: jne 0x4523e0; 0x4523dc: xor eax,eax; 0x4523de: jmp; 0x4523e0: mov eax,1
      // 0x4523e5: mov ecx, edi (ecx = s1)
      grid[0x13c] = eax & 0xff;                                     // 0x4523e7: mov byte [ecx + 0x13c], al
      eax = var_18;                                               // 0x4523ed: mov eax, dword [ebp-0x18]
      var_84 = eax;                                               // 0x4523f0: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x4523f7: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x4523fa: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452401: push dword [ebp-0x84]; 0x452407: mov ecx,esi; 0x452409: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45240e: test eax,eax; 0x452410: je 0x452435
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452412: push dword [ebp-0x84]; 0x452418: mov ecx,esi; 0x45241a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45241f: push eax; 0x452420..0x452424: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452427: mov ecx,eax; 0x452429..0x45242b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452431: test eax,eax; 0x452433: jne 0x452439; 0x452435: xor eax,eax; 0x452437: jmp; 0x452439: mov eax,1
      // 0x45243e: mov ecx, edi (ecx = s1)
      grid[0x14f] = eax & 0xff;                                     // 0x452440: mov byte [ecx + 0x14f], al
      grid[0x162] = 0;                                              // 0x452446: mov byte [ecx + 0x162], 0x0
      grid[0xd] = 0;                                                // 0x45244d: mov byte [ecx + 0xd], 0x0
      eax = (lo16u(packedCenter) + 0x4) & 0xffff;                           // 0x452451: mov ax, word [ebp+0x10]; 0x452455: add ax, 0x4
      var_84 = eax;                                               // 0x452459: mov word [ebp-0x84], ax
      edx = var_34;                                               // 0x452460: mov edx, dword [ebp-0x34]
      var_82 = edx;                                               // 0x452463: mov word [ebp-0x82], dx
      var_14 = eax;                                               // 0x452472: mov dword [ebp-0x14], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45246a: push dword [ebp-0x84]; 0x452470: mov ecx,esi; 0x452475: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45247a: test eax,eax; 0x45247c: je 0x4524a1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45247e: push dword [ebp-0x84]; 0x452484: mov ecx,esi; 0x452486: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45248b: push eax; 0x45248c..0x452490: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452493: mov ecx,eax; 0x452495..0x452497: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45249d: test eax,eax; 0x45249f: jne 0x4524a5; 0x4524a1: xor eax,eax; 0x4524a3: jmp; 0x4524a5: mov eax,1
      // 0x4524aa: mov ecx, edi (ecx = s1)
      grid[0x20] = eax & 0xff;                                      // 0x4524ac: mov byte [ecx + 0x20], al
      eax = var_14;                                               // 0x4524af: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4524b2: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x4524b9: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x4524bc: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4524c3: push dword [ebp-0x84]; 0x4524c9: mov ecx,esi; 0x4524cb: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4524d0: test eax,eax; 0x4524d2: je 0x4524f7
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4524d4: push dword [ebp-0x84]; 0x4524da: mov ecx,esi; 0x4524dc: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4524e1: push eax; 0x4524e2..0x4524e6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4524e9: mov ecx,eax; 0x4524eb..0x4524ed: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4524f3: test eax,eax; 0x4524f5: jne 0x4524fb; 0x4524f7: xor eax,eax; 0x4524f9: jmp; 0x4524fb: mov eax,1
      // 0x452500: mov ecx, edi (ecx = s1)
      grid[0x33] = eax & 0xff;                                      // 0x452502: mov byte [ecx + 0x33], al
      eax = var_14;                                               // 0x452505: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x452508: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x45250f: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x452512: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452519: push dword [ebp-0x84]; 0x45251f: mov ecx,esi; 0x452521: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452526: test eax,eax; 0x452528: je 0x45254d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45252a: push dword [ebp-0x84]; 0x452530: mov ecx,esi; 0x452532: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452537: push eax; 0x452538..0x45253c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45253f: mov ecx,eax; 0x452541..0x452543: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452549: test eax,eax; 0x45254b: jne 0x452551; 0x45254d: xor eax,eax; 0x45254f: jmp; 0x452551: mov eax,1
      // 0x452556: mov ecx, edi (ecx = s1)
      grid[0x46] = eax & 0xff;                                      // 0x452558: mov byte [ecx + 0x46], al
      eax = var_14;                                               // 0x45255b: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x45255e: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x452565: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x452568: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45256f: push dword [ebp-0x84]; 0x452575: mov ecx,esi; 0x452577: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45257c: test eax,eax; 0x45257e: je 0x4525a3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452580: push dword [ebp-0x84]; 0x452586: mov ecx,esi; 0x452588: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45258d: push eax; 0x45258e..0x452592: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452595: mov ecx,eax; 0x452597..0x452599: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45259f: test eax,eax; 0x4525a1: jne 0x4525a7; 0x4525a3: xor eax,eax; 0x4525a5: jmp; 0x4525a7: mov eax,1
      // 0x4525ac: mov ecx, edi (ecx = s1)
      grid[0x59] = eax & 0xff;                                      // 0x4525ae: mov byte [ecx + 0x59], al
      eax = var_14;                                               // 0x4525b1: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4525b4: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x4525bb: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4525c2: push dword [ebp-0x84]; 0x4525c8: mov ecx,esi; 0x4525ca: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4525cf: test eax,eax; 0x4525d1: je 0x4525f6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4525d3: push dword [ebp-0x84]; 0x4525d9: mov ecx,esi; 0x4525db: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4525e0: push eax; 0x4525e1..0x4525e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4525e8: mov ecx,eax; 0x4525ea..0x4525ec: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4525f2: test eax,eax; 0x4525f4: jne 0x4525fa; 0x4525f6: xor eax,eax; 0x4525f8: jmp; 0x4525fa: mov eax,1
      // 0x4525ff: mov ecx, edi (ecx = s1)
      grid[0x6c] = eax & 0xff;                                      // 0x452601: mov byte [ecx + 0x6c], al
      eax = var_14;                                               // 0x452604: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x452607: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x45260e: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x452611: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452618: push dword [ebp-0x84]; 0x45261e: mov ecx,esi; 0x452620: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452625: test eax,eax; 0x452627: je 0x45264c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452629: push dword [ebp-0x84]; 0x45262f: mov ecx,esi; 0x452631: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452636: push eax; 0x452637..0x45263b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45263e: mov ecx,eax; 0x452640..0x452642: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452648: test eax,eax; 0x45264a: jne 0x452650; 0x45264c: xor eax,eax; 0x45264e: jmp; 0x452650: mov eax,1
      // 0x452655: mov ecx, edi (ecx = s1)
      grid[0x7f] = eax & 0xff;                                      // 0x452657: mov byte [ecx + 0x7f], al
      eax = var_14;                                               // 0x45265a: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x45265d: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x452664: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x452667: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45266e: push dword [ebp-0x84]; 0x452674: mov ecx,esi; 0x452676: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45267b: test eax,eax; 0x45267d: je 0x4526a2
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45267f: push dword [ebp-0x84]; 0x452685: mov ecx,esi; 0x452687: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45268c: push eax; 0x45268d..0x452691: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452694: mov ecx,eax; 0x452696..0x452698: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45269e: test eax,eax; 0x4526a0: jne 0x4526a6; 0x4526a2: xor eax,eax; 0x4526a4: jmp; 0x4526a6: mov eax,1
      // 0x4526ab: mov ecx, edi (ecx = s1)
      grid[0x92] = eax & 0xff;                                      // 0x4526ad: mov byte [ecx + 0x92], al
      eax = var_14;                                               // 0x4526b3: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4526b6: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x4526bd: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x4526c0: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4526c7: push dword [ebp-0x84]; 0x4526cd: mov ecx,esi; 0x4526cf: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4526d4: test eax,eax; 0x4526d6: je 0x4526fb
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4526d8: push dword [ebp-0x84]; 0x4526de: mov ecx,esi; 0x4526e0: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4526e5: push eax; 0x4526e6..0x4526ea: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4526ed: mov ecx,eax; 0x4526ef..0x4526f1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4526f7: test eax,eax; 0x4526f9: jne 0x4526ff; 0x4526fb: xor eax,eax; 0x4526fd: jmp; 0x4526ff: mov eax,1
      // 0x452704: mov ecx, edi (ecx = s1)
      grid[0xa5] = eax & 0xff;                                      // 0x452706: mov byte [ecx + 0xa5], al
      eax = var_14;                                               // 0x45270c: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x45270f: mov word [ebp-0x84], ax
      ecx = hi16u(packedCenter);                                            // 0x452716: mov cx, word [ebp+0x12]
      var_82 = ecx;                                               // 0x45271a: mov word [ebp-0x82], cx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452721: push dword [ebp-0x84]; 0x452727: mov ecx,esi; 0x452729: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45272e: test eax,eax; 0x452730: je 0x452755
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452732: push dword [ebp-0x84]; 0x452738: mov ecx,esi; 0x45273a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45273f: push eax; 0x452740..0x452744: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452747: mov ecx,eax; 0x452749..0x45274b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452751: test eax,eax; 0x452753: jne 0x452759; 0x452755: xor eax,eax; 0x452757: jmp; 0x452759: mov eax,1
      // 0x45275e: mov ecx, edi (ecx = s1)
      grid[0xb8] = eax & 0xff;                                      // 0x452760: mov byte [ecx + 0xb8], al
      eax = var_14;                                               // 0x452766: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x452769: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x452770: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x452773: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45277a: push dword [ebp-0x84]; 0x452780: mov ecx,esi; 0x452782: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452787: test eax,eax; 0x452789: je 0x4527ae
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45278b: push dword [ebp-0x84]; 0x452791: mov ecx,esi; 0x452793: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452798: push eax; 0x452799..0x45279d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4527a0: mov ecx,eax; 0x4527a2..0x4527a4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4527aa: test eax,eax; 0x4527ac: jne 0x4527b2; 0x4527ae: xor eax,eax; 0x4527b0: jmp; 0x4527b2: mov eax,1
      // 0x4527b7: mov ecx, edi (ecx = s1)
      grid[0xcb] = eax & 0xff;                                      // 0x4527b9: mov byte [ecx + 0xcb], al
      eax = var_14;                                               // 0x4527bf: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4527c2: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x4527c9: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x4527cc: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4527d3: push dword [ebp-0x84]; 0x4527d9: mov ecx,esi; 0x4527db: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4527e0: test eax,eax; 0x4527e2: je 0x452807
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4527e4: push dword [ebp-0x84]; 0x4527ea: mov ecx,esi; 0x4527ec: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4527f1: push eax; 0x4527f2..0x4527f6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4527f9: mov ecx,eax; 0x4527fb..0x4527fd: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452803: test eax,eax; 0x452805: jne 0x45280b; 0x452807: xor eax,eax; 0x452809: jmp; 0x45280b: mov eax,1
      // 0x452810: mov ecx, edi (ecx = s1)
      grid[0xde] = eax & 0xff;                                      // 0x452812: mov byte [ecx + 0xde], al
      eax = var_14;                                               // 0x452818: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x45281b: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x452822: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x452825: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45282c: push dword [ebp-0x84]; 0x452832: mov ecx,esi; 0x452834: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452839: test eax,eax; 0x45283b: je 0x452860
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45283d: push dword [ebp-0x84]; 0x452843: mov ecx,esi; 0x452845: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45284a: push eax; 0x45284b..0x45284f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452852: mov ecx,eax; 0x452854..0x452856: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45285c: test eax,eax; 0x45285e: jne 0x452864; 0x452860: xor eax,eax; 0x452862: jmp; 0x452864: mov eax,1
      // 0x452869: mov ecx, edi (ecx = s1)
      grid[0xf1] = eax & 0xff;                                      // 0x45286b: mov byte [ecx + 0xf1], al
      eax = var_14;                                               // 0x452871: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x452874: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x45287b: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x45287e: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452885: push dword [ebp-0x84]; 0x45288b: mov ecx,esi; 0x45288d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452892: test eax,eax; 0x452894: je 0x4528b9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452896: push dword [ebp-0x84]; 0x45289c: mov ecx,esi; 0x45289e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4528a3: push eax; 0x4528a4..0x4528a8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4528ab: mov ecx,eax; 0x4528ad..0x4528af: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4528b5: test eax,eax; 0x4528b7: jne 0x4528bd; 0x4528b9: xor eax,eax; 0x4528bb: jmp; 0x4528bd: mov eax,1
      // 0x4528c2: mov ecx, edi (ecx = s1)
      grid[0x104] = eax & 0xff;                                     // 0x4528c4: mov byte [ecx + 0x104], al
      eax = var_14;                                               // 0x4528ca: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4528cd: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x4528d4: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x4528d7: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4528de: push dword [ebp-0x84]; 0x4528e4: mov ecx,esi; 0x4528e6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4528eb: test eax,eax; 0x4528ed: je 0x452912
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4528ef: push dword [ebp-0x84]; 0x4528f5: mov ecx,esi; 0x4528f7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4528fc: push eax; 0x4528fd..0x452901: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452904: mov ecx,eax; 0x452906..0x452908: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45290e: test eax,eax; 0x452910: jne 0x452916; 0x452912: xor eax,eax; 0x452914: jmp; 0x452916: mov eax,1
      // 0x45291b: mov ecx, edi (ecx = s1)
      grid[0x117] = eax & 0xff;                                     // 0x45291d: mov byte [ecx + 0x117], al
      eax = var_14;                                               // 0x452923: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x452926: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x45292d: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x452930: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452937: push dword [ebp-0x84]; 0x45293d: mov ecx,esi; 0x45293f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452944: test eax,eax; 0x452946: je 0x45296b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452948: push dword [ebp-0x84]; 0x45294e: mov ecx,esi; 0x452950: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452955: push eax; 0x452956..0x45295a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45295d: mov ecx,eax; 0x45295f..0x452961: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452967: test eax,eax; 0x452969: jne 0x45296f; 0x45296b: xor eax,eax; 0x45296d: jmp; 0x45296f: mov eax,1
      // 0x452974: mov ecx, edi (ecx = s1)
      grid[0x12a] = eax & 0xff;                                     // 0x452976: mov byte [ecx + 0x12a], al
      eax = var_14;                                               // 0x45297c: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x45297f: mov word [ebp-0x84], ax
      edx = var_3c;                                               // 0x452986: mov edx, dword [ebp-0x3c]
      var_82 = edx;                                               // 0x452989: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452990: push dword [ebp-0x84]; 0x452996: mov ecx,esi; 0x452998: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45299d: test eax,eax; 0x45299f: je 0x4529c4
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4529a1: push dword [ebp-0x84]; 0x4529a7: mov ecx,esi; 0x4529a9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4529ae: push eax; 0x4529af..0x4529b3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4529b6: mov ecx,eax; 0x4529b8..0x4529ba: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4529c0: test eax,eax; 0x4529c2: jne 0x4529c8; 0x4529c4: xor eax,eax; 0x4529c6: jmp; 0x4529c8: mov eax,1
      // 0x4529cd: mov ecx, edi (ecx = s1)
      grid[0x13d] = eax & 0xff;                                     // 0x4529cf: mov byte [ecx + 0x13d], al
      eax = var_14;                                               // 0x4529d5: mov eax, dword [ebp-0x14]
      var_84 = eax;                                               // 0x4529d8: mov word [ebp-0x84], ax
      eax = var_30;                                               // 0x4529df: mov eax, dword [ebp-0x30]
      var_82 = eax;                                               // 0x4529e2: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4529e9: push dword [ebp-0x84]; 0x4529ef: mov ecx,esi; 0x4529f1: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4529f6: test eax,eax; 0x4529f8: je 0x452a1d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4529fa: push dword [ebp-0x84]; 0x452a00: mov ecx,esi; 0x452a02: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452a07: push eax; 0x452a08..0x452a0c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452a0f: mov ecx,eax; 0x452a11..0x452a13: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452a19: test eax,eax; 0x452a1b: jne 0x452a21; 0x452a1d: xor eax,eax; 0x452a1f: jmp; 0x452a21: mov eax,1
      // 0x452a26: mov ecx, edi (ecx = s1)
      grid[0x150] = eax & 0xff;                                     // 0x452a28: mov byte [ecx + 0x150], al
      grid[0x163] = 0;                                              // 0x452a2e: mov byte [ecx + 0x163], 0x0
      grid[0xe] = 0;                                                // 0x452a35: mov byte [ecx + 0xe], 0x0
      grid[0x21] = 0;                                               // 0x452a39: mov byte [ecx + 0x21], 0x0
      eax = (lo16u(packedCenter) + 0x5) & 0xffff;                           // 0x452a3d: mov ax, word [ebp+0x10]; 0x452a41: add ax, 0x5
      var_84 = eax;                                               // 0x452a45: mov word [ebp-0x84], ax
      edx = var_40;                                               // 0x452a4c: mov edx, dword [ebp-0x40]
      var_82 = edx;                                               // 0x452a4f: mov word [ebp-0x82], dx
      var_10 = eax;                                               // 0x452a5e: mov dword [ebp-0x10], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452a56: push dword [ebp-0x84]; 0x452a5c: mov ecx,esi; 0x452a61: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452a66: test eax,eax; 0x452a68: je 0x452a8d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452a6a: push dword [ebp-0x84]; 0x452a70: mov ecx,esi; 0x452a72: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452a77: push eax; 0x452a78..0x452a7c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452a7f: mov ecx,eax; 0x452a81..0x452a83: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452a89: test eax,eax; 0x452a8b: jne 0x452a91; 0x452a8d: xor eax,eax; 0x452a8f: jmp; 0x452a91: mov eax,1
      // 0x452a96: mov ecx, edi (ecx = s1)
      grid[0x34] = eax & 0xff;                                      // 0x452a98: mov byte [ecx + 0x34], al
      eax = var_10;                                               // 0x452a9b: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452a9e: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x452aa5: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x452aa8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452aaf: push dword [ebp-0x84]; 0x452ab5: mov ecx,esi; 0x452ab7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452abc: test eax,eax; 0x452abe: je 0x452ae3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452ac0: push dword [ebp-0x84]; 0x452ac6: mov ecx,esi; 0x452ac8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452acd: push eax; 0x452ace..0x452ad2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452ad5: mov ecx,eax; 0x452ad7..0x452ad9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452adf: test eax,eax; 0x452ae1: jne 0x452ae7; 0x452ae3: xor eax,eax; 0x452ae5: jmp; 0x452ae7: mov eax,1
      // 0x452aec: mov ecx, edi (ecx = s1)
      grid[0x47] = eax & 0xff;                                      // 0x452aee: mov byte [ecx + 0x47], al
      eax = var_10;                                               // 0x452af1: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452af4: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x452afb: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x452afe: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452b05: push dword [ebp-0x84]; 0x452b0b: mov ecx,esi; 0x452b0d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452b12: test eax,eax; 0x452b14: je 0x452b39
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452b16: push dword [ebp-0x84]; 0x452b1c: mov ecx,esi; 0x452b1e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452b23: push eax; 0x452b24..0x452b28: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452b2b: mov ecx,eax; 0x452b2d..0x452b2f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452b35: test eax,eax; 0x452b37: jne 0x452b3d; 0x452b39: xor eax,eax; 0x452b3b: jmp; 0x452b3d: mov eax,1
      // 0x452b42: mov ecx, edi (ecx = s1)
      grid[0x5a] = eax & 0xff;                                      // 0x452b44: mov byte [ecx + 0x5a], al
      eax = var_10;                                               // 0x452b47: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452b4a: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x452b51: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452b58: push dword [ebp-0x84]; 0x452b5e: mov ecx,esi; 0x452b60: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452b65: test eax,eax; 0x452b67: je 0x452b8c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452b69: push dword [ebp-0x84]; 0x452b6f: mov ecx,esi; 0x452b71: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452b76: push eax; 0x452b77..0x452b7b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452b7e: mov ecx,eax; 0x452b80..0x452b82: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452b88: test eax,eax; 0x452b8a: jne 0x452b90; 0x452b8c: xor eax,eax; 0x452b8e: jmp; 0x452b90: mov eax,1
      // 0x452b95: mov ecx, edi (ecx = s1)
      grid[0x6d] = eax & 0xff;                                      // 0x452b97: mov byte [ecx + 0x6d], al
      eax = var_10;                                               // 0x452b9a: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452b9d: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x452ba4: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x452ba7: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452bae: push dword [ebp-0x84]; 0x452bb4: mov ecx,esi; 0x452bb6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452bbb: test eax,eax; 0x452bbd: je 0x452be2
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452bbf: push dword [ebp-0x84]; 0x452bc5: mov ecx,esi; 0x452bc7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452bcc: push eax; 0x452bcd..0x452bd1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452bd4: mov ecx,eax; 0x452bd6..0x452bd8: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452bde: test eax,eax; 0x452be0: jne 0x452be6; 0x452be2: xor eax,eax; 0x452be4: jmp; 0x452be6: mov eax,1
      // 0x452beb: mov ecx, edi (ecx = s1)
      grid[0x80] = eax & 0xff;                                      // 0x452bed: mov byte [ecx + 0x80], al
      eax = var_10;                                               // 0x452bf3: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452bf6: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x452bfd: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x452c00: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452c07: push dword [ebp-0x84]; 0x452c0d: mov ecx,esi; 0x452c0f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452c14: test eax,eax; 0x452c16: je 0x452c3b
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452c18: push dword [ebp-0x84]; 0x452c1e: mov ecx,esi; 0x452c20: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452c25: push eax; 0x452c26..0x452c2a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452c2d: mov ecx,eax; 0x452c2f..0x452c31: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452c37: test eax,eax; 0x452c39: jne 0x452c3f; 0x452c3b: xor eax,eax; 0x452c3d: jmp; 0x452c3f: mov eax,1
      // 0x452c44: mov ecx, edi (ecx = s1)
      grid[0x93] = eax & 0xff;                                      // 0x452c46: mov byte [ecx + 0x93], al
      eax = var_10;                                               // 0x452c4c: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452c4f: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x452c56: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x452c59: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452c60: push dword [ebp-0x84]; 0x452c66: mov ecx,esi; 0x452c68: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452c6d: test eax,eax; 0x452c6f: je 0x452c94
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452c71: push dword [ebp-0x84]; 0x452c77: mov ecx,esi; 0x452c79: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452c7e: push eax; 0x452c7f..0x452c83: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452c86: mov ecx,eax; 0x452c88..0x452c8a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452c90: test eax,eax; 0x452c92: jne 0x452c98; 0x452c94: xor eax,eax; 0x452c96: jmp; 0x452c98: mov eax,1
      // 0x452c9d: mov ecx, edi (ecx = s1)
      grid[0xa6] = eax & 0xff;                                      // 0x452c9f: mov byte [ecx + 0xa6], al
      eax = var_10;                                               // 0x452ca5: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452ca8: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x452caf: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x452cb3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452cba: push dword [ebp-0x84]; 0x452cc0: mov ecx,esi; 0x452cc2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452cc7: test eax,eax; 0x452cc9: je 0x452cee
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452ccb: push dword [ebp-0x84]; 0x452cd1: mov ecx,esi; 0x452cd3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452cd8: push eax; 0x452cd9..0x452cdd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452ce0: mov ecx,eax; 0x452ce2..0x452ce4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452cea: test eax,eax; 0x452cec: jne 0x452cf2; 0x452cee: xor eax,eax; 0x452cf0: jmp; 0x452cf2: mov eax,1
      // 0x452cf7: mov ecx, edi (ecx = s1)
      grid[0xb9] = eax & 0xff;                                      // 0x452cf9: mov byte [ecx + 0xb9], al
      eax = var_10;                                               // 0x452cff: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452d02: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x452d09: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x452d0c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452d13: push dword [ebp-0x84]; 0x452d19: mov ecx,esi; 0x452d1b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452d20: test eax,eax; 0x452d22: je 0x452d47
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452d24: push dword [ebp-0x84]; 0x452d2a: mov ecx,esi; 0x452d2c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452d31: push eax; 0x452d32..0x452d36: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452d39: mov ecx,eax; 0x452d3b..0x452d3d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452d43: test eax,eax; 0x452d45: jne 0x452d4b; 0x452d47: xor eax,eax; 0x452d49: jmp; 0x452d4b: mov eax,1
      // 0x452d50: mov ecx, edi (ecx = s1)
      grid[0xcc] = eax & 0xff;                                      // 0x452d52: mov byte [ecx + 0xcc], al
      eax = var_10;                                               // 0x452d58: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452d5b: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x452d62: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x452d65: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452d6c: push dword [ebp-0x84]; 0x452d72: mov ecx,esi; 0x452d74: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452d79: test eax,eax; 0x452d7b: je 0x452da0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452d7d: push dword [ebp-0x84]; 0x452d83: mov ecx,esi; 0x452d85: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452d8a: push eax; 0x452d8b..0x452d8f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452d92: mov ecx,eax; 0x452d94..0x452d96: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452d9c: test eax,eax; 0x452d9e: jne 0x452da4; 0x452da0: xor eax,eax; 0x452da2: jmp; 0x452da4: mov eax,1
      // 0x452da9: mov ecx, edi (ecx = s1)
      grid[0xdf] = eax & 0xff;                                      // 0x452dab: mov byte [ecx + 0xdf], al
      eax = var_10;                                               // 0x452db1: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452db4: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x452dbb: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x452dbe: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452dc5: push dword [ebp-0x84]; 0x452dcb: mov ecx,esi; 0x452dcd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452dd2: test eax,eax; 0x452dd4: je 0x452df9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452dd6: push dword [ebp-0x84]; 0x452ddc: mov ecx,esi; 0x452dde: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452de3: push eax; 0x452de4..0x452de8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452deb: mov ecx,eax; 0x452ded..0x452def: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452df5: test eax,eax; 0x452df7: jne 0x452dfd; 0x452df9: xor eax,eax; 0x452dfb: jmp; 0x452dfd: mov eax,1
      // 0x452e02: mov ecx, edi (ecx = s1)
      grid[0xf2] = eax & 0xff;                                      // 0x452e04: mov byte [ecx + 0xf2], al
      eax = var_10;                                               // 0x452e0a: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452e0d: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x452e14: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x452e17: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452e1e: push dword [ebp-0x84]; 0x452e24: mov ecx,esi; 0x452e26: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452e2b: test eax,eax; 0x452e2d: je 0x452e52
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452e2f: push dword [ebp-0x84]; 0x452e35: mov ecx,esi; 0x452e37: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452e3c: push eax; 0x452e3d..0x452e41: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452e44: mov ecx,eax; 0x452e46..0x452e48: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452e4e: test eax,eax; 0x452e50: jne 0x452e56; 0x452e52: xor eax,eax; 0x452e54: jmp; 0x452e56: mov eax,1
      // 0x452e5b: mov ecx, edi (ecx = s1)
      grid[0x105] = eax & 0xff;                                     // 0x452e5d: mov byte [ecx + 0x105], al
      eax = var_10;                                               // 0x452e63: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452e66: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x452e6d: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x452e70: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452e77: push dword [ebp-0x84]; 0x452e7d: mov ecx,esi; 0x452e7f: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452e84: test eax,eax; 0x452e86: je 0x452eab
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452e88: push dword [ebp-0x84]; 0x452e8e: mov ecx,esi; 0x452e90: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452e95: push eax; 0x452e96..0x452e9a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452e9d: mov ecx,eax; 0x452e9f..0x452ea1: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452ea7: test eax,eax; 0x452ea9: jne 0x452eaf; 0x452eab: xor eax,eax; 0x452ead: jmp; 0x452eaf: mov eax,1
      // 0x452eb4: mov ecx, edi (ecx = s1)
      grid[0x118] = eax & 0xff;                                     // 0x452eb6: mov byte [ecx + 0x118], al
      eax = var_10;                                               // 0x452ebc: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452ebf: mov word [ebp-0x84], ax
      edx = var_48;                                               // 0x452ec6: mov edx, dword [ebp-0x48]
      var_82 = edx;                                               // 0x452ec9: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452ed0: push dword [ebp-0x84]; 0x452ed6: mov ecx,esi; 0x452ed8: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452edd: test eax,eax; 0x452edf: je 0x452f04
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452ee1: push dword [ebp-0x84]; 0x452ee7: mov ecx,esi; 0x452ee9: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452eee: push eax; 0x452eef..0x452ef3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452ef6: mov ecx,eax; 0x452ef8..0x452efa: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452f00: test eax,eax; 0x452f02: jne 0x452f08; 0x452f04: xor eax,eax; 0x452f06: jmp; 0x452f08: mov eax,1
      // 0x452f0d: mov ecx, edi (ecx = s1)
      grid[0x12b] = eax & 0xff;                                     // 0x452f0f: mov byte [ecx + 0x12b], al
      eax = var_10;                                               // 0x452f15: mov eax, dword [ebp-0x10]
      var_84 = eax;                                               // 0x452f18: mov word [ebp-0x84], ax
      eax = var_3c;                                               // 0x452f1f: mov eax, dword [ebp-0x3c]
      var_82 = eax;                                               // 0x452f22: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452f29: push dword [ebp-0x84]; 0x452f2f: mov ecx,esi; 0x452f31: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452f36: test eax,eax; 0x452f38: je 0x452f5d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452f3a: push dword [ebp-0x84]; 0x452f40: mov ecx,esi; 0x452f42: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452f47: push eax; 0x452f48..0x452f4c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452f4f: mov ecx,eax; 0x452f51..0x452f53: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452f59: test eax,eax; 0x452f5b: jne 0x452f61; 0x452f5d: xor eax,eax; 0x452f5f: jmp; 0x452f61: mov eax,1
      // 0x452f66: mov ecx, edi (ecx = s1)
      grid[0x13e] = eax & 0xff;                                     // 0x452f68: mov byte [ecx + 0x13e], al
      grid[0x151] = 0;                                              // 0x452f6e: mov byte [ecx + 0x151], 0x0
      grid[0x164] = 0;                                              // 0x452f75: mov byte [ecx + 0x164], 0x0
      grid[0xf] = 0;                                                // 0x452f7c: mov byte [ecx + 0xf], 0x0
      grid[0x22] = 0;                                               // 0x452f80: mov byte [ecx + 0x22], 0x0
      grid[0x35] = 0;                                               // 0x452f84: mov byte [ecx + 0x35], 0x0
      eax = (lo16u(packedCenter) + 0x6) & 0xffff;                           // 0x452f88: mov ax, word [ebp+0x10]; 0x452f8c: add ax, 0x6
      var_84 = eax;                                               // 0x452f90: mov word [ebp-0x84], ax
      edx = var_4c;                                               // 0x452f97: mov edx, dword [ebp-0x4c]
      var_82 = edx;                                               // 0x452f9a: mov word [ebp-0x82], dx
      var_c = eax;                                                // 0x452fa9: mov dword [ebp-0xc], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452fa1: push dword [ebp-0x84]; 0x452fa7: mov ecx,esi; 0x452fac: call 0x43bfb0
      if (eax !== 0) {                                            // 0x452fb1: test eax,eax; 0x452fb3: je 0x452fd8
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x452fb5: push dword [ebp-0x84]; 0x452fbb: mov ecx,esi; 0x452fbd: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x452fc2: push eax; 0x452fc3..0x452fc7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x452fca: mov ecx,eax; 0x452fcc..0x452fce: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x452fd4: test eax,eax; 0x452fd6: jne 0x452fdc; 0x452fd8: xor eax,eax; 0x452fda: jmp; 0x452fdc: mov eax,1
      // 0x452fe1: mov ecx, edi (ecx = s1)
      grid[0x48] = eax & 0xff;                                      // 0x452fe3: mov byte [ecx + 0x48], al
      eax = var_c;                                                // 0x452fe6: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x452fe9: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x452ff0: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x452ff3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x452ffa: push dword [ebp-0x84]; 0x453000: mov ecx,esi; 0x453002: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453007: test eax,eax; 0x453009: je 0x45302e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45300b: push dword [ebp-0x84]; 0x453011: mov ecx,esi; 0x453013: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453018: push eax; 0x453019..0x45301d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453020: mov ecx,eax; 0x453022..0x453024: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45302a: test eax,eax; 0x45302c: jne 0x453032; 0x45302e: xor eax,eax; 0x453030: jmp; 0x453032: mov eax,1
      // 0x453037: mov ecx, edi (ecx = s1)
      grid[0x5b] = eax & 0xff;                                      // 0x453039: mov byte [ecx + 0x5b], al
      eax = var_c;                                                // 0x45303c: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x45303f: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x453046: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45304d: push dword [ebp-0x84]; 0x453053: mov ecx,esi; 0x453055: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45305a: test eax,eax; 0x45305c: je 0x453081
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45305e: push dword [ebp-0x84]; 0x453064: mov ecx,esi; 0x453066: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45306b: push eax; 0x45306c..0x453070: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453073: mov ecx,eax; 0x453075..0x453077: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45307d: test eax,eax; 0x45307f: jne 0x453085; 0x453081: xor eax,eax; 0x453083: jmp; 0x453085: mov eax,1
      // 0x45308a: mov ecx, edi (ecx = s1)
      grid[0x6e] = eax & 0xff;                                      // 0x45308c: mov byte [ecx + 0x6e], al
      eax = var_c;                                                // 0x45308f: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x453092: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x453099: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x45309c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4530a3: push dword [ebp-0x84]; 0x4530a9: mov ecx,esi; 0x4530ab: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4530b0: test eax,eax; 0x4530b2: je 0x4530d7
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4530b4: push dword [ebp-0x84]; 0x4530ba: mov ecx,esi; 0x4530bc: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4530c1: push eax; 0x4530c2..0x4530c6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4530c9: mov ecx,eax; 0x4530cb..0x4530cd: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4530d3: test eax,eax; 0x4530d5: jne 0x4530db; 0x4530d7: xor eax,eax; 0x4530d9: jmp; 0x4530db: mov eax,1
      // 0x4530e0: mov ecx, edi (ecx = s1)
      grid[0x81] = eax & 0xff;                                      // 0x4530e2: mov byte [ecx + 0x81], al
      eax = var_c;                                                // 0x4530e8: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x4530eb: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x4530f2: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x4530f5: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4530fc: push dword [ebp-0x84]; 0x453102: mov ecx,esi; 0x453104: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453109: test eax,eax; 0x45310b: je 0x453130
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45310d: push dword [ebp-0x84]; 0x453113: mov ecx,esi; 0x453115: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45311a: push eax; 0x45311b..0x45311f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453122: mov ecx,eax; 0x453124..0x453126: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45312c: test eax,eax; 0x45312e: jne 0x453134; 0x453130: xor eax,eax; 0x453132: jmp; 0x453134: mov eax,1
      // 0x453139: mov ecx, edi (ecx = s1)
      grid[0x94] = eax & 0xff;                                      // 0x45313b: mov byte [ecx + 0x94], al
      eax = var_c;                                                // 0x453141: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x453144: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x45314b: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x45314e: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453155: push dword [ebp-0x84]; 0x45315b: mov ecx,esi; 0x45315d: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453162: test eax,eax; 0x453164: je 0x453189
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453166: push dword [ebp-0x84]; 0x45316c: mov ecx,esi; 0x45316e: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453173: push eax; 0x453174..0x453178: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45317b: mov ecx,eax; 0x45317d..0x45317f: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453185: test eax,eax; 0x453187: jne 0x45318d; 0x453189: xor eax,eax; 0x45318b: jmp; 0x45318d: mov eax,1
      // 0x453192: mov ecx, edi (ecx = s1)
      grid[0xa7] = eax & 0xff;                                      // 0x453194: mov byte [ecx + 0xa7], al
      eax = var_c;                                                // 0x45319a: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x45319d: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x4531a4: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x4531a8: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4531af: push dword [ebp-0x84]; 0x4531b5: mov ecx,esi; 0x4531b7: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4531bc: test eax,eax; 0x4531be: je 0x4531e3
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4531c0: push dword [ebp-0x84]; 0x4531c6: mov ecx,esi; 0x4531c8: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4531cd: push eax; 0x4531ce..0x4531d2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4531d5: mov ecx,eax; 0x4531d7..0x4531d9: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4531df: test eax,eax; 0x4531e1: jne 0x4531e7; 0x4531e3: xor eax,eax; 0x4531e5: jmp; 0x4531e7: mov eax,1
      // 0x4531ec: mov ecx, edi (ecx = s1)
      grid[0xba] = eax & 0xff;                                      // 0x4531ee: mov byte [ecx + 0xba], al
      eax = var_c;                                                // 0x4531f4: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x4531f7: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x4531fe: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x453201: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453208: push dword [ebp-0x84]; 0x45320e: mov ecx,esi; 0x453210: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453215: test eax,eax; 0x453217: je 0x45323c
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453219: push dword [ebp-0x84]; 0x45321f: mov ecx,esi; 0x453221: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453226: push eax; 0x453227..0x45322b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45322e: mov ecx,eax; 0x453230..0x453232: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453238: test eax,eax; 0x45323a: jne 0x453240; 0x45323c: xor eax,eax; 0x45323e: jmp; 0x453240: mov eax,1
      // 0x453245: mov ecx, edi (ecx = s1)
      grid[0xcd] = eax & 0xff;                                      // 0x453247: mov byte [ecx + 0xcd], al
      eax = var_c;                                                // 0x45324d: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x453250: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x453257: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x45325a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453261: push dword [ebp-0x84]; 0x453267: mov ecx,esi; 0x453269: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45326e: test eax,eax; 0x453270: je 0x453295
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453272: push dword [ebp-0x84]; 0x453278: mov ecx,esi; 0x45327a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45327f: push eax; 0x453280..0x453284: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453287: mov ecx,eax; 0x453289..0x45328b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453291: test eax,eax; 0x453293: jne 0x453299; 0x453295: xor eax,eax; 0x453297: jmp; 0x453299: mov eax,1
      // 0x45329e: mov ecx, edi (ecx = s1)
      grid[0xe0] = eax & 0xff;                                      // 0x4532a0: mov byte [ecx + 0xe0], al
      eax = var_c;                                                // 0x4532a6: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x4532a9: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x4532b0: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x4532b3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4532ba: push dword [ebp-0x84]; 0x4532c0: mov ecx,esi; 0x4532c2: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4532c7: test eax,eax; 0x4532c9: je 0x4532ee
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4532cb: push dword [ebp-0x84]; 0x4532d1: mov ecx,esi; 0x4532d3: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4532d8: push eax; 0x4532d9..0x4532dd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4532e0: mov ecx,eax; 0x4532e2..0x4532e4: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4532ea: test eax,eax; 0x4532ec: jne 0x4532f2; 0x4532ee: xor eax,eax; 0x4532f0: jmp; 0x4532f2: mov eax,1
      // 0x4532f7: mov ecx, edi (ecx = s1)
      grid[0xf3] = eax & 0xff;                                      // 0x4532f9: mov byte [ecx + 0xf3], al
      eax = var_c;                                                // 0x4532ff: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x453302: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x453309: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x45330c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453313: push dword [ebp-0x84]; 0x453319: mov ecx,esi; 0x45331b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453320: test eax,eax; 0x453322: je 0x453347
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453324: push dword [ebp-0x84]; 0x45332a: mov ecx,esi; 0x45332c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453331: push eax; 0x453332..0x453336: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453339: mov ecx,eax; 0x45333b..0x45333d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453343: test eax,eax; 0x453345: jne 0x45334b; 0x453347: xor eax,eax; 0x453349: jmp; 0x45334b: mov eax,1
      // 0x453350: mov ecx, edi (ecx = s1)
      grid[0x106] = eax & 0xff;                                     // 0x453352: mov byte [ecx + 0x106], al
      eax = var_c;                                                // 0x453358: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x45335b: mov word [ebp-0x84], ax
      edx = var_54;                                               // 0x453362: mov edx, dword [ebp-0x54]
      var_82 = edx;                                               // 0x453365: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45336c: push dword [ebp-0x84]; 0x453372: mov ecx,esi; 0x453374: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453379: test eax,eax; 0x45337b: je 0x4533a0
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45337d: push dword [ebp-0x84]; 0x453383: mov ecx,esi; 0x453385: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45338a: push eax; 0x45338b..0x45338f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453392: mov ecx,eax; 0x453394..0x453396: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45339c: test eax,eax; 0x45339e: jne 0x4533a4; 0x4533a0: xor eax,eax; 0x4533a2: jmp; 0x4533a4: mov eax,1
      // 0x4533a9: mov ecx, edi (ecx = s1)
      grid[0x119] = eax & 0xff;                                     // 0x4533ab: mov byte [ecx + 0x119], al
      eax = var_c;                                                // 0x4533b1: mov eax, dword [ebp-0xc]
      var_84 = eax;                                               // 0x4533b4: mov word [ebp-0x84], ax
      eax = var_48;                                               // 0x4533bb: mov eax, dword [ebp-0x48]
      var_82 = eax;                                               // 0x4533be: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4533c5: push dword [ebp-0x84]; 0x4533cb: mov ecx,esi; 0x4533cd: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4533d2: test eax,eax; 0x4533d4: je 0x4533f9
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4533d6: push dword [ebp-0x84]; 0x4533dc: mov ecx,esi; 0x4533de: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4533e3: push eax; 0x4533e4..0x4533e8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4533eb: mov ecx,eax; 0x4533ed..0x4533ef: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4533f5: test eax,eax; 0x4533f7: jne 0x4533fd; 0x4533f9: xor eax,eax; 0x4533fb: jmp; 0x4533fd: mov eax,1
      // 0x453402: mov ecx, edi (ecx = s1)
      grid[0x12c] = eax & 0xff;                                     // 0x453404: mov byte [ecx + 0x12c], al
      grid[0x13f] = 0;                                              // 0x45340a: mov byte [ecx + 0x13f], 0x0
      grid[0x152] = 0;                                              // 0x453411: mov byte [ecx + 0x152], 0x0
      grid[0x165] = 0;                                              // 0x453418: mov byte [ecx + 0x165], 0x0
      grid[0x10] = 0;                                               // 0x45341f: mov byte [ecx + 0x10], 0x0
      grid[0x23] = 0;                                               // 0x453423: mov byte [ecx + 0x23], 0x0
      grid[0x36] = 0;                                               // 0x453427: mov byte [ecx + 0x36], 0x0
      grid[0x49] = 0;                                               // 0x45342b: mov byte [ecx + 0x49], 0x0
      eax = (lo16u(packedCenter) + 0x7) & 0xffff;                           // 0x45342f: mov ax, word [ebp+0x10]; 0x453433: add ax, 0x7
      var_84 = eax;                                               // 0x453437: mov word [ebp-0x84], ax
      edx = var_58;                                               // 0x45343e: mov edx, dword [ebp-0x58]
      var_82 = edx;                                               // 0x453441: mov word [ebp-0x82], dx
      var_8 = eax;                                                // 0x453450: mov dword [ebp-0x8], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453448: push dword [ebp-0x84]; 0x45344e: mov ecx,esi; 0x453453: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453458: test eax,eax; 0x45345a: je 0x45347f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45345c: push dword [ebp-0x84]; 0x453462: mov ecx,esi; 0x453464: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453469: push eax; 0x45346a..0x45346e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453471: mov ecx,eax; 0x453473..0x453475: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45347b: test eax,eax; 0x45347d: jne 0x453483; 0x45347f: xor eax,eax; 0x453481: jmp; 0x453483: mov eax,1
      // 0x453488: mov ecx, edi (ecx = s1)
      grid[0x5c] = eax & 0xff;                                      // 0x45348a: mov byte [ecx + 0x5c], al
      eax = var_8;                                                // 0x45348d: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x453490: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x453497: mov word [ebp-0x82], bx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45349e: push dword [ebp-0x84]; 0x4534a4: mov ecx,esi; 0x4534a6: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4534ab: test eax,eax; 0x4534ad: je 0x4534d2
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4534af: push dword [ebp-0x84]; 0x4534b5: mov ecx,esi; 0x4534b7: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4534bc: push eax; 0x4534bd..0x4534c1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4534c4: mov ecx,eax; 0x4534c6..0x4534c8: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4534ce: test eax,eax; 0x4534d0: jne 0x4534d6; 0x4534d2: xor eax,eax; 0x4534d4: jmp; 0x4534d6: mov eax,1
      // 0x4534db: mov ecx, edi (ecx = s1)
      grid[0x6f] = eax & 0xff;                                      // 0x4534dd: mov byte [ecx + 0x6f], al
      eax = var_8;                                                // 0x4534e0: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x4534e3: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x4534ea: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x4534ed: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4534f4: push dword [ebp-0x84]; 0x4534fa: mov ecx,esi; 0x4534fc: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453501: test eax,eax; 0x453503: je 0x453528
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453505: push dword [ebp-0x84]; 0x45350b: mov ecx,esi; 0x45350d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453512: push eax; 0x453513..0x453517: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45351a: mov ecx,eax; 0x45351c..0x45351e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453524: test eax,eax; 0x453526: jne 0x45352c; 0x453528: xor eax,eax; 0x45352a: jmp; 0x45352c: mov eax,1
      // 0x453531: mov ecx, edi (ecx = s1)
      grid[0x82] = eax & 0xff;                                      // 0x453533: mov byte [ecx + 0x82], al
      eax = var_8;                                                // 0x453539: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x45353c: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x453543: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x453546: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45354d: push dword [ebp-0x84]; 0x453553: mov ecx,esi; 0x453555: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45355a: test eax,eax; 0x45355c: je 0x453581
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45355e: push dword [ebp-0x84]; 0x453564: mov ecx,esi; 0x453566: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45356b: push eax; 0x45356c..0x453570: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453573: mov ecx,eax; 0x453575..0x453577: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45357d: test eax,eax; 0x45357f: jne 0x453585; 0x453581: xor eax,eax; 0x453583: jmp; 0x453585: mov eax,1
      // 0x45358a: mov ecx, edi (ecx = s1)
      grid[0x95] = eax & 0xff;                                      // 0x45358c: mov byte [ecx + 0x95], al
      eax = var_8;                                                // 0x453592: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x453595: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x45359c: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x45359f: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4535a6: push dword [ebp-0x84]; 0x4535ac: mov ecx,esi; 0x4535ae: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4535b3: test eax,eax; 0x4535b5: je 0x4535da
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4535b7: push dword [ebp-0x84]; 0x4535bd: mov ecx,esi; 0x4535bf: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4535c4: push eax; 0x4535c5..0x4535c9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4535cc: mov ecx,eax; 0x4535ce..0x4535d0: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4535d6: test eax,eax; 0x4535d8: jne 0x4535de; 0x4535da: xor eax,eax; 0x4535dc: jmp; 0x4535de: mov eax,1
      // 0x4535e3: mov ecx, edi (ecx = s1)
      grid[0xa8] = eax & 0xff;                                      // 0x4535e5: mov byte [ecx + 0xa8], al
      eax = var_8;                                                // 0x4535eb: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x4535ee: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x4535f5: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x4535f9: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453600: push dword [ebp-0x84]; 0x453606: mov ecx,esi; 0x453608: call 0x43bfb0
      if (eax !== 0) {                                            // 0x45360d: test eax,eax; 0x45360f: je 0x453634
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453611: push dword [ebp-0x84]; 0x453617: mov ecx,esi; 0x453619: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x45361e: push eax; 0x45361f..0x453623: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453626: mov ecx,eax; 0x453628..0x45362a: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453630: test eax,eax; 0x453632: jne 0x453638; 0x453634: xor eax,eax; 0x453636: jmp; 0x453638: mov eax,1
      // 0x45363d: mov ecx, edi (ecx = s1)
      grid[0xbb] = eax & 0xff;                                      // 0x45363f: mov byte [ecx + 0xbb], al
      eax = var_8;                                                // 0x453645: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x453648: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x45364f: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x453652: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453659: push dword [ebp-0x84]; 0x45365f: mov ecx,esi; 0x453661: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453666: test eax,eax; 0x453668: je 0x45368d
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45366a: push dword [ebp-0x84]; 0x453670: mov ecx,esi; 0x453672: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453677: push eax; 0x453678..0x45367c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45367f: mov ecx,eax; 0x453681..0x453683: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453689: test eax,eax; 0x45368b: jne 0x453691; 0x45368d: xor eax,eax; 0x45368f: jmp; 0x453691: mov eax,1
      // 0x453696: mov ecx, edi (ecx = s1)
      grid[0xce] = eax & 0xff;                                      // 0x453698: mov byte [ecx + 0xce], al
      eax = var_8;                                                // 0x45369e: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x4536a1: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x4536a8: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x4536ab: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4536b2: push dword [ebp-0x84]; 0x4536b8: mov ecx,esi; 0x4536ba: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4536bf: test eax,eax; 0x4536c1: je 0x4536e6
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4536c3: push dword [ebp-0x84]; 0x4536c9: mov ecx,esi; 0x4536cb: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4536d0: push eax; 0x4536d1..0x4536d5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4536d8: mov ecx,eax; 0x4536da..0x4536dc: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4536e2: test eax,eax; 0x4536e4: jne 0x4536ea; 0x4536e6: xor eax,eax; 0x4536e8: jmp; 0x4536ea: mov eax,1
      // 0x4536ef: mov ecx, edi (ecx = s1)
      grid[0xe1] = eax & 0xff;                                      // 0x4536f1: mov byte [ecx + 0xe1], al
      eax = var_8;                                                // 0x4536f7: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x4536fa: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x453701: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x453704: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x45370b: push dword [ebp-0x84]; 0x453711: mov ecx,esi; 0x453713: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453718: test eax,eax; 0x45371a: je 0x45373f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45371c: push dword [ebp-0x84]; 0x453722: mov ecx,esi; 0x453724: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453729: push eax; 0x45372a..0x45372e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453731: mov ecx,eax; 0x453733..0x453735: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45373b: test eax,eax; 0x45373d: jne 0x453743; 0x45373f: xor eax,eax; 0x453741: jmp; 0x453743: mov eax,1
      // 0x453748: mov ecx, edi (ecx = s1)
      grid[0xf4] = eax & 0xff;                                      // 0x45374a: mov byte [ecx + 0xf4], al
      eax = var_8;                                                // 0x453750: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x453753: mov word [ebp-0x84], ax
      edx = var_60;                                               // 0x45375a: mov edx, dword [ebp-0x60]
      var_82 = edx;                                               // 0x45375d: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453764: push dword [ebp-0x84]; 0x45376a: mov ecx,esi; 0x45376c: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453771: test eax,eax; 0x453773: je 0x453798
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453775: push dword [ebp-0x84]; 0x45377b: mov ecx,esi; 0x45377d: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453782: push eax; 0x453783..0x453787: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x45378a: mov ecx,eax; 0x45378c..0x45378e: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453794: test eax,eax; 0x453796: jne 0x45379c; 0x453798: xor eax,eax; 0x45379a: jmp; 0x45379c: mov eax,1
      // 0x4537a1: mov ecx, edi (ecx = s1)
      grid[0x107] = eax & 0xff;                                     // 0x4537a3: mov byte [ecx + 0x107], al
      eax = var_8;                                                // 0x4537a9: mov eax, dword [ebp-0x8]
      var_84 = eax;                                               // 0x4537ac: mov word [ebp-0x84], ax
      eax = var_54;                                               // 0x4537b3: mov eax, dword [ebp-0x54]
      var_82 = eax;                                               // 0x4537b6: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4537bd: push dword [ebp-0x84]; 0x4537c3: mov ecx,esi; 0x4537c5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4537ca: test eax,eax; 0x4537cc: je 0x4537f1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4537ce: push dword [ebp-0x84]; 0x4537d4: mov ecx,esi; 0x4537d6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4537db: push eax; 0x4537dc..0x4537e0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4537e3: mov ecx,eax; 0x4537e5..0x4537e7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4537ed: test eax,eax; 0x4537ef: jne 0x4537f5; 0x4537f1: xor eax,eax; 0x4537f3: jmp; 0x4537f5: mov eax,1
      // 0x4537fa: mov ecx, edi (ecx = s1)
      grid[0x11a] = eax & 0xff;                                     // 0x4537fc: mov byte [ecx + 0x11a], al
      grid[0x12d] = 0;                                              // 0x453802: mov byte [ecx + 0x12d], 0x0
      grid[0x140] = 0;                                              // 0x453809: mov byte [ecx + 0x140], 0x0
      grid[0x153] = 0;                                              // 0x453810: mov byte [ecx + 0x153], 0x0
      grid[0x166] = 0;                                              // 0x453817: mov byte [ecx + 0x166], 0x0
      grid[0x11] = 0;                                               // 0x45381e: mov byte [ecx + 0x11], 0x0
      grid[0x24] = 0;                                               // 0x453822: mov byte [ecx + 0x24], 0x0
      grid[0x37] = 0;                                               // 0x453826: mov byte [ecx + 0x37], 0x0
      grid[0x4a] = 0;                                               // 0x45382a: mov byte [ecx + 0x4a], 0x0
      grid[0x5d] = 0;                                               // 0x45382e: mov byte [ecx + 0x5d], 0x0
      eax = (lo16u(packedCenter) + 0x8) & 0xffff;                           // 0x453832: mov ax, word [ebp+0x10]; 0x453836: add ax, 0x8
      var_84 = eax;                                               // 0x45383a: mov word [ebp-0x84], ax
      var_82 = ebx;                                               // 0x453841: mov word [ebp-0x82], bx
      var_4 = eax;                                                // 0x453850: mov dword [ebp-0x4], eax (between the push and the call; only the low 16 bits are ever read back)
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453848: push dword [ebp-0x84]; 0x45384e: mov ecx,esi; 0x453853: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453858: test eax,eax; 0x45385a: je 0x45387f
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45385c: push dword [ebp-0x84]; 0x453862: mov ecx,esi; 0x453864: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453869: push eax; 0x45386a..0x45386e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453871: mov ecx,eax; 0x453873..0x453875: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45387b: test eax,eax; 0x45387d: jne 0x453883; 0x45387f: xor eax,eax; 0x453881: jmp; 0x453883: mov eax,1
      // 0x453888: mov ecx, edi (ecx = s1)
      grid[0x70] = eax & 0xff;                                      // 0x45388a: mov byte [ecx + 0x70], al
      eax = var_4;                                                // 0x45388d: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x453890: mov word [ebp-0x84], ax
      edx = var_78;                                               // 0x453897: mov edx, dword [ebp-0x78]
      var_82 = edx;                                               // 0x45389a: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4538a1: push dword [ebp-0x84]; 0x4538a7: mov ecx,esi; 0x4538a9: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4538ae: test eax,eax; 0x4538b0: je 0x4538d5
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4538b2: push dword [ebp-0x84]; 0x4538b8: mov ecx,esi; 0x4538ba: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4538bf: push eax; 0x4538c0..0x4538c4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4538c7: mov ecx,eax; 0x4538c9..0x4538cb: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4538d1: test eax,eax; 0x4538d3: jne 0x4538d9; 0x4538d5: xor eax,eax; 0x4538d7: jmp; 0x4538d9: mov eax,1
      // 0x4538de: mov ecx, edi (ecx = s1)
      grid[0x83] = eax & 0xff;                                      // 0x4538e0: mov byte [ecx + 0x83], al
      eax = var_4;                                                // 0x4538e6: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x4538e9: mov word [ebp-0x84], ax
      edx = var_74;                                               // 0x4538f0: mov edx, dword [ebp-0x74]
      var_82 = edx;                                               // 0x4538f3: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4538fa: push dword [ebp-0x84]; 0x453900: mov ecx,esi; 0x453902: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453907: test eax,eax; 0x453909: je 0x45392e
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x45390b: push dword [ebp-0x84]; 0x453911: mov ecx,esi; 0x453913: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453918: push eax; 0x453919..0x45391d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453920: mov ecx,eax; 0x453922..0x453924: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x45392a: test eax,eax; 0x45392c: jne 0x453932; 0x45392e: xor eax,eax; 0x453930: jmp; 0x453932: mov eax,1
      // 0x453937: mov ecx, edi (ecx = s1)
      grid[0x96] = eax & 0xff;                                      // 0x453939: mov byte [ecx + 0x96], al
      eax = var_4;                                                // 0x45393f: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x453942: mov word [ebp-0x84], ax
      edx = var_70;                                               // 0x453949: mov edx, dword [ebp-0x70]
      var_82 = edx;                                               // 0x45394c: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453953: push dword [ebp-0x84]; 0x453959: mov ecx,esi; 0x45395b: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453960: test eax,eax; 0x453962: je 0x453987
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453964: push dword [ebp-0x84]; 0x45396a: mov ecx,esi; 0x45396c: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453971: push eax; 0x453972..0x453976: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453979: mov ecx,eax; 0x45397b..0x45397d: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453983: test eax,eax; 0x453985: jne 0x45398b; 0x453987: xor eax,eax; 0x453989: jmp; 0x45398b: mov eax,1
      // 0x453990: mov ecx, edi (ecx = s1)
      grid[0xa9] = eax & 0xff;                                      // 0x453992: mov byte [ecx + 0xa9], al
      eax = var_4;                                                // 0x453998: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x45399b: mov word [ebp-0x84], ax
      edx = hi16u(packedCenter);                                            // 0x4539a2: mov dx, word [ebp+0x12]
      var_82 = edx;                                               // 0x4539a6: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x4539ad: push dword [ebp-0x84]; 0x4539b3: mov ecx,esi; 0x4539b5: call 0x43bfb0
      if (eax !== 0) {                                            // 0x4539ba: test eax,eax; 0x4539bc: je 0x4539e1
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x4539be: push dword [ebp-0x84]; 0x4539c4: mov ecx,esi; 0x4539c6: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x4539cb: push eax; 0x4539cc..0x4539d0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x4539d3: mov ecx,eax; 0x4539d5..0x4539d7: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x4539dd: test eax,eax; 0x4539df: jne 0x4539e5; 0x4539e1: xor eax,eax; 0x4539e3: jmp; 0x4539e5: mov eax,1
      // 0x4539ea: mov ecx, edi (ecx = s1)
      grid[0xbc] = eax & 0xff;                                      // 0x4539ec: mov byte [ecx + 0xbc], al
      eax = var_4;                                                // 0x4539f2: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x4539f5: mov word [ebp-0x84], ax
      edx = var_6c;                                               // 0x4539fc: mov edx, dword [ebp-0x6c]
      var_82 = edx;                                               // 0x4539ff: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453a06: push dword [ebp-0x84]; 0x453a0c: mov ecx,esi; 0x453a0e: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453a13: test eax,eax; 0x453a15: je 0x453a3a
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453a17: push dword [ebp-0x84]; 0x453a1d: mov ecx,esi; 0x453a1f: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453a24: push eax; 0x453a25..0x453a29: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453a2c: mov ecx,eax; 0x453a2e..0x453a30: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453a36: test eax,eax; 0x453a38: jne 0x453a3e; 0x453a3a: xor eax,eax; 0x453a3c: jmp; 0x453a3e: mov eax,1
      // 0x453a43: mov ecx, edi (ecx = s1)
      grid[0xcf] = eax & 0xff;                                      // 0x453a45: mov byte [ecx + 0xcf], al
      eax = var_4;                                                // 0x453a4b: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x453a4e: mov word [ebp-0x84], ax
      edx = var_68;                                               // 0x453a55: mov edx, dword [ebp-0x68]
      var_82 = edx;                                               // 0x453a58: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453a5f: push dword [ebp-0x84]; 0x453a65: mov ecx,esi; 0x453a67: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453a6c: test eax,eax; 0x453a6e: je 0x453a93
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453a70: push dword [ebp-0x84]; 0x453a76: mov ecx,esi; 0x453a78: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453a7d: push eax; 0x453a7e..0x453a82: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453a85: mov ecx,eax; 0x453a87..0x453a89: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453a8f: test eax,eax; 0x453a91: jne 0x453a97; 0x453a93: xor eax,eax; 0x453a95: jmp; 0x453a97: mov eax,1
      // 0x453a9c: mov ecx, edi (ecx = s1)
      grid[0xe2] = eax & 0xff;                                      // 0x453a9e: mov byte [ecx + 0xe2], al
      eax = var_4;                                                // 0x453aa4: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x453aa7: mov word [ebp-0x84], ax
      edx = var_64;                                               // 0x453aae: mov edx, dword [ebp-0x64]
      var_82 = edx;                                               // 0x453ab1: mov word [ebp-0x82], dx
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453ab8: push dword [ebp-0x84]; 0x453abe: mov ecx,esi; 0x453ac0: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453ac5: test eax,eax; 0x453ac7: je 0x453aec
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453ac9: push dword [ebp-0x84]; 0x453acf: mov ecx,esi; 0x453ad1: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453ad6: push eax; 0x453ad7..0x453adb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453ade: mov ecx,eax; 0x453ae0..0x453ae2: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453ae8: test eax,eax; 0x453aea: jne 0x453af0; 0x453aec: xor eax,eax; 0x453aee: jmp; 0x453af0: mov eax,1
      // 0x453af5: mov ecx, edi (ecx = s1)
      grid[0xf5] = eax & 0xff;                                      // 0x453af7: mov byte [ecx + 0xf5], al
      eax = var_4;                                                // 0x453afd: mov eax, dword [ebp-0x4]
      var_84 = eax;                                               // 0x453b00: mov word [ebp-0x84], ax
      eax = var_60;                                               // 0x453b07: mov eax, dword [ebp-0x60]
      var_82 = eax;                                               // 0x453b0a: mov word [ebp-0x82], ax
      eax = this.isCellInMapBounds(pack16(var_84, var_82));               // 0x453b11: push dword [ebp-0x84]; 0x453b17: mov ecx,esi; 0x453b19: call 0x43bfb0
      if (eax !== 0) {                                            // 0x453b1e: test eax,eax; 0x453b20: je 0x453b45
        eax = this.getCellObjectId(pack16(var_84, var_82));             // 0x453b22: push dword [ebp-0x84]; 0x453b28: mov ecx,esi; 0x453b2a: call 0x43ab00
        obj = this.getObjectById(eax);                            // 0x453b2f: push eax; 0x453b30..0x453b34: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
        eax = obj.isSeeThrough();                             // 0x453b37: mov ecx,eax; 0x453b39..0x453b3b: call [vtbl+0x168]
      }
      eax = eax !== 0 ? 1 : 0;                                    // 0x453b41: test eax,eax; 0x453b43: jne 0x453b49; 0x453b45: xor eax,eax; 0x453b47: jmp; 0x453b49: mov eax,1
      // 0x453b4e: mov ecx, edi (ecx = s1)
      grid[0x108] = eax & 0xff;                                     // 0x453b50: mov byte [ecx + 0x108], al
      grid[0x11b] = 0;                                              // 0x453b56: mov byte [ecx + 0x11b], 0x0
      grid[0x12e] = 0;                                              // 0x453b5d: mov byte [ecx + 0x12e], 0x0
      grid[0x141] = 0;                                              // 0x453b64: mov byte [ecx + 0x141], 0x0
      grid[0x154] = 0;                                              // 0x453b6b: mov byte [ecx + 0x154], 0x0
      grid[0x167] = 0;                                              // 0x453b72: mov byte [ecx + 0x167], 0x0
      grid[0x12] = 0;                                               // 0x453b79: mov byte [ecx + 0x12], 0x0
      grid[0x25] = 0;                                               // 0x453b7d: mov byte [ecx + 0x25], 0x0
      grid[0x38] = 0;                                               // 0x453b81: mov byte [ecx + 0x38], 0x0
      grid[0x4b] = 0;                                               // 0x453b85: mov byte [ecx + 0x4b], 0x0
      grid[0x5e] = 0;                                               // 0x453b89: mov byte [ecx + 0x5e], 0x0
      grid[0x71] = 0;                                               // 0x453b8d: mov byte [ecx + 0x71], 0x0
      grid[0x84] = 0;                                               // 0x453b91: mov byte [ecx + 0x84], 0x0
      grid[0x97] = 0;                                               // 0x453b98: mov byte [ecx + 0x97], 0x0
      grid[0xaa] = 0;                                               // 0x453b9f: mov byte [ecx + 0xaa], 0x0
      grid[0xbd] = 0;                                               // 0x453ba6: mov byte [ecx + 0xbd], 0x0
      grid[0xd0] = 0;                                               // 0x453bad: mov byte [ecx + 0xd0], 0x0
      grid[0xe3] = 0;                                               // 0x453bb4: mov byte [ecx + 0xe3], 0x0
      grid[0xf6] = 0;                                               // 0x453bbb: mov byte [ecx + 0xf6], 0x0
      grid[0x109] = 0;                                              // 0x453bc2: mov byte [ecx + 0x109], 0x0
      grid[0x11c] = 0;                                              // 0x453bc9: mov byte [ecx + 0x11c], 0x0
      grid[0x12f] = 0;                                              // 0x453bd0: mov byte [ecx + 0x12f], 0x0
      grid[0x142] = 0;                                              // 0x453bd7: mov byte [ecx + 0x142], 0x0
      grid[0x155] = 0;                                              // 0x453bde: mov byte [ecx + 0x155], 0x0
      grid[0x168] = 0;                                              // 0x453be5: mov byte [ecx + 0x168], 0x0
      return eax;                                                 // 0x453bf0: pop edi/esi/ebx; leave; ret (eax = flag of the last test, stored at s1[0x108])
    }

    // Port of sub_4565be — PseudoC-result/sub_4565be.c; ghidra fcn.004565be.c; disasm 0x4565be..0x456d97
    // cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14 covers this call's 3 slots + the next call's 2).
    // s0 = CWorld* (esi, 0x4565c5), s1 = byte grid (edi, 0x4565c8), s2 = packed (x = [ebp+0x10], y = [ebp+0x12]).
    // Fully unrolled in the original: 25 cell probes (x-2..x+2 by y-2..y+2) + 24 constant-zero border cells
    // = 49 bytes (7x7, stride 7). Returns eax = the result of the last probe (0x456d70), unchanged by the
    // trailing zero stores (0x456d73..0x456d8f store the immediate 0x0, not al).
    /** Unrolled 7x7 visibility shape probe (radius 3) of see-through cells around the centre. */
    computeVisibilityShapeRadius3(grid: any, packedCenter: any): any {
        // 0x4565be: enter 0x24, 0; push ebx/esi/edi; 0x4565c5: esi = s0; 0x4565c8: edi = s1
        let eax: any = 0, ax: any = 0, bx: any = 0, dx: any = 0;
        let var_24: any = 0, var_22: any = 0;                   // [ebp-0x24] lo / [ebp-0x22] hi (packed coordinate slot)
        let var_20: any = 0, var_18: any = 0, var_14: any = 0, var_10: any = 0, var_c: any = 0, var_8: any = 0, var_4: any = 0; // dword locals [ebp-N] (low word only)
        eax = 0;                                  // 0x4565cb: xor eax, eax
        grid[0x0] = eax;                          // 0x4565cd..0x4565cf: mov ecx, edi; mov byte [ecx+0x0], al
        grid[0x7] = eax;                          // 0x4565d1: mov byte [ecx+0x7], al
        grid[0xe] = eax;                          // 0x4565d4: mov byte [ecx+0xe], al
        grid[0x15] = eax;                         // 0x4565d7: mov byte [ecx+0x15], al
        grid[0x1c] = eax;                         // 0x4565da: mov byte [ecx+0x1c], al
        grid[0x23] = eax;                         // 0x4565dd: mov byte [ecx+0x23], al
        grid[0x2a] = eax;                         // 0x4565e0: mov byte [ecx+0x2a], al
        grid[0x1] = eax;                          // 0x4565e3: mov byte [ecx+0x1], al
        dx = lo16s(packedCenter);                         // 0x4565e6: mov dx, word [ebp+0x10]
        dx = lo16s(dx + -2);                    // 0x4565ea: add dx, -0x2
        var_24 = dx;                            // 0x4565ee: mov word ptr [ebp - 0x24], dx
        bx = hi16s(packedCenter);                         // 0x4565f2: mov bx, word [ebp+0x12]
        bx = lo16s(bx + -2);                    // 0x4565f6: add bx, -0x2
        var_22 = bx;                            // 0x4565fa: mov word ptr [ebp - 0x22], bx
        var_20 = dx;                            // 0x456603: mov dword ptr [ebp - 0x20], edx (only the low word is ever read back)
        // 0x4565fe..0x456633: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x8] = eax;                          // 0x456638..0x45663a: mov ecx, edi; mov byte [ecx+0x8], al
        ax = var_20;                            // 0x45663d: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_24 = ax;                            // 0x456640: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x456644: mov dx, word [ebp+0x12]
        dx = lo16s(dx + -1);                    // 0x456648: dec dx
        var_22 = dx;                            // 0x45664a: mov word ptr [ebp - 0x22], dx
        var_18 = dx;                            // 0x456653: mov dword ptr [ebp - 0x18], edx (only the low word is ever read back)
        // 0x45664e..0x456683: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0xf] = eax;                          // 0x456688..0x45668a: mov ecx, edi; mov byte [ecx+0xf], al
        ax = var_20;                            // 0x45668d: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_24 = ax;                            // 0x456690: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x456694: mov dx, word [ebp+0x12]
        var_22 = dx;                            // 0x456698: mov word ptr [ebp - 0x22], dx
        // 0x45669c..0x4566ce: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x16] = eax;                         // 0x4566d3..0x4566d5: mov ecx, edi; mov byte [ecx+0x16], al
        ax = var_20;                            // 0x4566d8: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_24 = ax;                            // 0x4566db: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x4566df: mov dx, word [ebp+0x12]
        dx = lo16s(dx + 1);                     // 0x4566e3: inc dx
        var_22 = dx;                            // 0x4566e5: mov word ptr [ebp - 0x22], dx
        var_14 = dx;                            // 0x4566ee: mov dword ptr [ebp - 0x14], edx (only the low word is ever read back)
        // 0x4566e9..0x45671e: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x1d] = eax;                         // 0x456723..0x456725: mov ecx, edi; mov byte [ecx+0x1d], al
        ax = var_20;                            // 0x456728: mov eax, dword ptr [ebp - 0x20] (low word used)
        var_24 = ax;                            // 0x45672b: mov word ptr [ebp - 0x24], ax
        ax = hi16s(packedCenter);                         // 0x45672f: mov ax, word [ebp+0x12]
        ax = lo16s(ax + 2);                     // 0x456733: add ax, 0x2
        var_22 = ax;                            // 0x456737: mov word ptr [ebp - 0x22], ax
        var_10 = ax;                            // 0x456740: mov dword ptr [ebp - 0x10], eax (only the low word is ever read back)
        // 0x45673b..0x456770: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x24] = eax;                         // 0x456775..0x456777: mov ecx, edi; mov byte [ecx+0x24], al
        grid[0x2b] = 0;                           // 0x45677a: mov byte [ecx+0x2b], 0x0
        grid[0x2] = 0;                            // 0x45677e: mov byte [ecx+0x2], 0x0
        ax = lo16s(packedCenter);                         // 0x456782: mov ax, word [ebp+0x10]
        ax = lo16s(ax + -1);                    // 0x456786: dec ax
        var_24 = ax;                            // 0x456788: mov word ptr [ebp - 0x24], ax
        var_22 = bx;                            // 0x45678c: mov word ptr [ebp - 0x22], bx
        var_c = ax;                             // 0x456795: mov dword ptr [ebp - 0xc], eax (only the low word is ever read back)
        // 0x456790..0x4567c5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x9] = eax;                          // 0x4567ca..0x4567cc: mov ecx, edi; mov byte [ecx+0x9], al
        ax = var_c;                             // 0x4567cf: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_24 = ax;                            // 0x4567d2: mov word ptr [ebp - 0x24], ax
        dx = var_18;                            // 0x4567d6: mov edx, dword ptr [ebp - 0x18] (low word used)
        var_22 = dx;                            // 0x4567d9: mov word ptr [ebp - 0x22], dx
        // 0x4567dd..0x45680f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x10] = eax;                         // 0x456814..0x456816: mov ecx, edi; mov byte [ecx+0x10], al
        ax = var_c;                             // 0x456819: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_24 = ax;                            // 0x45681c: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x456820: mov dx, word [ebp+0x12]
        var_22 = dx;                            // 0x456824: mov word ptr [ebp - 0x22], dx
        // 0x456828..0x45685a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x17] = eax;                         // 0x45685f..0x456861: mov ecx, edi; mov byte [ecx+0x17], al
        ax = var_c;                             // 0x456864: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_24 = ax;                            // 0x456867: mov word ptr [ebp - 0x24], ax
        dx = var_14;                            // 0x45686b: mov edx, dword ptr [ebp - 0x14] (low word used)
        var_22 = dx;                            // 0x45686e: mov word ptr [ebp - 0x22], dx
        // 0x456872..0x4568a4: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x1e] = eax;                         // 0x4568a9..0x4568ab: mov ecx, edi; mov byte [ecx+0x1e], al
        ax = var_c;                             // 0x4568ae: mov eax, dword ptr [ebp - 0xc] (low word used)
        var_24 = ax;                            // 0x4568b1: mov word ptr [ebp - 0x24], ax
        ax = var_10;                            // 0x4568b5: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_22 = ax;                            // 0x4568b8: mov word ptr [ebp - 0x22], ax
        // 0x4568bc..0x4568ee: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x25] = eax;                         // 0x4568f3..0x4568f5: mov ecx, edi; mov byte [ecx+0x25], al
        grid[0x2c] = 0;                           // 0x4568f8: mov byte [ecx+0x2c], 0x0
        grid[0x3] = 0;                            // 0x4568fc: mov byte [ecx+0x3], 0x0
        ax = lo16s(packedCenter);                         // 0x456900: mov ax, word [ebp+0x10]
        var_24 = ax;                            // 0x456904: mov word ptr [ebp - 0x24], ax
        var_22 = bx;                            // 0x456908: mov word ptr [ebp - 0x22], bx
        // 0x45690c..0x45693e: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0xa] = eax;                          // 0x456943..0x456945: mov ecx, edi; mov byte [ecx+0xa], al
        ax = lo16s(packedCenter);                         // 0x456948: mov ax, word [ebp+0x10]
        var_24 = ax;                            // 0x45694c: mov word ptr [ebp - 0x24], ax
        dx = var_18;                            // 0x456950: mov edx, dword ptr [ebp - 0x18] (low word used)
        var_22 = dx;                            // 0x456953: mov word ptr [ebp - 0x22], dx
        // 0x456957..0x456989: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x11] = eax;                         // 0x45698e..0x456990: mov ecx, edi; mov byte [ecx+0x11], al
        ax = lo16s(packedCenter);                         // 0x456993: mov ax, word [ebp+0x10]
        var_24 = ax;                            // 0x456997: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x45699b: mov dx, word [ebp+0x12]
        var_22 = dx;                            // 0x45699f: mov word ptr [ebp - 0x22], dx
        // 0x4569a3..0x4569d5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x18] = eax;                         // 0x4569da..0x4569dc: mov ecx, edi; mov byte [ecx+0x18], al
        ax = lo16s(packedCenter);                         // 0x4569df: mov ax, word [ebp+0x10]
        var_24 = ax;                            // 0x4569e3: mov word ptr [ebp - 0x24], ax
        dx = var_14;                            // 0x4569e7: mov edx, dword ptr [ebp - 0x14] (low word used)
        var_22 = dx;                            // 0x4569ea: mov word ptr [ebp - 0x22], dx
        // 0x4569ee..0x456a20: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x1f] = eax;                         // 0x456a25..0x456a27: mov ecx, edi; mov byte [ecx+0x1f], al
        ax = lo16s(packedCenter);                         // 0x456a2a: mov ax, word [ebp+0x10]
        var_24 = ax;                            // 0x456a2e: mov word ptr [ebp - 0x24], ax
        dx = var_10;                            // 0x456a32: mov edx, dword ptr [ebp - 0x10] (low word used)
        var_22 = dx;                            // 0x456a35: mov word ptr [ebp - 0x22], dx
        // 0x456a39..0x456a6b: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x26] = eax;                         // 0x456a70..0x456a72: mov ecx, edi; mov byte [ecx+0x26], al
        grid[0x2d] = 0;                           // 0x456a75: mov byte [ecx+0x2d], 0x0
        grid[0x4] = 0;                            // 0x456a79: mov byte [ecx+0x4], 0x0
        ax = lo16s(packedCenter);                         // 0x456a7d: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 1);                     // 0x456a81: inc ax
        var_24 = ax;                            // 0x456a83: mov word ptr [ebp - 0x24], ax
        var_22 = bx;                            // 0x456a87: mov word ptr [ebp - 0x22], bx
        var_8 = ax;                             // 0x456a90: mov dword ptr [ebp - 0x8], eax (only the low word is ever read back)
        // 0x456a8b..0x456ac0: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0xb] = eax;                          // 0x456ac5..0x456ac7: mov ecx, edi; mov byte [ecx+0xb], al
        ax = var_8;                             // 0x456aca: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_24 = ax;                            // 0x456acd: mov word ptr [ebp - 0x24], ax
        dx = var_18;                            // 0x456ad1: mov edx, dword ptr [ebp - 0x18] (low word used)
        var_22 = dx;                            // 0x456ad4: mov word ptr [ebp - 0x22], dx
        // 0x456ad8..0x456b0a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x12] = eax;                         // 0x456b0f..0x456b11: mov ecx, edi; mov byte [ecx+0x12], al
        ax = var_8;                             // 0x456b14: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_24 = ax;                            // 0x456b17: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x456b1b: mov dx, word [ebp+0x12]
        var_22 = dx;                            // 0x456b1f: mov word ptr [ebp - 0x22], dx
        // 0x456b23..0x456b55: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x19] = eax;                         // 0x456b5a..0x456b5c: mov ecx, edi; mov byte [ecx+0x19], al
        ax = var_8;                             // 0x456b5f: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_24 = ax;                            // 0x456b62: mov word ptr [ebp - 0x24], ax
        dx = var_14;                            // 0x456b66: mov edx, dword ptr [ebp - 0x14] (low word used)
        var_22 = dx;                            // 0x456b69: mov word ptr [ebp - 0x22], dx
        // 0x456b6d..0x456b9f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x20] = eax;                         // 0x456ba4..0x456ba6: mov ecx, edi; mov byte [ecx+0x20], al
        ax = var_8;                             // 0x456ba9: mov eax, dword ptr [ebp - 0x8] (low word used)
        var_24 = ax;                            // 0x456bac: mov word ptr [ebp - 0x24], ax
        ax = var_10;                            // 0x456bb0: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_22 = ax;                            // 0x456bb3: mov word ptr [ebp - 0x22], ax
        // 0x456bb7..0x456be9: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x27] = eax;                         // 0x456bee..0x456bf0: mov ecx, edi; mov byte [ecx+0x27], al
        grid[0x2e] = 0;                           // 0x456bf3: mov byte [ecx+0x2e], 0x0
        grid[0x5] = 0;                            // 0x456bf7: mov byte [ecx+0x5], 0x0
        ax = lo16s(packedCenter);                         // 0x456bfb: mov ax, word [ebp+0x10]
        ax = lo16s(ax + 2);                     // 0x456bff: add ax, 0x2
        var_24 = ax;                            // 0x456c03: mov word ptr [ebp - 0x24], ax
        var_22 = bx;                            // 0x456c07: mov word ptr [ebp - 0x22], bx
        var_4 = ax;                             // 0x456c10: mov dword ptr [ebp - 0x4], eax (only the low word is ever read back)
        // 0x456c0b..0x456c40: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0xc] = eax;                          // 0x456c45..0x456c47: mov ecx, edi; mov byte [ecx+0xc], al
        ax = var_4;                             // 0x456c4a: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_24 = ax;                            // 0x456c4d: mov word ptr [ebp - 0x24], ax
        dx = var_18;                            // 0x456c51: mov edx, dword ptr [ebp - 0x18] (low word used)
        var_22 = dx;                            // 0x456c54: mov word ptr [ebp - 0x22], dx
        // 0x456c58..0x456c8a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x13] = eax;                         // 0x456c8f..0x456c91: mov ecx, edi; mov byte [ecx+0x13], al
        ax = var_4;                             // 0x456c94: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_24 = ax;                            // 0x456c97: mov word ptr [ebp - 0x24], ax
        dx = hi16s(packedCenter);                         // 0x456c9b: mov dx, word [ebp+0x12]
        var_22 = dx;                            // 0x456c9f: mov word ptr [ebp - 0x22], dx
        // 0x456ca3..0x456cd5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x1a] = eax;                         // 0x456cda..0x456cdc: mov ecx, edi; mov byte [ecx+0x1a], al
        ax = var_4;                             // 0x456cdf: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_24 = ax;                            // 0x456ce2: mov word ptr [ebp - 0x24], ax
        dx = var_14;                            // 0x456ce6: mov edx, dword ptr [ebp - 0x14] (low word used)
        var_22 = dx;                            // 0x456ce9: mov word ptr [ebp - 0x22], dx
        // 0x456ced..0x456d1f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x21] = eax;                         // 0x456d24..0x456d26: mov ecx, edi; mov byte [ecx+0x21], al
        ax = var_4;                             // 0x456d29: mov eax, dword ptr [ebp - 0x4] (low word used)
        var_24 = ax;                            // 0x456d2c: mov word ptr [ebp - 0x24], ax
        ax = var_10;                            // 0x456d30: mov eax, dword ptr [ebp - 0x10] (low word used)
        var_22 = ax;                            // 0x456d33: mov word ptr [ebp - 0x22], ax
        // 0x456d37..0x456d69: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
        eax = cellTest_4565be(this, pack16(var_24, var_22));
        grid[0x28] = eax;                         // 0x456d6e..0x456d70: mov ecx, edi; mov byte [ecx+0x28], al
        grid[0x2f] = 0;                           // 0x456d73: mov byte [ecx+0x2f], 0x0
        grid[0x6] = 0;                            // 0x456d77: mov byte [ecx+0x6], 0x0
        grid[0xd] = 0;                            // 0x456d7b: mov byte [ecx+0xd], 0x0
        grid[0x14] = 0;                           // 0x456d7f: mov byte [ecx+0x14], 0x0
        grid[0x1b] = 0;                           // 0x456d83: mov byte [ecx+0x1b], 0x0
        grid[0x22] = 0;                           // 0x456d87: mov byte [ecx+0x22], 0x0
        grid[0x29] = 0;                           // 0x456d8b: mov byte [ecx+0x29], 0x0
        grid[0x30] = 0;                           // 0x456d8f: mov byte [ecx+0x30], 0x0
        // 0x456d93: pop edi/esi/ebx; leave; ret
        return eax;                                   // eax = last probe result (0/1)
    }

    // Port of sub_456f8c — PseudoC-result/sub_456f8c.c; ghidra fcn.00456f8c.c; disasm 0x456f8c
    /** Unrolled 9x9 visibility shape probe (radius 4) of see-through cells around the centre. */
    computeVisibilityShapeRadius4(grid: any, packedCenter: any): any {
      // 0x456f96: mov edi, [ebp+0xc] (edi = s1)
      const x = lo16s(packedCenter); // word [ebp+0x10]
      const y = hi16s(packedCenter); // word [ebp+0x12]
      let var_34: any = 0; // dword [ebp-0x34]; both words are written before its first use
      let eax: any;
      let obj: any;
      eax = 0; // 0x456f99: xor eax, eax
      grid[0x0] = eax; // 0x456f9d: mov byte ptr [edi + 0x0], al
      grid[0x9] = eax; // 0x456f9f: mov byte ptr [edi + 0x9], al
      grid[0x12] = eax; // 0x456fa2: mov byte ptr [edi + 0x12], al
      grid[0x1b] = eax; // 0x456fa5: mov byte ptr [edi + 0x1b], al
      grid[0x24] = eax; // 0x456fa8: mov byte ptr [edi + 0x24], al
      grid[0x2d] = eax; // 0x456fab: mov byte ptr [edi + 0x2d], al
      grid[0x36] = eax; // 0x456fae: mov byte ptr [edi + 0x36], al
      grid[0x3f] = eax; // 0x456fb1: mov byte ptr [edi + 0x3f], al
      grid[0x48] = eax; // 0x456fb4: mov byte ptr [edi + 0x48], al
      grid[0x1] = eax; // 0x456fb7: mov byte ptr [edi + 0x1], al
      grid[0xa] = eax; // 0x456fba: mov byte ptr [edi + 0xa], al
      var_34 = pack16(x - 3, y - 2); // 0x456fc5: word [ebp-0x34] = x - 3; 0x456fd1: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x456fd5..0x456fdd: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x456fe2: test eax, eax; je 0x457006
        eax = this.getCellObjectId(var_34); // 0x456fe6..0x456feb: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x456ff0..0x456ff5: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x456ff8..0x456ffc: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457002..0x45700a: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457006: xor eax, eax
      }
      grid[0x13] = eax; // 0x457011: mov byte ptr [edi + 0x13], al
      var_34 = pack16(x - 3, y - 1); // 0x457017: word [ebp-0x34] = x - 3; 0x457021: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x457025..0x45702d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457032: test eax, eax; je 0x457056
        eax = this.getCellObjectId(var_34); // 0x457036..0x45703b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457040..0x457045: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457048..0x45704c: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457052..0x45705a: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457056: xor eax, eax
      }
      grid[0x1c] = eax; // 0x457061: mov byte ptr [edi + 0x1c], al
      var_34 = pack16(x - 3, y); // 0x457067: word [ebp-0x34] = x - 3; 0x45706f: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457073..0x457078: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45707d: test eax, eax; je 0x4570a1
        eax = this.getCellObjectId(var_34); // 0x457081..0x457086: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45708b..0x457090: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457093..0x457097: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45709d..0x4570a5: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4570a1: xor eax, eax
      }
      grid[0x25] = eax; // 0x4570ac: mov byte ptr [edi + 0x25], al
      var_34 = pack16(x - 3, y + 1); // 0x4570b2: word [ebp-0x34] = x - 3; 0x4570bc: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x4570c0..0x4570c8: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4570cd: test eax, eax; je 0x4570f1
        eax = this.getCellObjectId(var_34); // 0x4570d1..0x4570d6: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4570db..0x4570e0: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4570e3..0x4570e7: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4570ed..0x4570f5: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4570f1: xor eax, eax
      }
      grid[0x2e] = eax; // 0x4570fc: mov byte ptr [edi + 0x2e], al
      var_34 = pack16(x - 3, y + 2); // 0x457102: word [ebp-0x34] = x - 3; 0x45710e: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x457112..0x45711a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45711f: test eax, eax; je 0x457143
        eax = this.getCellObjectId(var_34); // 0x457123..0x457128: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45712d..0x457132: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457135..0x457139: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45713f..0x457147: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457143: xor eax, eax
      }
      grid[0x37] = eax; // 0x45714e: mov byte ptr [edi + 0x37], al
      grid[0x40] = 0; // 0x457151: mov byte ptr [edi + 0x40], 0x0
      grid[0x49] = 0; // 0x457155: mov byte ptr [edi + 0x49], 0x0
      grid[0x2] = 0; // 0x457159: mov byte ptr [edi + 0x2], 0x0
      var_34 = pack16(x - 2, y - 3); // 0x457165: word [ebp-0x34] = x - 2; 0x457171: word [ebp-0x32] = y - 3
      eax = this.isCellInMapBounds(var_34); // 0x457175..0x457180: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457185: test eax, eax; je 0x4571a9
        eax = this.getCellObjectId(var_34); // 0x457189..0x45718e: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457193..0x457198: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45719b..0x45719f: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4571a5..0x4571ad: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4571a9: xor eax, eax
      }
      grid[0xb] = eax; // 0x4571b4: mov byte ptr [edi + 0xb], al
      var_34 = pack16(x - 2, y - 2); // 0x4571ba: word [ebp-0x34] = x - 2; 0x4571be: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x4571c2..0x4571c7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4571cc: test eax, eax; je 0x4571f0
        eax = this.getCellObjectId(var_34); // 0x4571d0..0x4571d5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4571da..0x4571df: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4571e2..0x4571e6: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4571ec..0x4571f4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4571f0: xor eax, eax
      }
      grid[0x14] = eax; // 0x4571fb: mov byte ptr [edi + 0x14], al
      var_34 = pack16(x - 2, y - 1); // 0x457201: word [ebp-0x34] = x - 2; 0x457208: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x45720c..0x457211: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457216: test eax, eax; je 0x45723a
        eax = this.getCellObjectId(var_34); // 0x45721a..0x45721f: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457224..0x457229: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45722c..0x457230: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457236..0x45723e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45723a: xor eax, eax
      }
      grid[0x1d] = eax; // 0x457245: mov byte ptr [edi + 0x1d], al
      var_34 = pack16(x - 2, y); // 0x45724b: word [ebp-0x34] = x - 2; 0x457253: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457257..0x45725c: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457261: test eax, eax; je 0x457285
        eax = this.getCellObjectId(var_34); // 0x457265..0x45726a: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45726f..0x457274: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457277..0x45727b: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457281..0x457289: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457285: xor eax, eax
      }
      grid[0x26] = eax; // 0x457290: mov byte ptr [edi + 0x26], al
      var_34 = pack16(x - 2, y + 1); // 0x457296: word [ebp-0x34] = x - 2; 0x45729d: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x4572a1..0x4572a6: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4572ab: test eax, eax; je 0x4572cf
        eax = this.getCellObjectId(var_34); // 0x4572af..0x4572b4: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4572b9..0x4572be: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4572c1..0x4572c5: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4572cb..0x4572d3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4572cf: xor eax, eax
      }
      grid[0x2f] = eax; // 0x4572da: mov byte ptr [edi + 0x2f], al
      var_34 = pack16(x - 2, y + 2); // 0x4572e0: word [ebp-0x34] = x - 2; 0x4572e7: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x4572eb..0x4572f0: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4572f5: test eax, eax; je 0x457319
        eax = this.getCellObjectId(var_34); // 0x4572f9..0x4572fe: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457303..0x457308: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45730b..0x45730f: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457315..0x45731d: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457319: xor eax, eax
      }
      grid[0x38] = eax; // 0x457324: mov byte ptr [edi + 0x38], al
      var_34 = pack16(x - 2, y + 3); // 0x45732a: word [ebp-0x34] = x - 2; 0x457336: word [ebp-0x32] = y + 3
      eax = this.isCellInMapBounds(var_34); // 0x45733a..0x457342: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457347: test eax, eax; je 0x45736b
        eax = this.getCellObjectId(var_34); // 0x45734b..0x457350: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457355..0x45735a: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45735d..0x457361: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457367..0x45736f: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45736b: xor eax, eax
      }
      grid[0x41] = eax; // 0x457376: mov byte ptr [edi + 0x41], al
      grid[0x4a] = 0; // 0x457379: mov byte ptr [edi + 0x4a], 0x0
      grid[0x3] = 0; // 0x45737d: mov byte ptr [edi + 0x3], 0x0
      var_34 = pack16(x - 1, y - 3); // 0x457387: word [ebp-0x34] = x - 1; 0x45738e: word [ebp-0x32] = y - 3
      eax = this.isCellInMapBounds(var_34); // 0x457392..0x45739a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45739f: test eax, eax; je 0x4573c3
        eax = this.getCellObjectId(var_34); // 0x4573a3..0x4573a8: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4573ad..0x4573b2: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4573b5..0x4573b9: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4573bf..0x4573c7: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4573c3: xor eax, eax
      }
      grid[0xc] = eax; // 0x4573ce: mov byte ptr [edi + 0xc], al
      var_34 = pack16(x - 1, y - 2); // 0x4573d4: word [ebp-0x34] = x - 1; 0x4573d8: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x4573dc..0x4573e1: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4573e6: test eax, eax; je 0x45740a
        eax = this.getCellObjectId(var_34); // 0x4573ea..0x4573ef: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4573f4..0x4573f9: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4573fc..0x457400: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457406..0x45740e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45740a: xor eax, eax
      }
      grid[0x15] = eax; // 0x457415: mov byte ptr [edi + 0x15], al
      var_34 = pack16(x - 1, y - 1); // 0x45741b: word [ebp-0x34] = x - 1; 0x457422: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x457426..0x45742b: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457430: test eax, eax; je 0x457454
        eax = this.getCellObjectId(var_34); // 0x457434..0x457439: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45743e..0x457443: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457446..0x45744a: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457450..0x457458: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457454: xor eax, eax
      }
      grid[0x1e] = eax; // 0x45745f: mov byte ptr [edi + 0x1e], al
      var_34 = pack16(x - 1, y); // 0x457465: word [ebp-0x34] = x - 1; 0x45746d: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457471..0x457476: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45747b: test eax, eax; je 0x45749f
        eax = this.getCellObjectId(var_34); // 0x45747f..0x457484: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457489..0x45748e: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457491..0x457495: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45749b..0x4574a3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45749f: xor eax, eax
      }
      grid[0x27] = eax; // 0x4574aa: mov byte ptr [edi + 0x27], al
      var_34 = pack16(x - 1, y + 1); // 0x4574b0: word [ebp-0x34] = x - 1; 0x4574b7: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x4574bb..0x4574c0: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4574c5: test eax, eax; je 0x4574e9
        eax = this.getCellObjectId(var_34); // 0x4574c9..0x4574ce: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4574d3..0x4574d8: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4574db..0x4574df: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4574e5..0x4574ed: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4574e9: xor eax, eax
      }
      grid[0x30] = eax; // 0x4574f4: mov byte ptr [edi + 0x30], al
      var_34 = pack16(x - 1, y + 2); // 0x4574fa: word [ebp-0x34] = x - 1; 0x457501: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x457505..0x45750a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45750f: test eax, eax; je 0x457533
        eax = this.getCellObjectId(var_34); // 0x457513..0x457518: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45751d..0x457522: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457525..0x457529: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45752f..0x457537: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457533: xor eax, eax
      }
      grid[0x39] = eax; // 0x45753e: mov byte ptr [edi + 0x39], al
      var_34 = pack16(x - 1, y + 3); // 0x457544: word [ebp-0x34] = x - 1; 0x45754b: word [ebp-0x32] = y + 3
      eax = this.isCellInMapBounds(var_34); // 0x45754f..0x457554: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457559: test eax, eax; je 0x45757d
        eax = this.getCellObjectId(var_34); // 0x45755d..0x457562: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457567..0x45756c: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45756f..0x457573: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457579..0x457581: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45757d: xor eax, eax
      }
      grid[0x42] = eax; // 0x457588: mov byte ptr [edi + 0x42], al
      grid[0x4b] = 0; // 0x45758b: mov byte ptr [edi + 0x4b], 0x0
      grid[0x4] = 0; // 0x45758f: mov byte ptr [edi + 0x4], 0x0
      var_34 = pack16(x, y - 3); // 0x457597: word [ebp-0x34] = x; 0x45759e: word [ebp-0x32] = y - 3
      eax = this.isCellInMapBounds(var_34); // 0x4575a2..0x4575a7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4575ac: test eax, eax; je 0x4575d0
        eax = this.getCellObjectId(var_34); // 0x4575b0..0x4575b5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4575ba..0x4575bf: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4575c2..0x4575c6: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4575cc..0x4575d4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4575d0: xor eax, eax
      }
      grid[0xd] = eax; // 0x4575db: mov byte ptr [edi + 0xd], al
      var_34 = pack16(x, y - 2); // 0x4575e2: word [ebp-0x34] = x; 0x4575e6: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x4575ea..0x4575ef: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4575f4: test eax, eax; je 0x457618
        eax = this.getCellObjectId(var_34); // 0x4575f8..0x4575fd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457602..0x457607: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45760a..0x45760e: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457614..0x45761c: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457618: xor eax, eax
      }
      grid[0x16] = eax; // 0x457623: mov byte ptr [edi + 0x16], al
      var_34 = pack16(x, y - 1); // 0x45762a: word [ebp-0x34] = x; 0x457631: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x457635..0x45763a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45763f: test eax, eax; je 0x457663
        eax = this.getCellObjectId(var_34); // 0x457643..0x457648: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45764d..0x457652: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457655..0x457659: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45765f..0x457667: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457663: xor eax, eax
      }
      grid[0x1f] = eax; // 0x45766e: mov byte ptr [edi + 0x1f], al
      var_34 = pack16(x, y); // 0x457675: word [ebp-0x34] = x; 0x45767d: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457681..0x457686: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45768b: test eax, eax; je 0x4576af
        eax = this.getCellObjectId(var_34); // 0x45768f..0x457694: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457699..0x45769e: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4576a1..0x4576a5: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4576ab..0x4576b3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4576af: xor eax, eax
      }
      grid[0x28] = eax; // 0x4576ba: mov byte ptr [edi + 0x28], al
      var_34 = pack16(x, y + 1); // 0x4576c1: word [ebp-0x34] = x; 0x4576c8: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x4576cc..0x4576d1: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4576d6: test eax, eax; je 0x4576fa
        eax = this.getCellObjectId(var_34); // 0x4576da..0x4576df: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4576e4..0x4576e9: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4576ec..0x4576f0: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4576f6..0x4576fe: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4576fa: xor eax, eax
      }
      grid[0x31] = eax; // 0x457705: mov byte ptr [edi + 0x31], al
      var_34 = pack16(x, y + 2); // 0x45770c: word [ebp-0x34] = x; 0x457713: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x457717..0x45771c: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457721: test eax, eax; je 0x457745
        eax = this.getCellObjectId(var_34); // 0x457725..0x45772a: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45772f..0x457734: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457737..0x45773b: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457741..0x457749: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457745: xor eax, eax
      }
      grid[0x3a] = eax; // 0x457750: mov byte ptr [edi + 0x3a], al
      var_34 = pack16(x, y + 3); // 0x457757: word [ebp-0x34] = x; 0x45775e: word [ebp-0x32] = y + 3
      eax = this.isCellInMapBounds(var_34); // 0x457762..0x457767: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45776c: test eax, eax; je 0x457790
        eax = this.getCellObjectId(var_34); // 0x457770..0x457775: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45777a..0x45777f: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457782..0x457786: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45778c..0x457794: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457790: xor eax, eax
      }
      grid[0x43] = eax; // 0x45779b: mov byte ptr [edi + 0x43], al
      grid[0x4c] = 0; // 0x45779e: mov byte ptr [edi + 0x4c], 0x0
      grid[0x5] = 0; // 0x4577a2: mov byte ptr [edi + 0x5], 0x0
      var_34 = pack16(x + 1, y - 3); // 0x4577ac: word [ebp-0x34] = x + 1; 0x4577b3: word [ebp-0x32] = y - 3
      eax = this.isCellInMapBounds(var_34); // 0x4577b7..0x4577bf: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4577c4: test eax, eax; je 0x4577e8
        eax = this.getCellObjectId(var_34); // 0x4577c8..0x4577cd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4577d2..0x4577d7: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4577da..0x4577de: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4577e4..0x4577ec: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4577e8: xor eax, eax
      }
      grid[0xe] = eax; // 0x4577f3: mov byte ptr [edi + 0xe], al
      var_34 = pack16(x + 1, y - 2); // 0x4577f9: word [ebp-0x34] = x + 1; 0x4577fd: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x457801..0x457806: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45780b: test eax, eax; je 0x45782f
        eax = this.getCellObjectId(var_34); // 0x45780f..0x457814: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457819..0x45781e: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457821..0x457825: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45782b..0x457833: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45782f: xor eax, eax
      }
      grid[0x17] = eax; // 0x45783a: mov byte ptr [edi + 0x17], al
      var_34 = pack16(x + 1, y - 1); // 0x457840: word [ebp-0x34] = x + 1; 0x457847: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x45784b..0x457850: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457855: test eax, eax; je 0x457879
        eax = this.getCellObjectId(var_34); // 0x457859..0x45785e: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457863..0x457868: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45786b..0x45786f: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457875..0x45787d: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457879: xor eax, eax
      }
      grid[0x20] = eax; // 0x457884: mov byte ptr [edi + 0x20], al
      var_34 = pack16(x + 1, y); // 0x45788a: word [ebp-0x34] = x + 1; 0x457892: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457896..0x45789b: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4578a0: test eax, eax; je 0x4578c4
        eax = this.getCellObjectId(var_34); // 0x4578a4..0x4578a9: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4578ae..0x4578b3: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4578b6..0x4578ba: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4578c0..0x4578c8: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4578c4: xor eax, eax
      }
      grid[0x29] = eax; // 0x4578cf: mov byte ptr [edi + 0x29], al
      var_34 = pack16(x + 1, y + 1); // 0x4578d5: word [ebp-0x34] = x + 1; 0x4578dc: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x4578e0..0x4578e5: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4578ea: test eax, eax; je 0x45790e
        eax = this.getCellObjectId(var_34); // 0x4578ee..0x4578f3: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4578f8..0x4578fd: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457900..0x457904: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45790a..0x457912: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x45790e: xor eax, eax
      }
      grid[0x32] = eax; // 0x457919: mov byte ptr [edi + 0x32], al
      var_34 = pack16(x + 1, y + 2); // 0x45791f: word [ebp-0x34] = x + 1; 0x457926: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x45792a..0x45792f: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457934: test eax, eax; je 0x457958
        eax = this.getCellObjectId(var_34); // 0x457938..0x45793d: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457942..0x457947: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x45794a..0x45794e: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457954..0x45795c: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457958: xor eax, eax
      }
      grid[0x3b] = eax; // 0x457963: mov byte ptr [edi + 0x3b], al
      var_34 = pack16(x + 1, y + 3); // 0x457969: word [ebp-0x34] = x + 1; 0x457970: word [ebp-0x32] = y + 3
      eax = this.isCellInMapBounds(var_34); // 0x457974..0x457979: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x45797e: test eax, eax; je 0x4579a2
        eax = this.getCellObjectId(var_34); // 0x457982..0x457987: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x45798c..0x457991: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457994..0x457998: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x45799e..0x4579a6: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4579a2: xor eax, eax
      }
      grid[0x44] = eax; // 0x4579ad: mov byte ptr [edi + 0x44], al
      grid[0x4d] = 0; // 0x4579b0: mov byte ptr [edi + 0x4d], 0x0
      grid[0x6] = 0; // 0x4579b4: mov byte ptr [edi + 0x6], 0x0
      var_34 = pack16(x + 2, y - 3); // 0x4579c0: word [ebp-0x34] = x + 2; 0x4579c7: word [ebp-0x32] = y - 3
      eax = this.isCellInMapBounds(var_34); // 0x4579cb..0x4579d3: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x4579d8: test eax, eax; je 0x4579fc
        eax = this.getCellObjectId(var_34); // 0x4579dc..0x4579e1: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x4579e6..0x4579eb: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x4579ee..0x4579f2: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x4579f8..0x457a00: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x4579fc: xor eax, eax
      }
      grid[0xf] = eax; // 0x457a07: mov byte ptr [edi + 0xf], al
      var_34 = pack16(x + 2, y - 2); // 0x457a0d: word [ebp-0x34] = x + 2; 0x457a11: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x457a15..0x457a1a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457a1f: test eax, eax; je 0x457a43
        eax = this.getCellObjectId(var_34); // 0x457a23..0x457a28: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457a2d..0x457a32: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457a35..0x457a39: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457a3f..0x457a47: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457a43: xor eax, eax
      }
      grid[0x18] = eax; // 0x457a4e: mov byte ptr [edi + 0x18], al
      var_34 = pack16(x + 2, y - 1); // 0x457a54: word [ebp-0x34] = x + 2; 0x457a5b: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x457a5f..0x457a64: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457a69: test eax, eax; je 0x457a8d
        eax = this.getCellObjectId(var_34); // 0x457a6d..0x457a72: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457a77..0x457a7c: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457a7f..0x457a83: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457a89..0x457a91: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457a8d: xor eax, eax
      }
      grid[0x21] = eax; // 0x457a98: mov byte ptr [edi + 0x21], al
      var_34 = pack16(x + 2, y); // 0x457a9e: word [ebp-0x34] = x + 2; 0x457aa6: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457aaa..0x457aaf: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457ab4: test eax, eax; je 0x457ad8
        eax = this.getCellObjectId(var_34); // 0x457ab8..0x457abd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457ac2..0x457ac7: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457aca..0x457ace: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457ad4..0x457adc: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457ad8: xor eax, eax
      }
      grid[0x2a] = eax; // 0x457ae3: mov byte ptr [edi + 0x2a], al
      var_34 = pack16(x + 2, y + 1); // 0x457ae9: word [ebp-0x34] = x + 2; 0x457af0: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x457af4..0x457af9: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457afe: test eax, eax; je 0x457b22
        eax = this.getCellObjectId(var_34); // 0x457b02..0x457b07: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457b0c..0x457b11: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457b14..0x457b18: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457b1e..0x457b26: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457b22: xor eax, eax
      }
      grid[0x33] = eax; // 0x457b2d: mov byte ptr [edi + 0x33], al
      var_34 = pack16(x + 2, y + 2); // 0x457b33: word [ebp-0x34] = x + 2; 0x457b3a: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x457b3e..0x457b43: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457b48: test eax, eax; je 0x457b6c
        eax = this.getCellObjectId(var_34); // 0x457b4c..0x457b51: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457b56..0x457b5b: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457b5e..0x457b62: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457b68..0x457b70: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457b6c: xor eax, eax
      }
      grid[0x3c] = eax; // 0x457b77: mov byte ptr [edi + 0x3c], al
      var_34 = pack16(x + 2, y + 3); // 0x457b7d: word [ebp-0x34] = x + 2; 0x457b84: word [ebp-0x32] = y + 3
      eax = this.isCellInMapBounds(var_34); // 0x457b88..0x457b8d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457b92: test eax, eax; je 0x457bb6
        eax = this.getCellObjectId(var_34); // 0x457b96..0x457b9b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457ba0..0x457ba5: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457ba8..0x457bac: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457bb2..0x457bba: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457bb6: xor eax, eax
      }
      grid[0x45] = eax; // 0x457bc1: mov byte ptr [edi + 0x45], al
      grid[0x4e] = 0; // 0x457bc4: mov byte ptr [edi + 0x4e], 0x0
      grid[0x7] = 0; // 0x457bc8: mov byte ptr [edi + 0x7], 0x0
      grid[0x10] = 0; // 0x457bcc: mov byte ptr [edi + 0x10], 0x0
      var_34 = pack16(x + 3, y - 2); // 0x457bd8: word [ebp-0x34] = x + 3; 0x457bdc: word [ebp-0x32] = y - 2
      eax = this.isCellInMapBounds(var_34); // 0x457be0..0x457be8: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457bed: test eax, eax; je 0x457c11
        eax = this.getCellObjectId(var_34); // 0x457bf1..0x457bf6: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457bfb..0x457c00: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457c03..0x457c07: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457c0d..0x457c15: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457c11: xor eax, eax
      }
      grid[0x19] = eax; // 0x457c1c: mov byte ptr [edi + 0x19], al
      var_34 = pack16(x + 3, y - 1); // 0x457c22: word [ebp-0x34] = x + 3; 0x457c29: word [ebp-0x32] = y - 1
      eax = this.isCellInMapBounds(var_34); // 0x457c2d..0x457c32: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457c37: test eax, eax; je 0x457c5b
        eax = this.getCellObjectId(var_34); // 0x457c3b..0x457c40: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457c45..0x457c4a: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457c4d..0x457c51: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457c57..0x457c5f: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457c5b: xor eax, eax
      }
      grid[0x22] = eax; // 0x457c66: mov byte ptr [edi + 0x22], al
      var_34 = pack16(x + 3, y); // 0x457c6c: word [ebp-0x34] = x + 3; 0x457c74: word [ebp-0x32] = y
      eax = this.isCellInMapBounds(var_34); // 0x457c78..0x457c7d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457c82: test eax, eax; je 0x457ca6
        eax = this.getCellObjectId(var_34); // 0x457c86..0x457c8b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457c90..0x457c95: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457c98..0x457c9c: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457ca2..0x457caa: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457ca6: xor eax, eax
      }
      grid[0x2b] = eax; // 0x457cb1: mov byte ptr [edi + 0x2b], al
      var_34 = pack16(x + 3, y + 1); // 0x457cb7: word [ebp-0x34] = x + 3; 0x457cbe: word [ebp-0x32] = y + 1
      eax = this.isCellInMapBounds(var_34); // 0x457cc2..0x457cc7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457ccc: test eax, eax; je 0x457cf0
        eax = this.getCellObjectId(var_34); // 0x457cd0..0x457cd5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457cda..0x457cdf: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457ce2..0x457ce6: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457cec..0x457cf4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457cf0: xor eax, eax
      }
      grid[0x34] = eax; // 0x457cfb: mov byte ptr [edi + 0x34], al
      var_34 = pack16(x + 3, y + 2); // 0x457d01: word [ebp-0x34] = x + 3; 0x457d08: word [ebp-0x32] = y + 2
      eax = this.isCellInMapBounds(var_34); // 0x457d0c..0x457d11: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
      if (eax !== 0) { // 0x457d16: test eax, eax; je 0x457d3a
        eax = this.getCellObjectId(var_34); // 0x457d1a..0x457d1f: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
        obj = this.getObjectById(eax); // 0x457d24..0x457d29: push eax; ecx = esi; call [vtable + 0x4]
        eax = obj.isSeeThrough(); // 0x457d2c..0x457d30: ecx = eax; call [vtable + 0x168]
        eax = eax !== 0 ? 1 : 0; // 0x457d36..0x457d3e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
      } else {
        eax = 0; // 0x457d3a: xor eax, eax
      }
      grid[0x3d] = eax; // 0x457d45: mov byte ptr [edi + 0x3d], al
      grid[0x46] = 0; // 0x457d48: mov byte ptr [edi + 0x46], 0x0
      grid[0x4f] = 0; // 0x457d4c: mov byte ptr [edi + 0x4f], 0x0
      grid[0x8] = 0; // 0x457d50: mov byte ptr [edi + 0x8], 0x0
      grid[0x11] = 0; // 0x457d54: mov byte ptr [edi + 0x11], 0x0
      grid[0x1a] = 0; // 0x457d58: mov byte ptr [edi + 0x1a], 0x0
      grid[0x23] = 0; // 0x457d5c: mov byte ptr [edi + 0x23], 0x0
      grid[0x2c] = 0; // 0x457d60: mov byte ptr [edi + 0x2c], 0x0
      grid[0x35] = 0; // 0x457d64: mov byte ptr [edi + 0x35], 0x0
      grid[0x3e] = 0; // 0x457d68: mov byte ptr [edi + 0x3e], 0x0
      grid[0x47] = 0; // 0x457d6c: mov byte ptr [edi + 0x47], 0x0
      grid[0x50] = 0; // 0x457d70: mov byte ptr [edi + 0x50], 0x0
      return eax; // 0x457d74..0x457d78: pop edi/esi/ebx; leave; ret (eax = last probe result)
    }

    // Port of sub_467050 — PseudoC-result/sub_467050.c; ghidra fcn.00467050.c; disasm 0x467050
    // cdecl (s0 = world object, s1 = id read as a word), plain `ret`. Walks list 2 of s0 (sub_43aef0) and returns the
    // first element whose vtable[0x98] word equals s1, or 0.
    /** Returns the first player in list 2 whose episode-file id (vt+0x98) equals episodeId, or 0. */
    findPlayerByEpisodeId(episodeId: any): any {
      const di = lo16u(episodeId);                               // 0x467056: mov di, word [ebp+0xc]
      // 0x46705a..0x467063: push 0; push 4; push 2; ecx = [ebp+8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] at 0x46706e
      // (§7a stack-sharing; the list method pops them, as sub_467050 never restores esp before its pops).
      const esi = this.getCategoryList(2);                      // 0x467068: mov esi, eax
      let ebx: any = esi.seek(4, 0);               // 0x46706a..0x467070: ecx = esi; edx = [esi]; call [edx]; mov ebx, eax
      for (;;) {
        if (ebx === 0) {                                  // 0x467072..0x467074 / 0x46709f..0x4670a3: test ebx, ebx; jne 0x46707d
          return 0;                                       // 0x467076: xor eax, eax
        }
        // 0x46707d..0x46708a: ecx = ebx; edx = [ebx]; call [edx+0x98]; cmp ax, di; jne 0x467093
        if (lo16u(ebx.getEpisodeId()) === di) {
          return ebx;                                     // 0x46708c: mov eax, ebx
        }
        ebx = esi.seek(5, 0);                 // 0x467093..0x46709d: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
      }
    }

    // Port of sub_4670a5 — PseudoC-result/sub_4670a5.c; ghidra fcn.004670a5.c; disasm 0x4670a5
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
        let ebx: any = 0;
        let edi: any = 0;
        let eax: any = 0;
        let var_18: any = 0;                                                  // [ebp-0x18]: last unit created (object*)
        wr16(frame, FR - 0x284, 0);                                      // 0x4670b4: mov word [ebp-0x284], 0
        // 0x4670bd..0x4670ca: push 0x49ec30 ("r"); push [ebp+0xc]; call 0x46af58 (fopen); add esp, 8
        eax = fopen(fileName, 0x49ec30);
        const var_48c = eax;                                             // 0x4670cf: mov [ebp-0x48c], eax
        if (eax === 0) {                                                 // 0x4670cd: test eax, eax; jne 0x4670ef
            appendErrorLog(0x49ec32, 0x26);                                  // 0x4670d7..0x4670e3: "Couldn't open episode file.", 0x26
            return 0;                                                    // 0x4670e6: xor eax, eax
        }
        const buf = frame.subarray(FR - 0x488);                          // [ebp-0x488]: token buffer (0x100 bytes)
        // 0x4670ef..0x467106: fscanf(fp, 0x49ec58 " %s \n ", &[ebp-0x488]); add esp, 0xc
        fscanf(var_48c, 0x49ec58, buf);
        // 0x467109..0x46711f: strcmp(&[ebp-0x488], 0x49ec4e "EPI_VER10"); jne 0x467800
        if (strcmp(buf, 0x49ec4e) !== 0) {
            // 0x467800..0x467817: sub_437280(0x49ecea "Unknown episode file version.", 0x2e); fclose(fp); add esp, 0xc
            appendErrorLog(0x49ecea, 0x2e);
            fclose(var_48c);
            return 0;                                                    // 0x46781a: xor eax, eax
        }
        // 0x467125..0x467143: fscanf(fp, 0x49ec65 " %s %ld \n ", &[ebp-0x488], &[ebp-0x288]); add esp, 0x10
        fscanf(var_48c, 0x49ec65, buf, stackDwordRef(frame, FR - 0x288));
        // 0x467146..0x46715c: strcmp(buf, 0x49ec5f "FUNDS"); jne 0x467823
        if (strcmp(buf, 0x49ec5f) !== 0) {
            appendErrorLog(0x49ed08, 0x37);                                  // 0x467823..0x46782a: "Funds label missing.", 0x37
            fclose(var_48c);                                         // 0x46782f..0x467835: fclose(fp)
            return 0;                                                    // 0x46783d
        }
        const map388 = frame.subarray(FR - 0x388);                       // [ebp-0x388]: map name (0x100 bytes)
        // 0x467162..0x467180: fscanf(fp, 0x49ec74 " %s %s \n ", buf, &[ebp-0x388]); add esp, 0x10
        // UNVERIFIED: original can overflow [ebp-0x488]/[ebp-0x388] here (unbounded %s, X8)
        fscanf(var_48c, 0x49ec74, buf, map388);
        // 0x467183..0x467199: strcmp(buf, 0x49ec70 "MAP"); jne 0x467846
        if (strcmp(buf, 0x49ec70) !== 0) {
            appendErrorLog(0x49ed1d, 0x40);                                  // 0x467846..0x46784d: "Map label missing.", 0x40
            fclose(var_48c);                                         // 0x467852..0x467858: fclose(fp)
            return 0;                                                    // 0x467860
        }
        // 0x46719f..0x4671b2: sprintf(buf, 0x49ec7e "Maps\\%s", &[ebp-0x388]) (3 slots left on the stack until 0x4671dc)
        sprintf(buf, 0x49ec7e, map388);
        // 0x4671b7..0x4671c1: push 0x7878; call 0x46a378 (operator new); add esp, 4
        ebx = crtOperatorNew(0x7878);
        zeroInit(ebx, 'CControl_Id01');                                  // decision X2 (ctor sub_403d46 = CControl_Id01)
        if (ebx) {                                                       // 0x4671c6: test ebx, ebx; je 0x4671dc
            // 0x4671ca..0x4671d5: push 0; push dword [ebp-0x288]; push esi; mov ecx, ebx; call 0x403d46
            ebx = ebx.initControlId01(this, rd32(frame, FR - 0x288), 0);
        }
        // 0x4671dc: add esp, 0xc (sprintf's slots)
        // 0x4671df..0x4671f7: test ebx, ebx; je 0x467869; push buf; call [vtable+0x70]; test eax, eax; je 0x467869
        if (ebx === 0 || ebx.loadMapFile(buf) === 0) {
            appendErrorLog(0x49ed30, 0x49);                                  // 0x467869..0x467870: "World creation failed! Episode map!", 0x49
            fclose(var_48c);                                         // 0x467875..0x46787b: fclose(fp)
            return 0;                                                    // 0x467883
        }
        this.issueCommand(ebx);                                            // 0x4671fd..0x467200: push ebx; mov ecx, esi; call 0x43b297
        // 0x467205..0x467223: fscanf(fp, 0x49ec8d " %s %d \n ", buf, &[ebp-0x284]); add esp, 0x10
        fscanf(var_48c, 0x49ec8d, buf, stackDwordRef(frame, FR - 0x284));
        // 0x467226..0x46723c: strcmp(buf, 0x49ec86 "RANDOM"); jne 0x46788c
        if (strcmp(buf, 0x49ec86) !== 0) {
            appendErrorLog(0x49ed54, 0x53);                                  // 0x46788c..0x467893: "Random label missing.", 0x53
            fclose(var_48c);                                         // 0x467898..0x46789e: fclose(fp)
            return 0;                                                    // 0x4678a6
        }
        // 0x467242..0x46724a: push dword [ebp-0x284]; mov ecx, esi; call 0x43c2e3 (ax-only result unused)
        this.setRandomStartPositions(rd32(frame, FR - 0x284));
        // 0x46724f..0x467266: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
        fscanf(var_48c, 0x49ec97, buf);

        // ---- PLAYER section ----
        // 0x467269..0x46727f: strcmp(buf, 0x49ec08 "PLAYER"); jne 0x4673b1
        // 0x467285..0x467295: feof(fp) (sub_404b90); jne 0x4673b1
        if (strcmp(buf, 0x49ec08) === 0 && feof(var_48c) === 0) {
            do {
                // 0x46729b..0x4672c7: fscanf(fp, 0x49ec9c " %d %d %d %[^\n] \n", &[ebp-0x280], &[ebp-0x27e], &[ebp-0x27c],
                // &[ebp-0x278]); add esp, 0x18
                // UNVERIFIED: original can overflow [ebp-0x278] (0x100 bytes) here (unbounded %[, X8)
                eax = fscanf(var_48c, 0x49ec9c, stackDwordRef(frame, FR - 0x280), stackDwordRef(frame, FR - 0x27e),
                    stackDwordRef(frame, FR - 0x27c), frame.subarray(FR - 0x278));
                if (eax !== 4) {                                         // 0x4672ca: cmp eax, 4; jne 0x4678af
                    appendErrorLog(0x49ed6a, 0x61);                          // 0x4678af..0x4678b6: "Syntax error in player desc.", 0x61
                    fclose(var_48c);                                 // 0x4678bb..0x4678c1: fclose(fp)
                    return 0;                                            // 0x4678c9
                }
                // 0x4672d3: cmp word [ebp-0x27e], 0; jne 0x46731c
                if (rd16s(frame, FR - 0x27e) === 0) {
                    edi = crtOperatorNew(0x80);                              // 0x4672dd..0x4672e2: push 0x80; call operator new
                    zeroInit(edi, 'CControl_Id02Ex');                    // decision X2 (ctor sub_404390 = CControl_Id02Ex)
                    if (edi) {                                           // 0x4672ec: test edi, edi; je 0x467318
                        // 0x4672f0..0x467311: push dword [ebp-0x280]; push dword [ebp-0x27e]; push movsx word [ebp-0x27c];
                        // push &[ebp-0x278]; push 0; push 1; mov ecx, edi; call 0x404390
                        edi = edi.initControlId02Ex(1, 0, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                            rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                    }
                    ebx = edi;                                           // 0x467318: mov ebx, edi
                } else {
                    edi = crtOperatorNew(0x80);                              // 0x46731c..0x467321: push 0x80; call operator new
                    zeroInit(edi, 'CControl_Id02Ex');                    // decision X2 (ctor sub_404390 = CControl_Id02Ex)
                    if (edi) {                                           // 0x46732b: test edi, edi; je 0x467357
                        // 0x46732f..0x467350: same pushes as above but push 1; push 1
                        edi = edi.initControlId02Ex(1, 1, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                            rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                    }
                    ebx = edi;                                           // 0x467357: mov ebx, edi
                }
                if (ebx === 0) {                                         // 0x467359: test ebx, ebx; je 0x4678d2
                    appendErrorLog(0x49ed87, 0x6d);                          // 0x4678d2..0x4678d9: "Add player failed!", 0x6d (no fclose)
                    return 0;                                            // 0x4678e1
                }
                this.issueCommand(ebx);                                    // 0x467361..0x467364: push ebx; mov ecx, esi; call 0x43b297
                // 0x467369..0x467380: fscanf(fp, 0x49ecae "%s ", buf); add esp, 0xc
                fscanf(var_48c, 0x49ecae, buf);
                // 0x467383..0x467399: strcmp(buf, "PLAYER"); jne 0x4673b1
                // 0x46739b..0x4673ab: feof(fp); je 0x46729b
            } while (strcmp(buf, 0x49ec08) === 0 && feof(var_48c) === 0);
        }

        // ---- VCOND section ----
        // 0x4673b1..0x4673c7: strcmp(buf, 0x49ec0f "VCOND"); jne 0x467512
        // 0x4673cd..0x4673dd: feof(fp); jne 0x467512
        if (strcmp(buf, 0x49ec0f) === 0 && feof(var_48c) === 0) {
            do {
                // 0x4673e3..0x4673fa: fscanf(fp, 0x49ecb2 " %d ", &[ebp-0x178]); add esp, 0xc
                fscanf(var_48c, 0x49ecb2, stackDwordRef(frame, FR - 0x178));
                const ax = rd16s(frame, FR - 0x178);                     // 0x4673fd: mov ax, word [ebp-0x178]
                if (ax === 0x1) {                                        // 0x467404: cmp ax, 1; je 0x4678ea
                    // 0x4678ea..0x467903: fscanf(fp, 0x49ed9a " %d %ld ", &[ebp-0x176], &[ebp-0x174]) (4 slots left until 0x46793f)
                    fscanf(var_48c, 0x49ed9a, stackDwordRef(frame, FR - 0x176), stackDwordRef(frame, FR - 0x174));
                    ebx = crtOperatorNew(0xc);                               // 0x467908..0x46790a: push 0xc; call operator new
                    zeroInit(ebx, 'CNetMsg_49137c');                     // decision X2 (ctor sub_4635e7 = CNetMsg_49137c)
                    if (ebx) {                                           // 0x467914: test ebx, ebx; je 0x467937
                        // 0x467918..0x46792a: push dword [ebp-0x174]; push dword [ebp-0x176]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x176));
                        // 0x46792d..0x467930: push eax; mov ecx, ebx; call 0x4635e7 (ret 8: eax, dword [ebp-0x174])
                        ebx = ebx.initNetMsg49137c(eax, rd32(frame, FR - 0x174));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467937..0x46793a: push ebx; mov ecx, esi; call 0x43c198
                    // 0x46793f: add esp, 0x10; 0x467942: jmp 0x4674ca
                } else if (ax === 0x2) {                                 // 0x46740e: cmp ax, 2; je 0x467947
                    // 0x467947..0x467967: fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x170], &[ebp-0x16e], &[ebp-0x16c])
                    fscanf(var_48c, 0x49ecb7, stackDwordRef(frame, FR - 0x170), stackDwordRef(frame, FR - 0x16e),
                        stackDwordRef(frame, FR - 0x16c));
                    ebx = crtOperatorNew(0x10);                              // 0x46796c..0x46796e: push 0x10; call operator new
                    zeroInit(ebx, 'CNetMsg_4913c4');                     // decision X2 (ctor sub_463a13 = CNetMsg_4913c4)
                    if (ebx) {                                           // 0x467978: test ebx, ebx; je 0x4679a3
                        // 0x46797c..0x467996: push movsx word [ebp-0x16c]; push dword [ebp-0x16e]; push dword [ebp-0x170];
                        // push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x170));
                        // 0x467999..0x46799c: push eax; mov ecx, ebx; call 0x463a13 (ret 0xc)
                        ebx = ebx.initNetMsg4913c4(eax, rd32(frame, FR - 0x16e), rd16s(frame, FR - 0x16c));
                    }
                    this.addVictoryCondition(ebx);                                // 0x4679a3..0x4679a6
                    // 0x4679ab: add esp, 0x14; 0x4679ae: jmp 0x4674ca
                } else if (ax === 0x3) {                                 // 0x467418: cmp ax, 3; je 0x4679b3
                    // 0x4679b3..0x4679cc: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x168], &[ebp-0x166])
                    fscanf(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x168), stackDwordRef(frame, FR - 0x166));
                    ebx = crtOperatorNew(0xc);                               // 0x4679d1..0x4679d3: push 0xc; call operator new
                    zeroInit(ebx, 'CNetMsg_4913d0');                     // decision X2 (ctor sub_463ae0 = CNetMsg_4913d0)
                    if (ebx) {                                           // 0x4679dd: test ebx, ebx; je 0x467a02
                        // 0x4679e1..0x4679f5: push movsx word [ebp-0x166]; push dword [ebp-0x168]; push esi; call 0x467050
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x168));
                        // 0x4679f8..0x4679fb: push eax; mov ecx, ebx; call 0x463ae0 (ret 8)
                        ebx = ebx.initNetMsg4913d0(eax, rd16s(frame, FR - 0x166));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467a02..0x467a05
                    // 0x467a0a: add esp, 0x10; 0x467a0d: jmp 0x4674ca
                } else if (ax === 0x4) {                                 // 0x467422: cmp ax, 4; je 0x467a12
                    // 0x467a12..0x467a2b: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x164], &[ebp-0x162])
                    fscanf(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x164), stackDwordRef(frame, FR - 0x162));
                    ebx = crtOperatorNew(0xc);                               // 0x467a30..0x467a32: push 0xc; call operator new
                    zeroInit(ebx, 'CNetMsg_491394');                     // decision X2 (ctor sub_463750 = CNetMsg_491394)
                    if (ebx) {                                           // 0x467a3c: test ebx, ebx; je 0x467a61
                        // 0x467a40..0x467a54: push movsx word [ebp-0x162]; push dword [ebp-0x164]; push esi; call 0x467050
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x164));
                        // 0x467a57..0x467a5a: push eax; mov ecx, ebx; call 0x463750 (ret 8)
                        ebx = ebx.initNetMsg491394(eax, rd16s(frame, FR - 0x162));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467a61..0x467a64
                    // 0x467a69: add esp, 0x10; 0x467a6c: jmp 0x4674ca
                } else if (ax === 0x5) {                                 // 0x46742c: cmp ax, 5; je 0x467a71
                    // 0x467a71..0x467a96: fscanf(fp, 0x49eda3 " %d %f %d ", &[ebp-0x15c], &[ebp-0x160], &[ebp-0x15a]); add esp, 0x14
                    eax = fscanf(var_48c, 0x49eda3, stackDwordRef(frame, FR - 0x15c), stackFloatRef(frame, FR - 0x160),
                        stackDwordRef(frame, FR - 0x15a));
                    if (eax !== 3) {                                     // 0x467a99: cmp eax, 3; jne 0x467e1e
                        appendErrorLog(0x49ee3c, 0x99);                      // 0x467e1e..0x467e28: "Syntax error in vcond 5", 0x99
                        fclose(var_48c);                             // 0x467e2d..0x467e33: fclose(fp)
                        return 0;                                        // 0x467e3b
                    }
                    ebx = crtOperatorNew(0x10);                              // 0x467aa2..0x467aa4: push 0x10; call operator new
                    zeroInit(ebx, 'CNetMsg_4913b8');                     // decision X2 (ctor sub_463980 = CNetMsg_4913b8)
                    if (ebx) {                                           // 0x467aae: test ebx, ebx; je 0x467ad9
                        // 0x467ab2..0x467acc: push movsx word [ebp-0x15a]; push dword [ebp-0x160] (float32 bits);
                        // push dword [ebp-0x15c]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x15c));
                        // 0x467acf..0x467ad2: push eax; mov ecx, ebx; call 0x463980 (ret 0xc; callee fld dword [ebp+0xc])
                        ebx = ebx.initNetMsg4913b8(eax, stackFloatRef(frame, FR - 0x160).get(), rd16s(frame, FR - 0x15a));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467ad9..0x467adc
                    // 0x467ae1: jmp 0x4674ca
                } else if (ax === 0x6) {                                 // 0x467436: cmp ax, 6; je 0x467ae6
                    // 0x467ae6..0x467b04: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x158], &[ebp-0x156]); add esp, 0x10
                    eax = fscanf(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x158), stackDwordRef(frame, FR - 0x156));
                    if (eax !== 2) {                                     // 0x467b07: cmp eax, 2; jne 0x467e44
                        appendErrorLog(0x49ee54, 0xa5);                      // 0x467e44..0x467e4e: "Syntax error in vcond 6", 0xa5
                        fclose(var_48c);                             // 0x467e53..0x467e59: fclose(fp)
                        return 0;                                        // 0x467e61
                    }
                    ebx = crtOperatorNew(0xc);                               // 0x467b10..0x467b12: push 0xc; call operator new
                    zeroInit(ebx, 'CNetMsg_4913ac');                     // decision X2 (ctor sub_4638a6 = CNetMsg_4913ac)
                    if (ebx) {                                           // 0x467b1c: test ebx, ebx; je 0x467b41
                        // 0x467b20..0x467b34: push movsx word [ebp-0x156]; push dword [ebp-0x158]; push esi; call 0x467050
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x158));
                        // 0x467b37..0x467b3a: push eax; mov ecx, ebx; call 0x4638a6 (ret 8)
                        ebx = ebx.initNetMsg4913ac(eax, rd16s(frame, FR - 0x156));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467b41..0x467b44
                    // 0x467b49: jmp 0x4674ca
                } else if (ax === 0x7) {                                 // 0x467440: cmp ax, 7; je 0x467b4e
                    // 0x467b4e..0x467b81: fscanf(fp, 0x49edae " %d %d %d %d %d ", &[ebp-0x154], &[ebp-0x152], &[ebp-0x150],
                    // &[ebp-0x14e], &[ebp-0x14c]); add esp, 0x1c
                    eax = fscanf(var_48c, 0x49edae, stackDwordRef(frame, FR - 0x154), stackDwordRef(frame, FR - 0x152),
                        stackDwordRef(frame, FR - 0x150), stackDwordRef(frame, FR - 0x14e), stackDwordRef(frame, FR - 0x14c));
                    if (eax !== 5) {                                     // 0x467b84: cmp eax, 5; jne 0x467e6a
                        appendErrorLog(0x49ee6c, 0xb0);                      // 0x467e6a..0x467e74: "Syntax error in vcond 7", 0xb0
                        fclose(var_48c);                             // 0x467e79..0x467e7f: fclose(fp)
                        return 0;                                        // 0x467e87
                    }
                    wr16(frame, FR - 0x148, rd16s(frame, FR - 0x152));   // 0x467b8d..0x467b94: word [ebp-0x148] = word [ebp-0x152]
                    wr16(frame, FR - 0x146, rd16s(frame, FR - 0x150));   // 0x467b9b..0x467ba2: word [ebp-0x146] = word [ebp-0x150]
                    ebx = crtOperatorNew(0x14);                              // 0x467ba9..0x467bab: push 0x14; call operator new
                    zeroInit(ebx, 'CNetMsg_4913dc');                     // decision X2 (ctor sub_463b93 = CNetMsg_4913dc)
                    if (ebx) {                                           // 0x467bb5: test ebx, ebx; je 0x467bed
                        const s3 = rd16s(frame, FR - 0x14c);             // 0x467bb9..0x467bc0: push movsx word [ebp-0x14c]
                        // 0x467bc1..0x467bca: fild word [ebp-0x14e]; sub esp, 4; fstp dword [esp]
                        const s2 = toFloat32(fromInt32(rd16s(frame, FR - 0x14e)));
                        const s1v = rd32(frame, FR - 0x148);             // 0x467bce: push dword [ebp-0x148]
                        // 0x467bd4..0x467be0: push dword [ebp-0x154]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x154));
                        // 0x467be3..0x467be6: push eax; mov ecx, ebx; call 0x463b93 (ret 0x10)
                        ebx = ebx.initNetMsg4913dc(eax, s1v, s2, s3);
                    }
                    this.addVictoryCondition(ebx);                                // 0x467bed..0x467bf0
                    // 0x467bf5: jmp 0x4674ca
                } else if (ax === 0x8) {                                 // 0x46744a: cmp ax, 8; je 0x467bfa
                    // 0x467bfa..0x467c3b: fscanf(fp, 0x49edbf " %d %d %d %d %d %d %d ", &[ebp-0x144], &[ebp-0x142], &[ebp-0x140],
                    // &[ebp-0x13e], &[ebp-0x13c], &[ebp-0x13a], &[ebp-0x138]); add esp, 0x24
                    eax = fscanf(var_48c, 0x49edbf, stackDwordRef(frame, FR - 0x144), stackDwordRef(frame, FR - 0x142),
                        stackDwordRef(frame, FR - 0x140), stackDwordRef(frame, FR - 0x13e), stackDwordRef(frame, FR - 0x13c),
                        stackDwordRef(frame, FR - 0x13a), stackDwordRef(frame, FR - 0x138));
                    if (eax !== 7) {                                     // 0x467c3e: cmp eax, 7; jne 0x467e90
                        appendErrorLog(0x49ee84, 0xbf);                      // 0x467e90..0x467e9a: "Syntax error in vcond 8", 0xbf
                        fclose(var_48c);                             // 0x467e9f..0x467ea5: fclose(fp)
                        return 0;                                        // 0x467ead
                    }
                    wr16(frame, FR - 0x134, rd16s(frame, FR - 0x142));   // 0x467c47..0x467c4e
                    wr16(frame, FR - 0x132, rd16s(frame, FR - 0x140));   // 0x467c55..0x467c5c
                    wr16(frame, FR - 0x130, rd16s(frame, FR - 0x13e));   // 0x467c63..0x467c6a
                    wr16(frame, FR - 0x12e, rd16s(frame, FR - 0x13c));   // 0x467c71..0x467c78
                    ebx = crtOperatorNew(0x18);                              // 0x467c7f..0x467c81: push 0x18; call operator new
                    zeroInit(ebx, 'CNetMsg_4913e8');                     // decision X2 (ctor sub_463ca0 = CNetMsg_4913e8)
                    if (ebx) {                                           // 0x467c8b: test ebx, ebx; je 0x467cc2
                        // 0x467c8f..0x467cb5: push dword [ebp-0x138]; push movsx word [ebp-0x13a]; push dword [ebp-0x130];
                        // push dword [ebp-0x134]; push dword [ebp-0x144]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x144));
                        // 0x467cb8..0x467cbb: push eax; mov ecx, ebx; call 0x463ca0 (ret 0x14)
                        ebx = ebx.initNetMsg4913e8(eax, rd32(frame, FR - 0x134), rd32(frame, FR - 0x130), rd16s(frame, FR - 0x13a),
                            rd32(frame, FR - 0x138));
                    }
                    this.addVictoryCondition(ebx);                                // 0x467cc2..0x467cc5
                    // 0x467cca: jmp 0x4674ca
                } else if (ax === 0x9) {                                 // 0x467454: cmp ax, 9; jne 0x4674ca
                    // 0x46745a..0x46747f: fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x12c], &[ebp-0x12a], &[ebp-0x128]); add esp, 0x14
                    eax = fscanf(var_48c, 0x49ecb7, stackDwordRef(frame, FR - 0x12c), stackDwordRef(frame, FR - 0x12a),
                        stackDwordRef(frame, FR - 0x128));
                    if (eax !== 3) {                                     // 0x467482: cmp eax, 3; jne 0x467ccf
                        appendErrorLog(0x49edd6, 0xcf);                      // 0x467ccf..0x467cd9: "Syntax error in vcond 9", 0xcf
                        fclose(var_48c);                             // 0x467cde..0x467ce4: fclose(fp)
                        return 0;                                        // 0x467cec
                    }
                    ebx = crtOperatorNew(0x10);                              // 0x46748b..0x46748d: push 0x10; call operator new
                    zeroInit(ebx, 'CNetMsg_491418');                     // decision X2 (ctor sub_464025 = CNetMsg_491418)
                    if (ebx) {                                           // 0x467497: test ebx, ebx; je 0x4674c2
                        // 0x46749b..0x4674b5: push dword [ebp-0x128]; push movsx word [ebp-0x12a]; push dword [ebp-0x12c];
                        // push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x12c));
                        // 0x4674b8..0x4674bb: push eax; mov ecx, ebx; call 0x464025 (ret 0xc)
                        ebx = ebx.initNetMsg491418(eax, rd16s(frame, FR - 0x12a), rd32(frame, FR - 0x128));
                    }
                    this.addVictoryCondition(ebx);                                // 0x4674c2..0x4674c5: push ebx; mov ecx, esi; call 0x43c198
                }
                // 0x4674ca..0x4674e1: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
                fscanf(var_48c, 0x49ec97, buf);
                // 0x4674e4..0x4674fa: strcmp(buf, "VCOND"); jne 0x467512
                // 0x4674fc..0x46750c: feof(fp); je 0x4673e3
            } while (strcmp(buf, 0x49ec0f) === 0 && feof(var_48c) === 0);
        }

        // ---- UNIT section ----
        // 0x467512..0x467528: strcmp(buf, 0x49ec15 "UNIT"); jne 0x46768a
        // 0x46752e..0x46753e: feof(fp); jne 0x46768a
        if (strcmp(buf, 0x49ec15) === 0 && feof(var_48c) === 0) {
            do {
                // 0x467544..0x46757e: fscanf(fp, 0x49ecc2 " %d %d %d %d %d %d", &[ebp-0x124], &[ebp-0x122], &[ebp-0x120],
                // &[ebp-0x11e], &[ebp-0x11c], &[ebp-0x11a]); add esp, 0x20
                eax = fscanf(var_48c, 0x49ecc2, stackDwordRef(frame, FR - 0x124), stackDwordRef(frame, FR - 0x122),
                    stackDwordRef(frame, FR - 0x120), stackDwordRef(frame, FR - 0x11e), stackDwordRef(frame, FR - 0x11c),
                    stackDwordRef(frame, FR - 0x11a));
                if (eax !== 6) {                                         // 0x467581: cmp eax, 6; jne 0x467cf5
                    appendErrorLog(0x49edee, 0xe1);                          // 0x467cf5..0x467cff: "Syntax error in unit desc.", 0xe1
                    fclose(var_48c);                                 // 0x467d04..0x467d0a: fclose(fp)
                    return 0;                                            // 0x467d12
                }
                if (rd16s(frame, FR - 0x124) === 0x5) {                  // 0x46758a: cmp word [ebp-0x124], 5; je 0x467f02
                    edi = crtOperatorNew(0x10c);                             // 0x467f02..0x467f07: push 0x10c; call operator new
                    zeroInit(edi, 'CCadillac');                          // decision X2 (ctor sub_42edf0 = CCadillac)
                    if (edi) {                                           // 0x467f11: test edi, edi; je 0x467f43
                        // 0x467f15..0x467f21: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                        // 0x467f24..0x467f33: push eax; push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06
                        // (ret 8 pops only [ebp-0x120]/[ebp-0x11e]; the pushed sub_467050 result stays as a slot of the next call)
                        const r467050 = eax;                             // push 0x467f24
                        eax = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                        // 0x467f38..0x467f3c: push eax; push esi; mov ecx, edi; call 0x42edf0 (ret 0xc: esi, eax, slot @0x467f24)
                        edi = edi.initCadillac(this, eax, r467050);
                    }
                    var_18 = edi;                                        // 0x467f43: mov [ebp-0x18], edi
                    if (rd16s(frame, FR - 0x11c) === 0) {                // 0x467f46: cmp word [ebp-0x11c], 0; jne 0x467f5c
                        edi.setSalary(0);                       // 0x467f50..0x467f56: push 0; call [vtable+0x174]
                    }
                    // 0x467f5c..0x467f66: push dword [ebp-0x11a]; mov ecx, edi; call [vtable+0x1ec]
                    edi.setAiControlDisabled(rd32(frame, FR - 0x11a));
                    this.registerObject(edi);                                // 0x467f6c..0x467f6f: push edi; mov ecx, esi; call 0x43a990
                    let var_14: any = 0;                                      // 0x467f74: mov word [ebp-0x14], 0 (uint16 counter)
                    do {
                        ebx = crtOperatorNew(0xfc);                          // 0x467f7a..0x467f7f: push 0xfc; call operator new
                        zeroInit(ebx, 'CCharacter');                     // decision X2 (ctor sub_42a150 = CCharacter)
                        if (ebx) {                                       // 0x467f89: test ebx, ebx; je 0x467fbd
                            // 0x467f8d..0x467f99: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                            eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                            const r467050 = eax;                         // push 0x467f9c (stays for sub_42a150)
                            // push 2 @0x467f9d (stays for sub_42a150)
                            // 0x467f9f..0x467fad: push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06 (ret 8)
                            eax = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                            // 0x467fb2..0x467fb6: push eax; push esi; mov ecx, ebx; call 0x42a150
                            // (ret 0x10: esi, eax, slot @0x467f9d = 2, slot @0x467f9c = sub_467050 result)
                            ebx = ebx.initCharacter(this, eax, 2, r467050);
                        }
                        if (rd16s(frame, FR - 0x11c) === 0) {            // 0x467fbd: cmp word [ebp-0x11c], 0; jne 0x467fd3
                            ebx.setSalary(0);                   // 0x467fc7..0x467fcd: push 0; call [vtable+0x174]
                        }
                        ebx.setAiControlDisabled(1);                       // 0x467fd3..0x467fd9: push 1; call [vtable+0x1ec]
                        this.registerObject(ebx);                            // 0x467fdf..0x467fe2: push ebx; mov ecx, esi; call 0x43a990
                        edi.boardPassenger(ebx);                     // 0x467fe7..0x467fec: push ebx; mov ecx, edi; call [vtable+0x1fc]
                        var_14 = (var_14 + 1) & 0xffff;                  // 0x467ff2: inc word [ebp-0x14]
                        // 0x467ff6..0x468001: cmp word [ebp-0x14], 4; jae 0x467612 (unsigned); jmp 0x467f7a
                    } while (!(var_14 >= 4));
                } else {
                    ebx = crtOperatorNew(0xfc);                              // 0x467598..0x46759d: push 0xfc; call operator new
                    zeroInit(ebx, 'CCharacter');                         // decision X2 (ctor sub_42a150 = CCharacter)
                    if (ebx) {                                           // 0x4675a7: test ebx, ebx; je 0x4675e1
                        // 0x4675ab..0x4675b7: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                        eax = this.findPlayerByEpisodeId(rd32(frame, FR - 0x122));
                        const r467050 = eax;                             // push 0x4675ba (stays for sub_42a150)
                        const s124 = rd16s(frame, FR - 0x124);           // 0x4675bb..0x4675c2: push movsx word [ebp-0x124] (stays)
                        // 0x4675c3..0x4675d1: push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06 (ret 8)
                        eax = this.findFreeRoadCellNearXY(rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                        // 0x4675d6..0x4675da: push eax; push esi; mov ecx, ebx; call 0x42a150
                        // (ret 0x10: esi, eax, slot @0x4675c2 = movsx word [ebp-0x124], slot @0x4675ba = sub_467050 result)
                        ebx = ebx.initCharacter(this, eax, s124, r467050);
                    }
                    var_18 = ebx;                                        // 0x4675e1: mov [ebp-0x18], ebx
                    if (rd16s(frame, FR - 0x11c) === 0) {                // 0x4675e4: cmp word [ebp-0x11c], 0; jne 0x4675fa
                        ebx.setSalary(0);                       // 0x4675ee..0x4675f4: push 0; call [vtable+0x174]
                    }
                    // 0x4675fa..0x467604: push dword [ebp-0x11a]; mov ecx, ebx; call [vtable+0x1ec]
                    ebx.setAiControlDisabled(rd32(frame, FR - 0x11a));
                    this.registerObject(ebx);                                // 0x46760a..0x46760d: push ebx; mov ecx, esi; call 0x43a990
                }
                // 0x467612..0x467629: fscanf(fp, 0x49ecd5 "%*[ ]%[^\n] \n", &[ebp-0x118]); add esp, 0xc
                // UNVERIFIED: original can overflow [ebp-0x118] (0x100 bytes) into [ebp-0x18] here (unbounded %[, X8)
                eax = fscanf(var_48c, 0x49ecd5, frame.subarray(FR - 0x118));
                if (eax > 0) {                                           // 0x46762c: test eax, eax; jle 0x467642 (signed)
                    // 0x467630..0x46763c: push &[ebp-0x118]; mov ecx, [ebp-0x18]; call [vtable+0x178]
                    var_18.setUnitName(frame.subarray(FR - 0x118));
                }
                // 0x467642..0x467659: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
                fscanf(var_48c, 0x49ec97, buf);
                // 0x46765c..0x467672: strcmp(buf, "UNIT"); jne 0x46768a
                // 0x467674..0x467684: feof(fp); je 0x467544
            } while (strcmp(buf, 0x49ec15) === 0 && feof(var_48c) === 0);
        }

        // ---- ALLIANCE section ----
        // 0x46768a..0x4676a0: strcmp(buf, 0x49ec1a "ALLIANCE"); jne 0x46776f
        // 0x4676a6..0x4676b6: feof(fp); jne 0x46776f
        if (strcmp(buf, 0x49ec1a) === 0 && feof(var_48c) === 0) {
            do {
                // 0x4676bc..0x4676d4: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x10], &[ebp-0xe]); add esp, 0x10
                eax = fscanf(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x10), stackDwordRef(frame, FR - 0xe));
                if (eax !== 2) {                                         // 0x4676d7..0x4676de: mov ecx, 2; cmp eax, ecx; jne 0x467d1b
                    appendErrorLog(0x49ee09, 0x10b);                         // 0x467d1b..0x467d25: "Syntax error in alliance desc.", 0x10b
                    fclose(var_48c);                                 // 0x467d2a..0x467d30: fclose(fp)
                    return 0;                                            // 0x467d38
                }
                // 0x4676e4..0x4676ed: push dword [ebp-0x10]; push esi; call 0x467050; mov ebx, eax
                ebx = this.findPlayerByEpisodeId(rd32(frame, FR - 0x10));
                // 0x4676ef..0x4676fa: push dword [ebp-0xe]; push esi; call 0x467050; mov edi, eax; add esp, 0x10
                edi = this.findPlayerByEpisodeId(rd32(frame, FR - 0xe));
                if (ebx === 0 || edi === 0) {                            // 0x4676fd..0x467707: test ebx/edi; je 0x467d41
                    appendErrorLog(0x49ee09, 0x116);                         // 0x467d41..0x467d4b: "Syntax error in alliance desc.", 0x116
                    fclose(var_48c);                                 // 0x467d50..0x467d56: fclose(fp)
                    return 0;                                            // 0x467d5e
                }
                ebx.setRelation(edi, 2);                           // 0x46770d..0x467714: push 2; push edi; mov ecx, ebx; call [vtable+0xdc]
                edi.setRelation(ebx, 2);                           // 0x46771a..0x467721: push 2; push ebx; mov ecx, edi; call [vtable+0xdc]
                // 0x467727..0x46773e: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
                fscanf(var_48c, 0x49ec97, buf);
                // 0x467741..0x467757: strcmp(buf, "ALLIANCE"); jne 0x46776f
                // 0x467759..0x467769: feof(fp); je 0x4676bc
            } while (strcmp(buf, 0x49ec1a) === 0 && feof(var_48c) === 0);
        }

        // ---- BRIBEADVANCE section ----
        // 0x46776f..0x467785: strcmp(buf, 0x49ec23 "BRIBEADVANCE"); jne 0x46779d
        // 0x467787..0x467797: feof(fp); je 0x467d67
        if (strcmp(buf, 0x49ec23) === 0 && feof(var_48c) === 0) {
            do {
                // 0x467d67..0x467d87: fscanf(fp, 0x49ee28 " %d %d %f %ld ", &[ebp-0xc], &[ebp-0xa], &[ebp-0x4], &[ebp-0x8]);
                // add esp, 0x18
                eax = fscanf(var_48c, 0x49ee28, stackDwordRef(frame, FR - 0xc), stackDwordRef(frame, FR - 0xa),
                    stackFloatRef(frame, FR - 0x4), stackDwordRef(frame, FR - 0x8));
                if (eax !== 4) {                                         // 0x467d8a: cmp eax, 4; jne 0x467eb6
                    appendErrorLog(0x49ee9c, 0x128);                         // 0x467eb6..0x467ec0: "Syntax error in bribeadvance desc.", 0x128
                    fclose(var_48c);                                 // 0x467ec5..0x467ecb: fclose(fp)
                    return 0;                                            // 0x467ed3
                }
                // 0x467d93..0x467d9f: push dword [ebp-0xc]; push esi; call 0x467050; add esp, 8; mov ebx, eax
                ebx = this.findPlayerByEpisodeId(rd32(frame, FR - 0xc));
                if (ebx === 0) {                                         // 0x467da1: test ebx, ebx; je 0x467edc
                    appendErrorLog(0x49eebf, 0x132);                         // 0x467edc..0x467ee6: "Invalid player id in bribeadvance desc.", 0x132
                    fclose(var_48c);                                 // 0x467eeb..0x467ef1: fclose(fp)
                    return 0;                                            // 0x467ef9
                }
                // 0x467da9..0x467db5: push dword [ebp-0x4] (float32); push movsx word [ebp-0xa]; mov ecx, ebx; call [vtable+0xc4]
                ebx.setFavourPoints(rd16s(frame, FR - 0xa), stackFloatRef(frame, FR - 0x4).get());
                // 0x467dbb..0x467dc7: push dword [ebp-0x8]; push movsx word [ebp-0xa]; mov ecx, ebx; call [vtable+0xc8]
                ebx.setBribeTotal(rd16s(frame, FR - 0xa), rd32(frame, FR - 0x8));
                // 0x467dcd..0x467de4: fscanf(fp, 0x49ee37 " %s ", buf); add esp, 0xc
                fscanf(var_48c, 0x49ee37, buf);
                // 0x467de7..0x467dfd: strcmp(buf, 0x49ec23 "BRIBEADVANCE"); jne 0x46779d
                // 0x467e03..0x467e13: feof(fp); je 0x467d67; jmp 0x46779d
            } while (strcmp(buf, 0x49ec23) === 0 && feof(var_48c) === 0);
        }

        // 0x46779d..0x4677a3: push dword [ebp-0x48c]; call 0x46ae64 (fclose) (slot cleaned at 0x4677f1)
        fclose(var_48c);
        ebx = crtOperatorNew(0x4);                                           // 0x4677a8..0x4677aa: push 4; call operator new
        zeroInit(ebx, 'CNetMsg_49140c');                                 // decision X2 (ctor sub_463f81 = CNetMsg_49140c)
        if (ebx) {                                                       // 0x4677b4: test ebx, ebx; je 0x4677c1
            ebx = ebx.initNetMsg49140c();                                       // 0x4677b8..0x4677ba: mov ecx, ebx; call 0x463f81
        }
        this.addVictoryCondition(ebx);                                            // 0x4677c1..0x4677c4: push ebx; mov ecx, esi; call 0x43c198
        edi = crtOperatorNew(0x4);                                           // 0x4677c9..0x4677cb: push 4; call operator new
        zeroInit(edi, 'CNetMsg_491424');                                 // decision X2 (ctor sub_4640f0 = CNetMsg_491424)
        if (edi) {                                                       // 0x4677d5: test edi, edi; je 0x4677e2
            edi = edi.initNetMsg491424();                                       // 0x4677d9..0x4677db: mov ecx, edi; call 0x4640f0
        }
        this.addVictoryCondition(edi);                                            // 0x4677e2..0x4677e5: push edi; mov ecx, esi; call 0x43c198
        this.markEpisodeLoaded();                                                 // 0x4677ea..0x4677ec: mov ecx, esi; call 0x43b1d8
        return 1;                                                        // 0x4677f4: mov eax, 1
    }

    // Port of sub_43a100 — PseudoC-result/sub_43a100.c; ghidra fcn.0043a100.c; disasm 0x43a100
    // CWorld ctor A (thiscall (this, s0), ret 4 at 0x43a362). Alloc site 0x41e296 in sub_41e140.
    /** Constructor (CWorld). */
    initWorld(arg2: any): any {
        // [ebp-0x14], [ebp-0x10], [ebp-0xc] stack CPtr temporaries (decision X2 / X3)
        const var_14 = zeroInit({}, 'CPtr');
        const var_10 = zeroInit({}, 'CPtr');
        const var_c = zeroInit({}, 'CPtr');
        // 0x43a10b..0x43a11a: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
        // (cdecl; its 0x14 bytes are popped later at 0x43a1d1). 16 CObList, ctor sub_414bc0, no dtor.
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();       // 0x43a11f..0x43a125: lea ecx, [ebx+0x166]; call sub_4208f0
        setClass(this, CWorld);            // 0x43a12a: mov dword [ebx], 0x48d2f0
        this.cellGridRows = 0;                 // 0x43a130
        this.objectTable = 0;                // 0x43a137
        this.objectCount = 0;                // 0x43a13e: mov word [ebx+0x16], 0
        this.notifyContext = 0;               // 0x43a144
        this.notifyCallback = 0;               // 0x43a14e
        // 0x43a158..0x43a15d: push 0; lea ecx, [ebp-0x14]; call sub_402cb0
        const eax_1 = var_14.setValue(0);
        // 0x43a162..0x43a16e: push dword [eax]; lea ecx, [ebp-0x10]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
        this.gameTime.setValueAndCopyTo(var_10, eax_1.field_0x0);
        this.syncIntervalMs = 0x3e8;           // 0x43a173: mov dword [ebx+0x16a], 0x3e8
        this.isHost = 0;               // 0x43a17d..0x43a17f: xor ecx, ecx; mov [ebx+0x182], ecx
        this.gameOverFlag = 0;               // 0x43a185
        this.isEpisodeLoaded = 0;               // 0x43a18b
        this.isLocalPlayerJoined = 0;               // 0x43a191
        this.isMapLoaded = 0;               // 0x43a197
        this.initError = 0;               // 0x43a19d
        this.isRelayMode = 1;               // 0x43a1a3..0x43a1a8: mov edx, 1; mov [ebx+0x186], edx
        this.startingMoney = 0;               // 0x43a1ae
        this.lastAppliedSyncPhase = -1;              // 0x43a1b4: mov byte [ebx+0x502], -1 (int8)
        this.eventsPerTickBudget = 1;               // 0x43a1bb: mov [ebx+0x506], edx
        this.isRandomStart = 1;               // 0x43a1c1: mov word [ebx+0x4ca], dx
        this.episodeIndex = 0;               // 0x43a1c8: mov word [ebx+0x50a], cx
        let si: any = 0;                         // 0x43a1cf: mov esi, ecx (0); 0x43a1d1: add esp, 0x14
        do {
            // 0x43a1d4..0x43a1d9: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
            this.categoryFactorTable[si] = toFloat32(fromInt32(0));
            si = i16(si + 1);               // 0x43a1e0: inc si
        } while (u16(si) < 5);              // 0x43a1e2..0x43a1e6: cmp si, 5; jb (unsigned)
        // 0x43a1e8..0x43a1ee: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let cx: any = 0;                         // 0x43a1f4: xor ecx, ecx
        do {
            this.categoryLevels[cx] = 0;       // 0x43a1f6..0x43a1f9: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
            cx = i16(cx + 1);               // 0x43a203: inc cx
        } while (u16(cx) < 6);              // 0x43a205..0x43a209: cmp cx, 6; jb (unsigned)
        // 0x43a20b..0x43a213: call sub_408d10; test ax, ax; jne 0x43a236
        if (lo16u(queryCommError()) === 0) {
            let esi: any = zeroInit(crtOperatorNew(0x28), 'CScheduler');     // 0x43a215..0x43a21f: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
            if (esi) {                      // 0x43a221..0x43a223: test esi, esi; je 0x43a22e
                esi = esi.initScheduler();      // 0x43a225..0x43a22c: mov ecx, esi; call sub_416a97; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a22e
        } else {
            let esi: any = zeroInit(crtOperatorNew(0x30), 'CScheduler10');     // 0x43a236..0x43a240: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
            if (esi) {                      // 0x43a242..0x43a244: test esi, esi; je 0x43a24f
                esi = esi.initScheduler10();      // 0x43a246..0x43a24d: mov ecx, esi; call sub_416f10; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a24f
        }
        // 0x43a255..0x43a25f: push 0x3a980; call operator new (its push is left on the stack until the
        // `add esp, 4` at 0x43a357); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a255: raw buffer of 0xea60 object pointers (§12c), see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;               // 0x43a262
        let esi_2: any = zeroInit(crtOperatorNew(0x20), 'CGameObject_Kind8');       // 0x43a26c..0x43a276: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
        if (esi_2) {                        // 0x43a278..0x43a27a: test esi, esi; je 0x43a286
            esi_2 = esi_2.initGameObjectKind8(this);    // 0x43a27c..0x43a284: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
        }
        this.timerObject = esi_2;           // 0x43a286
        // 0x43a28c..0x43a291: push 0; lea ecx, [ebp-0xc]; call sub_402cb0
        const eax_2 = var_c.setValue(0);
        // 0x43a296..0x43a2a2: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
        this.scheduleEvent(this.timerObject, 1, eax_2.field_0x0);
        // 0x43a2a7..0x43a2af: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 1;               // 0x43a2b2: mov word [ebx+0x18a], 1
        this.syncPhase = 0;               // 0x43a2bb: mov byte [ebx+0x1a6], 0
        this.playerCount = 1;               // 0x43a2c2: mov word [ebx+0x18c], 1
        this.phaseAckCount = 0;               // 0x43a2cb: mov word [ebx+0x18e], 0
        this.isLocalTurnDone = 0;               // 0x43a2d4..0x43a2d6: xor ecx, ecx; mov [ebx+0x192], ecx
        this.localSessionId = 0;               // 0x43a2dc
        let edi: any = zeroInit(crtOperatorNew(0x114), 'CGameInput_Packet');        // 0x43a2e2..0x43a2ef: push 0x114; call operator new; add esp, 4; decision X2 (ctor sub_405176 = CGameInput_Packet)
        if (edi) {                          // 0x43a2f1..0x43a2f3: test edi, edi; je 0x43a302
            // 0x43a2f5..0x43a300: push dword [ebp+8]; push ebx; mov ecx, edi; call sub_405176; mov edi, eax
            edi = edi.initGameInputPacket(this, arg2);
        }
        this.commandInput = edi;             // 0x43a302
        let var_8: any = zeroInit(crtOperatorNew(0x110), 'CGameOutput_Text');      // 0x43a308..0x43a317: push 0x110; call operator new; add esp, 4; [ebp-8] = eax; decision X2 (ctor sub_4053d4 = CGameOutput_Text)
        if (var_8) {                        // 0x43a315 / 0x43a31a: test eax, eax; je 0x43a329
            // 0x43a31c..0x43a326: push dword [ebp+8]; mov ecx, eax; call sub_4053d4; [ebp-8] = eax
            var_8 = var_8.initGameOutputText(arg2);
        }
        this.commandOutput = var_8;           // 0x43a329..0x43a32c
        let var_4: any = zeroInit(crtOperatorNew(0x10), 'CControl_Id50');       // 0x43a332..0x43a33e: push 0x10; call operator new; add esp, 4; [ebp-4] = eax; decision X2 (ctor sub_404a80 = CControl_Id50)
        if (var_4) {                        // 0x43a33c / 0x43a341: test eax, eax; je 0x43a34d
            var_4 = var_4.initControlId50();      // 0x43a343..0x43a34a: mov ecx, eax; call sub_404a80; [ebp-4] = eax
        }
        // 0x43a34d..0x43a352: push dword [ebp-4]; mov ecx, ebx; call sub_43b297 (ret 4)
        this.issueCommand(var_4);
        // 0x43a357: add esp, 4 (pops the 0x3a980 push of 0x43a255)
        return this;                        // 0x43a35a: mov eax, ebx
    }

    // Port of sub_43a365 — PseudoC-result/sub_43a365.c; ghidra fcn.0043a365.c; disasm 0x43a365
    // CWorld ctor B (thiscall (this, s0, s1), ret 8 at 0x43a5a4). s1 is never read (the only caller,
    // 0x41e3fe, pushes 0). Alloc site 0x41e3f0 in sub_41e140.
    /** Constructor (CWorld). */
    initWorldB(arg2: any, arg3: any): any {
        // [ebp-0x10], [ebp-0xc], [ebp-0x8] stack CPtr temporaries (decision X2 / X3)
        const var_10 = zeroInit({}, 'CPtr');
        const var_c = zeroInit({}, 'CPtr');
        const var_8 = zeroInit({}, 'CPtr');
        // 0x43a370..0x43a37f: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
        // (cdecl; popped at 0x43a436)
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();       // 0x43a384..0x43a38a: lea ecx, [ebx+0x166]; call sub_4208f0
        setClass(this, CWorld);            // 0x43a38f: mov dword [ebx], 0x48d2f0
        this.cellGridRows = 0;                 // 0x43a395
        this.objectTable = 0;                // 0x43a39c
        this.objectCount = 0;                // 0x43a3a3: mov word [ebx+0x16], 0
        this.notifyContext = 0;               // 0x43a3a9
        this.notifyCallback = 0;               // 0x43a3b3
        // 0x43a3bd..0x43a3c2: push 0; lea ecx, [ebp-0x10]; call sub_402cb0
        const eax_1 = var_10.setValue(0);
        // 0x43a3c7..0x43a3d3: push dword [eax]; lea ecx, [ebp-0xc]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
        this.gameTime.setValueAndCopyTo(var_c, eax_1.field_0x0);
        this.syncIntervalMs = 0x3e8;           // 0x43a3d8: mov dword [ebx+0x16a], 0x3e8
        this.isHost = 0;               // 0x43a3e2..0x43a3e4: xor ecx, ecx; mov [ebx+0x182], ecx
        this.gameOverFlag = 0;               // 0x43a3ea
        this.isEpisodeLoaded = 0;               // 0x43a3f0
        this.isLocalPlayerJoined = 0;               // 0x43a3f6
        this.isMapLoaded = 0;               // 0x43a3fc
        this.initError = 0;               // 0x43a402
        this.isRelayMode = 1;               // 0x43a408..0x43a40d: mov edx, 1; mov [ebx+0x186], edx
        this.startingMoney = 0;               // 0x43a413
        this.lastAppliedSyncPhase = -1;              // 0x43a419: mov byte [ebx+0x502], -1 (int8)
        this.eventsPerTickBudget = 1;               // 0x43a420: mov [ebx+0x506], edx
        this.isRandomStart = 1;               // 0x43a426: mov word [ebx+0x4ca], dx
        this.episodeIndex = 0;               // 0x43a42d: mov word [ebx+0x50a], cx
        let si: any = 0;                         // 0x43a434: mov esi, ecx (0); 0x43a436: add esp, 0x14
        do {
            // 0x43a439..0x43a43e: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
            this.categoryFactorTable[si] = toFloat32(fromInt32(0));
            si = i16(si + 1);               // 0x43a445: inc si
        } while (u16(si) < 5);              // 0x43a447..0x43a44b: cmp si, 5; jb (unsigned)
        // 0x43a44d..0x43a453: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let cx: any = 0;                         // 0x43a459: xor ecx, ecx
        do {
            this.categoryLevels[cx] = 0;       // 0x43a45b..0x43a45e: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
            cx = i16(cx + 1);               // 0x43a468: inc cx
        } while (u16(cx) < 6);              // 0x43a46a..0x43a46e: cmp cx, 6; jb (unsigned)
        // 0x43a470..0x43a478: call sub_408d10; test ax, ax; jne 0x43a49b
        if (lo16u(queryCommError()) === 0) {
            let esi: any = zeroInit(crtOperatorNew(0x28), 'CScheduler');     // 0x43a47a..0x43a484: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
            if (esi) {                      // 0x43a486..0x43a488: test esi, esi; je 0x43a493
                esi = esi.initScheduler();      // 0x43a48a..0x43a491: mov ecx, esi; call sub_416a97; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a493
        } else {
            let esi: any = zeroInit(crtOperatorNew(0x30), 'CScheduler10');     // 0x43a49b..0x43a4a5: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
            if (esi) {                      // 0x43a4a7..0x43a4a9: test esi, esi; je 0x43a4b4
                esi = esi.initScheduler10();      // 0x43a4ab..0x43a4b2: mov ecx, esi; call sub_416f10; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a4b4
        }
        // 0x43a4ba..0x43a4c4: push 0x3a980; call operator new (its push is left on the stack and is
        // popped by the `add esp, 8` at 0x43a599); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a4ba: raw buffer of 0xea60 object pointers (§12c), see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;               // 0x43a4c7
        let esi_2: any = zeroInit(crtOperatorNew(0x20), 'CGameObject_Kind8');       // 0x43a4d1..0x43a4db: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
        if (esi_2) {                        // 0x43a4dd..0x43a4df: test esi, esi; je 0x43a4eb
            esi_2 = esi_2.initGameObjectKind8(this);    // 0x43a4e1..0x43a4e9: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
        }
        this.timerObject = esi_2;           // 0x43a4eb
        // 0x43a4f1..0x43a4f6: push 0; lea ecx, [ebp-0x8]; call sub_402cb0
        const eax_2 = var_8.setValue(0);
        // 0x43a4fb..0x43a507: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
        this.scheduleEvent(this.timerObject, 1, eax_2.field_0x0);
        // 0x43a50c..0x43a514: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 0;               // 0x43a517..0x43a519: xor ecx, ecx; mov word [ebx+0x18a], cx
        this.syncPhase = 0;               // 0x43a520: mov byte [ebx+0x1a6], cl
        this.playerCount = 1;               // 0x43a526: mov word [ebx+0x18c], 1
        this.phaseAckCount = 0;               // 0x43a52f: mov word [ebx+0x18e], cx
        this.isLocalTurnDone = 0;               // 0x43a536
        this.localSessionId = 0;               // 0x43a53c
        let edi: any = zeroInit(crtOperatorNew(0x114), 'CGameInput_Packet');        // 0x43a542..0x43a54f: push 0x114; call operator new; add esp, 4; decision X2 (ctor sub_405176 = CGameInput_Packet)
        if (edi) {                          // 0x43a551..0x43a553: test edi, edi; je 0x43a562
            // 0x43a555..0x43a560: push dword [ebp+8]; push ebx; mov ecx, edi; call sub_405176; mov edi, eax
            edi = edi.initGameInputPacket(this, arg2);
        }
        this.commandInput = edi;             // 0x43a562
        let var_4: any = zeroInit(crtOperatorNew(0x110), 'CGameOutput_Text');      // 0x43a568..0x43a577: push 0x110; call operator new; add esp, 4; [ebp-4] = eax; decision X2 (ctor sub_4053d4 = CGameOutput_Text)
        if (var_4) {                        // 0x43a575 / 0x43a57a: test eax, eax; je 0x43a589
            // 0x43a57c..0x43a586: push dword [ebp+8]; mov ecx, eax; call sub_4053d4; [ebp-4] = eax
            var_4 = var_4.initGameOutputText(arg2);
        }
        this.commandOutput = var_4;           // 0x43a589..0x43a58c
        // 0x43a592..0x43a594: push 1; call sub_46c310 (sleep(seconds), crt-library.md; reads only
        // [esp+4] = 1). 0x43a599: add esp, 8 pops this push and the 0x3a980 push of 0x43a4ba.
        crtSleep(1);
        return this;                        // 0x43a59c: mov eax, ebx
    }

    // Port of sub_43a5a7 — PseudoC-result/sub_43a5a7.c; ghidra fcn.0043a5a7.c; disasm 0x43a5a7
    // CWorld ctor C (thiscall (this, s0, s1, s2), ret 0xc at 0x43a7bd). s1 ([ebp+0xc]) is never read.
    // Alloc sites 0x41c087 in sub_41bf1c and 0x41e638 in sub_41e590.
    /** Constructor (CWorld). */
    initWorldC(arg2: any, arg3: any, arg4: any): any {
        // [ebp-0xc], [ebp-0x8], [ebp-0x4] stack CPtr temporaries (decision X2 / X3)
        const var_c = zeroInit({}, 'CPtr');
        const var_8 = zeroInit({}, 'CPtr');
        const var_4 = zeroInit({}, 'CPtr');
        // 0x43a5b1..0x43a5c0: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
        // (cdecl; popped at 0x43a674)
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();       // 0x43a5c5..0x43a5cb: lea ecx, [ebx+0x166]; call sub_4208f0
        setClass(this, CWorld);            // 0x43a5d0: mov dword [ebx], 0x48d2f0
        this.cellGridRows = 0;                 // 0x43a5d6
        this.objectTable = 0;                // 0x43a5dd
        this.objectCount = 0;                // 0x43a5e4: mov word [ebx+0x16], 0
        this.notifyContext = 0;               // 0x43a5ea
        this.notifyCallback = 0;               // 0x43a5f4
        // 0x43a5fe..0x43a603: push 0; lea ecx, [ebp-0xc]; call sub_402cb0
        const eax_1 = var_c.setValue(0);
        // 0x43a608..0x43a614: push dword [eax]; lea ecx, [ebp-0x8]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
        this.gameTime.setValueAndCopyTo(var_8, eax_1.field_0x0);
        this.syncIntervalMs = 0x3e8;           // 0x43a619: mov dword [ebx+0x16a], 0x3e8
        this.isHost = arg2 | 0;        // 0x43a623..0x43a626: mov ecx, [ebp+8]; mov [ebx+0x182], ecx
        this.gameOverFlag = 0;               // 0x43a62c..0x43a62e: xor ecx, ecx; mov [ebx+0x16e], ecx
        this.isEpisodeLoaded = 0;               // 0x43a634
        this.isLocalPlayerJoined = 0;               // 0x43a63a
        this.isMapLoaded = 0;               // 0x43a640
        this.isRelayMode = 1;               // 0x43a646..0x43a64b: mov edx, 1; mov [ebx+0x186], edx
        this.startingMoney = 0;               // 0x43a651
        this.lastAppliedSyncPhase = -1;              // 0x43a657: mov byte [ebx+0x502], -1 (int8)
        this.eventsPerTickBudget = 1;               // 0x43a65e: mov [ebx+0x506], edx
        this.isRandomStart = 1;               // 0x43a664: mov word [ebx+0x4ca], dx
        this.episodeIndex = 0;               // 0x43a66b: mov word [ebx+0x50a], cx
        let si: any = 0;                         // 0x43a672: mov esi, ecx (0); 0x43a674: add esp, 0x14
        do {
            // 0x43a677..0x43a67c: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
            this.categoryFactorTable[si] = toFloat32(fromInt32(0));
            si = i16(si + 1);               // 0x43a683: inc si
        } while (u16(si) < 5);              // 0x43a685..0x43a689: cmp si, 5; jb (unsigned)
        // 0x43a68b..0x43a691: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
        this.categoryFactorTable[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
        let cx: any = 0;                         // 0x43a697: xor ecx, ecx
        do {
            this.categoryLevels[cx] = 0;       // 0x43a699..0x43a69c: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
            cx = i16(cx + 1);               // 0x43a6a6: inc cx
        } while (u16(cx) < 6);              // 0x43a6a8..0x43a6ac: cmp cx, 6; jb (unsigned)
        // 0x43a6ae..0x43a6b6: call sub_408d10; test ax, ax; jne 0x43a6d9
        if (lo16u(queryCommError()) === 0) {
            let esi: any = zeroInit(crtOperatorNew(0x28), 'CScheduler');     // 0x43a6b8..0x43a6c2: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
            if (esi) {                      // 0x43a6c4..0x43a6c6: test esi, esi; je 0x43a6d1
                esi = esi.initScheduler();      // 0x43a6c8..0x43a6cf: mov ecx, esi; call sub_416a97; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a6d1
        } else {
            let esi: any = zeroInit(crtOperatorNew(0x30), 'CScheduler10');     // 0x43a6d9..0x43a6e3: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
            if (esi) {                      // 0x43a6e5..0x43a6e7: test esi, esi; je 0x43a6f2
                esi = esi.initScheduler10();      // 0x43a6e9..0x43a6f0: mov ecx, esi; call sub_416f10; mov esi, eax
            }
            this.scheduler = esi;         // 0x43a6f2
        }
        // 0x43a6f8..0x43a702: push 0x3a980; call operator new (its push is popped by the `add esp, 4`
        // at 0x43a755); object table, not initialised (WorldScheduler.md §B.3)
        // operator new(0x3a980) @0x43a6f8: raw buffer of 0xea60 object pointers (§12c), see the file header
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;               // 0x43a705
        let esi_2: any = zeroInit(crtOperatorNew(0x20), 'CGameObject_Kind8');       // 0x43a70f..0x43a719: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
        if (esi_2) {                        // 0x43a71b..0x43a71d: test esi, esi; je 0x43a729
            esi_2 = esi_2.initGameObjectKind8(this);    // 0x43a71f..0x43a727: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
        }
        this.timerObject = esi_2;           // 0x43a729
        // 0x43a72f..0x43a734: push 0; lea ecx, [ebp-0x4]; call sub_402cb0
        const eax_2 = var_4.setValue(0);
        // 0x43a739..0x43a745: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
        this.scheduleEvent(this.timerObject, 1, eax_2.field_0x0);
        // 0x43a74a..0x43a752: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
        this.scheduler.seekFirstEvent();
        // 0x43a755: add esp, 4
        if (arg4 === 0) {                   // 0x43a758..0x43a75c: cmp dword [ebp+0x10], 0; jne 0x43a7b6
            this.isRelayMode = 0;           // 0x43a75e
            if (this.isHost !== 0) {   // 0x43a768..0x43a76f: cmp dword [ebx+0x182], 0; je 0x43a77c
                this.localPlayerNumber = 1;       // 0x43a771: mov word [ebx+0x18a], 1
            } else {
                this.localPlayerNumber = 0;       // 0x43a77c: mov word [ebx+0x18a], 0
            }
            this.syncPhase = 0;           // 0x43a785: mov byte [ebx+0x1a6], 0
            this.playerCount = 1;           // 0x43a78c: mov word [ebx+0x18c], 1
            this.phaseAckCount = 0;           // 0x43a795: mov word [ebx+0x18e], 0
            this.isLocalTurnDone = 0;           // 0x43a79e..0x43a7a0: xor eax, eax; mov [ebx+0x192], eax
            this.localSessionId = 0;           // 0x43a7a6
            this.isLocalPlayerJoined = 1;           // 0x43a7ac: mov dword [ebx+0x19e], 1
        }
        return this;                        // 0x43a7b6: mov eax, ebx
    }

    // Port of sub_404c80 — PseudoC-result/sub_404c80.c; ghidra fcn.00404c80.c; disasm 0x404c80
    // thiscall (this), ret (0x404c93). Returns dword +0x196.
    /** Returns the local session id stored at +0x196. */
    getLocalSessionId(): any {
        return this.localSessionId;            // 0x404c8a: mov eax, [eax+0x196]
    }

    // Port of sub_414cb0 — PseudoC-result/sub_414cb0.c; ghidra fcn.00414cb0.c; disasm 0x414cb0
    // thiscall (this, s0 = index (read as word), s1 = float32), ret 8 (0x414ccb).
    /** Stores a float32 factor into the per-category factor array at +0x4d6. */
    setCategoryFactor(category: any, factor: any): any {
        const st0 = fromDouble(factor);       // 0x414cb7: fld dword [ebp+0xc] (s1 holds a float32 value; exact, §12a)
        // 0x414cba: movsx eax, word [ebp+8]; 0x414cc1: fstp dword [ecx + 4*eax + 0x4d6]
        this.categoryFactorTable[i16(category)] = toFloat32(st0);
        // eax = movsx index (0x414cba); no caller uses it
        return i16(category);
    }

    // Port of sub_41f140 — PseudoC-result/sub_41f140.c; ghidra fcn.0041f140.c; disasm 0x41f140
    // thiscall (this), ret (0x41f153). Returns dword +0x4ee.
    /** Returns the init error value at +0x4ee checked right after construction. */
    getInitError(): any {
        return this.initError;            // 0x41f14a: mov eax, [eax+0x4ee]
    }

    // Port of sub_43b1a0 — PseudoC-result/sub_43b1a0.c; ghidra fcn.0043b1a0.c; disasm 0x43b1a0
    // thiscall (this), ret (0x43b1d7). Sets ready flag B (+0x19e); when A, B and C are all set, notifies
    // callback(0, 0x400).
    /** Sets ready flag B; notifies callback(0, 0x400) when all three ready flags are set. */
    markLocalPlayerJoined(): any {
        let eax: any = 1;                        // 0x43b1a6: mov eax, 1
        this.isLocalPlayerJoined = eax;              // 0x43b1ab: mov [ebx+0x19e], eax
        // 0x43b1b1..0x43b1c5: cmp dword [ebx+0x19a], 0; je; test eax, eax; je; cmp dword [ebx+0x1a2], 0; je 0x43b1d5
        if (this.isEpisodeLoaded !== 0 && eax !== 0 && this.isMapLoaded !== 0) {
            // 0x43b1c7..0x43b1d0: push 0x400; push 0; mov ecx, ebx; call sub_43b271
            eax = this.invokeNotifyCallback(0, 0x400);
        }
        return eax;                         // eax = 1 (0x43b1a6) or sub_43b271's return
    }

    // Port of sub_43b500 — PseudoC-result/sub_43b500.c; ghidra fcn.0043b500.c; disasm 0x43b500
    // thiscall (this, s0), ret 4 (0x43b5ab). Adds a player: issues CControl_Id07, CControl_Id02 ("Player")
    // and CControl_Id19 commands with the incremented player counter (+0x18c).
    /** Host only: issues player-creation commands with the next player number for a session. */
    addNetworkPlayer(sessionId: any): any {
        // 0x43b509..0x43b510: cmp dword [ebx+0x182], 0; je 0x43b5a5
        if (this.isHost !== 0) {
            // 0x43b516..0x43b520: push 0x18; call operator new; add esp, 4; mov esi, eax
            let esi: any = zeroInit(crtOperatorNew(0x18), 'CControl_Id07');  // decision X2 (ctor sub_4049e0 = CControl_Id07)
            if (esi) {                      // 0x43b522..0x43b524: test esi, esi; je 0x43b541
                this.playerCount = i16(this.playerCount + 1);     // 0x43b526: inc word [ebx+0x18c]
                // 0x43b52d..0x43b53a: mov cx, word [ebx+0x18c]; push ecx; push [ebp+8]; mov ecx, esi; call sub_4049e0
                // (upper half of the ecx slot is stale; sub_4049e0 reads only the word: 0x4049ff mov ax, word [ebp+0xc])
                esi = esi.initControlId07(sessionId, this.playerCount);   // 0x43b53f: mov esi, eax
            }
            this.issueCommand(esi);           // 0x43b541..0x43b544: push esi; mov ecx, ebx; call sub_43b297
            // 0x43b549..0x43b553: push 0x78; call operator new; add esp, 4; mov edi, eax
            let edi: any = zeroInit(crtOperatorNew(0x78), 'CControl_Id02');  // decision X2 (ctor sub_404352 = CControl_Id02)
            if (edi) {                      // 0x43b555..0x43b557: test edi, edi; je 0x43b56f
                // 0x43b559..0x43b568: push 0x48d2ac ("Player", _globals.md); push 0; push dword [ebx+0x18c];
                // mov ecx, edi; call sub_404352. The dword push spans +0x18e; per decision X1 it is ported as
                // the 16-bit field (sub_404352 reads only the word: 0x40436b mov ax, word [ebp+8]).
                edi = edi.initControlId02(this.playerCount, 0, 0x48d2ac);    // 0x43b56d: mov edi, eax
            }
            this.issueCommand(edi);           // 0x43b56f..0x43b572: push edi; mov ecx, ebx; call sub_43b297
            // 0x43b577..0x43b583: push 0x18; call operator new; add esp, 4; test eax, eax; mov [ebp-0x4], eax
            let var_4: any = zeroInit(crtOperatorNew(0x18), 'CControl_Id19');    // decision X2 (ctor sub_43c340 = CControl_Id19)
            if (var_4) {                    // 0x43b586: je 0x43b59b
                // 0x43b588..0x43b593: push dword [ebx+0x18c]; push [ebp+8]; mov ecx, eax; call sub_43c340.
                // The dword push spans +0x18e; per decision X1 it is ported as the 16-bit field (sub_43c340
                // forwards it to sub_4049e0, which reads only the word).
                var_4 = var_4.initControlId19(sessionId, this.playerCount);   // 0x43b598: mov [ebp-0x4], eax
            }
            this.issueCommand(var_4);         // 0x43b59b..0x43b5a0: push [ebp-0x4]; mov ecx, ebx; call sub_43b297
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Port of sub_43b5b0 — PseudoC-result/sub_43b5b0.c; ghidra fcn.0043b5b0.c; disasm 0x43b5b0
    // thiscall (this, s0, s1 (read as word)), ret 8 (0x43b5d5).
    /** Client only: stores the player number when the session id matches the local one. */
    assignLocalPlayerNumber(sessionId: any, playerNumber: any): any {
        // 0x43b5b5..0x43b5bc: cmp dword [edx+0x182], 0; jne 0x43b5d4
        if (this.isHost === 0) {
            // 0x43b5be..0x43b5c7: mov eax, [edx+0x196]; cmp eax, [ebp+8]; jne 0x43b5d4
            if ((this.localSessionId | 0) === (sessionId | 0)) {
                this.localPlayerNumber = lo16s(playerNumber);  // 0x43b5c9..0x43b5cd: mov ax, word [ebp+0xc]; mov word [edx+0x18a], ax
            }
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
    }

    // Port of sub_43b626 — PseudoC-result/sub_43b626.c; ghidra fcn.0043b626.c; disasm 0x43b626
    // thiscall (this, s0 = target object), ret 4 (0x43b674). Schedules a CCommand_Id42 for this object
    // sub_416790() * 0x384 minutes from time 0 (code 1).
    /** Schedules a CCommand_Id42 for the player 0x3c*0x384 time units from time 0. */
    schedulePlayerTimeoutCommand(player: any): any {
        const var_4 = zeroInit({}, 'CPtr'); // [ebp-0x4]: stack CPtr temporary (decision X2 / X3)
        // 0x43b630..0x43b63a: push 0x28; call operator new; add esp, 4; mov ebx, eax
        let ebx: any = zeroInit(crtOperatorNew(0x28), 'CCommand_Id42');  // decision X2 (ctor sub_429620 = CCommand_Id42)
        if (ebx) {                          // 0x43b63c..0x43b63e: test ebx, ebx; je 0x43b64f
            // 0x43b640..0x43b64d: push [ebp+8]; push [ebp-0x8]; mov ecx, ebx; call sub_429620; mov ebx, eax
            ebx = ebx.initCommandId42(this, player);
        }

        // 0x43b64f..0x43b65a: call sub_416790; imul eax, eax, 0x384; push eax
        const eax_1 = Math.imul(getBaseTimeInterval(), 0x384);
        const eax_2 = var_4.setValue(eax_1); // 0x43b65b..0x43b65e: lea ecx, [ebp-0x4]; call sub_402cb0
        // 0x43b663..0x43b66b: push dword [eax]; push 1; push ebx; mov ecx, [ebp-0x8]; call sub_43af10
        return this.scheduleEvent(ebx, 1, eax_2.field_0x0);
    }

    // Port of sub_43bff1 — PseudoC-result/sub_43bff1.c; ghidra fcn.0043bff1.c; disasm 0x43bff1
    // thiscall (this, s0 = id (read as word)), ret 4 (0x43c023 / 0x43c03d). Returns the first object of
    // list 2 whose vt+0x88 equals the id (16-bit compare), or 0.
    /** Returns the first list-2 object whose vt+0x88 id matches (16-bit), or 0. */
    findPlayerById(playerId: any): any {
        const di = lo16u(playerId);             // 0x43bffb: mov di, word [ebp+8]
        // 0x43bfff..0x43c008: push 0; push 4; push 2; mov ecx, [ebp-0x4]; call sub_43aef0 (ret 4: pops only the 2).
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
        const esi = this.getCategoryList(2);   // 0x43c00d: mov esi, eax
        let ebx: any = esi.seek(4, 0);   // 0x43c00f..0x43c015: mov ecx, esi; call [edx]; mov ebx, eax
        // 0x43c017..0x43c019: test ebx, ebx; jne 0x43c026
        while (ebx !== 0) {
            // 0x43c026..0x43c033: mov ecx, ebx; call [edx+0x88]; cmp ax, di; jne 0x43c040
            if (lo16u(ebx.getPlayerNumber()) === di) {
                return ebx;                 // 0x43c035: mov eax, ebx
            }
            // 0x43c040..0x43c04a: push 0; push 5; mov ecx, esi; call [edx]; mov ebx, eax
            ebx = esi.seek(5, 0);
            // 0x43c04c..0x43c050: test ebx, ebx; jne 0x43c026; jmp 0x43c01b
        }
        return 0;                           // 0x43c01b: xor eax, eax
    }

    // Port of sub_43c052 — PseudoC-result/sub_43c052.c; ghidra fcn.0043c052.c; disasm 0x43c052
    // thiscall (this, s0 = id, s1 = flag (read as word)), ret 8 (0x43c110). Finds the list-2 object with
    // that id; if it is alive, prints message 0x13/6 (flag != 0) or 0x13/7 and removes it (sub_43b711).
    /** Prints a left/dropped message for a live player with that id and removes it. */
    dropPlayerById(playerId: any, reasonFlag: any): any {
        const var_200 = new Int8Array(0x100);   // [ebp-0x200] stack char[0x100]
        const var_100 = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43c055: sub esp, 0x204)
        // 0x43c063..0x43c071: push dword [ebp+8]; mov ecx, [ebp-0x204]; call sub_43bff1 (ret 4); mov ebx, eax
        const ebx = this.findPlayerById(playerId);
        const esi = ro_i32(0x48d2d0);       // 0x43c073: mov esi, [0x48d2d0] (_globals.json 0x48d2d0: read-only, init -1)
        if (ebx === 0) {                    // 0x43c079..0x43c07b: test ebx, ebx; je 0x43c10b
            return ebx;                     // eax = ebx = 0 (0x43c071)
        }

        // 0x43c081..0x43c08a: mov ecx, ebx; mov edx, [ebx]; call [edx+0x54]; test eax, eax; je 0x43c10b
        const eax_54 = ebx.isAlive();
        if (eax_54 === 0) {
            return eax_54;                  // eax = 0 (the vt+0x54 result)
        }

        // 0x43c08c..0x43c091: cmp word [ebp+0xc], 0; je 0x43c0ca
        if (lo16u(reasonFlag) !== 0) {
            // 0x43c093..0x43c09a: mov ecx, ebx; call [edx+0x74]; push eax
            const eax_name = ebx.getName();
            // 0x43c09b..0x43c0a4: push 6; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/6)
            const eax_fmt = G.data_4a0cc0.getString(0x13, 6);
            // 0x43c0a9..0x43c0b1: push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c (sprintf).
            // Stack-sharing (_abi.md §8): the name pushed at 0x43c09a is sprintf's 3rd slot.
            sprintf(var_200, eax_fmt, eax_name);
            // 0x43c0b6..0x43c0c5: lea ecx, [ebp-0x200]; push ecx; push esi; push 1; call sub_408a70; add esp, 0x18
            postGameMessage(1, esi, var_200);
        } else {
            // 0x43c0ca..0x43c0d1: mov ecx, ebx; call [edx+0x74]; push eax
            const eax_name = ebx.getName();
            // 0x43c0d2..0x43c0db: push 7; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/7)
            const eax_fmt = G.data_4a0cc0.getString(0x13, 7);
            // 0x43c0e0..0x43c0e8: push eax; lea ecx, [ebp-0x100]; push ecx; call sub_46956c (sprintf).
            // Stack-sharing (_abi.md §8): the name pushed at 0x43c0d1 is sprintf's 3rd slot.
            sprintf(var_100, eax_fmt, eax_name);
            // 0x43c0ed..0x43c0fc: lea ecx, [ebp-0x100]; push ecx; push esi; push 1; call sub_408a70; add esp, 0x18
            postGameMessage(1, esi, var_100);
        }

        // 0x43c0ff..0x43c106: push ebx; mov ecx, [ebp-0x204]; call sub_43b711 (ret 4); eax not written afterwards
        return this.removePlayerAndCheckVictory(ebx);
    }

    // Port of sub_43c130 — PseudoC-result/sub_43c130.c; ghidra fcn.0043c130.c; disasm 0x43c130
    // thiscall (this, s0 = index (full dword), s1 = value (read as word)), ret 8 (0x43c14c). ax-only return.
    /** Stores a 16-bit level into the per-category level array at +0x4f2. */
    setCategoryLevel(category: any, level: any): any {
        const ax = lo16s(level);             // 0x43c137: mov ax, word [ebp+0xc]
        this.categoryLevels[category] = ax;         // 0x43c13e..0x43c141: mov edx, [ebp-0x4]; mov word [edx+2*ecx+0x4f2], ax
        // ax-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
        return lo16u(ax);
    }


}

// Port of sub_43ad83 — PseudoC-result/sub_43ad83.c; ghidra fcn.0043ad83.c; disasm 0x43ad83
// No register or stack inputs (_abi.json params []; does not read ecx). Returns rand() / 0x3fff.
/** Returns rand() / 0x3fff, used as a random tie-break (mostly 0 or 1). */
export function randomCoinFlip() {
    const eax = rand();           // 0x43ad86: call sub_46afb4 (rand)
    // 0x43ad8b..0x43ad91: mov ecx, 0x3fff; cdq; idiv ecx (signed, truncating; quotient in eax)
    return (eax / 0x3fff) | 0;
}

// Port of sub_43b187 — PseudoC-result/sub_43b187.c; ghidra fcn.0043b187.c; disasm 0x43b187
// stdcall-style (s0 = n (read as word)), ret 4 (0x43b199); does not read ecx. Returns rand() % n.
/** Returns rand() modulo the int16 limit. */
export function randomBelow(limit: any) {
    const eax = rand();           // 0x43b18a: call sub_46afb4 (rand)
    const ecx = lo16s(limit);            // 0x43b18f: movsx ecx, word [ebp+8]
    // 0x43b193..0x43b196: cdq; idiv ecx; mov eax, edx (signed remainder)
    return irem32(eax, ecx, 0x43b194);
}

// Port of sub_43b5d8 — PseudoC-result/sub_43b5d8.c; ghidra fcn.0043b5d8.c; disasm 0x43b5d8
// thiscall (this), ret (0x43b625). No direct call site (_abi.json Q10: ecx taken as the param).
/** Notifies, posts the local defeat message and removes the local player, checking victory. */
export function eliminateLocalPlayer(world: any) {
    const ebx = world;                   // 0x43b5dd: mov ebx, ecx
    const esi = ro_i32(0x48d2bc);       // 0x43b5df: mov esi, [0x48d2bc] (read-only, 0xffffffff, _globals.md)
    // 0x43b5e5: push 0x1000 — stays on the stack across sub_43c184 (which pops nothing) and becomes
    // the s1 slot of sub_43b271 (stack sharing, _conventions.md §7a)
    const eax_1 = ebx.getLocalPlayer();      // 0x43b5ea..0x43b5ec: mov ecx, ebx; call sub_43c184
    // 0x43b5f1..0x43b5f4: push eax; mov ecx, ebx; call sub_43b271 (ret 8: pops eax and the 0x1000 of 0x43b5e5)
    ebx.invokeNotifyCallback(eax_1, 0x1000);
    // 0x43b5f9..0x43b602: push 0; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string table)
    const eax_2 = G.data_4a0cc0.getString(0x13, 0);
    // 0x43b607..0x43b60b: push eax; push esi; push 2; call sub_408a70 (cdecl; 3 slots popped by the
    // add esp, 0xc at 0x43b61f)
    postGameMessage(2, esi, eax_2);
    const eax_3 = ebx.getLocalPlayer();      // 0x43b610..0x43b612: mov ecx, ebx; call sub_43c184
    // 0x43b617..0x43b61a: push eax; mov ecx, ebx; call sub_43b711 (ret 4)
    return ebx.removePlayerAndCheckVictory(eax_3);      // eax = sub_43b711's return (0x43b61f..0x43b625 leave it)
}

// Port of sub_43bb25 — PseudoC-result/sub_43bb25.c; ghidra fcn.0043bb25.c; disasm 0x43bb25
// thiscall (this, s0 = object, s1), ret 8 (0x43bbe0). _abi.json q10_ecx_added (no direct call site).
// Spiral search like sub_43b955; the condition is vt+0x15c(s1) != 0 and vt+0x130 == 0.
/** Spiral search from an object for an unoccupied grid object the mobile may enter. */
export function findEnterableFreeCellNearObject(world: any, arg2: any, mobile: any) {
    const esi = world;                   // 0x43bb2e: mov esi, ecx
    // 0x43bb30..0x43bb38: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
    const var_18 = arg2.getPosition();
    let var_10: any = 1;                     // 0x43bb3b: mov word [ebp-0x10], 1
    let var_8: any = -1;                     // 0x43bb41: mov word [ebp-0x8], 0xffff
    for (;;) {
        // 0x43bb47..0x43bb4f: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bbf9 (signed)
        if (!(var_8 > var_10)) {
            const var_c = i16(var_10 + hi16s(var_18));  // 0x43bb55..0x43bb58: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax
            let var_a: any = i16(var_8 + lo16s(var_18));     // 0x43bb5c..0x43bb63: add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax
            const var_6 = i16(var_8 + hi16s(var_18));   // 0x43bb67..0x43bb6e: add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax
            const var_4 = i16(var_10 + lo16s(var_18));  // 0x43bb72..0x43bb79: add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax
            do {
                // 0x43bb7d..0x43bb85: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bbeb (signed)
                if (!(var_8 > var_10)) {
                    let di: any = var_6;     // 0x43bb87: mov di, word [ebp-0x6]
                    do {
                        // 0x43bb8b..0x43bb93: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                        const var_14 = pack16(var_a, di);
                        // 0x43bb97..0x43bba3: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bbe3
                        if (esi.isCellInMapBounds(var_14) !== 0) {
                            // 0x43bba5..0x43bbad: push dword [ebp+0xc]; push dword [ebp-0x14]; mov ecx, esi; call sub_43ab00 (ret 4)
                            // 0x43bbb2..0x43bbba: push eax; mov ecx, esi; call [edx+0x4] (sub_43ab22, ret 4); mov ebx, eax
                            const ebx = esi.getObjectById(esi.getCellObjectId(var_14));
                            // 0x43bbbc..0x43bbc8: mov ecx, ebx; call [edx+0x15c]; test eax, eax; je 0x43bbe3.
                            // Stack-sharing (§7a): s1 pushed at 0x43bba5 survives sub_43ab00 and [edx+0x4] and is the
                            // stack arg of [edx+0x15c] (its targets in _vtables.json, e.g. sub_402c10, take (ecx, s0), ret 4).
                            // ebx is always a grid object, i.e. a sub_402870 class (see sub_43b955: the grid holds only ids of
                            // objects whose vt+0xc returns 1). Their +0x15c targets (sub_402c10, sub_42a143, sub_432e13,
                            // sub_432e80, sub_420c80, sub_422e57) all take one stack slot (ret 4), so s1 is consumed here;
                            // the 0-slot target sub_42b500 belongs to mobiles, which are never in the grid.
                            // 0x43bbca..0x43bbd6: mov ecx, ebx; call [edx+0x130]; test eax, eax; jne 0x43bbe3
                            if (ebx.canBeEnteredBy(mobile) !== 0 && ebx.getFirstOccupant() === 0) {
                                return ebx;     // 0x43bbd8: mov eax, ebx
                            }
                        }
                        di = i16(di + 1);       // 0x43bbe3: inc di
                    } while (di <= var_c);      // 0x43bbe5..0x43bbe9: cmp di, word [ebp-0xc]; jle 0x43bb8b (signed)
                }
                var_a = i16(var_a + 1);         // 0x43bbeb: inc word [ebp-0xa]
                // 0x43bbef..0x43bbf7: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43bb7d (signed)
            } while (var_4 >= var_a);
        }
        var_8 = i16(var_8 - 1);         // 0x43bbf9: dec word [ebp-0x8]
        var_10 = i16(var_10 + 1);       // 0x43bbfd: inc word [ebp-0x10]; 0x43bc01: jmp 0x43bb47
    }
}

// Port of sub_43c300 — PseudoC-result/sub_43c300.c; ghidra fcn.0043c300.c; disasm 0x43c300
// thiscall; ecx = &CWorld+0x1a (the embedded CObList[0x10] array, WorldScheduler.md line 622; only call
// 0x43a864), i.e. the JS Array field_0x1a. Destroys the 16 elements with the deleting dtor sub_414c40.
/** Destroys the world's 16 embedded CObList elements. */
export function destroyWorldObListArray(obLists: any) {
    const var_4 = obLists;                                  // 0x43c304: mov [ebp-0x4], ecx
    // 0x43c307..0x43c313: push 0x414c40; push 0x10; push 0x14; push [ebp-0x4]; call sub_46b7c4 (__vec_dtor)
    // -> (p, size 0x14, count 0x10, dtor 0x414c40)
    crtVecDtor(var_4, 0x14, 0x10, 0x414c40);            // 0x43c318: add esp, 0x10
    return; // eax not set: original returns caller's stale eax (0x43c31e)
}
