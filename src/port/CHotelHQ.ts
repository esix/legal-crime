// CHotelHQ (part 1) — vtable 0x477644, base CStaticObject, size 0x50 (StaticBuildings.md "CHotelHQ").
// Batch B_415090. Strict port of: sub_415090, sub_4150d2, sub_415150, sub_415160, sub_4151c5, sub_415258,
// sub_4152b8, sub_4152f0, sub_415d24, sub_415de0, sub_415e07, sub_415ed7, sub_415f20, sub_415fd0.
// Faithful port; see docs/specs/structs/_conventions.md.
// No class derives from vtable 0x477644 (_vtables.json), so `this->vtable` slots below are the
// CHotelHQ targets listed in StaticBuildings.md (e.g. +0x68 = sub_415258, +0x78 = sub_402950).
//
// CHotelHQ — vtable 0x477644, base CStaticObject, size 0x50 (StaticBuildings.md "CHotelHQ"). Batch B_415ff0.
// Faithful port; see docs/specs/structs/_conventions.md.
// No ghidra fcn file exists for these addresses; the disassembly (docs/disasm/capone_text.dis) is primary.
//
// CHotelHQ — extra vtable method (vtable 0x477644). Batch B_extra.
// Faithful port; see docs/specs/structs/_conventions.md.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, u16, ult } from "../runtime/mem.js";
import { fcomSW, fromDouble } from "../runtime/x87.js";
import { CStaticObject, setClass, randomBelow } from "./classes.ts";
import { sprintf, crtFtol, crtOperatorNew } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { postGameMessage, playGameSound } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    // Port of sub_4150d2 — PseudoC-result/sub_4150d2.c; ghidra fcn.004150d2.c (absent); disasm 0x4150d2
    // vtable slot +0x24; fastcall (this), plain ret (0x41514e).
    onAddedToWorld(): any {
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      super.onAddedToWorld();                     // 0x4150db..0x4150dd: ecx = ebx; call sub_438630
      // 0x4150e2..0x4150e6: ecx = ebx; call [vt+0xf8]; 0x4150ec: mov word [ebx+0x20], ax (HP, u16 storage)
      this.field_0x20 = this.getMaxHitPoints() & 0xffff;
      // 0x4150f0..0x4150fc: lea eax,[ebp-8]; push eax; lea eax,[ebx+8]; ecx = [eax]; [ebp-4] = eax (&this->field_0x8,
      // only dereferenced below); call sub_43c150; 0x415101: push dword [eax]
      const s2 = this.field_0x8.copyGameTimeTo(var_8).field_0x0;
      // 0x415103..0x41510b: push 1; push ebx; ecx = *[ebp-4] (= [ebx+8]); call sub_43af10
      this.field_0x8.scheduleEvent(this, 1, s2);
      this.field_0x48 = 0;                  // 0x415110: mov dword [ebx+0x48], 0
      // 0x415117..0x41511f: push 0; push ebx; ecx = *[ebp-4]; call sub_43ae61
      this.field_0x8.addToCategoryList(this, 0);
      // 0x415124..0x415129: ecx = *[ebp-4]; call sub_43c184
      const eax_4 = this.field_0x8.getLocalPlayer();
      if (eax_4 !== this.field_0x14) {      // 0x41512e..0x415131: cmp eax, [ebx+0x14]; jne 0x41514a
        return eax_4;                       // 0x41514a: eax = sub_43c184's result
      }
      // 0x415133..0x41513b: push 4; push ebx; ecx = *[ebp-4]; call sub_43ae61
      this.field_0x8.addToCategoryList(this, 4);
      return this.updateRelation();       // 0x415140..0x415144: ecx = ebx; call [vt+0xe0]; eax = its result
    }

    // Port of sub_415150 — PseudoC-result/sub_415150.c; ghidra fcn.00415150.c (absent); disasm 0x415150
    // vtable slot +0xe8; Q1: vtable-slot target, takes ecx (unread).
    getVisionRadius(): any {
      return 4;                             // 0x415153: mov eax, 0x4
    }

    // Port of sub_415160 — PseudoC-result/sub_415160.c; ghidra fcn.00415160.c (absent); disasm 0x415160
    // vtable slot +0x2c; thiscall (this, s0), ret 4 (0x4151c2); the stack arg is not read.
    onTimerEvent(eventCode: any): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr (decision X2 / X3)
      // 0x415169..0x415174: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x41517d
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        this.scanSurroundings();            // 0x415176..0x41517a: ecx = ebx; call [vt+0x5c]
      }
      const eax_1 = getBaseTimeInterval();           // 0x41517d: call sub_416790 (no inputs)
      // 0x415182..0x41518b: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
      const s1 = var_8.setValue(eax_1).field_0x0;
      // 0x41518d..0x415199: lea eax,[ebp-0xc]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4); push dword [eax]
      const s0 = this.field_0x8.copyGameTimeTo(var_c).field_0x0;
      // 0x41519b..0x4151a0: call sub_402d20 (cdecl); add esp, 8
      const eax_3 = addGameTime(s0, s1);
      // 0x4151a3..0x4151ac: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); push dword [eax]
      const s2 = var_4.setValue(eax_3).field_0x0;
      // 0x4151ae..0x4151b4: push 1; push ebx; ecx = [ebx+8]; call sub_43af10
      this.field_0x8.scheduleEvent(this, 1, s2);
      return 1;                             // 0x4151b9: mov eax, 1
    }

    // Port of sub_4151c5 — PseudoC-result/sub_4151c5.c; ghidra fcn.004151c5.c (absent); disasm 0x4151c5
    // vtable slot +0x74 (SetOwner); thiscall (this, newOwner), ret 4 (0x415255).
    setOwner(owner: any): any {
      const eax = this.field_0x14;          // 0x4151d1: mov eax, [ebx+0x14]
      if (eax === owner) {                   // 0x4151d4..0x4151d7: cmp eax, [ebp+8]; je 0x415251
        return eax;                         // 0x415251: eax = [ebx+0x14]
      }
      // 0x4151d9..0x4151e4: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x415204
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // 0x4151e6..0x4151ef: push 0; push 0x11; ecx = 0x4a0cc0; call sub_467000
        const eax_2 = G.data_4a0cc0.getString(0x11, 0);
        // 0x4151f4..0x4151ff: push eax; push dword [ebx+0x28]; push 1; call sub_408a70; add esp, 0xc
        postGameMessage(1, this.field_0x28, eax_2);
      } else {
        // 0x415204..0x415209: ecx = [ebx+0x14] (old owner); call [vt+0x74]. The player's slot pops nothing
        // (add esp, 0x18 at 0x415243 balances 3 + 3 pushes); 0x41520c: push eax stays as sprintf's 3rd arg (_abi.md §8).
        const eax_3 = this.field_0x14.getName();
        // 0x41520d..0x415216: push 1; push 0x11; ecx = 0x4a0cc0; call sub_467000
        const eax_4 = G.data_4a0cc0.getString(0x11, 1);
        // 0x41521b..0x415223: push eax; lea eax,[ebp-0x100]; push eax; call sub_46956c (sprintf)
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
        const var_100 = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
        sprintf(var_100, eax_4, eax_3);
        // 0x415228..0x415234: lea eax,[ebp-0x100]; push eax; push dword [ebx+0x28]; push 0; call sub_408a70
        postGameMessage(0, this.field_0x28, var_100);
        this.updateRelation();            // 0x415239..0x41523d: ecx = ebx; call [vt+0xe0]
        // 0x415243: add esp, 0x18
      }
      // 0x415246..0x41524c: push dword [ebx+0x14]; ecx = [ebx+8]; call sub_43b677
      return this.field_0x8.eliminatePlayerWithMessage(this.field_0x14);   // eax = its result at 0x415251
    }

    // Port of sub_415258 — PseudoC-result/sub_415258.c; ghidra fcn.00415258.c (absent); disasm 0x415258
    // vtable slot +0x68 (sprite id); fastcall (this), plain ret.
    getSpriteId(): any {
      const eax = this.field_0x18;          // 0x41525e: mov eax, [ebx+0x18]
      // 0x415261..0x41526d: test eax; je / cmp eax,1; je / cmp eax,2; jne 0x415277
      if (eax === 0 || eax === 1 || eax === 2) {
        return 0xd8d;                       // 0x41526f: mov eax, 0xd8d
      }
      if (this.field_0x40 !== 0) {          // 0x415277..0x41527b: cmp dword [ebx+0x40], 0; je 0x4152b0
        // 0x41527d..0x415282: ecx = [ebx+0x40]; call [vt+0x16c]
        const eax_3 = this.field_0x40.getDistrictClass();
        if (eax_3 === 0) {                  // 0x415288..0x41528a: test eax, eax; je 0x415298
          return 0xc1e;                     // 0x415298: mov eax, 0xc1e
        }
        if (eax_3 === 1) {                  // 0x41528c..0x41528f: cmp eax, 1; je 0x4152a0
          return 0xc1d;                     // 0x4152a0: mov eax, 0xc1d
        }
        if (eax_3 === 2) {                  // 0x415291..0x415294: cmp eax, 2; je 0x4152a8
          return 0xc1b;                     // 0x4152a8: mov eax, 0xc1b
        }
      }
      return 0xc19;                         // 0x4152b0: mov eax, 0xc19
    }

    // Port of sub_4152b8 — PseudoC-result/sub_4152b8.c; ghidra fcn.004152b8.c (absent); disasm 0x4152b8
    // vtable slot +0x18 (GetName); fastcall (this), plain ret. Returns a char* (image VA, §4).
    getTypeName(): any {
      if (this.field_0x44 !== 0) {          // 0x4152c2..0x4152c6: cmp dword [eax+0x44], 0; je 0x4152d7
        // 0x4152c8..0x4152cc: movsx ecx, word [eax+0x4c]; mov eax, [4*ecx + 0x4775d0]
        // (ro pointer table data_4775d0, _globals.md B.1: hotel-name char* entries)
        return ro_u32(0x4775d0 + Math.imul(4, (this.field_0x4c << 16) >> 16));
      }
      // 0x4152d7..0x4152e0: push 2; push 0x11; ecx = 0x4a0cc0; call sub_467000
      return G.data_4a0cc0.getString(0x11, 2);
    }

    // Port of sub_4152f0 — PseudoC-result/sub_4152f0.c; ghidra fcn.004152f0.c (absent); disasm 0x4152f0
    // vtable slot +0x10 (draw info panel); thiscall (this, panel, s1), ret 8 (0x4156aa); [ebp+0xc] is not read.
    // ebx = this, edi = [ebp+8] (panel). The 0x200-byte frame holds two char[0x100] buffers:
    // [ebp-0x200] (sprintf target of the bonus lines) and [ebp-0x100] (used at 0x415c9a).
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // UNVERIFIED: original can overflow the 0x100-byte stack buffers [ebp-0x200] / [ebp-0x100] in the
      // sprintf calls below (X8, unbounded sprintf); an overflow of [ebp-0x200] would run into [ebp-0x100].
      const var_200 = new Int8Array(0x100); // stack char[0x100] at [ebp-0x200..ebp-0x101]
      const var_100 = new Int8Array(0x100); // stack char[0x100] at [ebp-0x100..ebp-0x1]
      // 0x415301..0x41530f: xor esi, esi; loop push esi; ecx = edi; call sub_437760; inc esi; cmp esi, 6; jb
      // sub_437760 takes only its stack arg (_abi.json params [s0]); ecx = edi is not read.
      for (let esi: any = 0; ult(esi, 6); esi = (esi + 1) | 0) {
        clearGameHudButton(esi);
      }
      // 0x415311..0x415322: cmp dword [ebx+0x48], 0; jne 0x415328; ecx = [ebx+8]; call sub_43c184;
      // cmp eax, [ebx+0x14]; je 0x4156ad
      if (this.field_0x48 === 0 && this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // ---- 0x4156ad: the local player owns this HQ and no command is pending ----
        // 0x4156ad..0x4156bd: push 0x17; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x17 pushed at 0x4156ad is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_4156ad = this.field_0x8.getLocalPlayer();
        if (esi_4156ad.hasFavoursFor(0x17)) {   // test eax, eax; je 0x415731
          // 0x4156c7: fld dword [0x4773a0] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
          const n_4156ad = crtFtol(fromDouble(ro_f32(0x4773a0)));
          if (n_4156ad > 1) {   // cmp esi, 1; jle (signed)
            // push esi; push 0x3; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4156f0; add esp, 0xc
            sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x3), n_4156ad);
          } else {
            // push 0x4; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415710; add esp, 0x8
            sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x4));
          }
          // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb7; push 0x0; push 0x19; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x41572c
          setGameHudButton(0x19, 0x0, 0xdb7, var_200, 0x72);
        }
        // 0x415731..0x415741: push 0x1b; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1b pushed at 0x415731 is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415731 = this.field_0x8.getLocalPlayer();
        if (esi_415731.hasFavoursFor(0x1b)) {   // test eax, eax; je 0x4157c4
          // 0x41574b..: push 1; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x4157c4 (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(1)) === 0) {
            // 0x41575a: fld dword [0x4773d0] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415731 = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_415731 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x5; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415783; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x5), n_415731);
            } else {
              // push 0x6; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4157a3; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x6));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xadc; push 0x1; push 0x1a; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x4157bf
            setGameHudButton(0x1a, 0x1, 0xadc, var_200, 0x72);
          }
        }
        // 0x4157c4..0x4157d4: push 0x1e; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1e pushed at 0x4157c4 is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_4157c4 = this.field_0x8.getLocalPlayer();
        if (esi_4157c4.hasFavoursFor(0x1e)) {   // test eax, eax; je 0x415858
          // 0x4157de..: push 1; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415858 (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(1)) === 1) {
            // 0x4157ee: fld dword [0x4773f4] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_4157c4 = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_4157c4 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x7; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415817; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x7), n_4157c4);
            } else {
              // push 0x8; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415837; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x8));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xadc; push 0x1; push 0x1a; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415853
            setGameHudButton(0x1a, 0x1, 0xadc, var_200, 0x72);
          }
        }
        // 0x415858..0x415868: push 0x21; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415858 is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415858 = this.field_0x8.getLocalPlayer();
        if (esi_415858.hasFavoursFor(0x21)) {   // test eax, eax; je 0x4158ec
          // 0x415872..: push 1; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x4158ec (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(1)) === 2) {
            // 0x415882: fld dword [0x477418] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415858 = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415858 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x9; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4158ab; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x9), n_415858);
            } else {
              // push 0xa; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4158cb; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xa));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xadc; push 0x1; push 0x1a; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x4158e7
            setGameHudButton(0x1a, 0x1, 0xadc, var_200, 0x72);
          }
        }
        // 0x4158ec..0x4158fc: push 0x1b; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1b pushed at 0x4158ec is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_4158ec = this.field_0x8.getLocalPlayer();
        if (esi_4158ec.hasFavoursFor(0x1b)) {   // test eax, eax; je 0x41597f
          // 0x415906..: push 2; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x41597f (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(2)) === 0) {
            // 0x415915: fld dword [0x4773d0] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_4158ec = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_4158ec > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0xb; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x41593e; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xb), n_4158ec);
            } else {
              // push 0xc; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x41595e; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xc));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae2; push 0x2; push 0x1b; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x41597a
            setGameHudButton(0x1b, 0x2, 0xae2, var_200, 0x72);
          }
        }
        // 0x41597f..0x41598f: push 0x1e; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1e pushed at 0x41597f is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_41597f = this.field_0x8.getLocalPlayer();
        if (esi_41597f.hasFavoursFor(0x1e)) {   // test eax, eax; je 0x415a13
          // 0x415999..: push 2; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415a13 (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(2)) === 1) {
            // 0x4159a9: fld dword [0x4773f4] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_41597f = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_41597f > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0xd; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4159d2; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xd), n_41597f);
            } else {
              // push 0xe; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4159f2; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xe));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae2; push 0x2; push 0x1b; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415a0e
            setGameHudButton(0x1b, 0x2, 0xae2, var_200, 0x72);
          }
        }
        // 0x415a13..0x415a23: push 0x21; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415a13 is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415a13 = this.field_0x8.getLocalPlayer();
        if (esi_415a13.hasFavoursFor(0x21)) {   // test eax, eax; je 0x415aa7
          // 0x415a2d..: push 2; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x415aa7 (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(2)) === 2) {
            // 0x415a3d: fld dword [0x477418] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415a13 = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415a13 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0xf; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415a66; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0xf), n_415a13);
            } else {
              // push 0x10; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415a86; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x10));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae2; push 0x2; push 0x1b; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415aa2
            setGameHudButton(0x1b, 0x2, 0xae2, var_200, 0x72);
          }
        }
        // 0x415aa7..0x415ab7: push 0x1b; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1b pushed at 0x415aa7 is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415aa7 = this.field_0x8.getLocalPlayer();
        if (esi_415aa7.hasFavoursFor(0x1b)) {   // test eax, eax; je 0x415b3a
          // 0x415ac1..: push 3; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x415b3a (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(3)) === 0) {
            // 0x415ad0: fld dword [0x4773d0] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415aa7 = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_415aa7 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x11; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415af9; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x11), n_415aa7);
            } else {
              // push 0x12; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415b19; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x12));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae0; push 0x3; push 0x1c; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415b35
            setGameHudButton(0x1c, 0x3, 0xae0, var_200, 0x72);
          }
        }
        // 0x415b3a..0x415b4a: push 0x1e; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x1e pushed at 0x415b3a is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415b3a = this.field_0x8.getLocalPlayer();
        if (esi_415b3a.hasFavoursFor(0x1e)) {   // test eax, eax; je 0x415bce
          // 0x415b54..: push 3; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415bce (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(3)) === 1) {
            // 0x415b64: fld dword [0x4773f4] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415b3a = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_415b3a > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x13; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415b8d; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x13), n_415b3a);
            } else {
              // push 0x14; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415bad; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x14));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae0; push 0x3; push 0x1c; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415bc9
            setGameHudButton(0x1c, 0x3, 0xae0, var_200, 0x72);
          }
        }
        // 0x415bce..0x415bde: push 0x21; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415bce is vt+0xb8's stack arg (_abi.md §8, proven).
        const esi_415bce = this.field_0x8.getLocalPlayer();
        if (esi_415bce.hasFavoursFor(0x21)) {   // test eax, eax; je 0x415c62
          // 0x415be8..: push 3; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x415c62 (16-bit compare)
          if (u16(this.field_0x8.getCategoryLevel(3)) === 2) {
            // 0x415bf8: fld dword [0x477418] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415bce = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415bce > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x15; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415c21; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x15), n_415bce);
            } else {
              // push 0x16; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415c41; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x16));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xae0; push 0x3; push 0x1c; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415c5d
            setGameHudButton(0x1c, 0x3, 0xae0, var_200, 0x72);
          }
        }
        // 0x415c62..0x415c6d: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x415cc2
        if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
          // 0x415c6f..0x415c79: ecx = ebx; call [vt+0xf4]; push eax (saved across the next call; vt+0xf8 =
          // sub_416750 pops nothing); 0x415c7a..0x415c86: ecx = ebx; call [vt+0xf8]; mov ecx, eax; pop eax
          const eax_f4 = this.getHitPoints();
          const ecx_f8 = this.getMaxHitPoints();
          if (ult(eax_f4, ecx_f8)) {        // 0x415c87..0x415c89: cmp eax, ecx; jae 0x415cc2 (unsigned)
            // 0x415c8b..0x415ca1: push 0x17; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax;
            // lea ecx,[ebp-0x100]; push ecx; call sub_46956c (sprintf)
            sprintf(var_100, G.data_4a0cc0.getString(0x11, 0x17));
            // 0x415ca6..0x415cba: push 0x72; lea ecx,[ebp-0x100]; push ecx; push 0xad6; push 5; push 1;
            // ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0; 0x415cbf: add esp, 8
            setGameHudButton(1, 5, 0xad6, var_100, 0x72);
          }
        }
        // 0x415cc2..0x415cc7: ecx = [ebx+0x14] (owner); call [vt+0x8c]; 0x415ccd: cmp eax, ebx; je 0x415688
        if (this.field_0x14.findHeadquarters() !== this) {
          // 0x415cd5..0x415cd9: ecx = ebx; call [vt+0xa0]; test eax, eax; je 0x415cfe
          let showMsg: any = false;
          if (!this.getCurrentCommand()) {
            showMsg = true;
          } else {
            // 0x415ce3..0x415cf3: ecx = ebx; call [vt+0xa0]; mov esi, eax; ecx = esi; call [vt+0x50]
            const esi_a0 = this.getCurrentCommand();
            // 0x415cf6..0x415cf8: cmp al, 0x16; jne 0x415688 (8-bit compare)
            if ((esi_a0.getFactoryId() & 0xff) === 0x16) {
              showMsg = true;
            }
          }
          if (showMsg) {
            // 0x415cfe..0x415d09: push 0x70; push 0x18; push 0x11; ecx = 0x4a0cc0; call sub_467000 (ret 8).
            // The 0x70 pushed at 0x415cfe survives sub_467000 and is sub_4383b0's 5th arg (_abi.md §8).
            const eax_s = G.data_4a0cc0.getString(0x11, 0x18);
            // 0x415d0e..0x415d1a: push eax; push 0xd45; push 4; push 0xc; ecx = edi (not read); call sub_4383b0
            setGameHudButton(0xc, 4, 0xd45, eax_s, 0x70);
          }
          // 0x415d1f: jmp 0x415688
        }
      } else {
        // ---- 0x415328 ----
        // 0x415328..0x415333: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; je 0x415688
        // 0x415339..0x41533d: cmp dword [ebx+0x18], 5; je 0x415688
        if (this.field_0x8.getLocalPlayer() !== this.field_0x14 && this.field_0x18 !== 5) {
          // 0x415343..0x415353: push 0x11; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0x11 pushed at 0x415343 is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_415343 = this.field_0x8.getLocalPlayer();
          if (esi_415343.hasFavoursFor(0x11)) {   // test eax, eax; je 0x4153d6
            // 0x41535d..: ecx = [ebx+0x14] (owner); call [edx+0x104]; test eax, eax; jne 0x4153d6
            if (!this.field_0x14.isFbiRaidActive()) {
              // 0x41536c: fld dword [0x477358] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
              const n_415343 = crtFtol(fromDouble(ro_f32(0x477358)));
              if (n_415343 > 1) {   // cmp esi, 1; jle (signed)
                // push esi; push 0x19; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415395; add esp, 0xc
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x19), n_415343);
              } else {
                // push 0x1a; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4153b5; add esp, 0x8
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1a));
              }
              // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb5; push 0x0; push 0x14; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x4153d1
              setGameHudButton(0x14, 0x0, 0xdb5, var_200, 0x72);
            }
          }
          // 0x4153d6..0x4153e6: push 0x16; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0x16 pushed at 0x4153d6 is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_4153d6 = this.field_0x8.getLocalPlayer();
          if (esi_4153d6.hasFavoursFor(0x16)) {   // test eax, eax; je 0x415469
            // 0x4153f0..: ecx = [ebx+0x14] (owner); call [edx+0x100]; test eax, eax; jne 0x415469
            if (!this.field_0x14.isInvestigationActive()) {
              // 0x4153ff: fld dword [0x477394] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
              const n_4153d6 = crtFtol(fromDouble(ro_f32(0x477394)));
              if (n_4153d6 > 1) {   // cmp esi, 1; jle (signed)
                // push esi; push 0x1b; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415428; add esp, 0xc
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1b), n_4153d6);
              } else {
                // push 0x1c; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415448; add esp, 0x8
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1c));
              }
              // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb7; push 0x1; push 0x15; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415464
              setGameHudButton(0x15, 0x1, 0xdb7, var_200, 0x72);
            }
          }
          // 0x415469..0x415479: push 0x1a; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0x1a pushed at 0x415469 is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_415469 = this.field_0x8.getLocalPlayer();
          if (esi_415469.hasFavoursFor(0x1a)) {   // test eax, eax; je 0x4154fc
            // 0x415483..: ecx = [ebx+0x14] (owner); call [edx+0xfc]; test eax, eax; jne 0x4154fc
            if (!this.field_0x14.isRumourActive()) {
              // 0x415492: fld dword [0x4773c4] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
              const n_415469 = crtFtol(fromDouble(ro_f32(0x4773c4)));
              if (n_415469 > 1) {   // cmp esi, 1; jle (signed)
                // push esi; push 0x1d; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4154bb; add esp, 0xc
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1d), n_415469);
              } else {
                // push 0x1e; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4154db; add esp, 0x8
                sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1e));
              }
              // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb7; push 0x2; push 0x16; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x4154f7
              setGameHudButton(0x16, 0x2, 0xdb7, var_200, 0x72);
            }
          }
          // 0x4154fc..0x41550c: push 0x20; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0x20 pushed at 0x4154fc is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_4154fc = this.field_0x8.getLocalPlayer();
          if (esi_4154fc.hasFavoursFor(0x20)) {   // test eax, eax; je 0x415580
            // 0x415516: fld dword [0x47740c] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_4154fc = crtFtol(fromDouble(ro_f32(0x47740c)));
            if (n_4154fc > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x1f; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x41553f; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x1f), n_4154fc);
            } else {
              // push 0x20; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x41555f; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x20));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb7; push 0x3; push 0x17; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x41557b
            setGameHudButton(0x17, 0x3, 0xdb7, var_200, 0x72);
          }
          // 0x415580..0x415590: push 0x22; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0x22 pushed at 0x415580 is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_415580 = this.field_0x8.getLocalPlayer();
          if (esi_415580.hasFavoursFor(0x22)) {   // test eax, eax; je 0x415604
            // 0x41559a: fld dword [0x477424] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415580 = crtFtol(fromDouble(ro_f32(0x477424)));
            if (n_415580 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x21; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4155c3; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x21), n_415580);
            } else {
              // push 0x22; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x4155e3; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x22));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb7; push 0x4; push 0x18; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x4155ff
            setGameHudButton(0x18, 0x4, 0xdb7, var_200, 0x72);
          }
          // 0x415604..0x415614: push 0xe; ecx = [ebx+8]; call sub_43c184; mov esi, eax; ecx = esi; call [edx+0xb8].
          // sub_43c184 pops nothing: the 0xe pushed at 0x415604 is vt+0xb8's stack arg (_abi.md §8, proven).
          const esi_415604 = this.field_0x8.getLocalPlayer();
          if (esi_415604.hasFavoursFor(0xe)) {   // test eax, eax; je 0x415688
            // 0x41561e: fld dword [0x477334] (ro float32, _globals.md B.1); call sub_469efb (ST0 -> int32, chop); mov esi, eax
            const n_415604 = crtFtol(fromDouble(ro_f32(0x477334)));
            if (n_415604 > 1) {   // cmp esi, 1; jle (signed)
              // push esi; push 0x23; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415647; add esp, 0xc
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x23), n_415604);
            } else {
              // push 0x24; push 0x11; ecx = 0x4a0cc0; call sub_467000; push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c @0x415667; add esp, 0x8
              sprintf(var_200, G.data_4a0cc0.getString(0x11, 0x24));
            }
            // push 0x72; lea ecx, [ebp-0x200]; push ecx; push 0xdb5; push 0x5; push 0x1d; ecx = edi (not read by sub_4383b0, _abi.json); call sub_4383b0 @0x415683
            setGameHudButton(0x1d, 0x5, 0xdb5, var_200, 0x72);
          }
        }
      }
      // ---- 0x415688 ----
      // 0x415688..0x415698: push -1; push 0x1e8; push 0x113; ecx = ebx; call [vt+0x68].
      // vt+0x68 = sub_415258 pops nothing (plain ret), so the three dwords stay on the stack and become
      // sub_437780's stack args 2..4 (_abi.md §8, 0x41569f).
      const eax_68 = this.getSpriteId();
      // 0x41569b..0x41569f: cwde; push eax; ecx = edi; call sub_437780 (ret 0x10)
      return surface.drawSprite((eax_68 << 16) >> 16, 0x113, 0x1e8, -1);
    }

    // Port of sub_415d24 — PseudoC-result/sub_415d24.c; ghidra fcn.00415d24.c (absent); disasm 0x415d24
    // vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word), ret 4 (0x415ddb).
    issueCommand(commandId: any): any {
      let eax: any = this.field_0x14;            // 0x415d2b: mov eax, [ebx+0x14]
      if (!eax) {                           // 0x415d2e..0x415d30: test eax, eax; je 0x415dd8
        return eax;
      }
      eax = eax.isAlive();          // 0x415d36..0x415d3a: ecx = eax; call [vt+0x54]
      if (!eax) {                           // 0x415d3d..0x415d3f: test eax, eax; je 0x415dd8
        return eax;
      }
      eax = (commandId << 16) >> 16;             // 0x415d45: movsx eax, word [ebp+8]
      if (eax === 1) {                      // 0x415d49..0x415d4c: cmp eax, 1; je 0x415d87
        // 0x415d87..0x415d8e: push 0x30; call sub_46a378 (operator new); add esp, 4
        let esi: any = zeroInit(crtOperatorNew(0x30), 'CCommand_Id30');   // decision X2 (ctor sub_4289a0 = CCommand_Id30)
        if (esi) {                          // 0x415d93..0x415d95: test esi, esi; je 0x415da4
          // 0x415d97..0x415d9d: push ebx; push [ebx+8]; ecx = esi; call sub_4289a0
          esi = esi.initCommandId30(this.field_0x8, this);
        }
        // 0x415da4..0x415da8: push esi; ecx = [ebx+8]; call sub_43b297; 0x415dad: jmp 0x415dd8
        return this.field_0x8.issueCommand(esi);
      }
      // 0x415d4e..0x415d83: cmp eax, 0xc/0x14/0x15/0x16/0x17/0x18/0x1a/0x1b/0x1c/0x19/0x1d; je 0x415daf
      if (eax === 0xc || eax === 0x14 || eax === 0x15 || eax === 0x16 || eax === 0x17 || eax === 0x18 ||
          eax === 0x1a || eax === 0x1b || eax === 0x1c || eax === 0x19 || eax === 0x1d) {
        // 0x415daf..0x415db6: push 0x28; call sub_46a378 (operator new); add esp, 4
        let esi: any = zeroInit(crtOperatorNew(0x28), 'CCommand_Id24');   // decision X2 (ctor sub_428752 = CCommand_Id24)
        if (esi) {                          // 0x415dbb..0x415dbd: test esi, esi; je 0x415dcf
          // 0x415dbf..0x415dc8: push dword [ebp+8]; push ebx; push [ebx+8]; ecx = esi; call sub_428752
          esi = esi.initCommandId24(this.field_0x8, this, commandId);
        }
        // 0x415dcf..0x415dd3: push esi; ecx = [ebx+8]; call sub_43b297
        return this.field_0x8.issueCommand(esi);
      }
      return eax;                           // 0x415d85: jmp 0x415dd8; eax = movsx(word [ebp+8])
    }

    // Port of sub_415de0 — PseudoC-result/sub_415de0.c; ghidra fcn.00415de0.c (absent); disasm 0x415de0
    // vtable slot +0xa8; thiscall (this, panel, s1, s2), ret 0xc (0x415e04).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      // 0x415de7..0x415df4: push -1; push [ebp+0x10]; push [ebp+0xc]; ecx = [ebp-4] (= this); call [vt+0x68].
      // vt+0x68 = sub_415258 pops nothing; the three dwords become sub_437780's stack args 2..4 (_abi.md §8).
      const eax = this.getSpriteId();
      // 0x415df7..0x415dfc: cwde; push eax; ecx = [ebp+8]; call sub_437780
      return tileDrawer.drawSprite((eax << 16) >> 16, x, y, -1);
    }

    // Port of sub_415e07 — PseudoC-result/sub_415e07.c; ghidra fcn.00415e07.c (absent); disasm 0x415e07
    // vtable slot +0xa4 (Draw); thiscall (this, surface, x, y, s3, s4), ret 0x14 (0x415ead); [ebp+0x18] is not read.
    // esi = [ebp+8], edi = [ebp+0xc].
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // 0x415e15..0x415e23: push -1; push [ebp+0x10]; push edi; push [ebp+0x14]; ecx = [ebx+0x40];
      // call [vt+0x174]. That slot pops only the [ebp+0x14] dword (_abi.md §8, 0x415e2d proven), so
      // (edi, [ebp+0x10], -1) stay on the stack as sub_437780's stack args 2..4.
      const p = this.field_0x40;
      const eax_1 = p.getCellSpriteIndex(blockSpriteArg);
      // 0x415e29..0x415e2d: cwde; push eax; ecx = esi; call sub_437780
      const result = tileDrawer.drawSprite((eax_1 << 16) >> 16, x, y, -1);
      if (this.field_0x18 === 0) {          // 0x415e32..0x415e36: cmp dword [ebx+0x18], 0; jne 0x415e5f
        // 0x415e38..0x415e3d: ecx = [ebx+0x40]; call [vt+0x18c]; test eax, eax; je 0x415e93
        if (this.field_0x40.isBlockTimerExpired()) {
          // 0x415e47..0x415e58: push -1; ecx = [ebp+0x10]; add ecx, -0x1e; push ecx; push edi; push 0xdc9;
          // ecx = esi; call sub_437780; 0x415e5d: jmp 0x415ea9
          return tileDrawer.drawSprite(0xdc9, x, (y + -0x1e) | 0, -1);
        }
      } else {
        const ecx = this.field_0x18;        // 0x415e5f: mov ecx, [ebx+0x18]
        if (ecx === 1) {                    // 0x415e62..0x415e65: cmp ecx, 1; je 0x415eb0
          // 0x415eb0..0x415eb5: ecx = [ebx+0x40]; call [vt+0x18c]; test eax, eax; je 0x415e93
          if (this.field_0x40.isBlockTimerExpired()) {
            // 0x415ebf..0x415ed0: push -1; push ([ebp+0x10] - 0x1e); push edi; push 0xdca; ecx = esi; call sub_437780
            return tileDrawer.drawSprite(0xdca, x, (y + -0x1e) | 0, -1);
          }
        } else {
          if (ecx !== 2) {                  // 0x415e67..0x415e6a: cmp ecx, 2; jne 0x415ea9
            return result;                  // 0x415ea9: eax = result of the sub_437780 call at 0x415e2d
          }
          // 0x415e6c..0x415e71: ecx = [ebx+0x40]; call [vt+0x18c]; test eax, eax; je 0x415e93
          if (this.field_0x40.isBlockTimerExpired()) {
            // 0x415e7b..0x415e8c: push -1; push ([ebp+0x10] - 0x1e); push edi; push 0xdcb; ecx = esi; call sub_437780
            return tileDrawer.drawSprite(0xdcb, x, (y + -0x1e) | 0, -1);
          }
        }
      }
      // 0x415e93..0x415ea4: push -1; ecx = [ebp+0x10]; add ecx, -0x1e; push ecx; push edi; push 0xdcc;
      // ecx = esi; call sub_437780
      return tileDrawer.drawSprite(0xdcc, x, (y + -0x1e) | 0, -1);
    }

    // Port of sub_415ed7 — PseudoC-result/sub_415ed7.c; ghidra fcn.00415ed7.c (absent); disasm 0x415ed7
    // vtable slot +0x7c; thiscall (this, s0 = packed map position), ret 4 (0x415f1b).
    // PseudoC's "arg2 @ eax" is only the `push eax` that reserves the local [ebp-0x4] (0x415eda).
    isDistantFromCell(cellPos: any): any {
      // [ebp-0x4]: float local; its initial value is the caller's eax (push eax at 0x415eda), overwritten
      // by the callee before it is read (CStaticObject slot +0x100 = sub_4387f6: `fstp dword [eax]` with
      // eax = [ebp+8] @0x438865..0x438868, returns that pointer).
      const var_4 = localRef(0);   // UNVERIFIED: stale caller eax in the original; never read before the callee writes it
      // 0x415ede..0x415ee4: push [ebp+8]; ecx = [ebx+8]; call sub_43ab00 (map cell object id)
      const eax_1 = this.field_0x8.getCellObjectId(cellPos);
      // 0x415ee9..0x415eef: push eax; ecx = [ebx+8]; call [vt+0x4] (CWorld slot +0x4 = sub_43ab22, object lookup)
      const eax_2 = this.field_0x8.getObjectById(eax_1);
      // 0x415ef2..0x415efb: push eax; lea eax,[ebp-4]; push eax; ecx = ebx; call [vt+0x100]
      const eax_3 = this.getDistanceTo(var_4, eax_2);
      const st0 = fromDouble(eax_3.get());  // 0x415f01: fld dword [eax] (float32 value, exact; §12a)
      // 0x415f03..0x415f0b: fcomp qword [0x477614] (ro float64 2.1, _globals.md B.1); fnstsw ax; sahf
      const sw = fcomSW(st0, fromDouble(ro_f64(0x477614)));
      let eax: any = 1;                          // 0x415f0c: mov eax, 1
      if ((sw & 0x400) !== 0) {             // 0x415f11: jp 0x415f15 (PF = C2: unordered)
        eax = 0;                            // 0x415f15: xor eax, eax
      } else if ((sw & 0x100) === 0) {      // 0x415f13: jb 0x415f17 (CF = C0: value < 2.1)
        eax = 0;                            // 0x415f15: xor eax, eax
      }
      return eax;                           // 0x415f17
    }

    // Port of sub_415f20 — PseudoC-result/sub_415f20.c; ghidra fcn.00415f20.c (absent); disasm 0x415f20
    // vtable slot +0xfc; thiscall (this, s0), ret 4 (0x415fcc); the stack arg is not read.
    onDestroyed(killer: any): any {
      playGameSound(1, 0);                     // 0x415f2d..0x415f36: push 0; push 1; call sub_408a92; add esp, 8
      // 0x415f39..0x415f3c: ecx = [ebx+8]; call sub_43c184; 0x415f41: push eax (saved across the next call;
      // vt+0x78 = sub_402950 pops nothing); 0x415f42..0x415f4b: ecx = ebx; call [vt+0x78]; mov ecx, eax; pop eax
      const eax_1 = this.field_0x8.getLocalPlayer();
      const ecx_1 = this.getOwner();
      if (eax_1 === ecx_1) {                // 0x415f4c..0x415f4e: cmp eax, ecx; jne 0x415f6e
        // 0x415f50..0x415f59: push 0x25; push 0x11; ecx = 0x4a0cc0; call sub_467000
        const eax_3 = G.data_4a0cc0.getString(0x11, 0x25);
        // 0x415f5e..0x415f69: push eax; push dword [ebx+0x28]; push 1; call sub_408a70; add esp, 0xc
        postGameMessage(1, this.field_0x28, eax_3);
      } else {
        // 0x415f6e..0x415f72: ecx = ebx; call [vt+0x78]; mov esi, eax
        const esi = this.getOwner();
        // 0x415f77..0x415f7b: ecx = esi; call [vt+0x74]. The player's slot pops nothing (add esp, 0x18 at
        // 0x415fab balances 3 + 3 pushes); 0x415f7e: push eax stays as sprintf's 3rd arg (_abi.md §8).
        const eax_5 = esi.getName();
        // 0x415f7f..0x415f88: push 0x26; push 0x11; ecx = 0x4a0cc0; call sub_467000
        const eax_6 = G.data_4a0cc0.getString(0x11, 0x26);
        // 0x415f8d..0x415f95: push eax; lea ecx,[ebp-0x100]; push ecx; call sub_46956c (sprintf)
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
        const var_100 = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
        sprintf(var_100, eax_6, eax_5);
        // 0x415f9a..0x415fa6: lea ecx,[ebp-0x100]; push ecx; push dword [ebx+0x28]; push 0; call sub_408a70
        postGameMessage(0, this.field_0x28, var_100);
        // 0x415fab: add esp, 0x18
      }
      // 0x415fae..0x415fb9: ecx = ebx; call [vt+0x78]; push eax; ecx = [ebx+8]; call sub_43b677
      this.field_0x8.eliminatePlayerWithMessage(this.getOwner());
      // 0x415fbe..0x415fc2: push ebx; ecx = [ebx+8]; call sub_43bce0
      return this.field_0x8.replaceBuildingWithEmptyLots(this);
    }

    // Port of sub_415fd0 — PseudoC-result/sub_415fd0.c; ghidra fcn.00415fd0.c (absent); disasm 0x415fd0
    // vtable slot +0xb8; fastcall (this), plain ret.
    getPickHeight(): any {
      let eax: any = 0;                          // 0x415fde: mov eax, 0
      if (this.field_0x18 !== 5) {          // 0x415fda..0x415fe3: cmp dword [eax+0x18], 5; je 0x415fe7
        eax = 0x37;                         // 0x415fe5: mov al, 0x37 (upper bits already 0)
      }
      return eax;
    }

    // Port of sub_415ff0 — PseudoC-result/sub_415ff0.c; ghidra fcn.00415ff0.c (absent); disasm 0x415ff0
    // Vtable slot +0x98 of 0x477644. thiscall (ecx, s0, s1), ret 8 (0x416039). s0 is read as a word
    // (0x415ffb: mov di, word ptr [ebp+0x8]); s1 is an object pointer (0x415fff: mov ebx, [ebp+0xc]).
    // _abi.json returns "eax", but most paths leave whatever the last call put in eax; the local `eax`
    // mirrors the register so each return yields what the original's eax holds at that ret.
    handleNotification(eventCode: any, sender: any): any {
      const di = eventCode & 0xffff;                                  // 0x415ffb: mov di, word ptr [ebp+0x8]
      let ebx: any = sender;                                            // 0x415fff: mov ebx, dword ptr [ebp+0xc]
      // UNVERIFIED: eax on entry is the caller's stale eax. It is returned only on the default path (0x41642c)
      // when di is not 0xd or [esi+0x48] is 0; there `eax` is still unassigned, i.e. a plain `return;`.
      // Never consumed: sub_415ff0 is reached only as slot +0x98 of 0x477644; the only vt+0x98 site pushing two slots
      // (0x4287c9) ignores eax, and the sites that test it (0x45afbb after one push, 0x467087 after none) cannot hold
      // a CHotelHQ (ret 8).
      let eax: any;
      let edi: any;
      let str: any;
      let var_data: any;
      if (di === 0xd) {                                        // 0x416002..0x416006: cmp di, 0xd; jne 0x4163c4
        const ecx_48 = this.field_0x48;                         // 0x41600c: mov ecx, [esi+0x48]
        if (ecx_48 !== 0) {                                    // 0x41600f..0x416011: test ecx, ecx; je 0x4163c4
          eax = ecx_48.getFactoryId();                   // 0x416017..0x416019: call [edx+0x50]
          if ((eax & 0xff) === 0x16) {                         // 0x41601c..0x41601e: cmp al, 0x16; jne 0x4163c4
            eax = this.field_0x48.cancelCommand(); // 0x416024..0x416029: ecx = [esi+0x48]; call [eax+0x7c]
            this.field_0x48 = 0;                                // 0x41602c: mov dword ptr [esi+0x48], 0x0
            return eax;                                        // 0x416033..0x416039: ret 0x8
          }
        }
      }
      // 0x4163c4: compare chain on di (16-bit compares)
      if (di === 0xc) {                                        // 0x4163c4..0x4163c8: cmp di, 0xc; je 0x41603c
        eax = this.field_0x14;                                  // 0x41603c: mov eax, [esi+0x14]
        if (eax !== 0) {                                       // 0x41603f..0x416041: test eax, eax; je 0x416033
          eax = eax.setHeadquarters(this);                    // 0x416043..0x416048: push esi; ecx = eax; call [eax+0x90]
        }
        return eax;                                            // 0x41604e: jmp 0x416033 (ret 0x8)
      }
      if (di === 0x14) {                                       // 0x4163ce..0x4163d2: cmp di, 0x14; je 0x416050
        eax = this.field_0x14.isFbiRaidActive();    // 0x416050..0x416055: ecx = [esi+0x14]; call [edx+0x104]
        if (eax !== 0) return eax;                             // 0x41605b..0x41605d: test eax, eax; jne 0x416033
        eax = ebx.spendFavoursFor(0x11);                     // 0x41605f..0x416065: push 0x11; ecx = ebx; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x41606b..0x41606d: test eax, eax; je 0x416033
        eax = this.field_0x14.startFbiRaid();    // 0x41606f..0x416074: ecx = [esi+0x14]; call [eax+0x118]
        return eax;                                            // 0x41607a: jmp 0x416033
      }
      if (di === 0x15) {                                       // 0x4163d8..0x4163dc: cmp di, 0x15; je 0x41607c
        eax = this.field_0x14.isInvestigationActive();    // 0x41607c..0x416081: call [edx+0x100]
        if (eax !== 0) return eax;                             // 0x416087..0x416089: test eax, eax; jne 0x416033
        eax = ebx.spendFavoursFor(0x16);                     // 0x41608b..0x416091: push 0x16; ecx = ebx; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x416097..0x416099: je 0x416033
        eax = this.field_0x14.startInvestigation();    // 0x41609b..0x4160a0: call [eax+0x10c]
        return eax;                                            // 0x4160a6: jmp 0x416033
      }
      if (di === 0x16) {                                       // 0x4163e2..0x4163e6: cmp di, 0x16; je 0x4160a8
        eax = this.field_0x14.isRumourActive();     // 0x4160a8..0x4160ad: call [edx+0xfc]
        if (eax !== 0) return eax;                             // 0x4160b3..0x4160b5: jne 0x416033
        eax = ebx.spendFavoursFor(0x1a);                     // 0x4160bb..0x4160c1: push 0x1a; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x4160c7..0x4160c9: je 0x416033
        eax = this.field_0x14.startBlackmailRumour();    // 0x4160cf..0x4160d4: call [eax+0x108]
        return eax;                                            // 0x4160da: jmp 0x416033
      }
      if (di === 0x17) {                                       // 0x4163ec..0x4163f0: cmp di, 0x17; je 0x4160df
        eax = ebx.spendFavoursFor(0x20);                     // 0x4160df..0x4160e5: push 0x20; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x4160eb..0x4160ed: je 0x416033
        eax = this.field_0x14.exposeAsSnitch();    // 0x4160f3..0x4160f8: call [eax+0x110]
        return eax;                                            // 0x4160fe: jmp 0x416033
      }
      if (di === 0x18) {                                       // 0x4163f6..0x4163fa: cmp di, 0x18; je 0x416103
        eax = ebx.spendFavoursFor(0x22);                     // 0x416103..0x416109: push 0x22; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x41610f..0x416111: je 0x416033
        eax = this.field_0x14.announceDeath();    // 0x416117..0x41611c: call [eax+0x114]
        return eax;                                            // 0x416122: jmp 0x416033
      }
      if (di === 0x1a) {                                       // 0x416400..0x416404: cmp di, 0x1a; je 0x416127
        // 0x416127..0x416131: push 1; lea ecx, [esi+0x8]; [ebp-0x4] = ecx; ecx = [ecx]; call sub_43c113
        eax = this.field_0x8.getCategoryLevel(1);
        if ((eax & 0xffff) === 0) {                            // 0x416136..0x416139: test ax, ax; jne 0x41614f
          eax = ebx.spendFavoursFor(0x1b);                   // 0x41613b..0x416141: push 0x1b; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x416147..0x416149: test eax, eax; jne 0x4164c4
            var_data = ro_i32(0x47761c);                       // 0x4164c4..0x4164c9: mov eax, [0x47761c]; [ebp-0x38] = eax
            this.field_0x8.setCategoryLevel(1, 1);                   // 0x4164cc..0x4164d3: push 1; push 1; ecx = [esi+0x8]; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x27);       // 0x4164d8..0x4164e1: push 0x27; push 0x11; ecx = 0x4a0cc0; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x4164e6..0x4164ec: push eax; push [ebp-0x38]; push 0; call sub_408a70
            return;                                            // 0x4164f1..0x4164fa: ret 0x8 — eax not set: sub_408a70 returns none (stale eax)
          }
        }
        eax = this.field_0x8.getCategoryLevel(1);                    // 0x41614f..0x416156: push 1; ecx = [[ebp-0x4]]; call sub_43c113
        if ((eax & 0xffff) === 1) {                            // 0x41615b..0x41615f: cmp ax, 0x1; jne 0x416175
          eax = ebx.spendFavoursFor(0x1e);                   // 0x416161..0x416167: push 0x1e; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x41616d..0x41616f: jne 0x4164fd
            var_data = ro_i32(0x477620);                       // 0x4164fd..0x416502: mov eax, [0x477620]; [ebp-0x34] = eax
            this.field_0x8.setCategoryLevel(1, 2);                   // 0x416505..0x41650c: push 2; push 1; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x28);       // 0x416511..0x41651a: push 0x28; push 0x11; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x41651f..0x416525: push eax; push [ebp-0x34]; push 0; call sub_408a70
            return;                                            // 0x41652a..0x416533: ret 0x8 — eax not set: stale eax after sub_408a70
          }
        }
        eax = this.field_0x8.getCategoryLevel(1);                    // 0x416175..0x41617c: push 1; call sub_43c113
        if ((eax & 0xffff) !== 2) return eax;                  // 0x416181..0x416185: cmp ax, 0x2; jne 0x416033
        eax = ebx.spendFavoursFor(0x21);                     // 0x41618b..0x416191: push 0x21; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x416197..0x416199: je 0x416033
        var_data = ro_i32(0x477624);                           // 0x41619f..0x4161a4: mov eax, [0x477624]; [ebp-0x30] = eax
        this.field_0x8.setCategoryLevel(1, 3);                       // 0x4161a7..0x4161b0: push 3; push 1; ecx = [[ebp-0x4]]; call sub_43c130
        str = G.data_4a0cc0.getString(0x11, 0x29);           // 0x4161b5..0x4161be: push 0x29; push 0x11; call sub_467000
        postGameMessage(0, var_data, str);                          // 0x4161c3..0x4161c9: push eax; push [ebp-0x30]; push 0; call sub_408a70
        return;                                                // 0x4161ce..0x4161d7: ret 0x8 — eax not set: stale eax after sub_408a70
      }
      if (di === 0x1b) {                                       // 0x41640a..0x41640e: cmp di, 0x1b; je 0x4161da
        eax = this.field_0x8.getCategoryLevel(2);                    // 0x4161da..0x4161e4: push 2; lea ecx, [esi+0x8]; [ebp-0x8] = ecx; call sub_43c113
        if ((eax & 0xffff) === 0) {                            // 0x4161e9..0x4161ec: test ax, ax; jne 0x416202
          eax = ebx.spendFavoursFor(0x1b);                   // 0x4161ee..0x4161f4: push 0x1b; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x4161fa..0x4161fc: jne 0x416536
            var_data = ro_i32(0x477628);                       // 0x416536..0x41653b: mov eax, [0x477628]; [ebp-0x2c] = eax
            this.field_0x8.setCategoryLevel(2, 1);                   // 0x41653e..0x416545: push 1; push 2; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x2a);       // 0x41654a..0x416553: push 0x2a; push 0x11; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x416558..0x41655e: push eax; push [ebp-0x2c]; push 0; call sub_408a70
            return;                                            // 0x416563..0x41656c: ret 0x8 — eax not set: stale eax after sub_408a70
          }
        }
        eax = this.field_0x8.getCategoryLevel(2);                    // 0x416202..0x416209: push 2; call sub_43c113
        if ((eax & 0xffff) === 1) {                            // 0x41620e..0x416212: cmp ax, 0x1; jne 0x416228
          eax = ebx.spendFavoursFor(0x1e);                   // 0x416214..0x41621a: push 0x1e; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x416220..0x416222: jne 0x41656f
            var_data = ro_i32(0x47762c);                       // 0x41656f..0x416574: mov eax, [0x47762c]; [ebp-0x28] = eax
            this.field_0x8.setCategoryLevel(2, 2);                   // 0x416577..0x41657e: push 2; push 2; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x2b);       // 0x416583..0x41658c: push 0x2b; push 0x11; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x416591..0x416597: push eax; push [ebp-0x28]; push 0; call sub_408a70
            return;                                            // 0x41659c..0x4165a5: ret 0x8 — eax not set: stale eax after sub_408a70
          }
        }
        eax = this.field_0x8.getCategoryLevel(2);                    // 0x416228..0x41622f: push 2; call sub_43c113
        if ((eax & 0xffff) !== 2) return eax;                  // 0x416234..0x416238: cmp ax, 0x2; jne 0x416033
        eax = ebx.spendFavoursFor(0x21);                     // 0x41623e..0x416244: push 0x21; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x41624a..0x41624c: je 0x416033
        var_data = ro_i32(0x477630);                           // 0x416252..0x416257: mov eax, [0x477630]; [ebp-0x24] = eax
        this.field_0x8.setCategoryLevel(2, 3);                       // 0x41625a..0x416263: push 3; push 2; call sub_43c130
        str = G.data_4a0cc0.getString(0x11, 0x2c);           // 0x416268..0x416271: push 0x2c; push 0x11; call sub_467000
        postGameMessage(0, var_data, str);                          // 0x416276..0x41627c: push eax; push [ebp-0x24]; push 0; call sub_408a70
        return;                                                // 0x416281..0x41628a: ret 0x8 — eax not set: stale eax after sub_408a70
      }
      if (di === 0x1c) {                                       // 0x416414..0x416418: cmp di, 0x1c; je 0x41628d
        eax = this.field_0x8.getCategoryLevel(3);                    // 0x41628d..0x416297: push 3; lea ecx, [esi+0x8]; [ebp-0xc] = ecx; call sub_43c113
        if ((eax & 0xffff) === 0) {                            // 0x41629c..0x41629f: test ax, ax; jne 0x4162b5
          eax = ebx.spendFavoursFor(0x1b);                   // 0x4162a1..0x4162a7: push 0x1b; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x4162ad..0x4162af: jne 0x4165a8
            var_data = ro_i32(0x477634);                       // 0x4165a8..0x4165ad: mov eax, [0x477634]; [ebp-0x20] = eax
            this.field_0x8.setCategoryLevel(3, 1);                   // 0x4165b0..0x4165b7: push 1; push 3; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x2d);       // 0x4165bc..0x4165c5: push 0x2d; push 0x11; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x4165ca..0x4165d0: push eax; push [ebp-0x20]; push 0; call sub_408a70
            return;                                            // 0x4165d5..0x4165de: ret 0x8 — eax not set: stale eax after sub_408a70
          }
        }
        eax = this.field_0x8.getCategoryLevel(3);                    // 0x4162b5..0x4162bc: push 3; call sub_43c113
        if ((eax & 0xffff) === 1) {                            // 0x4162c1..0x4162c5: cmp ax, 0x1; jne 0x4162db
          eax = ebx.spendFavoursFor(0x1e);                   // 0x4162c7..0x4162cd: push 0x1e; call [edx+0xbc]
          if (eax !== 0) {                                     // 0x4162d3..0x4162d5: jne 0x4165e1
            var_data = ro_i32(0x477638);                       // 0x4165e1..0x4165e6: mov eax, [0x477638]; [ebp-0x1c] = eax
            this.field_0x8.setCategoryLevel(3, 2);                   // 0x4165e9..0x4165f0: push 2; push 3; call sub_43c130
            str = G.data_4a0cc0.getString(0x11, 0x2e);       // 0x4165f5..0x4165fe: push 0x2e; push 0x11; call sub_467000
            postGameMessage(0, var_data, str);                      // 0x416603..0x416609: push eax; push [ebp-0x1c]; push 0; call sub_408a70
            return;                                            // 0x41660e..0x416617: ret 0x8 — eax not set: stale eax after sub_408a70
          }
        }
        eax = this.field_0x8.getCategoryLevel(3);                    // 0x4162db..0x4162e2: push 3; call sub_43c113
        if ((eax & 0xffff) !== 2) return eax;                  // 0x4162e7..0x4162eb: cmp ax, 0x2; jne 0x416033
        eax = ebx.spendFavoursFor(0x21);                     // 0x4162f1..0x4162f7: push 0x21; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x4162fd..0x4162ff: je 0x416033
        var_data = ro_i32(0x47763c);                           // 0x416305..0x41630a: mov eax, [0x47763c]; [ebp-0x18] = eax
        this.field_0x8.setCategoryLevel(3, 3);                       // 0x41630d..0x416316: push 3; push 3; call sub_43c130
        str = G.data_4a0cc0.getString(0x11, 0x2f);           // 0x41631b..0x416324: push 0x2f; push 0x11; call sub_467000
        postGameMessage(0, var_data, str);                          // 0x416329..0x41632f: push eax; push [ebp-0x18]; push 0; call sub_408a70
        return;                                                // 0x416334..0x41633d: ret 0x8 — eax not set: stale eax after sub_408a70
      }
      if (di === 0x19) {                                       // 0x41641e..0x416422: cmp di, 0x19; je 0x416340
        eax = ebx.spendFavoursFor(0x17);                     // 0x416340..0x416346: push 0x17; call [edx+0xbc]
        if (eax === 0) return eax;                             // 0x41634c..0x41634e: je 0x416033
        var_data = ro_i32(0x477640);                           // 0x416354..0x41635a: mov ecx, [0x477640]; [ebp-0x14] = ecx
        str = G.data_4a0cc0.getString(0x11, 0x30);           // 0x41635d..0x416366: push 0x30; push 0x11; call sub_467000
        postGameMessage(1, var_data, str);                          // 0x41636b..0x416376: push eax; push [ebp-0x14]; push 1; call sub_408a70; add esp, 0xc
        // 0x416379..0x416382: push 0; push 4; push 2; ecx = [esi+0x8]; call sub_43aef0 (ret 4: pops only the 2).
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
        // _abi.md §8 proven row 0x41638d).
        edi = this.field_0x8.getCategoryList(2);                    // 0x416387: mov edi, eax
        ebx = edi.seek(4, 0);                      // 0x416389..0x41638f: ecx = edi; call [edx]; mov ebx, eax
        eax = ebx;
        if (ebx === 0) return eax;                             // 0x416391..0x416393: test ebx, ebx; je 0x416033
        for (;;) {
          eax = ebx.isAlive();                         // 0x416399..0x41639d: ecx = ebx; call [edx+0x54]
          if (eax !== 0) {                                     // 0x4163a0..0x4163a2: test eax, eax; je 0x4163ae
            eax = ebx.cutBribeTotals();                      // 0x4163a4..0x4163a8: call [edx+0x11c]
          }
          ebx = edi.seek(5, 0);                    // 0x4163ae..0x4163b8: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
          eax = ebx;
          if (ebx === 0) return eax;                           // 0x4163ba..0x4163bc: test ebx, ebx; je 0x416033
        }                                                      // 0x4163c2: jmp 0x416399
      }
      if (di !== 0x1d) return eax;                             // 0x416428..0x41642c: cmp di, 0x1d; jne 0x416033
      eax = ebx.spendFavoursFor(0xe);                        // 0x416432..0x416438: push 0xe; ecx = ebx; call [edx+0xbc]
      if (eax === 0) return eax;                               // 0x41643e..0x416440: je 0x416033
      eax = this.field_0x8.getLocalPlayer();                         // 0x416446..0x416449: ecx = [esi+0x8]; call sub_43c184
      if (eax !== ebx) return eax;                             // 0x41644e..0x416450: cmp eax, ebx; jne 0x416033
      // 0x416456..0x41645f: push 0; push 4; push 1; ecx = [esi+0x8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx],
      // _abi.md §8 proven row 0x41646a)
      edi = this.field_0x8.getCategoryList(1);                      // 0x416464: mov edi, eax
      ebx = edi.seek(4, 0);                        // 0x416466..0x41646c: ecx = edi; call [edx]; mov ebx, eax
      eax = ebx;
      if (ebx === 0) return eax;                               // 0x41646e..0x416470: test ebx, ebx; je 0x416033
      for (;;) {
        eax = ebx.isAlive();                           // 0x416476..0x41647a: ecx = ebx; call [edx+0x54]
        if (eax !== 0) {                                       // 0x41647d..0x41647f: test eax, eax; je 0x4164ae
          eax = ebx.getUnitType();                        // 0x416481..0x416485: call [edx+0x18c]
          if (eax !== 7) {                                     // 0x41648b..0x41648e: cmp eax, 0x7; je 0x4164ae
            eax = ebx.getOwner();                       // 0x416490..0x416494: call [edx+0x78]
            if (eax === this.field_0x14) {                      // 0x416497..0x41649a: cmp eax, [esi+0x14]; jne 0x4164ae
              eax = ebx.isExposed();                    // 0x41649c..0x4164a0: call [edx+0x1dc]
              if (eax === 0) {                                 // 0x4164a6..0x4164a8: test eax, eax; je 0x41661a
                // 0x41661a..0x41661e: push 0; push 0x15; call sub_408a92 (cdecl; its 2 slots are popped by the
                // add esp, 0x14 at 0x416650)
                playGameSound(0x15, 0);
                ebx.setExposedTime(0x1e8480);              // 0x416623..0x41662c: push 0x1e8480; ecx = ebx; call [eax+0x1e0]
                str = G.data_4a0cc0.getString(0x11, 0x31);   // 0x416632..0x41663b: push 0x31; push 0x11; ecx = 0x4a0cc0; call sub_467000
                // 0x416640: push eax (str). It survives the call [eax+0x60] (no stack args) and is the third arg of
                // sub_408a70 (§7a stack-sharing, _abi.md §8 sim row 0x41664b).
                eax = ebx.getPosition();                   // 0x416641..0x416645: ecx = ebx; call [eax+0x60]
                postGameMessage(0, eax, str);                       // 0x416648..0x41664b: push eax; push 0; call sub_408a70; add esp, 0x14
                return;                                        // 0x416653..0x416659: ret 0x8 — eax not set: stale eax after sub_408a70
              }
            }
          }
        }
        ebx = edi.seek(5, 0);                      // 0x4164ae..0x4164b8: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
        eax = ebx;
        if (ebx === 0) return eax;                             // 0x4164ba..0x4164bc: test ebx, ebx; je 0x416033
      }                                                        // 0x4164c2: jmp 0x416476
    }

    // Port of sub_416660 — PseudoC-result/sub_416660.c; ghidra fcn.00416660.c (absent); disasm 0x416660
    // Vtable slot +0x70 of 0x477644. thiscall (ecx, s0), ret 4 (0x41669f). _abi.json returns "none".
    setSelected(selected: any): any {
      this.field_0x10 = selected | 0;                                 // 0x416666..0x416669: mov ecx, [ebp+0x8]; mov [ebx+0x10], ecx
      if (this.field_0x18 !== 5 && selected === 1) {                  // 0x41666c..0x416675: cmp dword [ebx+0x18], 0x5; je 0x416685; cmp ecx, 0x1; jne 0x416685
        playGameSound(0x43, 0);                                   // 0x416677..0x416680: push 0; push 0x43; call sub_408a92; add esp, 0x8
      } else if (selected === 1) {                                   // 0x416685..0x416688: cmp ecx, 0x1; jne 0x416696
        playGameSound(9, 0);                                      // 0x41668a..0x416693: push 0; push 0x9; call sub_408a92; add esp, 0x8
      }
      this.field_0x24 = 0;                                      // 0x416696: mov dword ptr [ebx+0x24], 0x0
      return;                                                  // 0x41669f: ret 0x4 — eax not set: original returns caller's stale eax
    }

    // Port of sub_4166b0 — PseudoC-result/sub_4166b0.c; ghidra fcn.004166b0.c (absent); disasm 0x4166b0
    // Vtable slot +0x0 of 0x477644. No stack args (plain ret 0x4166b9); ecx not read (Q1 param).
    getKind(): any {
      return 9;                                                // 0x4166b3: mov eax, 0x9
    }

    // Port of sub_4166c0 — PseudoC-result/sub_4166c0.c; ghidra fcn.004166c0.c (absent); disasm 0x4166c0
    // Vtable slot +0x14 of 0x477644. No stack args (plain ret 0x4166d2); ecx not read (Q1 param).
    getDescription(): any {
      // 0x4166c3..0x4166cc: push 0; push 0x11; ecx = 0x4a0cc0; call sub_467000 (eax returned unchanged)
      return G.data_4a0cc0.getString(0x11, 0);
    }

    // Port of sub_4166e0 — PseudoC-result/sub_4166e0.c; ghidra fcn.004166e0.c (absent); disasm 0x4166e0
    // Vtable slot +0x64 of 0x477644. No stack args (plain ret 0x4166e9); ecx not read (Q1 param).
    getFootprintSize(): any {
      return 1;                                                // 0x4166e3: mov eax, 0x1
    }

    // Port of sub_4166f0 — PseudoC-result/sub_4166f0.c; ghidra fcn.004166f0.c (absent); disasm 0x4166f0
    // Vtable slot +0x9c of 0x477644. thiscall (ecx, s0), ret 4 (0x416703).
    setCurrentCommand(command: any): any {
      this.field_0x48 = command;                                    // 0x4166fa..0x4166fd: mov ecx, [ebp-0x4]; mov [ecx+0x48], eax
      return command;                                              // 0x416703: ret 0x4 (eax = s0)
    }

    // Port of sub_416710 — PseudoC-result/sub_416710.c; ghidra fcn.00416710.c (absent); disasm 0x416710
    // Vtable slot +0xa0 of 0x477644. No stack args (plain ret 0x416720).
    getCurrentCommand(): any {
      return this.field_0x48;                                   // 0x416717..0x41671a: mov eax, [ebp-0x4]; mov eax, [eax+0x48]
    }

    // Port of sub_416730 — PseudoC-result/sub_416730.c; ghidra fcn.00416730.c (absent); disasm 0x416730
    // Vtable slot +0xe0 of 0x477644. No stack args (plain ret 0x41674b).
    updateRelation(): any {
      this.field_0x44 = 1;                                      // 0x41673a: mov dword ptr [eax+0x44], 0x1
      return super.updateRelation();                                  // 0x416741..0x416743: mov ecx, eax; call sub_4386d0 (eax returned unchanged)
    }

    // Port of sub_416750 — PseudoC-result/sub_416750.c; ghidra fcn.00416750.c (absent); disasm 0x416750
    // Vtable slot +0xf8 of 0x477644. No stack args (plain ret 0x416759); ecx not read (Q1 param).
    getMaxHitPoints(): any {
      return 0x514;                                            // 0x416753: mov eax, 0x514
    }

    // Port of sub_416770 — PseudoC-result/sub_416770.c; ghidra fcn.00416770.c (absent); disasm 0x416770
    // Vtable slot +0x158 of 0x477644. No stack args (plain ret 0x416779); ecx not read (Q1 param).
    getStructureKind(): any {
      return 3;                                                // 0x416773: mov eax, 0x3
    }

    // Port of sub_416780 — PseudoC-result/sub_416780.c; ghidra fcn.00416780.c (absent); disasm 0x416780
    // Vtable slot +0x168 of 0x477644. No stack args (plain ret 0x416786); ecx not read (Q1 param).
    isSeeThrough(): any {
      return 0;                                                // 0x416783: xor eax, eax
    }

    // Port of sub_416760 — PseudoC-result/sub_416760.c (absent); ghidra fcn.00416760.c (absent); disasm 0x416760
    // Vtable slot +0x138 of 0x477644. No stack args (ret at 0x416769); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getStructureClass(): any {
      return 2; // 0x416763: mov eax, 0x2; 0x416769: ret
    }

    // Port of sub_415090 — PseudoC-result/sub_415090.c; ghidra fcn.00415090.c; disasm 0x415090
    // ctor: thiscall (this, world, packedPos, ownerPlayer), ret 0xc (0x4150cf). _abi.json: (ecx, s0, s1, s2).
    /** Constructor (CHotelHQ). */
    initHotelHQ(world: any, packedPos: any, ownerPlayer: any): any {
      // 0x415096..0x41509e: push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4027e0 (CStaticObject ctor)
      this.initStaticObject(world, packedPos);
      setClass(this, CHotelHQ);              // 0x4150a3: mov dword [ebx], 0x477644
      this.field_0xc = 1;                   // 0x4150a9: mov dword [ebx+0xc], 1
      this.field_0x14 = ownerPlayer;               // 0x4150b0..0x4150b3: mov eax, [ebp+0x10]; mov [ebx+0x14], eax
      this.field_0x44 = 0;                  // 0x4150b6: mov dword [ebx+0x44], 0
      // 0x4150bd..0x4150c2: push 0x10; ecx = [ebx+8] (not read by sub_43b187, _abi.json); call sub_43b187
      const eax = randomBelow(0x10);
      this.field_0x4c = (eax << 16) >> 16;  // 0x4150c7: mov word [ebx+0x4c], ax (int16)
      return this;                          // 0x4150cb: mov eax, ebx
    }
}
