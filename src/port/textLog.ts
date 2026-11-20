// The lc.err error log.
// <imports>
import { format } from "./crt.ts";
import { appendTextFile } from "./gameFiles.ts";
// </imports>

// Original: sub_437280 at 0x437280
/**
 * Appends a 'Line: N. Text: ...' record to the lc.err log file.
 *
 * lineNumber is the original's __LINE__ at the logging call, except where a caller logs a value in that slot instead
 * (CTileSet: the icon number, the line of the tile file). A call that passes it straight here writes it as a decimal
 * literal; one that hands it to a function that logs it (menuScreens.ts startSinglePlayerEpisode's logLine) names it in
 * a constant (SCENARIO_START_LOG_LINE in menuScreens.ts, RESTART_EPISODE_LOG_LINE in windowMessages.ts).
 */
export function appendErrorLog(text: string | 0, lineNumber: number) {
    appendTextFile("lc.err", format("Line: %ld. Text: %s\n", lineNumber, text));
}
