// Game pictures: assets/PICS/*.png (with transparency), decoded once at startup by the browser.
// The game asks for them by their original names ("Pics\MainMenu.bmp"); lookup ignores the folder,
// the extension and the letter case.
import { PICTURES } from './asset_manifest.js';

export interface Picture {
    width: number;
    height: number;
    image: ImageBitmap;
}

const pictures = new Map<string, Picture>();

function key(path: string): string {
    const name = path.slice(Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) + 1);
    const dot = name.lastIndexOf('.');
    return (dot < 0 ? name : name.slice(0, dot)).toLowerCase();
}

async function decode(url: string): Promise<Picture> {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`pictures: ${url} -> HTTP ${resp.status}`);
    const image = await createImageBitmap(await resp.blob(), { colorSpaceConversion: 'none' });
    return { width: image.width, height: image.height, image };
}

export async function preloadPictures(): Promise<void> {
    await Promise.all(PICTURES.map(async (file) => {
        pictures.set(key(file), await decode('assets/' + file.split('/').map(encodeURIComponent).join('/')));
    }));
}

export function findPicture(path: string): Picture | undefined {
    return pictures.get(key(path));
}
