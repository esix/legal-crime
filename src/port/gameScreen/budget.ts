// Game screen budget panel: the five budget sliders, their percentage curve and the favour bars, and the local
// player's cash and net income above them (CASH_TEXT, INCOME_TEXT). CGameScreen.runFrame draws the panel only while
// the local player's racket economy is enabled (isRacketEconomyEnabled).
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32, x87Gt } from "../../runtime/x87.ts";
import { CTileSet, Rect } from "../classes.ts";
import { crtFtol, crtFtolOf, format } from "../crt.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { HUD, SLIDERS } from "./layout.ts";
import { FONT, TEXT_COLOR, showShadowedText } from "../textStyle.ts";
// </imports>
import type { CGameScreen, CLocalPlayer } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

// Piecewise-linear mapping between a slider's pixel value and its budget percentage: five segments of 20%
// each, segment k covering pixels [startPx[k], startPx[k] + widthPx[k]).
const SLIDER_CURVE = {
    startPx: [0, 49, 88, 108, 122],
    widthPx: [49, 39, 20, 14, 12],
    segmentPercent: 20,
    startPercent: [0, 20, 40, 60, 80],
    percentBreaks: [21, 41, 61, 81],   // a percentage below percentBreaks[k] maps back into segment k
    totalPercent: 100,
    otherSliders: 4,                   // the sliders that share what the changed one leaves
};

// Cash from 20,000,000 on is shown in thousands ("%sK").
const CASH_IN_THOUSANDS_FROM = 20000000;

// The cash and net income texts: x of the left edge, y of the top, and the width each is cut to.
const CASH_TEXT = { x: 600, y: 394, width: 105 };
const INCOME_TEXT = { x: 600, y: 425, width: 105 };

// Divisors of the four favour (green) bars under sliders 1..4: the bar is full at sqrt(points) / scale = 1.
const FAVOUR_BAR_SCALES = [40, 40, 40, 40];

// Original: sub_409c60 at 0x409c60
/**
 * Rescales the five budget sliders to total 100% around the changed one; optionally stores them.
 *
 * changedIndex is the slider that was changed.
 * Converts the five slider values to percentages (piecewise-linear, SLIDER_CURVE; slidersToPercents), rescales the
 * other four so the total is 100 (rescaleOtherSliders, addRoundingRemainder), converts them back (percentsToSliders),
 * and (if pushToWorld) stores the percentages in the world.
 * Original bug: changedIndex outside 0..4 makes the original read and write other stack locals; that cannot be
 * represented here. Callers pass activeSlider.
 */
export function rebalanceSliders(screen: CGameScreen, changedIndex: number, pushToWorld: number): void {
    const percents = [0, 0, 0, 0, 0];                     // every entry is written by slidersToPercents
    const total = slidersToPercents(screen, changedIndex, percents);
    const remaining = toFloat32(sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(percents[changedIndex | 0])));
    rescaleOtherSliders(changedIndex, percents, total, remaining);
    addRoundingRemainder(changedIndex, percents);
    percentsToSliders(screen, changedIndex, percents);
    if (pushToWorld !== 0) {
        let i = 0;
        do {
            screen.world.setBribeSharePercent(i, percents[i]);
            i = i + 1;
        } while (i < 5);
    }
}

/**
 * Converts the five slider pixel values to percentages in percents; returns the sum of all but the changed one
 * (float32).
 *
 * Split from: rebalanceSliders (sub_409c60).
 */
function slidersToPercents(screen: CGameScreen, changedIndex: number, percents: number[]): number {
    let total = 0;
    let i = 0;
    do {
        const px = screen.sliderValues[i] | 0;
        let segment = 0;
        while (segment < 4 && !(px < SLIDER_CURVE.startPx[segment + 1])) {
            segment++;
        }
        percents[i] = sliderPixelsToPercent(px, segment);
        if (i !== (changedIndex | 0)) {
            total = toFloat32(add(fromDouble(percents[i]), fromDouble(total)));
        }
        i = i + 1;
    } while (i < 5);
    return total;
}

/**
 * Scales the other four percentages so that they sum to remaining (100 minus the changed one), or, when their sum
 * (total) is not positive, gives each a quarter of remaining.
 *
 * Split from: rebalanceSliders (sub_409c60).
 */
function rescaleOtherSliders(changedIndex: number, percents: number[], total: number, remaining: number) {
    let st;
    let shareBefore = 0;
    let shareAfter = 0;
    let i;
    if (total > 0) {
        i = 0;
        if ((changedIndex | 0) > i) {
            do {
                st = mul(fromDouble(percents[i]), fromDouble(remaining));
                st = div(st, fromDouble(total));
                percents[i] = toFloat32(st);
                i = i + 1;
            } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        while (i < 5) {
            st = mul(fromDouble(percents[i]), fromDouble(remaining));
            st = div(st, fromDouble(total));
            percents[i] = toFloat32(st);
            i = i + 1;
        }
    } else {
        i = 0;
        if ((changedIndex | 0) > i) {
            shareBefore = toFloat32(div(fromDouble(remaining), fromDouble(SLIDER_CURVE.otherSliders)));
            do {
                percents[i] = shareBefore;
                i = i + 1;
            } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        if (i < 5) {
            shareAfter = toFloat32(div(fromDouble(remaining), fromDouble(SLIDER_CURVE.otherSliders)));
            do {
                percents[i] = shareAfter;
                i = i + 1;
            } while (i < 5);
        }
    }
}

/**
 * Sums the five percentages again and adds what is missing to 100 to the slider after the changed one (slider 0 after
 * slider 4).
 *
 * Split from: rebalanceSliders (sub_409c60).
 */
function addRoundingRemainder(changedIndex: number, percents: number[]) {
    let st;
    let total = 0;
    for (let k = 0; k < 5; k++) {
        total = toFloat32(add(fromDouble(percents[k]), fromDouble(total)));
    }
    if (total < SLIDER_CURVE.totalPercent) {
        // the rounding remainder goes to the next slider (the first one after the last)
        const changed = changedIndex | 0;
        if (changed < 4) {
            st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
            st = add(st, fromDouble(percents[changed + 1]));
            percents[changed + 1] = toFloat32(st);
        } else {
            st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
            st = add(st, fromDouble(percents[0]));
            percents[0] = toFloat32(st);
        }
    }
}

/**
 * Converts the percentages of all but the changed slider back to pixel values in sliderValues.
 *
 * Split from: rebalanceSliders (sub_409c60).
 */
function percentsToSliders(screen: CGameScreen, changedIndex: number, percents: number[]) {
    const values = screen.sliderValues;
    let i = 0;
    do {
        if (i !== (changedIndex | 0)) {
            let segment = 0;
            while (segment < 4 && percents[i] >= SLIDER_CURVE.percentBreaks[segment]) {
                segment++;
            }
            values[i] = sliderPercentToPixels(percents[i], segment) | 0;
        }
        i = i + 1;
    } while (i < 5);
}

/**
 * Converts a slider's pixel value px, in curve segment `segment`, to a percentage (float32).
 *
 * Segment 0 starts at 0 pixels and 0%, so the original skips its subtraction and addition.
 *
 * Split from: rebalanceSliders (sub_409c60), by way of slidersToPercents; the original has five copies, one per
 * segment.
 */
function sliderPixelsToPercent(px: number, segment: number): number {
    let st = fromInt32(px);
    if (segment !== 0) {
        st = sub(st, fromDouble(SLIDER_CURVE.startPx[segment]));
    }
    st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
    st = div(st, fromDouble(SLIDER_CURVE.widthPx[segment]));
    if (segment !== 0) {
        st = add(st, fromDouble(SLIDER_CURVE.startPercent[segment]));
    }
    return toFloat32(st);
}

/**
 * Converts a percentage in curve segment `segment` to a slider pixel value, truncated to int32 (crtFtol): the inverse
 * of sliderPixelsToPercent.
 *
 * Split from: rebalanceSliders (sub_409c60), by way of percentsToSliders; the original has five copies.
 */
function sliderPercentToPixels(percent: number, segment: number): number {
    let st = fromDouble(percent);
    if (segment !== 0) {
        st = sub(st, fromDouble(SLIDER_CURVE.startPercent[segment]));
    }
    st = mul(st, fromDouble(SLIDER_CURVE.widthPx[segment]));
    st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
    if (segment !== 0) {
        st = add(st, fromDouble(SLIDER_CURVE.startPx[segment]));
    }
    return crtFtol(st);
}

// Original: sub_40a245 at 0x40a245
/**
 * Draws the five slider bars, local player's income and cash, and the four green stat bars.
 *
 * The slider bars come from GameButt.bmp and the income and cash are text. A green bar's length comes from the player's
 * favour points v: trunc(sqrt(v) / 40 × maxWidth), maxWidth being the slider width − 22; beyond maxWidth, maxWidth +
 * trunc(sqrt(sqrt(v − 1600))) (1600 = 40², nothing extra when v − 1600 < 1), capped at maxWidth + 20.
 */
export function drawBudgetPanel(screen: CGameScreen) {
    const backBuffer = G.app.getBackBuffer() as Surface;
    const localPlayer = screen.world.getLocalPlayer();
    const netIncome = (localPlayer as CLocalPlayer).getNetIncome();
    const cash = (localPlayer as CLocalPlayer).getCash();
    const barRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
    barRect.top = 43;
    barRect.right = 148;
    barRect.left = 16;
    barRect.bottom = 63;
    (screen.sprites as CTileSet).setClipRect(HUD.budgetPanel.left, HUD.budgetPanel.top, HUD.budgetPanel.right, HUD.budgetPanel.bottom);
    // the five slider bars (one copy per slider in the original)
    let barWidth;
    for (let k = 0; k < 5; k++) {
        barWidth = screen.sliderValues[k];
        if (barWidth > 0) {
            barRect.right = (barRect.left + barWidth) | 0;
            if (barRect.right > 148) {
                barRect.right = 148;
            }
            backBuffer.drawSurface(screen.buttonSurface, barRect, SLIDERS[k].left, SLIDERS[k].top);
        }
    }
    let textBuf = "";
    let formatted = formatNumberWithSpaces(netIncome);
    textBuf = formatted;
    showShadowedText(textBuf, INCOME_TEXT.x, INCOME_TEXT.y, INCOME_TEXT.width,
        FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
    if (cash >= CASH_IN_THOUSANDS_FROM) {
        // truncating signed division
        formatted = formatNumberWithSpaces((cash / 1000) | 0);
        textBuf = format("%sK", formatted);
    } else {
        formatted = formatNumberWithSpaces(cash);
        textBuf = formatted;
    }
    showShadowedText(textBuf, CASH_TEXT.x, CASH_TEXT.y, CASH_TEXT.width, FONT.ARIAL24_BOLD, TEXT_COLOR.PALE_YELLOW);
    let i = 1;                                            // slider index 1..4
    let excess = 0;
    let maxWidth;                                         // int32 bar width
    do {
        const slider = SLIDERS[i];
        const scale = FAVOUR_BAR_SCALES[i - 1];
        barRect.left = (slider.left + 1) | 0;
        barRect.top = (slider.bottom - 3) | 0;
        maxWidth = ((slider.right - slider.left) - 22) | 0;
        let favourPoints = (localPlayer as CLocalPlayer).getFavourPoints(i);
        const scaledWidth = mul(div(sqrt(fromDouble(favourPoints)), fromDouble(scale)), fromInt32(maxWidth));
        barWidth = crtFtol(scaledWidth);                  // truncate to int32
        if (barWidth > maxWidth) {
            favourPoints = (localPlayer as CLocalPlayer).getFavourPoints(i);
            const excessPoints = sub(fromDouble(favourPoints), mul(fromDouble(scale), fromDouble(scale)));
            excess = toDouble(excessPoints);
            if (x87Gt(fromInt32(1), excessPoints)) {
                excess = 0;
            } else {
                excess = toDouble(sqrt(sqrt(fromDouble(excess))));
            }
            const cap = (maxWidth + 20) | 0;
            barWidth = (crtFtolOf(excess) + maxWidth) | 0;
            // the original also stores a value here that is never read
            if (cap < barWidth) {
                barWidth = cap;
            }
        }
        barRect.right = (barRect.left + barWidth) | 0;
        barRect.bottom = (slider.bottom - 1) | 0;
        fillRect(backBuffer, barRect.left, barRect.top, barRect.right, barRect.bottom, 0x00ff00);
        i = (i + 1) | 0;
    } while (i < 5);
}
