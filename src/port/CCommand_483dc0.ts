// CCommand_483dc0 — vtable 0x483dc0, base CCommand_Id23 0x483a60 (→ CCommandEx 0x480bac → CCommand 0x483830),
// size 0x70, not created by the factory; slot +0x50 reports 0x17 (ControlsCommands.md §3.6).
// Own fields: +0x60 ptr (search area, a CBlockBase-derived block), +0x64 int16 scan index, +0x68 embedded CPtr
// (timestamp), +0x6c int16 state. Inherited CCommandEx +0x28 actor, +0x2c current target.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_f32, ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, idiv32, irem32, lo16s, localRef, pack16 } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCommandEx, CCommand_Id23, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { isUnsignedGreater } from "./free_427c28.js";
// </imports>

// vtable 0x483dc0
export class CCommand_483dc0 extends CCommand_Id23 {
    // Port of sub_428d62 — PseudoC-result/sub_428d62.c; ghidra fcn.00428d62.c (absent); disasm 0x428d62
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` at every exit, no stack slots. Returns the eax of the
    // last call on each path. Control flow follows the asm block addresses (pc = next block).
    // [ebp-0x14] / [ebp-0x10] / [ebp-4] / [ebp-8] = &this->field_0x28 / &this->field_0x2c (re-read at each use).
    finishCommand(): any {
      this.resetPositionHistory();                        // 0x428d6b..0x428d6d: ecx = ebx; call sub_427910
      let pc: any;
      // 0x428d72..0x428d7c: ecx = [ebx+0x28] (actor); call [vt+0x54]
      if (!this.field_0x28.isAlive()) {   // 0x428d7f..0x428d81: test eax, eax; je 0x428fcc
        pc = 0x428fcc;
      } else if (this.field_0x2c === 0) {      // 0x428d87..0x428d91: ecx = [ebx+0x2c]; test ecx, ecx; je 0x428f20
        pc = 0x428f20;
      } else {
        // [ebp-0x60]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6
        // stores `fstp dword [eax]` with eax = [ebp+8] and returns that pointer).
        const var_60 = localRef(0);
        // 0x428d97..0x428da3: push ecx (target); lea ecx, [ebp-0x60]; push ecx; ecx = actor; call [vt+0x100]
        const eax_1 = this.field_0x28.getDistanceTo(var_60, this.field_0x2c);
        const st1 = fromDouble(eax_1.get());  // 0x428da9: fld dword [eax] (float32 value, exact; §12a)
        const st0 = fromInt32(1);             // 0x428dab: fld1
        // 0x428dad..0x428db1: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
        const sw = fcomSW(st0, st1);
        if ((sw & 0x100) !== 0) {             // 0x428db2: jb 0x428f20 (CF = C0: 1.0 < value, or unordered)
          pc = 0x428f20;
        } else if (this.field_0x2c.getKind() === 0x9) {   // 0x428db8..0x428dc4: call [vt+0]; cmp eax, 9; je 0x428fe6
          pc = 0x428fe6;
        } else if (this.field_0x2c.getKind() === 0 &&      // 0x428dca..0x428dd5: call [vt+0]; test eax, eax; jne 0x428ded
                   this.field_0x2c.getBusinessCategory() === 0x3) {  // 0x428dd7..0x428de7: call [vt+0x1a8]; cmp eax, 3; je 0x428fe6
          pc = 0x428fe6;
        } else if (this.field_0x2c.getKind() !== 0) {      // 0x428ded..0x428df8: call [vt+0]; test eax, eax; jne 0x428ec2
          pc = 0x428ec2;
        } else {
          // 0x428dfe..0x428e05: ecx = target; call [vt+0x78]; 0x428e08: push eax
          const eax_2 = this.field_0x2c.getOwner();
          // 0x428e09..0x428e10: ecx = actor; call [vt+0x78]; 0x428e13..0x428e18: ecx = eax; pop eax; cmp eax, ecx; jne 0x428ec2
          const ecx_2 = this.field_0x28.getOwner();
          if (eax_2 !== ecx_2) {
            pc = 0x428ec2;
          } else {
            // 0x428e1e..0x428e25: ecx = target; call [vt+0x184] (no stack slot pushed)
            const eax_3 = this.field_0x2c.collectIncome();
            // 0x428e2b..0x428e33: push eax; ecx = actor; call [vt+0x1d0]
            this.field_0x28.addCarriedMoney(eax_3);
            if (this.field_0x6c === 0) {       // 0x428e39..0x428e3e: cmp word [ebx+0x6c], 0; jne 0x428e56
              this.field_0x6c = 1;             // 0x428e40: mov word [ebx+0x6c], 1
              // 0x428e46..0x428e50: push dword [[ebp-0x14]] (actor); ecx = [ebx+0x60] (area); call [vt+0x184]
              this.field_0x60.onCollectorStarted(this.field_0x28);
            }
            this.field_0x2c = this.findNextIncomeBusinessInBlock(); // 0x428e56..0x428e5d: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
            if (this.field_0x2c === 0) {       // 0x428e60..0x428e62: test eax, eax; jne 0x428e6e
              this.field_0x2c = this.findNearestCashDepot();   // 0x428e64..0x428e6b: ecx = ebx; call sub_429221; mov [ebx+0x2c], eax
            }
            // 0x428e6e..0x428e76: eax = [ebx+0x28]; push eax; ecx = eax; call [vt+0x12c] (GetHost: CCharacter
            // sub_424120 returns the mobile's +0x28 host @0x42412a and pops nothing, plain `ret` @0x424130);
            // 0x428e7c..0x428e80: ecx = eax; call [vt+0x84] (detach). The actor push @0x428e71 survives GetHost and is
            // the stack arg of vt+0x84 (stack sharing, §7a; same push/GetHost/detach sequence as CCadillac 0x42eec1 and
            // CWorld 0x43aba6). The actor is the CCharacter built by sub_41fc15 / sub_41ff60 (ctor sub_428cf0 @0x428d35);
            // its host is a map object, whose +0x84 is sub_439350 (static objects, `ret 4` @0x43936c) or sub_424060
            // (mobiles, `ret 4` @0x424064); both pop the actor.
            const actor_4 = this.field_0x28;
            const eax_4 = actor_4.getHostObject();
            eax_4.removeOccupant(actor_4);
            const var_2c = zeroInit({}, 'CPtr');   // [ebp-0x2c] stack CPtr
            const var_28 = zeroInit({}, 'CPtr');   // [ebp-0x28] stack CPtr
            // 0x428e86..0x428e94: lea eax, [ebp-0x2c]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
            const eax_5 = this.field_0x8.copyGameTimeTo(var_2c).getValue();   // 0x428e99: push eax
            const ecx_5 = getBaseTimeInterval();       // 0x428e9a..0x428e9f: call sub_416790; mov ecx, eax
            const eax_6 = (eax_5 + ecx_5) | 0;   // 0x428ea1..0x428ea2: pop eax; add eax, ecx
            // 0x428ea4..0x428ea8: push eax; lea ecx, [ebp-0x28]; call sub_402cb0; 0x428ead: push dword [eax]
            // 0x428eaf..0x428eb8: push 0x3ea; push ebx; ecx = [ebx+8]; call sub_43af10
            return this.field_0x8.scheduleEvent(this, 0x3ea, var_28.setValue(eax_6).field_0x0);   // 0x428ebd..0x428ec1: ret
          }
        }
      }
      for (;;) {
        switch (pc) {
          case 0x428ec2: {
            this.field_0x2c = this.findNextIncomeBusinessInBlock(); // 0x428ec2..0x428ec9: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
            if (this.field_0x2c === 0) {       // 0x428ecc..0x428ece: test eax, eax; jne 0x428ee4
              this.field_0x64 = 0;             // 0x428ed0: mov word [ebx+0x64], 0
              this.field_0x2c = this.findNextIncomeBusinessInBlock();   // 0x428ed6..0x428edd: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
              if (this.field_0x2c === 0) {     // 0x428ee0..0x428ee2: test eax, eax; je 0x428f42
                pc = 0x428f42;
                continue;
              }
            }
            // 0x428ee4
            const var_24 = zeroInit({}, 'CPtr');   // [ebp-0x24] stack CPtr
            const var_20 = zeroInit({}, 'CPtr');   // [ebp-0x20] stack CPtr
            // 0x428ee4..0x428ef2: lea eax, [ebp-0x24]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
            const eax_7 = this.field_0x8.copyGameTimeTo(var_24).getValue();   // 0x428ef7: push eax
            const ecx_7 = getBaseTimeInterval();       // 0x428ef8..0x428efd: call sub_416790; mov ecx, eax
            const eax_8 = (eax_7 + ecx_7) | 0;   // 0x428eff..0x428f00: pop eax; add eax, ecx
            // 0x428f02..0x428f06: push eax; lea ecx, [ebp-0x20]; call sub_402cb0; 0x428f0b: push dword [eax]
            // 0x428f0d..0x428f16: push 0x3ea; push ebx; ecx = [ebx+8]; call sub_43af10
            return this.field_0x8.scheduleEvent(this, 0x3ea, var_20.setValue(eax_8).field_0x0);   // 0x428f1b..0x428f1f: ret
          }
          case 0x428f20:
            this.field_0x2c = this.findNextIncomeBusinessInBlock(); // 0x428f20..0x428f27: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
            if (this.field_0x2c !== 0) {       // 0x428f2a..0x428f2c: test eax, eax; jne 0x428f90
              pc = 0x428f90;
              continue;
            }
            this.field_0x64 = 0;               // 0x428f2e: mov word [ebx+0x64], 0
            this.field_0x2c = this.findNextIncomeBusinessInBlock(); // 0x428f34..0x428f3b: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
            if (this.field_0x2c !== 0) {       // 0x428f3e..0x428f40: test eax, eax; jne 0x428f90
              pc = 0x428f90;
              continue;
            }
            pc = 0x428f42;                    // falls through to 0x428f42
            continue;
          case 0x428f42: {
            // 0x428f42..0x428f4c: lea eax, [ebx+0x28]; [ebp-4] = eax; ecx = actor; call [vt+0x78]
            const eax_9 = this.field_0x28.getOwner();
            // 0x428f4f..0x428f55: push eax; ecx = [ebx+0x60] (area); call [vt+0x17c]
            this.field_0x60.removeCollectorEntry(eax_9);
            super.finishCommand();                  // 0x428f5b..0x428f5d: ecx = ebx; call sub_4286f0
            this.field_0x28.markForRemoval();   // 0x428f62..0x428f69: ecx = [[ebp-4]]; call [vt+0x1e8]
            // 0x428f6f..0x428f79: push 0xf; push dword [[ebp-4]]; ecx = [ebx+8]; call sub_43ae61
            this.field_0x8.addToCategoryList(this.field_0x28, 0xf);
            // 0x428f7e..0x428f86: push dword [[ebp-4]]; ecx = [ebx+8]; call sub_43ab50
            return this.field_0x8.unregisterObject(this.field_0x28);   // 0x428f8b..0x428f8f: ret
          }
          case 0x428f90: {
            const var_1c = zeroInit({}, 'CPtr');   // [ebp-0x1c] stack CPtr
            const var_18 = zeroInit({}, 'CPtr');   // [ebp-0x18] stack CPtr
            // 0x428f90..0x428f9e: lea eax, [ebp-0x1c]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
            const eax_10 = this.field_0x8.copyGameTimeTo(var_1c).getValue();   // 0x428fa3: push eax
            const ecx_10 = getBaseTimeInterval();      // 0x428fa4..0x428fa9: call sub_416790; mov ecx, eax
            const eax_11 = (eax_10 + ecx_10) | 0;   // 0x428fab..0x428fac: pop eax; add eax, ecx
            // 0x428fae..0x428fb2: push eax; lea ecx, [ebp-0x18]; call sub_402cb0; 0x428fb7: push dword [eax]
            // 0x428fb9..0x428fc2: push 0x3ea; push ebx; ecx = [ebx+8]; call sub_43af10
            return this.field_0x8.scheduleEvent(this, 0x3ea, var_18.setValue(eax_11).field_0x0);   // 0x428fc7..0x428fcb: ret
          }
          case 0x428fcc:
            // 0x428fcc..0x428fd4: push dword [ebx+0x28]; ecx = [ebx+0x60] (area); call [vt+0x180]
            this.field_0x60.onCollectorLost(this.field_0x28);
            return super.finishCommand();           // 0x428fda..0x428fdc: ecx = ebx; call sub_4286f0; 0x428fe1..0x428fe5: ret
          case 0x428fe6: {
            // 0x428fe6..0x428ff0: lea eax, [ebx+0x28]; [ebp-8] = eax; ecx = actor; call [vt+0x1cc]
            const eax_12 = this.field_0x28.getCarriedMoney();
            // 0x428ff6: push eax; 0x428ff7..0x428ffe: ecx = actor; call [vt+0x78] (GetPlayer, no stack slot)
            const eax_13 = this.field_0x28.getOwner();
            eax_13.addIncome(eax_12);   // 0x429001..0x429005: ecx = eax; call [vt+0x68] (takes the 0x428ff6 push)
            this.field_0x28.clearCarriedMoney();   // 0x429008..0x42900f: ecx = actor; call [vt+0x1d4]
            const eax_14 = this.field_0x28.getMaxHitPoints();   // 0x429015..0x42901c: ecx = actor; call [vt+0xf8]
            this.field_0x28.setCurrentHp(eax_14);   // 0x429022..0x42902a: push eax; ecx = actor; call [vt+0x1a8]
            this.field_0x64 = 0;               // 0x429030: mov word [ebx+0x64], 0
            this.field_0x2c = this.findNextIncomeBusinessInBlock(); // 0x429036..0x42903d: ecx = ebx; call sub_429146; mov [ebx+0x2c], eax
            if (this.field_0x2c === 0) {       // 0x429040..0x429042: test eax, eax; je 0x428f42
              pc = 0x428f42;
              continue;
            }
            const var_5c = zeroInit({}, 'CPtr');   // [ebp-0x5c] stack CPtr
            var_5c.clearValue();               // 0x429048..0x42904b: lea ecx, [ebp-0x5c]; call sub_4208f0
            // 0x429050..0x42905a: eax = [[ebp-8]] (actor; [ebp-8] = &this->field_0x28 @0x428fe6/0x428fed); push eax;
            // ecx = eax; call [vt+0x12c] (GetHost, CCharacter sub_424120, no stack slot); 0x429060..0x429064: ecx = eax;
            // call [vt+0x84] (detach). As at 0x428e80: the actor push @0x429055 is the stack arg of the host's +0x84
            // (sub_439350 / sub_424060, both `ret 4`).
            const actor_15 = this.field_0x28;
            const eax_15 = actor_15.getHostObject();
            eax_15.removeOccupant(actor_15);
            const var_54 = zeroInit({}, 'CPtr');   // [ebp-0x54] stack CPtr
            const var_58 = zeroInit({}, 'CPtr');   // [ebp-0x58] stack CPtr
            const var_50 = zeroInit({}, 'CPtr');   // [ebp-0x50] stack CPtr
            // 0x42906a..0x429071: lea eax, [ebp-0x54]; push eax; ecx = [ebx+8]; call sub_43c150
            // 0x429076: push dword [eax] (now — stays on the stack; _abi.md §8 stack sharing: 2nd arg of sub_429b50)
            const now_1 = this.field_0x8.copyGameTimeTo(var_54).field_0x0;
            const eax_16 = getMinutesPerWeek() >>> 2;   // 0x429078..0x42907d: call sub_402cd0; shr eax, 2
            // 0x429080..0x429084: push eax; lea ecx, [ebp-0x58]; call sub_402cb0; 0x429089: push dword [eax]
            const q_1 = var_58.setValue(eax_16).field_0x0;
            // 0x42908b..0x429093: push dword [ebx+0x68] (CPtr value); call sub_402d20; add esp, 8
            const eax_17 = addGameTime(this.field_0x68.field_0x0, q_1);
            // 0x429096..0x42909a: push eax; lea ecx, [ebp-0x50]; call sub_402cb0; 0x42909f: push dword [eax]
            // 0x4290a1..0x4290a6: call sub_429b50; add esp, 8 (args: the 0x42909f push, then the 0x429076 push)
            if (isUnsignedGreater(var_50.setValue(eax_17).field_0x0, now_1) === 0) {   // 0x4290a9..0x4290ab: test eax, eax; jne 0x42910f
              const eax_18 = getBaseTimeInterval();    // 0x4290ad: call sub_416790
              const var_3c = zeroInit({}, 'CPtr');   // [ebp-0x3c] stack CPtr
              const var_40 = zeroInit({}, 'CPtr');   // [ebp-0x40] stack CPtr
              const var_38 = zeroInit({}, 'CPtr');   // [ebp-0x38] stack CPtr
              const var_34 = zeroInit({}, 'CPtr');   // [ebp-0x34] stack CPtr
              // 0x4290b2..0x4290b6: push eax; lea ecx, [ebp-0x3c]; call sub_402cb0; 0x4290bb: push dword [eax]
              const p_1 = var_3c.setValue(eax_18).field_0x0;
              // 0x4290bd..0x4290c4: lea eax, [ebp-0x40]; push eax; ecx = [ebx+8]; call sub_43c150; 0x4290c9: push dword [eax]
              const p_2 = this.field_0x8.copyGameTimeTo(var_40).field_0x0;
              const eax_19 = addGameTime(p_2, p_1);   // 0x4290cb..0x4290d0: call sub_402d20; add esp, 8
              // 0x4290d3..0x4290d7: push eax; lea ecx, [ebp-0x38]; call sub_402cb0; 0x4290dc: push dword [eax]
              // 0x4290de..0x4290e5: lea eax, [ebp-0x34]; push eax; lea ecx, [ebp-0x5c]; call sub_420a90
              var_5c.setValueAndCopyTo(var_34, var_38.setValue(eax_19).field_0x0);
            } else {
              // 0x42910f..0x429114: call sub_402cd0; shr eax, 2
              const eax_20 = getMinutesPerWeek() >>> 2;
              const var_4c = zeroInit({}, 'CPtr');   // [ebp-0x4c] stack CPtr
              const var_48 = zeroInit({}, 'CPtr');   // [ebp-0x48] stack CPtr
              const var_44 = zeroInit({}, 'CPtr');   // [ebp-0x44] stack CPtr
              // 0x429117..0x42911b: push eax; lea ecx, [ebp-0x4c]; call sub_402cb0; 0x429120: push dword [eax]
              const q_2 = var_4c.setValue(eax_20).field_0x0;
              // 0x429122..0x42912a: push dword [ebx+0x68]; call sub_402d20; add esp, 8
              const eax_21 = addGameTime(this.field_0x68.field_0x0, q_2);
              // 0x42912d..0x429131: push eax; lea ecx, [ebp-0x48]; call sub_402cb0; 0x429136: push dword [eax]
              // 0x429138..0x42913f: lea eax, [ebp-0x44]; push eax; lea ecx, [ebp-0x5c]; call sub_420a90
              var_5c.setValueAndCopyTo(var_44, var_48.setValue(eax_21).field_0x0);
              // 0x429144: jmp 0x4290ea
            }
            // 0x4290ea
            const var_30 = zeroInit({}, 'CPtr');   // [ebp-0x30] stack CPtr
            // 0x4290ea..0x4290f4: push dword [ebp-0x5c]; lea eax, [ebp-0x30]; push eax; lea ecx, [ebx+0x68]; call sub_420a90
            this.field_0x68.setValueAndCopyTo(var_30, var_5c.field_0x0);
            // 0x4290f9..0x429105: push dword [ebp-0x5c]; push 0x3ea; push ebx; ecx = [ebx+8]; call sub_43af10
            return this.field_0x8.scheduleEvent(this, 0x3ea, var_5c.field_0x0);   // 0x42910a..0x42910e: ret
          }
          default:
            throw new Error('sub_428d62: bad pc 0x' + pc.toString(16));
        }
      }
    }

    // Port of sub_429b00 — PseudoC-result/sub_429b00.c; ghidra fcn.00429b00.c (absent); disasm 0x429b00
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x17;                            // 0x429b03: mov al, 0x17
    }

    // Port of sub_429b10 — PseudoC-result/sub_429b10.c; ghidra fcn.00429b10.c (absent); disasm 0x429b10
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429b46).
    // The inlined dtor chain stores the CCommand_483dc0, CCommand_Id23 and CCommandEx vtables in turn.
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429b16..0x429b18: test ebx, ebx; je 0x429b42
        setClass(this, CCommand_483dc0);              // 0x429b1a: mov dword [ebx], 0x483dc0
        setClass(this, CCommand_Id23);              // 0x429b20: mov dword [ebx], 0x483a60
        setClass(this, CCommandEx);              // 0x429b26: mov dword [ebx], 0x480bac
        this.destructCommand();                     // 0x429b2c..0x429b2e: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429b33..0x429b37: test byte [ebp+8], 1; je 0x429b42
          crtOperatorDelete(this);                   // 0x429b39..0x429b3f: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x429b42: mov eax, ebx
    }

    // Port of sub_429146 — PseudoC-result/sub_429146.c; ghidra fcn.00429146.c; disasm 0x429146
    // non-virtual thiscall (ecx = this), plain `ret`, no stack slots. Scans the area's cells starting at
    // this->field_0x64 for an object whose kind (vt+0) is 0, owned by the actor's owner (vt+0x78), and whose
    // vt+0x194 row of the table at 0x4817f4 (stride 0x30) is non-zero. Returns that object or 0.
    /** Scans block cells from the scan index for the next owned business with income; returns it or 0. */
    findNextIncomeBusinessInBlock(): any {
      // 0x429152..0x42915a: ecx = [this+0x60] (area); call [vt+0x170]; 0x429160..0x429163: [ebp-0x18] = eax; [ebp-0x14] = edx
      // The area's slot +0x170 (CBlockBase sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json returns: edx:eax,
      // §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16, y1 hi16) @0x4209da.
      const [var_18, var_14] = this.field_0x60.getBlockRect();
      // The area's +0x170 is always sub_4209d0. Proof: sub_429146 is called only from sub_428d62
      // (0x428e58 .. 0x429038), slot +0x88 of 0x483dc0 only (no derived class). +0x60 is written only by the ctor
      // sub_428cf0 (@0x428d2c, s1), whose only callers 0x41fcfb (sub_41fc15: s1 = ebx = this @0x41fc1e/0x41fcf3) and
      // 0x4200be (sub_41ff60: s1 = edi = this @0x41ff69/0x4200b8) are slots +0x178 / +0x2c of 0x47caa8 (CBlockBase) and
      // 0x47cf28 (CCityBlock) only; both vtables have +0x170 = sub_4209d0 and nothing derives from CCityBlock.
      // 0x429166..0x42916d: mov bx, word [ebp-0x16]; sub ebx, [ebp-0x18]; inc ebx (only bx is used below)
      const bx = (((hi16s(var_18) - var_18) | 0) + 1) | 0;
      const eax_1 = lo16s(bx);                // 0x42916e..0x429170: mov eax, ebx; cwde
      // 0x429171..0x429179: mov cx, word [ebp-0x12]; sub ecx, [ebp-0x14]; inc ecx; movsx ecx, cx
      const ecx_1 = lo16s((((hi16s(var_14) - var_14) | 0) + 1) | 0);
      const var_c = Math.imul(eax_1, ecx_1);  // 0x42917c..0x42917e: imul ecx (low 32 bits); [ebp-0xc] = eax
      // 0x429181..0x429184: esi = this + 0x64 (field_0x64)
      const var_8 = lo16s(bx);                // 0x429187..0x42918a: movsx ecx, bx; [ebp-8] = ecx
      // 0x42918d..0x429190: edi = this + 8 (field_0x8)
      for (;;) {
        // 0x429193..0x429199: movsx ecx, word [esi]; cmp ecx, [ebp-0xc]; jl 0x4291a4 (signed)
        if (!(this.field_0x64 < var_c)) {
          return 0;                           // 0x42919b: xor eax, eax
        }
        const var_4 = this.field_0x64;        // 0x4291a4..0x4291a7: movsx eax, word [esi]; [ebp-4] = eax
        // 0x4291aa..0x4291b1: cdq; idiv dword [ebp-8]; add edx, [ebp-0x18]; mov word [ebp-0x10], dx
        const dx = (irem32(var_4, var_8, 0x4291ab) + var_18) | 0;
        // 0x4291b5..0x4291bf: eax = [ebp-4]; cdq; idiv dword [ebp-8]; add eax, [ebp-0x14]; mov word [ebp-0xe], ax
        const ax = (idiv32(var_4, var_8, 0x4291b9) + var_14) | 0;
        const var_10 = pack16(dx, ax);        // [ebp-0x10] dword = x (lo16) | y (hi16 at [ebp-0xe])
        // 0x4291c3..0x4291c8: push dword [ebp-0x10]; ecx = [edi] (world); call sub_43ab00 (ax-only result)
        const eax_2 = this.field_0x8.getCellObjectId(var_10);
        // 0x4291cd..0x4291d2: push eax; ecx = [edi]; call [vt+4] (world object lookup; reads the low word)
        const ebx = this.field_0x8.getObjectById(eax_2);   // 0x4291d5: mov ebx, eax
        this.field_0x64 = ((this.field_0x64 + 1) << 16) >> 16;   // 0x4291d7: inc word [esi]
        if (ebx.getKind()) {           // 0x4291da..0x4291e2: ecx = ebx; call [vt+0]; test eax, eax; jne 0x429193
          continue;
        }
        // 0x4291e4..0x4291e8: ecx = ebx; call [vt+0x78]; 0x4291eb: push eax
        const eax_3 = ebx.getOwner();
        // 0x4291ec..0x4291f4: ecx = [this+0x28] (actor); call [vt+0x78]; 0x4291f7..0x4291fc: ecx = eax; pop eax; cmp; jne 0x429193
        const ecx_3 = this.field_0x28.getOwner();
        if (eax_3 !== ecx_3) {
          continue;
        }
        // 0x4291fe..0x429202: ecx = ebx; call [vt+0x194]; 0x429208..0x429212: ecx = eax * 0x30;
        // cmp dword [ecx+0x4817f4], 0; je 0x429193
        const eax_4 = ebx.getBusinessType();
        if (ro_i32(0x4817f4 + Math.imul(eax_4, 0x30)) === 0) {
          continue;
        }
        return ebx;                           // 0x429218: mov eax, ebx
      }
    }

    // Port of sub_429221 — PseudoC-result/sub_429221.c; ghidra fcn.00429221.c; disasm 0x429221
    // non-virtual thiscall (ecx = this), plain `ret`, no stack slots. Iterates world list 0 and returns the object
    // nearest to the actor (distance from actor vt+0x100) among those owned by the actor's owner whose kind is 9,
    // or kind 0 with vt+0x1a8 == 3. Returns 0 if none is nearer than the float at 0x483820 (10000.0).
    /** Returns the owner's HQ or category-3 business nearest the actor (under 10000), or 0. */
    findNearestCashDepot(): any {
      // 0x42922d..0x429233: fld dword [0x483820]; fstp dword [ebp-0x10] (read-only float32 10000.0, _globals.md B.1)
      let var_10: any = toFloat32(fromDouble(ro_f32(0x483820)));
      let var_8: any = 0;                          // 0x429236..0x429238: xor ecx, ecx; mov [ebp-8], ecx
      // 0x42923b: push ecx (0); 0x42923c: push 4; 0x42923e: push ecx (0); 0x42923f..0x429245: ecx = [this+8]; call sub_43aef0
      // (ret 4: pops only the last 0; _abi.md §8: the 4 and 0 stay as the stack args of the list call [edx] @0x429250)
      const edi = this.field_0x8.getCategoryList(0);   // 0x42924a: mov edi, eax
      let ebx: any = edi.seek(4, 0);   // 0x42924c..0x429252: ecx = edi; call [edx]; mov ebx, eax
      if (!ebx) {                             // 0x429254..0x429256: test ebx, ebx; jne 0x429262
        return var_8;                         // 0x429258: mov eax, [ebp-8]
      }
      // 0x429262..0x429265: esi = this + 0x28 (field_0x28, re-read at each use)
      do {
        // 0x429268..0x42926c: ecx = ebx; call [vt+0x78]; 0x42926f: push eax
        const eax_1 = ebx.getOwner();
        // 0x429270..0x429274: ecx = [esi] (actor); call [vt+0x78]; 0x429277..0x42927c: ecx = eax; pop eax; cmp; jne 0x4292c9
        const ecx_1 = this.field_0x28.getOwner();
        if (eax_1 === ecx_1) {
          let match: any = false;
          if (ebx.getKind() === 0x9) { // 0x42927e..0x429287: ecx = ebx; call [vt+0]; cmp eax, 9; je 0x4292a2
            match = true;
          } else if (ebx.getKind() === 0) {   // 0x429289..0x429291: call [vt+0]; test eax, eax; jne 0x4292c9
            if (ebx.getBusinessCategory() === 0x3) {   // 0x429293..0x4292a0: call [vt+0x1a8]; cmp eax, 3; jne 0x4292c9
              match = true;
            }
          }
          if (match) {
            // [ebp-4]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6).
            const var_4 = localRef(0);
            // 0x4292a2..0x4292ab: push ebx; lea ecx, [ebp-4]; push ecx; ecx = [esi] (actor); call [vt+0x100]
            const eax_2 = this.field_0x28.getDistanceTo(var_4, ebx);
            const st0 = fromDouble(eax_2.get());   // 0x4292b1: fld dword [eax]
            const var_c = toFloat32(st0);     // 0x4292b3: fst dword [ebp-0xc]
            // 0x4292b6..0x4292bb: fcomp dword [ebp-0x10]; fnstsw ax; sahf
            const sw = fcomSW(st0, fromDouble(var_10));
            // 0x4292bc: jae 0x4292c9 (CF = C0 clear); 0x4292be: jp 0x4292c9 (PF = C2 set: unordered)
            if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
              var_10 = toFloat32(fromDouble(var_c));   // 0x4292c0..0x4292c3: fld dword [ebp-0xc]; fstp dword [ebp-0x10]
              var_8 = ebx;                    // 0x4292c6: mov [ebp-8], ebx
            }
          }
        }
        // 0x4292c9..0x4292d1: push 0; push 5; ecx = edi; call [edx] (list next)
        ebx = edi.seek(5, 0);     // 0x4292d3: mov ebx, eax
      } while (ebx);                          // 0x4292d5..0x4292d7: test ebx, ebx; jne 0x429268
      return var_8;                           // 0x4292d9: jmp 0x429258; mov eax, [ebp-8]
    }

    // Port of sub_428cf0 — PseudoC-result/sub_428cf0.c; ghidra fcn.00428cf0.c; disasm 0x428cf0
    // ctor: thiscall (this, world, area, actor), ret 0xc (0x428d5f).
    /** Constructor (CCommand_483dc0). */
    initCommand483dc0(world: any, area: any, actor: any): any {
      // 0x428cfd: push 0; 0x428cff: push esi; 0x428d00..0x428d04: ecx = esi; call [vt+0x12c]
      // (CCharacter sub_424120, plain `ret` 0x424130: no stack slot; _abi.md §8: the 0 and esi pushes are
      // stack args 4 and 3 of sub_4284b0)
      const eax_1 = actor.getHostObject();
      // 0x428d0a..0x428d10: push eax; push [ebp+8]; ecx = ebx; call sub_4284b0
      this.initCommandId23(world, eax_1, actor, 0);
      this.field_0x68.clearValue();             // 0x428d15..0x428d18: lea ecx, [ebx+0x68]; call sub_4208f0 (CPtr init)
      setClass(this, CCommand_483dc0);                 // 0x428d1d: mov dword [ebx], 0x483dc0
      this.field_0x64 = 0;                     // 0x428d23..0x428d25: xor ecx, ecx; mov word [ebx+0x64], cx
      this.field_0x60 = area;                  // 0x428d29..0x428d2c: edx = [ebp+0xc]; mov [ebx+0x60], edx
      this.field_0x8 = world;                   // 0x428d2f..0x428d32: edx = [ebp+8]; mov [ebx+8], edx
      this.field_0x28 = actor;                   // 0x428d35: mov [ebx+0x28], esi
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr
      // 0x428d38..0x428d3f: lea edx, [ebp-8]; push edx; ecx = [ebx+8]; call sub_43c150; 0x428d44: push dword [eax]
      // 0x428d46..0x428d4d: lea ecx, [ebp-4]; push ecx; lea ecx, [ebx+0x68]; call sub_420a90
      this.field_0x68.setValueAndCopyTo(var_4, this.field_0x8.copyGameTimeTo(var_8).field_0x0);
      this.field_0x6c = 0;                     // 0x428d52: mov word [ebx+0x6c], 0
      return this;                             // 0x428d58: mov eax, ebx
    }
}

