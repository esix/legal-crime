// CHotelHQ (part 1) — vtable 0x477644, base CStaticObject, size 0x50 (StaticBuildings.md "CHotelHQ").
// Strict port of: sub_415090, sub_4150d2, sub_415150, sub_415160, sub_4151c5, sub_415258,
// sub_4152b8, sub_4152f0, sub_415d24, sub_415de0, sub_415e07, sub_415ed7, sub_415f20, sub_415fd0.
// No class derives from vtable 0x477644, so `this->vtable` slots below are the
// CHotelHQ targets listed in StaticBuildings.md (e.g. +0x68 = sub_415258, +0x78 = sub_402950).
//
// CHotelHQ — vtable 0x477644, base CStaticObject, size 0x50 (StaticBuildings.md "CHotelHQ"). Batch B_415ff0.
// No ghidra fcn file exists for these addresses; the disassembly (docs/disasm/capone_text.dis) is primary.
//
// CHotelHQ — extra vtable method (vtable 0x477644). Batch B_extra.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { localRef, u16, ult } from "../runtime/mem.js";
import { fcomSW, fromDouble } from "../runtime/x87.js";
import { CCommand_Id24, CCommand_Id30, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtFtol, sprintf } from "./crt.js";
import { addGameTime } from "./free_402d20.js";
import { playGameSound, postGameMessage } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    // Original: sub_4150d2 at 0x4150d2
    // vtable slot +0x24; fastcall (this), plain ret (0x41514e).
    onAddedToWorld(): any {
      const timeBuf = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      super.onAddedToWorld();
      // HP, u16 storage
      this.hitPoints = this.getMaxHitPoints() & 0xffff;
      // only dereferenced below); call sub_43c150; 0x415101: push dword [eax]
      const now = this.world.copyGameTimeTo(timeBuf).value;
      this.world.scheduleEvent(this, 1, now);
      this.currentCommand = 0;
      this.world.addToCategoryList(this, 0);
      const localPlayer = this.world.getLocalPlayer();
      if (localPlayer !== this.owner) {
        return localPlayer;
      }
      this.world.addToCategoryList(this, 4);
      return this.updateRelation();
    }

    // Original: sub_415150 at 0x415150
    // vtable slot +0xe8; Q1: vtable-slot target, takes ecx (unread).
    getVisionRadius(): any {
      return 4;
    }

    // Original: sub_415160 at 0x415160
    // vtable slot +0x2c; thiscall (this, s0), ret 4 (0x4151c2); the stack arg is not read.
    onTimerEvent(eventCode: any): any {
      const nextPtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      const intervalPtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const nowPtr = new CPtr();   // [ebp-0xc] stack CPtr (decision X2 / X3)
      if (this.world.getLocalPlayer() === this.owner) {
        this.scanSurroundings();
      }
      const interval = getBaseTimeInterval();
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
      const intervalVal = intervalPtr.setValue(interval).value;
      const nowVal = this.world.copyGameTimeTo(nowPtr).value;
      const sum = addGameTime(nowVal, intervalVal);
      const nextTime = nextPtr.setValue(sum).value;
      this.world.scheduleEvent(this, 1, nextTime);
      return 1;
    }

    // Original: sub_4151c5 at 0x4151c5
    // vtable slot +0x74 (SetOwner); thiscall (this, newOwner), ret 4 (0x415255).
    setOwner(owner: any): any {
      const oldOwner = this.owner;
      if (oldOwner === owner) {
        return oldOwner;
      }
      if (this.world.getLocalPlayer() === this.owner) {
        const msg = G.data_4a0cc0.getString(0x11, 0);
        postGameMessage(1, this.cellPos, msg);
      } else {
        // call [vt+0x74]. The player's slot pops nothing
        // (add esp, 0x18 at 0x415243 balances 3 + 3 pushes); 0x41520c: push eax stays as sprintf's 3rd arg.
        const ownerName = this.owner.getName();
        const fmt = G.data_4a0cc0.getString(0x11, 1);
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
        const msgBuffer = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
        sprintf(msgBuffer, fmt, ownerName);
        postGameMessage(0, this.cellPos, msgBuffer);
        this.updateRelation();
      }
      return this.world.eliminatePlayerWithMessage(this.owner);
    }

    // Original: sub_415258 at 0x415258
    // vtable slot +0x68 (sprite id); fastcall (this), plain ret.
    getSpriteId(): any {
      const relation = this.localRelation;
      // je / cmp eax,1; je / cmp eax,2
      if (relation === 0 || relation === 1 || relation === 2) {
        return 0xd8d;
      }
      if (this.parentBlock !== 0) {
        const districtClass = this.parentBlock.getDistrictClass();
        if (districtClass === 0) {
          return 0xc1e;
        }
        if (districtClass === 1) {
          return 0xc1d;
        }
        if (districtClass === 2) {
          return 0xc1b;
        }
      }
      return 0xc19;
    }

    // Original: sub_4152b8 at 0x4152b8
    // vtable slot +0x18 (GetName); fastcall (this), plain ret. Returns a char* (image VA, §4).
    getTypeName(): any {
      if (this.isNameRevealed !== 0) {
        // (ro pointer table data_4775d0, _globals.md B.1: hotel-name char* entries)
        return ro_u32(0x4775d0 + Math.imul(4, (this.hotelNameIndex << 16) >> 16));
      }
      return G.data_4a0cc0.getString(0x11, 2);
    }

    // Original: sub_4152f0 at 0x4152f0
    // vtable slot +0x10 (draw info panel); thiscall (this, panel, s1), ret 8 (0x4156aa); [ebp+0xc] is not read.
    // [ebp-0x200] (sprintf target of the bonus lines) and [ebp-0x100] (used at 0x415c9a).
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // UNVERIFIED: original can overflow the 0x100-byte stack buffers [ebp-0x200] / [ebp-0x100] in the
      // sprintf calls below (X8, unbounded sprintf); an overflow of [ebp-0x200] would run into [ebp-0x100].
      const lineBuf = new Int8Array(0x100); // stack char[0x100] at [ebp-0x200..ebp-0x101]
      const repairBuf = new Int8Array(0x100); // stack char[0x100] at [ebp-0x100..ebp-0x1]
      // loop push esi
      // sub_437760 takes only its stack arg (_abi.json params [s0]); ecx = edi is not read.
      for (let i: any = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      if (this.currentCommand === 0 && this.world.getLocalPlayer() === this.owner) {
        // ---- 0x4156ad: the local player owns this HQ and no command is pending ----
        // sub_43c184 pops nothing: the 0x17 pushed at 0x4156ad is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrFav17 = this.world.getLocalPlayer();
        if (plrFav17.hasFavoursFor(0x17)) {
          // ro float32, _globals.md B.1; ST0 -> int32, chop
          const n_4156ad = crtFtol(fromDouble(ro_f32(0x4773a0)));
          if (n_4156ad > 1) {
            sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x3), n_4156ad);
          } else {
            sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x4));
          }
          // not read by sub_4383b0, _abi.json
          setGameHudButton(0x19, 0x0, 0xdb7, lineBuf, 0x72);
        }
        // sub_43c184 pops nothing: the 0x1b pushed at 0x415731 is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat1Lv0 = this.world.getLocalPlayer();
        if (plrCat1Lv0.hasFavoursFor(0x1b)) {
          // 0x41574b..: push 1; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x4157c4 (16-bit compare)
          if (u16(this.world.getCategoryLevel(1)) === 0) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415731 = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_415731 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x5), n_415731);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x6));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1a, 0x1, 0xadc, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x1e pushed at 0x4157c4 is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat1Lv1 = this.world.getLocalPlayer();
        if (plrCat1Lv1.hasFavoursFor(0x1e)) {
          // 0x4157de..: push 1; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415858 (16-bit compare)
          if (u16(this.world.getCategoryLevel(1)) === 1) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_4157c4 = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_4157c4 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x7), n_4157c4);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x8));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1a, 0x1, 0xadc, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415858 is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat1Lv2 = this.world.getLocalPlayer();
        if (plrCat1Lv2.hasFavoursFor(0x21)) {
          // 0x415872..: push 1; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x4158ec (16-bit compare)
          if (u16(this.world.getCategoryLevel(1)) === 2) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415858 = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415858 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x9), n_415858);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xa));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1a, 0x1, 0xadc, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x1b pushed at 0x4158ec is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat2Lv0 = this.world.getLocalPlayer();
        if (plrCat2Lv0.hasFavoursFor(0x1b)) {
          // 0x415906..: push 2; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x41597f (16-bit compare)
          if (u16(this.world.getCategoryLevel(2)) === 0) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_4158ec = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_4158ec > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xb), n_4158ec);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xc));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1b, 0x2, 0xae2, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x1e pushed at 0x41597f is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat2Lv1 = this.world.getLocalPlayer();
        if (plrCat2Lv1.hasFavoursFor(0x1e)) {
          // 0x415999..: push 2; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415a13 (16-bit compare)
          if (u16(this.world.getCategoryLevel(2)) === 1) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_41597f = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_41597f > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xd), n_41597f);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xe));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1b, 0x2, 0xae2, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415a13 is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat2Lv2 = this.world.getLocalPlayer();
        if (plrCat2Lv2.hasFavoursFor(0x21)) {
          // 0x415a2d..: push 2; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x415aa7 (16-bit compare)
          if (u16(this.world.getCategoryLevel(2)) === 2) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415a13 = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415a13 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0xf), n_415a13);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x10));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1b, 0x2, 0xae2, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x1b pushed at 0x415aa7 is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat3Lv0 = this.world.getLocalPlayer();
        if (plrCat3Lv0.hasFavoursFor(0x1b)) {
          // 0x415ac1..: push 3; ecx = [ebx+8]; call sub_43c113; test ax, ax; jne 0x415b3a (16-bit compare)
          if (u16(this.world.getCategoryLevel(3)) === 0) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415aa7 = crtFtol(fromDouble(ro_f32(0x4773d0)));
            if (n_415aa7 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x11), n_415aa7);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x12));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1c, 0x3, 0xae0, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x1e pushed at 0x415b3a is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat3Lv1 = this.world.getLocalPlayer();
        if (plrCat3Lv1.hasFavoursFor(0x1e)) {
          // 0x415b54..: push 3; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x1; jne 0x415bce (16-bit compare)
          if (u16(this.world.getCategoryLevel(3)) === 1) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415b3a = crtFtol(fromDouble(ro_f32(0x4773f4)));
            if (n_415b3a > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x13), n_415b3a);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x14));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1c, 0x3, 0xae0, lineBuf, 0x72);
          }
        }
        // sub_43c184 pops nothing: the 0x21 pushed at 0x415bce is vt+0xb8's stack arg (_abi.md §8, proven).
        const plrCat3Lv2 = this.world.getLocalPlayer();
        if (plrCat3Lv2.hasFavoursFor(0x21)) {
          // 0x415be8..: push 3; ecx = [ebx+8]; call sub_43c113; cmp ax, 0x2; jne 0x415c62 (16-bit compare)
          if (u16(this.world.getCategoryLevel(3)) === 2) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415bce = crtFtol(fromDouble(ro_f32(0x477418)));
            if (n_415bce > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x15), n_415bce);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x16));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1c, 0x3, 0xae0, lineBuf, 0x72);
          }
        }
        if (this.world.getLocalPlayer() === this.owner) {
          // push eax (saved across the next call; vt+0xf8 =
          // sub_416750 pops nothing); 0x415c7a..0x415c86: ecx = ebx; call [vt+0xf8]; mov ecx, eax; pop eax
          const hp = this.getHitPoints();
          const maxHp = this.getMaxHitPoints();
          if (ult(hp, maxHp)) {
            sprintf(repairBuf, G.data_4a0cc0.getString(0x11, 0x17));
            // not read by sub_4383b0, _abi.json
            setGameHudButton(1, 5, 0xad6, repairBuf, 0x72);
          }
        }
        if (this.owner.findHeadquarters() !== this) {
          let showMsg: any = false;
          if (!this.getCurrentCommand()) {
            showMsg = true;
          } else {
            const cmd = this.getCurrentCommand();
            if ((cmd.getFactoryId() & 0xff) === 0x16) {
              showMsg = true;
            }
          }
          if (showMsg) {
            // The 0x70 pushed at 0x415cfe survives sub_467000 and is sub_4383b0's 5th arg.
            const label = G.data_4a0cc0.getString(0x11, 0x18);
            setGameHudButton(0xc, 4, 0xd45, label, 0x70);
          }
        }
      } else {
        if (this.world.getLocalPlayer() !== this.owner && this.localRelation !== 5) {
          // sub_43c184 pops nothing: the 0x11 pushed at 0x415343 is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrFbiRaid = this.world.getLocalPlayer();
          if (plrFbiRaid.hasFavoursFor(0x11)) {
            // 0x41535d..: ecx = [ebx+0x14] (owner); call [edx+0x104]; test eax, eax; jne 0x4153d6
            if (!this.owner.isFbiRaidActive()) {
              // ro float32, _globals.md B.1; ST0 -> int32, chop
              const n_415343 = crtFtol(fromDouble(ro_f32(0x477358)));
              if (n_415343 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x19), n_415343);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1a));
              }
              // not read by sub_4383b0, _abi.json
              setGameHudButton(0x14, 0x0, 0xdb5, lineBuf, 0x72);
            }
          }
          // sub_43c184 pops nothing: the 0x16 pushed at 0x4153d6 is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrInvestig = this.world.getLocalPlayer();
          if (plrInvestig.hasFavoursFor(0x16)) {
            // 0x4153f0..: ecx = [ebx+0x14] (owner); call [edx+0x100]; test eax, eax; jne 0x415469
            if (!this.owner.isInvestigationActive()) {
              // ro float32, _globals.md B.1; ST0 -> int32, chop
              const n_4153d6 = crtFtol(fromDouble(ro_f32(0x477394)));
              if (n_4153d6 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1b), n_4153d6);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1c));
              }
              // not read by sub_4383b0, _abi.json
              setGameHudButton(0x15, 0x1, 0xdb7, lineBuf, 0x72);
            }
          }
          // sub_43c184 pops nothing: the 0x1a pushed at 0x415469 is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrRumour = this.world.getLocalPlayer();
          if (plrRumour.hasFavoursFor(0x1a)) {
            // 0x415483..: ecx = [ebx+0x14] (owner); call [edx+0xfc]; test eax, eax; jne 0x4154fc
            if (!this.owner.isRumourActive()) {
              // ro float32, _globals.md B.1; ST0 -> int32, chop
              const n_415469 = crtFtol(fromDouble(ro_f32(0x4773c4)));
              if (n_415469 > 1) {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1d), n_415469);
              } else {
                sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1e));
              }
              // not read by sub_4383b0, _abi.json
              setGameHudButton(0x16, 0x2, 0xdb7, lineBuf, 0x72);
            }
          }
          // sub_43c184 pops nothing: the 0x20 pushed at 0x4154fc is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrFav20 = this.world.getLocalPlayer();
          if (plrFav20.hasFavoursFor(0x20)) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_4154fc = crtFtol(fromDouble(ro_f32(0x47740c)));
            if (n_4154fc > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x1f), n_4154fc);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x20));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x17, 0x3, 0xdb7, lineBuf, 0x72);
          }
          // sub_43c184 pops nothing: the 0x22 pushed at 0x415580 is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrFav22 = this.world.getLocalPlayer();
          if (plrFav22.hasFavoursFor(0x22)) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415580 = crtFtol(fromDouble(ro_f32(0x477424)));
            if (n_415580 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x21), n_415580);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x22));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x18, 0x4, 0xdb7, lineBuf, 0x72);
          }
          // sub_43c184 pops nothing: the 0xe pushed at 0x415604 is vt+0xb8's stack arg (_abi.md §8, proven).
          const plrFavE = this.world.getLocalPlayer();
          if (plrFavE.hasFavoursFor(0xe)) {
            // ro float32, _globals.md B.1; ST0 -> int32, chop
            const n_415604 = crtFtol(fromDouble(ro_f32(0x477334)));
            if (n_415604 > 1) {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x23), n_415604);
            } else {
              sprintf(lineBuf, G.data_4a0cc0.getString(0x11, 0x24));
            }
            // not read by sub_4383b0, _abi.json
            setGameHudButton(0x1d, 0x5, 0xdb5, lineBuf, 0x72);
          }
        }
      }
      // vt+0x68 = sub_415258 pops nothing (plain ret), so the three dwords stay on the stack and become
      // sub_437780's stack args 2..4 (_abi.md §8, 0x41569f).
      const spriteId = this.getSpriteId();
      return surface.drawSprite((spriteId << 16) >> 16, 0x113, 0x1e8, -1);
    }

    // Original: sub_415d24 at 0x415d24
    // vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word), ret 4 (0x415ddb).
    issueCommand(commandId: any): any {
      let value: any = this.owner;
      if (!value) {
        return value;
      }
      value = value.isAlive();
      if (!value) {
        return value;
      }
      value = (commandId << 16) >> 16;
      if (value === 1) {
        let command: any = new CCommand_Id30().initCommandId30(this.world, this);   // decision X2 (ctor sub_4289a0 = CCommand_Id30)
        return this.world.issueCommand(command);
      }
      // cmp eax, 0xc/0x14/0x15/0x16/0x17/0x18/0x1a/0x1b/0x1c/0x19/0x1d
      if (value === 0xc || value === 0x14 || value === 0x15 || value === 0x16 || value === 0x17 || value === 0x18 ||
          value === 0x1a || value === 0x1b || value === 0x1c || value === 0x19 || value === 0x1d) {
        let command: any = new CCommand_Id24().initCommandId24(this.world, this, commandId);   // decision X2 (ctor sub_428752 = CCommand_Id24)
        return this.world.issueCommand(command);
      }
      return value;
    }

    // Original: sub_415de0 at 0x415de0
    // vtable slot +0xa8; thiscall (this, panel, s1, s2), ret 0xc (0x415e04).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      // vt+0x68 = sub_415258 pops nothing; the three dwords become sub_437780's stack args 2..4.
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite((spriteId << 16) >> 16, x, y, -1);
    }

    // Original: sub_415e07 at 0x415e07
    // vtable slot +0xa4 (Draw); thiscall (this, surface, x, y, s3, s4), ret 0x14 (0x415ead); [ebp+0x18] is not read.
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // call [vt+0x174]. That slot pops only the [ebp+0x14] dword (_abi.md §8, 0x415e2d proven), so
      // (edi, [ebp+0x10], -1) stay on the stack as sub_437780's stack args 2..4.
      const p = this.parentBlock;
      const cellSprite = p.getCellSpriteIndex(blockSpriteArg);
      const result = tileDrawer.drawSprite((cellSprite << 16) >> 16, x, y, -1);
      if (this.localRelation === 0) {
        if (this.parentBlock.isBlockTimerExpired()) {
          return tileDrawer.drawSprite(0xdc9, x, (y + -0x1e) | 0, -1);
        }
      } else {
        const relation = this.localRelation;
        if (relation === 1) {
          if (this.parentBlock.isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdca, x, (y + -0x1e) | 0, -1);
          }
        } else {
          if (relation !== 2) {
            return result;
          }
          if (this.parentBlock.isBlockTimerExpired()) {
            return tileDrawer.drawSprite(0xdcb, x, (y + -0x1e) | 0, -1);
          }
        }
      }
      return tileDrawer.drawSprite(0xdcc, x, (y + -0x1e) | 0, -1);
    }

    // Original: sub_415ed7 at 0x415ed7
    // vtable slot +0x7c; thiscall (this, s0 = packed map position), ret 4 (0x415f1b).
    // PseudoC's "arg2 @ eax" is only the `push eax` that reserves the local [ebp-0x4] (0x415eda).
    isDistantFromCell(cellPos: any): any {
      // [ebp-0x4]: float local; its initial value is the caller's eax (push eax at 0x415eda), overwritten
      // by the callee before it is read (CStaticObject slot +0x100 = sub_4387f6: `fstp dword [eax]` with
      const distOut = localRef(0);   // UNVERIFIED: stale caller eax in the original; never read before the callee writes it
      // map cell object id
      const objectId = this.world.getCellObjectId(cellPos);
      // CWorld slot +0x4 = sub_43ab22, object lookup
      const target = this.world.getObjectById(objectId);
      const distPtr = this.getDistanceTo(distOut, target);
      const st0 = fromDouble(distPtr.get());  // float32 value, exact; §12a
      // ro float64 2.1, _globals.md B.1
      const sw = fcomSW(st0, fromDouble(ro_f64(0x477614)));
      let isFar: any = 1;
      if ((sw & 0x400) !== 0) {             // PF = C2: unordered
        isFar = 0;
      } else if ((sw & 0x100) === 0) {      // CF = C0: value < 2.1
        isFar = 0;
      }
      return isFar;
    }

    // Original: sub_415f20 at 0x415f20
    // vtable slot +0xfc; thiscall (this, s0), ret 4 (0x415fcc); the stack arg is not read.
    onDestroyed(killer: any): any {
      playGameSound(1, 0);
      // 0x415f41: push eax (saved across the next call;
      // vt+0x78 = sub_402950 pops nothing); 0x415f42..0x415f4b: ecx = ebx; call [vt+0x78]; mov ecx, eax; pop eax
      const localPlayer = this.world.getLocalPlayer();
      const hqOwner = this.getOwner();
      if (localPlayer === hqOwner) {
        const msg = G.data_4a0cc0.getString(0x11, 0x25);
        postGameMessage(1, this.cellPos, msg);
      } else {
        const owner = this.getOwner();
        // call [vt+0x74]. The player's slot pops nothing (add esp, 0x18 at
        // 0x415fab balances 3 + 3 pushes); 0x415f7e: push eax stays as sprintf's 3rd arg.
        const ownerName = owner.getName();
        const fmt = G.data_4a0cc0.getString(0x11, 0x26);
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
        const msgBuffer = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
        sprintf(msgBuffer, fmt, ownerName);
        postGameMessage(0, this.cellPos, msgBuffer);
      }
      this.world.eliminatePlayerWithMessage(this.getOwner());
      return this.world.replaceBuildingWithEmptyLots(this);
    }

    // Original: sub_415fd0 at 0x415fd0
    // vtable slot +0xb8; fastcall (this), plain ret.
    getPickHeight(): any {
      let height: any = 0;
      if (this.localRelation !== 5) {
        height = 0x37;                         // upper bits already 0
      }
      return height;
    }

    // Original: sub_415ff0 at 0x415ff0
    // Vtable slot +0x98 of 0x477644. thiscall (ecx, s0, s1), ret 8 (0x416039). s0 is read as a word
    // (0x415ffb: mov di, word ptr [ebp+0x8]); s1 is an object pointer (0x415fff: mov ebx, [ebp+0xc]).
    // _abi.json returns "eax", but most paths leave whatever the last call put in eax; the local `eax`
    // mirrors the register so each return yields what the original's eax holds at that ret.
    handleNotification(eventCode: any, sender: any): any {
      const code = eventCode & 0xffff;
      let obj: any = sender;
      // UNVERIFIED: eax on entry is the caller's stale eax. It is returned only on the default path (0x41642c)
      // when di is not 0xd or [esi+0x48] is 0; there `eax` is still unassigned, i.e. a plain `return;`.
      // Never consumed: sub_415ff0 is reached only as slot +0x98 of 0x477644; the only vt+0x98 site pushing two slots
      // (0x4287c9) ignores eax, and the sites that test it (0x45afbb after one push, 0x467087 after none) cannot hold
      // a CHotelHQ (ret 8).
      let retVal: any;
      let objList: any;
      let str: any;
      let var_data: any;
      if (code === 0xd) {
        const command = this.currentCommand;
        if (command !== 0) {
          retVal = command.getFactoryId();
          if ((retVal & 0xff) === 0x16) {
            retVal = this.currentCommand.cancelCommand();
            this.currentCommand = 0;
            return retVal;
          }
        }
      }
      // compare chain on di (16-bit compares)
      if (code === 0xc) {
        retVal = this.owner;
        if (retVal !== 0) {
          retVal = retVal.setHeadquarters(this);
        }
        return retVal;
      }
      if (code === 0x14) {
        retVal = this.owner.isFbiRaidActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x11);
        if (retVal === 0) return retVal;
        retVal = this.owner.startFbiRaid();
        return retVal;
      }
      if (code === 0x15) {
        retVal = this.owner.isInvestigationActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x16);
        if (retVal === 0) return retVal;
        retVal = this.owner.startInvestigation();
        return retVal;
      }
      if (code === 0x16) {
        retVal = this.owner.isRumourActive();
        if (retVal !== 0) return retVal;
        retVal = obj.spendFavoursFor(0x1a);
        if (retVal === 0) return retVal;
        retVal = this.owner.startBlackmailRumour();
        return retVal;
      }
      if (code === 0x17) {
        retVal = obj.spendFavoursFor(0x20);
        if (retVal === 0) return retVal;
        retVal = this.owner.exposeAsSnitch();
        return retVal;
      }
      if (code === 0x18) {
        retVal = obj.spendFavoursFor(0x22);
        if (retVal === 0) return retVal;
        retVal = this.owner.announceDeath();
        return retVal;
      }
      if (code === 0x1a) {
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = ro_i32(0x47761c);
            this.world.setCategoryLevel(1, 1);
            str = G.data_4a0cc0.getString(0x11, 0x27);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: sub_408a70 returns none (stale eax)
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = ro_i32(0x477620);
            this.world.setCategoryLevel(1, 2);
            str = G.data_4a0cc0.getString(0x11, 0x28);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: stale eax after sub_408a70
          }
        }
        retVal = this.world.getCategoryLevel(1);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = ro_i32(0x477624);
        this.world.setCategoryLevel(1, 3);
        str = G.data_4a0cc0.getString(0x11, 0x29);
        postGameMessage(0, var_data, str);
        return;                                                // eax not set: stale eax after sub_408a70
      }
      if (code === 0x1b) {
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = ro_i32(0x477628);
            this.world.setCategoryLevel(2, 1);
            str = G.data_4a0cc0.getString(0x11, 0x2a);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: stale eax after sub_408a70
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = ro_i32(0x47762c);
            this.world.setCategoryLevel(2, 2);
            str = G.data_4a0cc0.getString(0x11, 0x2b);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: stale eax after sub_408a70
          }
        }
        retVal = this.world.getCategoryLevel(2);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = ro_i32(0x477630);
        this.world.setCategoryLevel(2, 3);
        str = G.data_4a0cc0.getString(0x11, 0x2c);
        postGameMessage(0, var_data, str);
        return;                                                // eax not set: stale eax after sub_408a70
      }
      if (code === 0x1c) {
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 0) {
          retVal = obj.spendFavoursFor(0x1b);
          if (retVal !== 0) {
            var_data = ro_i32(0x477634);
            this.world.setCategoryLevel(3, 1);
            str = G.data_4a0cc0.getString(0x11, 0x2d);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: stale eax after sub_408a70
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) === 1) {
          retVal = obj.spendFavoursFor(0x1e);
          if (retVal !== 0) {
            var_data = ro_i32(0x477638);
            this.world.setCategoryLevel(3, 2);
            str = G.data_4a0cc0.getString(0x11, 0x2e);
            postGameMessage(0, var_data, str);
            return;                                            // eax not set: stale eax after sub_408a70
          }
        }
        retVal = this.world.getCategoryLevel(3);
        if ((retVal & 0xffff) !== 2) return retVal;
        retVal = obj.spendFavoursFor(0x21);
        if (retVal === 0) return retVal;
        var_data = ro_i32(0x47763c);
        this.world.setCategoryLevel(3, 3);
        str = G.data_4a0cc0.getString(0x11, 0x2f);
        postGameMessage(0, var_data, str);
        return;                                                // eax not set: stale eax after sub_408a70
      }
      if (code === 0x19) {
        retVal = obj.spendFavoursFor(0x17);
        if (retVal === 0) return retVal;
        var_data = ro_i32(0x477640);
        str = G.data_4a0cc0.getString(0x11, 0x30);
        postGameMessage(1, var_data, str);
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
        // _abi.md §8 proven row 0x41638d).
        objList = this.world.getCategoryList(2);
        obj = objList.seek(4, 0);
        retVal = obj;
        if (obj === 0) return retVal;
        for (;;) {
          retVal = obj.isAlive();
          if (retVal !== 0) {
            retVal = obj.cutBribeTotals();
          }
          obj = objList.seek(5, 0);
          retVal = obj;
          if (obj === 0) return retVal;
        }
      }
      if (code !== 0x1d) return retVal;
      retVal = obj.spendFavoursFor(0xe);
      if (retVal === 0) return retVal;
      retVal = this.world.getLocalPlayer();
      if (retVal !== obj) return retVal;
      // call sub_43aef0 (ret 4; 4 and 0 stay for [edx],
      // _abi.md §8 proven row 0x41646a)
      objList = this.world.getCategoryList(1);
      obj = objList.seek(4, 0);
      retVal = obj;
      if (obj === 0) return retVal;
      for (;;) {
        retVal = obj.isAlive();
        if (retVal !== 0) {
          retVal = obj.getUnitType();
          if (retVal !== 7) {
            retVal = obj.getOwner();
            if (retVal === this.owner) {
              retVal = obj.isExposed();
              if (retVal === 0) {
                // call sub_408a92 (cdecl; its 2 slots are popped by the
                // add esp, 0x14 at 0x416650)
                playGameSound(0x15, 0);
                obj.setExposedTime(0x1e8480);
                str = G.data_4a0cc0.getString(0x11, 0x31);
                // push eax (str). It survives the call [eax+0x60] (no stack args) and is the third arg of
                // sub_408a70 (§7a stack-sharing, _abi.md §8 sim row 0x41664b).
                retVal = obj.getPosition();
                postGameMessage(0, retVal, str);
                return;                                        // eax not set: stale eax after sub_408a70
              }
            }
          }
        }
        obj = objList.seek(5, 0);
        retVal = obj;
        if (obj === 0) return retVal;
      }
    }

    // Original: sub_416660 at 0x416660
    // Vtable slot +0x70 of 0x477644. thiscall (ecx, s0), ret 4 (0x41669f). _abi.json returns "none".
    setSelected(selected: any): any {
      this.selected = selected | 0;
      if (this.localRelation !== 5 && selected === 1) {
        playGameSound(0x43, 0);
      } else if (selected === 1) {
        playGameSound(9, 0);
      }
      this.selectionMarkerFrame = 0;
      return;                                                  // eax not set: original returns caller's stale eax
    }

    // Original: sub_4166b0 at 0x4166b0
    // Vtable slot +0x0 of 0x477644. No stack args (plain ret 0x4166b9); ecx not read (Q1 param).
    getKind(): any {
      return 9;
    }

    // Original: sub_4166c0 at 0x4166c0
    // Vtable slot +0x14 of 0x477644. No stack args (plain ret 0x4166d2); ecx not read (Q1 param).
    getDescription(): any {
      // eax returned unchanged
      return G.data_4a0cc0.getString(0x11, 0);
    }

    // Original: sub_4166e0 at 0x4166e0
    // Vtable slot +0x64 of 0x477644. No stack args (plain ret 0x4166e9); ecx not read (Q1 param).
    getFootprintSize(): any {
      return 1;
    }

    // Original: sub_4166f0 at 0x4166f0
    // Vtable slot +0x9c of 0x477644. thiscall (ecx, s0), ret 4 (0x416703).
    setCurrentCommand(command: any): any {
      this.currentCommand = command;
      return command;
    }

    // Original: sub_416710 at 0x416710
    // Vtable slot +0xa0 of 0x477644. No stack args (plain ret 0x416720).
    getCurrentCommand(): any {
      return this.currentCommand;
    }

    // Original: sub_416730 at 0x416730
    // Vtable slot +0xe0 of 0x477644. No stack args (plain ret 0x41674b).
    updateRelation(): any {
      this.isNameRevealed = 1;
      return super.updateRelation();                                  // eax returned unchanged
    }

    // Original: sub_416750 at 0x416750
    // Vtable slot +0xf8 of 0x477644. No stack args (plain ret 0x416759); ecx not read (Q1 param).
    getMaxHitPoints(): any {
      return 0x514;
    }

    // Original: sub_416770 at 0x416770
    // Vtable slot +0x158 of 0x477644. No stack args (plain ret 0x416779); ecx not read (Q1 param).
    getStructureKind(): any {
      return 3;
    }

    // Original: sub_416780 at 0x416780
    // Vtable slot +0x168 of 0x477644. No stack args (plain ret 0x416786); ecx not read (Q1 param).
    isSeeThrough(): any {
      return 0;
    }

    // Original: sub_416760 at 0x416760
    // Vtable slot +0x138 of 0x477644. No stack args (ret at 0x416769); ecx not read.
    // _abi.json: params [ecx].
    getStructureClass(): any {
      return 2;
    }

    // Original: sub_415090 at 0x415090
    // ctor: thiscall (this, world, packedPos, ownerPlayer), ret 0xc (0x4150cf). _abi.json: (ecx, s0, s1, s2).
    /** Constructor (CHotelHQ). */
    initHotelHQ(world: any, packedPos: any, ownerPlayer: any): any {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CHotelHQ);
      this.auxFlag = 1;
      this.owner = ownerPlayer;
      this.isNameRevealed = 0;
      // not read by sub_43b187, _abi.json
      const nameIndex = randomBelow(0x10);
      this.hotelNameIndex = (nameIndex << 16) >> 16;
      return this;
    }
}
