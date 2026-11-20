// The text of the scenario screen (CScenarioScreen) as HTML: the selected episode's name, story, objectives and map
// name. The background, the buttons and the episode index marks are still drawn into the frame
// (CScenarioScreen.drawScreen), which calls showScenarioText each time it draws the screen. Positions, fonts and
// colours are in ui.css (.scenario-screen).
import { addToFrame, makeElement, setText } from "../host/overlay.ts";
import { joinLines } from "./prose.ts";

/** A ScenarioText record (runtime/globals.ts) as JS strings, a missing text as "". */
export interface ScenarioScreenText {
    name: string;
    storyLines: string[];       // 14 lines as the episode file breaks them ("" is an empty line)
    objectiveLines: string[];   // 3 lines
    mapName: string;
}

let screen: HTMLElement | null = null;
let name: HTMLElement;
let story: HTMLElement;
let objectives: HTMLElement;
let mapName: HTMLElement;

function build(): HTMLElement {
    const el = makeElement("div", "scenario-screen");
    name = makeElement("div", "name", el);
    story = makeElement("div", "story", el);
    objectives = makeElement("div", "objectives", el);
    mapName = makeElement("div", "map-name", el);
    return el;
}

/** Puts the scenario screen text into the frame being drawn; the story and objectives are wrapped to their boxes. */
export function showScenarioText(text: ScenarioScreenText): void {
    screen ??= build();
    setText(name, text.name);
    setText(story, joinLines(text.storyLines));
    setText(objectives, joinLines(text.objectiveLines));
    setText(mapName, text.mapName);
    addToFrame(screen);
}
