// CD music player through MCI ("cdaudio"): open the device, pick and play tracks, music mode and level.
// The MCI parameter blocks (MCI_SET_PARMS 0xc, MCI_STATUS_PARMS 0x10, MCI_PLAY_PARMS 0xc) are stack-local raw byte
// buffers (Uint8Array, written/read with wr32/rd32 at the SDK byte offsets), passed to mciSendCommandA as dwParam;
// MCI_OPEN_PARMS is an object { deviceId, deviceType }.
// The music is the game CD's audio tracks 2-14, played by host/mm.ts (files and track table: host/media_index.ts).
// play asks MCI to post MM_MCINOTIFY when the track ends; CApp.windowProc then calls setMusicMode(MUSIC_MODE.MENU, 1),
// which picks and plays the next track. A failed play or stop closes the device but leaves isDeviceOpen at 1, so every
// later command goes to a closed device and fails: the music stays off for the rest of the session (in the original,
// after pickNextTrack picks the data track; the port's CD drive plays track 2 then, host/mm.ts cdPlay).
// With the host media switch off (host/state.ts H.media: the replay scenarios without media) there is no CD drive:
// openDevice fails at MCI_OPEN (CApp.initWindowAndDisplay then logs "Couldn't initialize CD Audio.") and isDeviceOpen
// stays 0, so play and stop return at once, setMusicMode and setMusicLevel change only this object's fields, and no
// MM_MCINOTIFY arrives.
// Original: vtable 0x48e7c8, size 0x20 (inferred), one static instance (G.cdAudio).
// <imports>
import { G } from "../runtime/globals.ts";
import { byteN, rd32, wr32 } from "../runtime/mem.ts";
import { mciSendCommandA, setMediaVolume } from "../runtime/win32.ts";
import {
    MCI_CLOSE, MCI_FORMAT_TMSF, MCI_FROM, MCI_NOTIFY, MCI_OPEN, MCI_OPEN_TYPE, MCI_PLAY, MCI_SET, MCI_SET_TIME_FORMAT,
    MCI_STATUS, MCI_STATUS_ITEM, MCI_STATUS_NUMBER_OF_TRACKS, MCI_STOP, MCI_TO
} from "../runtime/winsdk.ts";
import { setClass } from "./classes.ts";
import { atexit, clock } from "./crt.ts";
// </imports>

// The highest track count kept (trackCount is clamped to it).
const MAX_TRACK_COUNT = 20;

// Port-only (the Divergence in setMusicLevel): the music volume of levels 0..15 (MAX_VOLUME_LEVEL), in hundredths of
// a dB. 2.5 dB steps from full volume at 15 down to level 8, steeper steps below, so level 1 (-45 dB) is just
// audible; level 5, the new players' default (assets/Capone.config), is -28 dB; level 0 (music off) is silence. The
// sound effects' table (CSoundSlot.ts) is not used: its levels 1..8 (-95..-50 dB) cannot be heard under music. The
// videos' sound follows it too (CApp.initWindowAndDisplay).
const MUSIC_VOLUME_LEVELS = [
    -10000, -4500, -4050, -3600, -3200, -2800, -2400, -2050, -1750, -1500, -1250, -1000, -750, -500, -250, 0
];

/**
 * The music volume of a music level, in hundredths of a dB (MUSIC_VOLUME_LEVELS); a level past the table, which no
 * caller passes, gives full volume.
 *
 * Helper (not an original function), for the port-only music volume (setMusicLevel, CApp.initWindowAndDisplay).
 */
export function musicVolumeOfLevel(level: number): number {
    return (level >>> 0) > 15 ? 0 : MUSIC_VOLUME_LEVELS[level];
}

/**
 * CCDAudio.musicMode, the first argument of setMusicMode / setCdMusicMode.
 *
 * Only VICTORY picks a fixed track (2); the others play a random track (pickNextTrack), so MENU, GAME and DEFEAT sound
 * alike.
 */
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
    musicMode = 0;      // +0x04 MUSIC_MODE
    musicLevel = 0;     // +0x08
    deviceId = 0;       // +0x10 MCI device id
    isDeviceOpen = 0;   // +0x14
    currentTrack = 0;   // +0x18
    trackCount = 0;     // +0x1c

    // Original: sub_460846 at 0x460846
    /**
     * Constructor (CCDAudio).
     *
     * Called from the static initializer constructCDAudioGlobal.
     */
    initCDAudio(): this {
        setClass(this, CCDAudio);
        this.isDeviceOpen = 0;
        this.currentTrack = 2;
        this.trackCount = 14;
        return this;
    }

    // Original: sub_460868 at 0x460868
    /**
     * Destructor (CCDAudio): closes the MCI CD device if it was opened.
     *
     * Called by the atexit callback destroyCdAudioAtExit.
     */
    destroy() {
        setClass(this, CCDAudio);
        if (this.isDeviceOpen !== 0) {
            mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
        }
        return;
    }

    // Original: sub_460990 at 0x460990
    /**
     * MCI-plays the current CD track; closes device on failure.
     *
     * vtable slot +0x0. Plays currentTrack; the argument is never read.
     * Returns 1 if MCI_PLAY succeeded, else 0 (and closes the device on failure).
     */
    play(unused: number): 0 | 1 {
        if (this.isDeviceOpen === 0) {
            return 0;
        }
        const playParms = new Uint8Array(0xc); // MCI_PLAY_PARMS
        wr32(playParms, 4, 0);                                            // dwFrom
        wr32(playParms, 8, 0);                                            // dwTo
        wr32(playParms, 4, byteN(this.currentTrack, 0));                  // dwFrom = TMSF track
        wr32(playParms, 8, (byteN(this.currentTrack, 0) + 1) & 0xff);     // dwTo = next track
        // dwCallback = the main HWND. Divergence: a host window is an object, so the bytes written are 0; host/mm.ts
        // posts the notification to the main window regardless.
        wr32(playParms, 0, G.mainWindow as unknown as number);
        const err = mciSendCommandA(this.deviceId, MCI_PLAY, MCI_NOTIFY | MCI_FROM | MCI_TO, playParms);
        if (err === 0) {
            return 1;
        }
        mciSendCommandA(this.deviceId, MCI_CLOSE, 0, 0);
        return 0;
    }

    // Original: sub_460a91 at 0x460a91
    /**
     * MCI-stops CD playback; closes device on failure.
     *
     * vtable slot +0x4. Returns 1 if MCI_STOP succeeded; on failure it
     * closes the device and returns 0. Returns 0 if the device was never opened.
     */
    stop(): 0 | 1 {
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

    // Original: sub_460890 at 0x460890
    /**
     * Opens the MCI cdaudio device, sets TMSF format, reads track count; returns 1 on success.
     *
     * Called during app window init. Returns 1 on success, 0 on failure.
     */
    openDevice(): 0 | 1 {
        // MCI_OPEN_PARMS.dwCallback (+0x0), lpstrElementName (+0xc), lpstrAlias (+0x10) are never written (stack
        // garbage in the original) and never read: the only flag passed is 0x2000 (MCI_OPEN_TYPE), without MCI_NOTIFY
        // (0x1), MCI_OPEN_ELEMENT (0x200) or MCI_OPEN_ALIAS (0x400) that would make MCI read them. Kept as 0.
        const openParms = { deviceId: 0, deviceType: "cdaudio" }; // MCI_OPEN_PARMS
        let err = mciSendCommandA(0, MCI_OPEN, MCI_OPEN_TYPE, openParms);
        if (err !== 0) {
            return 0;
        }
        this.deviceId = openParms.deviceId >>> 0;
        // MCI_SET_PARMS.dwCallback (+0x0) and dwAudio (+0x8) are never written (stack garbage) and never read: flags
        // 0x400 (MCI_SET_TIME_FORMAT) only, no MCI_NOTIFY (0x1) or MCI_SET_AUDIO (0x800). Kept as 0.
        const setParms = new Uint8Array(0xc); // MCI_SET_PARMS
        wr32(setParms, 4, MCI_FORMAT_TMSF);   // dwTimeFormat
        err = mciSendCommandA(this.deviceId, MCI_SET, MCI_SET_TIME_FORMAT, setParms);
        if (err === 0) {
            // MCI_STATUS_PARMS.dwCallback (+0x0) and dwTrack (+0xc) are never written (stack garbage) and never read:
            // flags 0x100 (MCI_STATUS_ITEM) only, no MCI_NOTIFY (0x1) or MCI_TRACK (0x10). Kept as 0.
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
    /**
     * Chooses the track: 2 in MUSIC_MODE.VICTORY, else 1 or a random track in 1..trackCount-1.
     *
     * Called from setMusicMode.
     *
     * Original quirk: the random pick includes track 1, the game CD's data track (one clock value in 13), and never
     * the last track (14). In the original, playing the data track fails, play closes the device, and the music is
     * off until the game restarts; the port's CD drive plays track 2 instead (a Divergence, host/mm.ts cdPlay).
     */
    pickNextTrack() {
        const mode = this.musicMode;
        if (mode === MUSIC_MODE.VICTORY) {
            this.currentTrack = 2;
        } else if (this.trackCount < 2) {
            this.currentTrack = 1;
        } else {
            const ticks = clock();       // CRT clock
            const range = (this.trackCount - 1) | 0;
            const roll = ticks % range;
            this.currentTrack = (roll + 1) | 0;
        }
    }

    // Original: sub_460a10 at 0x460a10
    /** Stores the music mode (MUSIC_MODE); if restart, stops and plays a newly picked track when music is on. */
    setMusicMode(mode: number, restart: number) {
        this.musicMode = mode | 0;
        if (restart === 0) {
            return;
        }
        this.stop();
        if (this.musicLevel > 0) {
            this.pickNextTrack();
            this.play(0);
        }
    }

    // Original: sub_460a44 at 0x460a44
    /**
     * Sets the CD music level: 0 stops playback, off-to-on starts playing the current track.
     *
     * Level 0 stops, 0 -> nonzero plays, nonzero -> other nonzero only stores the level (the original then
     * dispatches levels 1..14 through a jump table whose 15 entries all exit).
     */
    setMusicLevel(level: number) {
        const newLevel = level | 0;
        // Divergence: the original never applies the level as a volume (the jump table below only exits), so every
        // level from 1 plays the CD as loud as the system mixer lets it. Here every level sets the volume of the music
        // and of the videos (level 0 silences them). No game state changes.
        setMediaVolume(musicVolumeOfLevel(newLevel));
        if (newLevel === 0) {
            this.musicLevel = newLevel;
            this.stop();
            return;
        }
        if (this.musicLevel === 0) {
            this.musicLevel = newLevel;
            this.play(0);
            return;
        }
        const oldLevel = this.musicLevel;
        if (oldLevel === newLevel) {
            return;
        }
        this.musicLevel = newLevel;
    }

}

// The static CD audio object G.cdAudio: its static initializer (run by host/winmain.ts among the game's static
// constructors) and atexit destructor.

// Original: sub_41ede4 at 0x41ede4
/**
 * atexit callback that destroys the static CD audio object.
 *
 * Registered by constructCDAudioGlobal.
 */
export function destroyCdAudioAtExit(): void {
    G.cdAudio.destroy();
}

// Original: sub_41edf3 at 0x41edf3
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal(): void {
    G.cdAudio.initCDAudio();
    atexit(destroyCdAudioAtExit);
}
