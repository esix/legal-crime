// CRefItem_48d48c — vtable 0x48d48c, size 0x114, base CRefItem.
// List item of the CApp-owned message lists managed by sub_43c505..sub_43c6e0 (CRefItem tag 1).
// Fields: text (+0x8) = char[0x100] (Int8Array), creationTick (+0x108) = GetTickCount at
// construction, location (+0x10c) = int32 written as two words by the ctor (setLo16/setHi16, overlap group
// +0x10c..+0x10f), messageKind (+0x110) = int32.
// <imports>
import { hi16s, lo16s, setHi16, setLo16 } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// vtable 0x48d48c
export class CRefItem_48d48c extends CRefItem {
    // Original: sub_43c740 at 0x43c740
    // Deleting dtor (vtable 0x48d48c slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48d48c);                               // 0x43c74a: mov dword [ebx], 0x48d48c
            this.destructRefItem();                                      // 0x43c750..0x43c752: mov ecx, ebx; call sub_417710 (CRefItem dtor)
            if ((flags & 0x1) !== 0) {                               // 0x43c757..0x43c75b: test byte [ebp+0x8], 1; je 0x43c766
                crtOperatorDelete(this);                                  // 0x43c75d..0x43c763: push ebx; call sub_46af0c (operator delete); add esp, 4
            }
        return this;                                               // 0x43c766: mov eax, ebx
    }

    // Original: sub_43c790 at 0x43c790
    // __thiscall (ecx = this), plain ret. Returns dword +0x110.
    /** Returns the message kind/category (+0x110) used to pick its color. */
    getMessageKind(): any {
        return this.messageKind;                                 // 0x43c797..0x43c79a: mov eax, [ebp-4]; mov eax, dword [eax+0x110]
    }

    // Original: sub_43c7b0 at 0x43c7b0
    // __thiscall (ecx = this), plain ret. Returns &this+8 = the embedded char[0x100] (text (+0x8) byte array, §12b:
    // a pointer to the start of the array is the array itself).
    /** Returns the message text buffer (+0x8). */
    getMessageText(): any {
        return this.text;                                   // 0x43c7b7..0x43c7ba: mov eax, [ebp-4]; add eax, 8
    }

    // Original: sub_43c7d0 at 0x43c7d0
    // __thiscall (ecx = this), plain ret. Returns dword +0x108 (tick count stored by the ctor).
    /** Returns the GetTickCount value recorded when the message was created (+0x108). */
    getCreationTick(): any {
        return this.creationTick;                                 // 0x43c7d7..0x43c7da: mov eax, [ebp-4]; mov eax, dword [eax+0x108]
    }

    // Original: sub_43c4b0 at 0x43c4b0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = source string (char*), s1 = packed dword
    // (low word → word +0x10c, high word → word +0x10e; _abi.json packed_slots [1]), s2 = int32 → +0x110.
    // Returns this.
    /** Constructor (CRefItem_48d48c). */
    initRefItem48d48c(srcText: any, packedLoc: any, kind: any): any {
        this.initRefItem(1);                                       // 0x43c4b6..0x43c4ba: push 1; mov ecx, ebx; call sub_4176c0 (CRefItem ctor, tag 1)
        setClass(this, CRefItem_48d48c);                                   // 0x43c4bf: mov dword [ebx], 0x48d48c
        // 0x43c4c5..0x43c4cc: push [ebp+0x8]; lea eax, [ebx+0x8]; push eax; call sub_469210 (strcpy; cleaned @0x43c4fb)
        // UNVERIFIED: original can overflow text (+0x8) (char[0x100]) here (unbounded strcpy)
        strcpy(this.text, srcText);
        // 0x43c4d1..0x43c4d5: mov ax, word [ebp+0xc]; mov word [ebx+0x10c], ax
        this.location = setLo16(this.location, lo16s(packedLoc));
        // 0x43c4dc..0x43c4e0: mov ax, word [ebp+0xe]; mov word [ebx+0x10e], ax
        this.location = setHi16(this.location, hi16s(packedLoc));
        this.messageKind = kind | 0;                                 // 0x43c4e7..0x43c4ea: mov eax, [ebp+0x10]; mov [ebx+0x110], eax
        this.creationTick = readTickCount() | 0;                       // 0x43c4f0..0x43c4f5: call sub_408b87 (GetTickCount); mov [ebx+0x108], eax
        return this;                                               // 0x43c4fe: mov eax, ebx
    }
}

