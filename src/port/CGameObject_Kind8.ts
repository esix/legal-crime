// CGameObject_Kind8 — vtable 0x488cbc, base CGameObject (0x475f9c), size 0x20 (Players.md §4; _layouts.json
// "CGameObject_Kind8"). Fields: +0x8 CWorld* (inherited), +0x10 int32 GetTickCount stamp, +0x14 int32 timeout flag,
// +0x18 int32 "local-player notice created" flag, +0x1c int8 snapshot of CWorld byte +0x1a6 (sub_414ba0).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { lo16s } from "../runtime/mem.js";
import { CGameObject, setClass } from "./classes.ts";
import { crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { readTickCount, queryCommStatus } from "./free_407e51.js";
// </imports>

// vtable 0x488cbc
export class CGameObject_Kind8 extends CGameObject {
    // Port of sub_436fa7 — PseudoC-result/sub_436fa7.c; ghidra fcn.00436fa7.c (absent); disasm 0x436fa7
    // vtable slot +0x24 (on add-to-world). __thiscall: ecx = this (0x436fae: mov ebx, ecx), no stack slots (plain ret
    // @0x436ffd). Returns sub_43af10's eax (0x436ff4 is the last call; eax is untouched until ret).
    onAddedToWorld(): any {
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      // 0x436fb0..0x436fb3: lea eax, [ebp-0xc]; push eax (stays on the stack for sub_429870, _abi.md §8 0x436fc7)
      // 0x436fb4..0x436fbd: lea eax, [ebp-0x8]; push eax; lea eax, [ebx+0x8]; mov ecx, [eax]; mov [ebp-0x4], eax
      // ([ebp-0x4] = &this->field_0x8, only dereferenced below)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_8); // 0x436fc0: call sub_43c150 (ret 4, pops &var_8)
      // 0x436fc5..0x436fc7: mov ecx, eax; call sub_429870 (ret 4, pops &var_c pushed at 0x436fb3); result unused
      eax_1.roundUpToNextPeriod(var_c);
      this.field_0x10 = readTickCount() | 0;      // 0x436fcc..0x436fd1: call sub_408b87; mov [ebx+0x10], eax
      this.field_0x14 = 0;                     // 0x436fd4..0x436fd6: xor eax, eax; mov [ebx+0x14], eax
      this.field_0x18 = 0;                     // 0x436fd9: mov [ebx+0x18], eax
      // 0x436fdc..0x436fe1: mov eax, [ebp-0x4]; mov ecx, [eax]; call sub_414ba0 (al-only)
      // 0x436fe6: mov byte ptr [ebx+0x1c], al
      this.field_0x1c = (this.field_0x8.getSyncPhase() << 24) >> 24;
      // 0x436fe9..0x436ff4: push dword [ebp-0xc]; push 0x2; push ebx; mov eax, [ebp-0x4]; mov ecx, [eax];
      // call sub_43af10 (ret 0xc)
      return this.field_0x8.scheduleEvent(this, 2, var_c.field_0x0);
    }

    // Port of sub_437000 — PseudoC-result/sub_437000.c; ghidra fcn.00437000.c (absent); disasm 0x437000
    // vtable slot +0x2c (event handler). __thiscall: ecx = this (0x437009: mov ebx, ecx), s0 = event code read as a
    // signed word (0x437012: movsx eax, word ptr [ebp+0x8]); ret 4 (@0x437234 / 0x437247).
    // Code 2: per-tick update; code 1: sub_43b354 then return sub_43b340. Other codes return 0.
    onTimerEvent(eventCode: any): any {
      let var_18: any = 0;                         // 0x43700b: mov dword ptr [ebp-0x18], 0x0
      const eax_0 = lo16s(eventCode);                // 0x437012: movsx eax, word ptr [ebp+0x8]
      if (eax_0 === 2) {                      // 0x437016..0x437019: cmp eax, 0x2; je 0x437029
        // 0x437029..0x43702e: lea eax, [ebx+0x8]; mov ecx, [eax]; mov [ebp-0xc], eax (= &this->field_0x8)
        // 0x437031..0x437038: call sub_43b340; test eax, eax; je 0x437237
        if (this.field_0x8.isGameOver() === 0) {
          this.field_0x8.receiveRelayedCommand();          // 0x437237..0x43723a: mov ecx, [ebx+0x8]; call sub_43b354
          return 0;                           // 0x43723f: xor eax, eax; ret 0x4 (0x437247)
        }
        // 0x43703e..0x437042: cmp dword ptr [ebx+0x18], 0x0; jne 0x437093
        // 0x437044..0x437050: mov eax, [ebp-0xc]; mov ecx, [eax]; call sub_43c184; test eax, eax; je 0x437093
        if (this.field_0x18 === 0 && this.field_0x8.getLocalPlayer() !== 0) {
          // 0x437052..0x43705c: push 0x14; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
          let esi: any = crtOperatorNew(0x14);
          zeroInit(esi, 'CControl_Id04');     // decision X2: new memory is zero-filled (ctor sub_404728 below)
          if (esi) {                          // 0x43705e..0x437060: test esi, esi; je 0x437081
            // 0x437062..0x43706c: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call sub_414ba0; push eax (al-only; callee reads a byte)
            const push_6c = this.field_0x8.getSyncPhase();
            // 0x43706d..0x437077: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call sub_404c00; push eax (ax-only; callee reads a word)
            const push_77 = this.field_0x8.getLocalPlayerNumber();
            // 0x437078..0x43707f: mov ecx, esi; call sub_404728 (ret 8); mov esi, eax
            esi = esi.initControlId04(push_77, push_6c);
          }
          // 0x437081..0x437087: push esi; mov ecx, [ebp-0xc]; mov ecx, [ecx]; call sub_43b297 (ret 4)
          this.field_0x8.issueCommand(esi);
          this.field_0x18 = 1;                 // 0x43708c: mov dword ptr [ebx+0x18], 0x1
        }
        // 0x437093: cmp dword ptr [ebx+0x14], 0x0; jne 0x4370c0
        if (this.field_0x14 === 0) {
          const push_9e = readTickCount();       // 0x437099..0x43709e: call sub_408b87; push eax
          // 0x43709f..0x4370a9: mov ecx, [ebx+0x8]; call sub_437260; mov ecx, eax; add ecx, [ebx+0x10]
          const ecx_1 = (this.field_0x8.getSyncIntervalMs() + this.field_0x10) | 0;
          // 0x4370ac..0x4370af: pop eax; cmp eax, ecx; jle 0x4370c0 (signed)
          if ((push_9e | 0) > ecx_1) {
            this.field_0x8.markLocalTurnDoneAndBroadcastNext();        // 0x4370b1..0x4370b4: mov ecx, [ebx+0x8]; call sub_43b490 (returns none)
            this.field_0x14 = 1;               // 0x4370b9: mov dword ptr [ebx+0x14], 0x1
          }
        }
        // 0x4370c0..0x4370c4: cmp dword ptr [ebx+0x14], 0x0; jne 0x4370df
        // 0x4370c6..0x4370ce: call sub_408cd4; test ax, ax; je 0x4370df
        if (this.field_0x14 === 0 && (queryCommStatus() & 0xffff) !== 0) {
          this.field_0x8.markLocalTurnDoneAndBroadcastNext();          // 0x4370d0..0x4370d3: mov ecx, [ebx+0x8]; call sub_43b490 (returns none)
          this.field_0x14 = 1;                 // 0x4370d8: mov dword ptr [ebx+0x14], 0x1
        }
        // 0x4370df..0x4370e2: lea esi, [ebx+0x8]; lea edi, [ebx+0x1c]
        do {
          // 0x4370e5..0x4370ee: mov ecx, [esi]; call sub_414ba0; cmp al, byte ptr [edi]; jne 0x4370fc
          if ((this.field_0x8.getSyncPhase() & 0xff) !== (this.field_0x1c & 0xff)) {
            break;
          }
          // 0x4370f0..0x4370fa: mov ecx, [ebx+0x8]; call sub_43b354; test eax, eax; jne 0x4370e5
        } while (this.field_0x8.receiveRelayedCommand() !== 0);
        // 0x4370fc..0x437101: lea eax, [ebx+0x8]; mov ecx, [eax]; mov [ebp-0x8], eax (= &this->field_0x8)
        // 0x437104..0x43710c: call sub_414ba0; cmp al, byte ptr [ebx+0x1c]; je 0x4371df
        // 0x437112..0x43711e: mov eax, [ebp-0x8]; mov ecx, [eax]; call sub_43b248; test eax, eax; je 0x43712a
        // 0x437120..0x437124: cmp dword ptr [ebx+0x14], 0x0; je 0x4371df
        if ((this.field_0x8.getSyncPhase() & 0xff) !== (this.field_0x1c & 0xff) &&
            (this.field_0x8.isEpisodeLoadedAndJoined() === 0 || this.field_0x14 !== 0)) {
          // 0x43712a
          const var_14 = zeroInit({}, 'CPtr'); // [ebp-0x14] stack CPtr (decision X2 / X3)
          const var_10 = zeroInit({}, 'CPtr'); // [ebp-0x10] stack CPtr (decision X2 / X3)
          this.field_0x14 = 0;                 // 0x43712a..0x43712c: xor eax, eax; mov [ebx+0x14], eax
          // 0x43712f..0x437137: lea ecx, [ebx+0x18]; mov [ecx], eax; [ebp-0x4] = ecx (= &this->field_0x18)
          this.field_0x18 = 0;
          // 0x43713a..0x437141: mov ecx, [eax] (= [ebx+0x8]); call sub_414ba0 (al-only); mov byte ptr [ebx+0x1c], al
          this.field_0x1c = (this.field_0x8.getSyncPhase() << 24) >> 24;
          // 0x437144..0x437147: lea eax, [ebp-0x14]; push eax (stays on the stack for sub_429870, _abi.md §8 0x437158)
          // 0x437148..0x437151: lea eax, [ebp-0x10]; push eax; mov eax, [ebp-0x8]; mov ecx, [eax];
          // call sub_43c150 (ret 4, pops &var_10)
          const eax_2 = this.field_0x8.copyGameTimeTo(var_10);
          // 0x437156..0x437158: mov ecx, eax; call sub_429870 (ret 4, pops &var_14 pushed at 0x437147); result unused
          eax_2.roundUpToNextPeriod(var_14);
          this.field_0x10 = readTickCount() | 0;  // 0x43715d..0x437162: call sub_408b87; mov [ebx+0x10], eax
          // 0x437165..0x437170: push dword [ebp-0x14]; push 0x2; push ebx; mov eax, [ebp-0x8]; mov ecx, [eax];
          // call sub_43af10 (ret 0xc); result unused
          this.field_0x8.scheduleEvent(this, 2, var_14.field_0x0);
          // 0x437175..0x43717b: mov eax, [ebp-0x4]; cmp dword ptr [eax], 0x0; jne 0x4371ce (this->field_0x18)
          // 0x43717d..0x437189: mov ecx, [ebp-0x8]; mov ecx, [ecx]; call sub_43c184; test eax, eax; je 0x4371ce
          if (this.field_0x18 === 0 && this.field_0x8.getLocalPlayer() !== 0) {
            // 0x43718b..0x437195: push 0x14; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
            let esi: any = crtOperatorNew(0x14);
            zeroInit(esi, 'CControl_Id04');   // decision X2: new memory is zero-filled (ctor sub_404728 below)
            if (esi) {                        // 0x437197..0x437199: test esi, esi; je 0x4371ba
              // 0x43719b..0x4371a5: mov ecx, [ebp-0x8]; mov ecx, [ecx]; call sub_414ba0; push eax (al-only; callee reads a byte)
              const push_a5 = this.field_0x8.getSyncPhase();
              // 0x4371a6..0x4371b0: mov ecx, [ebp-0x8]; mov ecx, [ecx]; call sub_404c00; push eax (ax-only; callee reads a word)
              const push_b0 = this.field_0x8.getLocalPlayerNumber();
              // 0x4371b1..0x4371b8: mov ecx, esi; call sub_404728 (ret 8); mov esi, eax
              esi = esi.initControlId04(push_b0, push_a5);
            }
            // 0x4371ba..0x4371c0: push esi; mov ecx, [ebp-0x8]; mov ecx, [ecx]; call sub_43b297 (ret 4)
            this.field_0x8.issueCommand(esi);
            this.field_0x18 = 1;               // 0x4371c5..0x4371c8: mov ecx, [ebp-0x4]; mov dword ptr [ecx], 0x1
          }
          this.field_0x8.checkVictoryConditionsAndEndEpisode();          // 0x4371ce..0x4371d1: mov ecx, [ebx+0x8]; call sub_43c1b2; result unused
          var_18 = 1;                         // 0x4371d6: mov dword ptr [ebp-0x18], 0x1
          // 0x4371dd: jmp 0x43722b
        } else {
          // 0x4371df..0x4371e8: push 0x0; push 0x4; push 0xf; mov ecx, [ebx+0x8]; call sub_43aef0 (ret 4: pops only the
          // 0xf). The dwords 4 and 0 stay on the stack and are the stack args of [edx] (_abi.md §8 0x4371f3).
          const esi = this.field_0x8.getCategoryList(0xf); // 0x4371ed: mov esi, eax
          const edi = esi.seek(4, 0);     // 0x4371ef..0x4371f5: mov ecx, esi; mov edx, [esi]; call [edx]; mov edi, eax
          if (edi) {                          // 0x4371f7..0x4371f9: test edi, edi; je 0x43722b
            esi.removeCurrent();             // 0x4371fb..0x4371ff: mov ecx, esi; mov edx, [esi]; call [edx+0xc]; result unused
            // 0x437202..0x43720b: mov ecx, edi; mov edx, [edi]; call [edx+0x58]; test eax, eax; je 0x43722b
            if (edi.canBeDeleted() !== 0) {
              crtOperatorDelete(edi);                // 0x43720d..0x437213: push edi; call sub_46af0c (operator delete); add esp, 0x4
            }
          }
          // 0x437216: jmp 0x43722b
        }
      } else if (eax_0 === 1) {               // 0x43701b..0x43701e: cmp eax, 0x1; je 0x437218
        this.field_0x8.receiveRelayedCommand();            // 0x437218..0x43721b: mov ecx, [ebx+0x8]; call sub_43b354; result unused
        var_18 = this.field_0x8.isGameOver();   // 0x437220..0x437228: mov ecx, [ebx+0x8]; call sub_43b340; mov [ebp-0x18], eax
      }
      // 0x437024: jmp 0x43722b (other codes)
      return var_18;                          // 0x43722b: mov eax, [ebp-0x18]; ret 0x4 (0x437234)
    }

    // Port of sub_437250 — PseudoC-result/sub_437250.c; ghidra fcn.00437250.c (absent); disasm 0x437250
    // vtable slot +0x00 (GetKind). ecx unread (Q1: vtable-slot targets take ecx); plain ret @0x437259.
    getKind(): any {
      return 8;                               // 0x437253: mov eax, 0x8
    }

    // Port of sub_436f80 — PseudoC-result/sub_436f80.c; ghidra fcn.00436f80.c; disasm 0x436f80
    // ctor. __thiscall: ecx = this (0x436f84: mov ebx, ecx), s0 = CWorld* (ret 4 @0x436fa4). Returns this.
    /** Constructor (CGameObject_Kind8). */
    initGameObjectKind8(s0: any): any {
      this.initGameObjectDefault();                        // 0x436f86..0x436f88: mov ecx, ebx; call sub_404bc0 (CGameObject base ctor)
      setClass(this, CGameObject_Kind8);                 // 0x436f8d: mov dword ptr [ebx], 0x488cbc
      this.field_0x8 = s0;                     // 0x436f93..0x436f96: mov eax, [ebp+0x8]; mov [ebx+0x8], eax
      this.field_0x10 = 0;                     // 0x436f99: mov dword ptr [ebx+0x10], 0x0
      return this;                             // 0x436fa0: mov eax, ebx
    }
}
