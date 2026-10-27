// The message handlers of CApp.windowProc (one per window message, plus the shared tail blocks of the original
// function) and the frame timer tuning. windowProc itself, the dispatcher, stays in CApp.ts.
// <imports>
import { G } from "../../runtime/globals.ts";
import { idiv32 } from "../../runtime/mem.ts";
import { KillTimer, SetTimer } from "../../runtime/win32.ts";
// </imports>
import type { CApp } from "../classes.ts";

// Original: sub_4198a0 at 0x4198a0
/** Recomputes frame timing from sampled durations and re-arms window timer 1. */
export function retuneFrameTimer(app: CApp) {
    if (app.syncPhaseSamples < 0xf) {
        return; // the original returns no value here
    }
    const frameCount = app.frameSamples;
    if (frameCount > 0xa) {
        const avgMs = idiv32(app.frameTimeSum, frameCount, 0x4198d0);
        if (avgMs > 0x32) {
            app.avgFrameMs = avgMs;
        }
    }
    const oldPeriod = app.timerPeriodMs;
    let value = app.schedulerTimeSum;
    if (value > 0xa) {
        let avgMs = idiv32(value, app.syncPhaseSamples, 0x4198f8);
        if (avgMs > 0xf) {
            let divisor = idiv32((0x3e8 - ((avgMs + 0x32) | 0)) | 0, app.avgFrameMs, 0x419910);
            if (divisor < 1) {
                divisor = 1;
            }
            avgMs = idiv32(avgMs, divisor, 0x419928);
        }
        if (avgMs < 0xa) {
            avgMs = 0xa;
        }
        app.schedulerStepMs = avgMs;
        const period = (((app.avgFrameMs + avgMs) | 0) + 0xa) | 0;
        app.timerPeriodMs = period;
        if (period < 0x65) {
            app.timerPeriodMs = 0x65;
        }
        let ticksPerSec = idiv32(0x3f3, app.timerPeriodMs, 0x419963);
        if (ticksPerSec < 3) {
            ticksPerSec = 3;
        }
        app.timerPeriodMs = idiv32(0x3f3, ticksPerSec, 0x41997c);
    }
    if (app.schedulerTimeSum === 0) {
        app.timerPeriodMs = 0x64;
    }
    value = 0;
    app.schedulerTimeSum = value;
    app.frameTimeSum = value;
    app.syncPhaseSamples = value;
    app.frameSamples = value;
    if (G.mainWindow === value) {
        return value;
    }
    value = app.timerPeriodMs;
    if (value === oldPeriod) {
        return value;
    }
    KillTimer(G.mainWindow, 1);
    return SetTimer(G.mainWindow, 1, app.timerPeriodMs, 0);
}
