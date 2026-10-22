// CMsgLog.js — 16-byte message-log wrapper embedded at C43c7f0+0x68 and C4094b0+0x914.
// Layout: docs/specs/structs/_layouts.json "CMsgLog" (CList at +0x0); spec UIObjectsSmall.md §19.1;
// decision X5 (CList held as field_0x0). The CList sits at offset 0, so every `ecx = this` handed
// to a CList routine (sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670, sub_414d80)
// is arg1.field_0x0.
// Items are CRefItem_48d48c (new(0x114) + ctor sub_43c4b0): +0x8 char[0x100] text,
// +0x108 creation tick, +0x10c dword, +0x110 dword (Network.md:1156).
// CList iteration modes for sub_41f3c2: 4 = first, 5 = next; sub_41f3e0 mode 8 = append.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { cbyte, lo16s, lo16u } from "../runtime/mem.js";
import { CRefItem_48d48c } from "./classes.ts";
import { readTickCount } from "./free_407e51.js";
// </imports>

// CMsgLog has no vtable; its member functions are methods of this class (create one with new CMsgLog()).
export class CMsgLog {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_43c505 — PseudoC-result/sub_43c505.c; ghidra fcn.0043c505.c; disasm 0x43c505
    // ABI: ecx = this; plain `ret`; returns this (0x43c514: mov eax, [ebp-4]).
    /** Constructs the embedded empty message list; returns this. */
    initMsgLog(): any {
      this.messages.initList();      // 0x43c50c..0x43c50f: mov ecx, [ebp-4]; call 0x41f2b0 (CList ctor)
      return this;                     // 0x43c514: mov eax, [ebp-4]
    }

    // Port of sub_43c520 — PseudoC-result/sub_43c520.c; ghidra fcn.0043c520.c; disasm 0x43c520
    // ABI: ecx = this; plain `ret`. Removes and deletes every item, then clears the list.
    /** Removes and deletes every message, then resets the list. */
    clearMessages(): any {
      let ebx: any = this.messages.navigate(4); // 0x43c527..0x43c52b: push 4; mov ecx, esi; call 0x41f3c2
      if (ebx !== 0) {                  // 0x43c532: test ebx, ebx; je 0x43c558
        do {
          this.messages.removeCurrent();    // 0x43c536..0x43c538: mov ecx, esi; call 0x41f670
          if (ebx !== 0) {              // 0x43c53d: test ebx, ebx; je 0x43c549
            ebx.destroy(1);    // 0x43c541..0x43c547: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = this.messages.navigate(4); // 0x43c549..0x43c54d: push 4; mov ecx, esi; call 0x41f3c2
        } while (ebx !== 0);            // 0x43c554: test ebx, ebx; jne 0x43c536
      }
      return this.messages.destroyList(); // 0x43c558..0x43c55a: mov ecx, esi; call 0x41f2c7 (eax = its result)
    }

    // Port of sub_43c563 — PseudoC-result/sub_43c563.c; ghidra fcn.0043c563.c; disasm 0x43c563
    // ABI: ecx = this; s0 = text (char*); s1 = packed dword (forwarded to the item ctor, which stores its
    // two words at +0x10c/+0x10e); s2 = dword (item +0x110); ret 0xc.
    // Returns 0 (ok / empty text), 1 (allocation failed), 2 (append failed).
    /** Appends a non-empty message, trimming to 20 entries; returns 0 ok, 1 alloc fail, 2 append fail. */
    addMessage(text: any, location: any, kind: any): any {
      if (text === 0) {                 // 0x43c56a: cmp dword [ebp+8], 0; je 0x43c613
        return 0;                       // 0x43c613: xor eax, eax
      }
      // arg2 is an image VA or a byte view: read through cbyte (§12b)
      if (cbyte(text, 0) === 0) {       // 0x43c574..0x43c577: mov eax, [ebp+8]; cmp byte [eax], 0; je 0x43c613
        return 0;                       // 0x43c613: xor eax, eax
      }
      let ebx: any = new CRefItem_48d48c();      // 0x43c580..0x43c585: push 0x114; call 0x46a378 (operator new)
      if (ebx) {                        // 0x43c58f: test ebx, ebx; je 0x43c5a5
        ebx = ebx.initRefItem48d48c(text, location, kind); // 0x43c593..0x43c59e: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; mov ecx, ebx; call 0x43c4b0
      }
      if (!ebx) {                       // 0x43c5a5: test ebx, ebx; jne 0x43c5b4
        return 1;                       // 0x43c5a9: mov eax, 1
      }
      // 0x43c5b4..0x43c5b9: push ebx; push 8; mov ecx, esi; call 0x41f3e0; 0x43c5be: cmp ax, 1; je 0x43c5db
      if (lo16u(this.messages.insertItem(8, ebx)) !== 1) {
        if (ebx !== 0) {                // 0x43c5c4: test ebx, ebx; je 0x43c5d0
          ebx.destroy(1);      // 0x43c5c8..0x43c5ce: push 1; mov ecx, ebx; call [[ebx]]
        }
        return 2;                       // 0x43c5d0: mov eax, 2
      }
      // 0x43c5db..0x43c5dd: mov ecx, esi; call 0x414d80; 0x43c5e2: cmp ax, 0x14; jle 0x43c613 (signed 16-bit)
      if (lo16s(this.messages.getCount()) > 0x14) {
        do {
          ebx = this.messages.navigate(4); // 0x43c5e8..0x43c5ec: push 4; mov ecx, esi; call 0x41f3c2
          this.messages.removeCurrent();    // 0x43c5f3..0x43c5f5: mov ecx, esi; call 0x41f670
          if (ebx !== 0) {              // 0x43c5fa: test ebx, ebx; je 0x43c606
            ebx.destroy(1);    // 0x43c5fe..0x43c604: push 1; mov ecx, ebx; call [[ebx]]
          }
          // 0x43c606..0x43c608: mov ecx, esi; call 0x414d80; 0x43c60d: cmp ax, 0x14; jg 0x43c5e8 (signed 16-bit)
        } while (lo16s(this.messages.getCount()) > 0x14);
      }
      return 0;                         // 0x43c613: xor eax, eax; 0x43c618: ret 0xc
    }

    // Port of sub_43c688 — PseudoC-result/sub_43c688.c; ghidra fcn.0043c688.c; disasm 0x43c688
    // ABI: ecx = this; s0 = out-param (int32*, a ref per §4); s1 = first flag; ret 0x8.
    // Returns the item's text (sub_43c7b0 = item+8) and writes item+0x110 (sub_43c790) through s0, or 0.
    /** Returns the first/next message text and writes its kind to outKind, or 0 when none. */
    iterateMessages(outKind: any, fromFirst: any): any {
      // 0x43c68f..0x43c691: mov ecx, esi; call 0x414d80; 0x43c696: test ax, ax; je 0x43c6bb
      if (lo16u(this.messages.getCount()) === 0) {
        return 0;                       // 0x43c6bb: xor eax, eax
      }
      let ebx: any;
      if (fromFirst !== 0) {                 // 0x43c69b: cmp dword [ebp+0xc], 0; je 0x43c6ac
        // 0x43c6a1..0x43c6a3: push 4; call 0x41f3c2 — ecx is still esi (sub_414d80 keeps ecx)
        ebx = this.messages.navigate(4);
      } else {
        ebx = this.messages.navigate(5); // 0x43c6ac..0x43c6b0: push 5; mov ecx, esi; call 0x41f3c2
      }
      if (ebx === 0) {                  // 0x43c6b7: test ebx, ebx; jne 0x43c6c3
        return 0;                       // 0x43c6bb: xor eax, eax
      }
      outKind.set(ebx.getMessageKind());        // 0x43c6c3..0x43c6cd: mov ecx, ebx; call 0x43c790; mov ecx, [ebp+8]; mov [ecx], eax
      return ebx.getMessageText();           // 0x43c6cf..0x43c6d1: mov ecx, ebx; call 0x43c7b0
    }

    // Port of sub_43c6e0 — PseudoC-result/sub_43c6e0.c; ghidra fcn.0043c6e0.c; disasm 0x43c6e0
    // ABI: ecx = this; plain `ret`. Drops leading items whose tick (sub_43c7d0 = item+0x108) + 0x3a98
    // (15000 ms) is below the current tick (sub_408b87).
    /** Drops leading messages older than 15 seconds. */
    expireOldMessages(): any {
      const edi = readTickCount();         // 0x43c6e8..0x43c6ed: call 0x408b87; mov edi, eax
      let eax: any = this.messages.navigate(4); // 0x43c6ef..0x43c6f3: push 4; mov ecx, esi; call 0x41f3c2
      let ebx: any = eax;                    // 0x43c6f8: mov ebx, eax
      if (ebx !== 0) {                  // 0x43c6fa: test ebx, ebx; je 0x43c730
        do {
          eax = (ebx.getCreationTick() + 0x3a98) | 0; // 0x43c6fe..0x43c705: mov ecx, ebx; call 0x43c7d0; add eax, 0x3a98
          if (eax >= (edi | 0)) break;  // 0x43c70a: cmp eax, edi; jge 0x43c730 (signed 32-bit)
          this.messages.removeCurrent();    // 0x43c70e..0x43c710: mov ecx, esi; call 0x41f670
          if (ebx !== 0) {              // 0x43c715: test ebx, ebx; je 0x43c721
            ebx.destroy(1);    // 0x43c719..0x43c71f: push 1; mov ecx, ebx; call [[ebx]]
          }
          eax = this.messages.navigate(4); // 0x43c721..0x43c725: push 4; mov ecx, esi; call 0x41f3c2
          ebx = eax;                    // 0x43c72a: mov ebx, eax
        } while (ebx !== 0);            // 0x43c72c: test ebx, ebx; jne 0x43c6fe
      }
      return eax;                       // 0x43c734: ret (eax = last sub_41f3c2 result or tick+0x3a98)
    }

    // Port of sub_43c620 — PseudoC-result/sub_43c620.c; ghidra fcn.0043c620.c; disasm 0x43c620
    // ABI: ecx = this; s0 = n ([ebp+8]); ret 0x4. Returns dword +0x10c of item n (sub_43c770), or -1.
    /** Returns the map cell stored with the index-th message, or -1 if none. */
    getMessageCell(index: any): any {
      // 0x43c629..0x43c632: mov eax, -1; mov word [ebp-4], ax; mov word [ebp-2], ax -> dword [ebp-4] = -1
      let var_4: any = -1;
      // 0x43c636..0x43c638: mov ecx, edi; call 0x414d80; 0x43c63d: cwde; 0x43c63e: cmp eax, [ebp+8]; jle 0x43c665 (signed)
      if (lo16s(this.messages.getCount()) > index) {
        let esi: any = 0;                    // 0x43c643: xor esi, esi
        // 0x43c645..0x43c647: push 4; call 0x41f3c2 — ecx is still edi (sub_414d80 keeps ecx)
        let ebx: any = this.messages.navigate(4);
        if (index > esi && ebx !== 0) {  // 0x43c64e: cmp [ebp+8], esi; jle 0x43c657; 0x43c653: test ebx, ebx; jne 0x43c671
          do {
            ebx = this.messages.navigate(5); // 0x43c671..0x43c675: push 5; mov ecx, edi; call 0x41f3c2
            esi = (esi + 1) | 0;        // 0x43c67c: inc esi
            if (esi >= index) break;     // 0x43c67d: cmp esi, [ebp+8]; jge 0x43c657 (signed)
          } while (ebx !== 0);          // 0x43c682: test ebx, ebx; jne 0x43c671; 0x43c686: jmp 0x43c657
        }

        // 0x43c657
        if (ebx !== 0) {                // 0x43c657: test ebx, ebx; je 0x43c665
          var_4 = ebx.getMessageLocation() | 0;  // 0x43c65b..0x43c662: mov ecx, ebx; call 0x43c770; mov [ebp-4], eax
        }
      }
      return var_4;                     // 0x43c665: mov eax, [ebp-4]; 0x43c66e: ret 0x4
    }
}

