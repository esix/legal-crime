// CRefItem_48e4a4 — vtable 0x48e4a4, size 0x14, base CRefItem (docs/specs/structs/Network.md "CRefItem_48e4a4").
// CRefItem tag 1. Fields (_layouts.json "CRefItem_48e4a4"): field_0x8 = timestamp (init -5000), field_0xc = owned
// object (deleted by the dtor), field_0x10 = int32 compared by sub_45f315.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
// </imports>

// vtable 0x48e4a4
export class CRefItem_48e4a4 extends CRefItem {
    // Port of sub_45f570 — PseudoC-result/sub_45f570.c; ghidra fcn.0045f570.c; disasm 0x45f570
    // Deleting dtor (vtable 0x48e4a4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            this.destructRefItem48e4a4();                                // 0x45f57a..0x45f57c: mov ecx, ebx; call sub_45f2f0
            if ((flags & 0x1) !== 0) {                         // 0x45f581..0x45f585: test byte [ebp+0x8], 0x1; je 0x45f590
                crtOperatorDelete(this);                            // 0x45f587..0x45f58d: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                                         // 0x45f590: mov eax, ebx; 0x45f594: ret 0x4
    }

    // Port of sub_45f2c0 — PseudoC-result/sub_45f2c0.c; ghidra fcn.0045f2c0.c; disasm 0x45f2c0
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0xc, s1 → +0x10. Returns this.
    /** Constructor (CRefItem_48e4a4). */
    initRefItem48e4a4(s0: any, s1: any): any {
        this.initRefItem(0x1);                               // 0x45f2c6..0x45f2ca: push 0x1; mov ecx, ebx; call sub_4176c0 (CRefItem tag 1)
        setClass(this, CRefItem_48e4a4);                             // 0x45f2cf: mov dword [ebx], 0x48e4a4
        this.field_0x8 = 0xffffec78 | 0;                     // 0x45f2d5: mov dword [ebx+0x8], 0xffffec78 (-5000)
        this.field_0xc = s0;                                 // 0x45f2dc..0x45f2df: mov eax, [ebp+0x8]; mov [ebx+0xc], eax
        this.field_0x10 = s1 | 0;                            // 0x45f2e2..0x45f2e5: mov eax, [ebp+0xc]; mov [ebx+0x10], eax
        return this;                                         // 0x45f2e8: mov eax, ebx; 0x45f2ec: ret 0x8
    }

    // Port of sub_45f2f0 — PseudoC-result/sub_45f2f0.c; ghidra fcn.0045f2f0.c; disasm 0x45f2f0
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Deletes the object at +0xc, then the CRefItem base dtor.
    // Returns the base dtor's eax.
    /** Destructor (CRefItem_48e4a4); does not free the object. */
    destructRefItem48e4a4(): any {
        setClass(this, CRefItem_48e4a4);                             // 0x45f2f6: mov dword [ebx], 0x48e4a4
        const eax = this.field_0xc;                          // 0x45f2fc: mov eax, [ebx+0xc]
        if (eax !== 0) {                                    // 0x45f2ff..0x45f301: test eax, eax; je 0x45f30b
            eax.destroy(0x1);                      // 0x45f303..0x45f309: push 0x1; mov ecx, eax; mov eax, [eax]; call [eax] (deleting dtor)
        }
        return this.destructRefItem();                             // 0x45f30b..0x45f30d: mov ecx, ebx; call sub_417710; 0x45f314: ret
    }

    // Port of sub_45f315 — PseudoC-result/sub_45f315.c; ghidra fcn.0045f315.c; disasm 0x45f315
    // __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet. Returns 1 if the packet is a type-0x40
    // record (sub_43f770) whose dword equals +0x10, else 0.
    /** Returns 1 if the packet is a type-0x40 record whose id equals this item's id. */
    matchesAckPacket(packet: any): any {
        // [ebp-0x4]: int32 out-param; only read below after sub_43f770 returned nonzero (it is then written)
        const var_4 = localRef(0);
        // 0x45f31e..0x45f325: lea eax, [ebp-0x4]; push eax; mov ecx, [ebp+0x8]; call sub_43f770
        if (packet.readMsg40(var_4) !== 0) {                  // 0x45f32a..0x45f32c: test eax, eax; je 0x45f344
            // 0x45f32e..0x45f337: mov eax, [ebp-0x8]; mov eax, [eax+0x10]; cmp eax, [ebp-0x4]; jne 0x45f344
            if (this.field_0x10 === var_4.get()) {
                return 0x1;                                 // 0x45f339: mov eax, 0x1; 0x45f341: ret 0x4
            }
        }
        return 0;                                           // 0x45f344: xor eax, eax; 0x45f349: ret 0x4
    }

    // Port of sub_45f350 — PseudoC-result/sub_45f350.c; ghidra fcn.0045f350.c; disasm 0x45f350
    // __thiscall (ecx = this), plain ret. When more than 5000 ms (0x1388) have passed since +0x8, builds a CBuffer256 copy
    // of the packet at +0xc (payload and 16-byte address block) and hands it to the communication object returned by
    // sub_419160(app); on success +0x8 = current time.
    /** Resends a copy of the stored packet when 5000 ms have passed since the last send. */
    resendIfDue(): any {
        // [ebp-0x14..ebp-0x5]: 16-byte local copied from/to CBuffer256 +0x10c (sub_41f0b0 / sub_4191e0, memcpy 0x10).
        // Held as bytes because both copies are byte copies of the CBuffer256 Int8Array(16) field (_layouts.json).
        const var_14 = new Int8Array(0x10);
        const edi = G.data_477994.getListCommunication();              // 0x45f35b..0x45f366: mov ecx, [0x477994]; call sub_419160; mov edi, eax
        let eax: any = readTickCount();                             // 0x45f368: call sub_408b87
        const ecx_1 = (this.field_0x8 + 0x1388) | 0;         // 0x45f36d..0x45f370: mov ecx, [esi+0x8]; add ecx, 0x1388
        if ((eax | 0) <= ecx_1) {                           // 0x45f376..0x45f378: cmp eax, ecx; jle 0x45f3f5 (signed)
            return eax;                                     // 0x45f3f5..0x45f3fb: ret (eax = sub_408b87 result)
        }
        let ebx: any = crtOperatorNew(0x11c);                        // 0x45f37a..0x45f387: push 0x11c; call operator new; add esp, 0x4; mov ebx, eax
        if (ebx !== 0) {                                    // 0x45f389..0x45f38b: test ebx, ebx; je 0x45f396
            zeroInit(ebx, 'CBuffer256');                    // decision X2: new memory is zero-filled (ctor sub_43e618 = CBuffer256)
            ebx = ebx.initBuffer256();                          // 0x45f38d..0x45f394: mov ecx, ebx; call sub_43e618; mov ebx, eax
        }
        if (ebx === 0) {                                    // 0x45f396..0x45f398: test ebx, ebx; je 0x45f3f5
            return ebx;                                     // 0x45f3f5..0x45f3fb: ret (eax = ebx = 0)
        }

        // 0x45f39a..0x45f39d: lea ecx, [esi+0xc]; mov [ebp-0x4], ecx (var_4 = &this->field_0xc)
        const r_d0 = this.field_0xc.getPayloadLength();             // 0x45f3a0..0x45f3a2: mov ecx, [ecx]; call sub_4421d0; 0x45f3a7: push eax (s1)
        const r_f0 = this.field_0xc.getPayloadBytes();             // 0x45f3a8..0x45f3ad: mov ecx, [ebp-0x4]; mov ecx, [ecx]; call sub_4421f0; 0x45f3b2: push eax (s0)
        ebx.loadRawPayload(r_f0, r_d0);                        // 0x45f3b3..0x45f3b5: mov ecx, ebx; call sub_43f5a5
        // 0x45f3ba..0x45f3c3: lea ecx, [ebp-0x14]; push ecx; mov edx, [ebp-0x4]; mov ecx, [edx]; call sub_41f0b0
        copyPacketPeerAddress(this.field_0xc, var_14);
        ebx.setPeerAddress(var_14);                            // 0x45f3c8..0x45f3ce: lea ecx, [ebp-0x14]; push ecx; mov ecx, ebx; call sub_4191e0
        eax = edi.queueOutgoingMessage(ebx);                         // 0x45f3d3..0x45f3d6: push ebx; mov ecx, edi; call sub_4420a5
        if (eax === 0) {                                    // 0x45f3db..0x45f3dd: test eax, eax; jne 0x45f3ed
            if (ebx !== 0) {                                // 0x45f3df..0x45f3e1: test ebx, ebx; je 0x45f3f5
                // 0x45f3e3..0x45f3e9: push 0x1; mov ecx, ebx; mov eax, [ebx]; call [eax] (deleting dtor)
                eax = ebx.destroy(0x1);
            }
            return eax;                                     // 0x45f3eb: jmp 0x45f3f5; 0x45f3fb: ret
        }
        eax = readTickCount();                                 // 0x45f3ed: call sub_408b87
        this.field_0x8 = eax | 0;                            // 0x45f3f2: mov [esi+0x8], eax
        return eax;                                         // 0x45f3f5..0x45f3fb: ret
    }
}
