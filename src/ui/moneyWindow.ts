// The text of the money window (CMoneyWindow) as HTML: the recipients' names next to their check boxes and the
// amount. The window picture, the buttons, the slider and the check boxes are still drawn into the frame
// (CMoneyWindow.drawWindow), which calls showMoneyWindowText each time it draws the window. Positions, fonts and
// colours are in ui.css (.money-window).
import { addToFrame, makeElement, setText, setTexts } from "../host/overlay.ts";

export interface MoneyWindowText {
    names: string[];   // the recipients with a check box, at most 18: 6 to a column, column by column
    amount: string;    // the amount to send, with spaces between digit groups
}

let box: HTMLElement | null = null;
let names: HTMLElement[];
let amount: HTMLElement;

function build(): HTMLElement {
    const el = makeElement("div", "money-window");
    const grid = makeElement("div", "names", el);
    names = Array.from({ length: 18 }, () => makeElement("div", "name", grid));
    amount = makeElement("div", "amount", el);
    return el;
}

/** Puts the money window text into the frame being drawn. */
export function showMoneyWindowText(text: MoneyWindowText): void {
    box ??= build();
    setTexts(names, text.names);
    setText(amount, text.amount);
    addToFrame(box);
}
