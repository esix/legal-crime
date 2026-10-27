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

// Jump table of onTimerEvent's switch (code addresses of the case blocks), indexed by sound index 0..7.
const SOUND_JUMP_TABLE = [0x44797e, 0x44798c, 0x44799a, 0x4479a8, 0x4479b6, 0x4479c4, 0x4479d2, 0x4479e0];

// vtable 0x485a64
export class CVoiceMessageCommand extends CCommand {
    // Original: sub_430520 at 0x430520
    // Factory type id.
    getFactoryId() {
      return FACTORY_ID.VOICE_MESSAGE;
    }

    // Original: sub_447962
    // Execute. The event code is never read.
    onTimerEvent(eventCode: number) {
      const soundIndex = this.param(0);
      if (!((soundIndex >>> 0) > 7)) {
        // The original dispatches through an 8-entry jump table.
        switch (SOUND_JUMP_TABLE[soundIndex]) {
          case 0x44797e:
            playGameSound(SOUND.MESSAGE1, 0);
            break;
          case 0x44798c:
            playGameSound(SOUND.MESSAGE2, 0);
            break;
          case 0x44799a:
            playGameSound(SOUND.MESSAGE3, 0);
            break;
          case 0x4479a8:
            playGameSound(SOUND.MESSAGE4, 0);
            break;
          case 0x4479b6:
            playGameSound(SOUND.MESSAGE5, 0);
            break;
          case 0x4479c4:
            playGameSound(SOUND.MESSAGE6, 0);
            break;
          case 0x4479d2:
            playGameSound(SOUND.MESSAGE7, 0);
            break;
          case 0x4479e0:
            playGameSound(SOUND.MESSAGE8, 0);
            break;
          default:
            // not reachable: the image table at 0x48db54 holds only the eight targets above
            throw new Error('sub_447962: unexpected jump target in table 0x48db54');
        }
      }
      return 1;
    }

    // Original: sub_4303f0 at 0x4303f0
    // Factory default constructor.
    /** Default constructor (CVoiceMessageCommand). */
    initVoiceMessageCommandDefault(): this {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CVoiceMessageCommand);
      return this;
    }

    // Original: sub_447930 at 0x447930
    /** Constructor (CVoiceMessageCommand). */
    initVoiceMessageCommand(world: CWorld, soundIndex: number): this {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CVoiceMessageCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 0, 1);               // no actors or targets, one param
      this.setParam(0, soundIndex);
      return this;
    }
}

