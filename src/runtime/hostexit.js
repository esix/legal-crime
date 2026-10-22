// hostexit.js — process termination for the faithful port (_conventions.md §12e).
// exit (sub_46ca50), abort and __assert (sub_46afe8) run their CRT side effects and then throw a
// HostExit, because ExitProcess never returns. Only the top-level host loop catches it; ported game
// code never catches it. New helper (not an original function).
export class HostExit extends Error {
    // code: the process exit code passed to ExitProcess; reason: which CRT path terminated.
    constructor(code, reason) {
        super(reason + ' (exit code ' + (code | 0) + ')');
        this.name = 'HostExit';
        this.code = code | 0;
    }
}
