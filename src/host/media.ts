// The page side of the CD music and the videos: an <audio> element for the CD track that plays, and a <video> element
// in the HTML layer for the MCIWnd window. host/mm.ts decides what plays, from when, and when it ends, on the host
// clock (runtime/hosttime.ts); this module only renders that, so the game never waits for the browser and the replays
// stay deterministic. The elements' own events (ended, errors, stalls) change nothing for the game.
//
// Loading: a track or a video is fetched only when it starts (the element's src is set then); nothing here is
// preloaded at startup (host/media_index.ts).
//
// Autoplay: browsers start sound only after a user gesture. The intro video starts at window init, usually before one,
// so it plays muted and is unmuted at the first gesture (audio.ts onFirstGesture); music started before the gesture
// waits for it. Whatever starts late, or resumes after a stall, is moved to the position the host clock gives
// (milliseconds since the host started it), so that what is heard agrees with the host's end event.
//
// Element events and media playback do not exist in the replays: test/env.mjs gives audio and video elements that log
// their src, play, pause, seek and mute calls into the audio channel.
import { hostTickMs } from "../runtime/hosttime.ts";
import { onFirstGesture, userGestureSeen } from "./audio.ts";
import { removeWindowElement, showWindowElement } from "./overlay.ts";

// The volume of the music and the videos (element volume 0..1), set through mm.ts setMediaVolume from the game's
// music level; it applies to the elements that play and to the next ones.
let mediaVolume = 1;
// A playing element further than this from the host position (seconds) is moved to it when it (re)starts playing.
const MAX_DRIFT_S = 0.25;

// A media element playing for the host since startTick.
interface Playing {
    el: HTMLMediaElement;
    startTick: number;      // hostTickMs() when the host started it, -1 while it has not started (a video window)
}

let music: Playing | null = null;
let video: Playing | null = null;

/** Seconds since the host started p. */
function hostPosition(p: Playing): number {
    return ((hostTickMs() - p.startTick) >>> 0) / 1000;
}

/** Plays p's element from the host position; a refused play (autoplay) is retried by the next gesture's hook. */
function startAtHostPosition(p: Playing): void {
    p.el.currentTime = hostPosition(p);
    const r = p.el.play();
    if (r !== undefined) r.catch(() => {});
}

/** Element event "playing" (after a late start or a stall): moves it to the host position if it drifted. */
function resync(p: Playing): void {
    if (p !== music && p !== video) return;
    if (p.startTick < 0) return;
    const pos = hostPosition(p);
    if (Math.abs(p.el.currentTime - pos) > MAX_DRIFT_S) p.el.currentTime = pos;
}

/** A new media element for assets/<file>; nothing is fetched before src is set. */
function makeMediaElement(tag: "audio" | "video", file: string): HTMLMediaElement {
    const el = document.createElement(tag) as HTMLMediaElement;
    el.preload = "auto";
    el.src = "assets/" + file;
    return el;
}

/** Stops el and lets the browser drop what it loaded. */
function dropMediaElement(el: HTMLMediaElement): void {
    el.pause();
    el.removeAttribute("src");
    el.load();
}

// ---------------------------------------------------------------------------------------------
// CD music
// ---------------------------------------------------------------------------------------------

/**
 * Plays assets/<file> (a CD track) as from host tick startTick, at once or, before the first user gesture, at that
 * gesture.
 */
export function musicPlay(file: string, startTick: number): void {
    musicStop();
    const el = makeMediaElement("audio", file);
    el.volume = mediaVolume;
    const p: Playing = { el, startTick };
    music = p;
    el.addEventListener("playing", () => resync(p));
    if (userGestureSeen()) startAtHostPosition(p);
    else onFirstGesture(() => { if (music === p) startAtHostPosition(p); });
}

/** Sets the volume (0..1) of the music and the video that play and of the next ones. */
export function mediaSetVolume(volume: number): void {
    mediaVolume = volume;
    if (music !== null) music.el.volume = volume;
    if (video !== null) video.el.volume = volume;
}

/** Stops the CD music, if any. */
export function musicStop(): void {
    if (music === null) return;
    dropMediaElement(music.el);
    music = null;
}

// ---------------------------------------------------------------------------------------------
// The MCIWnd video window
// ---------------------------------------------------------------------------------------------

/** Shows the video window for assets/<file> at the window rectangle (x, y, w, h) (screen pixels), not playing. */
export function videoCreate(file: string, x: number, y: number, w: number, h: number): void {
    videoDestroy();
    const el = makeMediaElement("video", file) as HTMLVideoElement;
    el.className = "mciwnd";
    el.playsInline = true;
    el.volume = mediaVolume;
    el.muted = !userGestureSeen();
    const p: Playing = { el, startTick: -1 };
    video = p;
    el.addEventListener("playing", () => resync(p));
    videoMove(x, y, w, h);
    showWindowElement(el);
    if (el.muted) {
        onFirstGesture(() => {
            if (video !== p) return;
            el.muted = false;
            if (p.startTick >= 0 && el.paused) startAtHostPosition(p);    // muted autoplay was refused too
        });
    }
}

/** Moves the video window to (x, y, w, h). */
export function videoMove(x: number, y: number, w: number, h: number): void {
    if (video === null) return;
    const s = video.el.style;
    s.left = x + "px";
    s.top = y + "px";
    s.width = w + "px";
    s.height = h + "px";
}

/** Starts the video as from host tick startTick. */
export function videoPlay(startTick: number): void {
    if (video === null) return;
    video.startTick = startTick;
    startAtHostPosition(video);
}

/** Removes the video window. */
export function videoDestroy(): void {
    if (video === null) return;
    dropMediaElement(video.el);
    removeWindowElement(video.el);
    video = null;
}
