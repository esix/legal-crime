// Single lines of text placed at screen coordinates, as HTML: the game screen's HUD texts (message log, hover
// labels, tooltips, panels) and other loose texts, which the game positions one by one. port/textStyle.ts
// showShadowedText and showShadowedTextAligned turn the original's text calls into labels.
//
// Labels shown one after another while nothing else is added to the frame share one part of the HTML layer (a run);
// a window or a covering picture in between starts a new run, so each label stacks and is covered like the text it
// replaces. Runs and their label elements are reused from frame to frame.
import { addToFrame, beforePresent, frameNumber, frameStamp, makeElement, resizeList, setClass, setStyle, setText }
    from '../host/overlay.ts';

export interface Label {
    text: string;
    x: number;                                // the left edge, the centre or the right edge (by align)
    y: number;                                // the top of the text
    width: number | null;                     // the text is cut to this width; null: never cut (align 'left' only)
    font: string;                             // a font class of ui.css: arial14, arial16, arial24-bold, ...
    color: string;                            // CSS colour
    // Divergence: a centred or right-aligned text too wide for its width starts at the box's left edge and is cut
    // with "…"; the original centres (or right-aligns) the shortened text instead.
    align: 'left' | 'center' | 'right';
    shadow: boolean;                          // the game's 2-pixel dark shadow
}

interface Run {
    el: HTMLElement;
    labels: HTMLElement[];
    used: number;                             // labels shown in the frame being drawn
}

const runs: Run[] = [];
let frame = -1;            // the frame the runs below belong to
let runsUsed = 0;          // runs used in that frame
let current: Run | null = null;
let stampAfter = -1;       // frameStamp() right after the current run took its last label

/** Puts a label into the frame being drawn. */
export function showLabel(label: Label): void {
    if (frame !== frameNumber()) {
        frame = frameNumber();
        runsUsed = 0;
        current = null;
    }
    if (current === null || frameStamp() !== stampAfter) {
        current = runs[runsUsed] ??= { el: makeElement('div', 'labels'), labels: [], used: 0 };
        runsUsed++;
        current.used = 0;
        addToFrame(current.el);
    }
    if (current.used === current.labels.length) resizeList(current.el, current.labels, current.used + 1, 'label');
    const el = current.labels[current.used++];
    setText(el, label.text);
    setClass(el, `label ${label.font} ${label.align}${label.shadow ? '' : ' no-shadow'}`);
    setStyle(el, 'color', label.color);
    // the box spans the width the text may take, so align positions the text in it as the game does
    const width = label.width ?? 0;
    const left = label.align === 'center' ? label.x - width / 2 : label.align === 'right' ? label.x - width : label.x;
    setStyle(el, 'left', left + 'px');
    setStyle(el, 'top', label.y + 'px');
    setStyle(el, 'width', label.width === null ? '' : width + 'px');
    stampAfter = frameStamp();
}

// At the end of a frame, each run drops the labels it did not use (a run not used at all is hidden with its part).
beforePresent(() => {
    for (let i = 0; i < runsUsed && frame === frameNumber(); i++) {
        resizeList(runs[i].el, runs[i].labels, runs[i].used, 'label');
    }
});
