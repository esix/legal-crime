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

    // Original: sub_460990 at 0x460990
    // vtable slot +0x0 (Play the track at +0x18). thiscall (this, s0), ret 4; s0 is never read.
    // Returns 1 if MCI_PLAY succeeded, else 0 (and closes the device on failure).
    /** MCI-play the current CD track; close device on failure */
    play(unused: any): any {
      if (this.isDeviceOpen === 0) {
        return 0;
      }
      const playParms = new Uint8Array(0xc); // MCI_PLAY_PARMS at [ebp-0xc] (stack local, no W32 layout; raw bytes)
      let value: any = 0;
      wr32(playParms, 0x4, value);
      wr32(playParms, 0x8, value);
      value = byteN(this.currentTrack, 0);
      wr32(playParms, 0x4, value);
      value = (byteN(this.currentTrack, 0) + 1) & 0xff;
      wr32(playParms, 0x8, value);
      wr32(playParms, 0x0, G.data_477998); // dwCallback = main HWND
      value = mciSendCommandA(this.deviceId, 0x806, 0xd, playParms);
      if (value === 0) {
        return 1;
      }
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;
    }

    // Original: sub_460a91 at 0x460a91
    // vtable slot +0x4 (Stop). thiscall (this), plain ret. Returns 1 if MCI_STOP succeeded; on failure it
    // closes the device and returns 0. Returns 0 if the device was never opened.
    /** MCI-stop CD playback; close device on failure */
    stop(): any {
      if (this.isDeviceOpen === 0) {
        return 0;
      }
      const err = mciSendCommandA(this.deviceId, 0x808, 0, 0);
      if (err === 0) {
        return 1;
      }
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;
    }

    // Original: sub_460ae4 at 0x460ae4
    // vtable slot +0x8: empty body, ret 0x10 (4 stack slots, none read). ecx param per §7a Q1 (unused).
    // No caller found (Audio.md Q3).
    /** Empty 4-argument handler, no callers found (likely device notify callback) */
    onDeviceCallback(handle: any, msg: any, param1: any, param2: any): any {
      return;                         // eax not set: original returns caller's stale eax
    }

    // Original: sub_460868 at 0x460868
    // Dtor (thiscall; called by sub_41ede4 @0x41edec). _abi.json returns "none". Plain ret (0x46088e).
    /** Destructor: closes the MCI CD device if it was opened. */
    destroy(): any {
      setClass(this, CCDAudio);
      if (this.isDeviceOpen !== 0) {
        mciSendCommandA(this.deviceId, 0x804, 0, 0);
      }
      return;                         // eax not set: original returns caller's stale eax
    }

    // Original: sub_460890 at 0x460890
    // Open (thiscall; called @0x419fb4 with ecx = 0x4a0e54). Plain ret. Returns 1 on success, 0 on failure.
    // Frame: MCI_OPEN_PARMS [ebp-0x34..-0x20), MCI_SET_PARMS [ebp-0x20..-0x14), MCI_STATUS_PARMS [ebp-0x14..-0x4),
    /** Opens the MCI cdaudio device, sets TMSF format, reads track count; returns 1 on success. */
    openDevice(): any {
      // MCI_OPEN_PARMS.dwCallback (+0x0), lpstrElementName (+0xc), lpstrAlias (+0x10) are never written (stack garbage
      // in the original) and never read: the only flags pushed are 0x2000 (MCI_OPEN_TYPE, push @0x4608a4), without
      // MCI_NOTIFY (0x1), MCI_OPEN_ELEMENT (0x200) or MCI_OPEN_ALIAS (0x400) that would make MCI read them. Kept as 0.
      const openParms = new Uint8Array(0x14); // MCI_OPEN_PARMS at [ebp-0x34] (stack local, no W32 layout; raw bytes)
      wr32(openParms, 0x8, 0x48e774);    // lpstrDeviceType = "cdaudio"
      let result: any = mciSendCommandA(0, 0x803, 0x2000, openParms);
      if (result !== 0) {
        return 0;
      }
      result = rd32(openParms, 0x4);
      // pointer to this->+0x10, kept in [ebp-0x4] @0x4608e0
      this.deviceId = result >>> 0;
      // MCI_SET_PARMS.dwCallback (+0x0) and dwAudio (+0x8) are never written (stack garbage) and never read: flags 0x400
      // (MCI_SET_TIME_FORMAT, push @0x4608d4) only, no MCI_NOTIFY (0x1) or MCI_SET_AUDIO (0x800). Kept as 0.
      const setParms = new Uint8Array(0xc); // MCI_SET_PARMS at [ebp-0x20] (stack local, no W32 layout; raw bytes)
      wr32(setParms, 0x4, 0xa);         // dwTimeFormat = MCI_FORMAT_TMSF
      result = mciSendCommandA(this.deviceId, 0x80d, 0x400, setParms);
      if (result === 0) {
        // MCI_STATUS_PARMS.dwCallback (+0x0) and dwTrack (+0xc) are never written (stack garbage) and never read: flags
        // 0x100 (MCI_STATUS_ITEM, push @0x4608f8) only, no MCI_NOTIFY (0x1) or MCI_TRACK (0x10). Kept as 0.
        const statusParms = new Uint8Array(0x10); // MCI_STATUS_PARMS at [ebp-0x14] (stack local, no W32 layout; raw bytes)
        wr32(statusParms, 0x8, 0x3);
        result = mciSendCommandA(this.deviceId, 0x814, 0x100, statusParms);
        if (result === 0) {
          result = rd32(statusParms, 0x4);
          this.trackCount = result | 0;   // raw track count
          const maxTracks = 0x14;
          if (result >= maxTracks) {
            result = maxTracks;
          }
          this.trackCount = result | 0;
          result = 1;
          this.isDeviceOpen = result;
          return result;
        }
      }
      mciSendCommandA(this.deviceId, 0x804, 0, 0);
      return 0;
    }

    // Original: sub_460950 at 0x460950
    // Pick the next track (thiscall; called @0x460a32 from sub_460a10). Plain ret; returns 0.
    /** Chooses the track: 2 in mode 0, else 1 or a random track in 1..trackCount-1. */
    pickNextTrack(): any {
      const mode = this.musicMode;
      if (mode === 0) {
        this.currentTrack = 2;
      } else if (this.trackCount < 2) {
        this.currentTrack = 1;
      } else {
        const r = clock();       // CRT clock
        const range = (this.trackCount - 1) | 0;
        const roll = irem32(r, range, 0x460981);
        this.currentTrack = (roll + 1) | 0;
      }
      return 0;
    }

    // Original: sub_460a10 at 0x460a10
    // thiscall (this, mode, restart), ret 8 (0x460a41). eax at exit: mode (restart == 0), 0 (level <= 0),
    // or the result of vtable[0] (Play).
    /** Stores the music mode; if restart, stops and plays a newly picked track when music is on. */
    setMusicMode(mode: any, restart: any): any {
      let result: any = mode;
      this.musicMode = result | 0;
      if (restart !== 0) {
        this.stop();
        result = 0;
        if (this.musicLevel > result) {
          this.pickNextTrack();
          result = this.play(0);
        }
      }
      return result;
    }

    // Original: sub_460a44 at 0x460a44
    // Set CD music level (thiscall (this, level), ret 4 at 0x460a8e). Level 0 stops, 0 -> nonzero plays,
    // nonzero -> other nonzero goes through the 15-way jump table 0x48e77c whose targets are all 0x460a8a (exit).
    /** Sets the CD music level: 0 stops playback, off-to-on starts playing the current track. */
    setMusicLevel(level: any): any {
      const newLevel = level | 0;
      if (newLevel === 0) {
        this.musicLevel = newLevel | 0;
        return this.stop();
      }
      if (this.musicLevel === 0) {
        this.musicLevel = newLevel | 0;
        return this.play(0);
      }
      const oldLevel = this.musicLevel;
      if (oldLevel === newLevel) {
        return;                       // eax not set: original returns caller's stale eax
      }
      this.musicLevel = newLevel | 0;
      if ((newLevel >>> 0) > 0xe) {
        return;                       // eax not set: original returns caller's stale eax
      }
      // jump table read from the image
      switch (ro_u32(0x48e77c + newLevel * 4)) {
        case 0x460a8a:                // every one of the 15 entries at 0x48e77c..0x48e7b4 is 0x460a8a (exit)
          return;                     // eax not set: original returns caller's stale eax
        default:
          throw new Error('sub_460a44: unexpected jump target in table 0x48e77c');
      }
    }

    // Original: sub_460846 at 0x460846
    // Ctor (fastcall, ecx = this; called from CRT initializer sub_41edf3 @0x41edfb with ecx = 0x4a0e54).
    // Returns this (0x460849: mov eax, ecx). Plain ret (0x460867).
    /** Constructor (CCDAudio). */
    initCDAudio(): any {
      setClass(this, CCDAudio);
      this.isDeviceOpen = 0;
      this.currentTrack = 2;
      this.trackCount = 0xe;
      return this;
    }

    // Original: sub_408db0 at 0x408db0
    // thiscall getter: returns this->+0x4 (music mode). Plain ret (0x408dc0).
    /** Returns the current music mode (+0x4). */
    getMusicMode(): any {
      return this.musicMode;
    }


}

