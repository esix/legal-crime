// A text box's text and caret (CTextWidget: the preferences, licence and chat boxes) as HTML. The game still decides
// what is visible: the box scrolls by whole characters (CTextWidget.scrollOffset, measured with the canvas font) and
// shows as many as fit; this module shows those characters and puts the caret on the character under it (a grey
// box behind it) or, at the end of the text, as a 10-pixel grey bar. Being part of the HTML text, the caret lines up
// with it exactly. Font classes and colours are in ui.css (.text-box).
import { addToFrame, isInFrame, makeElement, setClass, setHidden, setStyle, setText } from "../host/overlay.ts";

export interface TextBoxView {
    text: string;                 // the visible characters
    x: number;
    y: number;                    // the top of the text
    font: string;                 // a font class of ui.css
    color: string;                // CSS colour
    caret: number | null;         // the caret's index in text (text.length: at the end); null: not shown
}

interface Box {
    el: HTMLElement;
    before: HTMLElement;          // the text before the caret
    caret: HTMLElement;           // the character under the caret, or the end bar
    after: HTMLElement;           // the rest
}

// One box per text box drawn in a frame (the licence screen has seven).
const boxes: Box[] = [];

function build(): Box {
    const el = makeElement("div", "text-box");
    return { el, before: makeElement("span", "before", el), caret: makeElement("span", "caret", el), after: makeElement("span", "after", el) };
}

/** Puts a text box into the frame being drawn. */
export function showTextBox(view: TextBoxView): void {
    let box = boxes.find((b) => !isInFrame(b.el));
    if (box === undefined) {
        box = build();
        boxes.push(box);
    }
    setClass(box.el, "text-box " + view.font);
    setStyle(box.el, "left", view.x + "px");
    setStyle(box.el, "top", view.y + "px");
    setStyle(box.el, "color", view.color);
    const at = view.caret ?? view.text.length;
    setText(box.before, view.text.slice(0, at));
    setText(box.caret, view.caret === null ? "" : view.text.slice(at, at + 1));
    setClass(box.caret, view.caret !== null && at === view.text.length ? "caret end" : "caret");
    setHidden(box.caret, view.caret === null);
    setText(box.after, view.text.slice(at + 1));
    addToFrame(box.el);
}
