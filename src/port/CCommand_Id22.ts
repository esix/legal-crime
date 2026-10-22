// CCommand_Id22 — vtable 0x4839d4, base CCommand 0x483830, size 0x38, factory id 0x16
// (ControlsCommands.md §3.14 / §3.1.1). Own fields: +0x28 ptr (target object), +0x2c int32 (unit type),
// +0x30 / +0x34 embedded CPtr (start / end timestamps). Heap buffers: +0x14 int16[1] = target id,
// +0x1c int32[1] = unit type (row of the 0x34-byte unit table at 0x480e38).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_i16, ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { idiv32, lo16s } from "../runtime/mem.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { sub_402cb0, sub_403430, sub_4208f0, sub_420a90 } from "./CPtr.js";
import { CCommand, setClass } from "./classes.ts";
import { sub_46a378, sub_46af0c } from "./crt.js";
import { sub_408a92 } from "./free_407e51.js";
// </imports>

// vtable 0x4839d4
export class CCommand_Id22 extends CCommand {
    // Port of sub_427505 — PseudoC-result/sub_427505.c; ghidra fcn.00427505.c (absent); disasm 0x427505
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4276b2). event is read as a word.
    // Unit table at 0x480e38 (stride 0x34, read-only, _globals.md B.1): +0 (0x480e38) int32 cost,
    // +8 (0x480e40) int16 duration.
    onTimerEvent(eventCode: any): any {
      // 0x427511..0x427523: push dword [[this+0x14]] (int16 element, widened push; world vt+4 reads a word);
      //                     [ebp-0x1c] = &this->field_0x8; ecx = world; call [vt+4]
      if (!this.field_0x8.getObjectById(this.field_0x14[0])) {   // 0x427526..0x427528: test eax, eax; je 0x4276a7
        return 1;                             // 0x4276a7: mov eax, 1
      }
      if (!this.getIssuingPlayer()) {     // 0x42752e..0x427538: ecx = this; call [vt+0x78]; test eax, eax; je 0x4276a7
        return 1;
      }
      const ax = eventCode & 0xffff;               // 0x42753e: mov ax, word [ebp+8]
      if (ax === 0x1) {                       // 0x427542..0x427546: cmp ax, 1; je 0x4276b5
        // 0x4276b5..0x4276c7: push dword [[this+0x14]] (widened push); [ebp-0x10] = &this->field_0x8;
        //                     ecx = world; call [vt+4]
        // 0x4276ca..0x4276d2: mov [this+0x28], eax; [ebp-0xc] = &this->field_0x28 (re-read through it below)
        this.field_0x28 = this.field_0x8.getObjectById(this.field_0x14[0]);
        const ebx_1 = this.getIssuingPlayer();   // 0x4276d5..0x4276dd: ecx = this; call [vt+0x78]; mov ebx, eax
        if (!ebx_1.isAlive()) {     // 0x4276df..0x4276e8: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x4276a7
          return 1;
        }
        if (!this.field_0x28) {             // 0x4276ea..0x4276f1: ecx = [[ebp-0xc]]; test ecx, ecx; je 0x4276a7
          return 1;
        }
        if (this.field_0x28.getCurrentCommand()) {   // 0x4276f3..0x4276fd: call [vt+0xa0]; test eax, eax; jne 0x4276a7
          return 1;
        }
        this.field_0x2c = this.field_0x1c[0] | 0;   // 0x4276ff..0x427707: ecx = [[this+0x1c]]; mov [this+0x2c], ecx
        const var_64 = zeroInit({}, 'CPtr');  // [ebp-0x64] stack CPtr (decision X2 / X3)
        const var_60 = zeroInit({}, 'CPtr');  // [ebp-0x60] stack CPtr
        // 0x42770a..0x427713: lea ecx, [ebp-0x64]; push ecx; ecx = world; call sub_43c150; 0x427718: push dword [eax]
        // 0x42771a..0x427724: lea eax, [ebp-0x60]; push eax; ecx = this + 0x30; call sub_420a90
        sub_420a90(this.field_0x30, var_60, this.field_0x8.copyGameTimeTo(var_64).field_0x0);
        const var_5c = zeroInit({}, 'CPtr');  // [ebp-0x5c] stack CPtr
        // 0x427729..0x427739: lea eax, [ebp-0x5c]; push eax; ecx = world; call sub_43c150; ecx = eax; call sub_403430
        const eax_1 = sub_403430(this.field_0x8.copyGameTimeTo(var_5c));   // 0x42773e: push eax
        // 0x42773f..0x427748: ecx = [this+0x2c] * 0x34; movsx eax, word [ecx+0x480e40]; 0x42774f: push eax
        const eax_2 = ro_i16(0x480e40 + Math.imul(this.field_0x2c, 0x34));
        const ebx_2 = this.getIssuingPlayer();   // 0x427750..0x427758: ecx = this; call [vt+0x78]; mov ebx, eax
        // 0x42775a..0x42775e: ecx = ebx; call [vt+0x84] (no stack slot: both pushes are popped back below)
        const eax_3 = ebx_2.countBases();
        const ecx_1 = lo16s(eax_3);           // 0x427764..0x427766: mov ecx, eax; movsx ecx, cx
        // 0x427769..0x42776b: pop eax (= duration); cdq; idiv ecx (signed 32-bit division, truncates toward zero)
        const ecx_2 = idiv32(eax_2, ecx_1, 0x42776b);   // 0x42776d: mov ecx, eax
        const eax_4 = (eax_1 + ecx_2) | 0;    // 0x42776f..0x427770: pop eax (= now); add eax, ecx
        const var_58 = zeroInit({}, 'CPtr');  // [ebp-0x58] stack CPtr
        const var_54 = zeroInit({}, 'CPtr');  // [ebp-0x54] stack CPtr
        // 0x427772..0x427776: push eax; lea ecx, [ebp-0x58]; call sub_402cb0; 0x42777b: push dword [eax]
        // 0x42777d..0x42778a: lea eax, [ebp-0x54]; push eax; ecx = this + 0x34; [ebp-4] = ecx; call sub_420a90
        sub_420a90(this.field_0x34, var_54, sub_402cb0(var_58, eax_4).field_0x0);
        // 0x42778f..0x427799: push dword [ebp-0x68] (this); ecx = [[ebp-0xc]]; call [vt+0x9c]
        this.field_0x28.setCurrentCommand(this);
        const eax_5 = sub_403430(this.field_0x34);   // 0x42779f..0x4277a2: ecx = [ebp-4] (&+0x34); call sub_403430
        const var_50 = zeroInit({}, 'CPtr');  // [ebp-0x50] stack CPtr
        // 0x4277a7..0x4277ab: push eax; lea ecx, [ebp-0x50]; call sub_402cb0; 0x4277b0: push dword [eax]
        // 0x4277b2..0x4277bf: push 0x3e8; push dword [ebp-0x68]; ecx = world; call sub_43af10
        this.field_0x8.scheduleEvent(this, 0x3e8, sub_402cb0(var_50, eax_5).field_0x0);
        return 1;                             // 0x4277c4: jmp 0x4276a7
      }
      if (ax !== 0x3e8) {                     // 0x42754c..0x427550: cmp ax, 0x3e8; jne 0x4276a7
        return 1;
      }
      let ebx: any = this.getIssuingPlayer();  // 0x427556..0x42755e: ecx = this; call [vt+0x78]; mov ebx, eax
      // [ebp-0x18] = &this->field_0x2c (0x427560..0x427575); the type is re-read through it below.
      // 0x427566..0x427578: ecx = [this+0x2c] * 0x34; push dword [ecx+0x480e38]; ecx = ebx; call [vt+0x70]
      if (ebx.canAfford(ro_i32(0x480e38 + Math.imul(this.field_0x2c, 0x34)))) {   // 0x42757b..0x42757d: test eax, eax; je 0x42768c
        // 0x427583..0x427590: esi = 0x483790; edi = &[ebp-0x4c]; ecx = 0xc; rep movsd (12-dword table copied to
        // the stack; 0x483790 is read-only: [0x36, 0, 6, 4, 1, 5, 0x36, 0x36, 2, 3, 0x36, 0x13])
        const var_4c = new Int32Array(12);
        for (let i: any = 0; i < 12; i++) {
          var_4c[i] = ro_i32(0x483790 + i * 4);
        }
        // 0x427592..0x427597: ecx = [this+0x2c]; mov ecx, dword [ebp + 4*ecx - 0x4c]
        // UNVERIFIED: no bounds check in the original; a type >= 12 reads past the stack copy.
        const ecx_3 = var_4c[this.field_0x2c];
        let ok: any = true;
        if (ecx_3 !== 0x36) {                 // 0x42759b..0x42759e: cmp ecx, 0x36; je 0x4275b3
          // 0x4275a0..0x4275a5: push ecx; ecx = ebx; call [vt+0xbc]
          if (!ebx.vtbc(ecx_3)) {   // 0x4275ab..0x4275ad: test eax, eax; je 0x42768c
            ok = false;
          }
        }
        if (ok) {
          // 0x4275b3..0x4275c5: ecx = [this+0x2c] * 0x34; push dword [ecx+0x480e38]; ecx = ebx; call [vt+0x6c]
          ebx.spendMoney(ro_i32(0x480e38 + Math.imul(this.field_0x2c, 0x34)));
          let edi: any;
          if (this.field_0x2c !== 5) {      // 0x4275c8..0x4275ce: cmp dword [[ebp-0x18]], 5; je 0x427614
            let esi: any = sub_46a378(0xfc);       // 0x4275d0..0x4275dd: push 0xfc; call sub_46a378; add esp, 4; mov esi, eax
            zeroInit(esi, 'CCharacter');      // decision X2: new memory is zero-filled (ctor sub_42a150 follows)
            if (esi) {                        // 0x4275df..0x4275e1: test esi, esi; je 0x427610
              const eax_6 = this.getIssuingPlayer();   // 0x4275e3..0x4275e8: ecx = this; call [vt+0x78]
              // 0x4275eb: push eax (player); 0x4275ec..0x4275ef: push dword [[ebp-0x18]] (type, read before sub_43b955);
              const type_1 = this.field_0x2c;
              // 0x4275f1..0x4275fc: push dword [this+0x28]; ecx = world; call sub_43b955 (ret 4: pops only the +0x28 push;
              // _abi.md §8: the player and type pushes are stack args 3 and 2 of sub_42a150)
              const eax_7 = this.field_0x8.findFreeRoadCellNearObject(this.field_0x28);
              // 0x427601..0x427609: push eax; push dword [[ebp-0x1c]] (world); ecx = esi; call sub_42a150
              esi = esi.initCharacter(this.field_0x8, eax_7, type_1, eax_6);   // 0x42760e: mov esi, eax
            }
            edi = esi;                        // 0x427610: mov edi, esi
          } else {
            let esi: any = sub_46a378(0x10c);      // 0x427614..0x427621: push 0x10c; call sub_46a378; add esp, 4; mov esi, eax
            zeroInit(esi, 'CCadillac');       // decision X2: new memory is zero-filled (ctor sub_42edf0 follows)
            if (esi) {                        // 0x427623..0x427625: test esi, esi; je 0x42764e
              const eax_8 = this.getIssuingPlayer();   // 0x427627..0x42762c: ecx = this; call [vt+0x78]
              // 0x42762f: push eax (player); 0x427630..0x427639: push dword [this+0x28]; ecx = world; call sub_43ba34
              // (ret 4: pops only the +0x28 push; _abi.md §8: the player push is stack arg 3 of sub_42edf0)
              const eax_9 = this.field_0x8.findFreeUnrestrictedRoadCellNearObject(this.field_0x28);
              // 0x42763e..0x427647: push eax; push dword [this+8]; ecx = esi; call sub_42edf0
              esi = esi.initCadillac(this.field_0x8, eax_9, eax_8);   // 0x42764c: mov esi, eax
            }
            edi = esi;                        // 0x42764e: mov edi, esi
          }
          this.field_0x8.registerObject(edi);  // 0x427650..0x427657: push edi; ecx = world; call sub_43a990
          // 0x42765c..0x427669: ecx = world; call sub_43c184; cmp eax, ebx; jne 0x42768c
          if (this.field_0x8.getLocalPlayer() === ebx) {
            ebx = this.field_0x2c;          // 0x42766b..0x42766e: ebx = [this+0x2c]
            // 0x427671..0x427676: cmp ebx, 9; ja 0x42767d (unsigned); jmp dword [4*ebx + 0x4837c0]
            // Jump table 0x4837c0 (read-only, _globals.md B.2): 0x42767d 0x4277da 0x427824 0x427838 0x427810
            // 0x4277c9 0x42767d 0x42767d 0x4277eb 0x4277ff
            const target = (ebx >>> 0) > 9 ? 0x42767d : ro_u32(0x4837c0 + Math.imul(ebx, 4));
            switch (target) {
              case 0x42767d:
                sub_408a92(0xc1, 0);          // 0x42767d..0x427689: push 0; push 0xc1; call sub_408a92; add esp, 8
                break;
              case 0x4277c9:
                sub_408a92(0x38, 0);          // 0x4277c9..0x4277d5: push 0; push 0x38; call sub_408a92; add esp, 8; jmp 0x42768c
                break;
              case 0x4277da:
                sub_408a92(0x7c, 0);          // 0x4277da..0x4277e6: push 0; push 0x7c; call sub_408a92; jmp 0x42768c
                break;
              case 0x4277eb:
                sub_408a92(0x91, 0);          // 0x4277eb..0x4277fa: push 0; push 0x91; call sub_408a92; jmp 0x42768c
                break;
              case 0x4277ff:
                sub_408a92(0x70, 0);          // 0x4277ff..0x42780b: push 0; push 0x70; call sub_408a92; jmp 0x42768c
                break;
              case 0x427810:
                sub_408a92(0x9d, 0);          // 0x427810..0x42781f: push 0; push 0x9d; call sub_408a92; jmp 0x42768c
                break;
              case 0x427824:
                sub_408a92(0xb5, 0);          // 0x427824..0x427833: push 0; push 0xb5; call sub_408a92; jmp 0x42768c
                break;
              case 0x427838:
                sub_408a92(0x5c, 0);          // 0x427838..0x427844: push 0; push 0x5c; call sub_408a92; jmp 0x42768c
                break;
              default:
                throw new Error('sub_427505: unexpected jump-table target 0x' + target.toString(16));
            }
          }
        }
      }
      // 0x42768c..0x427691: ecx = this; call [vt+0x88]
      this.finishCommand();
      this.field_0x28.setCurrentCommand(0);   // 0x427697..0x4276a1: push 0; ecx = [this+0x28]; call [vt+0x9c]
      return 1;                               // 0x4276a7: mov eax, 1
    }

    // Port of sub_427850 — PseudoC-result/sub_427850.c; ghidra fcn.00427850.c (absent); disasm 0x427850
    // vtable slot +0x80 (progress); thiscall (this, out float*), ret 4 (0x4278b2).
    // *out = (float)((now - start) / (end - start)), x87 division of two int32 values; returns out.
    getProgress(outProgress: any): any {
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr
      // 0x427859..0x427867: lea eax, [ebp-0x14]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
      const eax_1 = sub_403430(this.field_0x8.copyGameTimeTo(var_14));
      // 0x42786c: push eax; 0x42786d..0x427870: lea ecx, [ebx+0x30]; call sub_403430 (ecx preserved = &+0x30)
      const edx_1 = sub_403430(this.field_0x30);
      // 0x427875..0x42787a: edx = eax; pop eax; sub eax, edx; [ebp-0x1c] = eax
      const var_1c_1 = (eax_1 - edx_1) | 0;
      const var_10 = fromInt32(var_1c_1);     // 0x42787d: fild dword [ebp-0x1c]; 0x427886: fstp tbyte [ebp-0x10]
      // 0x427880: [ebp-4] = ecx (= &ebx->field_0x30, left by sub_403430)
      // 0x427883..0x427889: lea ecx, [ebx+0x34]; call sub_403430; 0x42788e: push eax
      const eax_2 = sub_403430(this.field_0x34);
      // 0x42788f..0x427892: ecx = [ebp-4] (&+0x30); call sub_403430
      const ecx_2 = sub_403430(this.field_0x30);
      // 0x427897..0x42789c: ecx = eax; pop eax; sub eax, ecx; [ebp-0x1c] = eax
      const var_1c_2 = (eax_2 - ecx_2) | 0;
      const st0 = fromInt32(var_1c_2);        // 0x42789f: fild dword [ebp-0x1c]
      // 0x4278a2: fld tbyte [ebp-0x10]; 0x4278a5: fxch st(1); 0x4278a7: fdivp st(1), st → st1 / st0 = var_10 / st0
      const q = div(var_10, st0);
      outProgress.set(toFloat32(q));                 // 0x4278a9..0x4278ac: eax = [ebp+8]; fstp dword [eax]
      return outProgress;                            // eax = [ebp+8] at 0x4278b2 (ret 4)
    }

    // Port of sub_429830 — PseudoC-result/sub_429830.c; ghidra fcn.00429830.c (absent); disasm 0x429830
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x16;                            // 0x429833: mov al, 0x16
    }

    // Port of sub_429840 — PseudoC-result/sub_429840.c; ghidra fcn.00429840.c (absent); disasm 0x429840
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42986a).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429846..0x429848: test ebx, ebx; je 0x429866
        setClass(this, CCommand_Id22);              // 0x42984a: mov dword [ebx], 0x4839d4
        this.destructCommand();                     // 0x429850..0x429852: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429857..0x42985b: test byte [ebp+8], 1; je 0x429866
          sub_46af0c(this);                   // 0x42985d..0x429863: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429866: mov eax, ebx
    }

    // Port of sub_4274b5 — PseudoC-result/sub_4274b5.c; ghidra fcn.004274b5.c; disasm 0x4274b5
    // ctor: thiscall (this, world, obj, type), ret 0xc (0x427502).
    /** Constructor (CCommand_Id22). */
    initCommandId22(world: any, obj: any, type: any): any {
      this.initCommand(world);                 // 0x4274bb..0x4274c0: push [ebp+8]; ecx = ebx; CCommand ctor(world)
      sub_4208f0(this.field_0x30);            // 0x4274c5..0x4274c8: lea ecx, [ebx+0x30]; call sub_4208f0 (CPtr init)
      sub_4208f0(this.field_0x34);            // 0x4274cd..0x4274d0: lea ecx, [ebx+0x34]; call sub_4208f0 (CPtr init)
      setClass(this, CCommand_Id22);                // 0x4274d5: mov dword [ebx], 0x4839d4
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 0x4274db..0x4274e3: push 1; push 0; push 1; ecx = ebx (AllocBuffers n14=1, n18=0, n1c=1)
      const ax = obj.getObjectId();      // 0x4274e8..0x4274ed: ecx = [ebp+0xc]; call [vt+8] (GetId16, returns ax)
      this.field_0x14[0] = (ax << 16) >> 16;  // 0x4274f0..0x4274f3: mov word [[ebx+0x14]], ax (int16 element)
      this.field_0x1c[0] = type | 0;          // 0x4274f6..0x4274fc: eax = [ebp+0x10]; mov dword [[ebx+0x1c]], eax
      return this;                            // 0x4274fe: mov eax, ebx
    }

    // Port of sub_430310 — PseudoC-result/sub_430310.c; ghidra fcn.00430310.c; disasm 0x430310
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430339).
    /** Default constructor (CCommand_Id22). */
    initCommandId22Default(): any {
      this.initCommand(0);                    // 0x430316..0x43031a: push 0; ecx = ebx; CCommand ctor(world = 0)
      sub_4208f0(this.field_0x30);            // 0x43031f..0x430322: lea ecx, [ebx+0x30]; call sub_4208f0
      sub_4208f0(this.field_0x34);            // 0x430327..0x43032a: lea ecx, [ebx+0x34]; call sub_4208f0
      setClass(this, CCommand_Id22);                // 0x43032f: mov dword [ebx], 0x4839d4
      return this;                            // 0x430335: mov eax, ebx
    }
}

