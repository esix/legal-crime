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
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, rd16u, ref, wr16 } from "../runtime/mem.js";
import { GlobalAlloc, GlobalFree, mmioAscend, mmioClose, mmioDescend, mmioOpenA, mmioRead } from "../runtime/win32.js";
import { crtOperatorDelete, crtVecDtor, memmove, memset, sprintf } from "./crt.js";
import { waveStartDataRead } from "./free_433b20.js";
import { waveReadFile } from "./free_4399f3.js";
// </imports>

// CSoundSlot has no vtable; its member functions are methods of this class (create one with new CSoundSlot()).
export class CSoundSlot {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_408550 — PseudoC-result/sub_408550.c; ghidra (absent); disasm 0x408550
    // CSoundSlot ctor (vector-ctor callback, pushed @0x419347). ecx = this, plain `ret`. Returns this.
    /** Constructor: clears the wave path and nulls the format block and sound buffer; returns this. */
    initSoundSlot(): any {
        this.wavePath[0] = 0;                    // 0x408555: mov byte [edx], 0
        this.waveFormat = 0;                     // 0x408558..0x40855a: xor eax,eax; mov [edx+0x100], eax
        this.soundBuffer = 0;                     // 0x408560: mov [edx+0x104], eax
        return this;                              // 0x408566: mov eax, edx
    }

    // Port of sub_408570 — PseudoC-result/sub_408570.c; ghidra fcn.00408570.c; disasm 0x408570
    // Release: Stop, Release the buffer, free the format block. Byte-identical body to sub_4085b3
    // (Audio.md §5). ecx = this, plain `ret`.
    /** Stops and releases the DirectSound buffer and frees the WAVEFORMATEX block. */
    releaseSound(): any {
        this.stopSound();                         // 0x408576..0x408578: mov ecx,ebx; call sub_408a40
        let eax: any = this.soundBuffer;               // 0x40857d: mov eax, [ebx+0x104]
        if (eax) {                               // 0x408583..0x408585: test eax,eax; je 0x40858d
            eax.release();                // 0x408587..0x40858a: push eax; call [vtbl+0x8] (IDirectSoundBuffer::Release)
        }
        eax = 0;                                 // 0x40858d: xor eax, eax
        this.soundBuffer = eax;                   // 0x40858f: mov [ebx+0x104], eax
        const ecx_1 = this.waveFormat;           // 0x408595: mov ecx, [ebx+0x100]
        if (ecx_1) {                             // 0x40859b..0x40859d: test ecx,ecx; je 0x4085b0
            eax = GlobalFree(ecx_1);             // 0x40859f..0x4085a0: push ecx; call [0x401ef4] (GlobalFree)
            this.waveFormat = 0;                 // 0x4085a6: mov dword [ebx+0x100], 0
        }
        return eax;                              // 0x4085b0..0x4085b2: eax = 0 or GlobalFree's result
    }

    // Port of sub_4085b3 — PseudoC-result/sub_4085b3.c; ghidra fcn.004085b3.c; disasm 0x4085b3
    // Second copy of the Release body (Audio.md §5). ecx = this, plain `ret`.
    /** Duplicate of releaseSound: stops/releases the buffer and frees the format block. */
    unloadSound(): any {
        this.stopSound();                         // 0x4085b9..0x4085bb: mov ecx,ebx; call sub_408a40
        let eax: any = this.soundBuffer;               // 0x4085c0: mov eax, [ebx+0x104]
        if (eax) {                               // 0x4085c6..0x4085c8: test eax,eax; je 0x4085d0
            eax.release();                // 0x4085ca..0x4085cd: push eax; call [vtbl+0x8] (IDirectSoundBuffer::Release)
        }
        eax = 0;                                 // 0x4085d0: xor eax, eax
        this.soundBuffer = eax;                   // 0x4085d2: mov [ebx+0x104], eax
        const ecx_1 = this.waveFormat;           // 0x4085d8: mov ecx, [ebx+0x100]
        if (ecx_1) {                             // 0x4085de..0x4085e0: test ecx,ecx; je 0x4085f3
            eax = GlobalFree(ecx_1);             // 0x4085e2..0x4085e3: push ecx; call [0x401ef4] (GlobalFree)
            this.waveFormat = 0;                 // 0x4085e9: mov dword [ebx+0x100], 0
        }
        return eax;                              // 0x4085f3..0x4085f5: eax = 0 or GlobalFree's result
    }

    // Port of sub_4085f6 — PseudoC-result/sub_4085f6.c; ghidra fcn.004085f6.c; disasm 0x4085f6
    // Load(name, IDirectSound*). ecx = this, s0 = name (char*), s1 = IDirectSound*; `ret 8`.
    // Returns 0 on success, 1..5 on error (Audio.md §5 notes).
    /** Loads Sound\<name> wave into a new DirectSound buffer; returns 0 or error code 1..5. */
    loadSound(fileName: any, directSound: any): any {
        if (fileName === 0 || directSound === 0) {              // 0x4085ff..0x408609: cmp [ebp+8],0; je; cmp [ebp+0xc],0; jne 0x408617
            return 1;                            // 0x40860b: mov eax, 1; ret 8
        }
        // 0x408617..0x408625: push [ebp+8]; push 0x4768f8 ("Sound\\%s"); push ebx; call sub_46956c; add esp,0xc.
        // ebx = this = &this->field_0x0 (char[0x100] at offset 0, used as char*): the member array is passed (§12b).
        sprintf(this.wavePath, 0x4768f8, fileName);
        const var_2c = localRef(0);              // [ebp-0x2c] wave data HGLOBAL (out, s4 of sub_439fa0)
        const var_20 = localRef(0);              // [ebp-0x20] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
        const var_24 = localRef(0);              // [ebp-0x24] data size (out, s1 of sub_439fa0)
        // 0x408628..0x40863c: push &[ebp-0x2c]; push &[ebx+0x100]; push &[ebp-0x20]; push &[ebp-0x24]; push ebx; call sub_439fa0
        let eax: any = this.loadWaveFile(var_24, var_20, ref(this, 'field_0x100'), var_2c);
        // 0x408641: add esp, 0x14
        if (eax !== 0) {                         // 0x408644..0x408646: test eax,eax; je 0x408654
            return 2;                            // 0x408648: mov eax, 2; ret 8
        }
        const var_28 = localRef(var_24.get());   // 0x408654..0x408657: mov eax,[ebp-0x24]; mov [ebp-0x28], eax
        const desc = zeroInit({}, 'DSBUFFERDESC'); // [ebp-0x1c] stack DSBUFFERDESC (0x14 bytes)
        memset(desc, 0, 0x14);               // 0x40865a..0x408662: memset(&desc, 0, 0x14)
        desc.field_0x0 = 0x14;                   // 0x408667: mov dword [ebp-0x1c], 0x14 (dwSize)
        desc.field_0x4 = 0xe2;                   // 0x40866e: mov dword [ebp-0x18], 0xe2 (dwFlags)
        desc.field_0x8 = var_28.get() >>> 0;     // 0x408675..0x408678: mov eax,[ebp-0x28]; mov [ebp-0x14], eax (dwBufferBytes)
        desc.field_0x10 = this.waveFormat;       // 0x40867b..0x408681: mov eax,[ebx+0x100]; mov [ebp-0xc], eax (lpwfxFormat)
        // 0x408684: add esp, 0xc
        const var_4 = ref(this, 'field_0x104');   // 0x408689 / 0x40869c: lea eax,[ebx+0x104]; mov [ebp-0x4], eax
        // 0x408687..0x40869f: push 0; push &[ebx+0x104]; push &desc; push ds; call [vtbl+0xc] (IDirectSound::CreateSoundBuffer)
        eax = directSound.createSoundBuffer(desc, var_4, 0);
        if (eax !== 0) {                         // 0x4086a2..0x4086a4: test eax,eax; jne 0x408704
            GlobalFree(this.waveFormat);         // 0x408704..0x40870a: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x408710: mov dword [ebx+0x100], 0
            GlobalFree(var_2c.get());            // 0x40871a..0x40871d: push [ebp-0x2c]; call GlobalFree
            return 3;                            // 0x408723: mov eax, 3; ret 8
        }
        const var_8 = localRef(0);               // [ebp-0x8] locked audio pointer 1 (out of Lock)
        let buf: any = var_4.get();                   // 0x4086b9..0x4086bc: mov eax,[ebp-0x4]; mov ecx,[eax]
        // 0x4086a6..0x4086c1: push 0; push 0; push 0; push &[ebp-0x28]; push &[ebp-0x8]; push [ebp-0x28]; push 0;
        //                     push buf; call [vtbl+0x2c] (IDirectSoundBuffer::Lock)
        eax = buf.lock(0, var_28.get(), var_8, var_28, 0, 0, 0);
        if (eax !== 0) {                         // 0x4086c4..0x4086c6: test eax,eax; jne 0x40872f
            GlobalFree(this.waveFormat);         // 0x40872f..0x408735: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x40873b: mov dword [ebx+0x100], 0
            GlobalFree(var_2c.get());            // 0x408745..0x408748: push [ebp-0x2c]; call GlobalFree
            return 4;                            // 0x40874e: mov eax, 4; ret 8
        }
        memmove(var_8.get(), var_2c.get(), var_28.get()); // 0x4086c8..0x4086d1: memcpy([ebp-0x8], [ebp-0x2c], [ebp-0x28])
        GlobalFree(var_2c.get());                // 0x4086d6..0x4086d9: push [ebp-0x2c]; call GlobalFree
        // 0x4086df: add esp, 0xc
        buf = var_4.get();                       // 0x4086ec..0x4086ef: mov eax,[ebp-0x4]; mov eax,[eax]
        // 0x4086e2..0x4086f4: push 0; push 0; push [ebp-0x28]; push [ebp-0x8]; push buf; call [vtbl+0x4c] (IDirectSoundBuffer::Unlock)
        eax = buf.unlock(var_8.get(), var_28.get(), 0, 0);
        if (eax !== 0) {                         // 0x4086f7..0x4086f9: test eax,eax; jne 0x40875a
            GlobalFree(this.waveFormat);         // 0x40875a..0x408760: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x408766: mov dword [ebx+0x100], 0
            return 5;                            // 0x408770: mov eax, 5; ret 8
        }
        return 0;                                // 0x4086fb: xor eax, eax; ret 8
    }

    // Port of sub_408780 — PseudoC-result/sub_408780.c; ghidra fcn.00408780.c; disasm 0x408780
    // Play(loop). ecx = this, s0 = loop flag; `ret 4`. Returns 0 only for DSERR_BUFFERLOST (0x88780096),
    // otherwise 1 (Audio.md §5 notes; PseudoC's `arg2 @ eax` is the frame-slot push @0x408783).
    /** Rewinds if playing, then plays the buffer (looping optional); returns 0 only on buffer lost. */
    playSound(loop: any): any {
        // 0x408783: push eax — reserves [ebp-0x4]; its initial value is the caller's stale eax. It is only read
        // (0x4087a2) after GetStatus returned 0, i.e. after GetStatus wrote it, so the initial value never matters.
        const var_4 = localRef(0);               // [ebp-0x4] DWORD status (out of GetStatus)
        const eax = this.soundBuffer;             // 0x408788: mov eax, [ebx+0x104]
        let esi: any;
        if (eax === 0) {                         // 0x40878e..0x408790: test eax,eax; je 0x4087ec
            return 1;                            // 0x4087ec: mov eax, 1; ret 4
        }
        // 0x408792..0x408799: push &[ebp-0x4]; push eax; call [vtbl+0x24] (IDirectSoundBuffer::GetStatus)
        esi = eax.getStatus(var_4);      // 0x40879c: mov esi, eax
        if (esi === 0) {                         // 0x40879e..0x4087a0: test esi,esi; jne 0x4087f9
            if ((var_4.get() & 0x1) !== 0) {     // 0x4087a2..0x4087a6: test byte [ebp-0x4], 1; je 0x4087b8
                this.stopSound();                 // 0x4087a8..0x4087aa: mov ecx,ebx; call sub_408a40
                this.setPlayPosition(0);              // 0x4087af..0x4087b3: push 0; mov ecx,ebx; call sub_408980
            }
            if (loop !== 0) {                      // 0x4087b8..0x4087bc: cmp [ebp+8],0; je 0x4087d4
                const ecx_3 = this.soundBuffer;   // 0x4087c4: mov ecx, [ebx+0x104]
                // 0x4087be..0x4087cd: push 1; push 0; push 0; push ecx; call [vtbl+0x30] (IDirectSoundBuffer::Play)
                esi = ecx_3.play(0, 0, 1); // 0x4087d0: mov esi, eax
            } else {
                const ecx_5 = this.soundBuffer;   // 0x4087da: mov ecx, [ebx+0x104]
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

    // Port of sub_408980 — PseudoC-result/sub_408980.c; ghidra fcn.00408980.c; disasm 0x408980
    // SetCurrentPosition(pos). ecx = this, s0 = position; `ret 4`. eax = 0 (no buffer) or the HRESULT.
    /** Sets the buffer's current play position; returns the HRESULT or 0 when no buffer. */
    setPlayPosition(position: any): any {
        let eax: any = this.soundBuffer;               // 0x408986: mov eax, [ebx+0x104]
        if (eax) {                               // 0x40898c..0x40898e: test eax,eax; je 0x408999
            // 0x408990..0x408996: push [ebp+8]; push eax; call [vtbl+0x34] (IDirectSoundBuffer::SetCurrentPosition)
            eax = eax.setCurrentPosition(position);
        }
        return eax;                              // 0x408999..0x40899b: ret 4
    }

    // Port of sub_4089a0 — PseudoC-result/sub_4089a0.c; ghidra fcn.004089a0.c; disasm 0x4089a0
    // SetVolume(level). ecx = this, s0 = level 0..14; `ret 4`. Jump table at 0x476904 (15 dwords,
    // reko Capone_CRT_XIA_0000.asm l.910..924: 0x4089c5, 0x4089cc, ..., 0x408a27); any other level (unsigned > 0xe) → 0.
    /** Maps volume level 0..14 to a DirectSound attenuation and applies it to the buffer. */
    setVolumeLevel(level: any): any {
        let esi: any = 0;                             // 0x4089a8: xor esi, esi
        if (this.soundBuffer === esi) {           // 0x4089aa..0x4089b0: cmp [edi+0x104], esi; je 0x408a39
            return; // eax not set: original returns caller's stale eax
        }
        if (!((level >>> 0) > 0xe)) {              // 0x4089b9..0x4089bc: cmp ebx, 0xe; ja 0x408a2c
            // 0x4089be: jmp dword [4*ebx + 0x476904]
            switch (ro_u32(0x476904 + Math.imul(level, 4))) {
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
        const ecx_1 = this.soundBuffer;           // 0x408a2d: mov ecx, [edi+0x104]
        // 0x408a2c..0x408a36: push esi; push ecx; call [vtbl+0x3c] (IDirectSoundBuffer::SetVolume)
        ecx_1.setVolume(esi);
        // UNVERIFIED: on this path the original's eax is SetVolume's HRESULT; _abi.json says returns "none".
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_408a40 — PseudoC-result/sub_408a40.c; ghidra fcn.00408a40.c; disasm 0x408a40
    // Stop. ecx = this, plain `ret`. eax = 0 (no buffer) or the HRESULT.
    /** Stops the sound buffer if present; returns the HRESULT or 0. */
    stopSound(): any {
        let eax: any = this.soundBuffer;               // 0x408a46: mov eax, [ebx+0x104]
        if (eax) {                               // 0x408a4c..0x408a4e: test eax,eax; je 0x408a56
            eax = eax.stop();         // 0x408a50..0x408a53: push eax; call [vtbl+0x48] (IDirectSoundBuffer::Stop)
        }
        return eax;                              // 0x408a56..0x408a58: ret
    }

    // Port of sub_41ee40 — PseudoC-result/sub_41ee40.c; ghidra (absent); disasm 0x41ee40
    // CSoundSlot scalar-deleting dtor (vector-dtor callback, pushed @0x41ee17). ecx = this, s0 = flags; `ret 4`.
    /** Scalar-deleting destructor: releases the sound and frees memory when flag bit 0 is set. */
    destroySoundSlot(deleteFlags: any): any {
        this.releaseSound();                     // 0x41ee4a..0x41ee4c: mov ecx,ebx; call sub_408570
        if ((deleteFlags & 0x1) !== 0) {              // 0x41ee51..0x41ee55: test byte [ebp+8], 1; je 0x41ee60
            crtOperatorDelete(this);                 // 0x41ee57..0x41ee5d: push ebx; call sub_46af0c (operator delete); add esp,4
        }
        return this;                              // 0x41ee60: mov eax, ebx
    }

    // Port of sub_439830 — PseudoC-result/sub_439830.c; ghidra fcn.00439830.c; disasm 0x439830
    // cdecl (plain ret): s0 = file name, s1 = HMMIO* (ref, out), s2 = WAVEFORMATEX** (ref, out), s3 = MMCKINFO* (RIFF
    // parent chunk, filled by mmioDescend). WaveOpenFile: opens the file, checks RIFF/WAVE, reads the 'fmt ' chunk
    // into a GlobalAlloc'd WAVEFORMATEX (cbExtra + 0x12 bytes) and ascends out of it.
    // Returns 0 on success, an MMIO error, or 0xe100 (open failed) / 0xe101 (bad format) / 0xe102 (short read) /
    // 0xe000 (alloc failed). On failure the block is freed and *s2 = 0, the file closed and *s1 = 0.
    /** Opens a RIFF/WAVE file and reads its 'fmt ' chunk into a new WAVEFORMATEX; returns error code. */
    openWaveFile(outMmio: any, outWaveFormat: any, riffChunk: any): any {
        const var_28 = zeroInit({}, 'MMCKINFO');            // [ebp-0x28] ckIn MMCKINFO (0x14 bytes, -0x28..-0x15)
        const var_14 = new Uint8Array(0x10);                // [ebp-0x14] PCMWAVEFORMAT (0x10 bytes, filled by mmioRead) (§12c)
        const var_4 = new Uint8Array(2);                    // [ebp-0x4] word cbExtraAlloc (filled by mmioRead @0x43998d) (§12c)
        outWaveFormat.set(0);                                         // 0x43983c..0x43983e: xor ecx, ecx; mov [esi], ecx
        // 0x439840..0x439849: push 0x10000 (MMIO_ALLOCBUF); push ecx (0); push dword [ebp+8]; call [0x401d80] (mmioOpenA)
        let ebx: any = mmioOpenA(this, 0, 0x10000);
        let edi: any;
        // `fail` selects the 0x43985a error tail; otherwise control reaches 0x43987c directly.
        let fail: any = true;
        if (ebx === 0) {                                    // 0x439851: test ebx, ebx; jne 0x43988a
            edi = 0xe100;                                   // 0x439855: mov edi, 0xe100
        } else {
            // 0x43988a..0x439892: push 0; push 0; push dword [ebp+0x14]; push ebx; call [0x401d94] (mmioDescend)
            edi = mmioDescend(ebx, riffChunk, 0, 0);
            if (edi === 0) {                                // 0x43989a: test edi, edi; jne 0x43985a
                // 0x43989e..0x4398b4: mov ecx, [ebp+0x14]; cmp dword [ecx], 0x46464952 ('RIFF'); jne 0x439956;
                // cmp dword [ecx+8], 0x45564157 ('WAVE'); jne 0x439956
                if ((riffChunk.field_0x0 >>> 0) !== 0x46464952 || (riffChunk.field_0x8 >>> 0) !== 0x45564157) {
                    edi = 0xe101;                           // 0x439956: mov edi, 0xe101; jmp 0x43985a
                } else {
                    var_28.field_0x0 = 0x20746d66;          // 0x4398ba: mov dword [ebp-0x28], 0x20746d66 ('fmt ')
                    // 0x4398c1..0x4398c9: push 0x10 (MMIO_FINDCHUNK); push ecx (s3); lea ecx, [ebp-0x28]; push ecx; push ebx;
                    // call [0x401d94] (mmioDescend)
                    edi = mmioDescend(ebx, var_28, riffChunk, 0x10);
                    if (edi === 0) {                        // 0x4398d1: test edi, edi; jne 0x43985a
                        if ((var_28.field_0x4 >>> 0) < 0x10) {  // 0x4398d5: cmp dword [ebp-0x24], 0x10; jb 0x439956 (unsigned)
                            edi = 0xe101;                   // 0x439956: mov edi, 0xe101
                        } else {
                            // 0x4398db..0x4398e2: push 0x10; lea ecx, [ebp-0x14]; push ecx; push ebx; call [0x401d9c] (mmioRead)
                            let eax: any = mmioRead(ebx, var_14, 0x10);
                            let haveExtra: any = false;
                            if (eax !== 0x10) {             // 0x4398e8..0x4398ef: mov ecx, 0x10; cmp eax, ecx; jne 0x4399a0
                                edi = 0xe102;               // 0x4399a0: mov edi, 0xe102; jmp 0x43985a
                            } else if (rd16u(var_14, 0) !== 0x1) {  // 0x4398f5: cmp word [ebp-0x14], 1; jne 0x439986
                                // 0x439986..0x43998d: push 2; lea ecx, [ebp-0x4]; push ecx; push ebx; call [0x401d9c] (mmioRead)
                                eax = mmioRead(ebx, var_4, 2);
                                if (eax === 0x2) {          // 0x439993..0x43999a: mov ecx, 2; cmp eax, ecx; je 0x439906
                                    haveExtra = true;
                                } else {
                                    edi = 0xe102;           // 0x4399a0: mov edi, 0xe102
                                }
                            } else {
                                wr16(var_4, 0, 0);          // 0x439900: mov word [ebp-0x4], 0
                                haveExtra = true;
                            }
                            if (haveExtra) {
                                // 0x439906..0x439910: movzx ecx, word [ebp-0x4]; add ecx, 0x12; push ecx; push 0 (GMEM_FIXED);
                                // call [0x401eec] (GlobalAlloc)
                                // GlobalAlloc host shim (src/host/kernel32.js): GMEM_FIXED (uFlags 0) returns a raw byte
                                // buffer (Uint8Array, §12c), accessed by byte offset by the WAVEFORMATEX readers. On the success
                                // path every byte is written (memmove 0x10 @0x439923, cbSize @0x43992e, mmioRead of the cbSize
                                // extra bytes @0x439948, checked at 0x43994e), so the zero fill is never observed.
                                eax = GlobalAlloc(0, (rd16u(var_4, 0) + 0x12) | 0);
                                outWaveFormat.set(eax);               // 0x439916: mov [esi], eax
                                if (!eax) {                 // 0x439918: test eax, eax; je 0x43997c
                                    edi = 0xe000;           // 0x43997c: mov edi, 0xe000; jmp 0x43985a
                                } else {
                                    // 0x43991c..0x439923: push 0x10; lea ecx, [ebp-0x14]; push ecx; push eax; call 0x469380 (memmove)
                                    memmove(eax, var_14, 0x10);
                                    // 0x439928..0x43992e: mov cx, word [ebp-0x4]; mov edx, [esi]; mov word [edx+0x10], cx (cbSize)
                                    wr16(outWaveFormat.get(), 0x10, rd16u(var_4, 0));
                                    // 0x439932: add esp, 0xc
                                    let ok: any = true;
                                    if (rd16u(var_4, 0) !== 0) {    // 0x439935: cmp word [ebp-0x4], 0; je 0x439960
                                        // 0x43993c..0x439948: movzx ecx, word [ebp-0x4]; push ecx; mov ecx, [esi]; add ecx, 0x12;
                                        // push ecx; push ebx; call [0x401d9c] (mmioRead)
                                        eax = mmioRead(ebx, outWaveFormat.get().subarray(0x12), rd16u(var_4, 0));
                                        if (eax !== rd16u(var_4, 0)) {  // 0x43994e..0x439954: movzx ecx, word [ebp-0x4]; cmp eax, ecx; je 0x439960
                                            edi = 0xe101;   // 0x439956: mov edi, 0xe101; jmp 0x43985a
                                            ok = false;
                                        }
                                    }
                                    if (ok) {
                                        // 0x439960..0x439967: push 0; lea ecx, [ebp-0x28]; push ecx; push ebx; call [0x401da4] (mmioAscend)
                                        edi = mmioAscend(ebx, var_28, 0);
                                        if (edi === 0) {    // 0x43996f: test edi, edi; je 0x43987c
                                            fail = false;
                                        }                   // 0x439977: jmp 0x43985a
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        if (fail) {
            // 0x43985a..0x43985e: mov ecx, [esi]; test ecx, ecx; je 0x43986d
            const ecx = outWaveFormat.get();
            if (ecx) {
                GlobalFree(ecx);                            // 0x439860..0x439861: push ecx; call [0x401ef4] (GlobalFree)
                outWaveFormat.set(0);                                 // 0x439867: mov dword [esi], 0
            }
            if (ebx) {                                      // 0x43986d: test ebx, ebx; je 0x43987c
                mmioClose(ebx, 0);                          // 0x439871..0x439874: push 0; push ebx; call [0x401da8] (mmioClose)
                ebx = 0;                                    // 0x43987a: xor ebx, ebx
            }
        }
        outMmio.set(ebx);                                        // 0x43987c..0x43987f: mov ecx, [ebp+0xc]; mov [ecx], ebx
        return edi;                                         // 0x439881: mov eax, edi; 0x439889: ret
    }

    // Port of sub_439fa0 — PseudoC-result/sub_439fa0.c; ghidra fcn.00439fa0.c; disasm 0x439fa0
    // cdecl (plain ret): s0 = file name, s1 = UINT* cbSize (ref, out), s2 = not read (callers pass a ref, CSoundSlot.js),
    // s3 = WAVEFORMATEX** (ref, out), s4 = BYTE** (ref, out; GlobalAlloc'd wave data). WaveLoadFile: opens the file
    // (sub_439830), descends into 'data' (sub_4399b0), allocates cksize bytes and reads them (sub_4399f3).
    // Returns 0, or an error code; on error both out blocks are freed and cleared. The file is always closed.
    /** Loads a whole WAVE file: format block plus allocated sample data; returns 0 or error code. */
    loadWaveFile(outDataSize: any, unused1: any, outWaveFormat: any, outWaveData: any): any {
        const var_34 = localRef(0);                         // [ebp-0x34] HMMIO (set by sub_439830 in every path)
        const var_30 = zeroInit({}, 'MMCKINFO');            // [ebp-0x30] ckInRiff (0x14 bytes, -0x30..-0x1d)
        const var_1c = zeroInit({}, 'MMCKINFO');            // [ebp-0x1c] ckIn (0x14 bytes, -0x1c..-0x9)
        const var_4 = localRef(0);                          // [ebp-0x4] cbActualRead (out of sub_4399f3)
        let var_8: any;                                          // [ebp-0x8] result
        outWaveData.set(0);                                         // 0x439faf..0x439fb1: xor ecx, ecx; mov [edi], ecx
        outWaveFormat.set(0);                                         // 0x439fb3: mov [esi], ecx
        outDataSize.set(0);                                          // 0x439fb5..0x439fb8: mov edx, [ebp+0xc]; mov [edx], ecx
        let failed: any = true;
        err: {
            // 0x439fba..0x439fc6: lea eax, [ebp-0x30]; push eax; push esi; lea ebx, [ebp-0x34]; push ebx; push [ebp+0x8];
            // call 0x439830 (WaveOpenFile)
            let eax: any = this.openWaveFile(var_34, outWaveFormat, var_30); // 0x439fcb: add esp, 0x10
            var_8 = eax;                                    // 0x439fd0: mov [ebp-0x8], eax
            if (eax !== 0) break err;                       // 0x439fce test eax, eax; 0x439fd3: je 0x43a016 (else 0x439fd5)
            // 0x43a016..0x43a01f: lea ecx, [ebp-0x30]; push ecx; lea ecx, [ebp-0x1c]; push ecx; push ebx; call 0x4399b0
            eax = waveStartDataRead(var_34, var_1c, var_30);       // 0x43a024: add esp, 0xc
            var_8 = eax;                                    // 0x43a029: mov [ebp-0x8], eax
            if (eax !== 0) break err;                       // 0x43a02c: jne 0x439fd5
            // 0x43a02e..0x43a033: push dword [ebp-0x18] (ckIn.cksize); push 0 (GMEM_FIXED); call [0x401eec] (GlobalAlloc)
            eax = GlobalAlloc(0, var_1c.field_0x4);
            outWaveData.set(eax);                                   // 0x43a039: mov [edi], eax
            if (!eax) {                                     // 0x43a03b: test eax, eax; je 0x43a06b
                var_8 = 0xe000;                             // 0x43a06b: mov dword [ebp-0x8], 0xe000; jmp 0x439fd5
                break err;
            }
            // 0x43a03f..0x43a04e: lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x1c]; push ecx; push eax;
            // push dword [ebp-0x18]; push dword [ebp-0x34]; call 0x4399f3 (WaveReadFile)
            eax = waveReadFile(var_34.get(), var_1c.field_0x4, eax, var_1c, var_4);   // 0x43a053: add esp, 0x14
            var_8 = eax;                                    // 0x43a058: mov [ebp-0x8], eax
            if (eax !== 0) break err;                       // 0x43a05b: jne 0x439fd5
            outDataSize.set(var_4.get());                            // 0x43a061..0x43a067: mov eax, [ebp-0x4]; mov ecx, [ebp+0xc]; mov [ecx], eax
            failed = false;                                 // 0x43a069: jmp 0x439ffb
        }
        if (failed) {
            const ecx = outWaveData.get();                          // 0x439fd5: mov ecx, dword [edi]
            if (ecx) {                                      // 0x439fd7: test ecx, ecx; je 0x439fe8
                GlobalFree(ecx);                            // 0x439fdb..0x439fdc: push ecx; call [0x401ef4] (GlobalFree)
                outWaveData.set(0);                                 // 0x439fe2: mov dword [edi], 0
            }
            const eax = outWaveFormat.get();                          // 0x439fe8: mov eax, dword [esi]
            if (eax) {                                      // 0x439fea: test eax, eax; je 0x439ffb
                GlobalFree(eax);                            // 0x439fee..0x439fef: push eax; call [0x401ef4] (GlobalFree)
                outWaveFormat.set(0);                                 // 0x439ff5: mov dword [esi], 0
            }
        }
        if (var_34.get() !== 0) {                           // 0x439ffb: cmp dword [ebp-0x34], 0; je 0x43a00c
            mmioClose(var_34.get(), 0);                     // 0x43a001..0x43a006: push 0; push [ebp-0x34]; call [0x401da8] (mmioClose)
        }
        return var_8;                                       // 0x43a00c: mov eax, [ebp-0x8]
    }

    // Port of sub_408810 — PseudoC-result/sub_408810.c; ghidra fcn.00408810.c; disasm 0x408810
    // Restore/reload(IDirectSound*). ecx = this, s0 = IDirectSound* (only tested for 0); `ret 4`.
    // Returns 1 when s0 == 0, 0 on success or when path/buffer is missing, 2..5 on error (Audio.md §5 notes).
    /** Reloads the wave file and refills the restored DirectSound buffer; returns 0 or an error code. */
    restoreSoundBuffer(directSound: any): any {
        if (directSound === 0) {                          // 0x408819..0x40881d: cmp [ebp+8],0; jne 0x40882b
            return 1;                            // 0x40881f: mov eax, 1; ret 4
        }
        if (this.wavePath[0] === 0) {            // 0x40882b..0x40882e: cmp byte [ebx],0; je 0x4088f8
            return 0;                            // 0x4088f8: xor eax, eax; ret 4
        }
        if (this.soundBuffer === 0) {             // 0x408834..0x40883b: cmp dword [ebx+0x104],0; je 0x4088f8
            return 0;                            // 0x4088f8: xor eax, eax; ret 4
        }
        let eax: any = this.waveFormat;               // 0x408841: mov eax, [ebx+0x100]
        if (eax) {                               // 0x408847..0x408849: test eax,eax; je 0x40885c
            GlobalFree(eax);                     // 0x40884b..0x40884c: push eax; call [0x401ef4] (GlobalFree)
            this.waveFormat = 0;                 // 0x408852: mov dword [ebx+0x100], 0
        }
        const var_1c = localRef(0);              // [ebp-0x1c] wave data HGLOBAL (out, s4 of sub_439fa0)
        const var_10 = localRef(0);              // [ebp-0x10] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
        const var_18 = localRef(0);              // [ebp-0x18] data size (out, s1 of sub_439fa0)
        // 0x40885c..0x408870: push &[ebp-0x1c]; push &[ebx+0x100]; push &[ebp-0x10]; push &[ebp-0x18]; push ebx; call sub_439fa0
        eax = this.loadWaveFile(var_18, var_10, ref(this, 'field_0x100'), var_1c);
        // 0x408875: add esp, 0x14
        if (eax !== 0) {                         // 0x408878..0x40887a: test eax,eax; je 0x408888
            return 2;                            // 0x40887c: mov eax, 2; ret 4
        }
        const var_14 = localRef(var_18.get());   // 0x408888..0x40888b: mov eax,[ebp-0x18]; mov [ebp-0x14], eax
        const var_4 = ref(this, 'field_0x104');   // 0x40888e / 0x408899: lea eax,[ebx+0x104]; mov [ebp-0x4], eax
        let buf: any = var_4.get();                   // 0x408894: mov ecx, [eax]
        // 0x408896..0x40889c: push ecx; call [vtbl+0x50] (IDirectSoundBuffer::Restore)
        eax = buf.restore();
        if (eax !== 0) {                         // 0x40889f..0x4088a1: test eax,eax; jne 0x408901
            GlobalFree(this.waveFormat);         // 0x408901..0x408907: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x40890d: mov dword [ebx+0x100], 0
            GlobalFree(var_1c.get());            // 0x408917..0x40891a: push [ebp-0x1c]; call GlobalFree
            return 3;                            // 0x408920: mov eax, 3; ret 4
        }
        const var_c = localRef(0);               // [ebp-0xc] locked audio pointer 1 (out of Lock)
        buf = var_4.get();                       // 0x4088b6..0x4088b9: mov eax,[ebp-0x4]; mov ecx,[eax]
        // 0x4088a3..0x4088be: push 0; push 0; push 0; push &[ebp-0x14]; push &[ebp-0xc]; push [ebp-0x14]; push 0;
        //                     push buf; call [vtbl+0x2c] (IDirectSoundBuffer::Lock)
        eax = buf.lock(0, var_14.get(), var_c, var_14, 0, 0, 0);
        if (eax !== 0) {                         // 0x4088c1..0x4088c3: test eax,eax; jne 0x40892c
            GlobalFree(this.waveFormat);         // 0x40892c..0x408932: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x408938: mov dword [ebx+0x100], 0
            GlobalFree(var_1c.get());            // 0x408942..0x408945: push [ebp-0x1c]; call GlobalFree
            return 4;                            // 0x40894b: mov eax, 4; ret 4
        }

        memmove(var_c.get(), var_1c.get(), var_14.get()); // 0x4088c5..0x4088ce: memcpy([ebp-0xc], [ebp-0x1c], [ebp-0x14])
        GlobalFree(var_1c.get());                // 0x4088d3..0x4088d6: push [ebp-0x1c]; call GlobalFree
        // 0x4088dc: add esp, 0xc
        buf = var_4.get();                       // 0x4088e9..0x4088ec: mov eax,[ebp-0x4]; mov eax,[eax]
        // 0x4088df..0x4088f1: push 0; push 0; push [ebp-0x14]; push [ebp-0xc]; push buf; call [vtbl+0x4c] (IDirectSoundBuffer::Unlock)
        eax = buf.unlock(var_c.get(), var_14.get(), 0, 0);
        if (eax !== 0) {                         // 0x4088f4..0x4088f6: test eax,eax; jne 0x408957
            GlobalFree(this.waveFormat);         // 0x408957..0x40895d: push [ebx+0x100]; call GlobalFree
            this.waveFormat = 0;                 // 0x408963: mov dword [ebx+0x100], 0
            return 5;                            // 0x40896d: mov eax, 5; ret 4
        }
        return 0;                                // 0x4088f8: xor eax, eax; ret 4
    }
}

// Port of sub_41ee10 — PseudoC-result/sub_41ee10.c; ghidra fcn.0041ee10.c; disasm 0x41ee10
// CSoundSlot[0xcd] array destructor (called from sub_4194f5 @0x41988e with ecx = &CApp+0xe8).
// ecx = the slot array (JS Array of 0xcd CSoundSlot, §7b), plain `ret`.
/** Destroys the application's 0xcd sound slots. */
export function destroySoundSlotArray(slots: any) {
    const var_4 = slots;                       // 0x41ee14: mov [ebp-0x4], ecx
    // 0x41ee17..0x41ee29: push 0x41ee40 (dtor); push 0xcd (count); push 0x108 (size); push [ebp-0x4]; call sub_46b7c4
    crtVecDtor(var_4, 0x108, 0xcd, 0x41ee40);
    // 0x41ee2e: add esp, 0x10
    return; // eax not set: original returns caller's stale eax
}

