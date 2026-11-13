// The game screen's four sub-windows, held in CGameScreen fields while open. An open one takes the clicks
// (clickOpenWindow in mouse.ts). Two can be open at once: onKeyDown does not check the rank window (keyboard.ts).
//
// Adding a sub-window (grep moneyWindow for the sites):
// - the window class, exported through classes.ts (the replays' state digest throws on a class it does not know);
// - a CGameScreen field, reset to 0 in initGameScreen (a new field changes the state digest: re-record the goldens,
//   "Safety net" in classes.ts);
// - SUB_WINDOW_FIELDS and SubWindow below: destroyGameScreen, runFrame (draw), clickOpenWindow and onMouseMove go
//   through them;
// - by hand: onMouseButtonUp and onRightButtonDown (mouse.ts) and onKeyDown's guards (keyboard.ts), whose lists mix
//   in the info window, the text entry and the sync and banner flags;
// - a way to open it: a Ctrl+letter (LETTER_ACTIONS and a case in onKeyDown), or a game menu item (MENU_ITEMS and
//   MENU_HOVER in layout.ts, MENU_HOVER_ZONES and clickGameMenu in mouse.ts, and new Menu.bmp artwork: see
//   drawMenuStrip).
// <imports>
import { crtOperatorDelete } from "../crt.ts";
// </imports>
import type { CAllyWindow, CGameScreen, CMessageSendWindow, CMoneyWindow, CRankWindow } from "../classes.ts";

/** The CGameScreen fields of the sub-windows, in the order the original tests them. */
export const SUB_WINDOW_FIELDS = ["allyWindow", "messageSendWindow", "rankWindow", "moneyWindow"] as const;
type SubWindowField = typeof SUB_WINDOW_FIELDS[number];
type SubWindow = CAllyWindow | CMessageSendWindow | CRankWindow | CMoneyWindow;

/** Destroys and clears the window in the field, if one is open. */
export function closeSubWindow(screen: CGameScreen, field: SubWindowField) {
    const win = screen[field];
    if (win !== 0) {
        win.destroyWindow();
        crtOperatorDelete(win);
        screen[field] = 0;
    }
}

/** Puts a new window in the field and loads it; one that fails to load is closed again. */
export function openSubWindow<F extends SubWindowField>(screen: CGameScreen, field: F, win: CGameScreen[F] & SubWindow) {
    screen[field] = win;
    if (!win.openWindow()) {
        closeSubWindow(screen, field);
    }
}
