// CControl_Id02Ex — vtable 0x47613c, base CControl_Id02 0x4760d0, size 0x80 (create player, extended)
// (ControlsCommands.md §2.5). Own fields: +0x78 int32 flag, +0x7c int16, +0x7e int16.
// Read/Write/type-id slots are inherited from CControl_Id02 (sub_4042f5 / sub_4042c6 / sub_404091).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CControl_Id02, setClass } from "./classes.ts";
import { crtOperatorNew } from "./crt.js";
import { isNetPlayerStatusNegative } from "./free_407e51.js";
// </imports>

// vtable 0x47613c
export class CControl_Id02Ex extends CControl_Id02 {
    // Port of sub_4043d0 — PseudoC-result/sub_4043d0.c; ghidra fcn.004043d0.c (absent); disasm 0x4043d0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x40457d). s0 is never read.
    // [ebp-0xc] = &this->field_0x8 (0x4043df..0x4043e2) and [ebp-4] = &this->field_0x8 (0x4044b4..0x4044b7):
    // the world pointer is re-read through them at every use.
    onTimerEvent(eventCode: any): any {
      // [ebp-0x18]: dword local, written by sub_43bdb7 only on its success path (`mov [edx], ecx` @0x43be73)
      const var_18 = localRef(0);
      // 0x4043db..0x4043e7: lea ecx,[ebp-0x18]; push ecx; ecx = world; call sub_43bdb7 (ret 4)
      if (!this.field_0x8.pickFreeStartPosition(var_18)) {   // 0x4043ec..0x4043ee: test eax, eax; je 0x404572
        return 1;                             // 0x404572..0x40457d: mov eax, 1; ret 4
      }
      const ax_1 = this.field_0x8.getLocalPlayerNumber();   // 0x4043f4..0x4043f9: ecx = world; call sub_404c00 (returns ax)
      // esi is first written at 0x404435 / 0x4045af / 0x4045ed. A byte field_0x12 that is neither 0 nor 1 (which would
      // leave the caller's esi) cannot occur: vtable 0x47613c is stored only by this class's ctor sub_404390 (0x4043a6,
      // the image's only reference to it), whose only callers 0x467311 / 0x467350 (sub_4670a5) pass kind 0 (0x46730b)
      // or 1 (0x46734a), stored at 0x404376 by sub_404352. Each instance goes straight to sub_43b297 (0x467364), which
      // runs slot +0x20 (sub_4028c0: +0x8 only), +0x60 (sub_4055e7: empty), +0x64 (sub_403440: returns 1) and then this
      // slot (0x43b2f5), so field_0x12 still holds the ctor value here. The 0 below is never observed.
      let esi: any = 0;
      // 0x4043fe..0x404402: cmp ax, word [ebx+0x10]; je 0x404580 (16-bit equality)
      if ((ax_1 & 0xffff) !== (this.field_0x10 & 0xffff)) {
        let edi: any = crtOperatorNew(0x1d4);          // 0x404408..0x404415: push 0x1d4; call operator new; add esp, 4
        if (edi) {                            // 0x404417..0x404419: test edi, edi; je 0x404435
          zeroInit(edi, 'CPlayer');           // decision X2: new memory is zero-filled (ctor sub_4305a0, vtable 0x488858)
          // 0x40441b: push dword [ebx+0x10] (int16 widened push; sub_4305a0 reads `word [ebp+0x10]` @0x430678)
          const s2 = this.field_0x10;
          const s1 = this.field_0x8;          // 0x40441e..0x404423: edx = world; push edx
          const s0 = s1.getStartingMoney();          // 0x404424..0x404426: ecx = edx; call sub_404c20 (plain `ret`: no slot); 0x40442b: push eax
          edi = edi.initPlayer(s0, s1, s2);  // 0x40442c..0x404433: ecx = edi; call sub_4305a0 (ret 0xc); edi = eax
        }
        esi = edi;                            // 0x404435: mov esi, edi
        this.field_0x8.registerObject(esi);      // 0x404437..0x40443f: push esi; ecx = world; call sub_43a990 (ret 4)
      } else {
        // 0x404580
        if (this.field_0x12 === 0) {          // 0x404580..0x404584: cmp byte [ebx+0x12], 0; jne 0x4045be
          let edi: any = crtOperatorNew(0x1d4);        // 0x404586..0x404593: push 0x1d4; call operator new; add esp, 4
          if (edi) {                          // 0x404595..0x404597: test edi, edi; je 0x4045af
            zeroInit(edi, 'CLocalPlayer');    // decision X2 (ctor sub_4383e0, vtable 0x488f5c)
            const s2 = this.field_0x10;       // 0x404599: push dword [ebx+0x10] (int16 widened push, forwarded to sub_4305a0)
            const s1 = this.field_0x8;        // 0x40459c..0x40459f: ecx = [ebx+8]; push ecx
            const s0 = s1.getStartingMoney();        // 0x4045a0: call sub_404c20; 0x4045a5: push eax
            edi = edi.initLocalPlayer(s0, s1, s2);   // 0x4045a6..0x4045ad: ecx = edi; call sub_4383e0 (ret 0xc); edi = eax
          }
          esi = edi;                          // 0x4045af: mov esi, edi
          this.field_0x8.registerObject(esi);    // 0x4045b1..0x4045b7: push esi; ecx = [ebx+8]; call sub_43a990
          // 0x4045bc: jmp 0x4045fa
        } else if (this.field_0x12 === 1) {   // 0x4045be..0x4045c2: cmp byte [ebx+0x12], 1; jne 0x4045fa
          let edi: any = crtOperatorNew(0x244);        // 0x4045c4..0x4045d1: push 0x244; call operator new; add esp, 4
          if (edi) {                          // 0x4045d3..0x4045d5: test edi, edi; je 0x4045ed
            zeroInit(edi, 'CAIPlayer');       // decision X2 (ctor sub_461510, vtable 0x4911bc)
            const s2 = this.field_0x10;       // 0x4045d7: push dword [ebx+0x10] (int16 widened push, forwarded to sub_4305a0)
            const s1 = this.field_0x8;        // 0x4045da..0x4045dd: ecx = [ebx+8]; push ecx
            const s0 = s1.getStartingMoney();        // 0x4045de: call sub_404c20; 0x4045e3: push eax
            edi = edi.initAIPlayer(s0, s1, s2);   // 0x4045e4..0x4045eb: ecx = edi; call sub_461510 (ret 0xc); edi = eax
          }
          esi = edi;                          // 0x4045ed: mov esi, edi
          this.field_0x8.registerObject(esi);    // 0x4045ef..0x4045f5: push esi; ecx = [ebx+8]; call sub_43a990
        }
        // 0x4045fa
        if (!this.field_0x8.getLocalPlayer()) {    // 0x4045fa..0x404604: ecx = [ebx+8]; call sub_43c184; test eax; jne 0x404444
          if (this.field_0x12 === 0) {        // 0x40460a..0x40460e: cmp byte [ebx+0x12], 0; jne 0x404444
            this.field_0x8.setLocalPlayer(esi);  // 0x404614..0x404618: push esi; ecx = [ebx+8]; call sub_404c40 (ret 4)
          }
        }
        // 0x40461d: jmp 0x404444
      }
      // 0x404444..0x40444c: push dword [ebx+0x10] (int16 widened push; sub_408ca0 -> sub_41ad91 -> sub_444a21
      //                     reads `word [ebp+8]` @0x444a29); call sub_408ca0 (cdecl); add esp, 4
      const eax_1 = isNetPlayerStatusNegative(this.field_0x10);
      if ((eax_1 & 0xffff) !== 0) {           // 0x40444f..0x404452: test ax, ax; je 0x40445d
        this.field_0x8.schedulePlayerTimeoutCommand(esi);      // 0x404454..0x404458: push esi; ecx = [ebx+8]; call sub_43b626 (ret 4)
      }
      esi.setName(this.field_0x13); // 0x40445d..0x404465: lea ecx,[ebx+0x13]; push ecx; ecx = esi; call [vt+0x78]
      // 0x404468..0x40446f: push dword [ebx+0x7e] (int16 widened push reading 2 bytes past the 0x80-byte object;
      //                     slot +0x94 = sub_432c20 reads only `word [ebp+8]` @0x432c27); ecx = esi; call [vt+0x94]
      esi.setEpisodeId(this.field_0x7e);
      const cx = this.field_0x7c;             // 0x404475: mov cx, word [ebx+0x7c]
      if (cx > 0) {                           // 0x404479..0x40447c: test cx, cx; jle 0x404489 (signed)
        // 0x40447e..0x404483: push ecx (low word = field_0x7c, high word = high half of esi from 0x40446b);
        //                     ecx = esi; call [vt+0x160]. CAIPlayer sub_4626b5 reads only `word [ebp+8]` (0x4626bb).
        // UNVERIFIED: the CPlayer (0x488858) and CLocalPlayer (0x488f5c) vtables have 72 slots (last +0x11c), so slot
        // +0x160 lies past them: the image dwords there are 0x217 (0x4889b8) and 0xf0f2e0e5 (0x4890bc), not code, so the
        // original faults on this call. JS faults too (vtable[0x160] is undefined). CLocalPlayer never gets here:
        // field_0x7c and field_0x12 come from the same .epi word ([ebp-0x27e]: 0x4672d3 selects kind 0 iff it is 0), so
        // cx > 0 implies field_0x12 == 1. CPlayer gets here only if world +0x18a != field_0x10 (always 1: push 1 @0x46730d /
        // 0x46734c) for an .epi PLAYER line with a positive second number; whether that occurs depends on +0x18a at
        // load time (0x43a771 / 0x43a77c / 0x43b5c9), i.e. on the network role.
        esi.applyDifficulty(cx);
      }
      if (this.field_0x78 !== 0) {            // 0x404489..0x40448d: cmp dword [ebx+0x78], 0; je 0x404543
        let edi: any = crtOperatorNew(0x50);           // 0x404493..0x40449d: push 0x50; call operator new; add esp, 4
        if (edi) {                            // 0x40449f..0x4044a1: test edi, edi; je 0x4044b3
          zeroInit(edi, 'CHotelHQ');          // decision X2 (ctor sub_415090, vtable 0x477644)
          // 0x4044a3..0x4044ac: push esi; push dword [ebp-0x18]; push dword [ebx+8]; ecx = edi; call sub_415090 (ret 0xc)
          edi = edi.initHotelHQ(this.field_0x8, var_18.get(), esi);   // 0x4044b1: edi = eax
        }
        this.field_0x8.registerObject(edi);      // 0x4044b3..0x4044bc: push edi; ecx = world ([ebp-4]); call sub_43a990
        let var_14: any = crtOperatorNew(0xfc);        // 0x4044c1..0x4044d0: push 0xfc; call operator new; [ebp-0x14] = eax
        if (var_14) {                         // 0x4044ce/0x4044d3: test eax, eax; je 0x4044f4
          zeroInit(var_14, 'CCharacter');     // decision X2 (ctor sub_42a150, vtable 0x485320)
          // 0x4044d5..0x4044de: push esi; push 0; push edi; ecx = world; call sub_43b955 (ret 4 @0x43ba0e: consumes
          //                     only edi; esi and 0 stay on the stack as sub_42a150's 3rd/4th slots)
          const eax_3 = this.field_0x8.findFreeRoadCellNearObject(edi);
          // 0x4044e3..0x4044ec: push eax; push world; ecx = [ebp-0x14]; call sub_42a150 (ret 0x10)
          var_14 = var_14.initCharacter(this.field_0x8, eax_3, 0, esi);   // 0x4044f1: [ebp-0x14] = eax
        }
        this.field_0x8.registerObject(var_14);   // 0x4044f4..0x4044fc: push [ebp-0x14]; ecx = world; call sub_43a990
        let var_10: any = crtOperatorNew(0xfc);        // 0x404501..0x404510: push 0xfc; call operator new; [ebp-0x10] = eax
        if (var_10) {                         // 0x40450e/0x404513: test eax, eax; je 0x404534
          zeroInit(var_10, 'CCharacter');     // decision X2 (ctor sub_42a150)
          // 0x404515..0x40451e: push esi; push 1; push edi; ecx = world; call sub_43b955 (ret 4: consumes only edi)
          const eax_4 = this.field_0x8.findFreeRoadCellNearObject(edi);
          // 0x404523..0x40452c: push eax; push world; ecx = [ebp-0x10]; call sub_42a150 (ret 0x10)
          var_10 = var_10.initCharacter(this.field_0x8, eax_4, 1, esi);   // 0x404531: [ebp-0x10] = eax
        }
        this.field_0x8.registerObject(var_10);   // 0x404534..0x40453c: push [ebp-0x10]; ecx = world; call sub_43a990
        // 0x404541: jmp 0x404572
      } else {
        esi.setBribePanelEnabled(0);             // 0x404543..0x404549: push 0; ecx = esi; call [vt+0x9c]
        let edi: any = crtOperatorNew(0x8);            // 0x40454f..0x404559: push 8; call operator new; add esp, 4
        if (edi) {                            // 0x40455b..0x40455d: test edi, edi; je 0x404569
          zeroInit(edi, 'CNetMsg_491400');    // decision X2 (ctor sub_463ee0, vtable 0x491400)
          edi = edi.initNetMsg491400(esi);         // 0x40455f..0x404567: push esi; ecx = edi; call sub_463ee0 (ret 4); edi = eax
        }
        this.field_0x8.addVictoryCondition(edi);      // 0x404569..0x40456d: push edi; ecx = [ebx+8]; call sub_43c198 (ret 4)
      }
      return 1;                               // 0x404572..0x40457d: mov eax, 1; ret 4
    }

    // Port of sub_404c60 — PseudoC-result/sub_404c60.c; ghidra fcn.00404c60.c (absent); disasm 0x404c60
    // vtable slot +0x6c; fastcall (ecx = this), plain `ret` (0x404c71). Returns ax only (word [this+0x7e]);
    // the upper 16 bits of eax are the upper half of `this` (0x404c67: eax = this).
    /** Returns the episode-file player id (+0x7e) assigned to the created player. */
    getEpisodePlayerId(): any {
      return this.field_0x7e;                 // 0x404c6a: mov ax, word [eax+0x7e]
    }

    // Port of sub_404390 — PseudoC-result/sub_404390.c; ghidra fcn.00404390.c; disasm 0x404390
    // ctor: thiscall (this, id, kind, name, a5, a6, a7), ret 0x18 (0x4043c6).
    /** Constructor (CControl_Id02Ex). */
    initControlId02Ex(id: any, kind: any, name: any, a5: any, a6: any, a7: any): any {
      // 0x404396..0x4043a1: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_404352 (ret 0xc)
      this.initControlId02(id, kind, name);
      setClass(this, CControl_Id02Ex);                // 0x4043a6: mov dword [ebx], 0x47613c
      this.field_0x78 = a5 | 0;             // 0x4043ac..0x4043af: eax = [ebp+0x14]; mov dword [ebx+0x78], eax
      this.field_0x7c = (a6 << 16) >> 16;   // 0x4043b2..0x4043b6: ax = word [ebp+0x18]; mov word [ebx+0x7c], ax
      this.field_0x7e = (a7 << 16) >> 16;   // 0x4043ba..0x4043be: ax = word [ebp+0x1c]; mov word [ebx+0x7e], ax
      return this;                            // 0x4043c2: mov eax, ebx
    }

    vt6c(...args: any[]): any { return (this as any).getEpisodePlayerId(...args); }   // call sites not yet resolved
}
