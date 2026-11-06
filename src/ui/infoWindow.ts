// The text of the message box (CInfoWindow) as HTML: its title, button labels and body. The window picture and the
// hovered button are still drawn into the frame (CInfoWindow.drawWindow), which calls showInfoWindowText each time it
// draws the window. Positions, fonts and colours are in ui.css (.info-window).
import { addToFrame, isInFrame, makeElement, setText, setTexts } from '../host/overlay.ts';
import { joinLines } from './prose.ts';

export interface InfoWindowText {
    buttonMode: number;       // 1: one button; 2: two buttons; anything else: no buttons
    title: string;
    buttonLabels: string[];   // mode 1: [the button]; mode 2: [left, right]
    lines: string[];          // the body, one line each, top to bottom ("" leaves the line blank)
    isTip: boolean;           // the lines are a tip from an episode file: wrapped to the box as prose
}

const MAX_LINES = 10;         // a message has 10 lines (a tip 17, wrapped)

interface Box {
    el: HTMLElement;
    title: HTMLElement;
    buttons: HTMLElement[];   // single, left, right
    lines: HTMLElement[];
    prose: HTMLElement;
}

// One box per message box drawn in a frame: the game screen and the app each own one, and both may be open.
const boxes: Box[] = [];

function build(): Box {
    const el = makeElement('div', 'info-window');
    const title = makeElement('div', 'title', el);
    const body = makeElement('div', 'lines', el);
    const lines = Array.from({ length: MAX_LINES }, () => makeElement('div', 'line', body));
    const prose = makeElement('div', 'prose', el);
    const buttons = ['single', 'left', 'right'].map((name) => makeElement('div', 'button ' + name, el));
    return { el, title, buttons, lines, prose };
}

// Puts the text of a message box into the frame being drawn.
export function showInfoWindowText(text: InfoWindowText): void {
    let box = boxes.find((b) => !isInFrame(b.el));
    if (box === undefined) {
        box = build();
        boxes.push(box);
    }
    const className = 'info-window buttons-' + text.buttonMode;
    if (box.el.className !== className) box.el.className = className;
    setText(box.title, text.title);
    const [first = '', second = ''] = text.buttonLabels;
    setText(box.buttons[0], text.buttonMode === 1 ? first : '');
    setText(box.buttons[1], text.buttonMode === 2 ? first : '');
    setText(box.buttons[2], text.buttonMode === 2 ? second : '');
    setTexts(box.lines, text.isTip ? [] : text.lines);
    setText(box.prose, text.isTip ? joinLines(text.lines) : '');
    addToFrame(box.el);
}
