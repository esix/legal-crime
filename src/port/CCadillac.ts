// CCadillac — vtable 0x48563c, base CCharacter (0x485320), size 0x10c (docs/specs/structs/Mobiles.md §1, §6).
// Batch B_42edf0. Strict port of: sub_42edf0 (ctor), sub_42ee30, sub_42ee90, sub_42ef07, sub_42f003, sub_42f0e0
// (with its jump-table fragment sub_42f10a ported inline), sub_42f10a (fragment, throwing stub), sub_42f138,
// sub_42f1b0, sub_42f1d3, sub_42f220, sub_42f270, sub_42f370, sub_42f3c2, sub_42f475, sub_42f494, sub_42f4e0,
// sub_42f540, sub_42fd30.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCadillac" + bases): field_0xfc = Array(4) of passenger pointers (own field,
// Mobiles.md §6); inherited field_0x8 world, field_0x14 owner player, field_0x28 host, field_0x2c packed x | y<<16
// (G1: lo16s = x, hi16s = y), field_0x34 int16 countdown, field_0x38 int32 frame, field_0xb0 int32 unit type,
// field_0xbc int32 action state.
// Read-only image data (_globals.json mutable:false): hotkey chars 0x4842d4 / 0x4842dd (int8), command-panel
// dword tables 0x4842e4 / 0x4844b8 (indexed by unit type). Mutable: 0x4a1368 / 0x4a138c (string pointers set by
// the CCharacter ctor), 0x4a0cc0 (CStringTable instance).
// Jump tables (image dwords, read from Capone.EXE):
//   0x4852d8 (sub_42f0e0, index = (int16)s0, 10) = [42f131 42f131 42f131 42f131 42f131 42f131 42f131 42f131 42f131
//            42f10a]
//   0x485300 (sub_42f494, index = (int16)vt[0x158](), 4) = [42f4cf 42f4cf 42f4cf 42f4cf]
//   0x485310 (sub_42f540, index = field_0xbc - 1, 4) = [42f625 42f5f5 42f5c4 42f595]
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i8, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, idiv32, lo16s, ugt, ult, unported } from "../runtime/mem.js";
import { CCharacter, setClass, randomBelow } from "./classes.ts";
import { crtOperatorNew } from "./crt.js";
import { playGameSound, getAppTicksPerSecond } from "./free_407e51.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x48563c
export class CCadillac extends CCharacter {
    // Port of sub_42ee30 — PseudoC-result/sub_42ee30.c; ghidra fcn.0042ee30.c; disasm 0x42ee30..0x42ee86
    // vtable slot +0x1f8 (can board); thiscall (this, s0 = candidate passenger), ret 4. Returns 1 if the candidate has
    // the same owner (vt+0x78), is not unit type 5 (vt+0x18c), and a passenger slot is free; else 0.
    /** 1 if candidate has same owner, is not a car, and a seat is free. */
    canBoard(passenger: any): any {
      const eax = passenger.getOwner();      // 0x42ee3a..0x42ee3e: ecx = esi; call [vt+0x78]; 0x42ee41: push eax
      const ecx = this.getOwner();      // 0x42ee42..0x42ee49: ecx = ebx; call [vt+0x78]; mov ecx, eax
      if (eax !== ecx) {                      // 0x42ee4b..0x42ee4e: pop eax; cmp eax, ecx; jne 0x42ee81
        return 0;                             // 0x42ee81: xor eax, eax; ret 4
      }
      // 0x42ee50..0x42ee5d: ecx = esi; call [vt+0x18c]; cmp eax, 5; je 0x42ee81
      if (passenger.getUnitType() === 0x5) {
        return 0;                             // 0x42ee81: xor eax, eax; ret 4
      }
      // 0x42ee5f..0x42ee7f: for (dx = 0; dx < 4 (jb); dx++) if (dword [ebx + 4*dx + 0xfc] == 0) return 1
      for (let dx: any = 0; ult(dx, 0x4); dx = (dx + 1) & 0xffff) {
        if (this.field_0xfc[dx] === 0) {       // 0x42ee61..0x42ee6c: movsx eax, dx; cmp dword [ebx+4*eax+0xfc], 0; jne
          return 1;                           // 0x42ee6e: mov eax, 1; ret 4
        }
      }
      return 0;                               // 0x42ee81: xor eax, eax; ret 4
    }

    // Port of sub_42ee90 — PseudoC-result/sub_42ee90.c; ghidra fcn.0042ee90.c; disasm 0x42ee90..0x42ef04
    // vtable slot +0x1fc (board); thiscall (this, s0 = passenger), ret 4. Returns 1 if the passenger was taken in.
    /** Detaches passenger from its host and seats it in the car. */
    boardPassenger(passenger: any): any {
      // 0x42ee9c..0x42eea9: push edi; ecx = esi; call [vt+0x1f8]; test eax, eax; je 0x42eefc
      if (this.canBoard(passenger) === 0) {
        return 0;                             // 0x42eefc: xor eax, eax; ret 4
      }
      // 0x42eeab..0x42eefa: for (bx = 0; bx < 4 (jb); bx++)
      for (let bx: any = 0; ult(bx, 0x4); bx = (bx + 1) & 0xffff) {
        // 0x42eead..0x42eebf: ecx = &[esi + 4*bx + 0xfc]; cmp dword [ecx], 0; [ebp-4] = ecx; jne 0x42eef4
        if (this.field_0xfc[bx] === 0) {
          // 0x42eec1..0x42eec6: push edi; ecx = edi; call [vt+0x12c] (GetHost, pops nothing: the pushed edi stays on
          // the stack as the argument of the following vt+0x84 call)
          const eax = passenger.getHostObject();
          eax.removeOccupant(passenger);         // 0x42eecc..0x42eed0: ecx = eax; call [vt+0x84] (detach edi)
          passenger.setHostObject(this);        // 0x42eed6..0x42eedb: push esi; ecx = edi; call [vt+0x130] (SetHost)
          this.field_0xfc[bx] = passenger;           // 0x42eee1..0x42eee4: ecx = [ebp-4]; mov [ecx], edi
          return 1;                           // 0x42eee6: mov eax, 1; ret 4
        }
      }
      return 0;                               // 0x42eefc: xor eax, eax; ret 4
    }

    // Port of sub_42ef07 — PseudoC-result/sub_42ef07.c; ghidra fcn.0042ef07.c; disasm 0x42ef07..0x42f001
    // vtable slot +0x10 (command panel + portrait); thiscall (this, s0 = panel object, s1 unread), ret 8.
    // sub_437760 / sub_4383b0 do not read ecx (_abi.json); the original loads ecx = s0 before each call.
    // Returns sub_437780's eax.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // 0x42ef11..0x42ef1c: ecx = [esi+8]; call sub_43c184; cmp eax, [esi+0x14]; jne 0x42ef7d
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // 0x42ef1e..0x42ef2c: push 0; ecx = esi; call [vt+0x1c4]; test eax, eax; jne 0x42efd8
        if (this.hasCommandButton(0) !== 0) {
          // ---- 0x42efd8 ---- push movsx byte [0x4842d4]; push [0x4a1368]; push [4*[esi+0xb0] + 0x4842e4];
          // push 0; push 0; ecx = ebx; call sub_4383b0 (ret 0x14); 0x42effe: jmp 0x42ef3b
          setGameHudButton(0, 0, ro_u32(0x4842e4 + this.field_0xb0 * 4), G.data_4a1368, ro_i8(0x4842d4));
        } else {
          clearGameHudButton(0);                      // 0x42ef32..0x42ef36: push 0; ecx = ebx; call sub_437760
        }
        // ---- 0x42ef3b ---- ecx = esi; call [vt+0x204]; test ax, ax; je 0x42ef72
        if (lo16s(this.getPassengerCount()) !== 0) {
          // 0x42ef4a..0x42ef6b: push movsx byte [0x4842dd]; push [0x4a138c]; push [4*[esi+0xb0] + 0x4844b8];
          // push 1; push 9; ecx = ebx; call sub_4383b0 (ret 0x14); 0x42ef70: jmp 0x42ef8f
          setGameHudButton(0x9, 0x1, ro_u32(0x4844b8 + this.field_0xb0 * 4), G.data_4a138c, ro_i8(0x4842dd));
        } else {
          clearGameHudButton(0x1);                    // ---- 0x42ef72 ---- push 1; ecx = ebx; call sub_437760; jmp 0x42ef8f
        }
      } else {
        clearGameHudButton(0);                        // ---- 0x42ef7d ---- push 0; ecx = ebx; call sub_437760
        clearGameHudButton(0x1);                      // 0x42ef86..0x42ef8a: push 1; ecx = ebx; call sub_437760
      }
      // ---- 0x42ef8f ----
      clearGameHudButton(0x2);                        // 0x42ef8f..0x42ef93: push 2; ecx = ebx; call sub_437760
      clearGameHudButton(0x3);                        // 0x42ef98..0x42ef9c: push 3; call sub_437760
      clearGameHudButton(0x4);                        // 0x42efa1..0x42efa5: push 4; call sub_437760
      clearGameHudButton(0x5);                        // 0x42efaa..0x42efae: push 5; call sub_437760
      // 0x42efb3..0x42efc3: push -1; push 0x1e8; push 0x113; ecx = esi; call [vt+0x128]
      // Stack-sharing (_abi.md §8, 0x42efcd, proven): vt+0x128 (sub_42eb70) pops nothing, so the three pushes become
      // sub_437780's s1..s3.
      const eax = this.getPortraitSprite();
      // 0x42efc9..0x42efcd: cwde; push eax; ecx = ebx; call sub_437780 (ret 0x10)
      return surface.drawSprite(lo16s(eax), 0x113, 0x1e8, -1);   // 0x42efd2..0x42efd5: ret 8 (eax = its result)
    }

    // Port of sub_42f003 — PseudoC-result/sub_42f003.c; ghidra fcn.0042f003.c; disasm 0x42f003..0x42f0db
    // vtable slot +0xb0 (command panel, no portrait); thiscall (this, s0 = panel object, s1 unread), ret 8.
    // _abi.json returns "none". sub_437760 / sub_4383b0 do not read ecx; the original loads ecx = s0 before each call.
    drawGroupPanel(surface: any, shiftHeld: any): any {
      // 0x42f00d..0x42f018: ecx = [esi+8]; call sub_43c184; cmp eax, [esi+0x14]; jne 0x42f079
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // 0x42f01a..0x42f028: push 0; ecx = esi; call [vt+0x1c4]; test eax, eax; jne 0x42f0b5
        if (this.hasCommandButton(0) !== 0) {
          // ---- 0x42f0b5 ---- push movsx byte [0x4842d4]; push [0x4a1368]; push [4*[esi+0xb0] + 0x4842e4];
          // push 0; push 0; ecx = ebx; call sub_4383b0 (ret 0x14); 0x42f0db: jmp 0x42f037
          setGameHudButton(0, 0, ro_u32(0x4842e4 + this.field_0xb0 * 4), G.data_4a1368, ro_i8(0x4842d4));
        } else {
          clearGameHudButton(0);                      // 0x42f02e..0x42f032: push 0; ecx = ebx; call sub_437760
        }
        // ---- 0x42f037 ---- ecx = esi; call [vt+0x204]; test ax, ax; je 0x42f06e
        if (lo16s(this.getPassengerCount()) !== 0) {
          // 0x42f046..0x42f067: push movsx byte [0x4842dd]; push [0x4a138c]; push [4*[esi+0xb0] + 0x4844b8];
          // push 1; push 9; ecx = ebx; call sub_4383b0 (ret 0x14); 0x42f06c: jmp 0x42f08b
          setGameHudButton(0x9, 0x1, ro_u32(0x4844b8 + this.field_0xb0 * 4), G.data_4a138c, ro_i8(0x4842dd));
        } else {
          clearGameHudButton(0x1);                    // ---- 0x42f06e ---- push 1; ecx = ebx; call sub_437760; jmp 0x42f08b
        }
      } else {
        clearGameHudButton(0);                        // ---- 0x42f079 ---- push 0; ecx = ebx; call sub_437760
        clearGameHudButton(0x1);                      // 0x42f082..0x42f086: push 1; ecx = ebx; call sub_437760
      }
      // ---- 0x42f08b ----
      clearGameHudButton(0x2);                        // 0x42f08b..0x42f08f: push 2; call sub_437760
      clearGameHudButton(0x3);                        // 0x42f094..0x42f098: push 3; call sub_437760
      clearGameHudButton(0x4);                        // 0x42f09d..0x42f0a1: push 4; call sub_437760
      clearGameHudButton(0x5);                        // 0x42f0a6..0x42f0aa: push 5; call sub_437760
      return;                                 // eax not set: original returns caller's stale eax (0x42f0af..0x42f0b2: ret 8)
    }

    // Port of sub_42f0e0 — PseudoC-result/sub_42f0e0.c (decompiles only the fragment sub_42f10a); ghidra
    // fcn.0042f0e0.c; disasm 0x42f0e0..0x42f135. vtable slot +0xbc (command request); thiscall (this, s0 = command id,
    // read as word), ret 4. The jump-table fragment sub_42f10a is its case body and is ported inline here.
    // `push edi` (0x42f0ec, 0x42f11a) pushes edi whose low word is [ebp+8] (0x42f0e8: mov di, word [ebp+8]) and whose
    // high word is the caller's edi. The callees read that slot only as a word (sub_42f1d3 0x42f1f1
    // `cmp word [ebp+8]`, sub_428752 0x428783 movsx), so the 16-bit di is passed.
    issueCommand(commandId: any): any {
      const di = lo16s(commandId);                 // 0x42f0e8: mov di, word [ebp+8]
      // 0x42f0ec..0x42f0f1: push edi; ecx = esi; call [vt+0x1c0]
      const eax = this.canExecuteCommand(di);
      if (eax === 0) {                        // 0x42f0f7..0x42f0f9: test eax, eax; je 0x42f131
        return eax;                           // 0x42f131..0x42f135: ret 4
      }
      const ebx = di;                         // 0x42f0fb: movsx ebx, di
      if (ugt(ebx, 0x9)) {                    // 0x42f0fe..0x42f101: cmp ebx, 9; ja 0x42f131 (unsigned)
        return eax;
      }
      // 0x42f103: jmp dword [4*ebx + 0x4852d8]
      const tgt = ro_u32(0x4852d8 + 4 * ebx);
      switch (tgt) {
        case 0x42f10a: {                      // ---- 0x42f10a (fragment sub_42f10a), table entry 9 ----
          // 0x42f10a..0x42f111: push 0x28; call sub_46a378 (operator new); add esp, 4; 0x42f114: mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x28), 'CCommand_Id24');   // decision X2 (ctor sub_428752 = CCommand_Id24)
          if (ebx_o) {                        // 0x42f116..0x42f118: test ebx, ebx; je 0x42f128
            // 0x42f11a..0x42f121: push edi; push esi; push [esi+8]; ecx = ebx; call sub_428752 (ret 0xc)
            ebx_o = ebx_o.initCommandId24(this.field_0x8, this, di);   // 0x42f126: mov ebx, eax
          }
          // 0x42f128..0x42f12c: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4)
          return this.field_0x8.issueCommand(ebx_o);   // 0x42f131..0x42f135: ret 4 (eax = its result)
        }
        case 0x42f131:                        // table entries 0-8
          return eax;                         // 0x42f131..0x42f135: ret 4 (eax = vt[0x1c0] result)
        default:
          throw new Error('sub_42f0e0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42f0e0 (jump-table case 9), not an entry point

    // Port of sub_42f138 — PseudoC-result/sub_42f138.c; ghidra fcn.0042f138.c; disasm 0x42f138..0x42f1ac
    // vtable slot +0xc0 (command at cell); thiscall (this, s0 = command id, s1 = packed cell x | y<<16), ret 8.
    // Returns vt[0x1c0]'s result, or sub_43b297's result when a CCommand_Id23 was queued.
    issueCommandAtCell(commandId: any, cellPos: any): any {
      // 0x42f141..0x42f14c: push [ebp+0xc]; [ebp-4] = &ebx->field_0x8; ecx = [ebx+8]; call sub_43ab00 (ret 4)
      const eax_c = this.field_0x8.getCellObjectId(cellPos);
      // 0x42f151..0x42f159: push eax; ecx = [ebx+8]; call [vt+4]; 0x42f15c: mov edi, eax
      const w = this.field_0x8;
      const edi = w.getObjectById(eax_c);
      // 0x42f15e..0x42f165: push dword [ebp+8]; ecx = ebx; call [vt+0x1c0]
      const eax = this.canExecuteCommand(commandId);
      if (eax === 0) {                        // 0x42f16b..0x42f16d: test eax, eax; je 0x42f1a6
        return eax;                           // 0x42f1a6..0x42f1ac: ret 8
      }
      if (lo16s(commandId) !== 0) {                // 0x42f16f..0x42f177: movsx ecx, word [ebp+8]; test ecx, ecx; je 0x42f179; jmp 0x42f1a6
        return eax;                           // 0x42f1a6..0x42f1ac: ret 8
      }
      // ---- 0x42f179 ---- push 0x60; call sub_46a378 (operator new); add esp, 4; 0x42f183: mov esi, eax
      let esi_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
      if (esi_o) {                            // 0x42f185..0x42f187: test esi, esi; je 0x42f19b
        // 0x42f189..0x42f194: push 0; push ebx; push edi; ecx = [ebp-4]; push [ecx]; ecx = esi; call sub_4284b0 (ret 0x10)
        esi_o = esi_o.initCommandId23(this.field_0x8, edi, this, 0);   // 0x42f199: mov esi, eax
      }
      // 0x42f19b..0x42f1a1: push esi; ecx = [[ebp-4]] (world); call sub_43b297 (ret 4)
      return this.field_0x8.issueCommand(esi_o); // 0x42f1a6..0x42f1ac: ret 8 (eax = its result)
    }

    // Port of sub_42f1b0 — PseudoC-result/sub_42f1b0.c; ghidra fcn.0042f1b0.c; disasm 0x42f1b0..0x42f1d2
    // vtable slot +0x204 (passenger count); fastcall (this), plain ret. Returns the number of non-null passengers.
    /** Returns the number of occupied passenger seats (0..4). */
    getPassengerCount(): any {
      let eax: any = 0;                            // 0x42f1b6: xor eax, eax
      let dx: any = 0;                             // 0x42f1b8: cdq (edx = 0)
      do {
        // 0x42f1b9..0x42f1c4: movsx ecx, dx; cmp dword [esi+4*ecx+0xfc], 0; je 0x42f1c8
        if (this.field_0xfc[dx] !== 0) {
          eax = (eax & 0xffff0000) | ((eax + 1) & 0xffff);   // 0x42f1c6: inc ax
        }
        dx = (dx + 1) & 0xffff;               // 0x42f1c8: inc dx
      } while (ult(dx, 0x4));                 // 0x42f1ca..0x42f1ce: cmp dx, 4; jb 0x42f1b9 (unsigned)
      return eax;                             // 0x42f1d0..0x42f1d2: ret (eax upper half is 0 from 0x42f1b6)
    }

    // Port of sub_42f1d3 — PseudoC-result/sub_42f1d3.c; ghidra fcn.0042f1d3.c; disasm 0x42f1d3..0x42f21c
    // vtable slot +0x1c0 (command allowed); thiscall (this, s0 = command id, read as word), ret 4. Returns 1 when the
    // car belongs to the local player, is alive (vt+0x54) and the command is 0, or 9 with passengers aboard.
    canExecuteCommand(commandId: any): any {
      // 0x42f1d9..0x42f1e4: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42f218
      if (this.field_0x8.getLocalPlayer() !== this.field_0x14) {
        return 0;                             // 0x42f218: xor eax, eax; ret 4
      }
      // 0x42f1e6..0x42f1ef: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x42f218
      if (this.isAlive() === 0) {
        return 0;                             // 0x42f218: xor eax, eax; ret 4
      }
      if (lo16s(commandId) !== 0) {                // 0x42f1f1..0x42f1f6: cmp word [ebp+8], 0; je 0x42f20e
        if (lo16s(commandId) !== 0x9) {            // 0x42f1f8..0x42f1fd: cmp word [ebp+8], 9; jne 0x42f218
          return 0;                           // 0x42f218: xor eax, eax; ret 4
        }
        // 0x42f1ff..0x42f20c: ecx = ebx; call [vt+0x204]; test ax, ax; je 0x42f218
        if (lo16s(this.getPassengerCount()) === 0) {
          return 0;                           // 0x42f218: xor eax, eax; ret 4
        }
      }
      return 1;                               // 0x42f20e: mov eax, 1; ret 4
    }

    // Port of sub_42f220 — PseudoC-result/sub_42f220.c; ghidra fcn.0042f220.c; disasm 0x42f220..0x42f269
    // vtable slot +0x1c4 (command enabled); thiscall (this, s0 = command id, read as word), ret 4. Byte-identical in
    // logic to sub_42f1d3 (separate code at its own addresses).
    hasCommandButton(commandId: any): any {
      // 0x42f226..0x42f231: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42f265
      if (this.field_0x8.getLocalPlayer() !== this.field_0x14) {
        return 0;                             // 0x42f265: xor eax, eax; ret 4
      }
      // 0x42f233..0x42f23c: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x42f265
      if (this.isAlive() === 0) {
        return 0;                             // 0x42f265: xor eax, eax; ret 4
      }
      if (lo16s(commandId) !== 0) {                // 0x42f23e..0x42f243: cmp word [ebp+8], 0; je 0x42f25b
        if (lo16s(commandId) !== 0x9) {            // 0x42f245..0x42f24a: cmp word [ebp+8], 9; jne 0x42f265
          return 0;                           // 0x42f265: xor eax, eax; ret 4
        }
        // 0x42f24c..0x42f259: ecx = ebx; call [vt+0x204]; test ax, ax; je 0x42f265
        if (lo16s(this.getPassengerCount()) === 0) {
          return 0;                           // 0x42f265: xor eax, eax; ret 4
        }
      }
      return 1;                               // 0x42f25b: mov eax, 1; ret 4
    }

    // Port of sub_42f270 — PseudoC-result/sub_42f270.c; ghidra fcn.0042f270.c; disasm 0x42f270..0x42f367
    // vtable slot +0xfc (destroyed / killed by s0); thiscall (this, s0 = attacker object or 0), ret 4.
    // Returns vt[0x200]'s eax.
    onDestroyed(killer: any): any {
      const edi = this.getHostObject();     // 0x42f27e..0x42f288: ecx = ebx; call [vt+0x12c] (GetHost); mov edi, eax
      let toC9: any = false;
      // 0x42f28a..0x42f296: ecx = edi; call [vt+0xdc]; test eax, eax; jne 0x42f2c9
      if (edi.isVisible() !== 0) {
        toC9 = true;
      // 0x42f298..0x42f2a4: ecx = esi; call [vt+0xdc]; test eax, eax; jne 0x42f2c9 (esi is not NULL-checked here)
      } else if (killer.isVisible() !== 0) {
        toC9 = true;
      // 0x42f2a6..0x42f2af: ecx = esi; call [vt+0]; cmp eax, 5; jne 0x42f2d5
      } else if (killer.getKind() === 0x5) {
        const eax_h = killer.getHostObject(); // 0x42f2b1..0x42f2b5: ecx = esi; call [vt+0x12c]
        // 0x42f2bb..0x42f2c7: ecx = eax; call [vt+0xdc]; test eax, eax; je 0x42f2d5
        if (eax_h.isVisible() !== 0) {
          toC9 = true;
        }
      }
      if (toC9) {
        // ---- 0x42f2c9 ---- push 0; push 1; call sub_408a92; add esp, 8
        playGameSound(0x1, 0);
      }
      // ---- 0x42f2d5 ----
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr
      // 0x42f2d5..0x42f2e3: lea ecx,[ebp-8]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4); ecx = eax; call sub_403430
      const eax_t = this.field_0x8.copyGameTimeTo(var_8).getValue();
      // 0x42f2e8..0x42f2ed: inc eax; push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); 0x42f2f2: push dword [eax]
      const s2_t = var_4.setValue((eax_t + 1) | 0).field_0x0;
      // 0x42f2f4..0x42f2fa: push 6; push ebx; ecx = [ebx+8]; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 0x6, s2_t);
      this.field_0xbc = 0xc;                   // 0x42f2ff: mov dword [ebx+0xbc], 0xc
      this.field_0x38 = 0;                     // 0x42f309: mov dword [ebx+0x38], 0
      let to3f: any = true;
      if (killer) {                              // 0x42f310..0x42f312: test esi, esi; je 0x42f33f
        // 0x42f314..0x42f31d: ecx = esi; call [vt+0]; cmp eax, 5; jne 0x42f33f
        if (killer.getKind() === 0x5) {
          // 0x42f31f..0x42f32c: ecx = esi; call [vt+0x18c]; cmp eax, 3; jne 0x42f33f
          if (killer.getUnitType() === 0x3) {
            to3f = false;
          }
        }
      }
      if (to3f) {
        // ---- 0x42f33f ---- push 0x50; ecx = [ebx+8] (unread by sub_43b187); call sub_43b187 (ret 4)
        const eax_r = randomBelow(0x50);
        // 0x42f349..0x42f351: add eax, 0x14; push eax; ecx = ebx; call [vt+0x1f4]
        this.damagePassengers((eax_r + 0x14) | 0);
      } else {
        // 0x42f32e..0x42f337: push 0x3e8; ecx = ebx; call [vt+0x1f4]; 0x42f33d: jmp 0x42f357
        this.damagePassengers(0x3e8);
      }
      // ---- 0x42f357 ---- ecx = ebx; call [vt+0x200]
      // UNVERIFIED: for a CCadillac vt+0x200 is sub_42f3c2, whose _abi.json returns is "none", so the eax this
      // function returns is the eax left by sub_42f3c2's last callee (vt+0x134 @0x42f453, vt+0x54 = 0 @0x42f3f3), or,
      // with no passengers, the vtable pointer loaded at 0x42f359 (a pointer, not representable). Never consumed:
      // sub_42f270 is reached only through vt+0xfc (no direct call), and the vt+0xfc sites that push a stack arg
      // (0x42c027, 0x438773) ignore eax; the sites that test eax (0x415488, 0x4160ad, 0x430dc8) push none.
      return this.unloadPassengers();          // 0x42f361..0x42f367: ret 4
    }

    // Port of sub_42f370 — PseudoC-result/sub_42f370.c; ghidra fcn.0042f370.c; disasm 0x42f370..0x42f3bf
    // vtable slot +0x1f4 (damage passengers); thiscall (this, s0 = amount, read as word), ret 4. _abi.json returns
    // "none". Calls each passenger's vt+0xec with (-amount, 0).
    /** Applies damage (vtec with -amount) to every passenger aboard. */
    damagePassengers(amount: any): any {
      // 0x42f37d..0x42f381: mov di, word [ebp+8]; neg edi. Only di is loaded, so edi's upper 16 bits are the caller's
      // stale edi before the 32-bit neg. The callee (CCharacter sub_42bc00 → sub_438710, 0x438717
      // `mov si, word [ebp+8]`) reads the slot only as a word, and the low 16 bits of the neg depend only on di.
      // The stale upper 16 bits are never observed: passengers are boarded only by sub_42ee90 (0x42eee4) after the
      // vt+0x1f8 check sub_42ee30, which calls the candidate's slot +0x18c (0x42ee54). The vtables in _vtables.json
      // that have slot +0x18c (CFootprintObject 0x475c48, CBlockBase 0x47caa8, CCityBlock 0x47cf28, CBusinessBuilding
      // 0x4803cc, CCharacter 0x485320, CCadillac 0x48563c) have +0xec = sub_438710, sub_423800 or sub_42bc00. The
      // last two forward the dword slot (push dword [ebp+8] @0x42380c / @0x42bc11) to sub_438710, which reads it as a
      // word only (mov si, word [ebp+8] @0x438717). -(int16)s0 is passed.
      const edi = (-lo16s(amount)) | 0;
      // 0x42f383..0x42f389: [ebp-0xc] = &esi->field_0xfc
      // 0x42f37b, 0x42f3b1..0x42f3b7: for (bx = 0; bx < 4 (jb); bx++)
      for (let bx: any = 0; ult(bx, 0x4); bx = (bx + 1) & 0xffff) {
        // 0x42f38c..0x42f39e: movsx ecx, bx; shl ecx, 2; edx = [ecx+esi+0xfc]; test edx, edx; [ebp-4] = edx; je 0x42f3b1
        const edx = this.field_0xfc[bx];
        if (edx) {
          // 0x42f3a0..0x42f3ab: push 0; push edi; ecx = [ecx + [ebp-0xc]] (same passenger); call [edx vt+0xec]
          const ecx = this.field_0xfc[bx];
          ecx.adjustHitPoints(edi, 0);
        }
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f3b9..0x42f3bf: ret 4)
    }

    // Port of sub_42f3c2 — PseudoC-result/sub_42f3c2.c; ghidra fcn.0042f3c2.c; disasm 0x42f3c2..0x42f474
    // vtable slot +0x200 (unload passengers); fastcall (this), plain ret. _abi.json returns "none".
    // Every live passenger gets the car's host as host (vt+0x130), is attached to that host (vt+0x80), gets the
    // host's position (vt+0x134), and its slot is cleared.
    /** Drops every live passenger at the car's host cell and clears seats. */
    unloadPassengers(): any {
      // 0x42f3cf: lea ebx, [esi+0xfc]
      // 0x42f3cd, 0x42f462..0x42f468: for (di = 0; di < 4 (jb); di++)
      for (let di: any = 0; ult(di, 0x4); di = (di + 1) & 0xffff) {
        // 0x42f3d5..0x42f3ed: ecx = &[esi + 4*di + 0xfc]; [ebp-0x10] = 4*di; edx = [ecx]; [ebp-0xc] = ecx;
        // test edx, edx; je 0x42f462
        const edx = this.field_0xfc[di];
        if (!edx) continue;
        // 0x42f3ef..0x42f3f8: ecx = edx; call [vt+0x54]; test eax, eax; je 0x42f462
        if (edx.isAlive() === 0) continue;
        const eax_1 = this.getHostObject(); // 0x42f3fa..0x42f3fe: ecx = esi; call [vt+0x12c]; 0x42f404: push eax
        // 0x42f405..0x42f416: ecx = [ebx + 4*di] ([ebp-4] = its address); eax = [[ebp-0xc]] -> vtable; call [vt+0x130]
        const p1 = this.field_0xfc[di];
        p1.setHostObject(eax_1);
        // 0x42f41c..0x42f41f: ecx = [ebp-4]; push dword [ecx] (the passenger; it survives the next call, which pops
        // nothing, and becomes the argument of vt+0x80: _abi.md §8 0x42f42f)
        const s0_80 = this.field_0xfc[di];
        const eax_2 = this.getHostObject(); // 0x42f421..0x42f425: ecx = esi; call [vt+0x12c]
        eax_2.addOccupant(s0_80);     // 0x42f42b..0x42f42f: ecx = eax; call [vt+0x80]
        const eax_3 = this.getHostObject(); // 0x42f435..0x42f439: ecx = esi; call [vt+0x12c]
        const eax_4 = eax_3.getPosition();   // 0x42f43f..0x42f443: ecx = eax; call [vt+0x60]; 0x42f446: push eax
        // 0x42f447..0x42f453: ecx = [[ebp-4]]; edx = [[ebp-0xc]] -> vtable; call [vt+0x134]
        const p2 = this.field_0xfc[di];
        p2.setCellPosition(eax_4);
        this.field_0xfc[di] = 0;               // 0x42f459..0x42f45c: ecx = [ebp-4]; mov dword [ecx], 0
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f46e..0x42f474: ret)
    }

    // Port of sub_42f475 — PseudoC-result/sub_42f475.c; ghidra fcn.0042f475.c; disasm 0x42f475..0x42f491
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 unread), ret 8.
    // _abi.json returns "none". On event 9 it unloads the passengers (vt+0x200).
    handleNotification(eventCode: any, sender: any): any {
      if (lo16s(eventCode) === 0x9) {              // 0x42f47c..0x42f481: cmp word [ebp+8], 9; jne 0x42f48e
        this.unloadPassengers();           // 0x42f483..0x42f488: ecx = [ebp-4]; call [vt+0x200]
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f48e..0x42f491: ret 8)
    }

    // Port of sub_42f494 — PseudoC-result/sub_42f494.c; ghidra fcn.0042f494.c; disasm 0x42f494..0x42f4d9
    // vtable slot +0x150 (tick); thiscall (this, s0, s1 both unread), ret 8. Decrements the countdown field_0x34 by 3
    // (clamped at 0), then returns vt[0x158]'s eax; if its low word is 0..3 the frame field_0x38 is reset first.
    advanceAnimation(tileSet: any, force: any): any {
      // 0x42f49b: lea eax, [esi+0x34]; 0x42f49e: xor ecx, ecx
      if (this.field_0x34 > 0) {               // 0x42f4a0..0x42f4a3: cmp word [eax], cx; jle 0x42f4b4 (signed)
        this.field_0x34 = ((this.field_0x34 + -0x3) << 16) >> 16;   // 0x42f4a5: add word [eax], -3
        if (this.field_0x34 < 0) {             // 0x42f4a9..0x42f4af: mov dx, word [eax]; cmp dx, cx; jns 0x42f4b4
          this.field_0x34 = 0;                 // 0x42f4b1: mov word [eax], cx
        }
      }
      // ---- 0x42f4b4 ---- ecx = esi; call [vt+0x158]
      const eax = this.getAnimationKind();
      const ebx = lo16s(eax);                 // 0x42f4be..0x42f4c0: mov ebx, eax; movsx ebx, bx
      if (ugt(ebx, 0x3)) {                    // 0x42f4c3..0x42f4c6: cmp ebx, 3; ja 0x42f4d6 (unsigned)
        return eax;                           // 0x42f4d6..0x42f4d9: ret 8 (eax = vt[0x158] result)
      }
      // 0x42f4c8: jmp dword [4*ebx + 0x485300]
      const tgt = ro_u32(0x485300 + 4 * ebx);
      switch (tgt) {
        case 0x42f4cf:                        // ---- 0x42f4cf ---- table entries 0-3
          this.field_0x38 = 0;                 // 0x42f4cf: mov dword [esi+0x38], 0
          return eax;                         // 0x42f4d6..0x42f4d9: ret 8 (eax = vt[0x158] result)
        default:
          throw new Error('sub_42f494: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Port of sub_42f4e0 — PseudoC-result/sub_42f4e0.c; ghidra fcn.0042f4e0.c; disasm 0x42f4e0..0x42f53d
    // vtable slot +0x11c; fastcall (this), plain ret. Returns 1 if any live passenger's vt+0x11c is non-zero,
    // otherwise the CCharacter implementation sub_42e454(this).
    isUnderAttack(): any {
      // 0x42f4e8: xor ebx, ebx; 0x42f4ea: jmp 0x42f4f9; 0x42f535..0x42f53b: inc bx; cmp bx, 4; jb 0x42f4f9
      for (let bx: any = 0; ult(bx, 0x4); bx = (bx + 1) & 0xffff) {
        // 0x42f4f9..0x42f50c: ecx = &[esi + 4*bx + 0xfc]; edx = [ecx]; test edx, edx; [ebp-4] = ecx; je 0x42f535
        const edx = this.field_0xfc[bx];
        if (!edx) continue;
        // 0x42f50e..0x42f517: ecx = edx; call [vt+0x54]; test eax, eax; je 0x42f535
        if (edx.isAlive() === 0) continue;
        // 0x42f519..0x42f528: ecx = [[ebp-4]]; call [vt+0x11c]; test eax, eax; je 0x42f535
        const p = this.field_0xfc[bx];
        if (p.isUnderAttack() !== 0) {
          return 1;                           // 0x42f52a: mov eax, 1; ret
        }
      }
      // 0x42f53d: jmp 0x42f4ec; ---- 0x42f4ec ---- ecx = esi; call sub_42e454
      return super.isUnderAttack();                 // 0x42f4f3..0x42f4f8: ret (eax = its result)
    }

    // Port of sub_42f540 — PseudoC-result/sub_42f540.c; ghidra fcn.0042f540.c; disasm 0x42f540..0x42f6dd
    // vtable slot +0x154 (draw offset); thiscall (this, s0 = int32* dx out, s1 = int32* dy out, s2 = flag), ret 0xc.
    // s0 / s1 are refs (§4). Returns the eax left by the taken path (see each return).
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      // 0x42f54e..0x42f55f: movsx ecx, word [esi+0x34]; imul eax, ecx, 0x14; push eax; call sub_408b92; mov ecx, eax;
      // pop eax; cdq; idiv ecx
      const t1 = Math.imul(this.field_0x34, 0x14);
      const d1 = getAppTicksPerSecond();
      // The divisor is never 0 (no #DE): sub_408b92 returns 0xa (0x408bab) or sub_408d80 = 0xa when CApp+0xe89c <= 0
      // (0x408da6) else 0x3f3 / CApp+0xe89c (0x408d99). +0xe89c is written only with 0x7e (0x419465), 0x64 (0x41998d),
      // 0x65 (0x419957, then overwritten) and 0x3f3 / max(3, 0x3f3 / v) with v >= 0x65 (0x419948..0x41997e), i.e.
      // 100..337, so the quotient is 3..10.
      const var_20 = idiv32(t1, d1, 0x42f55f);           // 0x42f561: mov [ebp-0x20], eax
      // 0x42f564..0x42f577: movsx eax, word [esi+0x34]; lea eax, [eax+4*eax]; add eax, eax; push eax; call sub_408b92;
      // mov ecx, eax; pop eax; cdq; idiv ecx
      const t2 = (this.field_0x34 * 5 * 2) | 0;
      const d2 = getAppTicksPerSecond();
      // Divisor never 0: same sub_408b92 bound (3..10 or 0xa) as at 0x42f55f above.
      const var_1c = idiv32(t2, d2, 0x42f577);           // 0x42f579: mov [ebp-0x1c], eax
      // 0x42f57c..0x42f582: mov ebx, [esi+0xbc]; sub ebx, 1
      const ebx = (this.field_0xbc - 1) | 0;
      if (!ugt(ebx, 0x3)) {                   // 0x42f585..0x42f588: cmp ebx, 3; ja 0x42f648 (unsigned)
        // 0x42f58e: jmp dword [4*ebx + 0x485310]
        const tgt = ro_u32(0x485310 + 4 * ebx);
        switch (tgt) {
          case 0x42f595: {                    // ---- 0x42f595 ---- table entry 3 (field_0xbc == 4)
            outDx.set((var_20 + -0xc) | 0);     // 0x42f595..0x42f59b: eax = [ebp-0x20]; add eax, -0xc; mov [edi], eax
            outDy.set(var_1c);                  // 0x42f59d..0x42f5a3: eax = [ebp-0x1c]; mov [ecx], eax
            // 0x42f5a5..0x42f5b3: cmp dword [ebp+0x10], 0; jne 0x42f69e; cmp dword [ebp-0x20], 0xa; jle 0x42f69e
            if (flag === 0 && var_20 > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);   // 0x42f5b9: add dword [edi], -0x14
              outDy.set((outDy.get() + -0xa) | 0);    // 0x42f5bc: add dword [ecx], -0xa
            }
            return var_1c;                    // 0x42f69e..0x42f6a4: ret 0xc (eax = [ebp-0x1c] from 0x42f59d)
          }
          case 0x42f5c4: {                    // ---- 0x42f5c4 ---- table entry 2 (field_0xbc == 3)
            outDx.set((var_20 + 0xb) | 0);      // 0x42f5c4..0x42f5ca: eax = [ebp-0x20]; add eax, 0xb; mov [edi], eax
            const eax = (-var_1c) | 0;        // 0x42f5cc..0x42f5cf: eax = [ebp-0x1c]; neg eax
            outDy.set(eax);                     // 0x42f5d4: mov [ecx], eax
            // 0x42f5d6..0x42f5e4: cmp dword [ebp+0x10], 0; jne 0x42f69e; cmp dword [ebp-0x20], 0xa; jle 0x42f69e
            if (flag === 0 && var_20 > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);   // 0x42f5ea: add dword [edi], -0x14
              outDy.set((outDy.get() + 0xa) | 0);     // 0x42f5ed: add dword [ecx], 0xa
            }
            return eax;                       // 0x42f69e..0x42f6a4: ret 0xc (eax = -[ebp-0x1c])
          }
          case 0x42f5f5: {                    // ---- 0x42f5f5 ---- table entry 1 (field_0xbc == 2)
            // 0x42f5f5..0x42f5fd: eax = [ebp-0x20]; add eax, 0xc; neg eax; mov [edi], eax
            outDx.set((-((var_20 + 0xc) | 0)) | 0);
            const eax = (-var_1c) | 0;        // 0x42f5ff..0x42f602: eax = [ebp-0x1c]; neg eax
            outDy.set(eax);                     // 0x42f607: mov [ecx], eax
            // 0x42f609..0x42f617: cmp dword [ebp+0x10], 0; jne 0x42f69e; cmp dword [ebp-0x20], 0xa; jle 0x42f69e
            if (flag === 0 && var_20 > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);    // 0x42f61d: add dword [edi], 0x14
              outDy.set((outDy.get() + 0xa) | 0);     // 0x42f620: add dword [ecx], 0xa
            }
            return eax;                       // 0x42f69e..0x42f6a4: ret 0xc (eax = -[ebp-0x1c])
          }
          case 0x42f625: {                    // ---- 0x42f625 ---- table entry 0 (field_0xbc == 1)
            outDx.set((0xb - var_20) | 0);      // 0x42f625..0x42f62d: mov ecx, 0xb; sub ecx, [ebp-0x20]; mov [edi], ecx
            outDy.set(var_1c);                  // 0x42f632: mov [ecx], eax (eax = [ebp-0x1c] since 0x42f579)
            // 0x42f634..0x42f63e: cmp dword [ebp+0x10], 0; jne 0x42f69e; cmp dword [ebp-0x20], 0xa; jle 0x42f69e
            if (flag === 0 && var_20 > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);    // 0x42f640: add dword [edi], 0x14
              outDy.set((outDy.get() + -0xa) | 0);    // 0x42f643: add dword [ecx], -0xa
            }
            return var_1c;                    // 0x42f69e..0x42f6a4: ret 0xc (eax = [ebp-0x1c])
          }
          default:
            throw new Error('sub_42f540: unexpected jump-table target 0x' + tgt.toString(16));
        }
      }
      // ---- 0x42f648 ---- ecx = [esi+0x28] (host); call [vt+0x8c]; mov ebx, eax
      const host = this.field_0x28;
      const ebx_o = host.getParentBlock();
      // 0x42f655..0x42f662: ecx = ebx; call [vt+0x170]; [ebp-0x18] = eax; [ebp-0x14] = edx
      // The block's slot +0x170 (CBlockBase sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json returns: edx:eax,
      // §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16, y1 hi16) @0x4209da.
      const [var_18, var_14] = ebx_o.getBlockRect();
      // ebx_o is always a CCityBlock (vtable 0x47cf28), whose +0x170 is sub_4209d0. ebx_o comes from
      // the host's vt+0x8c: sub_4029a0 (`mov eax, [this+0x40]` @0x4029aa) for static objects, sub_424080 (forwards to
      // its own host @0x42408f) for mobiles; +0x40 is written only by the ctor (0, @0x40280a) and slot +0x13c
      // sub_402b90 @0x402b9d, whose live callers pass a CCityBlock (0x4204ae, 0x43aad3). Full proof: CCharacter_part4.js
      // sub_42d8d0 at 0x42e2f2. A NULL block faults at the vtable load above in the original and throws here.
      let toCe: any;
      // 0x42f665..0x42f66d: movsx ecx, word [ebp-0x16]; movsx edx, word [esi+0x2c]; [ebp-0x10] = ecx
      const var_10 = hi16s(var_18);
      let ecx: any = (var_10 - lo16s(this.field_0x2c)) | 0;   // 0x42f670: sub ecx, edx
      // 0x42f672..0x42f67a: movsx edx, word [ebp-0x12]; movsx eax, word [esi+0x2e]; sub edx, eax
      let edx: any = (hi16s(var_14) - hi16s(this.field_0x2c)) | 0;
      if (ecx > edx) {                        // 0x42f67c..0x42f67e: cmp ecx, edx; jle 0x42f6a7 (signed)
        ecx = (ecx + edx) | 0;                // 0x42f680: add ecx, edx
        // 0x42f682..0x42f689: edx = [ebp-0x10]; movsx eax, word [ebp-0x18]; sub edx, eax
        edx = (var_10 - lo16s(var_18)) | 0;
        toCe = ecx >= edx;                    // 0x42f68b..0x42f68d: cmp ecx, edx; jge 0x42f6ce (signed)
      } else {
        // ---- 0x42f6a7 ---- movsx ecx, word [ebp-0x16]; movsx edx, word [esi+0x2c]; [ebp-4] = ecx; sub ecx, edx
        const var_4 = hi16s(var_18);
        ecx = (var_4 - lo16s(this.field_0x2c)) | 0;
        // 0x42f6b4..0x42f6be: movsx edx, word [ebp-0x12]; movsx eax, word [esi+0x2e]; sub edx, eax; add ecx, edx
        edx = (hi16s(var_14) - hi16s(this.field_0x2c)) | 0;
        ecx = (ecx + edx) | 0;
        // 0x42f6c0..0x42f6c9: edx = [ebp-4]; movsx eax, word [ebp-0x18]; sub edx, eax; inc edx
        edx = (((var_4 - lo16s(var_18)) | 0) + 1) | 0;
        toCe = !(ecx >= edx);                 // 0x42f6ca..0x42f6cc: cmp ecx, edx; jge 0x42f68f (signed)
      }
      if (toCe) {
        outDx.set(0xb);                         // ---- 0x42f6ce ---- mov dword [edi], 0xb
        outDy.set(0);                           // 0x42f6d7: mov dword [eax], 0
        return outDy;                           // 0x42f6dd: jmp 0x42f69e; ret 0xc (eax = s1 pointer)
      }
      outDx.set(-0xc);                          // ---- 0x42f68f ---- mov dword [edi], 0xfffffff4
      outDy.set(0);                             // 0x42f698: mov dword [eax], 0
      return outDy;                             // 0x42f69e..0x42f6a4: ret 0xc (eax = s1 pointer)
    }

    // Port of sub_42fd30 — PseudoC-result/sub_42fd30.c; ghidra fcn.0042fd30.c; disasm 0x42fd30..0x42fd42
    // vtable slot +0x18 (GetName); Q1: takes ecx (arg1, unread). Returns the string-table entry (0x23, 0).
    getTypeName(): any {
      // 0x42fd33..0x42fd3c: push 0; push 0x23; ecx = 0x4a0cc0; call sub_467000 (ret 8)
      return G.data_4a0cc0.getString(0x23, 0);   // 0x42fd41..0x42fd42: ret (eax = its result)
    }

    // Port of sub_42edf0 — PseudoC-result/sub_42edf0.c; ghidra fcn.0042edf0.c; disasm 0x42edf0..0x42ee2c
    // CCadillac ctor; thiscall (this, s0 = world, s1 = host, s2 = player), ret 0xc. Returns this.
    /** Constructor (CCadillac). */
    initCadillac(world: any, host: any, player: any): any {
      // 0x42edf7..0x42ee04: push [ebp+0x10]; push 5; push [ebp+0xc]; push [ebp+8]; ecx = esi; call sub_42a150 (ret 0x10)
      this.initCharacter(world, host, 0x5, player);
      setClass(this, CCadillac);                 // 0x42ee09: mov dword [esi], 0x48563c
      // 0x42ee0f..0x42ee25: for (bx = 0; bx < 4 (jb, unsigned 16-bit); bx++) dword [esi + 4*bx + 0xfc] = 0
      for (let bx: any = 0; ult(bx, 0x4); bx = (bx + 1) & 0xffff) {
        this.field_0xfc[bx] = 0;               // 0x42ee11..0x42ee14: movsx ecx, bx; mov dword [esi+4*ecx+0xfc], 0
      }
      return this;                             // 0x42ee27: mov eax, esi; ret 0xc
    }
}

// Port of sub_42f10a — PseudoC-result/sub_42f10a.c; disasm 0x42f10a
// Not a function: _abi.json "fragment_of": ["sub_42f0e0"]; entry 9 of the jump table at 0x4852d8
// (dispatch 0x42f103 `jmp dword [4*ebx + 0x4852d8]`). Its code is ported inline in sub_42f0e0 above.
export const sub_42f10a = unported('sub_42f10a');
