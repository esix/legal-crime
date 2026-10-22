// CCDAudio — vtable 0x48e7c8, static instance 0x4a0e54, size 0x20 (inferred) (Audio.md §3).
// CD music through MCI ("cdaudio"). Faithful port; see docs/specs/structs/_conventions.md.
//
// Notes:
//  - The MCI parameter blocks (MCI_OPEN_PARMS 0x14, MCI_SET_PARMS 0xc, MCI_STATUS_PARMS 0x10,
//    MCI_PLAY_PARMS 0xc) have no W32_* layout in _layouts_extra.json, so they are stack-local raw byte
//    buffers (Uint8Array, written/read with wr32/rd32 at the SDK byte offsets), as free_402000.js does
//    for BITMAPFILEHEADER (§12c pattern). They are passed to the mciSendCommandA host shim as dwParam.
//  - mciSendCommandA is the import at 0x401d54 (reko Capone_idata.asm l.362).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { byteN, irem32, rd32, wr32 } from "../runtime/mem.js";
import { mciSendCommandA } from "../runtime/win32.js";
import { setClass } from "./classes.ts";
import { clock } from "./crt.js";
// </imports>

// vtable 0x48e7c8
export class CCDAudio {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Port of sub_460990 — PseudoC-result/sub_460990.c; ghidra fcn.00460990.c (absent); disasm 0x460990
    // vtable slot +0x0 (Play the track at +0x18). thiscall (this, s0), ret 4; s0 is never read.
    // Returns 1 if MCI_PLAY succeeded, else 0 (and closes the device on failure).
    /** MCI-play the current CD track; close device on failure */
    play(unused: any): any {
      if (this.isDeviceOpen === 0) {     // 0x460999: cmp dword [ebx+0x14], 0x0; jne 0x4609a8
        return 0;                     // 0x46099f: xor eax, eax
      }
      const var_c = new Uint8Array(0xc); // MCI_PLAY_PARMS at [ebp-0xc] (stack local, no W32 layout; raw bytes)
      let eax: any = 0;                    // 0x4609a8: xor eax, eax
      wr32(var_c, 0x4, eax);          // 0x4609aa: mov [ebp-0x8], eax (dead store)
      wr32(var_c, 0x8, eax);          // 0x4609ad: mov [ebp-0x4], eax (dead store)
      eax = byteN(this.currentTrack, 0); // 0x4609b0..0x4609b2: xor eax, eax; mov al, byte [ebx+0x18]
      wr32(var_c, 0x4, eax);          // 0x4609b5: mov [ebp-0x8], eax (dwFrom = track)
      eax = (byteN(this.currentTrack, 0) + 1) & 0xff; // 0x4609b8..0x4609bc: mov al, byte [ebx+0x18]; inc eax; movzx eax, al
      wr32(var_c, 0x8, eax);          // 0x4609bf: mov [ebp-0x4], eax (dwTo = track+1)
      wr32(var_c, 0x0, G.data_477998); // 0x4609c2..0x4609c7: mov eax,[0x477998]; mov [ebp-0xc], eax (dwCallback = main HWND)
      // 0x4609ca..0x4609d8: lea eax,[ebp-0xc]; push eax; push 0xd (NOTIFY|FROM|TO); push 0x806 (MCI_PLAY);
      //                     push [ebx+0x10]; call [0x401d54]
      eax = mciSendCommandA(this.deviceId, 0x806, 0xd, var_c);
      if (eax === 0) {                // 0x4609de: test eax, eax; jne 0x4609ee
        return 1;                     // 0x4609e2: mov eax, 0x1
      }
      // 0x4609ee..0x4609fa: push 0; push 0; push 0x804 (MCI_CLOSE); push [ebx+0x10]; call [0x401d54]
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;                       // 0x460a00: xor eax, eax
    }

    // Port of sub_460a91 — PseudoC-result/sub_460a91.c; ghidra fcn.00460a91.c; disasm 0x460a91
    // vtable slot +0x4 (Stop). thiscall (this), plain ret. Returns 1 if MCI_STOP succeeded; on failure it
    // closes the device and returns 0. Returns 0 if the device was never opened.
    /** MCI-stop CD playback; close device on failure */
    stop(): any {
      if (this.isDeviceOpen === 0) {   // 0x460a98..0x460a9b: cmp dword [eax+0x14], 0x0; jne 0x460aa7
        return 0;                     // 0x460aa1: xor eax, eax
      }
      // 0x460aa7..0x460ab6: push 0; push 0; push 0x808 (MCI_STOP); push [eax+0x10]; call [0x401d54]
      const eax = mciSendCommandA(this.deviceId, 0x808, 0, 0);
      if (eax === 0) {                // 0x460abc: test eax, eax; jne 0x460ac9
        return 1;                     // 0x460ac0: mov eax, 0x1
      }
      // 0x460ac9..0x460ad8: push 0; push 0; push 0x804 (MCI_CLOSE); push [eax+0x10]; call [0x401d54]
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;                       // 0x460ade: xor eax, eax
    }

    // Port of sub_460ae4 — PseudoC-result/sub_460ae4.c; ghidra fcn.00460ae4.c (absent); disasm 0x460ae4
    // vtable slot +0x8: empty body, ret 0x10 (4 stack slots, none read). ecx param per §7a Q1 (unused).
    // No caller found (Audio.md Q3).
    /** Empty 4-argument handler, no callers found (likely device notify callback) */
    onDeviceCallback(handle: any, msg: any, param1: any, param2: any): any {
      return;                         // eax not set: original returns caller's stale eax
    }

    // Port of sub_460868 — PseudoC-result/sub_460868.c; ghidra fcn.00460868.c; disasm 0x460868
    // Dtor (thiscall; called by sub_41ede4 @0x41edec). _abi.json returns "none". Plain ret (0x46088e).
    /** Destructor: closes the MCI CD device if it was opened. */
    destroy(): any {
      setClass(this, CCDAudio);         // 0x46086e: mov dword [ebx], 0x48e7c8
      if (this.isDeviceOpen !== 0) {     // 0x460874: cmp dword [ebx+0x14], 0x0; je 0x46088c
        // 0x46087a..0x460886: push 0; push 0; push 0x804 (MCI_CLOSE); push [ebx+0x10]; call [0x401d54] mciSendCommandA
        mciSendCommandA(this.deviceId, 0x804, 0, 0);
      }
      return;                         // eax not set: original returns caller's stale eax
    }

    // Port of sub_460890 — PseudoC-result/sub_460890.c; ghidra fcn.00460890.c; disasm 0x460890
    // Open (thiscall; called @0x419fb4 with ecx = 0x4a0e54). Plain ret. Returns 1 on success, 0 on failure.
    // Frame: MCI_OPEN_PARMS [ebp-0x34..-0x20), MCI_SET_PARMS [ebp-0x20..-0x14), MCI_STATUS_PARMS [ebp-0x14..-0x4),
    // [ebp-0x4] = &this->+0x10.
    /** Opens the MCI cdaudio device, sets TMSF format, reads track count; returns 1 on success. */
    openDevice(): any {
      // MCI_OPEN_PARMS.dwCallback (+0x0), lpstrElementName (+0xc), lpstrAlias (+0x10) are never written (stack garbage
      // in the original) and never read: the only flags pushed are 0x2000 (MCI_OPEN_TYPE, push @0x4608a4), without
      // MCI_NOTIFY (0x1), MCI_OPEN_ELEMENT (0x200) or MCI_OPEN_ALIAS (0x400) that would make MCI read them. Kept as 0.
      const var_34 = new Uint8Array(0x14); // MCI_OPEN_PARMS at [ebp-0x34] (stack local, no W32 layout; raw bytes)
      wr32(var_34, 0x8, 0x48e774);    // 0x460899: mov [ebp-0x2c], 0x48e774 (lpstrDeviceType = "cdaudio")
      // 0x4608a0..0x4608b0: lea eax,[ebp-0x34]; push eax; push 0x2000; push 0x803 (MCI_OPEN); push 0; call [0x401d54]
      let eax: any = mciSendCommandA(0, 0x803, 0x2000, var_34);
      if (eax !== 0) {                // 0x4608b6: test eax, eax; je 0x4608c1
        return 0;                     // 0x4608ba: xor eax, eax
      }
      eax = rd32(var_34, 0x4);        // 0x4608c1: mov eax, [ebp-0x30] (MCI_OPEN_PARMS.wDeviceID)
      // 0x4608c4..0x4608c7: lea ecx,[ebx+0x10]; mov [ecx], eax (pointer to this->+0x10, kept in [ebp-0x4] @0x4608e0)
      this.deviceId = eax >>> 0;
      // MCI_SET_PARMS.dwCallback (+0x0) and dwAudio (+0x8) are never written (stack garbage) and never read: flags 0x400
      // (MCI_SET_TIME_FORMAT, push @0x4608d4) only, no MCI_NOTIFY (0x1) or MCI_SET_AUDIO (0x800). Kept as 0.
      const var_20 = new Uint8Array(0xc); // MCI_SET_PARMS at [ebp-0x20] (stack local, no W32 layout; raw bytes)
      wr32(var_20, 0x4, 0xa);         // 0x4608c9: mov [ebp-0x1c], 0xa (dwTimeFormat = MCI_FORMAT_TMSF)
      // 0x4608d0..0x4608e3: lea eax,[ebp-0x20]; push eax; push 0x400; push 0x80d (MCI_SET); push [ecx]; call [0x401d54]
      eax = mciSendCommandA(this.deviceId, 0x80d, 0x400, var_20);
      if (eax === 0) {                // 0x4608e9: test eax, eax; jne 0x460934
        // MCI_STATUS_PARMS.dwCallback (+0x0) and dwTrack (+0xc) are never written (stack garbage) and never read: flags
        // 0x100 (MCI_STATUS_ITEM, push @0x4608f8) only, no MCI_NOTIFY (0x1) or MCI_TRACK (0x10). Kept as 0.
        const var_14 = new Uint8Array(0x10); // MCI_STATUS_PARMS at [ebp-0x14] (stack local, no W32 layout; raw bytes)
        wr32(var_14, 0x8, 0x3);       // 0x4608ed: mov [ebp-0xc], 0x3 (dwItem = MCI_STATUS_NUMBER_OF_TRACKS)
        // 0x4608f4..0x460907: lea eax,[ebp-0x14]; push eax; push 0x100; push 0x814 (MCI_STATUS);
        //                     mov eax,[ebp-0x4]; push [eax]; call [0x401d54]
        eax = mciSendCommandA(this.deviceId, 0x814, 0x100, var_14);
        if (eax === 0) {              // 0x46090d: test eax, eax; jne 0x460934
          eax = rd32(var_14, 0x4);    // 0x460911: mov eax, [ebp-0x10] (MCI_STATUS_PARMS.dwReturn)
          this.trackCount = eax | 0;   // 0x460914: mov [ebx+0x1c], eax (raw track count)
          const ecx = 0x14;           // 0x460917: mov ecx, 0x14
          if (eax >= ecx) {           // 0x46091c: cmp eax, ecx; jge 0x460922 (signed)
            eax = ecx;                // 0x460922: mov eax, ecx
          }
          this.trackCount = eax | 0;   // 0x460924: mov [ebx+0x1c], eax (clamped to 20)
          eax = 1;                    // 0x460927: mov eax, 0x1
          this.isDeviceOpen = eax;       // 0x46092c: mov [ebx+0x14], eax
          return eax;
        }
      }
      // 0x460934..0x460940: push 0; push 0; push 0x804 (MCI_CLOSE); push [ebx+0x10]; call [0x401d54]
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;                       // 0x460946: xor eax, eax
    }

    // Port of sub_460950 — PseudoC-result/sub_460950.c; ghidra fcn.00460950.c; disasm 0x460950
    // Pick the next track (thiscall; called @0x460a32 from sub_460a10). Plain ret; returns 0.
    /** Chooses the track: 2 in mode 0, else 1 or a random track in 1..trackCount-1. */
    pickNextTrack(): any {
      const eax = this.musicMode;      // 0x460956: mov eax, [esi+0x4]
      if (eax === 0) {                // 0x460959: test eax, eax; je 0x46095f
        this.currentTrack = 2;           // 0x46095f: mov dword [esi+0x18], 0x2
      } else if (this.trackCount < 2) { // 0x460968: cmp dword [esi+0x1c], 0x2; jge 0x460977 (signed)
        this.currentTrack = 1;           // 0x46096e: mov dword [esi+0x18], 0x1
      } else {
        const r = clock();       // 0x460977: call sub_46a388 (CRT clock)
        const ecx = (this.trackCount - 1) | 0; // 0x46097c..0x46097f: mov ecx, [esi+0x1c]; dec ecx
        const edx = irem32(r, ecx, 0x460981);    // 0x460980..0x460981: cdq; idiv ecx (signed remainder)
        this.currentTrack = (edx + 1) | 0; // 0x460983..0x460984: inc edx; mov [esi+0x18], edx
      }
      return 0;                       // 0x460987: xor eax, eax
    }

    // Port of sub_460a10 — PseudoC-result/sub_460a10.c; ghidra fcn.00460a10.c; disasm 0x460a10
    // thiscall (this, mode, restart), ret 8 (0x460a41). eax at exit: mode (restart == 0), 0 (level <= 0),
    // or the result of vtable[0] (Play).
    /** Stores the music mode; if restart, stops and plays a newly picked track when music is on. */
    setMusicMode(mode: any, restart: any): any {
      let eax: any = mode;                 // 0x460a16: mov eax, [ebp+0x8]
      this.musicMode = eax | 0;        // 0x460a19: mov [ebx+0x4], eax
      if (restart !== 0) {               // 0x460a1c: cmp dword [ebp+0xc], 0x0; je 0x460a3f
        this.stop();         // 0x460a22..0x460a26: mov ecx, ebx; mov eax,[ebx]; call [eax+0x4] (Stop)
        eax = 0;                      // 0x460a29: xor eax, eax
        if (this.musicLevel > eax) {    // 0x460a2b: cmp [ebx+0x8], eax; jle 0x460a3f (signed)
          this.pickNextTrack();            // 0x460a30..0x460a32: mov ecx, ebx; call sub_460950
          // 0x460a37..0x460a3d: push 0; mov ecx, ebx; mov eax,[ebx]; call [eax] (Play)
          eax = this.play(0);
        }
      }
      return eax;
    }

    // Port of sub_460a44 — PseudoC-result/sub_460a44.c; ghidra fcn.00460a44.c; disasm 0x460a44
    // Set CD music level (thiscall (this, level), ret 4 at 0x460a8e). Level 0 stops, 0 -> nonzero plays,
    // nonzero -> other nonzero goes through the 15-way jump table 0x48e77c whose targets are all 0x460a8a (exit).
    /** Sets the CD music level: 0 stops playback, off-to-on starts playing the current track. */
    setMusicLevel(level: any): any {
      const edi = level | 0;           // 0x460a4c: mov edi, [ebp+0x8] (full dword)
      if (edi === 0) {                // 0x460a4f: test edi, edi; jne 0x460a5f
        this.musicLevel = edi | 0;      // 0x460a53: mov [esi+0x8], edi
        // 0x460a56..0x460a5a: mov ecx, esi; mov edx,[esi]; call [edx+0x4] (Stop); eax = its result
        return this.stop();  // 0x460a5d: jmp 0x460a8a
      }
      if (this.musicLevel === 0) {      // 0x460a5f: cmp dword [esi+0x8], 0x0; jne 0x460a72
        this.musicLevel = edi | 0;      // 0x460a65: mov [esi+0x8], edi
        // 0x460a68..0x460a6e: push 0; mov ecx, esi; mov edx,[esi]; call [edx] (Play); eax = its result
        return this.play(0); // 0x460a70: jmp 0x460a8a
      }
      const ecx = this.musicLevel;      // 0x460a72: mov ecx, [esi+0x8]
      if (ecx === edi) {              // 0x460a75: cmp ecx, edi; je 0x460a8a
        return;                       // eax not set: original returns caller's stale eax
      }
      const ebx = edi;                // 0x460a79: mov ebx, edi
      this.musicLevel = ebx | 0;        // 0x460a7b: mov [esi+0x8], ebx
      if ((ebx >>> 0) > 0xe) {        // 0x460a7e: cmp ebx, 0xe; ja 0x460a8a (unsigned)
        return;                       // eax not set: original returns caller's stale eax
      }
      // 0x460a83: jmp dword [4*ebx + 0x48e77c] — jump table read from the image
      switch (ro_u32(0x48e77c + ebx * 4)) {
        case 0x460a8a:                // every one of the 15 entries at 0x48e77c..0x48e7b4 is 0x460a8a (exit)
          return;                     // eax not set: original returns caller's stale eax
        default:
          throw new Error('sub_460a44: unexpected jump target in table 0x48e77c');
      }
    }

    // Port of sub_460846 — PseudoC-result/sub_460846.c; ghidra fcn.00460846.c; disasm 0x460846
    // Ctor (fastcall, ecx = this; called from CRT initializer sub_41edf3 @0x41edfb with ecx = 0x4a0e54).
    // Returns this (0x460849: mov eax, ecx). Plain ret (0x460867).
    /** Constructor (CCDAudio). */
    initCDAudio(): any {
      setClass(this, CCDAudio);         // 0x46084b: mov dword [eax], 0x48e7c8
      this.isDeviceOpen = 0;             // 0x460851: mov dword [eax+0x14], 0x0
      this.currentTrack = 2;             // 0x460858: mov dword [eax+0x18], 0x2
      this.trackCount = 0xe;           // 0x46085f: mov dword [eax+0x1c], 0xe
      return this;
    }

    // Port of sub_408db0 — PseudoC-result/sub_408db0.c; ghidra fcn.00408db0.c; disasm 0x408db0
    // thiscall getter: returns this->+0x4 (music mode). Plain ret (0x408dc0).
    /** Returns the current music mode (+0x4). */
    getMusicMode(): any {
      return this.musicMode;          // 0x408db4..0x408dba: mov eax, [ecx+0x4]
    }


}

