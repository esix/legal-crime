// CList — 16-byte embedded struct, no vtable (docs/specs/structs/WorldScheduler.md §I; _layouts.json "CList").
// Fields: field_0x0 head (CListNode), field_0x4 tail, field_0x8 cursor, field_0xc int16 count.
// Op dispatch table 0x478f30 (11 dwords, reko Capone_CRT_XIA_0000.asm l.1507-1509):
//   0, 0, 0, 0x41f300, 0x41f320, 0x41f340, 0x41f391, 0, 0x41f370, 0, 0.
// Insert jump table 0x478f5c (reko l.1510-1514): 0x41f446, 0x41f49b, 0x41f4f9, 0x41f55b, 0x41f46f.
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { i16, ule } from "../runtime/mem.js";
import { strcmp, crtOperatorNew } from "./crt.js";
// </imports>

// CList has no vtable; its member functions are methods of this class. zeroInit(obj, 'CList') gives an object its prototype.
export class CList {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_414d80 — PseudoC-result/sub_414d80.c; ghidra fcn.00414d80.c; disasm 0x414d80
    // Count getter. __thiscall (ecx = this), plain ret.
    /** Returns the 16-bit node count. */
    getCount(): any {
        // 0x414d84..0x414d8a: mov [ebp-4], ecx; mov eax, [ebp-4]; mov ax, word [eax+0xc]
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the observed callers use only ax
        // (cwde / cmp ax / test ax / mov word), so the int16 count is returned.
        return this.field_0xc;
    }

    // Port of sub_41f2b0 — PseudoC-result/sub_41f2b0.c; ghidra fcn.0041f2b0.c; disasm 0x41f2b0
    // CList init. __fastcall (ecx = this), plain ret. Returns this.
    /** Ctor: clears head, tail, cursor and count; returns this. */
    initList(): any {
        // 0x41f2b3..0x41f2b5: mov edx, ecx; xor eax, eax
        this.field_0x0 = 0;                 // 0x41f2b7: mov [edx], eax
        this.field_0x4 = 0;                 // 0x41f2b9: mov [edx+4], eax
        this.field_0x8 = 0;                 // 0x41f2bc: mov [edx+8], eax
        this.field_0xc = 0;                 // 0x41f2bf: mov word [edx+0xc], ax
        return this;                        // 0x41f2c3: mov eax, edx
    }

    // Port of sub_41f2c7 — PseudoC-result/sub_41f2c7.c; ghidra fcn.0041f2c7.c; disasm 0x41f2c7
    // CList destroy: walk from head, unlink and delete each node. __fastcall (ecx = this), plain ret.
    /** Unlinks and deletes every node starting from the head. */
    destroyList(): any {
        let ebx: any = this.field_0x0;           // 0x41f2ce: mov ebx, [esi]
        if (ebx !== 0) {                    // 0x41f2d0..0x41f2d2: test ebx, ebx; je 0x41f2fc
            do {
                const eax = ebx.getNext();    // 0x41f2d4..0x41f2d6: mov ecx, ebx; call sub_41f850 (getNext)
                this.field_0x0 = eax;           // 0x41f2db: mov [esi], eax
                if (eax !== 0) {                // 0x41f2dd..0x41f2df: test eax, eax; je 0x41f2ea
                    eax.setPrev(0);         // 0x41f2e1..0x41f2e5: push 0; mov ecx, eax; call sub_41f810 (setPrev)
                }
                if (ebx !== 0) {                // 0x41f2ea..0x41f2ec: test ebx, ebx; je 0x41f2f6
                    ebx.destroy(1);    // 0x41f2ee..0x41f2f4: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
                }
                ebx = this.field_0x0;           // 0x41f2f6: mov ebx, [esi]
            } while (ebx !== 0);                // 0x41f2f8..0x41f2fa: test ebx, ebx; jne 0x41f2d4
        }
        return;                             // eax not set: original returns caller's stale eax
    }

    // Port of sub_41f300 — PseudoC-result/sub_41f300.c; ghidra (absent); disasm 0x41f300
    // Table 0x478f30 op 3: item at cursor. cdecl, s0 = list.
    /** Returns the item at the cursor, or 0 if the list is empty. */
    getCurrentItem(): any {
        if (this.field_0xc === 0) {         // 0x41f303..0x41f30b: cmp word [eax+0xc], 0; jne 0x41f311
            return 0;                       // 0x41f30d: xor eax, eax
        }
        // 0x41f311..0x41f317: eax = [ebp+8]; mov ecx, [eax+8]; call sub_41f870 (getItem)
        return this.field_0x8.getItem();
    }

    // Port of sub_41f320 — PseudoC-result/sub_41f320.c; ghidra (absent); disasm 0x41f320
    // Table 0x478f30 op 4: cursor = head; item. cdecl, s0 = list.
    /** Moves the cursor to the head and returns its item, or 0 if empty. */
    moveFirst(): any {
        if (this.field_0xc === 0) {         // 0x41f323..0x41f32b: cmp word [edx+0xc], 0; jne 0x41f331
            return 0;                       // 0x41f32d: xor eax, eax
        }
        this.field_0x8 = this.field_0x0;    // 0x41f331..0x41f333: mov eax, [edx]; mov [edx+8], eax
        return this.field_0x0.getItem();  // 0x41f336..0x41f338: mov ecx, [edx]; call sub_41f870 (getItem)
    }

    // Port of sub_41f340 — PseudoC-result/sub_41f340.c; ghidra (absent); disasm 0x41f340
    // Table 0x478f30 op 5: cursor = cursor.next; item, or 0 at the end (cursor unchanged). cdecl, s0 = list.
    /** Advances the cursor and returns its item, or 0 at the end (cursor unchanged). */
    moveNext(): any {
        if (this.field_0xc !== 0) {         // 0x41f344..0x41f34c: cmp word [edx+0xc], 0; je 0x41f35c
            const ebx = this.field_0x8.getNext(); // 0x41f34e..0x41f356: mov ecx, [edx+8]; call sub_41f850; mov ebx, eax
            if (ebx !== 0) {                // 0x41f358..0x41f35a: test ebx, ebx; jne 0x41f361
                this.field_0x8 = ebx;       // 0x41f361: mov [edx+8], ebx (sub_41f850 does not modify edx)
                return ebx.getItem();     // 0x41f364..0x41f366: mov ecx, ebx; call sub_41f870 (getItem)
            }
        }
        return 0;                           // 0x41f35c: xor eax, eax
    }

    // Port of sub_41f370 — PseudoC-result/sub_41f370.c; ghidra (absent); disasm 0x41f370
    // Table 0x478f30 op 8: cursor = tail; item. cdecl, s0 = list.
    /** Moves the cursor to the tail and returns its item, or 0 if empty. */
    moveLast(): any {
        if (this.field_0xc === 0) {         // 0x41f373..0x41f37b: cmp word [edx+0xc], 0; jne 0x41f381
            return 0;                       // 0x41f37d: xor eax, eax
        }
        this.field_0x8 = this.field_0x4;    // 0x41f381..0x41f384: mov eax, [edx+4]; mov [edx+8], eax
        return this.field_0x4.getItem();  // 0x41f387..0x41f38a: mov ecx, [edx+4]; call sub_41f870 (getItem)
    }

    // Port of sub_41f391 — PseudoC-result/sub_41f391.c; ghidra (absent); disasm 0x41f391
    // Table 0x478f30 op 6: cursor = cursor.prev; item, or 0 at the start (cursor unchanged). cdecl, s0 = list.
    /** Steps the cursor back and returns its item, or 0 at the start (cursor unchanged). */
    movePrev(): any {
        if (this.field_0xc !== 0) {         // 0x41f396..0x41f39e: cmp word [ebx+0xc], 0; je 0x41f3ae
            const esi = this.field_0x8.getPrev(); // 0x41f3a0..0x41f3a8: mov ecx, [ebx+8]; call sub_41f890; mov esi, eax
            if (esi !== 0) {                // 0x41f3aa..0x41f3ac: test esi, esi; jne 0x41f3b4
                this.field_0x8 = esi;       // 0x41f3b4: mov [ebx+8], esi
                return esi.getItem();     // 0x41f3b7..0x41f3b9: mov ecx, esi; call sub_41f870 (getItem)
            }
        }
        return 0;                           // 0x41f3ae: xor eax, eax
    }

    // Port of sub_41f3c2 — PseudoC-result/sub_41f3c2.c; ghidra fcn.0041f3c2.c; disasm 0x41f3c2
    // Op dispatch. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = op (callee reads the low word, movzx).
    // No bounds check; a 0 table entry is a call to NULL (callAddr throws for it).
    /** Dispatches a cursor op (3 current, 4 first, 5 next, 6 prev, 8 last) via table 0x478f30. */
    navigate(op: any): any {
        // 0x41f3c6..0x41f3c9: mov [ebp-4], ecx; push dword [ebp-4]   (cdecl arg = list)
        const eax = op & 0xffff;          // 0x41f3cc: movzx eax, word [ebp+8]
        // 0x41f3d0: call dword [4*eax + 0x478f30]; 0x41f3d7: add esp, 4
        return callAddr(ro_u32(0x478f30 + eax * 4), this);
    }

    // Port of sub_41f3e0 — PseudoC-result/sub_41f3e0.c; ghidra fcn.0041f3e0.c; disasm 0x41f3e0
    // Insert. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = mode (low word, movzx), s1 = item (CRefItem).
    // Returns 0xa if the node allocation fails, else 1.
    /** Wraps item in a new node and links it (4 front, 5 after, 6 before cursor, 7 sorted, 8 back). */
    insertItem(mode: any, item: any): any {
        let ebx: any = item;                     // 0x41f3eb: mov ebx, [ebp+0xc]
        let edi: any = crtOperatorNew(0x18);         // 0x41f3ee..0x41f3f8: push 0x18; call operator new; mov edi, eax
        zeroInit(edi, 'CListNode');         // decision X2: new memory is zero-filled
        if (edi !== 0) {                    // 0x41f3fa..0x41f3fc: test edi, edi; je 0x41f412
            const key = ebx.getSortKey();   // 0x41f3fe..0x41f402: mov ecx, ebx; call [vt+4]
            // 0x41f405..0x41f40b: push eax (key); push ebx (item); push 9; mov ecx, edi; call sub_41f1a0
            edi = edi.initListNode(9, ebx, key); // 0x41f410: mov edi, eax
        }
        if (edi === 0) {                    // 0x41f412..0x41f414: test edi, edi; jne 0x41f424
            return 0xa;                     // 0x41f416: mov eax, 0xa
        }
        if (this.field_0xc === 0) {          // 0x41f424..0x41f429: cmp word [esi+0xc], 0; je 0x41f650
            this.field_0x0 = edi;            // 0x41f650: mov [esi], edi
            this.field_0x4 = edi;            // 0x41f652: mov [esi+4], edi
            this.field_0x8 = edi;            // 0x41f655: mov [esi+8], edi
            this.field_0xc = 1;              // 0x41f658..0x41f65d: mov ecx, 1; mov word [esi+0xc], cx
            return 1;                       // 0x41f661: mov eax, ecx
        }
        ebx = ((mode & 0xffff) - 4) | 0;    // 0x41f42f..0x41f433: movzx ebx, word [ebp+8]; sub ebx, 4
        if (ule(ebx, 4)) {                  // 0x41f436..0x41f439: cmp ebx, 4; ja 0x41f63e (unsigned)
            // 0x41f43f: jmp dword [4*ebx + 0x478f5c] — jump table read from the image
            switch (ro_u32(0x478f5c + ebx * 4)) {
                case 0x41f446: {            // mode 4: push front
                    this.field_0x8 = edi;                    // 0x41f446..0x41f449: lea ecx, [esi+8]; mov [ecx], edi
                    edi.setNext(this.field_0x0);         // 0x41f44b..0x41f452: push [esi]; mov ecx, edi; call sub_41f830 (setNext)
                    this.field_0x0.setPrev(this.field_0x8); // 0x41f457..0x41f45e: push [cursor]; mov ecx, [esi]; call sub_41f810 (setPrev)
                    this.field_0x0 = this.field_0x8;          // 0x41f463..0x41f468: mov ecx, [cursor]; mov [esi], ecx
                    break;                                  // 0x41f46a: jmp 0x41f63e
                }
                case 0x41f49b: {            // mode 5: insert after cursor
                    // 0x41f49b..0x41f4ab: ecx = [esi+8]; call sub_41f850 (getNext); push eax; mov ecx, edi; call sub_41f830 (setNext)
                    edi.setNext(this.field_0x8.getNext());
                    // 0x41f4b0..0x41f4bc: ecx = [esi+8]; call sub_41f850; test eax, eax; je 0x41f4d0
                    if (this.field_0x8.getNext() !== 0) {
                        // 0x41f4be..0x41f4cb: push edi; ecx = [esi+8]; call sub_41f850; mov ecx, eax; call sub_41f810 (setPrev)
                        this.field_0x8.getNext().setPrev(edi);
                    }
                    edi.setPrev(this.field_0x8);         // 0x41f4d0..0x41f4da: push [esi+8]; mov ecx, edi; call sub_41f810 (setPrev)
                    this.field_0x8.setNext(edi);         // 0x41f4df..0x41f4e5: push edi; ecx = [esi+8]; call sub_41f830 (setNext)
                    if (this.field_0x8 === this.field_0x4) {  // 0x41f4ea..0x41f4f2: ecx = [esi+8]; cmp ecx, [esi+4]; jne 0x41f553
                        this.field_0x4 = edi;                // 0x41f4f4: mov [esi+4], edi
                    }
                    this.field_0x8 = edi;                    // 0x41f553: mov [esi+8], edi
                    break;                                  // 0x41f556: jmp 0x41f63e
                }
                case 0x41f4f9: {            // mode 6: insert before cursor
                    // 0x41f4f9..0x41f509: ecx = [esi+8]; call sub_41f890 (getPrev); push eax; mov ecx, edi; call sub_41f810 (setPrev)
                    edi.setPrev(this.field_0x8.getPrev());
                    // 0x41f50e..0x41f51a: ecx = [esi+8]; call sub_41f890; test eax, eax; je 0x41f52e
                    if (this.field_0x8.getPrev() !== 0) {
                        // 0x41f51c..0x41f529: push edi; ecx = [esi+8]; call sub_41f890; mov ecx, eax; call sub_41f830 (setNext)
                        this.field_0x8.getPrev().setNext(edi);
                    }
                    edi.setNext(this.field_0x8);         // 0x41f52e..0x41f538: push [esi+8]; mov ecx, edi; call sub_41f830 (setNext)
                    this.field_0x8.setPrev(edi);         // 0x41f53d..0x41f543: push edi; ecx = [esi+8]; call sub_41f810 (setPrev)
                    if (this.field_0x8 === this.field_0x0) {  // 0x41f548..0x41f54f: ecx = [esi+8]; cmp ecx, [esi]; jne 0x41f553
                        this.field_0x0 = edi;                // 0x41f551: mov [esi], edi
                    }
                    this.field_0x8 = edi;                    // 0x41f553: mov [esi+8], edi
                    break;                                  // 0x41f556: jmp 0x41f63e
                }
                case 0x41f55b: {            // mode 7: ordered insert (WorldScheduler.md §I: no caller passes mode 7)
                    this.field_0x8 = edi;                    // 0x41f55b: mov [esi+8], edi
                    ebx = this.field_0x0;                    // 0x41f55e: mov ebx, [esi]
                    if (ebx !== 0) {                        // 0x41f560..0x41f562: test ebx, ebx; je 0x41f5aa
                        const k1 = edi.getSortKey();    // 0x41f564..0x41f568: mov ecx, edi; call [vt+4]; 0x41f56b: push eax
                        const k0 = ebx.getSortKey();    // 0x41f56c..0x41f570: mov ecx, ebx; call [vt+4]; 0x41f573: push eax
                        // 0x41f574..0x41f579: call sub_4691c0 (strcmp); add esp, 8
                        // UNVERIFIED: the keys (vt[4] results, 0 for every CRefItem vtable here) are passed to strcmp
                        // as char*; strcmp(0, 0) reads address 0 in the original. Ported literally.
                        if (strcmp(k0, k1) < 0) {       // 0x41f57c..0x41f57e: test eax, eax; jns 0x41f5aa
                            let r: any;
                            do {
                                ebx = ebx.getNext();      // 0x41f580..0x41f587: mov ecx, ebx; call sub_41f850; mov ebx, eax
                                if (ebx === 0) {            // 0x41f589..0x41f58b: test ebx, ebx; je 0x41f5aa
                                    break;
                                }
                                const c = this.field_0x8;
                                const k3 = c.getSortKey();        // 0x41f58d..0x41f592: mov ecx, [esi+8]; call [vt+4]; 0x41f595: push eax
                                const k2 = ebx.getSortKey();    // 0x41f596..0x41f59a: mov ecx, ebx; call [vt+4]; 0x41f59d: push eax
                                r = strcmp(k2, k3);             // 0x41f59e..0x41f5a3: call sub_4691c0; add esp, 8
                            } while (r < 0);                        // 0x41f5a6..0x41f5a8: test eax, eax; js 0x41f580
                        }
                    }
                    if (ebx === 0) {                        // 0x41f5aa..0x41f5ac: test ebx, ebx; jne 0x41f5ea
                        // 0x41f5ae..0x41f5be: push [esi+8]; ecx = [esi+4]; call sub_41f830 (setNext)
                        this.field_0x4.setNext(this.field_0x8);
                        // 0x41f5c3..0x41f5cd: push [esi+4]; ecx = [esi+8]; call sub_41f810 (setPrev)
                        this.field_0x8.setPrev(this.field_0x4);
                        this.field_0x8.setNext(0);       // 0x41f5d2..0x41f5d9: push 0; ecx = [esi+8]; call sub_41f830 (setNext)
                        this.field_0x4 = this.field_0x8;      // 0x41f5de..0x41f5e6: eax = [esi+8]; mov [esi+4], eax
                        break;                              // 0x41f5e8: jmp 0x41f63e
                    }
                    this.field_0x8.setNext(ebx);         // 0x41f5ea..0x41f5f3: push ebx; ecx = [esi+8]; call sub_41f830 (setNext)
                    // 0x41f5f8..0x41f601: mov ecx, ebx; call sub_41f890 (getPrev); test eax, eax; je 0x41f625
                    if (ebx.getPrev() !== 0) {
                        // 0x41f603..0x41f60f: edx = &cursor; push [edx]; call sub_41f890 (ecx still ebx: the callees
                        // do not modify ecx); mov ecx, eax; call sub_41f830 (setNext)
                        ebx.getPrev().setNext(this.field_0x8);
                        // 0x41f614..0x41f61e: mov ecx, ebx; call sub_41f890; push eax; ecx = [edx]; call sub_41f810 (setPrev)
                        this.field_0x8.setPrev(ebx.getPrev());
                        // 0x41f623: jmp 0x41f634
                    } else {
                        this.field_0x8.setPrev(0);       // 0x41f625..0x41f62a: push 0; ecx = [esi+8]; call sub_41f810 (setPrev)
                        this.field_0x0 = this.field_0x8;      // 0x41f62f..0x41f632: ecx = [esi+8]; mov [esi], ecx
                    }
                    ebx.setPrev(this.field_0x8);         // 0x41f634..0x41f639: push [esi+8]; mov ecx, ebx; call sub_41f810 (setPrev)
                    break;
                }
                case 0x41f46f: {            // mode 8: push back
                    this.field_0x8 = edi;                    // 0x41f46f..0x41f472: lea ecx, [esi+8]; mov [ecx], edi
                    edi.setPrev(this.field_0x4);         // 0x41f474..0x41f47e: push [esi+4]; mov ecx, edi; call sub_41f810 (setPrev)
                    this.field_0x4.setNext(this.field_0x8); // 0x41f483..0x41f48a: push [cursor]; mov ecx, [esi+4]; call sub_41f830 (setNext)
                    this.field_0x4 = this.field_0x8;          // 0x41f48f..0x41f494: mov ecx, [cursor]; mov [esi+4], ecx
                    break;                                  // 0x41f496: jmp 0x41f63e
                }
                default:
                    throw new Error('sub_41f3e0: unexpected jump target in table 0x478f5c');
            }
        }
        // Quirk (WorldScheduler.md §I): a mode outside 4..8 skips linking but still increments count.
        this.field_0xc = ((this.field_0xc + 1) << 16) >> 16;  // 0x41f63e: inc word [esi+0xc]
        return 1;                           // 0x41f642: mov eax, 1
    }

    // Port of sub_41f670 — PseudoC-result/sub_41f670.c; ghidra fcn.0041f670.c; disasm 0x41f670
    // Remove cursor node and delete it. __fastcall (ecx = this), plain ret.
    /** Unlinks and deletes the cursor node, moving the cursor to a neighbor. */
    removeCurrent(): any {
        if (this.field_0xc === 0) {          // 0x41f679..0x41f67e: cmp word [esi+0xc], 0; je 0x41f6f5
            return;                         // eax not set: original returns caller's stale eax
        }
        // 0x41f680..0x41f68b: lea eax, [esi+8]; mov ecx, [eax]; cmp ecx, [esi+4]; je 0x41f6fa
        if (this.field_0x8 === this.field_0x4) {
            // tail case (0x41f6fa)
            this.field_0x4 = this.field_0x8.getPrev(); // 0x41f6fa..0x41f70a: ecx = [esi+8]; call sub_41f890 (getPrev); mov [esi+4], eax
            this.field_0xc = ((this.field_0xc - 1) << 16) >> 16; // 0x41f70c: dec word [esi+0xc]
            const edx = this.field_0x8;      // 0x41f710..0x41f713: edx = [esi+8]
            if (edx !== 0) {                // 0x41f715..0x41f71a: test edx, edx; je 0x41f724
                edx.destroy(1);    // 0x41f71c..0x41f722: push 1; mov ecx, edx; call [vt+0] (deleting dtor)
            }
            if (this.field_0xc !== 0) {      // 0x41f724..0x41f729: cmp word [esi+0xc], 0; je 0x41f784
                this.field_0x4.setNext(0);   // 0x41f72b..0x41f732: push 0; ecx = [esi+4]; call sub_41f830 (setNext)
                const eax = this.field_0x4;      // 0x41f737..0x41f73a: eax = [esi+4]
                this.field_0x8 = eax;            // 0x41f73c..0x41f73f: mov [esi+8], eax
                return eax;                     // 0x41f745: ret
            }
        } else if (this.field_0x8 !== this.field_0x0) {   // 0x41f68d..0x41f68f: cmp ecx, [esi]; je 0x41f746
            // middle case (0x41f695)
            this.field_0xc = ((this.field_0xc - 1) << 16) >> 16; // 0x41f695: dec word [esi+0xc]
            // 0x41f699..0x41f6ad: ecx = [cursor]; call sub_41f850 (getNext); push eax;
            //                     ecx = [cursor]; call sub_41f890 (getPrev); mov ecx, eax; call sub_41f830 (setNext)
            const n1 = this.field_0x8.getNext();
            this.field_0x8.getPrev().setNext(n1);
            // 0x41f6b2..0x41f6c9: ecx = [cursor]; call sub_41f890 (getPrev); push eax;
            //                     ecx = [cursor]; call sub_41f850 (getNext); mov ecx, eax; call sub_41f810 (setPrev)
            const p2 = this.field_0x8.getPrev();
            this.field_0x8.getNext().setPrev(p2);
            const var_20 = this.field_0x8;   // 0x41f6ce..0x41f6d6: ecx = [cursor]; mov [ebp-0x20], ecx; mov [ebp-0x14], ecx
            const eax = var_20.getPrev(); // 0x41f6d9..0x41f6dc: mov ecx, [ebp-0x14]; call sub_41f890 (getPrev)
            this.field_0x8 = eax;            // 0x41f6e1..0x41f6e4: mov [cursor], eax
            if (var_20 === 0) {             // 0x41f6e6..0x41f6ea: cmp dword [ebp-0x20], 0; je 0x41f6f5
                return eax;                 // 0x41f6f9: ret (eax = sub_41f890 result)
            }
            // 0x41f6ec..0x41f6f3: push 1; mov ecx, [ebp-0x20]; call [vt+0] (deleting dtor)
            return var_20.destroy(1);   // 0x41f6f9: ret (eax = dtor result)
        } else {
            // head case (0x41f746)
            this.field_0x0 = this.field_0x8.getNext(); // 0x41f746..0x41f753: ecx = [esi+8]; call sub_41f850 (getNext); mov [esi], eax
            this.field_0xc = ((this.field_0xc - 1) << 16) >> 16; // 0x41f755: dec word [esi+0xc]
            const ecx = this.field_0x8;      // 0x41f759..0x41f75c: ecx = [esi+8]
            if (ecx !== 0) {                // 0x41f75e..0x41f760: test ecx, ecx; je 0x41f768
                ecx.destroy(1);    // 0x41f762..0x41f766: push 1; call [vt+0] (deleting dtor)
            }
            if (this.field_0xc !== 0) {      // 0x41f768..0x41f76d: cmp word [esi+0xc], 0; je 0x41f784
                this.field_0x0.setPrev(0);   // 0x41f76f..0x41f773: push 0; ecx = [esi]; call sub_41f810 (setPrev)
                const eax = this.field_0x0;      // 0x41f778: eax = [esi]
                this.field_0x8 = eax;            // 0x41f77a..0x41f77d: mov [esi+8], eax
                return eax;                     // 0x41f783: ret
            }
        }
        // 0x41f784..0x41f78b: xor eax, eax; zero head, tail, cursor
        this.field_0x0 = 0;
        this.field_0x4 = 0;
        this.field_0x8 = 0;
        return 0;                           // 0x41f792: ret (eax = 0)
    }

    // Port of sub_436cd0 — PseudoC-result/sub_436cd0.c; ghidra fcn.00436cd0.c; disasm 0x436cd0
    // Same body as sub_436c90 (ecx = CList; callers 0x4347ca/0x4347da/0x436037 pass [CStartNetScreen+0xe4] = &CApp+0x10810).
    // X5 choice: CList-typed (ecx goes unchanged to sub_414d80). The pointee is a CAppSub10810 whose CList sits at +0 and
    // is held as field_0x0, so every JS caller passes `field_0xe4.field_0x0`.
    /** Returns the list item count sign-extended from 16 bits. */
    getCountSigned(): any {
        // 0x436cd4..0x436cda: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; call 0x414d80
        return i16(this.getCount());                        // 0x436cdf: cwde; 0x436ce3: ret
    }

    // Port of sub_45c443 — PseudoC-result/sub_45c443.c; ghidra fcn.0045c443.c; disasm 0x45c443
    // __thiscall, 1 stack slot (ret 4). ecx is handed unchanged to the CList routine sub_41f3e0, so it is the CList at
    // CNameList_45c350 +0 (decision X5: `field_0x0`); the only caller sub_45c4e4 @0x45c552 passes `edi.field_0x0`.
    // Appends item s0 (sub_41f3e0 mode 8); if that does not return 1, deletes the item (vt+0(1)).
    /** Appends item at the tail (mode 8); deletes the item if insertion fails. */
    appendOrDeleteItem(item: any): any {
      let eax: any = this.insertItem(8, item);               // 0x45c44e..0x45c454: push ebx; push 8; ecx = [ebp-4]; call sub_41f3e0
      if ((eax & 0xffff) !== 1) {                        // 0x45c459..0x45c45d: cmp ax, 0x1; je 0x45c46b
        if (item !== 0) {                                 // 0x45c45f..0x45c461: test ebx, ebx; je 0x45c46b
          eax = item.destroy(1);                 // 0x45c463..0x45c469: push 1; ecx = ebx; call [vt+0x0]
        }
      }
      return eax;                                        // 0x45c46b..0x45c46f: ret 0x4 (eax = last callee result)
    }

    // Port of sub_45c5e0 — PseudoC-result/sub_45c5e0.c; ghidra fcn.0045c5e0.c; disasm 0x45c5e0
    // __fastcall, plain `ret`. ecx goes straight to the CList count getter sub_414d80, so it is the CList at
    // CNameList_45c350 +0 (decision X5; the only caller sub_45c563 @0x45c574 passes `ebx.field_0x0`).
    // Returns the sign-extended word count.
    /** Returns the list item count as a sign-extended int (name-list wrapper). */
    countItems(): any {
      const eax = this.getCount();                     // 0x45c5e7..0x45c5ea: ecx = [ebp-4]; call sub_414d80
      return (eax << 16) >> 16;                          // 0x45c5ef: cwde; 0x45c5f3: ret
    }

    // Port of sub_45f8b8 — PseudoC-result/sub_45f8b8.c; ghidra fcn.0045f8b8.c; disasm 0x45f8b8
    // __fastcall (ecx = CList, +0x288 list): unlink and delete every head node. Plain ret.
    /** Repeatedly unlinks the head node and deletes its item until the list is empty. */
    deleteAllItems(): any {
        let eax: any = this.navigate(4);                       // 0x45f8bf..0x45f8c3: push 0x4; mov ecx, esi; call 0x41f3c2
        let ebx: any = eax;                                      // 0x45f8c8: mov ebx, eax
        if (ebx !== 0) {                                    // 0x45f8ca..0x45f8cc: test ebx, ebx; je 0x45f8f0
            do {
                this.removeCurrent();                            // 0x45f8ce..0x45f8d0: mov ecx, esi; call 0x41f670
                if (ebx !== 0) {                            // 0x45f8d5..0x45f8d7: test ebx, ebx; je 0x45f8e1
                    ebx.destroy(1);                // 0x45f8d9..0x45f8df: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
                }
                eax = this.navigate(4);                   // 0x45f8e1..0x45f8e5: push 0x4; mov ecx, esi; call 0x41f3c2
                ebx = eax;                                  // 0x45f8ea: mov ebx, eax
            } while (ebx !== 0);                            // 0x45f8ec..0x45f8ee: test ebx, ebx; jne 0x45f8ce
        }
        return eax;                                         // 0x45f8f0..0x45f8f3: ret (eax == 0)
    }
}

