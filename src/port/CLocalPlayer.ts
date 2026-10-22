// CLocalPlayer — vtable 0x488f5c, base CPlayer, size 0x1d4 (Players.md §2 "CLocalPlayer").
// <imports>
import { i16, urem32 } from "../runtime/mem.js";
import { CCommand_Id26, CPlayer, CPtr, setClass } from "./classes.ts";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x488f5c
export class CLocalPlayer extends CPlayer {
    // Original: sub_438410 at 0x438410
    // vtable slot +0x80; ret 0xc (0x438434): 3 stack slots. ecx is never read (Players.md §2), but as a
    // vtable-slot target it takes ecx first (§7a Q1; _abi.json vslot_ecx_added): arg1 = ecx (unused),
    // s0 = [ebp+8] (unused), s1 = [ebp+0xc] (read as int16), s2 = [ebp+0x10] (object).
    onUnitNotify(unit: any, code: any, target: any): any {
      const notifyCode = i16(code);            // 0x438413: movsx eax, word [ebp+0xc]
      if (notifyCode === 1) {                // 0x438417..0x43841a: cmp eax, 1; je 0x438428
        // 0x438428..0x43842d: ecx = [ebp+0x10]; call [vt+0xe0]
        return target.updateRelation();
      }
      if (notifyCode === 2) {                // 0x43841c..0x43841f: cmp eax, 2; je 0x438428
        return target.updateRelation();   // 0x438428..0x43842d
      }
      if (notifyCode === 3) {                // 0x438421..0x438424: cmp eax, 3; je 0x438433
        return notifyCode;                   // 0x438433: eax = movsx(s1) is returned
      }
      return notifyCode;                     // 0x438426: jmp 0x438433; eax = movsx(s1) is returned
    }

    // Original: sub_438437 at 0x438437
    // vtable slot +0x24; fastcall (this), plain ret (0x438488).
    onAddedToWorld(): any {
      const gameTimePtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x438440..0x438447: lea eax, [ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();        // 0x43844c..0x43844e: ecx = eax; call sub_403430
      // 0x438453: push eax (now)
      // 0x438454..0x438456: mov eax, ebx; push eax — pushes the object's own pointer value
      // UNVERIFIED (Players.md Q7): the dividend is (uint32)this, the heap address of the object.
      // JS objects have no address; 0 is used as a stand-in, so the remainder below is always 0.
      const thisAddr = 0;
      const baseInterval = getBaseTimeInterval();           // 0x438457: call sub_416790 (does not read ecx; returns 0x3c)
      const period = Math.imul(baseInterval, 0x1e);   // 0x43845c: imul ecx, eax, 0x1e
      // 0x43845f..0x438462: pop eax (= this); xor edx, edx; div ecx (unsigned)
      const phase = urem32(thisAddr, period, 0x438462);
      const wakeTime = (now + phase) | 0;        // 0x438464..0x438465: pop eax (= now); add eax, edx
      // 0x438467..0x43846b: push eax; lea ecx, [ebp-4]; call sub_402cb0
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      // 0x438470..0x438478: push dword [eax]; push 0x65; push ebx; ecx = [ebx+8]; call sub_43af10
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return super.onAddedToWorld();              // 0x43847d..0x43847f: ecx = ebx; call sub_430980 (its eax is returned)
    }

    // Original: sub_438490 at 0x438490
    // vtable slot +0x2c; thiscall (this, s0), ret 4 (0x438529 / 0x43853b). s0 is compared as a word.
    onTimerEvent(eventCode: any): any {
      // 0x43849a..0x4384a3: mov eax, 0x65; cmp word [ebp+8], ax; jne 0x43852c
      if (i16(eventCode) !== 0x65) {
        // 0x43852c..0x438531: push dword [ebp+8]; ecx = ebx; call sub_430a58.
        // eax is not reloaded afterwards, so sub_430a58's result is returned (PseudoC's `return 1` is wrong).
        return super.onTimerEvent(eventCode);
      }
      let command: any = new CCommand_Id26();           // 0x4384a9..0x4384ab: push 0x28; call operator new
      const categoryFactors = this.world.getCategoryFactors();       // 0x4384b9..0x4384bc: ecx = [ebx+8]; call sub_438540
      // 0x4384c1..0x4384c7: push eax; push [ebx+8]; ecx = esi; call sub_4287f0
      command = command.initCommandId26(this.world, categoryFactors);
      // 0x4384ce..0x4384d7: push esi; lea ecx, [ebx+8]; [ebp-4] = ecx (&this->world (+0x8), register-local
      // only, Players.md §1 "&+0x8"); ecx = [ecx]; call sub_43b297
      this.world.issueCommand(command);
      const delayPtr = new CPtr();   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const gameTimePtr = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const baseInterval = getBaseTimeInterval();           // 0x4384dc: call sub_416790 (does not read ecx; returns 0x3c)
      const period = Math.imul(baseInterval, 0x1e);   // 0x4384e1: imul ecx, eax, 0x1e
      // 0x4384e4..0x4384e8: push ecx; lea ecx, [ebp-0xc]; call sub_402cb0
      const delayRef = delayPtr.setValue(period);
      const delay = delayRef.value;           // 0x4384ed: push dword [eax] (becomes sub_402d20's 2nd slot)
      // 0x4384ef..0x4384f8: lea ecx, [ebp-0x10]; push ecx; ecx = [[ebp-4]] (world); call sub_43c150
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      // 0x4384fd..0x438504: push dword [eax]; call sub_402d20 (cdecl); add esp, 8
      const wakeTime = addGameTime(gameTime.value, delay);
      // 0x438507..0x43850b: push eax; lea ecx, [ebp-8]; call sub_402cb0
      const wakeTimeRef = wakeTimePtr.setValue(wakeTime);
      // 0x438510..0x43851a: push dword [eax]; push 0x65; push ebx; ecx = [[ebp-4]] (world); call sub_43af10
      this.world.scheduleEvent(this, 0x65, wakeTimeRef.value);
      return 1;                             // 0x43851f: mov eax, 0x1
    }

    // Original: sub_4383e0 at 0x4383e0
    // ctor: thiscall (this, s0, s1, s2), ret 0xc (0x438407).
    /** Constructor (CLocalPlayer). */
    initLocalPlayer(cash: any, world: any, index: any): any {
      // 0x4383e6..0x4383f1: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = this; call sub_4305a0 (CPlayer ctor)
      this.initPlayer(cash, world, index);
      setClass(this, CLocalPlayer);        // 0x4383f6: mov dword [ebx], 0x488f5c
      this.auxFlag = 1;             // 0x4383fc: mov dword [ebx+0xc], 0x1 (int32)
      return this;                    // 0x438403: mov eax, ebx
    }
}
