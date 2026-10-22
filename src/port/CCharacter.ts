// CCharacter (part 1) — vtable 0x485320, base CMobileObject, size 0xfc.
// Strict port of: sub_42a150 (ctor), sub_42a438, sub_42a460, sub_42a477, sub_42a535 (with its
// jump-table fragments sub_42a5ce, sub_42a6de, sub_42a7e7, sub_42a7fb, sub_42a80f, sub_42a823, sub_42a834,
// sub_42a845, sub_42a859 ported inline), sub_42a884, sub_42a890, sub_42a8c0, sub_42a8e1, sub_42a9d0, sub_42aa68,
// sub_42aa86.
//
// Layout used (_layouts.json "CCharacter" + CMobileObject/CMapObject/CGameObject): world (+0x8) world (CWorld),
// auxFlag (+0xc) i32, owner (+0x14) owner player, hitPoints (+0x20) u16 (HP; read sites extend per instruction), hostObject (+0x28) host,
// mobileCellPos (+0x2c) packed position {x int16 lo, y int16 hi} (G1), stepCountdown (+0x34) i16, salary (+0xa0)..aiControlDisabled (+0xf8) per Mobiles.md §5,
// lastHitTime (+0xcc) / lastShotTime (+0xd0) embedded CPtr {field_0x0}, visionMask (+0xe4) vision buffer (raw Uint8Array, §12c).
// Unit-type table 0x484030..0x484063 (stride 0x34, read-only, _globals.md l.1231-1235): ro_* image reads.
// Jump tables (image dwords, read from Capone.EXE):
//   0x484590 (sub_42a535, index = (int16)s0 - 1, 6 entries) = [0x42a556, 0x42a69d, 0x42a777, 0x42a777, 0x42a729, 0x42a6de]
//   0x4845a8 (sub_42a535, index = unitType (+0xb0), 12 entries) = [0x42a5bf, 0x42a7e7, 0x42a845, 0x42a834, 0x42a80f,
//            0x42a5bf, 0x42a5bf, 0x42a5bf, 0x42a7fb, 0x42a823, 0x42a5bf, 0x42a859]
//   0x4845d8 (sub_42a9d0, index = (int16)s0, 4 entries) = [0x42a9e7, 0x42a9fc, 0x42aa11, 0x42aa26]
//   0x4845f0 (sub_42aa86, index = currentCommand (+0xa8)->vt[0x90](), 5 entries) = [0x42af59, 0x42af70, 0x42afc4, 0x42b014, 0x42b0ed]
// Float constants (image): 0x48458c = 0.1f (0x3dcccccd), 0x4845e8 = 10000.0f (0x461c4000), 0x4845ec = 5.0f (0x40a00000).
//
// CCharacter (part 2) — vtable 0x485320 (CCadillac 0x48563c shares these slots), base CMobileObject, size 0xfc
//. Batch B_42b3c0. Strict port of: sub_42b3c0, sub_42b490, sub_42b500,
// sub_42b6f0, sub_42b750, sub_42b880, sub_42b8a3, sub_42bbb0, sub_42bc00, sub_42bcf7, sub_42bd15, sub_42c0a0,
// sub_42c0c0 (with its jump-table fragments sub_42c0f2, sub_42c11b, sub_42c144 ported inline), sub_42c172,
// sub_42c1f6 (with its jump-table fragments sub_42c3be, sub_42c3ec, sub_42c41a, 0x42c445, 0x42c470 ported inline).
//
// Layout used (_layouts.json "CCharacter" + bases): world (+0x8) world (CWorld*), owner (+0x14) owner player,
// hitPoints (+0x20) u16 HP (CMapObject), hostObject (+0x28) host, mobileCellPos (+0x2c) i32 packed pos (lo16 x / hi16 y, G1), animFrame (+0x38) i32,
// carriedMoney (+0xa4) i32, currentCommand (+0xa8) ptr, unitType (+0xb0) i32 unit type, orderTarget (+0xb8) ptr, actionState (+0xbc) i32, isAutoTargeting (+0xc4) i32,
// attackTickCount (+0xc8) i16, fireAnimCounter (+0xca) i16, lastHitTime (+0xcc) / lastShotTime (+0xd0) CPtr {field_0x0}, disguiseStartTime (+0xd4) i32, visionMask (+0xe4) vision
// buffer (raw byte buffer, §12c), visionCenterX (+0xe8) / visionCenterY (+0xea) / visionMaskRadius (+0xec) i16 (G4/G5: i32-trunc16 reads, X1), shotEffectFrame (+0xf4) i32.
// Unit-type table 0x484030 (stride 0x34, read-only, _globals.md): +0 float32 (0x484030), +0x14 float32 (0x484044),
// +0x2e u16 (0x48405e). Sound table 0x484554 (4-byte entries, read-only).
// Jump tables (image dwords, read from Capone.EXE):
//   0x484614 (sub_42b8a3, index = unitType (+0xb0), 13 entries) = [0x42b94d, 0x42baca, 0x42bb25, 0x42bb14, 0x42badb,
//            0x42b94d, 0x42b94d, 0x42b94d, 0x42baef, 0x42bb03, 0x42b94d, 0x42bb4a, 0x42bb39]
//   0x484648 (sub_42c0c0, index = (int16)s0, 13 entries) = [0x42c16b x3, 0x42c0f2, 0x42c16b x6, 0x42c11b,
//            0x42c144, 0x42c144]
//   0x48467c (sub_42c1f6, index = (int16)s0, 9 entries) = [0x42c258, 0x42c357, 0x42c445, 0x42c4a4, 0x42c41a,
//            0x42c3be, 0x42c3ec, 0x42c4a4, 0x42c470]
//
// CCharacter (part 3) — vtable 0x485320, base CMobileObject, size 0xfc.
// Strict port of: sub_42c445, sub_42c470 (jump-table fragments of sub_42c1f6, throwing stubs),
// sub_42c503, sub_42c6c6, sub_42c760, sub_42c868, sub_42c890, sub_42c960, sub_42ca30, sub_42ca90, sub_42cab0,
// sub_42cad0, sub_42caf0, sub_42cce5, sub_42ced7, sub_42cef8, sub_42d250, sub_42d2c1, sub_42d5e8, sub_42d890.
//
// Layout used: world (+0x8) world (CGameObject), owner (+0x14) owner player,
// currentCommand (+0xa8) ptr, unitType (+0xb0) i32 unit type, commandFlagB4 (+0xb4) i32, orderTarget (+0xb8) ptr, actionState (+0xbc) i32, lastShotTime (+0xd0) CPtr
// {field_0x0}, disguiseStartTime (+0xd4) i32, exposedTime (+0xd8) i32, lastVoiceTick (+0xe0) i32.
// Unit-type table 0x484030 (stride 0x34, read-only, _globals.md l.1226..1241) is read with ro_*.
// Command-panel tables 0x4842e4/0x484318/0x48434c/0x484380/0x4843e8/0x48441c/0x484484/0x4844ec (dword per type)
// and the hotkey chars 0x4842d4..0x4842de are read-only.
// Jump tables (image dwords, verified against Capone.EXE and _globals.md l.1680..1684):
//   0x4846a8 (sub_42cef8, index = type, 13) = [42cfdf 42cf5c 42cf95 42cfa9 42cf81 42cfdf 42cfdf 42cfdf 42cf6d 42cfa9
//            42cfdf 42cfcb 42cfba]
//   0x4846dc (sub_42cef8, index = type, 12) = [42d0a8 42d06c 42d058 42d047 42d022 42d0a8 42d0a8 42d0a8 42d080 42d036
//            42d0a8 42d094]
//   0x48470c (sub_42cef8, index = type, 13) = [42d162 42d0e3 42d124 42d0d2 42d105 42d135 42d162 42d162 42d0f4 42d116
//            42d162 42d151 42d143]
//   0x484740 (sub_42cef8, index = type-1, 12) = [42d1b5 42d1f3 42d1a7 42d1d4 42d204 42d23a 42d23a 42d1c3 42d1e5
//            42d23a 42d226 42d215]
//   0x484770 (sub_42d890, index = (int16)s0, 9) = [42d8c3 42d8c3 42d8c3 42d8ba 42d8c3 42d8c3 42d8c3 42d8ba 42d8c3]
//
// CCharacter (part 4) — vtable 0x485320 (CCadillac 0x48563c shares most of these slots), base CMobileObject,
// size 0xfc.
// Strict port of: sub_42d8d0, sub_42e385, sub_42e420, sub_42e454, sub_42e4c1, sub_42e4f3, sub_42e511,
// sub_42e600, sub_42e610, sub_42e660, sub_42e712 (jump-table fragment of sub_42e660, throwing stub), sub_42e8d0,
// sub_42eb70, sub_42ec08, sub_42ec88, sub_42ecc2, sub_42ece0, sub_42f9c0, sub_42f9f0, sub_42fa00, sub_42fa20,
// sub_42fa30, sub_42fa50, sub_42fa60, sub_42fa80.
//
// Layout used (_layouts.json "CCharacter" + bases): world (+0x8) world, owner (+0x14) owner player, hitPoints (+0x20) u16 (CMapObject),
// hostObject (+0x28) host (CMobileObject), mobileCellPos (+0x2c) packed pos {x lo16, y hi16} (G1), stepCountdown (+0x34) i16, animFrame (+0x38) i32,
// unitName (+0x3c) char[100], salary (+0xa0), carriedMoney (+0xa4), currentCommand (+0xa8) ptr, monthsServed (+0xac) i16, unitType (+0xb0) type, actionState (+0xbc) state,
// fireAnimCounter (+0xca) i16, lastHitTime (+0xcc)/lastShotTime (+0xd0) CPtr {field_0x0}, disguiseStartTime (+0xd4), exposedTime (+0xd8), idleFidgetCount (+0xdc) i16, isActive (+0xf0), shotEffectFrame (+0xf4).
// Read-only image tables (_globals.json mutable:false): unit-type table 0x484030 stride 0x34 (0x48405a/0x48405c i16,
// 0x484060 16-bit); float32 0x4849e0 = 27.0, 0x4849e4 = 15.0; frame tables 0x4849e4/0x484b24/0x484c64/0x485024 (row
// stride 0x28) and 0x4851a0 (row stride 0x14), dword entries.
// Jump tables (image dwords, read with ro_u32 at run time; contents dumped from Capone.EXE, cf. _globals.md l.1685..):
//   0x484794 (sub_42d8d0, idx = [+0xbc]-1, 8)  = [42e1ff 42e249 42e1f4 42d901 42e22c 42e23a 42e21b 42e20a]
//   0x4847b4 (sub_42d8d0, idx = type, 13) = [42da06 42d954 42d95f 42d96a 42d975 42d98b 42d9da 42da4a 42d9e5 42d9f0 42da06
//            42d9fb 42d980]
//   0x4847e8 (13) = [42da3f 42e0dd 42e0e8 42e0f3 42e0fe 42e109 42de1d 42da4a 42de28 42de33 42da3f 42de3e 42de49]
//   0x48481c (13) = [42da5c 42de54 42de5f 42de6a 42de75 42de80 42ded6 42da67 42dee1 42deec 42da5c 42def7 42df02]
//   0x484850 (13) = [42daa3 42db13 42db1b 42db22 42db2d 42db38 42db38 42db43 42e15d 42e168 42daa3 42e173 42db5b]
//   0x484884 (12) = [42db83 42db8e 42db99 42dc65 42dba4 42e196 42e196 42dd37 42dbaf 42dbba 42dd37 42dbba]
//   0x4848b4 (12) = [42dbd7 42dbe2 42dbed 42dc70 42dbf8 42dca3 42dca3 42dc19 42dc03 42dc0e 42dc19 42dc0e]
//   0x4848e4 (12) = [42dd90 42dd9b 42dda6 42ddb1 42ddbc 42ddc7 42de1d 42e1d0 42df98 42dfa3 42dfc2 42dfae]
//   0x484914 (12) = [42df23 42df2e 42df39 42db22 42df44 42db38 42db38 42daa3 42df4f 42df5a 42daa3 42df5a]
//   0x484944 (13) = [42dfe3 42dfee 42dff9 42e004 42e00f 42e025 42ded6 42e1e2 42e0a8 42e0b3 42e0d2 42e0be 42e01a]
//   0x484978 (13) = [42e296 42e2a1 42e2ac 42e2b7 42e2c2 42e2d8 42d9da 42dafb 42dae5 42daf0 42dd4f 42dd42 42e2cd]
//   0x4849ac (13) = [42e375 42dc24 42dc41 42dc5e 42dc7b 42dc98 42e18b 42e1b1 42dce7 42dd04 42dd2c 42dcae 42dd21]
//   0x4849e8 (sub_42e511, idx = [+0xbc]-1, 4) = [42e5d1 42e5af 42e590 42e573]
//   0x4849f8 (sub_42e610, idx = [+0xbc], 9) = [42e654 42e626 42e626 42e626 42e626 42e62b 42e62b 42e62b 42e62b]
//   0x484a1c (sub_42e660, idx = (int16)vt+0x158, 4) = [42e6a1 42e6be 42e712 42e8a7]
//   0x484a2c (sub_42e660, idx = type, 12) = [42e7a2 42e7c8 42e863 42e825 42e806 42e7a2 42e7a2 42e7a2 42e7e7 42e844
//            42e7a2 42e885]
//   0x48527c (sub_42e8d0, idx = type, 10) = [42e947 42e98b 42e9cf 42eaea 42ea13 42eaea 42eaea 42eaea 42eb14 42ea65]
//   0x4852a4 (sub_42eb70, idx = type, 13) = [42eb8d 42ebbf 42ebc9 42eb97 42ebd3 42ebab 42ebfb 42ebe7 42ebb5 42ebdd
//            42ebfb 42eba1 42ebf1]
//
// CCharacter (part 5) — vtable 0x485320, base CMobileObject, size 0xfc.
// Strict port of the accessor slots: sub_42faa0, sub_42fac0, sub_42fae0, sub_42fb00, sub_42fb20,
// sub_42fb40, sub_42fb60, sub_42fb80, sub_42fba0, sub_42fbc0, sub_42fbe0, sub_42fc00.
//
// Layout used: salary (+0xa0) i32, carriedMoney (+0xa4) i32, unitType (+0xb0) i32 (unit type),
// orderTarget (+0xb8) ptr, actionState (+0xbc) i32, orderMode (+0xc0) i32, isActive (+0xf0) i32, aiControlDisabled (+0xf8) i16; CMapObject hitPoints (+0x20) u16 (HP).
// None of these functions has a ghidra fcn file (ghidra_decompiled/fcn.0042faa0.c .. fcn.0042fc00.c are absent);
// the disassembly (docs/disasm/capone_text.dis) is the primary evidence.
// 0x48563c (CCadillac), so they take ecx first.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i16, ro_i32, ro_i8, ro_u16, ro_u32 } from "../runtime/image.js";
import { hi16s, idiv32, irem32, lo16s, lo16u, localRef, pack16, rd16s, setLo16, u16, uge, ugt, ule, ult, unported, wr32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { CCommandEx_48da88, CCommand_Id23, CCommand_Id24, CCommand_Id34, CCommand_Id38, CCommand_Id39, CCommand_Id40, CGameObject, CMobileObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { crtFtoUint16, sprintf, strncpy } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { formatNumberWithSpaces, getAppTicksPerSecond, playGameSound, postGameMessage, readTickCount, tickRandomCountdown } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { getMinutesPerDay, isUnsignedLess } from "./free_41bf1c.js";
import { getConst10080Indirect, isUnsignedGreater } from "./free_427c28.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x485320
export class CCharacter extends CMobileObject {
    // Original: sub_42a438 at 0x42a438
    // vtable slot +0x1b0; thiscall (this), plain ret. Returns 3 if type (unitType (+0xb0)) == 3, else 1.
    /** Returns default order mode: 3 for unit type 3, else 1. */
    getDefaultOrderMode(): any {
      const matchType = 3;
      let mode: any = 1;
      if (this.unitType === matchType) {
        mode = matchType;
      }
      return mode;
    }

    // Original: sub_42a460 at 0x42a460
    // vtable slot +0x17c; thiscall (this), plain ret. Returns (uint16)hitPoints (+0x20) * 6.
    /** Returns current HP (+0x20, unsigned) multiplied by six. */
    getHealthScore(): any {
      const hp = u16(this.hitPoints);     // zero-extend, GameObjectBase.md G1
      return (hp + 2 * hp) * 2;           // <= 0x5fffa, no wrap
    }

    // Original: sub_42a477 at 0x42a477
    // vtable slot +0x24; thiscall (this), plain ret (0x42a534).
    onAddedToWorld(): any {
      const nowPtr = new CPtr();  // [ebp-0x14] stack CPtr (decision X2 / X3)
      const tickPtr = new CPtr();  // [ebp-0x10] stack CPtr
      const nowPtr2 = new CPtr();   // [ebp-0xc] stack CPtr
      const monthPtr = new CPtr();   // [ebp-0x8] stack CPtr
      super.onAddedToWorld();
      const t_1 = this.world.copyGameTimeTo(nowPtr).getValue();
      const tickTime = tickPtr.setValue((t_1 + 1) | 0).value;
      this.world.scheduleEvent(this, 1, tickTime);
      const t_2 = this.world.copyGameTimeTo(nowPtr2).getValue();
      const weekLen = getMinutesPerWeek();
      const monthAt = (t_2 + 4 * weekLen) | 0;
      const monthTime = monthPtr.setValue(monthAt).value;
      this.world.scheduleEvent(this, 2, monthTime);
      this.world.addToCategoryList(this, 1);
      if (this.owner.isPlayer()) {
        this.auxFlag = 1;
      }
      let res: any = this.world.getLocalPlayer();
      if (res === this.owner) {
        res = this.world.addToCategoryList(this, 3);
        this.auxFlag = 1;
      }
      return res;
    }

    // Original: sub_42a535
    // disasm 0x42a535..0x42a883. vtable slot +0x2c (timer/event handler); thiscall (this, s0 = event id read as word),
    // ret 4. Always returns 1 (0x42a781). The jump-table fragments sub_42a5ce, sub_42a6de, sub_42a7e7, sub_42a7fb,
    // sub_42a80f, sub_42a823, sub_42a834, sub_42a845, sub_42a859 (and 0x42a556, 0x42a5bf, 0x42a5d9, 0x42a616, 0x42a69d,
    // 0x42a729, 0x42a777, 0x42a78e, 0x42a86d) are its case bodies and are ported inline here.
    onTimerEvent(eventCode: any): any {
      const payNowPtr = new CPtr();  // [ebp-0x3c] stack CPtr (decision X2 / X3)
      const payNextPtr = new CPtr();  // [ebp-0x38]
      const unpaidNowPtr = new CPtr();  // [ebp-0x34]
      const unpaidNextPtr = new CPtr();  // [ebp-0x30]
      const healDelayPtr = new CPtr();  // [ebp-0x2c]
      const healNowPtr = new CPtr();  // [ebp-0x28]
      const healReadyPtr = new CPtr();  // [ebp-0x24]
      const monthNowPtr = new CPtr();  // [ebp-0x20]
      const monthNextPtr = new CPtr();  // [ebp-0x1c]
      const dieNowPtr = new CPtr();  // [ebp-0x18]
      const dieNextPtr = new CPtr();  // [ebp-0x14]
      const scanNowPtr = new CPtr();  // [ebp-0x10]
      const scanDelayPtr = new CPtr();   // [ebp-0xc]
      const scanNextPtr = new CPtr();   // [ebp-0x8]
      const eventIdx = (lo16s(eventCode) - 1) | 0;
      let caseIdx: any = -1;                     // -1: default (0x42a777)
      if (ule(eventIdx, 5)) {
        caseIdx = eventIdx;
      }
      // Table 0x484590 = [0x42a556, 0x42a69d, 0x42a777, 0x42a777, 0x42a729, 0x42a6de]
      switch (caseIdx) {
        case 0: {
          if (this.owner === 0) {
            break;
          }
          if (!this.isAlive()) {
            break;
          }
          const q_1 = (this.salary / 7) | 0;
          const canPay = this.owner.canAfford(q_1);
          if (canPay === 0) {
            if (this.unitType !== 7) {
              const localPlayer = this.world.getLocalPlayer();
              if (localPlayer === this.owner) {
                const typeId = this.unitType;
                let typeIdx: any = -1;           // -1: 0x42a5bf (ja target)
                if (ule(typeId, 0xb)) {
                  typeIdx = typeId;
                }
                // Table 0x4845a8 = [0x42a5bf, 0x42a7e7, 0x42a845, 0x42a834, 0x42a80f, 0x42a5bf, 0x42a5bf, 0x42a5bf,
                //                   0x42a7fb, 0x42a823, 0x42a5bf, 0x42a859]
                switch (typeIdx) {
                  case 1:
                    // ---- 0x42a7e7 (fragment sub_42a7e7) ----
                    playGameSound(0x90, 0);
                    break;
                  case 2:
                    // ---- 0x42a845 (fragment sub_42a845) ----
                    playGameSound(0xc0, 0);
                    break;
                  case 3:
                    // ---- 0x42a834 (fragment sub_42a834) ----
                    playGameSound(0x68, 0);
                    break;
                  case 4:
                    // ---- 0x42a80f (fragment sub_42a80f) ----
                    playGameSound(0xa8, 0);
                    break;
                  case 8:
                    // ---- 0x42a7fb (fragment sub_42a7fb) ----
                    playGameSound(0x9c, 0);
                    break;
                  case 9:
                    // ---- 0x42a823 (fragment sub_42a823) ----
                    playGameSound(0x7b, 0);
                    break;
                  case 11:
                    // ---- 0x42a859 (fragment sub_42a859) ----
                    playGameSound(0xb4, 0);
                    break;
                  default:
                    // (ja target, and table entries 0, 5, 6, 7, 10)
                    playGameSound(0xcc, 0);
                    break;                  // falls through to 0x42a5ce
                }
              }
              // ---- 0x42a5ce (fragment sub_42a5ce) ----
              this.setOwner(0);
            } else {
              // (type 7)
              const t_5d9 = this.world.copyGameTimeTo(unpaidNowPtr).getValue();
              const r_5ed = getConst10080Indirect();
              const unpaidNext = (t_5d9 + (((r_5ed >>> 0) / 7) >>> 0)) | 0;
              const unpaidNextVal = unpaidNextPtr.setValue(unpaidNext).field_0x0;
              this.world.scheduleEvent(this, 1, unpaidNextVal);
            }
          } else {
            const q_2 = (this.salary / 7) | 0;
            this.owner.spendMoney(q_2);
            const t_78e = this.world.copyGameTimeTo(payNowPtr).getValue();
            const r_7b9 = getConst10080Indirect();
            const payNext = (t_78e + (((r_7b9 >>> 0) / 7) >>> 0)) | 0;
            const payNextVal = payNextPtr.setValue(payNext).value;
            this.world.scheduleEvent(this, 1, payNextVal);
          }
          const maxHp = this.getMaxHitPoints();
          if (ule(maxHp, u16(this.hitPoints))) {
            break;
          }
          // survives sub_420b20/sub_402cb0/sub_402d20/sub_402cb0 and becomes sub_420b10's
          // 2nd cdecl slot (_abi.md §8 proven, 0x42a663)
          const healNow = this.world.copyGameTimeTo(healNowPtr).value;
          const dayLen = getMinutesPerDay();
          const healDelay = healDelayPtr.setValue(dayLen).value;
          // CPtr value
          const healReady = addGameTime(this.lastHitTime.value, healDelay);
          const healReadyVal = healReadyPtr.setValue(healReady).value;
          // pops 0x42a661 and 0x42a638
          const canHeal = isUnsignedLess(healReadyVal, healNow);
          if (canHeal === 0) {
            break;
          }
          // survives the vt+0xf8 call and sub_469eda and becomes sub_438710's 2nd stack slot
          // (_abi.md §8 proven, 0x42a693)
          const maxHpInt = this.getMaxHitPoints() | 0;
          const st0 = mul(fromInt32(maxHpInt), fromDouble(ro_f32(0x48458c)));
          const healAmount = crtFtoUint16(st0);  // ST0 -> uint16 chop
          super.adjustHitPoints(healAmount, 0);
          break;
        }
        case 1: {
          this.monthsServed = ((this.monthsServed + 1) << 16) >> 16;
          const t_69d = this.world.copyGameTimeTo(monthNowPtr).getValue();
          const weekLen = getMinutesPerWeek();
          const monthNext = (t_69d + 4 * weekLen) | 0;
          const monthNextVal = monthNextPtr.setValue(monthNext).field_0x0;
          this.world.scheduleEvent(this, 2, monthNextVal);
          break;
        }
        case 5: {
          // ---- 0x42a6de (fragment sub_42a6de) ----
          this.actionState = (this.actionState + 1) | 0;
          if (this.actionState >= 0x1b) {
            this.world.unregisterObject(this);
            this.notifyChange(8);
            break;
          }
          const t_6de = this.world.copyGameTimeTo(dieNowPtr).getValue();
          const interval = getBaseTimeInterval();
          const dieNext = (t_6de + interval) | 0;
          const dieNextVal = dieNextPtr.setValue(dieNext).value;
          this.world.scheduleEvent(this, 6, dieNextVal);
          break;
        }
        case 4: {
          if (this.actionState >= 0x1b) {
            break;
          }
          this.scanSurroundings();
          const scanInterval = getBaseTimeInterval();
          // survives sub_43c150 and becomes sub_402d20's 2nd slot (_abi.md §8 proven, 0x42a757)
          const scanDelay = scanDelayPtr.setValue(scanInterval).value;
          const scanNow = this.world.copyGameTimeTo(scanNowPtr).value;
          const scanNext = addGameTime(scanNow, scanDelay);
          const scanNextVal = scanNextPtr.setValue(scanNext).value;
          this.world.scheduleEvent(this, 5, scanNextVal);
          break;
        }
        default: {
          // (ja target, and table entries 2, 3)
          super.onTimerEvent(eventCode);
          break;
        }
      }
      return 1;
    }

    // fragment of sub_42a535 (jump-table 0x4845a8 case 11), not an entry point

    // Original: sub_42a884 at 0x42a884
    // vtable slot +0x184; empty body, ret 4. ecx (unread) per Q1; s0 unread.
    /** Empty stub; ignores its argument. */
    handleUnusedEvent(arg: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_42a890 at 0x42a890
    // vtable slot +0x9c (assign order target); thiscall (this, s0 = object), ret 4. Returns s0 (eax = [ebp+8]).
    setCurrentCommand(command: any): any {
      this.currentCommand = command;
      this.commandFlagB4 = 0;
      if (this.currentCommand !== 0) {
        this.orderTarget = 0;
      }
      return command;
    }

    // Original: sub_42a8c0 at 0x42a8c0
    // vtable slot +0x28; thiscall (this), plain ret.
    onRemovedFromWorld(): any {
      CGameObject.prototype.onRemovedFromWorld.call(this);
      let res: any = this.currentCommand;
      if (res) {
        res = res.cancelCommand();
      }
      return res;
    }

    // Original: sub_42a8e1 at 0x42a8e1
    // vtable slot +0x164; thiscall (this, s0 = target object), ret 4 (0x42a9c8).
    /** If target in range, schedules a CCommand_Id23 attack (mode 3) order on it. */
    issueAttackOrder(target: any): any {
      const nowPtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const timePtr = new CPtr();   // [ebp-0x4] stack CPtr
      let obj: any = this.getHostObject();
      let res: any = obj.getKind();
      if (res === 5) {
        return res;
      }
      const host = this.getHostObject();
      res = host.getKind();
      if (res === 0xc) {
        return res;
      }
      res = this.getMaxDamage(target);
      if (lo16u(res) === 0) {
        return res;
      }
      let command: any = 0;                        // [ebp-0xc]
      if (target.isMobileObject()) {
        obj = new CCommand_Id23(); // decision X2 (ctor sub_4284b0 = CCommand_Id23, 0x483a60)
        const targetHost = target.getHostObject();
        obj = obj.initCommandId23(this.world, targetHost, this, 3);
        command = obj;
      } else {
        obj = new CCommand_Id23().initCommandId23(this.world, target, this, 3); // decision X2
        command = obj;
      }
      const t_1 = this.world.copyGameTimeTo(nowPtr).getValue();
      const when = timePtr.setValue(t_1).value;
      return this.world.scheduleEvent(command, 1, when);
    }

    // Original: sub_42a9d0 at 0x42a9d0
    // vtable slot +0x140 (move one step); thiscall (this, s0 = direction read as word, s1), ret 8 (0x42aa65).
    stepInDirection(direction: any, unused: any): any {
      const dir = lo16s(direction);
      // Table 0x4845d8 = [0x42a9e7, 0x42a9fc, 0x42aa11, 0x42aa26]
      switch (ugt(dir, 3) ? -1 : dir) {
        case 0:
          this.actionState = 4;
          this.stepCountdown = lo16s(getAppTicksPerSecond());
          break;
        case 1:
          this.actionState = 3;
          this.stepCountdown = lo16s(getAppTicksPerSecond());
          break;
        case 2:
          this.actionState = 2;
          this.stepCountdown = lo16s(getAppTicksPerSecond());
          break;
        case 3:
          this.actionState = 1;
          this.stepCountdown = lo16s(getAppTicksPerSecond());
          break;
        default:
          // (ja target)
          this.actionState = 3;
          this.stepCountdown = 0;
          break;
      }
      super.stepInDirection(direction, unused);
      return this.getStepDuration();
    }

    // Original: sub_42aa68 at 0x42aa68
    // vtable slot +0x198; thiscall (this), plain ret. Returns the 16-bit unit-type value word[type*0x34 + 0x484048].
    /** Returns per-type movement step delay (word 0x484048 + type*0x34). */
    getStepDuration(): any {
      const row = Math.imul(this.unitType, 0x34);
      // only ax is written; the upper 16 bits of eax keep
      // the high half of type*0x34 (_abi.json returns "eax")
      return ((row & 0xffff0000) | ro_u16((row + 0x484048) | 0)) | 0;
    }

    // Original: sub_42aa86 at 0x42aa86..0x42b3bd
    // vtable slot +0x5c (per-tick vision / target scan); thiscall (this), plain ret. Returns eax of the exit path.
    scanSurroundings(): any {
      let nearestEnemy: any = 0;                       // best target, non-0x11c
      let nearestFighter: any = 0;                       // best target, 0x11c != 0
      let nearestCellObj: any = 0;                       // nearest cell object
      let unit: any = this.getHostObject();
      if (unit.getKind() === 5) {
        unit = this.getHostObject();
        this.mobileCellPos = unit.getPosition() | 0; // G1 full dword
      } else {
        unit = this.getHostObject();
        const kind = unit.getKind();
        if (kind === 0xc) {
          return kind;
        }
      }
      if (this.isExposed()) {
        this.markSeen();
        if (this.getHostObject()) {
          unit = this.getHostObject();
          unit.markSeen();
        }
      }
      // vision rebuild when position or radius changed
      // x, G1 low half
      let rebuild: any = this.visionCenterX !== lo16s(this.mobileCellPos);
      if (!rebuild) {
        // y, G1 high half
        rebuild = this.visionCenterY !== hi16s(this.mobileCellPos);
      }
      if (!rebuild) {
        rebuild = lo16s(this.getVisionRadius()) !== this.visionMaskRadius;
      }
      if (rebuild) {
        const visRadius = this.getVisionRadius();
        // G1 packed pos
        // cdecl; add esp, 0x10 at 0x42aba7
        this.world.computeVisibilityArea(this.visionMask, this.mobileCellPos, visRadius);
        this.visionCenterX = lo16s(this.mobileCellPos);
        this.visionCenterY = hi16s(this.mobileCellPos);
        this.visionMaskRadius = lo16s(this.getVisionRadius());
      }
      let enemyDist: any = ro_f32(0x4845e8);
      let fighterDist: any = ro_f32(0x4845e8);
      let cellObjDist: any = ro_f32(0x4845e8);
      // [ebp-0x74] is later read as a dword (0x42ac18, 0x42ac6b) whose upper word is stack garbage; every such use
      // keeps only the low 16 bits of the result, so only the word is modelled.
      const radius = lo16s(this.getVisionRadius());
      const x_0 = lo16s(this.mobileCellPos);
      const maxX = (x_0 + radius) | 0;
      let cellX: any = ((x_0 - radius) << 16) >> 16;
      if (!(maxX < cellX)) {
        do {
          // outer loop (column x)
          const y_1 = hi16s(this.mobileCellPos);
          const maxY = (y_1 + radius) | 0;
          let cellY: any = ((y_1 - radius) << 16) >> 16;
          if (!(maxY < cellY)) {
            const maskStride = (2 * radius + 1) | 0;
            do {
              // inner loop (row y)
              L_ae60: {
                // sub eax, dword [[ebp-0x54]] (G1 full dword, only the low
                // 16 bits of the result are used); add eax, dword [ebp-0x74]; mov word [ebp-0x70], ax
                const maskX = ((cellX - this.mobileCellPos + radius) << 16) >> 16;
                // sub eax, dword [[ebp-0x50]] (G2: dword at +0x2e spans y and
                // the low half of auxValue (+0x30); the low 16 bits of the result depend only on y = hi16 of mobileCellPos (+0x2c));
                const maskY = ((cellY - hi16s(this.mobileCellPos) + radius) << 16) >> 16;
                // In bounds: the buffer holds (2R+1)^2 bytes, R = sub_42e420 = max(word +0x1a, word +0x1c) of the unit's
                // stats row (0x42a336..0x42a359), and the index is < (2r+1)^2 with r = vt+0xe8. Slot +0xe8 is sub_42e385 in
                // both CCharacter (0x485320) and CCadillac (0x48563c); it returns word +0x1c (actionState (+0xbc) 1..4, 0x42e3b0),
                // word +0x1a (actionState (+0xbc) < 0xc, 0x42e3cd) or trunc((27 - actionState (+0xbc)) / 15 * word +0x1a) when > 0, else 1
                // (0x42e3d8..0x42e414), never more than R: both words are >= 3 for unit types 0..12 in the image table at
                // 0x48405a / 0x48405c, and unitType (+0xb0) (the row) is written only by the ctor (0x42a2a6) before 0x42a336.
                if (this.visionMask[(Math.imul(maskY, maskStride) + maskX) | 0] === 0) {
                  break L_ae60;
                }
                // = word [ebp-0x90] | word [ebp-0x8e] << 16
                if (!this.world.isCellInMapBounds(pack16(cellX, cellY))) {
                  break L_ae60;
                }
                const objId = this.world.getCellObjectId(pack16(cellX, cellY));
                // object by id, ret 4
                const obj = this.world.getObjectById(objId);
                let reveal: any = this.world.getLocalPlayer() === this.owner;
                if (!reveal) {
                  reveal = !!this.isInformant();
                }
                if (reveal) {
                  obj.markSeen();
                  obj.updateRelation();
                }
                if (this.owner !== 0) {
                  const objOwner = obj.getOwner();
                  if (this.owner.getRelation(objOwner) === 1) {
                    // [ebp-0x68]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                    const distRef = localRef(0);
                    const distPtr = this.getDistanceTo(distRef, obj);
                    const st_d = fromDouble(distPtr.get()); // float32 value, exact; §12a
                    const dist = toFloat32(st_d);
                    const sw_1 = fcomSW(st_d, fromDouble(cellObjDist));
                    // C2 set, unordered
                    if ((sw_1 & 0x100) !== 0 && (sw_1 & 0x400) === 0) {
                      nearestCellObj = obj;
                      cellObjDist = dist;
                    }
                  }
                }
                // mobile standing in the cell object
                unit = obj.getFirstOccupant();
                if (unit) {
                  let reveal2: any = this.world.getLocalPlayer() === this.owner;
                  if (!reveal2) {
                    reveal2 = !!this.isInformant();
                  }
                  if (reveal2) {
                    unit.markSeen();
                    unit.updateRelation();
                  }
                }
                if (!unit) {
                  break L_ae60;
                }
                if (unit.getKind() !== 5) {
                  break L_ae60;
                }
                if (!unit.isAlive()) {
                  break L_ae60;
                }
                if (!unit.isVisibleTo(this)) {
                  break L_ae60;
                }
                L_ae0a: {
                  if (this.owner !== 0) {
                    const unitOwner = unit.getOwner();
                    if (this.owner.getRelation(unitOwner) === 1) {
                      break L_ae0a;
                    }
                    if (!unit.getOwner()) {
                      break L_ae0a;
                    }
                  }
                  if (this.owner !== 0) {
                    break L_ae60;
                  }
                  if (!unit.getOwner()) {
                    break L_ae60;
                  }
                }
                // [ebp-0x60]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                const distRef2 = localRef(0);
                const distPtr2 = this.getDistanceTo(distRef2, unit);
                const unitDist = distPtr2.get();
                if (unit.isUnderAttack()) {
                  const sw_2 = fcomSW(fromDouble(unitDist), fromDouble(fighterDist));
                  if ((sw_2 & 0x100) !== 0 && (sw_2 & 0x400) === 0) {
                    nearestFighter = unit;
                    fighterDist = unitDist;
                  }
                } else {
                  const sw_3 = fcomSW(fromDouble(unitDist), fromDouble(enemyDist));
                  if ((sw_3 & 0x100) !== 0 && (sw_3 & 0x400) === 0) {
                    nearestEnemy = unit;
                    enemyDist = unitDist;
                  }
                }
              }
              cellY = ((cellY + 1) << 16) >> 16;
            } while (((hi16s(this.mobileCellPos) + radius) | 0) >= cellY);
          }
          cellX = ((cellX + 1) << 16) >> 16;
        } while (((lo16s(this.mobileCellPos) + radius) | 0) >= cellX);
      }
      const sw_4 = fcomSW(fromDouble(enemyDist), fromDouble(fighterDist));
      let obj: any;
      if ((sw_4 & 0x100) !== 0 && (sw_4 & 0x400) === 0) {
        obj = nearestEnemy;
      } else {
        obj = nearestFighter;
      }
      if (!this.isAlive()) {
        return 0;
      }
      const orderTgt = this.orderTarget;
      if (orderTgt) {
        if (!orderTgt.isAlive()) {
          this.orderTarget = 0;
        }
      }
      const command = this.currentCommand;
      L_b181: {
        if (!command) {
          break L_b181;
        }
        // four calls of [currentCommand (+0xa8)]->vt[0x50]() compared (al) with 0x17, 0x22, 0x27, 0x28
        // none matches -> jne 0x42b181
        let match: any = (command.getFactoryId() & 0xff) === 0x17;
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x22;
        }
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x27;
        }
        if (!match) {
          match = (this.currentCommand.getFactoryId() & 0xff) === 0x28;
        }
        if (!match) {
          break L_b181;
        }
        this.attackTickCount = 0;
        const actionMode = this.currentCommand.getActionMode();
        if (ugt(actionMode, 4)) {
          break L_b181;
        }
        // table = [0x42af59, 0x42af70, 0x42afc4, 0x42b014, 0x42b0ed]
        switch (actionMode) {
          case 0: {
            const defaultMode = this.getDefaultOrderMode();
            this.orderMode = defaultMode | 0;
            return defaultMode;
          }
          case 1: {
            if (!this.isTargetInRange(this.orderTarget)) {
              return 0;
            }
            this.isAutoTargeting = 0;
            this.orderMode = this.getDefaultOrderMode() | 0;
            this.currentCommand.cancelCommand();
            return this.attack(this.orderTarget);
          }
          case 2: {
            if (!obj) {
              return actionMode;                 // eax still holds the vt+0x90 result, 2
            }
            if (!this.isTargetInRange(obj)) {
              return 0;
            }
            this.isAutoTargeting = 1;
            this.orderMode = this.getDefaultOrderMode() | 0;
            this.currentCommand.cancelCommand();
            return this.attack(obj);
          }
          case 3: {
            L_b0b7: {
              const orderTgt1 = this.orderTarget;
              if (orderTgt1) {
                if (orderTgt1.isMobileObject()) {
                  if (this.isTargetInRange(this.orderTarget)) {
                    break L_b0b7;
                  }
                }
              }
              if (obj) {
                if (this.isTargetInRange(obj)) {
                  this.isAutoTargeting = 1;
                  this.orderMode = 2;
                  this.currentCommand.cancelCommand();
                  return this.attack(obj);
                }
              }
              const orderTgt2 = this.orderTarget;
              if (!orderTgt2) {
                return 0;
              }
              if (!orderTgt2.getOwner()) {
                return 0;
              }
              if (!this.isTargetInRange(this.orderTarget)) {
                return 0;
              }
            }
            this.isAutoTargeting = 1;
            this.orderMode = 2;
            this.currentCommand.cancelCommand();
            return this.attack(this.orderTarget);
          }
          case 4: {
            if (obj) {
              if (this.isTargetInRange(obj)) {
                this.isAutoTargeting = 1;
                this.orderMode = 4;
                this.currentCommand.cancelCommand();
                return this.attack(obj);
              }
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              this.currentCommand.cancelCommand();
              return this.issueAttackOrder(obj);
            }
            if (nearestCellObj === 0) {
              return actionMode;                 // eax still holds the vt+0x90 result, 4
            }
            if (this.isTargetInRange(nearestCellObj)) {
              this.isAutoTargeting = 1;
              this.orderMode = 4;
              this.currentCommand.cancelCommand();
              return this.attack(nearestCellObj);
            }
            this.isAutoTargeting = 1;
            this.orderMode = 4;
            this.currentCommand.cancelCommand();
            return this.issueAttackOrder(nearestCellObj);
          }
        }
      }
      const orderTgt3 = this.orderTarget;
      if (orderTgt3) {
        if (this.isTargetInRange(orderTgt3)) {
          if (this.isAutoTargeting === 0 || this.orderTarget.isMobileObject()) {
            return this.attack(this.orderTarget);
          }
        }
        if (this.getUnitType() === 4) {
          this.orderTarget = 0;
          this.attackTickCount = 0;
        }
      }
      if (obj) {
        if (this.isTargetInRange(obj)) {
          if (this.orderMode !== 3) {
            return this.attack(obj);
          }
        }
      }
      const orderTgt4 = this.orderTarget;
      if (orderTgt4) {
        if (orderTgt4.getOwner()) {
          if (this.isTargetInRange(this.orderTarget)) {
            return this.attack(this.orderTarget);
          }
        }
      }
      this.attackTickCount = 0;
      L_b2ca: {
        if (!obj) {
          break L_b2ca;
        }
        const mode = this.orderMode;
        let attack: any = mode === 2;
        if (!attack) {
          attack = mode === 4;
        }
        if (!attack && mode === 1) {
          // [ebp-0x5c]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
          const distRef3 = localRef(0);
          const distPtr3 = this.getDistanceTo(distRef3, obj);
          const sw_5 = fcomSW(fromDouble(distPtr3.get()), fromDouble(ro_f32(0x4845ec)));
          // C0 or C3 set
          if ((sw_5 & 0x400) === 0 && (sw_5 & 0x4100) !== 0) {
            attack = true;
          }
        }
        if (!attack) {
          if (this.unitType !== 3) {
            break L_b2ca;
          }
          if (obj.getKind() !== 5) {
            break L_b2ca;
          }
          if (obj.getUnitType() !== 5) {
            break L_b2ca;
          }
          // [ebp-0x58]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
          const distRef4 = localRef(0);
          const distPtr4 = this.getDistanceTo(distRef4, obj);
          const sw_6 = fcomSW(fromDouble(distPtr4.get()), fromDouble(ro_f32(0x4845ec)));
          // C0 or C3 set
          if (!((sw_6 & 0x400) === 0 && (sw_6 & 0x4100) !== 0)) {
            break L_b2ca;
          }
        }
        return this.issueAttackOrder(obj);
      }
      if (nearestFighter !== 0 && this.orderMode === 1) {
        return this.issueAttackOrder(nearestFighter);
      }
      const result = this.moveOffCrowdedCell();
      this.actionState = 0;
      return result;
    }

    // Original: sub_42b3c0 at 0x42b3c0
    // vtable slot +0x19c; thiscall (this, s0 unread), ret 4. Returns 1/0 (timer check on lastShotTime (+0xd0) / disguiseStartTime (+0xd4)).
    /** 1 unless disguised (killer: unless fired recently); observer is unused. */
    isVisibleTo(observer: any): any {
      if (this.unitType === 9) {
        const nowPtr1 = new CPtr();  // [ebp-0x14] stack CPtr (decision X2 / X3)
        const delayPtr1 = new CPtr();  // [ebp-0x18] stack CPtr
        const readyPtr1 = new CPtr();  // [ebp-0x10] stack CPtr
        // stays on the stack as sub_429b50's 2nd arg (_abi.md §8, 0x42b40c)
        const now1 = this.world.copyGameTimeTo(nowPtr1).value;
        const interval1 = getBaseTimeInterval();           // cdecl, no args
        const delay1 = delayPtr1.setValue(Math.imul(interval1, 0x1e)).value;
        const ready1 = addGameTime(this.lastShotTime.value, delay1);
        const readyVal1 = readyPtr1.setValue(ready1).value;
        const pending = isUnsignedGreater(readyVal1, now1);
        if (pending === 0) {
          return 0;
        }
        return 1;
      }
      const nowPtr = new CPtr();     // [ebp-0xc] stack CPtr
      const delayPtr = new CPtr();     // [ebp-0x8] stack CPtr
      const laterPtr = new CPtr();     // [ebp-0x4] stack CPtr
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const interval = getBaseTimeInterval();
      const disguiseEnd = (Math.imul(interval, 0x3c) + this.disguiseStartTime) | 0;
      if ((now | 0) >= disguiseEnd) {
        return 1;
      }
      const interval2 = getBaseTimeInterval();
      const delay = delayPtr.setValue(Math.imul(interval2, 0x1e)).field_0x0;
      const ready = addGameTime(this.lastShotTime.field_0x0, delay);
      const later = this.world.copyGameTimeTo(laterPtr).getValue();
      if (uge(ready, later)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_42b490 at 0x42b490
    // vtable slot +0x160; thiscall (this, s0 = map object), ret 4. Iterates s0's object list (s0->vt[0x88]) and
    // returns 0 if any other object o (o != this) has o->vt[0xa0]() == 0 and o->vt[0x54]() != 0, else 1.
    /** Returns 1 unless another live idle unit (no current command) stands in the cell. */
    isCellFreeOfIdleUnits(cell: any): any {
      let isFree: any = 1;
      // not consumed by vt[0x88] (pops nothing); they are the arguments of the
      // iterator call at 0x42b4b4 (_abi.md §8 sim: sub_42b490 0x42b4b4)
      const list = cell.getOccupantList();
      let unit: any = list.seek(4, 0);
      if (unit === 0) {
        return isFree;
      }
      do {
        if (unit !== this) {
          if (unit.getCurrentCommand() === 0) {
            if (unit.isAlive() !== 0) {
              isFree = 0;
            }
          }
        }
        unit = list.seek(5, 0);
      } while (unit !== 0);
      return isFree;
    }

    // Original: sub_42b500 at 0x42b500
    // vtable slot +0x15c; fastcall (this), plain ret. If idle (currentCommand (+0xa8) == 0) and standing in a host that is not a
    // car and is blocked (vt[0x160](host) == 0), tries the 4 neighbouring cells starting at a random direction and
    // calls this->vt[0x140](dir, 0) for the first suitable one. Returns the last eax (see the per-path comments).
    /** If idle in a cell shared with idle units, step to a free adjacent cell. */
    moveOffCrowdedCell(): any {
      let res: any = this;
      if (res.currentCommand !== 0) {
        return res;
      }
      const host = res.hostObject;
      if (host === 0) {
        return res;
      }
      res = host.getKind();
      if (res === 5) {
        return res;
      }
      res = this.isCellFreeOfIdleUnits(this.hostObject);
      if (res !== 0) {
        return res;
      }
      // not read by the callee
      const roll = randomBelow(4);
      const startDir = lo16s(roll);
      // [ebp-0x38..ebp-0x29]: 16-byte local block filled from read-only image dwords:
      // As words: [ebp-0x38 + 2k] = dy[k] = (0, 1, 0, -1); [ebp-0x30 + 2k] = dx[k] = (-1, 0, 1, 0).
      const dirTable = new Uint8Array(16);
      wr32(dirTable, 0, ro_u32(0x484604));
      wr32(dirTable, 4, ro_u32(0x484608));
      wr32(dirTable, 8, ro_u32(0x48460c));
      wr32(dirTable, 12, ro_u32(0x484610));
      let i: any = 0;
      let dir: any = 0;                            // ebx: remainder (direction index), set in the loop
      let found: any = false;                      // true: jump to 0x42b6c4
      do {
        const cellX = lo16s(this.mobileCellPos);
        res = (i + startDir) | 0;
        dir = (res % 4) | 0;
        const k = (dir << 16) >> 16;
        // k is always 0..3: sub_43b187(4) (0x42b54c..0x42b554) returns rand() % 4 with rand = sub_46afb4 in 0..0x7fff, so var_20 is
        // 0..3; si runs 0..3 (0x42b62b jb), so eax = si + var_20 >= 0 and the idiv remainder is 0..3.
        // only the low 16 bits are
        // stored, so the dword read contributes its low word dx[k] (X1 narrow read)
        const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
        const cellY = hi16s(this.mobileCellPos);
        const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
        const newPos = pack16(newX, newY);
        res = this.world.isCellInMapBounds(newPos);
        if (res !== 0) {
          const objId = this.world.getCellObjectId(newPos);
          const w_1 = this.world;
          const neighbor = w_1.getObjectById(objId);
          res = neighbor.getStructureKind();
          if (res === 1) {
            res = this.isCellFreeOfIdleUnits(neighbor);
            if (res !== 0) {
              found = true;
              break;
            }
          }
        }
        i = (i + 1) & 0xffff;
      } while (ult(i, 4));
      if (!found) {
        i = 0;
        do {
          const cellX = lo16s(this.mobileCellPos);
          res = (i + startDir) | 0;
          dir = (res % 4) | 0;
          const k = (dir << 16) >> 16;
          // low word only, X1
          const newX = ((cellX + rd16s(dirTable, 8 + 2 * k)) << 16) >> 16;
          const cellY = hi16s(this.mobileCellPos);
          const newY = ((cellY + rd16s(dirTable, 2 * k)) << 16) >> 16;
          const newPos = pack16(newX, newY);
          res = this.world.isCellInMapBounds(newPos);
          if (res !== 0) {
            const objId = this.world.getCellObjectId(newPos);
            const w_2 = this.world;
            const cell = w_2.getObjectById(objId);
            res = cell.getStructureKind();
            if (res === 1) {
              found = true;                   // falls through to 0x42b6c4
              break;
            }
          }
          i = (i + 1) & 0xffff;
        } while (ult(i, 4));
        if (!found) {
          return res;
        }
      }
      return this.stepInDirection(dir, 0);
    }

    // Original: sub_42b6f0 at 0x42b6f0
    // vtable slot +0x168; thiscall (this, s0 = map object), ret 4. Returns 1 if any object o != this in s0's object
    // list has o->vt[0x11c]() != 0, else 0.
    /** Returns 1 if another object in the cell is in combat (vt11c). */
    isCombatInCell(cell: any): any {
      // arguments of the iterator call at 0x42b70d (vt[0x88] pops nothing;
      // _abi.md §8 sim: sub_42b6f0 0x42b70d)
      const list = cell.getOccupantList();
      let unit: any = list.seek(4, 0);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit !== this) {
          if (unit.isUnderAttack() !== 0) {
            return 1;
          }
        }
        unit = list.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_42b750 at 0x42b750
    // vtable slot +0x118 (can see / reach target); thiscall (this, s0 = target), ret 4. Returns 1 if the target lies
    // inside the vision buffer (visionMask (+0xe4), centred on visionCenterX (+0xe8)/visionCenterY (+0xea), radius visionMaskRadius (+0xec)), is within range
    // (float32 at 0x484044 + type*0x34) and target->vt[0x54]() != 0; else 0.
    isTargetInRange(target: any): any {
      const host = this.hostObject;
      if (host.getKind() !== 5) {
        if (this.isCombatInCell(this.hostObject) !== 0) {
          return 0;
        }
      }
      if (target === 0) {
        return 0;
      }
      const targetPos = target.getPosition();
      this.getVisionRadius();
      // only the low 16 bits are kept, so the dword read is visionCenterX (+0xe8) (G4, X1)
      const maskX = ((lo16s(targetPos) - this.visionCenterX + this.visionMaskRadius) << 16) >> 16;
      // low 16 bits only: visionCenterY (+0xea), G5, X1
      const maskY = ((hi16s(targetPos) - this.visionCenterY + this.visionMaskRadius) << 16) >> 16;
      if (maskX < 0) {
        return 0;
      }
      if (maskY < 0) {
        return 0;
      }
      const maskSize = (2 * lo16s(this.getMaxVisionRadius()) + 1) | 0;
      if (maskSize < maskX) {
        return 0;
      }
      const maskSize2 = (2 * lo16s(this.getMaxVisionRadius()) + 1) | 0;
      if (maskSize2 < maskY) {
        return 0;
      }
      // UNVERIFIED: original reads past the end of the vision buffer visionMask (+0xe4) here. The bound checks use R = vt[0x1ac]()
      // (sub_42e420, max radius; the ctor sizes the buffer (2R+1)^2 at 0x42a336..0x42a356) and accept var_8/var_6 up to
      // 2R+1 inclusive (jl), while the row stride uses r = visionMaskRadius (+0xec) (vt[0xe8] radius cached at 0x42ab96, r <= R), so idx
      // can reach (2r+2)(2R+1), past the buffer when r = R. Ported literally: the JS read yields undefined (nonzero).
      const idx = (Math.imul((2 * this.visionMaskRadius + 1) | 0, maskY) + maskX) | 0;
      if (this.visionMask[idx] === 0) {
        return 0;
      }
      // [ebp-4]: float local written by the callee (slot +0x100 = sub_4387f6 stores through s0 and returns s0)
      const distRef = localRef(0);
      const distPtr = this.getDistanceTo(distRef, target);
      const st_a = fromDouble(distPtr.get());
      const st_b = fromDouble(ro_f32(0x484044 + Math.imul(this.unitType, 0x34)));
      // st0 = st_b vs st1 = st_a
      const sw = fcomSW(st_b, st_a);
      if ((sw & 0x100) !== 0) {               // CF = C0
        return 0;
      }
      if (target.isAlive() === 0) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42b880 at 0x42b880
    // vtable slot +0x180; thiscall (this, s0, s1), ret 8. Forwards to owner->vt[0x80](this, s0, s1) if there is an
    // owner; returns its eax, or 0 (the owner value) when owner (+0x14) is NULL.
    /** Forwards (this, a, b) to the owning player's slot +0x80 if owned. */
    notifyOwner(eventId: any, eventArg: any): any {
      const player = this.owner;
      if (player !== 0) {
        // UNVERIFIED: for a CPlayer/CAIPlayer owner, slot +0x80 (sub_430bd0) does not set eax, so the original returns
        // the owner's vtable address loaded at 0x42b896 (mov eax, [eax]); the JS callee returns undefined, passed through.
        return player.onUnitNotify(this, eventId, eventArg);
      }
      return player;
    }

    // Original: sub_42b8a3 at 0x42b8a3
    // vtable slot +0xfc (death); thiscall (this, s0 = killer or 0), ret 4. Plays the death sound, transfers the bounty
    // (carriedMoney (+0xa4)) to the killer's owner with a message, schedules removal (world event 6) and detaches from the host.
    onDestroyed(killer: any): any {
      if (this.unitType === 3) {
        if (killer !== 0) {
          const hostA = this.getHostObject();
          return this.attack(hostA);
        }
      }
      if (killer !== 0) {
        const hostB = this.getHostObject();
        let visible: any = false;                  // true: reach 0x42b92e
        if (hostB.isVisible() !== 0) {
          visible = true;
        } else if (killer.isVisible() !== 0) {
          visible = true;
        } else if (killer.getKind() === 5) {
          const killerHost = killer.getHostObject();
          if (killerHost.isVisible() !== 0) {
            visible = true;
          }
        }
        if (visible) {
          if (this.world.getLocalPlayer() === this.owner) {
            const typeId = this.unitType;
            let tgt: any = 0x42b94d;
            if (ule(typeId, 0xc)) {
              tgt = ro_u32(0x484614 + 4 * typeId);
            }
            switch (tgt) {
              case 0x42b94d: playGameSound(0xc4, 0); break;
              case 0x42baca: playGameSound(0x7f, 0); break;
              case 0x42badb: playGameSound(0xa0, 0); break;
              case 0x42baef: playGameSound(0x94, 0); break;
              case 0x42bb03: playGameSound(0x73, 0); break;
              case 0x42bb14: playGameSound(0x5f, 0); break;
              case 0x42bb25: playGameSound(0xb8, 0); break;
              case 0x42bb39: playGameSound(0x6e, 0); break;
              case 0x42bb4a: playGameSound(0xac, 0); break;
              default: throw new Error('sub_42b8a3: unexpected jump-table target 0x' + tgt.toString(16));
            }
          }
        }
      }
      // local pointer to carriedMoney (+0xa4)
      if (this.carriedMoney !== 0 && killer !== 0) {
        if (killer.getOwner() !== 0) {
          // push dword [ecx] (carriedMoney (+0xa4), read before the vt[0x78] call and
          // consumed by vt[0x68] below)
          const money = this.carriedMoney;
          const payee = killer.getOwner();
          payee.addIncome(money);
          const killerOwner = killer.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          let toBb5e: any = false;
          if (killerOwner === localPlayer) {
            if (this.owner !== 0) {
              toBb5e = true;
            }
          }
          if (toBb5e) {
            const msgBuffer = new Uint8Array(0x100);   // [ebp-0x20c..ebp-0x10d] char[256] local
            const moneyStr = formatNumberWithSpaces(this.carriedMoney);
            const p14 = this.owner;
            const nameStr = p14.getName();
            const fmt = G.data_4a0cc0.getString(0x1d, 0x10);
            // sprintf; 4 slots pushed
            sprintf(msgBuffer, fmt, nameStr, moneyStr);
            const pos = killer.getPosition();
            postGameMessage(0, pos, msgBuffer);
          } else {
            const localPl = this.world.getLocalPlayer();
            const myOwner = this.owner;
            if (localPl === myOwner && myOwner !== 0) {
              const msgBuffer2 = new Uint8Array(0x100);   // [ebp-0x10c..ebp-0xd] char[256] local
              if (killer.getOwner() === 0) {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const nameStr = killer.getTypeName();
                const fmt = G.data_4a0cc0.getString(0x1d, 0x11);
                sprintf(msgBuffer2, fmt, nameStr, moneyStr);
              } else {
                const moneyStr = formatNumberWithSpaces(this.carriedMoney);
                const rival = killer.getOwner();
                const nameStr = rival.getName();
                const fmt = G.data_4a0cc0.getString(0x1d, 0x12);
                sprintf(msgBuffer2, fmt, nameStr, moneyStr);
              }
              const pos = this.getPosition();
              postGameMessage(1, pos, msgBuffer2);
            }
          }
        }
      }
      const nowPtr = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const tickPtr = new CPtr();     // [ebp-0x8] stack CPtr
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const tickTime = tickPtr.setValue((now + 1) | 0).value;
      this.world.scheduleEvent(this, 6, tickTime);
      this.actionState = 0xc;
      this.animFrame = 0;
      const host = this.hostObject;
      let res: any = host.getKind();
      if (res !== 5) {
        const hostC = this.hostObject;
        res = hostC.moveOccupantToBack(this);
      }
      return res;
    }

    // Original: sub_42bbb0 at 0x42bbb0
    // vtable slot +0x1b4; fastcall (this), plain ret. f = float32 [0x484030 + type*0x34]:
    // returns 1 if !(1.0 > f) (ordered), else (uint16-truncated) 1.0 / f via sub_469eda.
    /** Ticks between shots: 1 if fire rate >= 1, else 1/fireRate. */
    getFireInterval(): any {
      const st_f = fromDouble(ro_f32(0x484030 + Math.imul(this.unitType, 0x34)));
      // st0 = 1.0 vs st1 = f
      const sw = fcomSW(fromInt32(1), st_f);
      // CF = 0 and ZF = 0; PF = C2: unordered
      if (!((sw & 0x4100) === 0) && !((sw & 0x400) !== 0)) {
        return 1;
      }
      const st_q = div(fromInt32(1), fromDouble(ro_f32(0x484030 + Math.imul(this.unitType, 0x34))));
      return crtFtoUint16(st_q);
    }

    // Original: sub_42bc00 at 0x42bc00
    // vtable slot +0xec (take damage); thiscall (this, s0, s1), ret 8. Calls the CMapObject handler sub_438710, resets
    // the hit counters, plays a "hurt" voice for the local player's type-7 unit when HP crosses half of vt[0xf8](),
    // and stores the current world time in lastHitTime (+0xcc). Returns sub_420a90's eax.
    adjustHitPoints(delta: any, source: any): any {
      const oldHp = this.hitPoints;              // u16 storage, 16-bit copy
      super.adjustHitPoints(delta, source);
      this.attackTickCount = 0;
      if (lo16s(this.getFireInterval()) > this.fireAnimCounter) {
        if (lo16s(this.getFireInterval()) > 1) {
          this.fireAnimCounter = 0;
        }
      }
      if (this.unitType === 7) {
        if (this.world.getLocalPlayer() === this.owner) {
          if (ult(this.getMaxHitPoints() >>> 1, u16(oldHp))) {
            if (uge(this.getMaxHitPoints() >>> 1, u16(this.hitPoints))) {
              // signed remainder in edx
              const soundIdx = (readTickCount() | 0) % 3;
              if (soundIdx === 0) {
                playGameSound(0x69, 0);
              } else if (soundIdx === 1) {
                playGameSound(0x6a, 0);
              } else if (soundIdx === 2) {
                playGameSound(0x6b, 0);
              }
            }
          }
        }
      }
      const nowTmp = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const copyTmp = new CPtr();     // [ebp-0x4] stack CPtr
      const now = this.world.copyGameTimeTo(nowTmp).value;
      return this.lastHitTime.setValueAndCopyTo(copyTmp, now);
    }

    // Original: sub_42bcf7 at 0x42bcf7
    // vtable slot +0x1b8; fastcall (this), plain ret. Returns word [0x48405e + type*0x34] in ax; the upper 16 bits of
    // eax are those of type*0x34 (0x42bd07 imul; 0x42bd0a writes only ax).
    /** Returns per-type game-time delay between shots (word 0x48405e). */
    getReloadTime(): any {
      const row = Math.imul(this.unitType, 0x34);
      return setLo16(row, ro_u16(0x48405e + row));
    }

    // Original: sub_42bd15 at 0x42bd15
    // vtable slot +0x104 (attack target); thiscall (this, s0 = target), ret 4. Counts attack ticks (attackTickCount (+0xc8),
    // fireAnimCounter (+0xca)), fires via sub_438873 when the reload time has passed, then faces the target (actionState (+0xbc) = 5..8).
    // _abi.json: the ebp "read" at 0x42bf98 is the high word of the local [ebp-4] plus saved-ebp bytes (dword read of
    // [ebp-2]); only its low 16 bits (= hi16 of [ebp-4]) reach the result, so it is not a parameter.
    attack(target: any): any {
      let result: any;
      let host: any = this.getHostObject();
      if (host.getKind() === 5) {
        result = this.canFireFromCar();
        if (lo16u(result) === 0) {
          return result;
        }
      }
      const myHost = this.getHostObject();
      result = myHost.getKind();
      if (result === 0xc) {
        return result;
      }
      result = this.getMaxDamage(target);
      if (lo16u(result) === 0) {
        return result;
      }
      if (this.getUnitType() === 4) {
        const prevTarget = this.orderTarget;
        if (prevTarget === 0 || prevTarget !== target) {
          this.orderTarget = target;
          this.isAutoTargeting = 0;
          this.attackTickCount = 0;
        }
      }
      if (this.attackTickCount === 0) {
        this.animFrame = 0;
      }
      this.attackTickCount = ((this.attackTickCount + 1) << 16) >> 16;
      let incCa: any = true;                       // false: 0x42c073 ja 0x42bde2 (skip 0x42bddb)
      if (this.getUnitType() === 8) {
        const reloadTmp = new CPtr();  // [ebp-0x20] stack CPtr (decision X2 / X3)
        const nowTmp = new CPtr();  // [ebp-0x1c] stack CPtr
        const reload = reloadTmp.setValue(lo16s(this.getReloadTime())).value;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.copyGameTimeTo(nowTmp).getValue();
        if (ugt(readyTime, now)) {
          incCa = false;
        }
      }
      if (incCa) {
        this.fireAnimCounter = ((this.fireAnimCounter + 1) << 16) >> 16;
      }
      if (this.getUnitType() === 4) {
        // signed /2, toward zero
        const fireInterval = lo16s(this.getFireInterval());
        const half = (fireInterval - (fireInterval >> 31)) >> 1;
        if (half < this.attackTickCount) {
          if (this.world !== 0) {
            const targetOwner = target.getOwner();
            if (targetOwner === this.world.getLocalPlayer()) {
              host = this.getHostObject();
              host.markSeen();
              this.markSeen();
            }
          }
        }
      }
      if (!(lo16s(this.getFireInterval()) > this.attackTickCount)) {
        const reloadTmp2 = new CPtr();  // [ebp-0x18] stack CPtr (decision X2 / X3)
        const nowTmp2 = new CPtr();  // [ebp-0x14] stack CPtr
        const reload = reloadTmp2.setValue(lo16s(this.getReloadTime())).value;
        const readyTime = addGameTime(this.lastShotTime.value, reload);
        const now = this.world.copyGameTimeTo(nowTmp2).getValue();
        if (!ugt(readyTime, now)) {
          super.attack(target);
          host = this.getHostObject();
          let visible: any = false;                // true: reach 0x42bef6
          if (host.isVisible() !== 0) {
            visible = true;
          } else if (target.isVisible() !== 0) {
            visible = true;
          } else if (target.getKind() === 5) {
            const targetHost = target.getHostObject();
            if (targetHost.isVisible() !== 0) {
              visible = true;
            }
          }
          if (visible) {
            playGameSound(ro_i32(0x484554 + 4 * this.unitType), 0);
          }
          const nowTmp3 = new CPtr();   // [ebp-0x10] stack CPtr
          const copyTmp = new CPtr();    // [ebp-0xc] stack CPtr
          const shotTime = this.world.copyGameTimeTo(nowTmp3).value;
          this.lastShotTime.setValueAndCopyTo(copyTmp, shotTime);
          this.attackTickCount = 0;
          const k = this.getUnitType();
          if (k === 4) {
            this.shotEffectFrame = 0xa;
          } else if (k === 8) {
            this.shotEffectFrame = 1;
          } else {
            this.shotEffectFrame = -1;
          }
        }
      }
      const myX = lo16s(this.mobileCellPos);
      const targetPos = target.getPosition();
      const deltaX = ((myX - lo16s(targetPos)) << 16) >> 16;
      const myY = hi16s(this.mobileCellPos);
      const targetPos2 = target.getPosition();
      result = targetPos2;
      // only the low
      // 16 bits are stored, i.e. hi16 of [ebp-4] (X1 narrow read)
      const deltaY = ((myY - hi16s(targetPos2)) << 16) >> 16;
      let tgt: any;
      if (deltaX === 0) {
        tgt = (deltaY < 0) ? 7 : 5;
      } else if (deltaY === 0) {
        tgt = (deltaX < 0) ? 6 : 8;
      } else if (deltaX > 0) {
        if (deltaY >= deltaX) {
          tgt = 5;
        } else {
          result = (-deltaY) | 0;
          tgt = (result >= deltaX) ? 7 : 8;      // 8
        }
      } else {
        result = setLo16(result, deltaX);
        if (deltaY > deltaX) {
          tgt = (((-deltaY) | 0) > deltaX) ? 6 : 5;
        } else {
          tgt = 7;
        }
      }
      // = 8; 0x42bfe3: = 7; 0x42bffc: = 5; 0x42c008: = 6 (mov dword [ebx+0xbc], n; jmp 0x42c012)
      this.actionState = tgt;
      if (this.unitType === 3) {
        this.hitPoints = 0;
        result = this.onDestroyed(0);
      }
      return result;
    }

    // Original: sub_42c0a0 at 0x42c0a0
    // vtable slot +0x188; fastcall (this), plain ret. Returns sub_43ab50(world, this).
    /** Removes this unit from the world object table and scheduler. */
    removeFromWorld(): any {
      return this.world.unregisterObject(this);
    }

    // Original: sub_42c0c0 at 0x42c0c0..0x42c16f
    // vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word), ret 4. The jump-table
    // fragments sub_42c0f2, sub_42c11b, sub_42c144 are its case bodies and are ported inline here.
    // `push edi` (0x42c0cc, 0x42c102, 0x42c12b, 0x42c154) pushes edi whose low word is [ebp+8] (0x42c0c8: mov di,
    // word [ebp+8]) and whose high word is the caller's edi. The callees read that slot only as a word (sub_42caf0
    // 0x42caf8 `mov si, word [ebp+8]`, sub_42f1d3 0x42f1f1 `cmp word [ebp+8]`, sub_428752 0x428783 movsx), so the
    // 16-bit di is passed.
    issueCommand(commandId: any): any {
      const cmd = lo16s(commandId);
      const res = this.canExecuteCommand(cmd);
      if (res === 0) {
        return res;
      }
      if (ugt(cmd, 0xc)) {
        return res;
      }
      const tgt = ro_u32(0x484648 + 4 * cmd);
      switch (tgt) {
        case 0x42c0f2:                        // ---- 0x42c0f2 (fragment sub_42c0f2), table entry 3 ----
        case 0x42c11b:                        // ---- 0x42c11b (fragment sub_42c11b), table entry 10 ----
        case 0x42c144: {                      // ---- 0x42c144 (fragment sub_42c144), table entries 11, 12 ----
          // The three case bodies are byte-identical apart from their addresses:
          let command: any = new CCommand_Id24().initCommandId24(this.world, this, cmd);   // decision X2 (ctor sub_428752 = CCommand_Id24)
          // 0x42c110..0x42c114 (0x42c139.., 0x42c162..): push ebx; ecx = [esi+8]; call sub_43b297 (ret 4)
          return this.world.issueCommand(command);
        }
        case 0x42c16b:                        // table entries 0-2, 4-9
          return res;
        default:
          throw new Error('sub_42c0c0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42c0c0 (jump-table cases 11/12), not an entry point

    // Original: sub_42c172 at 0x42c172
    // vtable slot +0x190; thiscall (this, s0 = packed cell position), ret 4. Returns 1 if the cell is a hostile
    // building (vt[0x158]() is 4 or 3 and owned by another player) or holds a car (kind 5) of another player; else 0.
    /** 1 if the cell holds a hostile-owned building (class 3/4) or enemy car. */
    isEnemyAt(pos: any): any {
      const objId = this.world.getCellObjectId(pos);
      const w = this.world;
      const cellObj = w.getObjectById(objId);
      let check: any = false;                      // true: reach 0x42c1ae
      if (cellObj.getStructureKind() === 4) {
        check = true;
      } else if (cellObj.getStructureKind() === 3) {
        check = true;
      }
      if (check) {
        if (cellObj.getOwner() !== this.owner) {
          return 1;
        }
      }
      const occupant = cellObj.getFirstOccupant();
      if (occupant === 0) {
        return 0;
      }
      if (occupant.getKind() !== 5) {
        return 0;
      }
      if (occupant.getOwner() === this.owner) {
        return 0;
      }
      return 1;
    }

    // Original: sub_42c1f6 at 0x42c1f6..0x42c501
    // vtable slot +0xc0 (command on a target cell); thiscall (this, s0 = command id, read as word, s1 = packed cell
    // position), ret 8. The jump-table fragments sub_42c3be, sub_42c3ec, sub_42c41a (and 0x42c258, 0x42c357, 0x42c445,
    // 0x42c470, 0x42c4ad, 0x42c4d8) are its case bodies and are ported inline here.
    issueCommandAtCell(commandId: any, cellPos: any): any {
      const objId = this.world.getCellObjectId(cellPos);
      const w = this.world;
      const cellObj = w.getObjectById(objId);
      let tmp: any = cellObj.getFirstOccupant();
      let targetObj: any;
      if (tmp === 0) {
        targetObj = cellObj;
      } else {
        targetObj = tmp;
      }
      const res = this.canExecuteCommand(commandId);
      if (res === 0) {
        return res;
      }
      tmp = lo16s(commandId);
      if (ugt(tmp, 8)) {
        return res;
      }
      const tgt = ro_u32(0x48467c + 4 * tmp);
      switch (tgt) {
        case 0x42c258: {                      // ---- 0x42c258 (table entry 0) ----
          let toC4ad: any = false;
          if (targetObj.getKind() === 5) {
            if (targetObj.getUnitType() === 5) {
              if (this.getUnitType() !== 5) {
                toC4ad = true;
              }
            }
          }
          if (toC4ad) {
            let command: any = new CCommand_Id38().initCommandId38(this.world, targetObj, this, 2);   // decision X2 (ctor sub_42fc30 = CCommand_Id38)
            return this.world.issueCommand(command);
          }
          if (this.getUnitType() === 0xb) {
            let command: any = new CCommand_Id40().initCommandId40(this.world, targetObj, this, 0);   // decision X2 (ctor sub_42fc60 = CCommand_Id40)
            return this.world.issueCommand(command);
          }
          if (cellObj.getKind() === 0) {
            const cellOwner = cellObj.getOwner();
            const myOwner = this.owner;
            if (cellOwner !== myOwner && myOwner !== 0) {
              if (lo16u(myOwner.isBribePanelEnabled()) !== 0) {
                let command: any = new CCommand_Id34().initCommandId34(this.world, cellObj, this);   // decision X2 (ctor sub_428bc8 = CCommand_Id34)
                return this.world.issueCommand(command);
              }
            }
          }
          if (this.unitType !== 3) {
            let cmd1: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 2);   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            tmp = cmd1;
          } else {
            let cmd2: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 0);    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            tmp = cmd2;
          }
          return this.world.issueCommand(tmp);
        }
        case 0x42c357: {                      // ---- 0x42c357 (table entry 1) ----
          if (this.unitType !== 3) {
            let cmd3: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 3);    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            tmp = cmd3;
          } else {
            let cmd4: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 1);    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            tmp = cmd4;
          }
          return this.world.issueCommand(tmp);
        }
        case 0x42c3be: {                      // ---- 0x42c3be (fragment sub_42c3be, table entry 5) ----
          let command: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 0);   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          return this.world.issueCommand(command);
        }
        case 0x42c3ec: {                      // ---- 0x42c3ec (fragment sub_42c3ec, table entry 6) ----
          let command: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 1);   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          return this.world.issueCommand(command);
        }
        case 0x42c41a: {                      // ---- 0x42c41a (fragment sub_42c41a, table entry 4) ----
          let command: any = new CCommand_Id23().initCommandId23(this.world, targetObj, this, 4);   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          return this.world.issueCommand(command);
        }
        case 0x42c445: {                      // ---- 0x42c445 (table entry 2) ----
          let command: any = new CCommand_Id34().initCommandId34(this.world, cellObj, this);   // decision X2 (ctor sub_428bc8 = CCommand_Id34)
          return this.world.issueCommand(command);
        }
        case 0x42c470: {                      // ---- 0x42c470 (table entry 8) ----
          let command: any = new CCommand_Id39();   // decision X2 (ctor sub_4292e0 = CCommand_Id39)
          const host = this.getHostObject();
          command = command.initCommandId39(this.world, this, host, cellObj);
          return this.world.issueCommand(command);
        }
        case 0x42c4a4:                        // table entries 3, 7
          return res;
        default:
          throw new Error('sub_42c1f6: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42c1f6 (jump-table case), not an entry point

    // Original: sub_42c503 at 0x42c503
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 = object), ret 8 (0x42c5f2).
    handleNotification(eventCode: any, sender: any): any {
      const msgBuffer = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100]
      const schedPtr = new CPtr();   // [ebp-0x104] stack CPtr (decision X2 / X3)
      const nowPtr = new CPtr();   // [ebp-0x108] stack CPtr (decision X2 / X3)
      const code = eventCode & 0xffff;               // only ax written
      let obj: any = sender;
      let res: any;
      if (code === 0x3) {
        res = this.currentCommand;
        if (res) {
          res = res.cancelCommand();
        }
        this.commandFlagB4 = 0;
        return res;
      }
      if (code === 0xa) {
        res = this.owner;
        if (!res) return res;
        res = res.spendFavoursFor(0x12);
        if (res === 0) return res;
        const nowTime = this.world.copyGameTimeTo(nowPtr);
        res = nowTime.getValue();
        this.disguiseStartTime = res | 0;
        return res;
      }
      if (code === 0xb) {
        if (!obj) {
          // UNVERIFIED: only ax (= 0xb) was written; eax's upper 16 bits are the caller's stale eax.
          return code;
        }
        let ok: any = 0;                           // 1 = reached 0x42c686
        let typeId: any = this.unitType;
        if (typeId === 0 || typeId === 0x1) {
          res = obj.spendFavoursFor(0x2c);
          if (res !== 0) ok = 1;
        }
        if (!ok) {
          typeId = this.unitType;
          if (typeId === 0x8 || typeId === 0x3 || typeId === 0x2) {   // cmp 8 / 3 / 2
            res = obj.spendFavoursFor(0x31);
            if (res !== 0) ok = 1;
          }
        }
        if (!ok) {
          res = obj.hasFavoursFor(0x34);
          if (res === 0) return res;
        }
        obj = new CCommandEx_48da88().initCommandEx48da88(this.world, this, 1);   // decision X2 (ctor sub_4460c5 = CCommandEx_48da88)
        const t = this.world.copyGameTimeTo(schedPtr).field_0x0;
        return this.world.scheduleEvent(obj, 1, t);
      }
      if (code !== 0xc) {
        // UNVERIFIED: only ax (= (u16)s0) was written; eax's upper 16 bits are the caller's stale eax.
        return code;
      }
      if (!obj) {
        // UNVERIFIED: only ax (= 0xc) was written; eax's upper 16 bits are the caller's stale eax.
        return code;
      }
      res = obj.canAfford(0x30d40);
      if (res === 0) return res;
      if (this.owner === obj) return res;
      let show: any = 0;                           // 1 = reached 0x42c59d
      res = this.world.getLocalPlayer();
      if (res === obj) {
        show = 1;
      } else {
        res = this.getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (res === localPlayer) show = 1;
      }
      if (show) {
        const name = this.getTypeName();
        const fmt = G.data_4a0cc0.getString(0x1d, 0x13);
        // sprintf, caller cleanup
        sprintf(msgBuffer, fmt, name);
        // sub_424230 pops nothing
        const pos = this.getPosition();
        // 6 slots, incl. sprintf's 3
        // Stack-sharing (_abi.md §8, 0x42c5d1, proven): the buffer pushed at 0x42c5c6 is sub_408a70's 3rd slot;
        // slots 4..6 are sprintf's leftover args (buf, fmt, name).
        postGameMessage(0, pos, msgBuffer, msgBuffer, fmt, name);
      }
      this.setOwner(obj);
      return obj.spendMoney(0x30d40);
    }

    // Original: sub_42c6c6 at 0x42c6c6
    // vtable slot +0xc4 (hotkey); thiscall (this, s0 = key char, s1..s3 unread), ret 0x10 (0x42c758). Returns 1.
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any {
      if (keyChar === 0x47 || keyChar === 0x67) {     // 'G' / 'g' -> 0x42c70d
        this.issueCommand(0);
      } else if (keyChar === 0x41 || keyChar === 0x61) {   // 'A' / 'a' -> 0x42c71b
        this.issueCommand(1);
      } else if (keyChar === 0x46 || keyChar === 0x66) {   // 'F' / 'f' -> 0x42c729
        this.issueCommand(5);
      } else if (keyChar === 0x53 || keyChar === 0x73) {   // 'S' / 's' -> 0x42c751 (nothing)
      } else if (keyChar === 0x4e || keyChar === 0x6e) {   // 'N' / 'n' -> 0x42c737
        this.issueCommand(3);
      } else if (keyChar === 0x50 || keyChar === 0x70) {   // 'P' / 'p' -> 0x42c745
        this.issueCommand(2);
      }
      return 1;
    }

    // Original: sub_42c760 at 0x42c760
    // vtable slot +0xc8 (order on a clicked object); thiscall (this, s0 = target object, s1 = flag), ret 8.
    issueOrderOnTarget(target: any, modifier: any): any {
      if (this.getUnitType() === 0xb) {
        const pos = target.getPosition();
        return this.issueCommandAtCell(0, pos);
      }
      let order: any = 1;                          // 1 = 0x42c7d0, 0 = 0x42c84e
      if (target.getKind() !== 0) {
        // fallthrough to 0x42c7d0
      } else if (target.getOwner() === this.owner) {
      } else if (target.getBusinessCategory() === 0x7) {
      } else {
        const player = this.owner;
        if (!player) {
          order = 0;
        } else if ((player.isBribePanelEnabled() & 0xffff) !== 0) {
          order = 0;
        }
      }
      if (order) {
        const pos = target.getPosition();
        if (this.isEnemyAt(pos) !== 0) {
          if (modifier !== 0) {
            const pos1 = target.getPosition();
            return this.issueCommandAtCell(0x6, pos1);
          }
          const pos2 = target.getPosition();
          return this.issueCommandAtCell(0x1, pos2);
        }
        if (modifier !== 0) {
          const pos3 = target.getPosition();
          return this.issueCommandAtCell(0x5, pos3);
        }
        const pos4 = target.getPosition();
        return this.issueCommandAtCell(0x0, pos4);
      }
      const pos5 = target.getPosition();
      return this.issueCommandAtCell(0x2, pos5);
    }

    // Original: sub_42c868 at 0x42c868
    // vtable slot +0x108; thiscall (this), plain ret. Returns (u16) chop(float32 [0x484030 + type*0x34]).
    getShotsPerAttack(): any {
      const row = Math.imul(this.unitType, 0x34);
      // unit-type table float32, _globals.md l.1226
      return crtFtoUint16(fromDouble(ro_f32(0x484030 + row)));
    }

    // Original: sub_42c890 at 0x42c890
    // vtable slot +0x10c; thiscall (this, s0 = other object), ret 4 (0x42c92a / 0x42c942 / 0x42c95a).
    getMinDamage(target: any): any {
      const readyPtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const nowPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const delayPtr = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      if (target && target.getKind() === 0x5 && target.getUnitType() !== 0x5) {
        if (this.getUnitType() === 0x9) {
          const now = this.world.copyGameTimeTo(nowPtr).value;
          const c1 = delayPtr.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).value;
          const readyTime = addGameTime(this.lastShotTime.value, c1);
          const v = readyPtr.setValue(readyTime).value;
          if (isUnsignedGreater(v, now) !== 0) {
            return 0x14;
          }
        }
        // upper 16 bits of eax keep the imul result
        const row = Math.imul(this.unitType, 0x34);
        return (row & 0xffff0000) | ro_u16(0x484034 + row);   // _globals.md l.1227
      }
      const row2 = Math.imul(this.unitType, 0x34);
      return (row2 & 0xffff0000) | ro_u16(0x484038 + row2);     // _globals.md l.1229
    }

    // Original: sub_42c960 at 0x42c960
    // vtable slot +0x110; thiscall (this, s0 = other object), ret 4 (0x42c9fa / 0x42ca12 / 0x42ca2a).
    getMaxDamage(target: any): any {
      const readyTmp = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const nowTmp = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const cooldownTmp = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      if (target && target.getKind() === 0x5 && target.getUnitType() !== 0x5) {
        if (this.getUnitType() === 0x9) {
          const now = this.world.copyGameTimeTo(nowTmp).value;
          const c1 = cooldownTmp.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).value;
          const readyTime = addGameTime(this.lastShotTime.value, c1);
          const v = readyTmp.setValue(readyTime).value;
          if (isUnsignedGreater(v, now) !== 0) {
            return 0x1e;
          }
        }
        // upper 16 bits of eax keep the imul result
        const tableOff = Math.imul(this.unitType, 0x34);
        return (tableOff & 0xffff0000) | ro_u16(0x484036 + tableOff);   // _globals.md l.1228
      }
      const tableOff2 = Math.imul(this.unitType, 0x34);
      return (tableOff2 & 0xffff0000) | ro_u16(0x48403a + tableOff2);     // _globals.md l.1230
    }

    // Original: sub_42ca30 at 0x42ca30
    // vtable slot +0x114; thiscall (this, s0 unread), ret 4 (0x42ca73 / 0x42ca8a).
    getHitChance(distance: any): any {
      const host = this.getHostObject();
      if (host.getKind() === 0x5) {
        const tableOff = Math.imul(this.unitType, 0x34);
        const v = ro_i16(0x48403c + tableOff);
        // float32 0.2, _globals.md l.1269
        return crtFtoUint16(mul(fromInt32(v), fromDouble(ro_f32(0x4846a4))));
      }
      // upper 16 bits keep the imul result
      const tableOff2 = Math.imul(this.unitType, 0x34);
      return (tableOff2 & 0xffff0000) | ro_u16(0x48403c + tableOff2);
    }

    // Original: sub_42ca90 at 0x42ca90
    // vtable slot +0xf8; thiscall (this), plain ret. Returns movsx word [0x48403e + type*0x34] (max HP).
    getMaxHitPoints(): any {
      const tableOff = Math.imul(this.unitType, 0x34);
      return ro_i16(0x48403e + tableOff);
    }

    // Original: sub_42cab0 at 0x42cab0
    // vtable slot +0x120; thiscall (this), plain ret.
    getAttackRadius(): any {
      const tableOff = Math.imul(this.unitType, 0x34);
      // upper 16 bits of eax keep the imul result
      return (tableOff & 0xffff0000) | ro_u16(0x484056 + tableOff);
    }

    // Original: sub_42cad0 at 0x42cad0
    // vtable slot +0x124; thiscall (this), plain ret.
    getScatterChance(): any {
      const row = Math.imul(this.unitType, 0x34);
      // upper 16 bits of eax keep the imul result
      return (row & 0xffff0000) | ro_u16(0x484058 + row);
    }

    // Original: sub_42caf0 at 0x42caf0
    // vtable slot +0x1c0 (command available?); thiscall (this, s0 = command id read as word), ret 4. Returns 0/1.
    /** Returns 1 if the given command id may be executed by this unit now. */
    canExecuteCommand(commandId: any): any {
      const nowTmp = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const cmd = lo16s(commandId);
      if (this.unitType === 0x7) return 0;
      if (this.isAlive() === 0) return 0;
      if (this.getHostObject() === 0) return 0;
      const h1 = this.getHostObject();
      if (h1.getKind() === 0x5) return 0;
      const h2 = this.getHostObject();
      if (h2.getKind() === 0xc) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === 0x1 || cmd === 0x2 || cmd === 0x8) return 0;   // cmp si, 1 / 2 / 8
        }
        if (cmd === 0 || cmd === 0x1 || cmd === 0x5 || cmd === 0x3 || cmd === 0x6 || cmd === 0x4 || cmd === 0x2 || cmd === 0x8) {
          return 1;
        }
        if (cmd !== 0xa) return 0;
        const pl = this.owner;
        if (pl.hasFavoursFor(0x12) === 0) return 0;
        const nowRef = this.world.copyGameTimeTo(nowTmp);
        const now = nowRef.getValue();
        const value = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > value) return 1;
        return 0;
      }
      if (cmd === 0xb) {
        let value: any = this.unitType;
        if (value === 0 || value === 0x1) {
          const p0 = this.world.getLocalPlayer();
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;
        }
        value = this.unitType;
        if (value === 0x8 || value === 0x3 || value === 0x2) {   // cmp 8 / 3 / 2
          const p1 = this.world.getLocalPlayer();
          if (p1.hasFavoursFor(0x31) !== 0) return 1;
        }
        const p2 = this.world.getLocalPlayer();
        if (p2.hasFavoursFor(0x34) === 0) return 0;
        return 1;
      }
      if (cmd !== 0xc) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42cce5 at 0x42cce5
    // vtable slot +0x1c4 (command enabled?); thiscall (this, s0 = command id read as word), ret 4. Returns 0/1.
    /** Returns 1 if the command panel shows the button for this command id. */
    hasCommandButton(commandId: any): any {
      const nowPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const cmd = lo16s(commandId);
      if (this.unitType === 0x7) return 0;
      if (this.isAlive() === 0) return 0;
      if (this.getHostObject() === 0) return 0;
      const h1 = this.getHostObject();
      if (h1.getKind() === 0x5) return 0;
      const h2 = this.getHostObject();
      if (h2.getKind() === 0xc) return 0;
      if (this.world.getLocalPlayer() === this.owner) {
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (cmd === 0x1 || cmd === 0x2 || cmd === 0x8) return 0;   // cmp di, 1 / 2 / 8
        }
        if (cmd === 0x2) {
          const pl = this.owner;
          if ((pl.isBribePanelEnabled() & 0xffff) === 0) return 0;
        }
        if (cmd === 0 || cmd === 0x1 || cmd === 0x2 || cmd === 0x8) return 1;
        if (cmd !== 0xa) return 0;
        const pl2 = this.owner;
        if (pl2.hasFavoursFor(0x12) === 0) return 0;
        const nowTime = this.world.copyGameTimeTo(nowPtr);
        const now = nowTime.getValue();
        const value = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
        if ((now | 0) > value) return 1;
        return 0;
      }
      if (cmd === 0xb) {
        let value: any = this.unitType;
        if (value === 0 || value === 0x1) {
          const p0 = this.world.getLocalPlayer();
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;
        }
        value = this.unitType;
        if (value === 0x8 || value === 0x3 || value === 0x2) {   // cmp 8 / 3 / 2
          const p1 = this.world.getLocalPlayer();
          if (p1.hasFavoursFor(0x31) !== 0) return 1;
        }
        const p2 = this.world.getLocalPlayer();
        if (p2.hasFavoursFor(0x34) === 0) return 0;
        return 1;
      }
      if (cmd !== 0xc) return 0;
      if (this.isInformant() === 0) return 0;
      return 1;
    }

    // Original: sub_42ced7 at 0x42ced7
    // vtable slot +0x1e4; thiscall (this), plain ret. Returns exposedTime (+0xd8) == 2000000 (sentinel, Mobiles.md §5 0xd8).
    /** Returns 1 if the exposure time is the 2000000 informant sentinel. */
    isInformant(): any {
      if (this.exposedTime === 0x1e8480) return 1;
      return 0;
    }

    // Original: sub_42cef8 at 0x42cef8..0x42d24d
    // vtable slot +0xd0 (selection / order acknowledgement sound); thiscall (this, s0 = event read as word), ret 4.
    // Jump tables 0x4846a8, 0x4846dc, 0x48470c, 0x484740 are dispatched on the target read from the image (§ header).
    playEventSound(eventId: any): any {
      const evt = lo16s(eventId);
      let typeIdx: any;
      if (evt === 0x1) {
        if (this.world.getLocalPlayer() === this.owner && this.unitType !== 0x7 && this.isAlive() !== 0) {
          typeIdx = (this.unitType - 1) | 0;
          const tgt = ugt(typeIdx, 0xb) ? 0x42d23a : ro_u32(0x484740 + typeIdx * 4);
          switch (tgt) {
            case 0x42d1a7: playGameSound(0x5d, 0); break;
            case 0x42d1b5: playGameSound(0x7d, 0); break;
            case 0x42d1c3: playGameSound(0x92, 0); break;
            case 0x42d1d4: playGameSound(0x9e, 0); break;
            case 0x42d1e5: playGameSound(0x71, 0); break;
            case 0x42d1f3: playGameSound(0xb6, 0); break;
            case 0x42d204: playGameSound(0x36, 0); break;
            case 0x42d215: playGameSound(0x6c, 0); break;
            case 0x42d226: playGameSound(0xaa, 0); break;
            case 0x42d23a: playGameSound(0xc2, 0); break;    // 0x42d23a..0x42d246 (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 12 dwords of table 0x484740 (image) are case targets above
          }
          // 0x42d1b3 etc.: jmp 0x42d188. sub_408a92 returns none:
          // eax not set: original returns sub_408a92's leftover eax (UNVERIFIED for any caller that uses it)
          return;
        }
        const type = this.unitType;
        if (type === 0x7) return type;
        typeIdx = type;
        const tgt = ugt(typeIdx, 0xc) ? 0x42cfdf : ro_u32(0x4846a8 + typeIdx * 4);
        switch (tgt) {
          case 0x42cf5c: playGameSound(0x7e, 0); break;
          case 0x42cf6d: playGameSound(0x93, 0); break;
          case 0x42cf81: playGameSound(0x9f, 0); break;
          case 0x42cf95: playGameSound(0xb7, 0); break;
          case 0x42cfa9: playGameSound(0x5e, 0); break;
          case 0x42cfba: playGameSound(0x6d, 0); break;
          case 0x42cfcb: playGameSound(0xab, 0); break;
          case 0x42cfdf: playGameSound(0xc3, 0); break;      // 0x42cfdf..0x42cfeb (default)
          default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 13 dwords of table 0x4846a8 (image) are case targets above
        }
        // jmp 0x42d188. eax not set: original returns sub_408a92's leftover eax (sub_408a92 returns none)
        return;
      }
      if (evt === 0x2) {
        const t = readTickCount();
        if ((t | 0) < ((this.lastVoiceTick + 0x3e8) | 0)) {
          typeIdx = this.unitType;
          const tgt = ugt(typeIdx, 0xb) ? 0x42d0a8 : ro_u32(0x4846dc + typeIdx * 4);
          switch (tgt) {
            case 0x42d022: playGameSound(0xa7, 0); break;
            case 0x42d036: playGameSound(0x7a, 0); break;
            case 0x42d047: playGameSound(0x67, 0); break;
            case 0x42d058: playGameSound(0xbf, 0); break;
            case 0x42d06c: playGameSound(0x8f, 0); break;
            case 0x42d080: playGameSound(0x9b, 0); break;
            case 0x42d094: playGameSound(0xb3, 0); break;
            case 0x42d0a8: playGameSound(0xcb, 0); break;    // 0x42d0a8..0x42d0b4 (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 12 dwords of table 0x4846dc (image) are case targets above
          }
        } else {
          typeIdx = this.unitType;
          const tgt = ugt(typeIdx, 0xc) ? 0x42d162 : ro_u32(0x48470c + typeIdx * 4);
          switch (tgt) {
            case 0x42d0d2: playGameSound(0x66, 0); break;
            case 0x42d0e3: playGameSound(0x8e, 0); break;
            case 0x42d0f4: playGameSound(0x9a, 0); break;
            case 0x42d105: playGameSound(0xa6, 0); break;
            case 0x42d116: playGameSound(0x79, 0); break;
            case 0x42d124: playGameSound(0xbe, 0); break;
            case 0x42d135: playGameSound(0x37, 0); break;
            case 0x42d143: playGameSound(0x6f, 0); break;
            case 0x42d151: playGameSound(0xb2, 0); break;
            case 0x42d162: playGameSound(0xca, 0); break;    // 0x42d162..0x42d16e (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 13 dwords of table 0x48470c (image) are case targets above
          }
        }
        const tick = readTickCount();
        this.lastVoiceTick = tick | 0;
        return tick;
      }
      // CMapObject base, ret 4
      return super.playEventSound(eventId);
    }

    // Original: sub_42d250 at 0x42d250
    // vtable slot +0x144; thiscall (this, s0 = object, s1 = flag), ret 8. Returns 0 / 1 / 2.
    classifyMoveTarget(cell: any, checkEnterable: any): any {
      const target = this.orderTarget;
      if (target && target.isAlive() !== 0 && this.isTargetInRange(this.orderTarget) !== 0) {
        return 1;
      }
      if (checkEnterable !== 0) {
        if (this.isCellFreeOfIdleUnits(cell) === 0) return 0;
      }
      if (cell.getStructureKind() === 0x1) return 2;
      return 0;
    }

    // Original: sub_42d2c1 at 0x42d2c1..0x42d5e3
    // vtable slot +0x10 (command panel + portrait); thiscall (this, s0 = panel object, s1 = alt flag), ret 8.
    // sub_437760 / sub_4383b0 do not read ecx; the original loads ecx = s0 before each call.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // Dword tables indexed [4*ecx + table] with ecx = [ebx+0xb0] (read-only, _globals.md l.1251..1259).
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(0x5, 0, ro_u32(0x4843e8 + this.unitType * 4), G.data_4a137c, ro_i8(0x4842d9));
          } else {
            setGameHudButton(0, 0, ro_u32(0x4842e4 + this.unitType * 4), G.data_4a1368, ro_i8(0x4842d4));
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(0x6, 0x1, ro_u32(0x48441c + this.unitType * 4), G.data_4a1380, ro_i8(0x4842da));
          } else {
            setGameHudButton(0x1, 0x1, ro_u32(0x484318 + this.unitType * 4), G.data_4a136c, ro_i8(0x4842d5));
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(0x2, 0x2, ro_u32(0x48434c + this.unitType * 4), G.data_4a1370, ro_i8(0x4842d6));
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(0x3, 0x3, ro_u32(0x484380 + this.unitType * 4), G.data_4a1374, ro_i8(0x4842d7));
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 0x4, ro_u32(0x4844ec + this.unitType * 4), G.data_4a1390, ro_i8(0x4842de));
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(0x8) !== 0) {
          setGameHudButton(0x8, 0x5, ro_u32(0x484484 + this.unitType * 4), G.data_4a1388, ro_i8(0x4842dc));
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, 0xad8, G.data_4a1394, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(0xc) !== 0) {
          setGameHudButton(0xc, 0x1, ro_u32(0x4844ec + this.unitType * 4), G.data_4a1398, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(1);
        }
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
      }
      const state = this.actionState;
      if (state >= 0xc && state <= 0x1b) {
        // Stack-sharing (_abi.md §8, 0x42d435, proven): vt+0x68 (sub_42d8d0) pops nothing, so the three pushes become
        // sub_437780's s1..s3.
        const sprite = this.getSpriteId();
        return surface.drawSprite(lo16s(sprite), 0x113, 0x1e8, 0);
      }
      // Stack-sharing (_abi.md §8, 0x42d456, proven): vt+0x128 (sub_42eb70) pops nothing.
      const portrait = this.getPortraitSprite();
      return surface.drawSprite(lo16s(portrait), 0x113, 0x1e8, -1);
    }

    // Original: sub_42d5e8 at 0x42d5e8..0x42d886
    // vtable slot +0xb0 (command panel); thiscall (this, s0 = panel object, s1 = alt flag), ret 8; returns none.
    // sub_437760 / sub_4383b0 do not read ecx; the original loads ecx = s0 before each call.
    drawGroupPanel(surface: any, shiftHeld: any): any {
      // s0 is only loaded into ecx for sub_437760 / sub_4383b0, which do not read it
      // Dword tables indexed [4*ecx + table] with ecx = [ebx+0xb0] (read-only, _globals.md l.1251..1259).
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(0x5, 0, ro_u32(0x4843e8 + this.unitType * 4), G.data_4a137c, ro_i8(0x4842d9));
          } else {
            setGameHudButton(0, 0, ro_u32(0x4842e4 + this.unitType * 4), G.data_4a1368, ro_i8(0x4842d4));
          }
        } else {
          clearGameHudButton(0);
        }
        if (this.hasCommandButton(1) !== 0) {
          if (shiftHeld !== 0) {
            setGameHudButton(0x6, 0x1, ro_u32(0x48441c + this.unitType * 4), G.data_4a1380, ro_i8(0x4842da));
          } else {
            setGameHudButton(0x1, 0x1, ro_u32(0x484318 + this.unitType * 4), G.data_4a136c, ro_i8(0x4842d5));
          }
        } else {
          clearGameHudButton(1);
        }
        if (this.hasCommandButton(2) !== 0) {
          setGameHudButton(0x2, 0x2, ro_u32(0x48434c + this.unitType * 4), G.data_4a1370, ro_i8(0x4842d6));
        } else {
          clearGameHudButton(2);
        }
        if (this.hasCommandButton(3) !== 0) {
          setGameHudButton(0x3, 0x3, ro_u32(0x484380 + this.unitType * 4), G.data_4a1374, ro_i8(0x4842d7));
        } else {
          clearGameHudButton(3);
        }
        if (this.hasCommandButton(0xa) !== 0) {
          setGameHudButton(0xa, 0x4, ro_u32(0x4844ec + this.unitType * 4), G.data_4a1390, ro_i8(0x4842de));
        } else {
          clearGameHudButton(4);
        }
        if (this.hasCommandButton(0x8) !== 0) {
          setGameHudButton(0x8, 0x5, ro_u32(0x484484 + this.unitType * 4), G.data_4a1388, ro_i8(0x4842dc));
        } else {
          clearGameHudButton(5);
        }
      } else {
        if (this.hasCommandButton(0xb) !== 0) {
          setGameHudButton(0xb, 0, ro_u32(0x4843e8 + this.unitType * 4), G.data_4a137c, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(0);
        }
        clearGameHudButton(1);
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
      }
      // eax not set: original returns caller's stale eax
      return;
    }

    // Original: sub_42d890 at 0x42d890
    // vtable slot +0xac; thiscall (this, s0 = command id), ret 4. Returns 0/1.
    isCommandEnabled(commandId: any): any {
      if (this.canExecuteCommand(commandId) === 0) return 0;
      const cmd = lo16s(commandId);
      if (ugt(cmd, 0x8)) return 0;
      switch (ro_u32(0x484770 + cmd * 4)) {
        case 0x42d8c3: return 1;
        case 0x42d8ba: return 0;
        default: throw new Error('sub_42d890: unexpected jump target');   // unreachable: the 9 dwords of table 0x484770 (image) are 0x42d8c3/0x42d8ba only
      }
    }

    // Original: sub_42d8d0 at 0x42d8d0..0x42e380
    // vtable slot +0x68 (sprite index for the current state); thiscall (this), plain `ret`, caller cleanup.
    // The original is a web of jump tables and shared tails; it is mirrored as a block dispatcher: `L` holds the address
    // of the next basic block (jump-table targets are read from the image with ro_u32), each `case` is one block.
    // Locals: [ebp-0x68] var_68, [ebp-0x66] var_66, [ebp-0x64] var_64 (int16, all zeroed at 0x42d8dc..0x42d8e4);
    // [ebp-0x60] var_60 / [ebp-0x5c] var_5c = the edx:eax result of obj->vt[0x170]() (words [ebp-0x60], [ebp-0x5e],
    // [ebp-0x5a] are read).
    getSpriteId(): any {
      let res: any = 0;
      let sprite: any = 0;
      let altSet: any = 0;
      let isAlly: any = 0;
      let rectLo: any = 0;                         // [ebp-0x60] (dword; written before every read)
      let rectHi: any = 0;                         // [ebp-0x5c] (dword; written before every read)
      let idx: any;
      let ecx: any;
      let edx: any;
      let L: any;
      idx = (this.actionState - 1) | 0;
      L = ugt(idx, 7) ? 0x42e249 : ro_u32(0x484794 + idx * 4);
      for (;;) {
        switch (L) {
          // ---- entry jump table 0x484794 targets ----
          case 0x42e1ff:
            sprite = 0x1;
            L = 0x42d907; continue;
          case 0x42e1f4:
            sprite = 0x3;
            L = 0x42d907; continue;
          case 0x42d901:
            sprite = 0x2;
            L = 0x42d907; continue;           // falls through to 0x42d907
          case 0x42e22c:
            res = (res + 1) | 0;
            sprite = (res << 16) >> 16;
            altSet = (res << 16) >> 16;
            L = 0x42d907; continue;
          case 0x42e23a:
            sprite = (res << 16) >> 16;
            altSet = 0x1;
            L = 0x42d907; continue;
          case 0x42e21b:
            sprite = 0x3;
            altSet = 0x1;
            L = 0x42d907; continue;
          case 0x42e20a:
            sprite = 0x2;
            altSet = 0x1;
            L = 0x42d907; continue;
          case 0x42e249:
            res = this.actionState;
            if (res < 0xc) { L = 0x42d907; continue; }
            if (res >= 0x1b) { L = 0x42d907; continue; }
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42e280; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42dd5a; continue; }
            L = 0x42e280; continue;
          case 0x42e280:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42dd4f : ro_u32(0x484978 + idx * 4);
            continue;
          case 0x42e296: return 0x9fe;
          case 0x42e2a1: return 0x9ff;
          case 0x42e2ac: return 0xa6f;
          case 0x42e2b7: return 0xa70;
          case 0x42e2c2: return 0xa71;
          case 0x42e2cd: return 0xdce;
          case 0x42e2d8: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0 returns edx:eax, §7a): 0x42e2ef: mov [ebp-0x60], eax;
            [rectLo, rectHi] = obj.getBlockRect();
            // obj is always a CCityBlock, whose +0x170 is sub_4209d0 (edx = [this+0x48] @0x4209da, eax = [this+0x44]
            // @0x4209dd). Proof: obj comes from vt+0x8c,
            // i.e. sub_4029a0 (`mov eax, [this+0x40]` @0x4029aa) for static objects, sub_424080 (forwards to the host
            // @0x42408f) for mobiles. +0x40 is written only by the ctor (0, sub_4027e0 @0x40280a) and slot +0x13c
            // sub_402b90 @0x402b9d, called at 0x4204ae (s0 = [ebp-0x30] = this of the CCityBlock ctor sub_420312,
            // vtable 0x47cf28 stored @0x42032f; no class derives from it) and at 0x43aad3 (sub_43a990: s0 = an
            // existing occupant's vt+0x8c parent, so again a CCityBlock or 0); the third call 0x402e93 is in
            // sub_402d80, dead code (X6); the fourth vt+0x13c call 0x461f7e is on a CAIPlayer (sub_461f24, slot
            // +0x13c = sub_461e10, no push). A NULL parent faults at the vtable load in the original and throws here.
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_54 = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42dab2; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_54 - lo16s(rectLo)) | 0;
            if (ecx < res) { L = 0x42d9da; continue; }
            L = 0x42e327; continue;
          }
          case 0x42e327: return 0xaee;
          case 0x42dafb:
            if (this.carriedMoney === 0) { L = 0x42dd4f; continue; }
            L = 0x42db08; continue;
          case 0x42db08: return 0x9fc;
          case 0x42dd42:
            if (this.carriedMoney !== 0) { L = 0x42db08; continue; }
            L = 0x42dd4f; continue;
          case 0x42dd4f: return 0x9fd;
          case 0x42dd5a: {
            // Stack-sharing (_abi.md §8, 0x42dd6b, proven): the push at 0x42dd5a is vt+0xe0's s0.
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res !== 0x2) { L = 0x42dfcd; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dfc2 : ro_u32(0x4848e4 + idx * 4);
            continue;
          }
          case 0x42dd90: return 0xa26;
          case 0x42dd9b: return 0xa27;
          case 0x42dda6: return 0xa75;
          case 0x42ddb1: return 0xa76;
          case 0x42ddbc: return 0xa77;
          case 0x42ddc7: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42ddde: mov [ebp-0x60], eax; 0x42dde1: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_48 = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42df65; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_48 - lo16s(rectLo)) | 0;
            if (ecx < res) { L = 0x42de1d; continue; }
            L = 0x42de12; continue;
          }
          case 0x42de12: return 0xaf6;
          case 0x42de1d: return 0xaf3;
          case 0x42de28: return 0xa9c;
          case 0x42de33: return 0xa9f;
          case 0x42de3e: return 0xd90;
          case 0x42de49: return 0xdc7;
          case 0x42de54: return 0xa29;
          case 0x42de5f: return 0xa4a;
          case 0x42de6a: return 0xa2c;
          case 0x42de75: return 0xa59;
          case 0x42de80: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42de97: mov [ebp-0x60], eax; 0x42de9a: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_10 = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42e075; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_10 - lo16s(rectLo)) | 0;
            if (ecx < res) { L = 0x42ded6; continue; }
            L = 0x42decb; continue;
          }
          case 0x42decb: return 0xaf2;
          case 0x42ded6: return 0xaef;
          case 0x42dee1: return 0xa9b;
          case 0x42deec: return 0xa9e;
          case 0x42def7: return 0xd8f;
          case 0x42df02: return 0xdd0;
          case 0x42df65: {
            res = hi16s(rectLo);
            ecx = lo16s(this.mobileCellPos);
            const var_14 = res;
            res = (res - ecx) | 0;
            ecx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            res = (res + ecx) | 0;
            ecx = (((var_14 - lo16s(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaf4;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
          }
          case 0x42df98: return 0xaae;
          case 0x42dfa3: return 0xab1;
          case 0x42dfae:
            if (this.carriedMoney === 0) { L = 0x42dfc2; continue; }
            L = 0x42dfb7; continue;
          case 0x42dfb7: return 0xa24;
          case 0x42dfc2: return 0xa25;
          case 0x42e1d0:
            if (this.carriedMoney !== 0) { L = 0x42dfb7; continue; }
            L = 0x42dfc2; continue;
          case 0x42dfcd:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42e0d2 : ro_u32(0x484944 + idx * 4);
            continue;
          case 0x42dfe3: return 0xa02;
          case 0x42dfee: return 0xa03;
          case 0x42dff9: return 0xa72;
          case 0x42e004: return 0xa73;
          case 0x42e00f: return 0xa74;
          case 0x42e01a: return 0xdcd;
          case 0x42e025: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42e03c: mov [ebp-0x60], eax; 0x42e03f: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_3c = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42e075; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_3c - lo16s(rectLo)) | 0;
            if (ecx >= res) { L = 0x42decb; continue; }
            L = 0x42ded6; continue;
          }
          case 0x42e075: {
            res = hi16s(rectLo);
            ecx = lo16s(this.mobileCellPos);
            const var_4 = res;
            res = (res - ecx) | 0;
            ecx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            res = (res + ecx) | 0;
            ecx = (((var_4 - lo16s(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaf0;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
          }
          case 0x42e0a8: return 0xaad;
          case 0x42e0b3: return 0xab0;
          case 0x42e0be:
            if (this.carriedMoney === 0) { L = 0x42e0d2; continue; }
            L = 0x42e0c7; continue;
          case 0x42e0c7: return 0xa00;
          case 0x42e0d2: return 0xa01;
          case 0x42e1e2:
            if (this.carriedMoney !== 0) { L = 0x42e0c7; continue; }
            L = 0x42e0d2; continue;

          // ---- 0x42d907: states other than 0xc..0x1a ----
          case 0x42d907:
            if (this.currentCommand !== 0) { L = 0x42da67; continue; }
            if (altSet !== 0) { L = 0x42da67; continue; }
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42d93e; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42da11; continue; }
            L = 0x42d93e; continue;
          case 0x42d93e:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da06 : ro_u32(0x4847b4 + idx * 4);
            continue;
          case 0x42d954: return 0xa28;
          case 0x42d95f: return 0xa49;
          case 0x42d96a: return 0xa2b;
          case 0x42d975: return 0xa58;
          case 0x42d980: return 0xdcf;
          case 0x42d98b: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42d9a2: mov [ebp-0x60], eax; 0x42d9a5: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_30 = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42dab2; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_30 - lo16s(rectLo)) | 0;
            if (ecx >= res) { L = 0x42e327; continue; }
            L = 0x42d9da; continue;
          }
          case 0x42d9da: return 0xaeb;
          case 0x42d9e5: return 0xa9a;
          case 0x42d9f0: return 0xa9d;
          case 0x42d9fb: return 0xd8e;
          case 0x42da06: return 0xa2e;
          case 0x42da11: {
            // Stack-sharing (_abi.md §8, 0x42da22, proven): the push at 0x42da11 is vt+0xe0's s0.
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res !== 0x2) { L = 0x42da4a; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da3f : ro_u32(0x4847e8 + idx * 4);
            continue;
          }
          case 0x42da3f: return 0xa30;
          case 0x42da4a:
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42da5c : ro_u32(0x48481c + idx * 4);
            continue;
          case 0x42da5c: return 0xa2f;
          case 0x42e0dd: return 0xa2a;
          case 0x42e0e8: return 0xa4b;
          case 0x42e0f3: return 0xa2d;
          case 0x42e0fe: return 0xa5a;
          case 0x42e109: {
            const obj = this.hostObject.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42e120: mov [ebp-0x60], eax; 0x42e123: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [rectLo, rectHi] = obj.getBlockRect();
            ecx = hi16s(rectLo);
            edx = lo16s(this.mobileCellPos);
            const var_20 = ecx;
            ecx = (ecx - edx) | 0;
            edx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            if (ecx <= edx) { L = 0x42df65; continue; }
            ecx = (ecx + edx) | 0;
            res = (var_20 - lo16s(rectLo)) | 0;
            if (ecx >= res) { L = 0x42de12; continue; }
            L = 0x42de1d; continue;
          }
          case 0x42dab2: {
            res = hi16s(rectLo);
            ecx = lo16s(this.mobileCellPos);
            const var_24 = res;
            res = (res - ecx) | 0;
            ecx = (hi16s(rectHi) - hi16s(this.mobileCellPos)) | 0;
            res = (res + ecx) | 0;
            ecx = (((var_24 - lo16s(rectLo)) | 0) + 1) | 0;
            const cmpLess = res < ecx;
            res = 0xaec;
            if (!cmpLess) res = (res + 1) | 0;
            return res;
          }
          case 0x42dae5: return 0xaac;
          case 0x42daf0: return 0xaaf;

          // ---- 0x42da67: has an order (+0xa8) or var_66 set ----
          case 0x42da67:
            res = this.world.getLocalPlayer();
            if (res === this.owner) { L = 0x42da86; continue; }
            res = this.isDisguised();
            if (res === 0) { L = 0x42e332; continue; }
            L = 0x42da86; continue;
          case 0x42da86:
            if (altSet !== 0) { L = 0x42df0d; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42daa3 : ro_u32(0x484850 + idx * 4);
            continue;
          case 0x42daa3:
            sprite = ((sprite + 0x23) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42daa8:
            // UNVERIFIED: only ax is written; the upper 16 bits of eax are stale (a call result or a pointer from
            // sub_43c184 / vt+0x1d8 / vt+0xe0 on the way here). The 16-bit value is returned (callers cwde it).
            return sprite & 0xffff;
          case 0x42db13:
            sprite = ((sprite + 0x9dc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db1b:
            sprite = ((sprite + 0x27) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db22:
            sprite = ((sprite + 0x9e4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db2d:
            sprite = ((sprite + 0x9b8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db38:
            sprite = ((sprite + 0xaeb) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db43:
            if (this.carriedMoney === 0) { L = 0x42e180; continue; }
            L = 0x42db50; continue;
          case 0x42db50:
            sprite = ((sprite + 0x9d4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db5b:
            sprite = ((sprite + 0xdbe) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e15d:
            sprite = ((sprite + 0xa82) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e168:
            sprite = ((sprite + 0xa8e) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e173:
            if (this.carriedMoney !== 0) { L = 0x42db50; continue; }
            L = 0x42e180; continue;
          case 0x42e180:
            sprite = ((sprite + 0x9f4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df0d:
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42daa3 : ro_u32(0x484914 + idx * 4);
            continue;
          case 0x42df23:
            sprite = ((sprite + 0xa31) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df2e:
            sprite = ((sprite + 0x9ec) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df39:
            sprite = ((sprite + 0xa3d) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df44:
            sprite = ((sprite + 0xa4c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df4f:
            sprite = ((sprite + 0xaa0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42df5a:
            sprite = ((sprite + 0xab4) << 16) >> 16;
            L = 0x42daa8; continue;

          // ---- 0x42e332: not the local player's unit and vt+0x1d8 == 0 ----
          case 0x42e332: {
            // Stack-sharing (_abi.md §8, 0x42e343, proven): the push at 0x42e332 is vt+0xe0's s0.
            const lp = this.world.getLocalPlayer();
            res = lp.getRelation(this.owner);
            if (res === 0x2) {
              isAlly = 0x1;
            }
            if (altSet !== 0) { L = 0x42db66; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xc) ? 0x42dd2c : ro_u32(0x4849ac + idx * 4);
            continue;
          }
          case 0x42e375:
            if (isAlly !== 0) { L = 0x42dd37; continue; }
            L = 0x42dc19; continue;
          case 0x42dc24:
            if (isAlly === 0) { L = 0x42dc36; continue; }
            sprite = ((sprite + 0xa14) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc36:
            sprite = ((sprite + 0x9e0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc41:
            if (isAlly === 0) { L = 0x42dc53; continue; }
            sprite = ((sprite + 0xa08) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc53:
            sprite = ((sprite + 0x9c0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc5e:
            if (isAlly === 0) { L = 0x42dc70; continue; }
            L = 0x42dc65; continue;
          case 0x42dc65:
            sprite = ((sprite + 0xa18) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc70:
            sprite = ((sprite + 0x9e8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc7b:
            if (isAlly === 0) { L = 0x42dc8d; continue; }
            sprite = ((sprite + 0xa0c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc8d:
            sprite = ((sprite + 0x9c4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc98:
            if (isAlly !== 0) { L = 0x42e196; continue; }
            L = 0x42dca3; continue;
          case 0x42dca3:
            sprite = ((sprite + 0xaef) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e18b:
            if (isAlly === 0) { L = 0x42dca3; continue; }
            L = 0x42e196; continue;
          case 0x42e196:
            sprite = ((sprite + 0xaf3) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42e1b1:
            if (this.carriedMoney !== 0) { L = 0x42e1a1; continue; }
            if (isAlly === 0) { L = 0x42dcc6; continue; }
            L = 0x42e1c5; continue;
          case 0x42e1a1:
            if (isAlly === 0) { L = 0x42dcdc; continue; }
            L = 0x42dcd1; continue;
          case 0x42e1c5:
            sprite = ((sprite + 0xa20) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcae:
            if (this.carriedMoney !== 0) { L = 0x42e1a1; continue; }
            if (isAlly !== 0) { L = 0x42e1c5; continue; }
            L = 0x42dcc6; continue;
          case 0x42dcc6:
            sprite = ((sprite + 0x9f8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcd1:
            sprite = ((sprite + 0xa10) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcdc:
            sprite = ((sprite + 0x9d8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dce7:
            if (isAlly === 0) { L = 0x42dcf9; continue; }
            sprite = ((sprite + 0xa8a) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dcf9:
            sprite = ((sprite + 0xa86) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd04:
            if (isAlly === 0) { L = 0x42dd16; continue; }
            sprite = ((sprite + 0xa96) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd16:
            sprite = ((sprite + 0xa92) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd21:
            sprite = ((sprite + 0xdc2) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dd2c:
            if (isAlly === 0) { L = 0x42dc19; continue; }
            L = 0x42dd37; continue;
          case 0x42dd37:
            sprite = ((sprite + 0xa04) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc19:
            sprite = ((sprite + 0x9bc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db66:
            if (isAlly === 0) { L = 0x42dbc5; continue; }
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dd37 : ro_u32(0x484884 + idx * 4);
            continue;
          case 0x42db83:
            sprite = ((sprite + 0xa39) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db8e:
            sprite = ((sprite + 0xa1c) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42db99:
            sprite = ((sprite + 0xa45) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dba4:
            sprite = ((sprite + 0xa54) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbaf:
            sprite = ((sprite + 0xaa8) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbba:
            sprite = ((sprite + 0xabc) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbc5:
            idx = this.unitType;
            L = ugt(idx, 0xb) ? 0x42dc19 : ro_u32(0x4848b4 + idx * 4);
            continue;
          case 0x42dbd7:
            sprite = ((sprite + 0xa35) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbe2:
            sprite = ((sprite + 0x9f0) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbed:
            sprite = ((sprite + 0xa41) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dbf8:
            sprite = ((sprite + 0xa50) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc03:
            sprite = ((sprite + 0xaa4) << 16) >> 16;
            L = 0x42daa8; continue;
          case 0x42dc0e:
            sprite = ((sprite + 0xab8) << 16) >> 16;
            L = 0x42daa8; continue;
          default:
            // Dispatcher only: every block address reachable from the code and the jump tables above has a case.
            throw new Error('sub_42d8d0: no block at 0x' + (L >>> 0).toString(16));
        }
      }
    }

    // Original: sub_42e385 at 0x42e385
    // vtable slot +0xe8 (vision radius); thiscall (this in edx after 0x42e38b), plain `ret`.
    getVisionRadius(): any {
      let res: any = this.actionState;
      // cmp eax, 1/3/4 → je 0x42e3a7
      if (res === 0x1 || res === 0x3 || res === 0x4 || res === 0x2) {
        res = Math.imul(this.unitType, 0x34);
        // only ax written; upper half = upper half of type*0x34
        return ((res & 0xffff0000) | ro_u16(0x48405c + res)) | 0;
      }
      if (this.actionState < 0xc) {
        res = Math.imul(this.unitType, 0x34);
        // only ax written
        return ((res & 0xffff0000) | ro_u16(0x48405a + res)) | 0;
      }
      let st: any = fromDouble(ro_f32(0x4849e0));
      const st_bc = fromInt32(this.actionState);
      st = sub(st, st_bc);                    // DE E9: st1 = st1 - st0
      st = div(st, fromDouble(ro_f32(0x4849e4)));
      res = Math.imul(this.unitType, 0x34);
      const baseRadius = ro_i16(0x48405a + res);
      st = mul(st, fromInt32(baseRadius));
      res = crtFtoUint16(st);                   // fistp word, movzx eax
      const radius = res;
      if (lo16s(radius) > 0) {
        return radius;
      }
      return 0x1;
    }

    // Original: sub_42e420 at 0x42e420
    // vtable slot +0x1ac (max of the two radii); thiscall (this in edx after 0x42e423), plain `ret`.
    // _abi.json caller_use: ax (both direct callers in sub_42a150 cwde the result).
    /** Returns the larger of the two per-type vision radii (0x48405a/0x48405c). */
    getMaxVisionRadius(): any {
      let tableOff: any = Math.imul(this.unitType, 0x34);
      const maxRadius = ro_i16(0x48405c + tableOff);
      if (maxRadius > ro_i16(0x48405a + tableOff)) {
        // UNVERIFIED: the upper 16 bits of ecx are the upper half of `this` (0x42e423 mov edx, ecx left ecx = this);
        // only the 16-bit value is returned (callers use ax).
        return maxRadius & 0xffff;
      }
      tableOff = Math.imul(this.unitType, 0x34);
      // only ax written; upper half = upper half of type*0x34
      return ((tableOff & 0xffff0000) | ro_u16(0x48405a + tableOff)) | 0;
    }

    // Original: sub_42e454 at 0x42e454
    // vtable slot +0x11c; thiscall (this), plain `ret`. 1 if state is 5..8 or the last hit (+0xcc) is at least
    // sub_416790() ticks old, else 0.
    isUnderAttack(): any {
      const intervalPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const nowPtr = new CPtr();     // [ebp-0x4] stack CPtr
      const state = this.actionState;
      // cmp eax, 5/6/7/8
      if (state === 0x5 || state === 0x6 || state === 0x7 || state === 0x8) {
        return 0x1;
      }
      const p_8 = intervalPtr.setValue(getBaseTimeInterval());
      const expireTime = addGameTime(this.lastHitTime.value, p_8.value);
      // saved, popped at 0x42e4ab
      const p_4 = this.world.copyGameTimeTo(nowPtr);
      const now = p_4.getValue();
      if (ult(expireTime, now)) {
        return 0;
      }
      return 0x1;
    }

    // Original: sub_42e4c1 at 0x42e4c1
    // vtable slot +0x1a0 (die/remove); thiscall (this), plain `ret`; returns sub_43ab50's eax.
    /** Zeroes HP, notifies current command, posts event 8, removes unit from world. */
    arrest(): any {
      this.hitPoints = 0;
      const command = this.currentCommand;
      if (command) {
        command.cancelCommand();
      }
      this.notifyChange(0x8);
      return this.world.unregisterObject(this);
    }

    // Original: sub_42e4f3 at 0x42e4f3
    // vtable slot +0x1bc; thiscall (this), plain `ret`.
    /** Per-type flag (word 0x484060); gates attacking while riding in a car. */
    canFireFromCar(): any {
      const tableOff = Math.imul(this.unitType, 0x34);
      // only ax written; upper half = upper half of type*0x34
      return ((tableOff & 0xffff0000) | ro_u16(0x484060 + tableOff)) | 0;
    }

    // Original: sub_42e511 at 0x42e511
    // vtable slot +0x154 (draw offset for the walk direction); thiscall (this, s0 = int* dx, s1 = int* dy, s2 = flag),
    // ret 0xc. s0/s1 are refs (mem.js ref/localRef) written through .set.
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      let value: any = Math.imul(this.stepCountdown, 0x14);
      let tmp: any = getAppTicksPerSecond();
      const offX = idiv32(value, tmp, 0x42e537);
      value = Math.imul(this.stepCountdown, 0xa);
      tmp = getAppTicksPerSecond();
      const offY = idiv32(value, tmp, 0x42e552);
      value = offY;                            // eax still holds the quotient (used at 0x42e5d8)
      const stateIdx = (this.actionState - 1) | 0;
      const tgt = ugt(stateIdx, 3) ? 0x42e5ee : ro_u32(0x4849e8 + stateIdx * 4);
      switch (tgt) {
        case 0x42e573:
          tmp = offX;
          outDx.set(tmp);
          outDy.set(offY);
          if (flag !== 0) break;
          if (tmp <= 0xa) break;
          outDx.set((outDx.get() + -0x14) | 0);
          outDy.set((outDy.get() + -0xa) | 0);
          break;
        case 0x42e590:
          tmp = offX;
          outDx.set(tmp);
          outDy.set((-offY) | 0);
          if (flag !== 0) break;
          if (tmp <= 0xa) break;
          outDx.set((outDx.get() + -0x14) | 0);
          outDy.set((outDy.get() + 0xa) | 0);
          break;
        case 0x42e5af:
          outDx.set((-offX) | 0);
          outDy.set((-offY) | 0);
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          outDx.set((outDx.get() + 0x14) | 0);
          outDy.set((outDy.get() + 0xa) | 0);
          break;
        case 0x42e5d1:
          outDx.set((-offX) | 0);
          outDy.set(value);
          if (flag !== 0) break;
          if (offX <= 0xa) break;
          outDx.set((outDx.get() + 0x14) | 0);
          outDy.set((outDy.get() + -0xa) | 0);
          break;
        case 0x42e5ee:
          tmp = 0;
          outDx.set(tmp);
          outDy.set(tmp);
          break;
        default:
          throw new Error('sub_42e511: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      // ret 0xc. eax at return: the quotient [ebp-4] on every path (no later write to eax).
      return value;
    }

    // Original: sub_42e600 at 0x42e600
    // vtable slot +0xb8; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getPickHeight(): any {
      return 0x1e;
    }

    // Original: sub_42e610 at 0x42e610
    // vtable slot +0x158 (movement/animation class of the state); thiscall (this), plain `ret`.
    getAnimationKind(): any {
      const state = this.actionState;
      let tgt: any = ugt(state, 0x8) ? 0x42e633 : ro_u32(0x4849f8 + state * 4);
      if (tgt === 0x42e633) {
        const stateVal = this.actionState;
        if (stateVal >= 0xc && stateVal < 0x1b) {
          return 0x3;
        }
        if (this.currentCommand !== 0) {
          tgt = 0x42e626;
        } else {
          tgt = 0x42e654;
        }
      }
      switch (tgt) {
        case 0x42e626:
          return 0;
        case 0x42e62b:
          return 0x1;
        case 0x42e654:
          return 0x2;
        default:
          throw new Error('sub_42e610: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Original: sub_42e660 at 0x42e660..0x42e8c5
    // vtable slot +0x150 (animation tick); thiscall (this, s0 = tile set object (ecx of sub_437910), s1 = flag), ret 8.
    // Includes the jump-table case body 0x42e712 (PseudoC fragment sub_42e712). _abi.json returns: none.
    advanceAnimation(tileSet: any, force: any): any {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = lo16s(this.getSpriteId());
      const animKind = lo16s(this.getAnimationKind());
      let L: any = ugt(animKind, 0x3) ? 0x42e7bf : ro_u32(0x484a1c + animKind * 4);
      let value: any;
      let tmp: any;
      for (;;) {
        switch (L) {
          case 0x42e6a1:
            this.idleFidgetCount = 0;
            value = tileSet.getTileFrameCount(spriteId);
            if (value > this.animFrame) { L = 0x42e73c; continue; }
            L = 0x42e722; continue;
          case 0x42e6be: {
            value = 0;
            this.idleFidgetCount = (value << 16) >> 16;
            value = getAppTicksPerSecond();
            if (value <= this.animFrame) { L = 0x42e722; continue; }
            value = this.getFireInterval();
            if (lo16s(value) > this.fireAnimCounter) { L = 0x42e722; continue; }
            value = getAppTicksPerSecond();
            tmp = (this.animFrame + 1) | 0;
            if (value === tmp) {
              this.fireAnimCounter = 0;
            }
            const t = (this.animFrame + 1) | 0;
            tmp = getAppTicksPerSecond();
            this.animFrame = irem32(t, tmp, 0x42e708);
            L = 0x42e7bf; continue;
          }
          case 0x42e712:
            // ---- 0x42e712 (fragment sub_42e712) ----
            value = tileSet.getTileFrameCount(spriteId);
            tmp = this.animFrame;
            if (value > tmp) { L = 0x42e72e; continue; }
            L = 0x42e722; continue;
          case 0x42e722:
            this.animFrame = 0;
            L = 0x42e7bf; continue;
          case 0x42e72e:
            if (tmp <= 0) { L = 0x42e755; continue; }
            if (force === 0) { L = 0x42e7bf; continue; }
            L = 0x42e73c; continue;
          case 0x42e73c: {
            const t = (this.animFrame + 1) | 0;
            tmp = tileSet.getTileFrameCount(spriteId);
            this.animFrame = irem32(t, tmp, 0x42e74e);
            L = 0x42e7bf; continue;
          }
          case 0x42e755: {
            value = tickRandomCountdown();
            if ((value & 0xffff) === 0) { L = 0x42e7bf; continue; }
            // pointer kept in [ebp-4], local only
            this.idleFidgetCount = ((this.idleFidgetCount + 1) << 16) >> 16;
            this.animFrame = 0x1;
            value = this.world.getLocalPlayer();
            if (value !== this.owner) { L = 0x42e7bf; continue; }
            if (this.idleFidgetCount <= 0xf) { L = 0x42e7bf; continue; }
            value = 0;
            this.idleFidgetCount = (value << 16) >> 16;
            const unitKind = this.unitType;
            L = ugt(unitKind, 0xb) ? 0x42e7a2 : ro_u32(0x484a2c + unitKind * 4);
            continue;
          }
          // Sound cases: push eax (= 0, s1 of sub_408a92); call sub_408b87; ecx = 5; cdq; idiv ecx; add edx, base;
          // push edx; call sub_408a92; add esp, 8. Stack-sharing (_abi.md §8, proven): the `push eax` before
          // sub_408b87 is sub_408a92's s1.
          case 0x42e7a2:
            // base 0xc5
            playGameSound((((readTickCount() | 0) % 0x5) + 0xc5) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e7c8:
            // base 0x80
            playGameSound((((readTickCount() | 0) % 0x5) + 0x80) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e7e7:
            // base 0x95
            playGameSound((((readTickCount() | 0) % 0x5) + 0x95) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e806:
            // base 0xa1
            playGameSound((((readTickCount() | 0) % 0x5) + 0xa1) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e825:
            // base 0x60
            playGameSound((((readTickCount() | 0) % 0x5) + 0x60) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e844:
            // base 0x74
            playGameSound((((readTickCount() | 0) % 0x5) + 0x74) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e863:
            // base 0xb9
            playGameSound((((readTickCount() | 0) % 0x5) + 0xb9) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e885:
            // base 0xad
            playGameSound((((readTickCount() | 0) % 0x5) + 0xad) | 0, value);
            L = 0x42e7bf; continue;
          case 0x42e8a7:
            this.idleFidgetCount = 0;
            if (this.animFrame >= 0x4) {
              this.animFrame = 0x4;
            } else {
              this.animFrame = (this.animFrame + 1) | 0;
            }
            L = 0x42e7bf; continue;
          case 0x42e7bf:
            return; // eax not set: original returns caller's stale eax (_abi.json returns: none)
          default:
            throw new Error('sub_42e660: no block at 0x' + (L >>> 0).toString(16)); // dispatcher only
        }
      }
    }

    // fragment of sub_42e660 (jump-table case), not an entry point

    // Original: sub_42e8d0 at 0x42e8d0..0x42eb6b
    // vtable slot +0x148 (draw); thiscall (this, s0 = tile set (ecx of sub_437780), s1 = x, s2 = y, s3 unread), ret 0x10.
    // Each draw is: push frame; push y; push x; call [vt+0x68] (sub_42d8d0, pops nothing); cwde; push eax;
    // ecx = s0; call sub_437780 (ret 0x10). Stack-sharing (_abi.md §8, proven, 0x42e981..0x42eb60): the three pushes are
    // sub_437780's s1..s3.
    drawMobile(tileSet: any, x_: any, y_: any, animate: any): any {
      let baseY: any = y_;
      let result: any = this.getAnimationKind();
      if ((result & 0xffff) === 0x3) {
        baseY = (baseY + -0x4) | 0;
      } else {
        baseY = (baseY + -0x8) | 0;
      }
      const offY = localRef(0);              // [ebp-0x4] (written by vt+0x154 on every path)
      const offX = localRef(0);              // [ebp-0x8]
      this.getDrawOffset(offX, offY, 0);
      result = this.isVisible();
      if (result === 0) {
        return result;
      }
      result = lo16s(this.getAnimationKind());
      let L: any;
      if (result === 0x1) {
        const unitKind = this.unitType;
        L = ugt(unitKind, 0x9) ? 0x42eaea : ro_u32(0x48527c + unitKind * 4);
      } else {
        L = 0x42eaa6;
      }
      let frame: any;
      for (;;) {
        switch (L) {
          case 0x42e947:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(result, 0x28) + Math.imul(this.animFrame, 4) + 0x4849e4) | 0);
            L = 0x42eb06; continue;           // draw (0x42e968..0x42e981), then jmp 0x42eb0b
          case 0x42e98b:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(result, 0x28) + Math.imul(this.animFrame, 4) + 0x484b24) | 0);
            L = 0x42eb06; continue;           // draw (0x42e9ac..0x42e9c5), then jmp 0x42eb0b
          case 0x42e9cf:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(result, 0x28) + Math.imul(this.animFrame, 4) + 0x484c64) | 0);
            L = 0x42eb06; continue;           // draw (0x42e9f0..0x42ea09), then jmp 0x42eb0b
          case 0x42ea13:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 0xb) {
              this.shotEffectFrame = -1;
            }
            if (this.shotEffectFrame > 0) { L = 0x42eb41; continue; }
            L = 0x42ea40; continue;
          case 0x42ea40:
            frame = 0;
            L = 0x42eb06; continue;           // draw (0x42ea42..0x42ea5b), then jmp 0x42eb0b
          case 0x42ea65:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            result = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(result, 0x28) + Math.imul(this.animFrame, 4) + 0x485024) | 0);
            L = 0x42eb06; continue;           // draw (0x42ea86..0x42ea9f), then jmp 0x42eb0b
          case 0x42eaa6: {
            const state = this.actionState;
            if (state < 0xc) { L = 0x42eaea; continue; }
            if (state > 0x1b) { L = 0x42eaea; continue; }
            result = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(result, 0x14) + Math.imul(this.animFrame, 4) + 0x4851a0) | 0);
            L = 0x42eb06; continue;           // draw (0x42eaca..0x42eae3), then jmp 0x42eb0b
          }
          case 0x42eaea:
            frame = this.animFrame;
            L = 0x42eb06; continue;           // draw (0x42eaed..0x42eb06)
          case 0x42eb06: {
            // Shared shape of every draw block: ecx = edi + [ebp-4]; push ecx (y); ecx = [ebp+0xc] + [ebp-8]; push ecx (x);
            const y = (baseY + offY.get()) | 0;
            const x = (x_ + offX.get()) | 0;
            const spr = this.getSpriteId();
            result = tileSet.drawSprite(lo16s(spr), x, y, frame);
            return result;
          }
          case 0x42eb14:
            if (this.animFrame > 0x9) {
              this.animFrame = 0;
            }
            if (this.shotEffectFrame > 0x2) {
              this.shotEffectFrame = -1;
            }
            if (this.shotEffectFrame <= 0) { L = 0x42ea40; continue; }
            L = 0x42eb41; continue;
          case 0x42eb41: {
            frame = this.shotEffectFrame;
            // draw (same shape as 0x42eb06)
            const y = (baseY + offY.get()) | 0;
            const x = (x_ + offX.get()) | 0;
            const spr = this.getSpriteId();
            result = tileSet.drawSprite(lo16s(spr), x, y, frame);
            this.shotEffectFrame = (this.shotEffectFrame + 1) | 0;
            return result;
          }
          default:
            throw new Error('sub_42e8d0: no block at 0x' + (L >>> 0).toString(16)); // dispatcher only
        }
      }
    }

    // Original: sub_42eb70 at 0x42eb70
    // vtable slot +0x128 (portrait/icon sprite per type); thiscall (this), plain `ret`.
    getPortraitSprite(): any {
      const typeId = this.unitType;
      const tgt = ugt(typeId, 0xc) ? 0x42ebfb : ro_u32(0x4852a4 + typeId * 4);
      switch (tgt) {
        case 0x42eb8d: return 0xdaf;
        case 0x42eb97: return 0xdb0;
        case 0x42eba1: return 0xdb1;
        case 0x42ebab: return 0xdb2;
        case 0x42ebb5: return 0xae6;
        case 0x42ebbf: return 0xdae;
        case 0x42ebc9: return 0xdad;
        case 0x42ebd3: return 0xd93;
        case 0x42ebdd: return 0xd94;
        case 0x42ebe7: return 0xdb9;
        case 0x42ebf1: return 0xdbb;
        case 0x42ebfb:
          // eax passed through
          return this.getSpriteId();
        default:
          throw new Error('sub_42eb70: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Original: sub_42ec08 at 0x42ec08
    // vtable slot +0x1d8; thiscall (this), plain `ret`.
    /** 1 if disguised within the last 60 hours and not fired in last 30. */
    isDisguised(): any {
      const nowPtr = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const delayPtr = new CPtr();     // [ebp-0x8]
      const laterPtr = new CPtr();     // [ebp-0x4]
      const p_c = this.world.copyGameTimeTo(nowPtr);
      let res: any = p_c.getValue();
      // saved, popped at 0x42ec33
      let value: any = (Math.imul(getBaseTimeInterval(), 0x3c) + this.disguiseStartTime) | 0;
      if (res >= value) {
        res = 0;
      } else {
        const p_8 = delayPtr.setValue(Math.imul(getBaseTimeInterval(), 0x1e));
        const readyTime = addGameTime(this.lastShotTime.field_0x0, p_8.field_0x0);
        // saved, popped at 0x42ec6f
        const p_4 = this.world.copyGameTimeTo(laterPtr);
        value = p_4.getValue();
        if (ult(readyTime, value)) {
          res = 0x1;
        } else {
          res = 0;
        }
      }
      res = ult(res, 0x1) ? 0 : 0x1;
      return res;
    }

    // Original: sub_42ec88 at 0x42ec88
    // vtable slot +0x1dc; thiscall (this), plain `ret`. 1 while now < [+0xd8] + 0x3d.
    /** 1 while now < exposure time (+0xd8) + 61, i.e. location revealed. */
    isExposed(): any {
      const nowPtr = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const p_4 = this.world.copyGameTimeTo(nowPtr);
      const now = p_4.getValue();
      const deadline = (this.exposedTime + 0x3d) | 0;
      if (now < deadline) {
        return 0x1;
      }
      return 0;
    }

    // Original: sub_42ecc2 at 0x42ecc2
    // vtable slot +0x1e0; thiscall (this, s0), ret 4. Sets [+0xd8]; eax = s0 at return.
    /** Sets the exposure timestamp (+0xd8); 2000000 marks a permanent informant. */
    setExposedTime(time: any): any {
      this.exposedTime = time | 0;
      return time;
    }

    // Original: sub_42ece0 at 0x42ece0
    // vtable slot +0x58; thiscall (this), plain `ret`.
    canBeDeleted(): any {
      if (this.isActive !== 0) {
        return 0x1;
      }
      this.hitPoints = 0;
      return 0;
    }

    // Original: sub_42f9c0 at 0x42f9c0
    // vtable slot +0x178 (SetName); thiscall (this, s0 = char* name), ret 4. Returns strncpy's eax (dest).
    /** Copies up to 100 chars into the display-name buffer (+0x3c). */
    setUnitName(name: any): any {
      return strncpy(this.unitName, name, 0x64);
    }

    // Original: sub_42f9f0 at 0x42f9f0
    // vtable slot +0x0 (GetKind); no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 0x5;
    }

    // Original: sub_42fa00 at 0x42fa00
    // vtable slot +0x18 (GetName); returns this + 0x3c, i.e. the char[100] member (Mobiles.md §8).
    getTypeName(): any {
      return this.unitName;
    }

    // Original: sub_42fa20 at 0x42fa20
    // vtable slot +0x64; no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 0;
    }

    // Original: sub_42fa30 at 0x42fa30
    // vtable slot +0xa0; returns [+0xa8].
    getCurrentCommand(): any {
      return this.currentCommand;
    }

    // Original: sub_42fa50 at 0x42fa50
    // vtable slot +0xcc; no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    handlesHotkeys(): any {
      return 0x1;
    }

    // Original: sub_42fa60 at 0x42fa60
    // vtable slot +0x16c; returns word [+0xac] in ax.
    /** Returns word +0xac, incremented every four game weeks by the timer handler. */
    getMonthsServed(): any {
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of `this`. The 16-bit value is returned.
      return this.monthsServed & 0xffff;
    }

    // Original: sub_42fa80 at 0x42fa80
    // vtable slot +0x170 (GetSalary); returns [+0xa0].
    /** Returns the unit's salary (+0xa0). */
    getSalary(): any {
      return this.salary;
    }

    // Original: sub_42faa0 at 0x42faa0
    // vtable slot +0x174 (salary setter); thiscall (this, s0), `ret 4` (0x42fab6).
    /** Sets the unit's salary (+0xa0). */
    setSalary(salary: any): any {
      this.salary = salary | 0;
      return salary;
    }

    // Original: sub_42fac0 at 0x42fac0
    // vtable slot +0x18c (unit type getter); thiscall (this), `ret` (0x42fad3).
    /** Returns the unit type index (+0xb0) into the unit stats table. */
    getUnitType(): any {
      return this.unitType;
    }

    // Original: sub_42fae0 at 0x42fae0
    // vtable slot +0x194; thiscall (this, s0), `ret 4` (0x42faf6).
    /** Sets the behaviour/order mode (+0xc0) used by the vision/target scan. */
    setOrderMode(mode: any): any {
      this.orderMode = mode | 0;
      return mode;
    }

    // Original: sub_42fb00 at 0x42fb00
    // vtable slot +0x1a4; thiscall (this, s0 = object pointer), `ret 4` (0x42fb16).
    /** Sets the order/attack target object (+0xb8). */
    setOrderTarget(target: any): any {
      this.orderTarget = target;
      return target;
    }

    // Original: sub_42fb20 at 0x42fb20
    // vtable slot +0x1a8 (HP setter); thiscall (this, s0 read as word), `ret 4` (0x42fb35).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x42fb23 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Sets current hit points (word +0x20). */
    setCurrentHp(hp: any): any {
      const value = hp & 0xffff;
      this.hitPoints = value;
      return value;                              // ax-only result
    }

    // Original: sub_42fb40 at 0x42fb40
    // vtable slot +0x1c8 (action/animation state getter); thiscall (this), `ret` (0x42fb53).
    /** Returns the action/animation state (+0xbc): walk dirs, fire dirs, dying. */
    getActionState(): any {
      return this.actionState;
    }

    // Original: sub_42fb60 at 0x42fb60
    // vtable slot +0x1cc (accumulator getter); thiscall (this), `ret` (0x42fb73).
    /** Returns money the unit is carrying (+0xa4). */
    getCarriedMoney(): any {
      return this.carriedMoney;
    }

    // Original: sub_42fb80 at 0x42fb80
    // vtable slot +0x1d0 (accumulator add); thiscall (this, s0), `ret 4` (0x42fb96).
    /** Adds amount to the carried money (+0xa4). */
    addCarriedMoney(amount: any): any {
      this.carriedMoney = (this.carriedMoney + amount) | 0;
      return amount;
    }

    // Original: sub_42fba0 at 0x42fba0
    // vtable slot +0x1d4 (accumulator clear); thiscall (this), `ret` (0x42fbb7).
    /** Resets carried money (+0xa4) to zero. */
    clearCarriedMoney(): any {
      this.carriedMoney = 0;
      return this;
    }

    // Original: sub_42fbc0 at 0x42fbc0
    // vtable slot +0x1e8 (clears the alive/valid flag); thiscall (this), `ret` (0x42fbd7).
    /** Clears the alive/valid flag (+0xf0) so the unit gets removed. */
    markForRemoval(): any {
      this.isActive = 0;
      return this;
    }

    // Original: sub_42fbe0 at 0x42fbe0
    // vtable slot +0x1ec; thiscall (this, s0 read as word), `ret 4` (0x42fbf8).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x42fbe3 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Sets word +0xf8 (scenario flag; nonzero makes AI skip ordering this unit). */
    setAiControlDisabled(flag: any): any {
      const value = flag & 0xffff;
      this.aiControlDisabled = (value << 16) >> 16;
      return value;                              // ax-only result
    }

    // Original: sub_42fc00 at 0x42fc00
    // vtable slot +0x1f0; thiscall (this), `ret` (0x42fc14). Loads only ax = word aiControlDisabled (+0xf8).
    /** Returns word +0xf8; AI gives no orders to units with it set. */
    isAiControlDisabled(): any {
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of the `this` pointer
      // (unrepresentable). _abi.json says returns "eax"; the int16 field value is returned.
      return this.aiControlDisabled;
    }

    // Original: sub_42a150 at 0x42a150
    // ctor: thiscall (this, world, host, type, player), ret 0x10 (0x42a413). Returns this.
    /** Constructor (CCharacter). */
    initCharacter(world: any, host: any, type: any, player: any): any {
      const hitPtr = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const hitOut = new CPtr();   // [ebp-0xc] stack CPtr
      const shotPtr = new CPtr();   // [ebp-0x8] stack CPtr
      const shotOut = new CPtr();   // [ebp-0x4] stack CPtr
      // CMobileObject ctor, ret 8
      this.initMobileObject(world, host);
      this.lastHitTime.clearValue();           // CPtr init
      this.lastShotTime.clearValue();           // CPtr init
      setClass(this, CCharacter);
      // string-table pointers, ecx = 0x4a0cc0, push id, push 0x1d
      G.data_4a1368 = G.data_4a0cc0.getString(0x1d, 0x0);
      G.data_4a136c = G.data_4a0cc0.getString(0x1d, 0x1);
      G.data_4a1370 = G.data_4a0cc0.getString(0x1d, 0x3);
      G.data_4a1374 = G.data_4a0cc0.getString(0x1d, 0x4);
      G.data_4a1378 = G.data_4a0cc0.getString(0x1d, 0x5);
      G.data_4a137c = G.data_4a0cc0.getString(0x1d, 0x6);
      G.data_4a1380 = G.data_4a0cc0.getString(0x1d, 0x7);
      G.data_4a1384 = 0x484588;                              // image address of ""
      G.data_4a1388 = G.data_4a0cc0.getString(0x1d, 0x8);
      G.data_4a138c = G.data_4a0cc0.getString(0x1d, 0x9);
      G.data_4a1390 = G.data_4a0cc0.getString(0x1d, 0xa);
      G.data_4a1394 = G.data_4a0cc0.getString(0x1d, 0xb);
      G.data_4a1398 = G.data_4a0cc0.getString(0x1d, 0xc);
      if (type !== 7) {
        const name = world.pickUniqueRandomName(1, player);
        CCharacter.prototype.setUnitName.call(this, name);
      } else {
        const name = G.data_4a0cc0.getString(0x1d, 0xd);
        CCharacter.prototype.setUnitName.call(this, name);
      }
      this.unitType = type | 0;
      // salary, read-only table
      this.salary = ro_i32((Math.imul(type, 0x34) + 0x484050) | 0);
      this.carriedMoney = 0;
      this.currentCommand = 0;
      this.owner = player;
      // host GetPos; G1 full dword
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      this.monthsServed = 0;
      this.hitPoints = ro_u16((Math.imul(this.unitType, 0x34) + 0x48403e) | 0);
      this.commandFlagB4 = 0;
      this.orderTarget = 0;
      this.actionState = 0;
      this.orderMode = CCharacter.prototype.getDefaultOrderMode.call(this) | 0;
      this.isAutoTargeting = 1;
      this.attackTickCount = 0;
      // saved, popped @0x42a355
      const width = (2 * lo16s(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1) | 0;
      const height = (2 * lo16s(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1) | 0;
      // unsigned; low 32 bits used
      const n = Math.imul(width, height) >>> 0;
      // operator new(n) @0x42a359: raw buffer — the vision mask, read as bytes (0x42ac95, sub_42b750)
      this.visionMask = new Uint8Array(n);
      this.visionCenterX = -1;
      this.visionCenterY = -1;
      this.visionMaskRadius = 0;
      this.fireAnimCounter = 0;
      this.idleFidgetCount = 0;
      this.lastVoiceTick = -1000;
      const hitInit = hitPtr.setValue(-0xa).value;
      this.lastHitTime.setValueAndCopyTo(hitOut, hitInit);
      const shotInit = shotPtr.setValue(0).value;
      this.lastShotTime.setValueAndCopyTo(shotOut, shotInit);
      this.disguiseStartTime = (-Math.imul(getBaseTimeInterval(), 0x3c) - 1) | 0;
      this.exposedTime = -62;
      this.isActive = 1;
      this.shotEffectFrame = -1;
      this.aiControlDisabled = 0;
      // pops the operator new argument pushed at 0x42a358
      return this;
    }








    vt1a0(...args: any[]): any { return (this as any).arrest(...args); }   // call sites not yet resolved


}

// Original: sub_42a5ce at 0x42a5ce
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; reached by the fall-through at 0x42a5cb, the jne at
// 0x42a5ab and the tail jumps of the 0x4845a8 cases. Its code is ported inline in sub_42a535 above.
export const sub_42a5ce = unported('sub_42a5ce'); // fragment of sub_42a535, not an entry point

// Original: sub_42a6de at 0x42a6de
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 5 of the jump table at 0x484590.
// Its code is ported inline in sub_42a535 above.
export const sub_42a6de = unported('sub_42a6de'); // fragment of sub_42a535 (jump-table 0x484590 case 5), not an entry point

// Original: sub_42a7e7 at 0x42a7e7
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 1 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a7e7 = unported('sub_42a7e7'); // fragment of sub_42a535 (jump-table 0x4845a8 case 1), not an entry point

// Original: sub_42a7fb at 0x42a7fb
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 8 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a7fb = unported('sub_42a7fb'); // fragment of sub_42a535 (jump-table 0x4845a8 case 8), not an entry point

// Original: sub_42a80f at 0x42a80f
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 4 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a80f = unported('sub_42a80f'); // fragment of sub_42a535 (jump-table 0x4845a8 case 4), not an entry point

// Original: sub_42a823 at 0x42a823
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 9 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a823 = unported('sub_42a823'); // fragment of sub_42a535 (jump-table 0x4845a8 case 9), not an entry point

// Original: sub_42a834 at 0x42a834
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 3 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a834 = unported('sub_42a834'); // fragment of sub_42a535 (jump-table 0x4845a8 case 3), not an entry point

// Original: sub_42a845 at 0x42a845
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 2 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a845 = unported('sub_42a845'); // fragment of sub_42a535 (jump-table 0x4845a8 case 2), not an entry point

// Original: sub_42a859 at 0x42a859
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 11 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a859 = unported('sub_42a859');

// Original: sub_42c0f2 at 0x42c0f2
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entry 3 of the jump table at 0x484648
// (dispatch 0x42c0eb `jmp dword [4*ebx + 0x484648]`). Its code is ported inline in sub_42c0c0 above.
export const sub_42c0f2 = unported('sub_42c0f2'); // fragment of sub_42c0c0 (jump-table case 3), not an entry point

// Original: sub_42c11b at 0x42c11b
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entry 10 of the jump table at 0x484648.
// Its code is ported inline in sub_42c0c0 above.
export const sub_42c11b = unported('sub_42c11b'); // fragment of sub_42c0c0 (jump-table case 10), not an entry point

// Original: sub_42c144 at 0x42c144
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entries 11, 12 of the jump table at 0x484648.
// Its code is ported inline in sub_42c0c0 above.
export const sub_42c144 = unported('sub_42c144');

// Original: sub_42c3be at 0x42c3be
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 5 of the jump table at 0x48467c
// (dispatch 0x42c251 `jmp dword [4*ebx + 0x48467c]`). Its code is ported inline in sub_42c1f6 above.
export const sub_42c3be = unported('sub_42c3be'); // fragment of sub_42c1f6 (jump-table case 5), not an entry point

// Original: sub_42c3ec at 0x42c3ec
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 6 of the jump table at 0x48467c.
// Its code is ported inline in sub_42c1f6 above.
export const sub_42c3ec = unported('sub_42c3ec'); // fragment of sub_42c1f6 (jump-table case 6), not an entry point

// Original: sub_42c41a at 0x42c41a
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 4 of the jump table at 0x48467c.
// Its code is ported inline in sub_42c1f6 above.
export const sub_42c41a = unported('sub_42c41a'); // fragment of sub_42c1f6 (jump-table case 4), not an entry point

// Original: sub_42c445 at 0x42c445
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"] (Mobiles.md §9); a jump-table case body of
// sub_42c1f6 (CCharacter slot +0xc0, ported in CCharacter_part2.js) that uses its esi/[ebp-0x14] frame.
export const sub_42c445 = unported('sub_42c445'); // fragment of sub_42c1f6 (jump-table case), not an entry point

// Original: sub_42c470 at 0x42c470
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"] (Mobiles.md §9); a jump-table case body of
// sub_42c1f6 (ported in CCharacter_part2.js); it ends in sub_42c1f6's epilogue 0x42c4a4 (ret 8).
export const sub_42c470 = unported('sub_42c470');

// Original: sub_42e712 at 0x42e712
// Not a function: _abi.json "fragment_of": ["sub_42e660"] (Mobiles.md §9); jump-table 0x484a1c case 2 of
// sub_42e660 (ported inline above), using its esi/edi/[ebp+8] frame.
export const sub_42e712 = unported('sub_42e712');
