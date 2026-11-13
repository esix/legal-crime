// CBusinessBuilding's info panel: the HUD buttons of a selected building (business type menu, owner's
// buttons, favour buttons against a rival building) and its portrait.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { clearLargeHudButtons, setGameHudButton } from "../app.ts";
import { isIdleOrRecruiting } from "../classes.ts";
import { format } from "../crt.ts";
import {
    DEMOLISH_FAVOURS, RAID_FAVOURS, favourButtonText, findFavourLadderStep, getBusinessValueTier
} from "../favours.ts";
import { BUSINESS_TYPES, BUSINESS_TYPE_COUNT } from "../gameData.ts";
import { BUILDING_COMMAND, HUD_PORTRAIT, HUD_SPRITE } from "../hudIds.ts";
import { BUSINESS_CATEGORY, DISTRICT_CLASS, FAVOUR, ILLEGAL_KIND, RELATION } from "../ids.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CLocalPlayer, CPlayer, CTileSet } from "../classes.ts";

// Original: sub_421370 at 0x421370
/**
 * Sets up the HUD buttons for this building and draws its portrait in the panel: the business type menu while it
 * is open on this building, the owner's buttons on the local player's idle building, else the favour buttons
 * against a seen building of another player (or of no player).
 *
 * shiftHeld is not read.
 */
export function drawBusinessInfoPanel(building: CBusinessBuilding, surface: CTileSet, shiftHeld: number) {
    // Original bug: the unbounded sprintf calls below can overflow the 0x100-byte buffer and run into other
    // locals; the port formats into JS strings, so nothing is overwritten.
    clearLargeHudButtons();
    if (building.isOwnedByLocalPlayer() && building.currentCommand === 0) {
        if (G.businessMenuBuilding !== 0 && int16(G.businessMenuKind) !== 0) {
            // an open business type menu shows only on the building it was opened on
            if (G.businessMenuBuilding === building) {
                fillBusinessTypeMenu(building);
            }
        } else {
            fillOwnBuildingButtons(building);
        }
    } else {
        fillRivalBuildingButtons(building);
    }
    const spriteId = building.getSpriteId();
    surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
}

/**
 * Fills the open business type menu (BUILDING_COMMAND.MENU_BOOTLEGGING .. MENU_SUPPORT).
 *
 * An "Upgrade to %s" button for each of the first five business types of the menu's illegal kind that fit the block's
 * district and this business's tier and that the owner may open, then "Back".
 *
 * Split from: drawBusinessInfoPanel (sub_421370).
 */
function fillBusinessTypeMenu(building: CBusinessBuilding) {
    let row = 0;
    // (16-bit counters in the original, which 0..160 fit; its do-while loop runs its first pass unconditionally, and 0
    // passes the test anyway.)
    for (let bizType = 0; bizType < BUSINESS_TYPE_COUNT; bizType++) {
        const bizEntry = BUSINESS_TYPES[bizType];
        const districtClass = bizEntry.districtClass;
        if (districtClass !== DISTRICT_CLASS.ANY) {
            const blk = building.parentBlock as CCityBlock;
            if (blk.getDistrictClass() !== districtClass) {
                continue;
            }
        }
        if (bizEntry.tier !== BUSINESS_TYPES[building.businessType].tier) {
            continue;
        }
        if (bizEntry.illegalKind !== int16(G.businessMenuKind)) {
            continue;
        }
        const own = building.owner as CPlayer;
        if (!own.canOpenBusiness(bizType)) {
            continue;
        }
        if (row < 5) {
            const favourCost = own.getPermitFavourCost(bizType);
            let message;
            if (favourCost < 1) {
                const numStr = formatNumberWithSpaces(bizEntry.price);
                const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 9);   // "Upgrade to %s ($%s)"
                message = format(fmt, bizEntry.name, numStr);
            } else if (favourCost === 1) {
                const numStr = formatNumberWithSpaces(bizEntry.price);
                const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xa);   // "Upgrade to %s ($%s and 1 Police favour point)"
                message = format(fmt, bizEntry.name, numStr);
            } else {
                const numStr = formatNumberWithSpaces(bizEntry.price);
                const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xb);   // "Upgrade to %s ($%s and %ld Police favour points)"
                message = format(fmt, bizEntry.name, numStr, favourCost);
            }
            setGameHudButton(bizType + BUILDING_COMMAND.UPGRADE_FIRST, row, HUD_SPRITE.UPGRADE, message, 0x75);
        }
        row++;
    }
    const label = G.stringTable.getString(TEXT_GROUP.BUSINESS, 0xc);   // "Back"
    setGameHudButton(BUILDING_COMMAND.MENU_BACK, 5, HUD_SPRITE.BACK, label, 0x72);
}

/**
 * Fills the buttons of the local player's idle building.
 *
 * A legal business offers the five business type menus; an illegal one offers repair while damaged, or sale at full hit
 * points; a training centre that is not yet the recruit base offers "Set as primary training center" (its
 * isIdleOrRecruiting test always passes: the panel calls this only for a building with no command).
 *
 * Split from: drawBusinessInfoPanel (sub_421370).
 */
function fillOwnBuildingButtons(building: CBusinessBuilding) {
    if (building.getIllegalKind() === ILLEGAL_KIND.LEGAL) {
        setGameHudButton(BUILDING_COMMAND.MENU_BOOTLEGGING, 0, HUD_SPRITE.BOOTLEGGING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 1), 0x72);   // "Upgrade to Bootlegging biz"
        setGameHudButton(BUILDING_COMMAND.MENU_ENTERTAINMENT, 1, HUD_SPRITE.ENTERTAINMENT, G.stringTable.getString(TEXT_GROUP.BUSINESS, 2), 0x72);   // "Upgrade to Entertainment biz"
        setGameHudButton(BUILDING_COMMAND.MENU_GAMBLING, 2, HUD_SPRITE.GAMBLING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 3), 0x72);   // "Upgrade to Gambling biz"
        setGameHudButton(BUILDING_COMMAND.MENU_TROUBLESHOOTING, 3, HUD_SPRITE.TROUBLESHOOTING, G.stringTable.getString(TEXT_GROUP.BUSINESS, 4), 0x72);   // "Upgrade to Troubleshooting biz"
        setGameHudButton(BUILDING_COMMAND.MENU_SUPPORT, 4, HUD_SPRITE.SUPPORT, G.stringTable.getString(TEXT_GROUP.BUSINESS, 5), 0x72);   // "Upgrade to Supporting biz"
    }
    const hp = building.getHitPoints();
    const maxHp = building.getMaxHitPoints();
    if (hp < maxHp && building.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
        const repairCostPerHp = building.getRepairCost();
        const missingHp = (building.getMaxHitPoints() - building.getHitPoints()) | 0;   // both asked again
        const repairTotal = Math.imul(repairCostPerHp, missingHp);  // low 32 bits used
        const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 6);   // "Repair ($%ld)"
        const message = format(fmt, repairTotal);
        setGameHudButton(BUILDING_COMMAND.REPAIR, 5, HUD_SPRITE.REPAIR, message, 0x72);
    }
    if (building.getHitPoints() === building.getMaxHitPoints() &&   // both asked again
        building.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
        const salePrice = building.getSalePrice();
        const fmt = G.stringTable.getString(TEXT_GROUP.BUSINESS, 7);   // "Sell for $%ld"
        const message = format(fmt, salePrice);
        setGameHudButton(BUILDING_COMMAND.SELL, 5, HUD_SPRITE.SELL, message, 0x73);
    }
    if (building.getBusinessCategory() !== BUSINESS_CATEGORY.TRAINING_CENTER) {
        return;
    }
    const ownerPlayer = building.owner as CPlayer;
    if (ownerPlayer.findRecruitBase() === building) {
        return;
    }
    if (!isIdleOrRecruiting(building)) {
        return;
    }
    const label = G.stringTable.getString(TEXT_GROUP.BUSINESS, 8);   // "Set as primary training center"
    setGameHudButton(BUILDING_COMMAND.SET_TRAINING_CENTER, 4, HUD_SPRITE.TRAINING_CENTER, label, 0x70);
}

/**
 * Fills the favour buttons of a building that is not the local player's idle one.
 *
 * Only for a building of another player (or of no player) that the local player has seen as its current type:
 * raid and demolish (an illegal business, with the favours for its district and tier), and brownout (no brownout
 * running).
 *
 * Split from: drawBusinessInfoPanel (sub_421370).
 */
function fillRivalBuildingButtons(building: CBusinessBuilding) {
    if (building.isOwnedByLocalPlayer()) {
        return;                            // the local player's building with a command running
    }
    if (building.localRelation === RELATION.UNSEEN) {
        return;
    }
    if (building.displayedBusinessType !== building.businessType) {
        return;
    }
    if (building.getIllegalKind() !== ILLEGAL_KIND.LEGAL) {
        const localHasFavours = (favour: number) =>
            (building.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(favour);
        if (findFavourLadderStep(RAID_FAVOURS, () => building.getDistrictClass(), building.businessType, localHasFavours) !== null) {
            // The favour of the button text: tier 2 always shows the slum price.
            let favour;
            const valueTier = getBusinessValueTier(building.businessType);
            if (valueTier === 0) {
                favour = building.getDistrictClass() === DISTRICT_CLASS.SLUM ? FAVOUR.RAID_SLUM_TIER0 : FAVOUR.RAID_MIDDLE_TIER0;
            } else if (valueTier === 1) {
                favour = building.getDistrictClass() === DISTRICT_CLASS.SLUM ? FAVOUR.RAID_SLUM_TIER1 : FAVOUR.RAID_MIDDLE_TIER1;
            } else {
                favour = FAVOUR.RAID_SLUM_TIER2;
            }
            // "Ask Cops to raid the business"
            const raidLabel = favourButtonText(favour, TEXT_GROUP.BUSINESS, 0xd, 0xe);
            setGameHudButton(BUILDING_COMMAND.POLICE_RAID, 5, HUD_SPRITE.POLICE, raidLabel, 0x75);
        }
        if (findFavourLadderStep(DEMOLISH_FAVOURS, () => building.getDistrictClass(), building.businessType, localHasFavours) !== null) {
            let favour;
            const tier = getBusinessValueTier(building.businessType);
            if (tier === 0) {
                favour = FAVOUR.DEMOLISH_SLUM_TIER0;
            } else if (tier === 1) {
                favour = FAVOUR.DEMOLISH_SLUM_TIER1;
            } else {
                favour = FAVOUR.DEMOLISH_SLUM_TIER2;
            }
            const demolishLabel = favourButtonText(favour, TEXT_GROUP.BUSINESS, 0xf, 0x10);   // "Ask Mayor to demolish the building"
            setGameHudButton(BUILDING_COMMAND.DEMOLISH, 4, HUD_SPRITE.DEMOLISH, demolishLabel, 0x75);
        }
    }
    const localPlayer = building.world.getLocalPlayer() as CLocalPlayer;
    if (!localPlayer.hasFavoursFor(FAVOUR.BROWNOUT_HALF_WEEK)) {
        return;
    }
    const block = building.parentBlock as CCityBlock;
    if (!block.isBrownoutOver()) {
        return;
    }
    const brownoutLabel = favourButtonText(FAVOUR.BROWNOUT_HALF_WEEK, TEXT_GROUP.BUSINESS, 0x11, 0x12);   // "Ask Mayor to arrange brownout"
    setGameHudButton(BUILDING_COMMAND.BROWNOUT, 3, HUD_SPRITE.BROWNOUT, brownoutLabel, 0x75);
}
