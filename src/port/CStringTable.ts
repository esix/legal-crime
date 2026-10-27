// The game's message table: GAME_TEXT (gameText.js) in the language chosen at startup (always Russian, 2).
// Original: size 0x12c, no vtable; the static instance is at 0x4a0cc0. The original holds the 37 group table
// pointers and their message counts; here GAME_TEXT has them.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { GAME_TEXT } from "./gameText.js";
// </imports>

const NO_TEXT = "** Error: No text defined! **";

export class CStringTable {
    declare language: number;   // 0 English, 1 Spanish, 2 Russian
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_466db0 at 0x466db0
    // Returns this.
    /** Constructor: sets the language (0 English, 1 Spanish, 2 Russian). */
    initStringTable(language: number): any {
      this.language = language | 0;
      return this;
    }

    // Original: sub_467000 at 0x467000
    // A message without text in the language gives 0 (NULL).
    // UNVERIFIED: a negative group or index reads outside the tables in the original; here it throws.
    /** Returns the message group/index in the table's language, or the 'No text defined' error string. */
    getString(group: number, index: number): string | 0 {
      if (group >= GAME_TEXT.length) {
        return NO_TEXT;
      }
      const messages = GAME_TEXT[group];
      if (messages.length <= index) {
        return NO_TEXT;
      }
      return messages[index][this.language] ?? 0;
    }
}
