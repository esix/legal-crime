// Command that plays one of eight voice-message sounds. Base CCommand, factory id 0x24. No own fields: the sound
// index (0..7) is params[0].
// Original: vtable 0x485a64, size 0x28.
// <imports>
import { playGameSound } from "./app.ts";
import { CCommand, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import type { CWorld } from "./classes.ts";
// </imports>

// The sound of each voice message, by sound index 0..7.
const VOICE_MESSAGE_SOUNDS = [
    SOUND.MESSAGE1, SOUND.MESSAGE2, SOUND.MESSAGE3, SOUND.MESSAGE4, SOUND.MESSAGE5, SOUND.MESSAGE6, SOUND.MESSAGE7, SOUND.MESSAGE8,
];

// vtable 0x485a64
export class CVoiceMessageCommand extends CCommand {
    // Original: sub_4303f0 at 0x4303f0
    /**
     * Default constructor (CVoiceMessageCommand).
     *
     * Used by the factory.
     */
    initVoiceMessageCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CVoiceMessageCommand);
        return this;
    }

    // Original: sub_447930 at 0x447930
    /** Constructor (CVoiceMessageCommand). */
    initVoiceMessageCommand(world: CWorld, soundIndex: number): this {
        this.initCommand(world);
        setClass(this, CVoiceMessageCommand);
        this.allocArgLists(0, 0, 1);               // no actors or targets, one param
        this.setParam(0, soundIndex);
        return this;
    }

    // Original: sub_430520 at 0x430520
    getFactoryId() {
        return FACTORY_ID.VOICE_MESSAGE;
    }

    // Original: sub_447962 at 0x447962
    /**
     * Execute.
     *
     * The event code is never read. Original quirk: it never calls finishCommand, so the command never reaches the
     * delete queue.
     */
    onTimerEvent(eventCode: number) {
        const soundIndex = this.param(0);
        if ((soundIndex >>> 0) <= 7) {
            const sound = VOICE_MESSAGE_SOUNDS[soundIndex];
            if (sound === undefined) {
                // not an index: a command read from a packet without params has params 0, so param(0) is undefined (the
                // original's jump table has only the eight entries)
                throw new Error("CVoiceMessageCommand: bad sound index " + soundIndex);
            }
            playGameSound(sound, 0);
        }
        return 1;
    }
}

