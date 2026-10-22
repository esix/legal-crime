// CGameInput_Packet — vtable 0x476514, base CGameInput 0x4764a0, size 0x114 (UIObjectsSmall.md §16.4;
// _layouts.json "CGameInput_Packet"). Fields: +0x8 ptr comm object (CApp+0xe0), +0xc int8[0x104] packet data,
// +0x110 int32 read cursor.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`),
// as in free_402000.js sub_404fd8; scalar out-params are refs (`.set`) (§4).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { localRef } from "../runtime/mem.js";
import { CGameInput, setClass } from "./classes.ts";
import { memmove, sprintf, sscanf, crtOperatorDelete } from "./crt.js";
import { measureNextToken } from "./free_402000.js";
import { createObjectByTypeId } from "./free_427c28.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    // Port of sub_404f58 — PseudoC-result/sub_404f58.c; ghidra fcn.00404f58.c (absent); disasm 0x404f58
    // vtable 0x476514 slot +0x8 (fetch packet). __thiscall (ecx = this), plain `ret` (0 stack slots).
    // The `push eax` @0x404f5b only reserves the local [ebp-4] (out-param of the receive call); it is not a param.
    beginRead(): any {
        // UNVERIFIED: [ebp-4] starts as the caller's stale eax (push eax @0x404f5b); 0 here. It is only read after
        // the receive call below, which is expected to write it.
        const var_4 = localRef(0);                          // [ebp-4]; 0x404f60..0x404f63: lea ecx,[ebp-4]; push ecx
        const esi = this.field_0x8;                          // 0x404f64: mov esi, [ebx+0x8]
        // 0x404f67..0x404f6b: mov ecx, esi; mov edx, [esi]; call [edx+0x1c] (receive packet into &var_4)
        const eax = esi.receiveGamePacket(var_4);
        if (eax === 0) {                                    // 0x404f6e..0x404f70: test eax,eax; je 0x404fb1
            return 0;                                       // 0x404fb1: xor eax, eax
        }
        const len = var_4.get().getPayloadLength();                // 0x404f72..0x404f75: mov ecx,[ebp-4]; call sub_405230 (pkt+0x108)
        // 0x404f7a: push eax (n)
        const src = var_4.get().getPayloadBuffer();                // 0x404f7b..0x404f7e: mov ecx,[ebp-4]; call sub_405250 (pkt+0x8)
        // 0x404f83: push eax (src); 0x404f84..0x404f87: lea ecx,[ebx+0xc]; push ecx (dst)
        memmove(this.field_0xc, src, len);                // 0x404f88: call sub_469380 (memmove; args popped @0x404fa6)
        const esi_2 = var_4.get().getPayloadLength() | 0;          // 0x404f8d..0x404f95: mov ecx,[ebp-4]; call sub_405230; mov esi, eax
        if (var_4.get() !== 0) {                            // 0x404f97..0x404f9b: cmp dword [ebp-4], 0; je 0x404fa6
            const ecx = var_4.get();                        // 0x404f9f: mov ecx, [ebp-4]
            ecx.destroy(1);                        // 0x404f9d..0x404fa4: push 1; mov edx,[ecx]; call [edx] (deleting dtor)
        }
        // 0x404fa6: add esp, 0xc
        if (esi_2 < 0) {                                    // 0x404fa9..0x404fab: test esi,esi; js 0x404fb1 (signed)
            return 0;                                       // 0x404fb1: xor eax, eax
        }
        if (esi_2 === 0) {                                  // 0x404fad..0x404faf: test esi,esi; jne 0x404fb9
            return 0;                                       // 0x404fb1: xor eax, eax
        }
        this.field_0x110 = 1;                                // 0x404fb9: mov dword [ebx+0x110], 0x1
        // 0x404fc3: mov byte [ebx+esi+0xd], 0  (= field_0xc[esi + 1]; no bounds check in the original)
        this.field_0xc[esi_2 + 1] = 0;
        return 1;                                           // 0x404fc8: mov eax, 0x1
    }

    // Port of sub_404fd3 — PseudoC-result/sub_404fd3.c; ghidra fcn.00404fd3.c (absent); disasm 0x404fd3
    // vtable 0x476514 slot +0x4: empty, plain `ret`. No register/stack inputs (ecx not read).
    // Vtable-slot target: takes ecx first although the body never reads it (_conventions.md §7a Q1).
    endRead(): any {
        // 0x404fd6..0x404fd7: pop ebp; ret
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_405012 — PseudoC-result/sub_405012.c; ghidra fcn.00405012.c (absent); disasm 0x405012
    // vtable 0x476514 slot +0x18 (read byte). __thiscall (ecx = this), ret 4: s0 = char* out (byte store @0x405040).
    // Returns the token length from sub_404fd8 (eax after `add [ecx], eax` @0x405055).
    readInt8(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const var_8 = localRef(0);                          // [ebp-8]; 0x40501b..0x40501e: lea eax,[ebp-8]; push eax
        // 0x40501f: push 0x476461 (" %d "); 0x405024..0x405031: lea eax,[ebx+0x110]; ecx = [eax] + ebx + 0xc; push ecx
        // 0x405032: mov [ebp-4], eax (= &this->field_0x110)
        sscanf(this.field_0xc.subarray(this.field_0x110), 0x476461, var_8); // 0x405035: call sub_46a404 (sscanf)
        const al = var_8.get() & 0xff;                      // 0x40503a: mov al, byte [ebp-8]
        out.set((al << 24) >> 24);                         // 0x40503d..0x405040: mov ecx,[ebp+8]; mov byte [ecx], al (PseudoC char*)
        // 0x405042..0x40504c: eax = [ebp-4]; ecx = [eax] + ebx + 0xc; push ecx
        const eax = measureNextToken(this.field_0xc.subarray(this.field_0x110)); // 0x40504d: call sub_404fd8
        this.field_0x110 = (this.field_0x110 + eax) | 0;      // 0x405052..0x405055: mov ecx,[ebp-4]; add [ecx], eax
        // 0x405057: add esp, 0x10
        return eax;                                         // eax = sub_404fd8 result
    }

    // Port of sub_405061 — PseudoC-result/sub_405061.c; ghidra fcn.00405061.c (absent); disasm 0x405061
    // vtable 0x476514 slot +0x10 (read int16). __thiscall (ecx = this), ret 4: s0 = int16* out (word store @0x405090).
    // Returns the token length from sub_404fd8.
    readInt16(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const var_8 = localRef(0);                          // [ebp-8]; 0x40506a..0x40506d: lea eax,[ebp-8]; push eax
        // 0x40506e: push 0x476461 (" %d "); 0x405073..0x405080: ecx = [ebx+0x110] + ebx + 0xc; push ecx
        // 0x405081: mov [ebp-4], eax (= &this->field_0x110)
        sscanf(this.field_0xc.subarray(this.field_0x110), 0x476461, var_8); // 0x405084: call sub_46a404 (sscanf)
        const ax = var_8.get() & 0xffff;                    // 0x405089: mov ax, word [ebp-8]
        out.set((ax << 16) >> 16);                         // 0x40508d..0x405090: mov ecx,[ebp+8]; mov word [ecx], ax (PseudoC int16_t*)
        // 0x405093..0x40509d: eax = [ebp-4]; ecx = [eax] + ebx + 0xc; push ecx
        const eax = measureNextToken(this.field_0xc.subarray(this.field_0x110)); // 0x40509e: call sub_404fd8
        this.field_0x110 = (this.field_0x110 + eax) | 0;      // 0x4050a3..0x4050a6: mov ecx,[ebp-4]; add [ecx], eax
        // 0x4050a8: add esp, 0x10
        return eax;                                         // eax = sub_404fd8 result
    }

    // Port of sub_4050b2 — PseudoC-result/sub_4050b2.c; ghidra fcn.004050b2.c (absent); disasm 0x4050b2
    // vtable 0x476514 slot +0x14 (read int32). __thiscall (ecx = this), ret 4: s0 = int32* out (dword store @0x4050e0).
    // Returns the token length from sub_404fd8.
    readInt32(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const var_8 = localRef(0);                          // [ebp-8]; 0x4050bb..0x4050be: lea eax,[ebp-8]; push eax
        // 0x4050bf: push 0x476466 (" %ld "); 0x4050c4..0x4050d1: ecx = [ebx+0x110] + ebx + 0xc; push ecx
        // 0x4050d2: mov [ebp-4], eax (= &this->field_0x110)
        sscanf(this.field_0xc.subarray(this.field_0x110), 0x476466, var_8); // 0x4050d5: call sub_46a404 (sscanf)
        const eax_1 = var_8.get() | 0;                      // 0x4050da: mov eax, dword [ebp-8]
        out.set(eax_1);                                    // 0x4050dd..0x4050e0: mov ecx,[ebp+8]; mov dword [ecx], eax (PseudoC int32_t*)
        // 0x4050e2..0x4050ec: eax = [ebp-4]; ecx = [eax] + ebx + 0xc; push ecx
        const eax = measureNextToken(this.field_0xc.subarray(this.field_0x110)); // 0x4050ed: call sub_404fd8
        this.field_0x110 = (this.field_0x110 + eax) | 0;      // 0x4050f2..0x4050f5: mov ecx,[ebp-4]; add [ecx], eax
        // 0x4050f7: add esp, 0x10
        return eax;                                         // eax = sub_404fd8 result
    }

    // Port of sub_405101 — PseudoC-result/sub_405101.c; ghidra fcn.00405101.c (absent); disasm 0x405101
    // vtable 0x476514 slot +0xc (read length-prefixed string). __thiscall (ecx = this), ret 4: s0 = char* dst buffer
    // (byte view). Skips spaces (cursor < 0xff, signed), copies field_0xc[cur] bytes from field_0xc[cur+1..] to dst,
    // NUL-terminates dst. Returns the sign-extended length byte (eax from movsx @0x405160).
    readString(dest: any): any {
        let eax: any = this.field_0x110;                          // 0x40510a: mov eax, [ebx+0x110]
        // 0x405110..0x40511c: cmp byte [eax+ebx+0xc], 0x20; jne 0x40513b; cmp eax, 0xff; jge 0x40513b (signed)
        if (this.field_0xc[eax] === 0x20 && eax < 0xff) {
            do {
                this.field_0x110 = (this.field_0x110 + 1) | 0; // 0x40511e..0x405124: lea ecx,[ebx+0x110]; inc dword [ecx]
                eax = this.field_0x110;                      // 0x405126: mov eax, [ecx]
                if (this.field_0xc[eax] !== 0x20) {          // 0x405128..0x40512d: cmp byte [eax+ebx+0xc], 0x20; jne 0x40513b
                    break;
                }
            } while (this.field_0x110 < 0xff);               // 0x40512f..0x405139: cmp dword [ebx+0x110], 0xff; jl 0x405124 (signed)
        }
        const cur = this.field_0x110;                        // 0x40513b..0x405143: eax = [ebx+0x110] + ebx; mov [ebp-4], eax
        const len = this.field_0xc[cur];                     // 0x405146: movsx eax, byte [eax+0xc] (Int8Array: signed); push eax
        // 0x40514b..0x405151: eax = [ebp-4] + 0xd; push eax (src = field_0xc + cur + 1); 0x405152: push [ebp+8] (dst)
        // UNVERIFIED: a negative length byte is pushed sign-extended, i.e. a huge size_t count to memmove.
        memmove(dest, this.field_0xc.subarray(cur + 1), len); // 0x405155: call sub_469380 (memmove)
        // 0x40515a..0x405160: mov eax,[ebx+0x110]; movsx eax, byte [eax+ebx+0xc]
        const eax_2 = this.field_0xc[this.field_0x110];
        // 0x405165..0x405168: mov ecx,[ebp+8]; mov byte [eax+ecx], 0
        // UNVERIFIED: for a negative length the original writes before dst; a typed-array store at a negative index is a no-op.
        dest[eax_2] = 0;
        // 0x40516c: add esp, 0xc
        return eax_2;                                       // eax = movsx length byte
    }

    // Port of sub_4051a7 — PseudoC-result/sub_4051a7.c; ghidra fcn.004051a7.c (absent); disasm 0x4051a7
    // vtable 0x476514 slot +0x20 (debug dump). __thiscall (ecx = this, spilled to [ebp-0x404]), plain `ret`.
    // Returns the second sub_437280 call's eax (no eax write after it; add esp @0x405210).
    dumpDebug(): any {
        const var_400 = new Int8Array(0x400);               // stack char[0x400] at [ebp-0x400..ebp-0x1]
        // 0x4051b6..0x4051c0: eax = [ebp-0x404]; movsx eax, byte [eax+0xc]; cwde (no change: already sign-extended)
        const eax = this.field_0xc[0];
        // 0x4051c1..0x4051cd: push eax; push 0x476488 ("Packet Data len: %ld"); lea eax,[ebp-0x400]; push eax
        sprintf(var_400, 0x476488, eax);                 // 0x4051ce: call sub_46956c (sprintf)
        appendErrorLog(var_400, 0x123);                         // 0x4051d3..0x4051df: push 0x123; lea eax,[ebp-0x400]; push eax; call sub_437280
        // 0x4051e4..0x4051f9: eax = [ebp-0x404] + 0xd; push eax; push 0x47647d ("Data: (%s)"); lea eax,[ebp-0x400]; push eax
        sprintf(var_400, 0x47647d, this.field_0xc.subarray(1)); // 0x4051fa: call sub_46956c (sprintf)
        // 0x4051ff..0x40520b: push 0x125; lea eax,[ebp-0x400]; push eax; call sub_437280
        const eax_2 = appendErrorLog(var_400, 0x125);
        // 0x405210: add esp, 0x28
        return eax_2;
    }

    // Port of sub_405176 — PseudoC-result/sub_405176.c; ghidra fcn.00405176.c; disasm 0x405176
    // ctor. __thiscall (ecx = this), ret 8: s0 = CWorld* (pushed to sub_404ca0), s1 = comm object (+0x8).
    // Returns ecx after sub_404ca0, which leaves ecx = this (sub_404ca0 only uses edx/eax, 0x404ca3..0x404cb1).
    /** Constructor (CGameInput_Packet). */
    initGameInputPacket(arg2: any, arg3: any): any {
        this.initGameInput(arg2);                              // 0x40517c..0x405181: push [ebp+8]; mov ecx, ebx; call sub_404ca0
        setClass(this, CGameInput_Packet);                             // 0x405186: mov dword [ebx], 0x476514
        this.field_0x8 = arg3;                               // 0x40518c..0x40518f: mov eax,[ebp+0xc]; mov [ebx+0x8], eax
        return this;                                        // 0x405192: mov eax, ecx (ecx = this, unchanged by sub_404ca0)
    }

    // Port of sub_414fd0 — PseudoC-result/sub_414fd0.c; ghidra fcn.00414fd0.c; disasm 0x414fd0
    // cdecl (caller cleanup, 2 slots): s0 = input stream (CGameInput*: CWorld+0x4d2 at the only call site 0x43b376),
    // s1 = ref to a CCommand* out-param ([ebp-0xc] of sub_43b354). Reads a command type byte from the stream, creates
    // the command with sub_42fe20, loads it from the stream, and deletes it again if its slot +0x5c returns 0.
    // Returns s0 (eax = ebx @0x41503c).
    /** Reads a command from the packet stream, creating and loading it; deletes it if rejected. */
    readCommand(commandOut: any): any {
        // [ebp-0x4]: frame slot created by `push eax` @0x414fd3 (initial value = caller's stale eax).
        // Its initial value (the stale eax) is never observed: s0 is always a CGameInput_Packet (CWorld +0x4d2 is
        // written only at 0x43a302 / 0x43a562 with the result of its ctor sub_405176; no class derives from 0x476514),
        // whose slot +0x18 sub_405012 always stores the low byte (0x405040: mov byte [ecx], al), and sub_42fe20 reads
        // only that byte (0x42fe29: mov bl, byte [ebp+0x8], its only access to the slot). 0 here.
        const var_4 = localRef(0);
        commandOut.set(0);                                              // 0x414fdc..0x414fde: xor ecx,ecx; mov [esi], ecx
        // 0x414fe0..0x414fe4: mov ecx,ebx; mov edx,[ebx]; call [edx+0x8]
        let eax: any = this.beginRead();
        if ((eax & 0xffff) !== 0) {                              // 0x414fe7: test ax,ax; je 0x41503c
            // 0x414fec..0x414ff4: lea ecx,[ebp-0x4]; push ecx; mov ecx,ebx; mov edx,[ebx]; call [edx+0x18]
            this.readInt8(var_4);
            // 0x414ff7..0x414ffa: push [ebp-0x4]; call 0x42fe20 (cdecl; its slot is popped by add esp,0x4 @0x41501e)
            eax = createObjectByTypeId(var_4.get());
            commandOut.set(eax);                                        // 0x414fff: mov [esi], eax
            // 0x415001..0x415005: mov ecx,ebx; mov edx,[ebx]; call [edx]
            eax = this.getWorld();
            // 0x415007..0x41500c: push eax; mov ecx,[esi]; mov edx,[ecx]; call [edx+0x20]
            let ecx: any = commandOut.get();
            ecx.setWorld(eax);
            // 0x41500f..0x415014: push ebx; mov ecx,[esi]; mov edx,[ecx]; call [edx+0x48]
            ecx = commandOut.get();
            ecx.readFromStream(this);
            // 0x415017..0x41501b: mov ecx,ebx; mov edx,[ebx]; call [edx+0x4]
            this.endRead();
            // 0x41501e: add esp, 0x4 (pops the sub_42fe20 argument)
            // 0x415021..0x415025: mov ecx,[esi]; mov edx,[ecx]; call [edx+0x5c]
            ecx = commandOut.get();
            eax = ecx.validateCommand();
            if (eax === 0) {                                     // 0x415028: test eax,eax; jne 0x41503c
                crtOperatorDelete(commandOut.get());                           // 0x41502c..0x41502e: push [esi]; call 0x46af0c (operator delete)
                commandOut.set(0);                                      // 0x415033: mov dword [esi], 0x0
                // 0x415039: add esp, 0x4
            }
        }
        return this;                                              // 0x41503c: mov eax, ebx; 0x415043: ret
    }
}

