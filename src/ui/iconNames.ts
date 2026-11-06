// The player names under the draggable player icons of the alliance window (CAllyWindow) and the message recipients
// window (CMessageSendWindow), as HTML. The windows still draw their pictures and icons into the frame and call
// showIconNames each time they draw. Font and colour are in ui.css (.icon-names).
import { addToFrame, makeElement, setText } from '../host/overlay.ts';

export interface IconName {
    name: string;
    x: number;   // the screen x the name is centred on
    y: number;   // the screen y of its top
}

const lists = new Map<string, { el: HTMLElement; labels: HTMLElement[] }>();   // by owner

// Puts the names of a window (owner "ally" or "message") into the frame being drawn.
export function showIconNames(owner: string, names: IconName[]): void {
    let list = lists.get(owner);
    if (list === undefined) {
        list = { el: makeElement('div', 'icon-names ' + owner), labels: [] };
        lists.set(owner, list);
    }
    while (list.labels.length < names.length) list.labels.push(makeElement('div', 'name', list.el));
    list.labels.forEach((label, i) => {
        const name = names[i];
        const hidden = name === undefined;
        if (label.hidden !== hidden) label.hidden = hidden;
        if (hidden) return;
        setText(label, name.name);
        // the label is 150 pixels wide (the original's width limit), centred on x
        const left = name.x - 75 + 'px', top = name.y + 'px';
        if (label.style.left !== left) label.style.left = left;
        if (label.style.top !== top) label.style.top = top;
    });
    addToFrame(list.el);
}
