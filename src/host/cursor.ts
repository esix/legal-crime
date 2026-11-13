// The game's mouse cursors and window icon (the cursor and icon resources of the original executable), behind
// LoadCursorA / LoadIconA / SetCursor (user32.ts). The cursors are PNG files in assets/cursors/ and are shown as
// CSS cursors; the window icon is the page icon (index.html links assets/icon.png).

import type { CursorHandle, HostModule, IconHandle } from './state.ts';

// Resource name (upper case) → picture and hotspot. All four are 32x32.
const CURSORS: Record<string, { url: string, hotX: number, hotY: number }> = {
    ARROWCUR: { url: 'assets/cursors/arrow.png', hotX: 1, hotY: 1 },
    GOTOCUR: { url: 'assets/cursors/goto.png', hotX: 1, hotY: 1 },
    ATTACKCU: { url: 'assets/cursors/attack.png', hotX: 10, hotY: 10 },
    PROTECTCU: { url: 'assets/cursors/protect.png', hotX: 1, hotY: 1 },
};
const ICONS = ['LCICON'];

const cursorCache = new Map<string, CursorHandle | 0>();                         // LoadCursor returns the same shared handle per resource
const iconCache = new Map<string, IconHandle | 0>();

/**
 * Host behaviour of LoadCursorA.
 *
 * The game loads "ArrowCur", "GotoCur", "AttackCu" and "ProtectCu" from its own
 * module (names are case-insensitive), and LoadCursorA(NULL, "ARRORCUR") for the window class, which fails: it is
 * not a system cursor. Returns a cursor handle { kind: 'cursor', name, url, hotX, hotY } or 0.
 */
export function loadCursor(hInstance: HostModule | 0, cursorName: string | number): CursorHandle | 0 {
    if (typeof cursorName !== 'string') {
        // Assumption: cursors by number (system IDC_* or resource ids) are never requested by the game.
        throw new Error('LoadCursorA: cursor id ' + cursorName + ' is not used by the game');
    }
    if (hInstance === 0) return 0;
    const name = cursorName.toUpperCase();
    if (!cursorCache.has(name)) {
        const c = CURSORS[name];
        cursorCache.set(name, c ? { kind: 'cursor', name, ...c } : 0);
    }
    return cursorCache.get(name) as CursorHandle | 0;
}

/**
 * Host behaviour of LoadIconA.
 *
 * The game loads "LCICON" only for its window class. Returns an icon handle
 * { kind: 'icon', name } or 0.
 */
export function loadIcon(hInstance: HostModule | 0, iconName: string | number): IconHandle | 0 {
    if (typeof iconName !== 'string') {
        // Assumption: icons by number (system IDI_* or resource ids) are never requested by the game.
        throw new Error('LoadIconA: icon id ' + iconName + ' is not used by the game');
    }
    if (hInstance === 0) return 0;
    const name = iconName.toUpperCase();
    if (!iconCache.has(name)) iconCache.set(name, ICONS.includes(name) ? { kind: 'icon', name } : 0);
    return iconCache.get(name) as IconHandle | 0;
}

/**
 * CSS value for canvas.style.cursor: the cursor picture plus hotspot; NULL hides the cursor.
 *
 * Divergence: the CSS cursor is shown at 32x32 CSS pixels regardless of the canvas CSS scale, whereas the original
 * showed it at 32x32 on the 800x600 mode.
 */
export function cursorCss(cur: CursorHandle | 0): string {
    if (cur === 0) return 'none';
    return 'url(' + cur.url + ') ' + cur.hotX + ' ' + cur.hotY + ', auto';
}
