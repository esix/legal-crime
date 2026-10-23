// Command that plays one of eight voice-message sounds. Base CCommand, factory id 0x24. No own fields: the sound
// index (0..7) is params[0].
// Original: vtable 0x485a64, size 0x28.
// <imports>
import { playGameSound } from "./app.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// Jump table of onTimerEvent's switch (code addresses of the case blocks), indexed by sound index 0..7.
const SOUND_JUMP_TABLE = [0x44797e, 0x44798c, 0x44799a, 0x4479a8, 0x4479b6, 0x4479c4, 0x4479d2, 0x4479e0];

// vtable 0x485a64
export class CVoiceMessageCommand extends CCommand {
    // Original: sub_430520 at 0x430520
    // Factory type id.
    getFactoryId() {
      return 0x24;
    }

    // Original: sub_430530 at 0x430530
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CVoiceMessageCommand);
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_447962
    // Execute. The event code is never read.
    onTimerEvent(eventCode: any) {
      const soundIndex = this.params[0];
      if (!((soundIndex >>> 0) > 7)) {
        // The original dispatches through an 8-entry jump table.
        switch (SOUND_JUMP_TABLE[soundIndex]) {
          case 0x44797e:
            playGameSound(0xb, 0);
            break;
          case 0x44798c:
            playGameSound(0xc, 0);
            break;
          case 0x44799a:
            playGameSound(0xd, 0);
            break;
          case 0x4479a8:
            playGameSound(0xe, 0);
            break;
          case 0x4479b6:
            playGameSound(0xf, 0);
            break;
          case 0x4479c4:
            playGameSound(0x10, 0);
            break;
          case 0x4479d2:
            playGameSound(0xa, 0);
            break;
          case 0x4479e0:
            playGameSound(0x16, 0);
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
    initVoiceMessageCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CVoiceMessageCommand);
      return this;
    }

    // Original: sub_447930 at 0x447930
    /** Constructor (CVoiceMessageCommand). */
    initVoiceMessageCommand(world: any, soundIndex: any): any {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CVoiceMessageCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 0, 1);               // n14=0, n18=0, n1c=1
      this.params[0] = soundIndex | 0;
      return this;
    }
}

