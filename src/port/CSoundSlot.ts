// CSoundSlot.js — CSoundSlot (non-polymorphic, size 0x108; Audio.md §5). 205 (0xcd) of them are embedded
// in CApp+0xe8 (CApp.md; vector ctor sub_46b8e8 @0x41935d, vector dtor sub_46b7c4 @0x41ee29).
// Strict port of: sub_408550, sub_408570, sub_4085b3, sub_4085f6, sub_408780, sub_408810, sub_408980,
// sub_4089a0, sub_408a40, sub_41ee10, sub_41ee40.
//
// Fields (_layouts.json "CSoundSlot"): field_0x0 (+0x0, i8[0x100] wave path, C string),
// field_0x100 (+0x100, ptr → WAVEFORMATEX HGLOBAL block from sub_439fa0), field_0x104 (+0x104, ptr →
// IDirectSoundBuffer COM host object).
//
// Representations used in this file:
//  - `this` used as a char* (sprintf destination @0x40861f, filename arg of sub_439fa0 @0x40863b/@0x40886f)
//    is the slot object itself (§12b: a pointer to offset 0 of a struct is the object itself; it resolves
//    to the char[] member field_0x0).
//  - `&this->field_0x100` / `&this->field_0x104` out-params are `ref(this, 'field_0x100'/'field_0x104')`
//    (§4, Audio.md §5 "Pointer-to-field uses").
//  - Stack-local DWORD out-params ([ebp-N]) are `localRef(0)` (§4).
//  - The stack-local DSBUFFERDESC ([ebp-0x1c], 0x14 bytes) is `zeroInit({}, 'DSBUFFERDESC')`
//    (_layouts.json "DSBUFFERDESC": dwSize +0x0, dwFlags +0x4, dwBufferBytes +0x8, dwReserved +0xc,
//    lpwfxFormat +0x10), then memset by the original exactly as written.
//  - COM slot names (DirectX 5 SDK order). IDirectSound: +0xc CreateSoundBuffer. IDirectSoundBuffer:
//    +0x8 Release, +0x24 GetStatus, +0x2c Lock, +0x30 Play, +0x34 SetCurrentPosition, +0x3c SetVolume,
//    +0x48 Stop, +0x4c Unlock, +0x50 Restore.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, ref } from "../runtime/mem.js";
import { GlobalFree } from "../runtime/win32.js";
import { sub_469380, sub_46956c, sub_46af0c, sub_46b37c, sub_46b7c4 } from "./crt.js";
import { sub_439fa0 } from "./free_4399f3.js";
// </imports>

// CSoundSlot has no vtable; its member functions are methods of this class. zeroInit(obj, 'CSoundSlot') gives an object its prototype.
export class CSoundSlot {
    [key: string]: any;   // fields are not declared yet
}

// Port of sub_408550 — PseudoC-result/sub_408550.c; ghidra (absent); disasm 0x408550
// CSoundSlot ctor (vector-ctor callback, pushed @0x419347). ecx = this, plain `ret`. Returns this.
export function sub_408550(ecx: any) {
    const edx = ecx;                         // 0x408553: mov edx, ecx
    edx.field_0x0[0] = 0;                    // 0x408555: mov byte [edx], 0
    edx.field_0x100 = 0;                     // 0x408558..0x40855a: xor eax,eax; mov [edx+0x100], eax
    edx.field_0x104 = 0;                     // 0x408560: mov [edx+0x104], eax
    return edx;                              // 0x408566: mov eax, edx
}

// Port of sub_408570 — PseudoC-result/sub_408570.c; ghidra fcn.00408570.c; disasm 0x408570
// Release: Stop, Release the buffer, free the format block. Byte-identical body to sub_4085b3
// (Audio.md §5). ecx = this, plain `ret`.
export function sub_408570(ecx: any) {
    const ebx = ecx;                         // 0x408574: mov ebx, ecx
    sub_408a40(ebx);                         // 0x408576..0x408578: mov ecx,ebx; call sub_408a40
    let eax: any = ebx.field_0x104;               // 0x40857d: mov eax, [ebx+0x104]
    if (eax) {                               // 0x408583..0x408585: test eax,eax; je 0x40858d
        eax.vt8();                // 0x408587..0x40858a: push eax; call [vtbl+0x8] (IDirectSoundBuffer::Release)
    }
    eax = 0;                                 // 0x40858d: xor eax, eax
    ebx.field_0x104 = eax;                   // 0x40858f: mov [ebx+0x104], eax
    const ecx_1 = ebx.field_0x100;           // 0x408595: mov ecx, [ebx+0x100]
    if (ecx_1) {                             // 0x40859b..0x40859d: test ecx,ecx; je 0x4085b0
        eax = GlobalFree(ecx_1);             // 0x40859f..0x4085a0: push ecx; call [0x401ef4] (GlobalFree)
        ebx.field_0x100 = 0;                 // 0x4085a6: mov dword [ebx+0x100], 0
    }
    return eax;                              // 0x4085b0..0x4085b2: eax = 0 or GlobalFree's result
}

// Port of sub_4085b3 — PseudoC-result/sub_4085b3.c; ghidra fcn.004085b3.c; disasm 0x4085b3
// Second copy of the Release body (Audio.md §5). ecx = this, plain `ret`.
export function sub_4085b3(ecx: any) {
    const ebx = ecx;                         // 0x4085b7: mov ebx, ecx
    sub_408a40(ebx);                         // 0x4085b9..0x4085bb: mov ecx,ebx; call sub_408a40
    let eax: any = ebx.field_0x104;               // 0x4085c0: mov eax, [ebx+0x104]
    if (eax) {                               // 0x4085c6..0x4085c8: test eax,eax; je 0x4085d0
        eax.release();                // 0x4085ca..0x4085cd: push eax; call [vtbl+0x8] (IDirectSoundBuffer::Release)
    }
    eax = 0;                                 // 0x4085d0: xor eax, eax
    ebx.field_0x104 = eax;                   // 0x4085d2: mov [ebx+0x104], eax
    const ecx_1 = ebx.field_0x100;           // 0x4085d8: mov ecx, [ebx+0x100]
    if (ecx_1) {                             // 0x4085de..0x4085e0: test ecx,ecx; je 0x4085f3
        eax = GlobalFree(ecx_1);             // 0x4085e2..0x4085e3: push ecx; call [0x401ef4] (GlobalFree)
        ebx.field_0x100 = 0;                 // 0x4085e9: mov dword [ebx+0x100], 0
    }
    return eax;                              // 0x4085f3..0x4085f5: eax = 0 or GlobalFree's result
}

// Port of sub_4085f6 — PseudoC-result/sub_4085f6.c; ghidra fcn.004085f6.c; disasm 0x4085f6
// Load(name, IDirectSound*). ecx = this, s0 = name (char*), s1 = IDirectSound*; `ret 8`.
// Returns 0 on success, 1..5 on error (Audio.md §5 notes).
export function sub_4085f6(ecx: any, s0: any, s1: any) {
    const ebx = ecx;                         // 0x4085fd: mov ebx, ecx
    if (s0 === 0 || s1 === 0) {              // 0x4085ff..0x408609: cmp [ebp+8],0; je; cmp [ebp+0xc],0; jne 0x408617
        return 1;                            // 0x40860b: mov eax, 1; ret 8
    }
    // 0x408617..0x408625: push [ebp+8]; push 0x4768f8 ("Sound\\%s"); push ebx; call sub_46956c; add esp,0xc.
    // ebx = this = &this->field_0x0 (char[0x100] at offset 0, used as char*): the member array is passed (§12b).
    sub_46956c(ebx.field_0x0, 0x4768f8, s0);
    const var_2c = localRef(0);              // [ebp-0x2c] wave data HGLOBAL (out, s4 of sub_439fa0)
    const var_20 = localRef(0);              // [ebp-0x20] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
    const var_24 = localRef(0);              // [ebp-0x24] data size (out, s1 of sub_439fa0)
    // 0x408628..0x40863c: push &[ebp-0x2c]; push &[ebx+0x100]; push &[ebp-0x20]; push &[ebp-0x24]; push ebx; call sub_439fa0
    let eax: any = sub_439fa0(ebx, var_24, var_20, ref(ebx, 'field_0x100'), var_2c);
    // 0x408641: add esp, 0x14
    if (eax !== 0) {                         // 0x408644..0x408646: test eax,eax; je 0x408654
        return 2;                            // 0x408648: mov eax, 2; ret 8
    }
    const var_28 = localRef(var_24.get());   // 0x408654..0x408657: mov eax,[ebp-0x24]; mov [ebp-0x28], eax
    const desc = zeroInit({}, 'DSBUFFERDESC'); // [ebp-0x1c] stack DSBUFFERDESC (0x14 bytes)
    sub_46b37c(desc, 0, 0x14);               // 0x40865a..0x408662: memset(&desc, 0, 0x14)
    desc.field_0x0 = 0x14;                   // 0x408667: mov dword [ebp-0x1c], 0x14 (dwSize)
    desc.field_0x4 = 0xe2;                   // 0x40866e: mov dword [ebp-0x18], 0xe2 (dwFlags)
    desc.field_0x8 = var_28.get() >>> 0;     // 0x408675..0x408678: mov eax,[ebp-0x28]; mov [ebp-0x14], eax (dwBufferBytes)
    desc.field_0x10 = ebx.field_0x100;       // 0x40867b..0x408681: mov eax,[ebx+0x100]; mov [ebp-0xc], eax (lpwfxFormat)
    // 0x408684: add esp, 0xc
    const var_4 = ref(ebx, 'field_0x104');   // 0x408689 / 0x40869c: lea eax,[ebx+0x104]; mov [ebp-0x4], eax
    // 0x408687..0x40869f: push 0; push &[ebx+0x104]; push &desc; push ds; call [vtbl+0xc] (IDirectSound::CreateSoundBuffer)
    eax = s1.createSoundBuffer(desc, var_4, 0);
    if (eax !== 0) {                         // 0x4086a2..0x4086a4: test eax,eax; jne 0x408704
        GlobalFree(ebx.field_0x100);         // 0x408704..0x40870a: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x408710: mov dword [ebx+0x100], 0
        GlobalFree(var_2c.get());            // 0x40871a..0x40871d: push [ebp-0x2c]; call GlobalFree
        return 3;                            // 0x408723: mov eax, 3; ret 8
    }
    const var_8 = localRef(0);               // [ebp-0x8] locked audio pointer 1 (out of Lock)
    let buf: any = var_4.get();                   // 0x4086b9..0x4086bc: mov eax,[ebp-0x4]; mov ecx,[eax]
    // 0x4086a6..0x4086c1: push 0; push 0; push 0; push &[ebp-0x28]; push &[ebp-0x8]; push [ebp-0x28]; push 0;
    //                     push buf; call [vtbl+0x2c] (IDirectSoundBuffer::Lock)
    eax = buf.lock(0, var_28.get(), var_8, var_28, 0, 0, 0);
    if (eax !== 0) {                         // 0x4086c4..0x4086c6: test eax,eax; jne 0x40872f
        GlobalFree(ebx.field_0x100);         // 0x40872f..0x408735: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x40873b: mov dword [ebx+0x100], 0
        GlobalFree(var_2c.get());            // 0x408745..0x408748: push [ebp-0x2c]; call GlobalFree
        return 4;                            // 0x40874e: mov eax, 4; ret 8
    }
    sub_469380(var_8.get(), var_2c.get(), var_28.get()); // 0x4086c8..0x4086d1: memcpy([ebp-0x8], [ebp-0x2c], [ebp-0x28])
    GlobalFree(var_2c.get());                // 0x4086d6..0x4086d9: push [ebp-0x2c]; call GlobalFree
    // 0x4086df: add esp, 0xc
    buf = var_4.get();                       // 0x4086ec..0x4086ef: mov eax,[ebp-0x4]; mov eax,[eax]
    // 0x4086e2..0x4086f4: push 0; push 0; push [ebp-0x28]; push [ebp-0x8]; push buf; call [vtbl+0x4c] (IDirectSoundBuffer::Unlock)
    eax = buf.unlock(var_8.get(), var_28.get(), 0, 0);
    if (eax !== 0) {                         // 0x4086f7..0x4086f9: test eax,eax; jne 0x40875a
        GlobalFree(ebx.field_0x100);         // 0x40875a..0x408760: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x408766: mov dword [ebx+0x100], 0
        return 5;                            // 0x408770: mov eax, 5; ret 8
    }
    return 0;                                // 0x4086fb: xor eax, eax; ret 8
}

// Port of sub_408780 — PseudoC-result/sub_408780.c; ghidra fcn.00408780.c; disasm 0x408780
// Play(loop). ecx = this, s0 = loop flag; `ret 4`. Returns 0 only for DSERR_BUFFERLOST (0x88780096),
// otherwise 1 (Audio.md §5 notes; PseudoC's `arg2 @ eax` is the frame-slot push @0x408783).
export function sub_408780(ecx: any, s0: any) {
    // 0x408783: push eax — reserves [ebp-0x4]; its initial value is the caller's stale eax. It is only read
    // (0x4087a2) after GetStatus returned 0, i.e. after GetStatus wrote it, so the initial value never matters.
    const var_4 = localRef(0);               // [ebp-0x4] DWORD status (out of GetStatus)
    const ebx = ecx;                         // 0x408786: mov ebx, ecx
    const eax = ebx.field_0x104;             // 0x408788: mov eax, [ebx+0x104]
    let esi: any;
    if (eax === 0) {                         // 0x40878e..0x408790: test eax,eax; je 0x4087ec
        return 1;                            // 0x4087ec: mov eax, 1; ret 4
    }
    // 0x408792..0x408799: push &[ebp-0x4]; push eax; call [vtbl+0x24] (IDirectSoundBuffer::GetStatus)
    esi = eax.getStatus(var_4);      // 0x40879c: mov esi, eax
    if (esi === 0) {                         // 0x40879e..0x4087a0: test esi,esi; jne 0x4087f9
        if ((var_4.get() & 0x1) !== 0) {     // 0x4087a2..0x4087a6: test byte [ebp-0x4], 1; je 0x4087b8
            sub_408a40(ebx);                 // 0x4087a8..0x4087aa: mov ecx,ebx; call sub_408a40
            sub_408980(ebx, 0);              // 0x4087af..0x4087b3: push 0; mov ecx,ebx; call sub_408980
        }
        if (s0 !== 0) {                      // 0x4087b8..0x4087bc: cmp [ebp+8],0; je 0x4087d4
            const ecx_3 = ebx.field_0x104;   // 0x4087c4: mov ecx, [ebx+0x104]
            // 0x4087be..0x4087cd: push 1; push 0; push 0; push ecx; call [vtbl+0x30] (IDirectSoundBuffer::Play)
            esi = ecx_3.vt30(0, 0, 1); // 0x4087d0: mov esi, eax
        } else {
            const ecx_5 = ebx.field_0x104;   // 0x4087da: mov ecx, [ebx+0x104]
            // 0x4087d4..0x4087e3: push 0; push 0; push 0; push ecx; call [vtbl+0x30] (IDirectSoundBuffer::Play)
            esi = ecx_5.play(0, 0, 0); // 0x4087e6: mov esi, eax
        }
        if (esi === 0) {                     // 0x4087e8..0x4087ea: test esi,esi; jne 0x4087f9
            return 1;                        // 0x4087ec: mov eax, 1; ret 4
        }
    }
    if ((esi >>> 0) !== 0x88780096) {        // 0x4087f9..0x4087ff: cmp esi, 0x88780096; jne 0x4087ec
        return 1;                            // 0x4087ec: mov eax, 1; ret 4
    }
    return 0;                                // 0x408801: xor eax, eax; ret 4
}

// Port of sub_408810 — PseudoC-result/sub_408810.c; ghidra fcn.00408810.c; disasm 0x408810
// Restore/reload(IDirectSound*). ecx = this, s0 = IDirectSound* (only tested for 0); `ret 4`.
// Returns 1 when s0 == 0, 0 on success or when path/buffer is missing, 2..5 on error (Audio.md §5 notes).
export function sub_408810(ecx: any, s0: any) {
    const ebx = ecx;                         // 0x408817: mov ebx, ecx
    if (s0 === 0) {                          // 0x408819..0x40881d: cmp [ebp+8],0; jne 0x40882b
        return 1;                            // 0x40881f: mov eax, 1; ret 4
    }
    if (ebx.field_0x0[0] === 0) {            // 0x40882b..0x40882e: cmp byte [ebx],0; je 0x4088f8
        return 0;                            // 0x4088f8: xor eax, eax; ret 4
    }
    if (ebx.field_0x104 === 0) {             // 0x408834..0x40883b: cmp dword [ebx+0x104],0; je 0x4088f8
        return 0;                            // 0x4088f8: xor eax, eax; ret 4
    }
    let eax: any = ebx.field_0x100;               // 0x408841: mov eax, [ebx+0x100]
    if (eax) {                               // 0x408847..0x408849: test eax,eax; je 0x40885c
        GlobalFree(eax);                     // 0x40884b..0x40884c: push eax; call [0x401ef4] (GlobalFree)
        ebx.field_0x100 = 0;                 // 0x408852: mov dword [ebx+0x100], 0
    }
    const var_1c = localRef(0);              // [ebp-0x1c] wave data HGLOBAL (out, s4 of sub_439fa0)
    const var_10 = localRef(0);              // [ebp-0x10] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
    const var_18 = localRef(0);              // [ebp-0x18] data size (out, s1 of sub_439fa0)
    // 0x40885c..0x408870: push &[ebp-0x1c]; push &[ebx+0x100]; push &[ebp-0x10]; push &[ebp-0x18]; push ebx; call sub_439fa0
    eax = sub_439fa0(ebx, var_18, var_10, ref(ebx, 'field_0x100'), var_1c);
    // 0x408875: add esp, 0x14
    if (eax !== 0) {                         // 0x408878..0x40887a: test eax,eax; je 0x408888
        return 2;                            // 0x40887c: mov eax, 2; ret 4
    }
    const var_14 = localRef(var_18.get());   // 0x408888..0x40888b: mov eax,[ebp-0x18]; mov [ebp-0x14], eax
    const var_4 = ref(ebx, 'field_0x104');   // 0x40888e / 0x408899: lea eax,[ebx+0x104]; mov [ebp-0x4], eax
    let buf: any = var_4.get();                   // 0x408894: mov ecx, [eax]
    // 0x408896..0x40889c: push ecx; call [vtbl+0x50] (IDirectSoundBuffer::Restore)
    eax = buf.vt50();
    if (eax !== 0) {                         // 0x40889f..0x4088a1: test eax,eax; jne 0x408901
        GlobalFree(ebx.field_0x100);         // 0x408901..0x408907: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x40890d: mov dword [ebx+0x100], 0
        GlobalFree(var_1c.get());            // 0x408917..0x40891a: push [ebp-0x1c]; call GlobalFree
        return 3;                            // 0x408920: mov eax, 3; ret 4
    }
    const var_c = localRef(0);               // [ebp-0xc] locked audio pointer 1 (out of Lock)
    buf = var_4.get();                       // 0x4088b6..0x4088b9: mov eax,[ebp-0x4]; mov ecx,[eax]
    // 0x4088a3..0x4088be: push 0; push 0; push 0; push &[ebp-0x14]; push &[ebp-0xc]; push [ebp-0x14]; push 0;
    //                     push buf; call [vtbl+0x2c] (IDirectSoundBuffer::Lock)
    eax = buf.vt2c(0, var_14.get(), var_c, var_14, 0, 0, 0);
    if (eax !== 0) {                         // 0x4088c1..0x4088c3: test eax,eax; jne 0x40892c
        GlobalFree(ebx.field_0x100);         // 0x40892c..0x408932: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x408938: mov dword [ebx+0x100], 0
        GlobalFree(var_1c.get());            // 0x408942..0x408945: push [ebp-0x1c]; call GlobalFree
        return 4;                            // 0x40894b: mov eax, 4; ret 4
    }
    sub_469380(var_c.get(), var_1c.get(), var_14.get()); // 0x4088c5..0x4088ce: memcpy([ebp-0xc], [ebp-0x1c], [ebp-0x14])
    GlobalFree(var_1c.get());                // 0x4088d3..0x4088d6: push [ebp-0x1c]; call GlobalFree
    // 0x4088dc: add esp, 0xc
    buf = var_4.get();                       // 0x4088e9..0x4088ec: mov eax,[ebp-0x4]; mov eax,[eax]
    // 0x4088df..0x4088f1: push 0; push 0; push [ebp-0x14]; push [ebp-0xc]; push buf; call [vtbl+0x4c] (IDirectSoundBuffer::Unlock)
    eax = buf.vt4c(var_c.get(), var_14.get(), 0, 0);
    if (eax !== 0) {                         // 0x4088f4..0x4088f6: test eax,eax; jne 0x408957
        GlobalFree(ebx.field_0x100);         // 0x408957..0x40895d: push [ebx+0x100]; call GlobalFree
        ebx.field_0x100 = 0;                 // 0x408963: mov dword [ebx+0x100], 0
        return 5;                            // 0x40896d: mov eax, 5; ret 4
    }
    return 0;                                // 0x4088f8: xor eax, eax; ret 4
}

// Port of sub_408980 — PseudoC-result/sub_408980.c; ghidra fcn.00408980.c; disasm 0x408980
// SetCurrentPosition(pos). ecx = this, s0 = position; `ret 4`. eax = 0 (no buffer) or the HRESULT.
export function sub_408980(ecx: any, s0: any) {
    const ebx = ecx;                         // 0x408984: mov ebx, ecx
    let eax: any = ebx.field_0x104;               // 0x408986: mov eax, [ebx+0x104]
    if (eax) {                               // 0x40898c..0x40898e: test eax,eax; je 0x408999
        // 0x408990..0x408996: push [ebp+8]; push eax; call [vtbl+0x34] (IDirectSoundBuffer::SetCurrentPosition)
        eax = eax.setCurrentPosition(s0);
    }
    return eax;                              // 0x408999..0x40899b: ret 4
}

// Port of sub_4089a0 — PseudoC-result/sub_4089a0.c; ghidra fcn.004089a0.c; disasm 0x4089a0
// SetVolume(level). ecx = this, s0 = level 0..14; `ret 4`. Jump table at 0x476904 (15 dwords,
// reko Capone_CRT_XIA_0000.asm l.910..924: 0x4089c5, 0x4089cc, ..., 0x408a27); any other level (unsigned > 0xe) → 0.
export function sub_4089a0(ecx: any, s0: any) {
    const edi = ecx;                         // 0x4089a6: mov edi, ecx
    let esi: any = 0;                             // 0x4089a8: xor esi, esi
    if (edi.field_0x104 === esi) {           // 0x4089aa..0x4089b0: cmp [edi+0x104], esi; je 0x408a39
        return; // eax not set: original returns caller's stale eax
    }
    const ebx = s0;                          // 0x4089b6: mov ebx, [ebp+8]
    if (!((ebx >>> 0) > 0xe)) {              // 0x4089b9..0x4089bc: cmp ebx, 0xe; ja 0x408a2c
        // 0x4089be: jmp dword [4*ebx + 0x476904]
        switch (ro_u32(0x476904 + Math.imul(ebx, 4))) {
            case 0x4089c5: esi = 0xffffd8f0 | 0; break; // 0x4089c5: mov esi, 0xffffd8f0 (-10000)
            case 0x4089cc: esi = 0xffffdae4 | 0; break; // 0x4089cc: mov esi, 0xffffdae4 (-9500)
            case 0x4089d3: esi = 0xffffdcd8 | 0; break; // 0x4089d3: mov esi, 0xffffdcd8 (-9000)
            case 0x4089da: esi = 0xffffdecc | 0; break; // 0x4089da: mov esi, 0xffffdecc (-8500)
            case 0x4089e1: esi = 0xffffe0c0 | 0; break; // 0x4089e1: mov esi, 0xffffe0c0 (-8000)
            case 0x4089e8: esi = 0xffffe4a8 | 0; break; // 0x4089e8: mov esi, 0xffffe4a8 (-7000)
            case 0x4089ef: esi = 0xffffe890 | 0; break; // 0x4089ef: mov esi, 0xffffe890 (-6000)
            case 0x4089f6: esi = 0xffffec78 | 0; break; // 0x4089f6: mov esi, 0xffffec78 (-5000)
            case 0x4089fd: esi = 0xfffff060 | 0; break; // 0x4089fd: mov esi, 0xfffff060 (-4000)
            case 0x408a04: esi = 0xfffff448 | 0; break; // 0x408a04: mov esi, 0xfffff448 (-3000)
            case 0x408a0b: esi = 0xfffff830 | 0; break; // 0x408a0b: mov esi, 0xfffff830 (-2000)
            case 0x408a12: esi = 0xfffffa24 | 0; break; // 0x408a12: mov esi, 0xfffffa24 (-1500)
            case 0x408a19: esi = 0xfffffc18 | 0; break; // 0x408a19: mov esi, 0xfffffc18 (-1000)
            case 0x408a20: esi = 0xfffffe0c | 0; break; // 0x408a20: mov esi, 0xfffffe0c (-500)
            case 0x408a27: esi = 0xffffff06 | 0; break; // 0x408a27: mov esi, 0xffffff06 (-250)
            // Unreachable: the image table 0x476904..0x47693f (Capone.EXE bytes) holds exactly the 15 targets above and is
            // never written (its only reference in the image is this jmp operand @0x4089be; index > 0xe is excluded above).
            default: throw new Error('sub_4089a0: unreachable jump-table target');
        }
    }
    const ecx_1 = edi.field_0x104;           // 0x408a2d: mov ecx, [edi+0x104]
    // 0x408a2c..0x408a36: push esi; push ecx; call [vtbl+0x3c] (IDirectSoundBuffer::SetVolume)
    ecx_1.setVolume(esi);
    // UNVERIFIED: on this path the original's eax is SetVolume's HRESULT; _abi.json says returns "none".
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_408a40 — PseudoC-result/sub_408a40.c; ghidra fcn.00408a40.c; disasm 0x408a40
// Stop. ecx = this, plain `ret`. eax = 0 (no buffer) or the HRESULT.
export function sub_408a40(ecx: any) {
    const ebx = ecx;                         // 0x408a44: mov ebx, ecx
    let eax: any = ebx.field_0x104;               // 0x408a46: mov eax, [ebx+0x104]
    if (eax) {                               // 0x408a4c..0x408a4e: test eax,eax; je 0x408a56
        eax = eax.stop();         // 0x408a50..0x408a53: push eax; call [vtbl+0x48] (IDirectSoundBuffer::Stop)
    }
    return eax;                              // 0x408a56..0x408a58: ret
}

// Port of sub_41ee10 — PseudoC-result/sub_41ee10.c; ghidra fcn.0041ee10.c; disasm 0x41ee10
// CSoundSlot[0xcd] array destructor (called from sub_4194f5 @0x41988e with ecx = &CApp+0xe8).
// ecx = the slot array (JS Array of 0xcd CSoundSlot, §7b), plain `ret`.
export function sub_41ee10(ecx: any) {
    const var_4 = ecx;                       // 0x41ee14: mov [ebp-0x4], ecx
    // 0x41ee17..0x41ee29: push 0x41ee40 (dtor); push 0xcd (count); push 0x108 (size); push [ebp-0x4]; call sub_46b7c4
    sub_46b7c4(var_4, 0x108, 0xcd, 0x41ee40);
    // 0x41ee2e: add esp, 0x10
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_41ee40 — PseudoC-result/sub_41ee40.c; ghidra (absent); disasm 0x41ee40
// CSoundSlot scalar-deleting dtor (vector-dtor callback, pushed @0x41ee17). ecx = this, s0 = flags; `ret 4`.
export function sub_41ee40(ecx: any, s0: any) {
    const ebx = ecx;                         // 0x41ee44: mov ebx, ecx
    if (ebx !== 0) {                         // 0x41ee46..0x41ee48: test ebx,ebx; je 0x41ee60
        sub_408570(ebx);                     // 0x41ee4a..0x41ee4c: mov ecx,ebx; call sub_408570
        if ((s0 & 0x1) !== 0) {              // 0x41ee51..0x41ee55: test byte [ebp+8], 1; je 0x41ee60
            sub_46af0c(ebx);                 // 0x41ee57..0x41ee5d: push ebx; call sub_46af0c (operator delete); add esp,4
        }
    }
    return ebx;                              // 0x41ee60: mov eax, ebx
}
