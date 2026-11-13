// Episode prose (story, objectives, tips) as text the browser wraps. Divergence: the episode files break it into
// lines that fit the original's GDI Arial, which some lines overflow with the browser's Arial; joined back into
// paragraphs, each box wraps its text to its own width (CSS white-space: pre-line keeps the paragraph breaks).

/**
 * The lines joined into one text: the lines of a paragraph by spaces, a word hyphenated at a line end
 * ("пос-" + "туплений") back into one word; an empty line stays an empty line ("\n").
 *
 * The authors write a dash as
 * "--"; it is kept on one line with the word before it (a no-break space before, a word joiner between the hyphens).
 */
export function joinLines(lines: string[]): string {
    let text = '';
    lines.forEach((line, i) => {
        const prev = i > 0 ? lines[i - 1].trimEnd() : '';
        line = line.trim();
        if (i === 0) {
            text = line;
        } else if (prev === '' || line === '') {
            text += '\n' + line;
        } else if (/[^\s-]-$/.test(prev) && /^\p{Ll}/u.test(line)) {
            text = text.slice(0, -1) + line;   // the hyphen was the last character added
        } else {
            text += ' ' + line;
        }
    });
    return text.trimEnd().replace(/ --(?=\s|$)/g, '\u00a0-\u2060-');
}
