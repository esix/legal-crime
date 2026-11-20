// The scenario (episode) selection screen: background and button bitmaps, map list, scroll bar, and the story and
// objective texts of the 21 episodes. The scroll bar is set up and re-ranged from the map count every frame, but never
// drawn and never pressed (handleMouseDown does not pass clicks to it), so its dragThumb calls do nothing; the map
// list is only scanned and counted (dead in the original).
// The texts live in the global table G.scenarioTexts: 21 records { name, 14 story lines, 3 objective lines, map name },
// filled from the episode files by the first constructor (guard G.scenarioTextsLoaded).
// SCEN_BUTTONS holds the 2 buttons as { left, top, right, bottom }; SCEN_INDEX_UP / SCEN_INDEX_DOWN are the
// index-up and index-down click areas.
// Original: size 0xc8, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { crtChkstk } from "./crt.ts";
import { readEpisodeMapName, readEpisodeSection } from "./episode.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { textLines } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { CMapList, CONFIG_FILE_PATH, CScrollBar, Rect, SCENARIO } from "./classes.ts";
import { showScenarioText } from "../ui/scenarioScreen.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// The 21 episode files of the scenario screen (pointer table at 0x491638; the same names as the first 21 entries of
// gameData.ts' EPISODE_FILE_NAMES, a separate table in the original).
const SCENARIO_FILE_NAMES = [
    "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
    "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi",
];

// Scenario screen layout (RECT table at 0x491458; inclusive bounds). The buttons' pictures are blitted at
// (left, top).
const SCEN_BUTTONS = [
    { left: 152, top: 523, right: 352, bottom: 565 },
    { left: 500, top: 523, right: 700, bottom: 565 },
];
const SCEN_INDEX_UP = { left: 729, top: 99, right: 776, bottom: 124 };
const SCEN_INDEX_DOWN = { left: 729, top: 426, right: 776, bottom: 451 };

// CScenarioScreen has no vtable; its member functions are methods of this class (create one with new
// CScenarioScreen()).
export class CScenarioScreen {
    backgroundSurface: Surface | 0 = 0;   // +0x00
    buttonSurface: Surface | 0 = 0;       // +0x04
    palette = 0;                          // +0x08 only zeroed by the constructor
    hoveredButton = 0;                    // +0x0c -1 none, else the button index
    selectedScenario = 0;                 // +0x10 the episode shown (SCENARIO names two)
    mapList = new CMapList();             // +0x14 CMapList
    unused24 = 0;                         // +0x24 only zeroed by the constructor
    scrollBar = new CScrollBar();         // +0x28 CScrollBar

    // Original: sub_4644a1 at 0x4644a1
    /**
     * Constructor (CScenarioScreen): builds map list and scroll bar, and loads scenario texts from episode files once.
     *
     * On the first construction (G.scenarioTextsLoaded == 0) it fills the 21 episode text records from the episode
     * files (sections SCENARIONAME / STORYTEXT / OBJECTIVETEXT, and the map name).
     */
    initScenarioScreen(): this {
        crtChkstk();
        this.mapList.initMapList();
        this.scrollBar.initScrollBar();
        if (G.scenarioTextsLoaded === 0) {
            // Empty story and objective lines are 0 (the original frees them).
            SCENARIO_FILE_NAMES.forEach((fileName, episode) => {
                const texts = G.scenarioTexts[episode];
                texts.name = readEpisodeSection("SCENARIONAME", fileName, 0x1000);
                texts.storyLines = textLines(readEpisodeSection("STORYTEXT", fileName, 0x1000), 14)
                    .map((line) => line || 0);
                texts.objectiveLines = textLines(readEpisodeSection("OBJECTIVETEXT", fileName, 0x1000), 3).map((line) => line || 0);
                texts.mapName = readEpisodeMapName(fileName);
            });
            G.scenarioTextsLoaded = 1;
        }
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        this.unused24 = 0;
        const episode = G.app.getConfig().getCurrentEpisode();
        this.selectedScenario = episode | 0;
        const bar = this.scrollBar;
        bar.setMaxValue(0);
        bar.setValue(0);
        bar.setStep(7);
        bar.setVertical(1);
        bar.setBarRect(701, 211, 721, 412, 1);
        bar.setThumbSrcRect(96, 210, 116, 230);
        bar.setDecButtonSrcRects(56, 210, 76, 230, 20);
        bar.setIncButtonSrcRects(116, 210, 136, 230, 20);
        return this;
    }

    // Original: sub_464848 at 0x464848
    /**
     * Destructor (CScenarioScreen): clears the surface fields, then destroys the scroll bar and map list.
     *
     * Before that it clears the app's focused widget. The scroll bar and the map list are embedded objects.
     */
    destroyScenarioScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.scrollBar.destructSlider();
        this.mapList.destroyMapList();
    }

    // Original: sub_41f180 at 0x41f180
    /** Returns the selected scenario index. */
    getSelectedScenario() {
        return this.selectedScenario;
    }

    // Original: sub_4648c5 at 0x4648c5
    /**
     * Fills the map list, attaches the button surface to the scroll bar, loads bitmaps; returns 1/0.
     *
     * The maps are Maps\*.map.
     */
    openScreen(): 0 | 1 {
        let res = this.mapList.scanMapFiles();
        if (!res) {
            appendErrorLog("Scenarion map list loading failed!", 480);
            return 0;
        }
        this.scrollBar.setSourceSurface(this.buttonSurface);
        res = this.loadScenarioSurfaces();
        return res !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_464918 at 0x464918
    /**
     * Returns the selected map's display text or name, or "Panic" if nothing is selected.
     *
     * The selected item is the first one found walking the map list from its first item; "Panic" is at 0x4916e7.
     * wantDisplayText != 0 picks the display text, 0 the name buffer.
     */
    getSelectedMapText(wantDisplayText: number) {
        const maps = this.mapList;
        let item = maps.iterateMaps(1);
        if (item !== 0 && item.isSelected() === 0) {
            for (;;) {
                item = maps.iterateMaps(0);
                if (item === 0) break;
                if (item.isSelected() !== 0) break;
            }
        }
        if (item === 0) {
            return "Panic";
        }
        if (wantDisplayText !== 0) {
            return item.getDisplayText();
        }
        return item.getMapName();
    }

    // Original: sub_464996 at 0x464996
    /**
     * Applies the palette and loads ScenDisp/ScenDiBu bitmaps into surfaces; returns 1 or 0.
     *
     * Loads Pics\ScenDisp.bmp into backgroundSurface and Pics\ScenDiBu.bmp into buttonSurface. Returns 1, or 0 on
     * failure.
     */
    loadScenarioSurfaces(): 0 | 1 {
        let surf = loadPictureSurface("Pics\\ScenDisp.bmp");
        this.backgroundSurface = surf;
        if (surf !== 0) {
            surf = loadPictureSurface("Pics\\ScenDiBu.bmp");
            this.buttonSurface = surf;
            if (surf !== 0) {
                return 1;
            }
        }
        appendErrorLog("Couldn't load surface", 0);
        return 0;
    }

    // Original: sub_464ae0 at 0x464ae0
    /**
     * Draws the scenario screen: background, buttons, scroll bar and selected scenario's texts.
     *
     * Sets the scroll bar's range from the map count (max = count - 13 when count > 13, clamping the value), runs the
     * scroll bar's auto-repeat, blits ScenDisp.bmp, the static button strip and the hovered button from ScenDiBu.bmp,
     * a column of 7-pixel steps for the selected index, then shows the selected ScenarioText record's name, story
     * and objective lines, and finally its map name.
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        const maps = this.mapList;
        if ((maps.getMapCount() | 0) > 13) {
            const maxValue = (maps.getMapCount() - 13) | 0;
            const bar = this.scrollBar;
            bar.setMaxValue(maxValue);
            if ((bar.getValue() | 0) > maxValue) {
                bar.setValue(maxValue);
            }
        } else {
            const bar = this.scrollBar;
            bar.setValue(0);
            bar.setMaxValue(0);
        }
        this.scrollBar.autoRepeatPressedButton();
        const blitRect = new Rect();                          // stack-local SDK struct
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = SCREEN_W;
        blitRect.bottom = SCREEN_H;
        if (backBuffer === 0) {
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuffer.drawSurface(this.backgroundSurface, blitRect, 0, 0);
        blitRect.left = 0;
        blitRect.top = 4 * BUTTON_HEIGHT;
        blitRect.right = 200;
        blitRect.bottom = 5 * BUTTON_HEIGHT;
        backBuffer.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[0].left, SCEN_BUTTONS[0].top);
        const hovered = this.hoveredButton;
        if (hovered === 0) {
            blitRect.left = 0;
            blitRect.top = 0;
            blitRect.right = 200;
            blitRect.bottom = BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[this.hoveredButton].left, SCEN_BUTTONS[this.hoveredButton].top);
        } else if (hovered === 1) {
            blitRect.left = 0;
            blitRect.top = 2 * BUTTON_HEIGHT;
            blitRect.right = 200;
            blitRect.bottom = 3 * BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[this.hoveredButton].left, SCEN_BUTTONS[this.hoveredButton].top);
        }
        blitRect.left = 734;
        blitRect.top = 412;
        blitRect.right = 771;
        blitRect.bottom = 419;
        if ((this.selectedScenario | 0) > 0) {
            let stepY = 0;
            do {
                backBuffer.drawSurface(this.backgroundSurface, blitRect, 734, (405 - stepY) | 0);
                stepY = (stepY + 7) | 0;
            } while (Math.imul(this.selectedScenario, 7) > stepY);
        }
        // The texts go into the HTML layer (ui/scenarioScreen.ts) instead of the frame. The original draws them here
        // with sub_41a648 (showShadowedTextAligned): the name in ARIAL28_BOLD yellow centred on x 410 at y 70, at
        // most 700 wide; the 14 story lines from (183, 109) and the 3 objective lines from (183, 357) in
        // ARIAL16_BOLD green, 15 apart, at most 525 wide; the map name in ARIAL24_BOLD green at (179, 421), at
        // most 525 wide.
        const texts = G.scenarioTexts[this.selectedScenario];
        showScenarioText({
            name: texts.name || "",
            storyLines: texts.storyLines.map((line) => line || ""),       // an empty line is 0
            objectiveLines: texts.objectiveLines.map((line) => line || ""),
            mapName: texts.mapName || "",
        });
    }

    // Original: sub_464e46 at 0x464e46
    /**
     * Handles a click: steps scenario index up/down or presses a button; returns button index + 1.
     *
     * x and y are read as zero-extended words; the compares against the int32 tables are signed.
     * Up area: increments selectedScenario while it is below SCENARIO.FINAL_EPISODE and below the highest unlocked
     * episode. Down area: decrements it while > 0. Button areas: blits the pressed button; button 0 also stores
     * selectedScenario into the config and writes "Capone.config". Then sleeps 250 ms and returns button index + 1.
     * Otherwise returns 0.
     *
     * The result is a SCENARIO_SCREEN_RESULT (application/menuScreens.ts, which acts on it).
     */
    handleMouseDown(x: number, y: number) {
        const mx = uint16(x);
        const my = uint16(y);
        const primarySurf = G.app.getPrimarySurface();
        // index-up area (signed compares)
        if (mx >= SCEN_INDEX_UP.left && mx <= SCEN_INDEX_UP.right && my >= SCEN_INDEX_UP.top &&
            my <= SCEN_INDEX_UP.bottom) {
            if ((this.selectedScenario | 0) < SCENARIO.FINAL_EPISODE) {
                const highestEpisode = G.app.getConfig().getHighestEpisode();
                if ((highestEpisode | 0) > (this.selectedScenario | 0)) {
                    this.selectedScenario = (this.selectedScenario + 1) | 0;
                    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                }
            }
            return 0;
        }
        // index-down area (signed compares)
        if (mx >= SCEN_INDEX_DOWN.left && mx <= SCEN_INDEX_DOWN.right && my >= SCEN_INDEX_DOWN.top &&
            my <= SCEN_INDEX_DOWN.bottom) {
            if ((this.selectedScenario | 0) > 0) {
                this.selectedScenario = (this.selectedScenario - 1) | 0;
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            }
            return 0;
        }
        let btnIndex = 0;
        for (;;) {
            // left <= x <= right, top <= y <= bottom (signed)
            const r = SCEN_BUTTONS[btnIndex];
            if (r.left <= mx && mx <= r.right && my >= r.top && my <= r.bottom) {
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                const blitRect = new Rect();                      // stack-local SDK struct
                blitRect.left = 0;
                blitRect.top = (Math.imul(btnIndex, 2 * BUTTON_HEIGHT) + BUTTON_HEIGHT) | 0;
                blitRect.right = 200;
                blitRect.bottom = (blitRect.top + BUTTON_HEIGHT) | 0;
                primarySurf.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[btnIndex].left, SCEN_BUTTONS[btnIndex].top);
                if (btnIndex === 0) {
                    G.app.getConfig().setCurrentEpisode(this.selectedScenario);
                    G.app.getConfig().saveConfigFile(CONFIG_FILE_PATH);
                }
                Sleep(BUTTON_PRESS_MS);
                return btnIndex + 1;
            }
            btnIndex = btnIndex + 1;
            if (btnIndex >= 2) {
                return 0;
            }
        }
    }

    // Original: sub_465018 at 0x465018
    /**
     * Forwards a mouse button release to the scroll bar.
     *
     * x and y are read as zero-extended words.
     */
    handleMouseUp(x: number, y: number) {
        this.scrollBar.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_465040 at 0x465040
    /**
     * Forwards mouse move to scroll bar, finds hovered button (-1 none), plays hover sound.
     *
     * x and y are read as zero-extended words; the compares against the int32 button table are signed. The hovered
     * button is the last match of the 2 entries; it is stored in hoveredButton, and the sound (OverButton.wav) plays
     * when it changes to a button.
     */
    handleMouseMove(x: number, y: number) {
        const my = uint16(y);
        let hovered = -1;
        const mx = uint16(x);
        this.scrollBar.dragThumb(mx, my, 0);
        let i = 0;
        do {
            // left <= x <= right, top <= y <= bottom (signed)
            const r = SCEN_BUTTONS[i];
            if (r.left <= mx && uint16(x) <= r.right && my >= r.top && my <= r.bottom) {
                hovered = i;
            }
            i = (i + 1) | 0;
        } while (i < 2);
        const newHover = hovered;
        if (newHover !== -1 && this.hoveredButton !== newHover) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
    }

}

