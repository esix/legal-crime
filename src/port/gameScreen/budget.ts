// Game screen budget panel: the five budget sliders, their percentage curve and the favour bars.
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { ult } from "../../runtime/mem.ts";
import { add, div, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32, x87Gt, x87Lt } from "../../runtime/x87.ts";
import { CTileSet, Rect } from "../classes.ts";
import { crtFtol, format } from "../crt.ts";
import { drawShadowedText, formatNumberWithSpaces } from "../text.ts";
import { HUD, SLIDERS } from "./layout.ts";
import { FONT, TEXT_COLOR } from "../textStyle.ts";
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

// Divisors of the four favour (green) bars under sliders 1..4: the bar is full at sqrt(points) / scale = 1.
const FAVOUR_BAR_SCALES = [40, 40, 40, 40];

// Original: sub_409c60 at 0x409c60
// changedIndex is the slider that was changed. Converts the five slider values to percentages (piecewise-linear,
// SLIDER_CURVE), rescales the other four so the total is 100, converts them back, and (if
// pushToWorld) stores the percentages in the world.
// Original bug: changedIndex outside 0..4 makes the original read and write other stack locals; that cannot be
// represented here. Callers pass activeSlider.
/** Rescales the five budget sliders to total 100% around the changed one; optionally stores them. */
export function rebalanceSliders(screen: CGameScreen, changedIndex: number, pushToWorld: number) {
  let retVal = 0;                                        // tracked for the return value only
  let st;
  let total = toFloat32(fromInt32(0));
  const percents = [0, 0, 0, 0, 0];                     // every entry is written by the first loop
  let remaining = 0;
  let shareBefore = 0;
  let shareAfter = 0;
  let i = 0;
  do {
    retVal = screen.sliderValues[i] | 0;
    if (retVal < SLIDER_CURVE.startPx[1]) {
      st = fromInt32(screen.sliderValues[i] | 0);
      st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
      st = div(st, fromDouble(SLIDER_CURVE.widthPx[0]));
      percents[i] = toFloat32(st);
    } else if (retVal < SLIDER_CURVE.startPx[2]) {
      st = fromInt32(screen.sliderValues[i] | 0);
      st = sub(st, fromDouble(SLIDER_CURVE.startPx[1]));
      st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
      st = div(st, fromDouble(SLIDER_CURVE.widthPx[1]));
      st = add(st, fromDouble(SLIDER_CURVE.startPercent[1]));
      percents[i] = toFloat32(st);
    } else if (retVal < SLIDER_CURVE.startPx[3]) {
      st = fromInt32(screen.sliderValues[i] | 0);
      st = sub(st, fromDouble(SLIDER_CURVE.startPx[2]));
      st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
      st = div(st, fromDouble(SLIDER_CURVE.widthPx[2]));
      st = add(st, fromDouble(SLIDER_CURVE.startPercent[2]));
      percents[i] = toFloat32(st);
    } else if (retVal < SLIDER_CURVE.startPx[4]) {
      const rawValue = retVal;
      st = fromInt32(rawValue);
      st = sub(st, fromDouble(SLIDER_CURVE.startPx[3]));
      st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
      st = div(st, fromDouble(SLIDER_CURVE.widthPx[3]));
      st = add(st, fromDouble(SLIDER_CURVE.startPercent[3]));
      percents[i] = toFloat32(st);
    } else {
      st = fromInt32(screen.sliderValues[i] | 0);
      st = sub(st, fromDouble(SLIDER_CURVE.startPx[4]));
      st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
      st = div(st, fromDouble(SLIDER_CURVE.widthPx[4]));
      st = add(st, fromDouble(SLIDER_CURVE.startPercent[4]));
      percents[i] = toFloat32(st);
    }
    if (i !== (changedIndex | 0)) {
      total = toFloat32(add(fromDouble(percents[i]), fromDouble(total)));
    }
    retVal = 4;
    i = i + 1;
  } while (ult(i, 5));
  retVal = changedIndex | 0;
  remaining = toFloat32(sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(percents[retVal])));
  if (x87Gt(fromDouble(total), fromInt32(0))) {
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
    if (i < 5) {
      do {
        st = mul(fromDouble(percents[i]), fromDouble(remaining));
        st = div(st, fromDouble(total));
        percents[i] = toFloat32(st);
        i = i + 1;
      } while (i < 5);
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
  total = toFloat32(fromInt32(0));
  for (let k = 0; k < 5; k++) {
    total = toFloat32(add(fromDouble(percents[k]), fromDouble(total)));
  }
  retVal = 4;
  if (x87Lt(fromDouble(total), fromDouble(SLIDER_CURVE.totalPercent))) {
    retVal = changedIndex | 0;
    if (retVal < 4) {
      st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
      st = add(st, fromDouble(percents[retVal + 1]));
      percents[retVal + 1] = toFloat32(st);
    } else {
      st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
      st = add(st, fromDouble(percents[0]));
      percents[0] = toFloat32(st);
    }
  }
  const values = screen.sliderValues;
  i = 0;
  do {
    if (i !== (changedIndex | 0)) {
      if (x87Lt(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[0]))) {
        st = fromDouble(percents[i]);
        st = mul(st, fromDouble(SLIDER_CURVE.widthPx[0]));
        st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
        retVal = crtFtol(st);                         // truncate to int32
        values[i] = retVal | 0;
      } else {
        if (x87Lt(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[1]))) {
          st = fromDouble(percents[i]);
          st = sub(st, fromDouble(SLIDER_CURVE.startPercent[1]));
          st = mul(st, fromDouble(SLIDER_CURVE.widthPx[1]));
          st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = add(st, fromDouble(SLIDER_CURVE.startPx[1]));
          retVal = crtFtol(st);
          values[i] = retVal | 0;
        } else {
          if (x87Lt(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[2]))) {
            st = fromDouble(percents[i]);
            st = sub(st, fromDouble(SLIDER_CURVE.startPercent[2]));
            st = mul(st, fromDouble(SLIDER_CURVE.widthPx[2]));
            st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
            st = add(st, fromDouble(SLIDER_CURVE.startPx[2]));
            retVal = crtFtol(st);
            values[i] = retVal | 0;
          } else {
            if (x87Lt(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[3]))) {
              st = fromDouble(percents[i]);
              st = sub(st, fromDouble(SLIDER_CURVE.startPercent[3]));
              st = mul(st, fromDouble(SLIDER_CURVE.widthPx[3]));
              st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
              st = add(st, fromDouble(SLIDER_CURVE.startPx[3]));
              retVal = crtFtol(st);
              values[i] = retVal | 0;
            } else {
              st = fromDouble(percents[i]);
              st = sub(st, fromDouble(SLIDER_CURVE.startPercent[4]));
              st = mul(st, fromDouble(SLIDER_CURVE.widthPx[4]));
              st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
              st = add(st, fromDouble(SLIDER_CURVE.startPx[4]));
              retVal = crtFtol(st);
              values[i] = retVal | 0;
            }
          }
        }
      }
    }
    i = i + 1;
  } while (ult(i, 5));
  if (pushToWorld !== 0) {
    i = 0;
    do {
      retVal = screen.world.setBribeSharePercent(i, percents[i]);
      i = i + 1;
    } while (ult(i, 5));
  }
  // Returns the last setBribeSharePercent result (pushToWorld != 0) or the last crtFtol result.
  return retVal;
}

// Original: sub_40a245 at 0x40a245
// Draws the five slider bars from GameButt.bmp, the local player's income and cash as text, and four green
// bars whose length comes from the player's favour points (sqrt(v)/40 × width, or 20 + sqrt(sqrt(v − 1600))).
/** Draws the five slider bars, local player's income and cash, and the four green stat bars. */
export function drawBudgetPanel(screen: CGameScreen) {
  const backBuffer = G.app.getBackBuffer() as Surface;
  const localPlayer = screen.world.getLocalPlayer();
  const netIncome = (localPlayer as CLocalPlayer).getNetIncome();
  const cash = (localPlayer as CLocalPlayer).getCash();
  const barRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
  barRect.top = 0x2b;
  barRect.right = 0x94;
  barRect.left = 0x10;
  barRect.bottom = 0x3f;
  (screen.sprites as CTileSet).setClipRect(HUD.budgetPanel.left, HUD.budgetPanel.top, HUD.budgetPanel.right, HUD.budgetPanel.bottom);
  // the five slider bars (one copy per slider in the original)
  let barWidth;
  for (let k = 0; k < 5; k++) {
    barWidth = screen.sliderValues[k];
    if (barWidth > 0) {
      barRect.right = (barRect.left + barWidth) | 0;
      if (barRect.right > 0x94) {
        barRect.right = 0x94;
      }
      backBuffer.drawSurface(screen.buttonSurface, barRect, SLIDERS[k].left, SLIDERS[k].top);
    }
  }
  let textBuf = "";
  let formatted = formatNumberWithSpaces(netIncome);
  textBuf = formatted;
  drawShadowedText(backBuffer, textBuf, 0x258, 0x1a9, 0x69, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
  if (cash >= 0x1312d00) {
    // truncating signed division
    formatted = formatNumberWithSpaces((cash / 0x3e8) | 0);
    textBuf = format("%sK", formatted);
  } else {
    formatted = formatNumberWithSpaces(cash);
    textBuf = formatted;
  }
  drawShadowedText(backBuffer, textBuf, 0x258, 0x18a, 0x69, FONT.ARIAL24_BOLD, TEXT_COLOR.PALE_YELLOW);
  let i = 1;                                            // slider index 1..4
  let excess = 0;
  let maxWidth;                                         // int32 bar width
  do {
    const slider = SLIDERS[i];
    const scale = FAVOUR_BAR_SCALES[i - 1];
    barRect.left = (slider.left + 1) | 0;
    barRect.top = (slider.bottom + -3) | 0;
    maxWidth = ((slider.right - slider.left) + -0x16) | 0;
    let favourPoints = (localPlayer as CLocalPlayer).getFavourPoints(i);
    const scaledWidth = mul(div(sqrt(fromDouble(favourPoints)), fromDouble(scale)), fromInt32(maxWidth));
    barWidth = crtFtol(scaledWidth);                    // truncate to int32
    if (barWidth > maxWidth) {
      favourPoints = (localPlayer as CLocalPlayer).getFavourPoints(i);
      const excessPoints = sub(fromDouble(favourPoints), mul(fromDouble(scale), fromDouble(scale)));
      excess = toDouble(excessPoints);
      if (x87Gt(fromInt32(1), excessPoints)) {
        excess = toDouble(fromInt32(0));
      } else {
        excess = toDouble(sqrt(sqrt(fromDouble(excess))));
      }
      const cap = (maxWidth + 0x14) | 0;
      barWidth = (crtFtol(fromDouble(excess)) + maxWidth) | 0;
      // the original also stores a value here that is never read
      if (cap < barWidth) {
        barWidth = cap;
      }
    }
    barRect.right = (barRect.left + barWidth) | 0;
    barRect.bottom = (slider.bottom - 1) | 0;
    fillRect(backBuffer, barRect.left, barRect.top, barRect.right, barRect.bottom, 0x00ff00);
    i = (i + 1) | 0;
  } while (ult(i, 5));
  return 0;
}
