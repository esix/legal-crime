// The text of the game end screen (CGameEndScreen) as HTML: the result line, the message log, the chat box label,
// the graph's axis labels and legend, and (in a network game) the list of players still connected. The pictures,
// the chat box and the graph lines are still drawn into the frame (CGameEndScreen.drawScreen), which collects the
// texts in a GameEndText and calls showGameEndText. Positions, fonts and colours are in ui.css (.game-end-screen).
import { addToFrame, makeElement, resizeList, setClass, setHidden, setStyle, setText } from "../host/overlay.ts";

export interface GameEndText {
    title: string;
    log: { text: string; tone: "chat" | "alert" | "info" }[];   // top to bottom
    chatLabel: string;                                          // '' outside a network game
    axisMax: string;
    axisMin: string;
    zeroLabelY: number | null;                                  // the top of the "0" label, when 0 is in the range
    legend: { name: string; y: number }[];                      // the top of each name
    connected: string[];                                        // top to bottom
}

export function emptyGameEndText(): GameEndText {
    return { title: "", log: [], chatLabel: "", axisMax: "", axisMin: "", zeroLabelY: null, legend: [], connected: [] };
}

let screen: HTMLElement | null = null;
let title: HTMLElement;
let logBox: HTMLElement;
const logLines: HTMLElement[] = [];
let chatLabel: HTMLElement;
let axisMax: HTMLElement;
let axisMin: HTMLElement;
let zeroLabel: HTMLElement;
let legendBox: HTMLElement;
const legendNames: HTMLElement[] = [];
let connectedBox: HTMLElement;
const connectedNames: HTMLElement[] = [];

function build(): HTMLElement {
    const el = makeElement("div", "game-end-screen");
    logBox = makeElement("div", "log", el);
    chatLabel = makeElement("div", "chat-label", el);
    title = makeElement("div", "title", el);
    axisMax = makeElement("div", "axis max", el);
    axisMin = makeElement("div", "axis min", el);
    zeroLabel = makeElement("div", "axis zero", el);
    zeroLabel.textContent = "0";
    legendBox = makeElement("div", "legend", el);
    connectedBox = makeElement("div", "connected", el);
    return el;
}

/** Puts the game end screen text into the frame being drawn. */
export function showGameEndText(text: GameEndText): void {
    screen ??= build();
    setText(title, text.title);
    resizeList(logBox, logLines, text.log.length, "line");
    logLines.forEach((line, i) => {
        setText(line, text.log[i].text);
        setClass(line, "line " + text.log[i].tone);
    });
    setText(chatLabel, text.chatLabel);
    setText(axisMax, text.axisMax);
    setText(axisMin, text.axisMin);
    setHidden(zeroLabel, text.zeroLabelY === null);
    if (text.zeroLabelY !== null) setStyle(zeroLabel, "top", text.zeroLabelY + "px");
    resizeList(legendBox, legendNames, text.legend.length, "name");
    legendNames.forEach((name, i) => {
        setText(name, text.legend[i].name);
        setStyle(name, "top", text.legend[i].y + "px");
    });
    resizeList(connectedBox, connectedNames, text.connected.length, "name");
    connectedNames.forEach((name, i) => setText(name, text.connected[i]));
    addToFrame(screen);
}
