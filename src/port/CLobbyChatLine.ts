// A lobby chat message, word-wrapped into at most 10 lines; extends CRefItem (tag 1). lineOffsets holds the start
// of each line in text and lines the wrapped lines. (The original ends each line in place with a NUL in its
// char[0x100] text, so the character at a line break is dropped; lines does the same.)
// Original: vtable 0x48e4bc, size 0x138.
// <imports>
import { textWidth } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete } from "./crt.ts";
import { FONT } from "./textStyle.ts";
// </imports>

/** The most lines a chat message wraps into, and the most lines the lobby chat keeps (lobby.ts addChatLine). */
export const CHAT_MAX_LINES = 10;

// vtable 0x48e4bc
export class CLobbyChatLine extends CRefItem {
    text = "";                          // +0x08 int8[256]
    lineOffsets = new Int32Array(10);   // +0x108 int32[10]
    lineCount = 0;                      // +0x130
    messageId = 0;                      // +0x134
    lines: string[] = [];               // not in the original: the wrapped lines as strings
    // Original: sub_45f980 at 0x45f980
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CLobbyChatLine);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f5a0 at 0x45f5a0
    /**
     * Constructor (CLobbyChatLine).
     *
     * Copies the text and word-wraps it, measured in the application's font 1: first line max width 0x209, following
     * lines 0x1f5, at most 10 lines. A line that is too wide is cut back to a space (but not below 16 characters);
     * the character at the cut is dropped. Returns this.
     * Original bug: a text over 0xff characters overflows the original's buffer.
     */
    initLobbyChatLine(srcText: string, msgId: number): this {
        this.initRefItem(1);                               // tag 1
        setClass(this, CLobbyChatLine);
        const text = cString(srcText);
        this.text = text;
        this.messageId = msgId | 0;
        this.lineOffsets.fill(0);
        this.lines = [];
        this.lineCount = 0;
        const font = G.app.getFont(FONT.ARIAL16);
        let maxWidth = 0x209;
        let lineEnd = -1;
        for (;;) {
            const lineStart = lineEnd + 1;
            this.lineOffsets[this.lineCount] = lineStart;
            const rest = text.slice(lineStart);
            let lineLen = rest.length;
            if (maxWidth < 0x258 && lineLen > 1) {
                let firstPass = true;
                for (;;) {
                    if (!firstPass) {
                        do {
                            lineLen = (lineLen - 1) | 0;
                        } while (lineLen > 0xf && rest[lineLen] !== " ");
                    }
                    firstPass = false;
                    if (textWidth(font, rest, lineLen) <= maxWidth || lineLen <= 1) break;
                }
            }
            lineEnd = lineStart + lineLen;
            this.lines.push(rest.slice(0, lineLen));
            this.lineCount = (this.lineCount + 1) | 0;
            maxWidth = 0x1f5;
            if (this.lineCount >= CHAT_MAX_LINES || lineEnd >= text.length) break;
        }
        return this;
    }

    // Original: sub_436dd0 at 0x436dd0
    /** Returns the number of word-wrapped lines in a chat text item. */
    getLineCount() {
        return this.lineCount;
    }

    // Original: sub_436df0 at 0x436df0
    /**
     * Returns the given wrapped line of a chat text item.
     *
     * Outside 0..lineCount-1 the original returns the start of text, which reads as the first line.
     */
    getLineText(lineIndex: number) {
        return this.lines[lineIndex >= 0 && lineIndex < this.lineCount ? lineIndex : 0];
    }

    // Original: sub_45f9b0 at 0x45f9b0
    /** Returns the message id of a chat text item. */
    getMessageId() {
        return this.messageId;
    }
}
