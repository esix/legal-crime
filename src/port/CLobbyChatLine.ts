// A lobby chat message, word-wrapped into at most 10 lines; extends CRefItem (tag 1). text is a char[0x100]
// buffer in which each line is terminated in place; lineOffsets holds the start offset of each line.
// Original: vtable 0x48e4bc, size 0x138.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { GetTextExtentPoint32A, SelectObject } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy, strlen } from "./crt.js";
// </imports>

// vtable 0x48e4bc
export class CLobbyChatLine extends CRefItem {
    // Original: sub_45f980 at 0x45f980
    // Deleting destructor.
    destroy(flags: any) {
            setClass(this, CLobbyChatLine);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f5a0 at 0x45f5a0
    // Copies the text and word-wraps it with the application's font 1 selected into hdc: first line max width
    // 0x209, following lines 0x1f5, at most 10 lines. Each line is terminated in place; its start offset goes to
    // lineOffsets[i]. Returns this.
    /** Constructor (CLobbyChatLine). */
    initLobbyChatLine(srcText: any, hdc: any, msgId: any): any {
        this.initRefItem(1);                               // tag 1
        setClass(this, CLobbyChatLine);
        const textLen = strlen(srcText);
        let lineEnd = -1;
        let maxWidth = 0x209;
        this.messageId = msgId | 0;
        // SIZE written by GetTextExtentPoint32A (cx = field_0x0)
        const extent = zeroInit({}, 'W32_SIZE');
        // Zero the 10 line offsets (lineOffsets spans byte offsets 0x108..0x12f of the object).
        let off = 0x108;
        const endOff = 0x130;
        do {
            this.lineOffsets[(off - 0x108) >> 2] = 0;
            off = (off + 4) | 0;
        } while (endOff > off);                            // unsigned; both offsets small
        // UNVERIFIED: the original can overflow text (char[0x100]) here; no length check.
        strcpy(this.text, srcText);
        const font = G.data_477994.getFont(1);
        const oldFont = SelectObject(hdc, font);
        const eax = 0;
        this.lineCount = eax;
        if (!(eax >= 0xa) && (textLen | 0) > -1) {
            for (;;) {
                const lineStart = (lineEnd + 1) | 0;
                this.lineOffsets[this.lineCount] = lineStart;
                let lineLen = strlen(this.text.subarray(this.lineOffsets[this.lineCount]));
                const initWidth = 0x258;
                extent.field_0x0 = initWidth;
                let firstPass = 1;
                if (!(initWidth <= maxWidth) && (lineLen | 0) > 1) {
                    for (;;) {
                        if (firstPass === 0) {
                            for (;;) {
                                lineLen = (lineLen - 1) | 0;
                                if (lineLen <= 0xf) break;
                                if (this.text[(this.lineOffsets[this.lineCount] + lineLen) | 0] === 0x20) break;
                            }
                        }
                        GetTextExtentPoint32A(hdc, this.text.subarray(this.lineOffsets[this.lineCount]), lineLen, extent);
                        firstPass = 0;
                        if (extent.field_0x0 <= maxWidth) break;
                        if (!((lineLen | 0) > 1)) break;
                    }
                }
                const breakPos = (this.lineOffsets[this.lineCount] + lineLen) | 0;
                lineEnd = breakPos;
                // UNVERIFIED: with a text longer than 0xff bytes (see strcpy above) this writes past text; ported literally.
                this.text[breakPos] = 0;
                this.lineCount = (this.lineCount + 1) | 0;
                const lines = this.lineCount;
                maxWidth = 0x1f5;
                if (lines >= 0xa) break;
                if (!(breakPos < (textLen | 0))) break;
            }
        }
        SelectObject(hdc, oldFont);
        return this;
    }

    // Original: sub_436dd0 at 0x436dd0
    /** Returns the number of word-wrapped lines in a chat text item. */
    getLineCount() {
        return this.lineCount;
    }

    // Original: sub_436df0 at 0x436df0
    // Returns a pointer to the start of line lineIndex inside text, or the text start when lineIndex >= lineCount.
    /** Returns a pointer to the start of the given wrapped line of a chat text item. */
    getLineText(lineIndex: any) {
        const lineCount = this.lineCount;
        if ((lineCount | 0) > (lineIndex | 0)) {
            const off = this.lineOffsets[lineIndex];
            return this.text.subarray(off);             // interior pointer into text
        }
        return this.text;
    }

    // Original: sub_45f9b0 at 0x45f9b0
    /** Returns the message id of a chat text item. */
    getMessageId() {
        return this.messageId;
    }
}
