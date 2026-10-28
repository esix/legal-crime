// CD music player through MCI ("cdaudio"): open the device, pick and play tracks, music mode and level.
// The MCI parameter blocks (MCI_SET_PARMS 0xc, MCI_STATUS_PARMS 0x10, MCI_PLAY_PARMS 0xc) are stack-local raw byte
// buffers (Uint8Array, written/read with wr32/rd32 at the SDK byte offsets), passed to mciSendCommandA as dwParam;
// MCI_OPEN_PARMS is an object { deviceId, deviceType }.
// Original: vtable 0x48e7c8, size 0x20 (inferred), one static instance (G.cdAudio).
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { byteN, irem32, rd32, wr32 } from "../runtime/mem.ts";
import { mciSendCommandA } from "../runtime/win32.ts";
import { setClass } from "./classes.ts";
import { atexit, clock } from "./crt.ts";
// </imports>

// MCI commands, flags and values (mmsystem.h). TODO(r13): move to the shared Windows SDK constant module (host/mm.ts
// already exports MCI_PLAY).
const MCI_OPEN = 0x803;
const MCI_CLOSE = 0x804;
const MCI_PLAY = 0x806;
const MCI_STOP = 0x808;
const MCI_SET = 0x80d;
const MCI_STATUS = 0x814;
const MCI_PLAY_FLAGS = 0xd;                   // MCI_NOTIFY | MCI_FROM | MCI_TO
const MCI_OPEN_TYPE = 0x2000;
const MCI_SET_TIME_FORMAT = 0x400;
const MCI_FORMAT_TMSF = 0xa;
const MCI_STATUS_ITEM = 0x100;
const MCI_STATUS_NUMBER_OF_TRACKS = 3;
// The highest track count kept (trackCount is clamped to it).
const MAX_TRACK_COUNT = 0x14;

/** CCDAudio.musicMode, the first argument of setMusicMode / setCdMusicMode. Only VICTORY picks a fixed track (2);
 *  the others play a random track (pickNextTrack), so MENU, GAME and DEFEAT sound alike. */
export const MUSIC_MODE = {
    /** The game-end screen after a win. */
    VICTORY: 0,
    /** The menus: leaving the game-end screen, back to the game list, and every MM_MCINOTIFY (track ended). */
    MENU: 1,
    /** The game screen, once it opens. */
    GAME: 2,
    /** The game-end screen after a loss. */
    DEFEAT: 4,
};

export class CCDAudio {
    declare musicMode: number;
    declare musicLevel: number;
    declare deviceId: number;       // MCI device id
    declare isDeviceOpen: number;
    declare currentTrack: number;
    declare trackCount: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_460990 at 0x460990
    // vtable slot +0x0. Plays currentTrack; the argument is never read.
    // Returns 1 if MCI_PLAY succeeded, else 0 (and closes the device on failure).
    /** MCI-play the current CD track; close device on failure */
    play(unused: number) {
      if (this.isDeviceOpen === 0) {
        return 0;
      }
      const playParms = new Uint8Array(0xc); // MCI_PLAY_PARMS
      wr32(playParms, 4, 0);                                            // dwFrom
      wr32(playParms, 8, 0);                                            // dwTo
      wr32(playParms, 4, byteN(this.currentTrack, 0));                  // dwFrom = TMSF track
      wr32(playParms, 8, (byteN(this.currentTrack, 0) + 1) & 0xff);     // dwTo = next track
      // dwCallback = the main HWND. UNVERIFIED: a host window is an object, so the bytes written are 0 (the host's CD
      // audio fails at MCI_OPEN, so this is not reached).
      wr32(playParms, 0, G.mainWindow as unknown as number);
      const err = mciSendCommandA(this.deviceId, MCI_PLAY, MCI_PLAY_FLAGS, playParms);
      if (err === 0) {
        return 1;
      }
      mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
      return 0;
    }

    // Original: sub_460a91 at 0x460a91
    // vtable slot +0x4. Returns 1 if MCI_STOP succeeded; on failure it
    // closes the device and returns 0. Returns 0 if the device was never opened.
    /** MCI-stop CD playback; close device on failure */
    stop() {
      if (this.isDeviceOpen === 0) {
        return 0;
      }
      const err = mciSendCommandA(this.deviceId, MCI_STOP, 0, 0);
      if (err === 0) {
        return 1;
      }
      mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
      return 0;
    }

    // Original: sub_460868 at 0x460868
    // Called by the atexit callback destroyCdAudioAtExit.
    /** Destructor: closes the MCI CD device if it was opened. */
    destroy() {
      setClass(this, CCDAudio);
      if (this.isDeviceOpen !== 0) {
        mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
      }
      return;
    }

    // Original: sub_460890 at 0x460890
    // Called during app window init. Returns 1 on success, 0 on failure.
    /** Opens the MCI cdaudio device, sets TMSF format, reads track count; returns 1 on success. */
    openDevice() {
      // MCI_OPEN_PARMS.dwCallback (+0x0), lpstrElementName (+0xc), lpstrAlias (+0x10) are never written (stack garbage
      // in the original) and never read: the only flag passed is 0x2000 (MCI_OPEN_TYPE), without
      // MCI_NOTIFY (0x1), MCI_OPEN_ELEMENT (0x200) or MCI_OPEN_ALIAS (0x400) that would make MCI read them. Kept as 0.
      const openParms = { deviceId: 0, deviceType: "cdaudio" }; // MCI_OPEN_PARMS
      let err = mciSendCommandA(0, MCI_OPEN, MCI_OPEN_TYPE, openParms);
      if (err !== 0) {
        return 0;
      }
      this.deviceId = openParms.deviceId >>> 0;
      // MCI_SET_PARMS.dwCallback (+0x0) and dwAudio (+0x8) are never written (stack garbage) and never read: flags 0x400
      // (MCI_SET_TIME_FORMAT) only, no MCI_NOTIFY (0x1) or MCI_SET_AUDIO (0x800). Kept as 0.
      const setParms = new Uint8Array(0xc); // MCI_SET_PARMS
      wr32(setParms, 4, MCI_FORMAT_TMSF);   // dwTimeFormat
      err = mciSendCommandA(this.deviceId, MCI_SET, MCI_SET_TIME_FORMAT, setParms);
      if (err === 0) {
        // MCI_STATUS_PARMS.dwCallback (+0x0) and dwTrack (+0xc) are never written (stack garbage) and never read: flags
        // 0x100 (MCI_STATUS_ITEM) only, no MCI_NOTIFY (0x1) or MCI_TRACK (0x10). Kept as 0.
        const statusParms = new Uint8Array(0x10); // MCI_STATUS_PARMS
        wr32(statusParms, 8, MCI_STATUS_NUMBER_OF_TRACKS);   // dwItem
        err = mciSendCommandA(this.deviceId, MCI_STATUS, MCI_STATUS_ITEM, statusParms);
        if (err === 0) {
          let trackCount = rd32(statusParms, 4);   // dwReturn
          this.trackCount = trackCount | 0;   // raw track count
          if (trackCount >= MAX_TRACK_COUNT) {
            trackCount = MAX_TRACK_COUNT;
          }
          this.trackCount = trackCount | 0;
          this.isDeviceOpen = 1;
          return 1;
        }
      }
      mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
      return 0;
    }

    // Original: sub_460950 at 0x460950
    // Called from setMusicMode. Returns 0.
    /** Chooses the track: 2 in MUSIC_MODE.VICTORY, else 1 or a random track in 1..trackCount-1. */
    pickNextTrack() {
      const mode = this.musicMode;
      if (mode === MUSIC_MODE.VICTORY) {
        this.currentTrack = 2;
      } else if (this.trackCount < 2) {
        this.currentTrack = 1;
      } else {
        const ticks = clock();       // CRT clock
        const range = (this.trackCount - 1) | 0;
        const roll = irem32(ticks, range, 0x460981);
        this.currentTrack = (roll + 1) | 0;
      }
      return 0;
    }

    // Original: sub_460a10 at 0x460a10
    // Returns mode (restart == 0), 0 (level <= 0), or the result of play().
    /** Stores the music mode (MUSIC_MODE); if restart, stops and plays a newly picked track when music is on. */
    setMusicMode(mode: number, restart: number) {
      this.musicMode = mode | 0;
      if (restart === 0) {
        return mode;
      }
      this.stop();
      if (this.musicLevel > 0) {
        this.pickNextTrack();
        return this.play(0);
      }
      return 0;
    }

    // Original: sub_460a44 at 0x460a44
    // Level 0 stops, 0 -> nonzero plays, nonzero -> other nonzero only stores the level (the original then
    // dispatches levels 1..14 through a jump table whose 15 entries all exit).
    /** Sets the CD music level: 0 stops playback, off-to-on starts playing the current track. */
    setMusicLevel(level: number) {
      const newLevel = level | 0;
      if (newLevel === 0) {
        this.musicLevel = newLevel;
        return this.stop();
      }
      if (this.musicLevel === 0) {
        this.musicLevel = newLevel;
        return this.play(0);
      }
      const oldLevel = this.musicLevel;
      if (oldLevel === newLevel) {
        return;
      }
      this.musicLevel = newLevel;
      return;
    }

    // Original: sub_460846 at 0x460846
    // Called from the static initializer constructCDAudioGlobal.
    /** Constructor (CCDAudio). */
    initCDAudio(): this {
      setClass(this, CCDAudio);
      this.isDeviceOpen = 0;
      this.currentTrack = 2;
      this.trackCount = 0xe;
      return this;
    }

}

// The static CD audio object G.cdAudio: its static initializer and atexit destructor (moved here from app.ts).
// TODO(r13): P1 deletes the copies in app.ts and makes host/winmain.ts import constructCDAudioGlobal from here.

// Original: sub_41ede4 at 0x41ede4
// Registered by constructCDAudioGlobal.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit(): void {
    G.cdAudio.destroy();
}

// Original: sub_41edf3 at 0x41edf3
// Returns the atexit result.
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal(): number {
    G.cdAudio.initCDAudio();
    return atexit(destroyCdAudioAtExit);
}
