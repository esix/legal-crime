// The text of the message box (CInfoWindow) as HTML: its title, button labels and body. The window picture and the
// hovered button are still drawn into the frame (CInfoWindow.drawWindow), which calls showInfoWindowText each time it
// draws the window. Positions, fonts and colours are in ui.css (.info-window).
import { addToFrame, makeElement, setText, setTexts } from '../host/overlay.ts';
import { joinLines } from './prose.ts';

export interface InfoWindowText {
    buttonMode: number;       // 1: one button; 2: two buttons; anything else: no buttons
    title: string;
    buttonLabels: string[];   // mode 1: [the button]; mode 2: [left, right]
    lines: string[];          // the body, one line each, top to bottom ("" leaves the line blank)
    isTip: boolean;           // the lines are a tip from an episode file: wrapped to the box as prose
}

const MAX_LINES = 10;         // a message has 10 lines (a tip 17, wrapped)

let box: HTMLElement | null = null;
let title: HTMLElement;
let buttons: HTMLElement[];   // single, left, right
let lines: HTMLElement[];
let prose: HTMLElement;

function build(): HTMLElement {
    const el = makeElement('div', 'info-window');
    title = makeElement('div', 'title', el);
    const body = makeElement('div', 'lines', el);
    lines = Array.from({ length: MAX_LINES }, () => makeElement('div', 'line', body));
    prose = makeElement('div', 'prose', el);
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
    setTexts(lines, text.isTip ? [] : text.lines);
    setText(prose, text.isTip ? joinLines(text.lines) : '');
    addToFrame(box);
}
