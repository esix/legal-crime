// CGameOutput_Text — vtable 0x476564, base CGameOutput 0x47654c, size 0x110 (UIObjectsSmall.md §17.2;
// _layouts.json "CGameOutput_Text"). Fields: +0x4 ptr comm object (CApp+0xe0), +0x8 int8[0x104] packet text
// ([0] = length byte, text from +0x9), +0x10c int32 write cursor (byte index into +0x8).
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`) (§4).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { CGameOutput, setClass } from "./classes.ts";
import { sub_469274, sub_46956c, sub_46a378 } from "./crt.js";
// </imports>

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    // Port of sub_405400 — PseudoC-result/sub_405400.c; ghidra fcn.00405400.c (absent); disasm 0x405400
    // vtable 0x476564 slot +0x8 (write byte). __thiscall (ecx = this), ret 4: s0 = char value (movsx byte @0x405407).
    // Returns the new cursor (eax = strlen + cursor, stored @0x40543d).
    writeInt8(value: any): any {
        const eax = (value << 24) >> 24;                     // 0x405407..0x40540b: movsx eax, byte [ebp+8]; cwde (no change)
        // 0x40540c: push eax; 0x40540d: push 0x476538 ("%d "); 0x405412..0x40541f: ecx = [ebx+0x10c] + ebx + 8; push ecx
        // 0x405420: mov [ebp-4], eax (= &this->field_0x10c)
        sub_46956c(this.field_0x8.subarray(this.field_0x10c), 0x476538, eax); // 0x405423: call sub_46956c (sprintf)
        // 0x405428..0x405432: eax = [ebp-4]; ecx = [eax] + ebx + 8; push ecx
        const eax_2 = sub_469274(this.field_0x8.subarray(this.field_0x10c)); // 0x405433: call sub_469274 (strlen)
        const eax_3 = (eax_2 + this.field_0x10c) | 0;        // 0x405438..0x40543b: mov ecx,[ebp-4]; add eax, [ecx]
        this.field_0x10c = eax_3;                            // 0x40543d: mov [ecx], eax
        // 0x40543f: add esp, 0x10
        return eax_3;
    }

    // Port of sub_405450 — PseudoC-result/sub_405450.c; ghidra fcn.00405450.c (absent); disasm 0x405450
    // vtable 0x476564 slot +0xc (write int16). __thiscall (ecx = this), ret 4: s0 = int16 value (movsx word @0x405457).
    // Returns the new cursor.
    writeInt16(value: any): any {
        const eax = (value << 16) >> 16;                     // 0x405457: movsx eax, word [ebp+8]
        // 0x40545b: push eax; 0x40545c: push 0x476538 ("%d "); 0x405461..0x40546e: ecx = [ebx+0x10c] + ebx + 8; push ecx
        // 0x40546f: mov [ebp-4], eax (= &this->field_0x10c)
        sub_46956c(this.field_0x8.subarray(this.field_0x10c), 0x476538, eax); // 0x405472: call sub_46956c (sprintf)
        // 0x405477..0x405481: eax = [ebp-4]; ecx = [eax] + ebx + 8; push ecx
        const eax_2 = sub_469274(this.field_0x8.subarray(this.field_0x10c)); // 0x405482: call sub_469274 (strlen)
        const eax_3 = (eax_2 + this.field_0x10c) | 0;        // 0x405487..0x40548a: mov ecx,[ebp-4]; add eax, [ecx]
        this.field_0x10c = eax_3;                            // 0x40548c: mov [ecx], eax
        // 0x40548e: add esp, 0x10
        return eax_3;
    }

    // Port of sub_405498 — PseudoC-result/sub_405498.c; ghidra fcn.00405498.c (absent); disasm 0x405498
    // vtable 0x476564 slot +0x10 (write int32). __thiscall (ecx = this), ret 4: s0 = int32 value (push dword @0x40549f).
    // Returns the new cursor.
    writeInt32(value: any): any {
        // 0x40549f: push dword [ebp+8]; 0x4054a2: push 0x47653c ("%ld "); 0x4054a7..0x4054b4: ecx = [ebx+0x10c] + ebx + 8; push ecx
        // 0x4054b5: mov [ebp-4], eax (= &this->field_0x10c)
        sub_46956c(this.field_0x8.subarray(this.field_0x10c), 0x47653c, value | 0); // 0x4054b8: call sub_46956c (sprintf)
        // 0x4054bd..0x4054c7: eax = [ebp-4]; ecx = [eax] + ebx + 8; push ecx
        const eax_2 = sub_469274(this.field_0x8.subarray(this.field_0x10c)); // 0x4054c8: call sub_469274 (strlen)
        const eax_3 = (eax_2 + this.field_0x10c) | 0;        // 0x4054cd..0x4054d0: mov ecx,[ebp-4]; add eax, [ecx]
        this.field_0x10c = eax_3;                            // 0x4054d2: mov [ecx], eax
        // 0x4054d4: add esp, 0x10
        return eax_3;
    }

    // Port of sub_4054e0 — PseudoC-result/sub_4054e0.c; ghidra fcn.004054e0.c (absent); disasm 0x4054e0
    // vtable 0x476564 slot +0x4 (write length-prefixed string). __thiscall (ecx = this), ret 4: s0 = char* string.
    // Stores strlen(s0) as a byte at field_0x8[cursor], cursor++, sprintf("%s") at the cursor, cursor += strlen.
    // Returns the new cursor.
    // UNVERIFIED: representation of s0 (a byte view or an image VA, as the sub_469274/sub_46956c shims accept).
    writeString(text: any): any {
        const eax = sub_469274(text);                       // 0x4054e7..0x4054ea: push [ebp+8]; call sub_469274 (strlen)
        // 0x4054ef..0x4054f7: lea ecx,[esi+0x10c]; mov edx,[ecx]; mov byte [edx+esi+8], al
        // UNVERIFIED: no bounds check in the original (cursor index into the 0x104-byte buffer).
        this.field_0x8[this.field_0x10c] = (eax << 24) >> 24;
        this.field_0x10c = (this.field_0x10c + 1) | 0;        // 0x4054fb: inc dword [ecx]
        // 0x4054fd: mov eax,[ecx]; 0x4054ff: push [ebp+8]; 0x405502: push 0x476546 ("%s");
        // 0x405507..0x40550c: eax = cursor + esi + 8; push eax; 0x40550d: mov [ebp-4], ecx (= &this->field_0x10c)
        sub_46956c(this.field_0x8.subarray(this.field_0x10c), 0x476546, text); // 0x405510: call sub_46956c (sprintf)
        // 0x405515..0x40551f: eax = [ebp-4]; ecx = [eax] + esi + 8; push ecx
        const eax_2 = sub_469274(this.field_0x8.subarray(this.field_0x10c)); // 0x405520: call sub_469274 (strlen)
        const eax_3 = (eax_2 + this.field_0x10c) | 0;        // 0x405525..0x405528: mov ecx,[ebp-4]; add eax, [ecx]
        this.field_0x10c = eax_3;                            // 0x40552a: mov [ecx], eax
        // 0x40552c: add esp, 0x14
        return eax_3;
    }

    // Port of sub_405536 — PseudoC-result/sub_405536.c; ghidra fcn.00405536.c (absent); disasm 0x405536
    // vtable 0x476564 slot +0x14 (finalise + send). __thiscall (ecx = this), plain `ret`.
    // Appends "\n", sets the length byte, wraps field_0x8 in a new CPacket (0x10c, ctor sub_442b70) and sends it
    // through field_0x4->vtable[0x28]; deletes the packet if the send returns 0.
    // Returns eax: 0 if the packet is 0; else the send result; else (send returned 0) the deleting dtor's eax.
    endWrite(): any {
        const var_8 = this.field_0x8.subarray(1);            // 0x405541..0x405545: lea ecx,[esi+0x9]; push ecx; mov [ebp-8], ecx
        const edi = sub_469274(var_8);                      // 0x405548..0x40554d: call sub_469274 (strlen); mov edi, eax
        const var_c = this.field_0x4;                        // 0x40554f..0x405552: mov ecx,[esi+0x4]; mov [ebp-0xc], ecx
        // 0x405555..0x40555d: edx = esi + edi; mov byte [edx+0x9], 0xa; mov byte [edx+0xa], 0
        // UNVERIFIED: no bounds check in the original (edi + 2 may exceed the 0x104-byte buffer).
        this.field_0x8[edi + 1] = 0xa;
        this.field_0x8[edi + 2] = 0;
        // 0x405561..0x405564: mov edx,[ebp-8]; push edx
        const eax_2 = sub_469274(var_8);                    // 0x405565: call sub_469274 (strlen)
        // 0x40556a..0x40556d: lea ecx,[esi+0x8]; mov byte [ecx], al
        this.field_0x8[0] = (eax_2 << 24) >> 24;
        const var_4 = this.field_0x8;                        // 0x405574: mov [ebp-4], ecx (= this+8)
        let eax: any = sub_46a378(0x10c);                        // 0x40556f..0x405577: push 0x10c; call sub_46a378 (operator new)
        // 0x40557c: add esp, 0x4
        let ebx: any = eax;                                      // 0x40557f: mov ebx, eax
        if (ebx !== 0) {                                    // 0x405581..0x405583: test ebx,ebx; je 0x40558e
            zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
            eax = ebx.initPacket();                          // 0x405585..0x405587: mov ecx, ebx; call sub_442b70
            ebx = eax;                                      // 0x40558c: mov ebx, eax
        }
        // 0x40558e: add esp, 0x8 (the two strlen pushes)
        if (ebx === 0) {                                    // 0x405591..0x405593: test ebx,ebx; je 0x4055bf
            return eax;                                     // eax = 0 (new result or sub_442b70 result)
        }
        // 0x405595..0x40559c: xor ecx,ecx; mov edx,[ebp-4]; mov cl, byte [edx]; inc ecx (zero-extended length byte + 1)
        const ecx = ((var_4[0] & 0xff) + 1) | 0;
        ebx.setPayloadBytes(var_4, ecx);                        // 0x40559d..0x4055a1: push ecx; push edx; mov ecx, ebx; call sub_443150
        // 0x4055a6: push ebx; 0x4055a7..0x4055ac: mov ecx,[ebp-0xc]; mov edx,[ecx]; call [edx+0x28] (send)
        eax = var_c.sendPacket(ebx);
        if (eax === 0) {                                    // 0x4055af..0x4055b1: test eax,eax; jne 0x4055bf
            if (ebx !== 0) {                                // 0x4055b3..0x4055b5: test ebx,ebx; je 0x4055bf
                // 0x4055b7..0x4055bd: push 1; mov ecx, ebx; mov eax,[ebx]; call [eax] (deleting dtor)
                eax = ebx.vt0(1);
            }
        }
        return eax;                                         // 0x4055bf..0x4055c5
    }

    // Port of sub_4055c6 — PseudoC-result/sub_4055c6.c; ghidra fcn.004055c6.c (absent); disasm 0x4055c6
    // vtable 0x476564 slot +0x0 (reset). __thiscall (ecx = this, spilled to [ebp-4]), plain `ret`.
    // Returns this (eax = [ebp-4] loaded @0x4055cd, not overwritten).
    beginWrite(): any {
        this.field_0x10c = 1;                              // 0x4055cd..0x4055d0: mov eax,[ebp-4]; mov dword [eax+0x10c], 0x1
        return this;                                       // eax = this
    }

    // Port of sub_4053d4 — PseudoC-result/sub_4053d4.c; ghidra fcn.004053d4.c (absent); disasm 0x4053d4
    // ctor. __thiscall (ecx = this), ret 4: s0 = comm object (+0x4). Returns ecx after sub_405297, which leaves
    // ecx = this (sub_405297 only spills ecx and uses eax, 0x40529b..0x4052a1).
    /** Constructor (CGameOutput_Text). */
    initGameOutputText(arg2: any): any {
        this.initGameOutput();                                    // 0x4053d9..0x4053db: mov ecx, edx; call sub_405297
        setClass(this, CGameOutput_Text);                             // 0x4053e0: mov dword [edx], 0x476564
        this.field_0x4 = arg2;                               // 0x4053e6..0x4053e9: mov eax,[ebp+8]; mov [edx+0x4], eax
        this.field_0x10c = 1;                                // 0x4053ec: mov dword [edx+0x10c], 0x1
        return this;                                        // 0x4053f6: mov eax, ecx (ecx = this, unchanged by sub_405297)
    }

    // Port of sub_415044 — PseudoC-result/sub_415044.c; ghidra fcn.00415044.c; disasm 0x415044
    // cdecl (caller cleanup, 2 slots): s0 = output stream (CGameOutput*: CWorld+0x4ce at the only call site 0x43b2bb),
    // s1 = command object (CCommand*, the arg of sub_43b297). Writes the command type and the command to the stream
    // if the command's slot +0x50 (type byte) is nonzero. Returns s0 (eax = ebx @0x41507e).
    /** Writes the command type byte and command body to the stream if its type is nonzero. */
    writeCommand(command: any): any {
        // 0x41504f..0x415053: mov ecx,esi; mov edx,[esi]; call [edx+0x50]
        let eax: any = command.getFactoryId();
        if ((eax & 0xff) !== 0) {                                // 0x415056: test al,al; je 0x41507e
            // 0x41505a..0x41505e: mov ecx,ebx; mov edx,[ebx]; call [edx]
            this.beginWrite();
            // 0x415060..0x415064: mov ecx,esi; mov edx,[esi]; call [edx+0x50]
            eax = command.getFactoryId();
            // 0x415067..0x41506c: push eax; mov ecx,ebx; mov edx,[ebx]; call [edx+0x8]
            // (slot +0x50 is al-only for most CCommand classes; the callee, e.g. CGameOutput_Text sub_405400, reads
            // only the low byte: movsx eax, byte [ebp+0x8] @0x405407)
            this.writeInt8(eax);
            // 0x41506f..0x415074: push ebx; mov ecx,esi; mov edx,[esi]; call [edx+0x4c]
            command.writeToStream(this);
            // 0x415077..0x41507b: mov ecx,ebx; mov edx,[ebx]; call [edx+0x14]
            this.endWrite();
        }
        return this;                                              // 0x41507e: mov eax, ebx; 0x415083: ret
    }
}
