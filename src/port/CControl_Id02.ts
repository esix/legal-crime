// CControl_Id02 — vtable 0x4760d0, base CControl 0x475ec4, size 0x78, factory id 2 (create player)
// (ControlsCommands.md §2.4). Fields: +0x10 int16 player id, +0x12 int8 player kind,
// +0x13 char[0x65] player name (Int8Array(101), NUL-terminated).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { localRef, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { strcpy, crtOperatorNew } from "./crt.js";
import { isNetPlayerStatusNegative } from "./free_407e51.js";
// </imports>

// vtable 0x4760d0
export class CControl_Id02 extends CControl {
    // Port of sub_404091 — PseudoC-result/sub_404091.c; ghidra fcn.00404091.c (absent); disasm 0x404091
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs. Returns al only.
    getFactoryId(): any {
      return 0x2;                             // 0x404094: mov al, 0x2
    }

    // Port of sub_404098 — PseudoC-result/sub_404098.c; ghidra fcn.00404098.c (absent); disasm 0x404098
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x404221). s0 is never read.
    // [ebp-8] = &this->field_0x8 (0x4040a7..0x4040aa) and [ebp-4] = &this->field_0x8 (0x404179..0x40417c):
    // the world pointer is re-read through them at every use.
    onTimerEvent(eventCode: any): any {
      // [ebp-0x14]: dword local, written by sub_43bdb7 only on its success path (`mov [edx], ecx` @0x43be73)
      const var_14 = localRef(0);
      // 0x4040a3..0x4040af: lea ecx,[ebp-0x14]; push ecx; ecx = world; call sub_43bdb7 (ret 4)
      if (!this.world.pickFreeStartPosition(var_14)) {   // 0x4040b4..0x4040b6: test eax, eax; je 0x404216
        return 1;                             // 0x404216..0x404221: mov eax, 1; ret 4
      }
      const ax_1 = this.world.getLocalPlayerNumber();   // 0x4040bc..0x4040c1: ecx = world; call sub_404c00 (returns ax)
      // 0x4040c6: cmp ax, word [ebx+0x10] (16-bit equality)
      const zf = (ax_1 & 0xffff) === (this.createdPlayerId & 0xffff);
      // 0x4040ca..0x4040d3: mov ecx, 1; je +2; mov cl, ch (ecx = 0); [ebp-0x18] = ecx
      const var_18 = zf ? 1 : 0;
      // UNVERIFIED: when the equal branch finds field_0x12 neither 0 nor 1, the original leaves esi = the
      // caller's esi (never written in this function before 0x404118) and uses it below. Ported as 0.
      let esi: any = 0;
      if (!zf) {                              // 0x4040d6: je 0x404224
        let edi: any = crtOperatorNew(0x1d4);          // 0x4040dc..0x4040e9: push 0x1d4; call operator new; add esp, 4
        if (edi) {                            // 0x4040eb..0x4040ed: test edi, edi; je 0x404109
          zeroInit(edi, 'CPlayer');           // decision X2: new memory is zero-filled (ctor sub_4305a0, vtable 0x488858)
          // 0x4040ef: push dword [ebx+0x10] (int16 widened push; sub_4305a0 reads `word [ebp+0x10]` @0x430678)
          const s2 = this.createdPlayerId;
          const s1 = this.world;          // 0x4040f2..0x4040f7: edx = world; push edx
          const s0 = s1.getStartingMoney();          // 0x4040f8..0x4040fa: ecx = edx; call sub_404c20 (plain `ret`: no slot); 0x4040ff: push eax
          edi = edi.initPlayer(s0, s1, s2);  // 0x404100..0x404107: ecx = edi; call sub_4305a0 (ret 0xc); edi = eax
        }
        esi = edi;                            // 0x404109: mov esi, edi
        this.world.registerObject(esi);      // 0x40410b..0x404113: push esi; ecx = world; call sub_43a990 (ret 4)
      } else {
        // 0x404224
        if (this.createdPlayerKind === 0) {          // 0x404224..0x404228: cmp byte [ebx+0x12], 0; jne 0x404262
          let edi: any = crtOperatorNew(0x1d4);        // 0x40422a..0x404237: push 0x1d4; call operator new; add esp, 4
          if (edi) {                          // 0x404239..0x40423b: test edi, edi; je 0x404253
            zeroInit(edi, 'CLocalPlayer');    // decision X2 (ctor sub_4383e0, vtable 0x488f5c)
            const s2 = this.createdPlayerId;       // 0x40423d: push dword [ebx+0x10] (int16 widened push, forwarded to sub_4305a0)
            const s1 = this.world;        // 0x404240..0x404243: ecx = [ebx+8]; push ecx
            const s0 = s1.getStartingMoney();        // 0x404244: call sub_404c20; 0x404249: push eax
            edi = edi.initLocalPlayer(s0, s1, s2);   // 0x40424a..0x404251: ecx = edi; call sub_4383e0 (ret 0xc); edi = eax
          }
          esi = edi;                          // 0x404253: mov esi, edi
          this.world.registerObject(esi);    // 0x404255..0x40425b: push esi; ecx = [ebx+8]; call sub_43a990
          // 0x404260: jmp 0x40429e
        } else if (this.createdPlayerKind === 1) {   // 0x404262..0x404266: cmp byte [ebx+0x12], 1; jne 0x40429e
          let edi: any = crtOperatorNew(0x244);        // 0x404268..0x404275: push 0x244; call operator new; add esp, 4
          if (edi) {                          // 0x404277..0x404279: test edi, edi; je 0x404291
            zeroInit(edi, 'CAIPlayer');       // decision X2 (ctor sub_461510, vtable 0x4911bc)
            const s2 = this.createdPlayerId;       // 0x40427b: push dword [ebx+0x10] (int16 widened push, forwarded to sub_4305a0)
            const s1 = this.world;        // 0x40427e..0x404281: ecx = [ebx+8]; push ecx
            const s0 = s1.getStartingMoney();        // 0x404282: call sub_404c20; 0x404287: push eax
            edi = edi.initAIPlayer(s0, s1, s2);   // 0x404288..0x40428f: ecx = edi; call sub_461510 (ret 0xc); edi = eax
          }
          esi = edi;                          // 0x404291: mov esi, edi
          this.world.registerObject(esi);    // 0x404293..0x404299: push esi; ecx = [ebx+8]; call sub_43a990
        }
        // 0x40429e
        if (!this.world.getLocalPlayer()) {    // 0x40429e..0x4042a8: ecx = [ebx+8]; call sub_43c184; test eax; jne 0x404118
          if (this.createdPlayerKind === 0) {        // 0x4042ae..0x4042b2: cmp byte [ebx+0x12], 0; jne 0x404118
            this.world.setLocalPlayer(esi);  // 0x4042b8..0x4042bc: push esi; ecx = [ebx+8]; call sub_404c40 (ret 4)
          }
        }
        // 0x4042c1: jmp 0x404118
      }
      // 0x404118..0x404120: push dword [ebx+0x10] (int16 widened push; sub_408ca0 -> sub_41ad91 -> sub_444a21
      //                     reads `word [ebp+8]` @0x444a29); call sub_408ca0 (cdecl); add esp, 4
      const eax_1 = isNetPlayerStatusNegative(this.createdPlayerId);
      if ((eax_1 & 0xffff) !== 0) {           // 0x404123..0x404126: test ax, ax; je 0x404131
        this.world.schedulePlayerTimeoutCommand(esi);      // 0x404128..0x40412c: push esi; ecx = [ebx+8]; call sub_43b626 (ret 4)
      }
      if (this.createdPlayerKind === 0) {            // 0x404131..0x404135: cmp byte [ebx+0x12], 0; jne 0x404144
        esi.setName(this.createdPlayerName);   // 0x404137..0x40413f: lea ecx,[ebx+0x13]; push ecx; ecx = esi; call [vt+0x78]
        // 0x404142: jmp 0x404158
      } else {
        const eax_2 = this.world.pickUniqueRandomName(6, 0);   // 0x404144..0x40414b: push 0; push 6; ecx = [ebx+8]; call sub_43b000 (ret 8)
        esi.setName(eax_2);         // 0x404150..0x404155: push eax; ecx = esi; call [vt+0x78]
      }
      let edi: any = crtOperatorNew(0x50);             // 0x404158..0x404162: push 0x50; call operator new; add esp, 4
      if (edi) {                              // 0x404164..0x404166: test edi, edi; je 0x404178
        zeroInit(edi, 'CHotelHQ');            // decision X2 (ctor sub_415090, vtable 0x477644)
        // 0x404168..0x404171: push esi; push dword [ebp-0x14]; push dword [ebx+8]; ecx = edi; call sub_415090 (ret 0xc)
        edi = edi.initHotelHQ(this.world, var_14.get(), esi);   // 0x404176: edi = eax
      }
      this.world.registerObject(edi);        // 0x404178..0x404181: push edi; ecx = world ([ebp-4]); call sub_43a990
      let var_10: any = crtOperatorNew(0xfc);          // 0x404186..0x404195: push 0xfc; call operator new; [ebp-0x10] = eax
      if (var_10) {                           // 0x404193/0x404198: test eax, eax; je 0x4041b9
        zeroInit(var_10, 'CCharacter');       // decision X2 (ctor sub_42a150, vtable 0x485320)
        // 0x40419a..0x4041a3: push esi; push 0; push edi; ecx = world; call sub_43b955 (ret 4 @0x43ba0e: consumes
        //                     only edi; esi and 0 stay on the stack as sub_42a150's 3rd/4th slots)
        const eax_3 = this.world.findFreeRoadCellNearObject(edi);
        // 0x4041a8..0x4041b1: push eax; push dword [world ptr] (world); ecx = [ebp-0x10]; call sub_42a150 (ret 0x10)
        var_10 = var_10.initCharacter(this.world, eax_3, 0, esi);   // 0x4041b6: [ebp-0x10] = eax
      }
      this.world.registerObject(var_10);     // 0x4041b9..0x4041c1: push [ebp-0x10]; ecx = world; call sub_43a990
      let var_c: any = crtOperatorNew(0xfc);           // 0x4041c6..0x4041d5: push 0xfc; call operator new; [ebp-0xc] = eax
      if (var_c) {                            // 0x4041d3/0x4041d8: test eax, eax; je 0x4041f9
        zeroInit(var_c, 'CCharacter');        // decision X2 (ctor sub_42a150)
        // 0x4041da..0x4041e3: push esi; push 1; push edi; ecx = world; call sub_43b955 (ret 4: consumes only edi)
        const eax_4 = this.world.findFreeRoadCellNearObject(edi);
        // 0x4041e8..0x4041f1: push eax; push world; ecx = [ebp-0xc]; call sub_42a150 (ret 0x10)
        var_c = var_c.initCharacter(this.world, eax_4, 1, esi);     // 0x4041f6: [ebp-0xc] = eax
      }
      this.world.registerObject(var_c);      // 0x4041f9..0x404201: push [ebp-0xc]; ecx = world; call sub_43a990
      if (var_18 !== 0) {                     // 0x404206..0x40420a: cmp dword [ebp-0x18], 0; je 0x404216
        this.world.markEpisodeLoaded();           // 0x40420c..0x404211: ecx = world; call sub_43b1d8
      }
      return 1;                               // 0x404216..0x404221: mov eax, 1; ret 4
    }

    // Port of sub_4042c6 — PseudoC-result/sub_4042c6.c; ghidra fcn.004042c6.c (absent); disasm 0x4042c6
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4042f2).
    writeToStream(stream: any): any {
      // 0x4042d0..0x4042d7: push dword [esi+0x10] (int16 widened push; stream +0x0c reads `movsx word [ebp+8]`
      //                     @0x405457); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.createdPlayerId);
      // 0x4042da..0x4042e1: push dword [esi+0x12] (int8 widened push; stream +0x08 reads `movsx byte [ebp+8]`
      //                     @0x405407); ecx = ebx; call [vt+8]
      stream.writeInt8(this.createdPlayerKind);
      // 0x4042e4..0x4042ec: lea ecx,[esi+0x13]; push ecx; ecx = ebx; call [vt+4] (string)
      return stream.writeString(this.createdPlayerName);   // eax = its result at 0x4042f2
    }

    // Port of sub_4042f5 — PseudoC-result/sub_4042f5.c; ghidra fcn.004042f5.c (absent); disasm 0x4042f5
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x404323).
    readFromStream(stream: any): any {
      // 0x4042ff..0x404307: lea ecx,[esi+0x10]; push ecx; ecx = ebx; call [vt+0x10] (int16* out-param)
      stream.readInt16(ref(this, 'field_0x10'));
      // 0x40430a..0x404312: lea ecx,[esi+0x12]; push ecx; ecx = ebx; call [vt+0x18] (int8* out-param)
      stream.readInt8(ref(this, 'field_0x12'));
      // 0x404315..0x40431d: lea ecx,[esi+0x13]; push ecx; ecx = ebx; call [vt+0xc] (string into char[0x65])
      return stream.readString(this.createdPlayerName);   // eax = its result at 0x404323
    }

    // Port of sub_404326 — PseudoC-result/sub_404326.c; ghidra fcn.00404326.c; disasm 0x404326
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x404351).
    /** Default constructor (CControl_Id02). */
    initControlId02Default(): any {
      this.initFactoryObject();                       // 0x40432c..0x40432e: ecx = ebx; CFactoryObject ctor
      setClass(this, CControl);                // 0x404333: mov dword [ebx], 0x475ec4 (CControl, inlined)
      setClass(this, CControl_Id02);                // 0x404339: mov dword [ebx], 0x4760d0
      this.createdPlayerId = 0;                    // 0x40433f: mov word [ebx+0x10], 0
      const al = 0;                           // 0x404345: xor eax, eax
      this.createdPlayerKind = al;                   // 0x404347: mov byte [ebx+0x12], al
      this.createdPlayerName[0] = al;                // 0x40434a: mov byte [ebx+0x13], al
      return this;                            // 0x40434d: mov eax, ebx
    }

    // Port of sub_404352 — PseudoC-result/sub_404352.c; ghidra fcn.00404352.c; disasm 0x404352
    // ctor: thiscall (this, id, kind, name), ret 0xc (0x40438c).
    /** Constructor (CControl_Id02). */
    initControlId02(id: any, kind: any, name: any): any {
      this.initFactoryObject();                       // 0x404358..0x40435a: ecx = ebx; CFactoryObject ctor
      setClass(this, CControl);                // 0x40435f: mov dword [ebx], 0x475ec4 (CControl, inlined)
      setClass(this, CControl_Id02);                // 0x404365: mov dword [ebx], 0x4760d0
      this.createdPlayerId = (id << 16) >> 16;   // 0x40436b..0x40436f: ax = word [ebp+8]; mov word [ebx+0x10], ax
      this.createdPlayerKind = (kind << 24) >> 24;   // 0x404373..0x404376: al = byte [ebp+0xc]; mov byte [ebx+0x12], al
      // 0x404379..0x404385: push [ebp+0x10]; lea eax,[ebx+0x13]; push eax; call sub_469210 (strcpy, cdecl); add esp, 8
      // UNVERIFIED: original can overflow field_0x13 (char[0x65]) here (X8, strcpy with no length limit).
      strcpy(this.createdPlayerName, name);
      return this;                            // 0x404388: mov eax, ebx
    }
}

