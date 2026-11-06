// The text of the message box (CInfoWindow) as HTML: its title, button labels and body lines. The window picture and
// the hovered button are still drawn into the frame (CInfoWindow.drawWindow), which calls showInfoWindowText each
// time it draws the window. Positions, fonts and colours are in ui.css (.info-window).
import { addToFrame, makeElement, setText } from '../host/overlay.ts';

export interface InfoWindowText {
    buttonMode: number;       // 1: one button; 2: two buttons; anything else: no buttons
    title: string;
    buttonLabels: string[];   // mode 1: [the button]; mode 2: [left, right]
    lines: string[];          // the body, one line each, top to bottom ("" leaves the line blank)
}

const MAX_LINES = 17;         // a tip has 17 lines, a message 10

let box: HTMLElement | null = null;
let title: HTMLElement;
let buttons: HTMLElement[];   // single, left, right
let lines: HTMLElement[];

function build(): HTMLElement {
    const el = makeElement('div', 'info-window');
    title = makeElement('div', 'title', el);
    const body = makeElement('div', 'lines', el);
    lines = Array.from({ length: MAX_LINES }, () => makeElement('div', 'line', body));
    buttons = ['single', 'left', 'right'].map((name) => makeElement('div', 'button ' + name, el));
    return el;
}

// Puts the message box text into the frame being drawn.
export function showInfoWindowText(text: InfoWindowText): void {
    box ??= build();
    const className = 'info-window buttons-' + text.buttonMode;
    if (box.className !== className) box.className = className;
    setText(title, text.title);
    const [first = '', second = ''] = text.buttonLabels;
    setText(buttons[0], text.buttonMode === 1 ? first : '');
    setText(buttons[1], text.buttonMode === 2 ? first : '');
    setText(buttons[2], text.buttonMode === 2 ? second : '');
    lines.forEach((line, i) => setText(line, text.lines[i] ?? ''));
    addToFrame(box);
}
