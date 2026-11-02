// The game screen's four modal sub-windows, held in CGameScreen fields while open. An open one takes the clicks
// (clickOpenWindow in mouse.ts).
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
  if (win.openWindow() === 0) {
    closeSubWindow(screen, field);
  }
}
