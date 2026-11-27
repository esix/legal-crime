// One loaded sound effect: the game's name for it (wavePath, "Sound\<name>.wav"), its wave format (waveFormat, as
// the original's loader kept it) and the playable Sound (soundBuffer, from host/audio.ts). The application holds an
// array of 205 (0xcd) of them.
// Original: size 0x108, no vtable.
// <imports>
import * as audio from "../host/audio.ts";
import { SOUND_SLOT_COUNT } from "./application/sound.ts";
import { crtOperatorDelete, crtVecDtor, format } from "./crt.ts";
// </imports>
import type { Sound } from "../host/audio.ts";

// Volume levels 0..14 (the sound volume setting) in hundredths of a dB. Original quirk: the setting goes up to 15
// (MAX_VOLUME_LEVEL), which is past the table: setVolumeLevel plays it at full volume (0 dB).
const VOLUME_LEVELS = [-10000, -9500, -9000, -8500, -8000, -7000, -6000, -5000, -4000, -3000, -2000, -1500, -1000, -500, -250];

/**
 * The volume of a sound volume level, in hundredths of a dB: VOLUME_LEVELS for 0..14, full volume (0) for any other
 * level (unsigned > 14).
 *
 * Helper (not an original function): setVolumeLevel's expression, also used for the CD music
 * (CCDAudio.setMusicLevel).
 */
export function volumeOfLevel(level: number): number {
    return (level >>> 0) > 14 ? 0 : VOLUME_LEVELS[level];
}

export class CSoundSlot {
    wavePath = "";                    // +0x00 int8[256]
    waveFormat: Uint8Array | 0 = 0;   // +0x100 WAVEFORMATEX bytes
    soundBuffer: Sound | 0 = 0;       // +0x104

    // Original: sub_408550 at 0x408550
    /**
     * Constructor (CSoundSlot): clears the wave path, the format and the sound.
     *
     * Used as the vector-constructor callback for the application's slot array.
     */
    initSoundSlot(): this {
        this.wavePath = "";
        this.waveFormat = 0;
        this.soundBuffer = 0;
        return this;
    }

    // Original: sub_41ee40 at 0x41ee40
    /**
     * Scalar deleting destructor (CSoundSlot): releases the sound and frees memory when flag bit 0 is set.
     *
     * Used as the vector-destructor callback for the application's slot array.
     */
    destroySoundSlot(deleteFlags: number) {
        this.releaseSound();
        if ((deleteFlags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_408570 at 0x408570
    /** Stops and releases the sound. */
    releaseSound() {
        this.stopSound();
        const sound: Sound | 0 = this.soundBuffer;
        if (sound) {
            sound.release();
        }
        this.soundBuffer = 0;
        this.waveFormat = 0;
    }

    // Original: sub_4085b3 at 0x4085b3
    /** Same as releaseSound. */
    unloadSound() {
        this.releaseSound();
    }

    // Original: sub_4085f6 at 0x4085f6
    /** Loads Sound\<name>; returns 0, 1 without a name or 2 when there is no such sound. */
    loadSound(fileName: string | 0) {
        if (fileName === 0) {
            return 1;
        }
        this.wavePath = format("Sound\\%s", fileName);
        const sound = audio.loadSound(this.wavePath);
        if (!sound) {
            return 2;
        }
        this.waveFormat = sound.formatBlock();
        this.soundBuffer = sound;
        return 0;
    }

    // Original: sub_408780 at 0x408780
    /** Plays the sound from the start (restarting it if it is playing), looping optionally. */
    playSound(loop: number) {
        const sound: Sound | 0 = this.soundBuffer;
        if (sound === 0) {
            return;
        }
        if (sound.isPlaying()) {
            this.stopSound();
            this.rewind();
        }
        sound.play(loop !== 0);
    }

    // Original: sub_408980 at 0x408980
    /** Moves the play position back to the start. */
    rewind() {
        if (this.soundBuffer) {
            this.soundBuffer.rewind();
        }
    }

    // Original: sub_4089a0 at 0x4089a0
    /**
     * Applies volume level 0..14 to the sound.
     *
     * Any other level (unsigned > 14) gives full volume.
     */
    setVolumeLevel(level: number) {
        if (this.soundBuffer === 0) {
            return;
        }
        this.soundBuffer.setVolume(volumeOfLevel(level));
    }

    // Original: sub_408a40 at 0x408a40
    /** Stops the sound if there is one. */
    stopSound() {
        if (this.soundBuffer) {
            this.soundBuffer.stop();
        }
    }
}

// Original: sub_41ee10 at 0x41ee10
/**
 * Destroys the application's SOUND_SLOT_COUNT sound slots.
 *
 * Destructor of the application's CSoundSlot[SOUND_SLOT_COUNT] array.
 */
export function destroySoundSlotArray(slots: CSoundSlot[]) {
    crtVecDtor(slots, 0x108, SOUND_SLOT_COUNT, (slot: CSoundSlot, flags: number) => slot.destroySoundSlot(flags));
}
