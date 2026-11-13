// Two one-line messages as HTML: the text of the sync panel (CGameScreen's "waiting for players" window and the FBI
// raid banner, under their blood meters) and the message CApp.clearScreen shows on the cleared screen while a game
// loads. The pictures are still drawn into the frame. Positions, fonts and colours are in ui.css (.sync-panel,
// .loading-message).
import { addToFrame, makeElement, setText } from "../host/overlay.ts";

let syncPanel: HTMLElement | null = null;
let loadingMessage: HTMLElement | null = null;

/** Puts the sync panel's text into the frame being drawn. */
export function showSyncPanelText(text: string): void {
    syncPanel ??= makeElement("div", "sync-panel");
    setText(syncPanel, text);
    addToFrame(syncPanel);
}

/** Puts the loading message into the frame being drawn. */
export function showLoadingMessage(text: string): void {
    loadingMessage ??= makeElement("div", "loading-message");
    setText(loadingMessage, text);
    addToFrame(loadingMessage);
}
