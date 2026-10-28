// CWorld's random names: the name tables of gangsters, businesses and bosses, and the picker that avoids
// names already in use.
// <imports>
import { int16, ugt } from "../../runtime/mem.ts";
import { rand } from "../crt.ts";
import { WORLD_LIST } from "../ids.ts";
// </imports>
import type { CPlayer, CWorld } from "../classes.ts";

/** The name kinds that pickUniqueRandomName is asked for. */
export const NAME_KIND = {
    /** A gangster's name (CCharacter). */
    GANGSTER: 1,
    /** A business name (CBusinessBuilding). */
    BUSINESS: 2,
    /** A boss's name, for an AI player (CAddPlayerControl). */
    BOSS: 6,
} as const;

// Random name tables of pickUniqueRandomName (char* tables at 0x48c590, 0x48c95c,
// 0x48c9f0, 0x48cb68, 0x48cc84, 0x48c8ec), by name kind 1..6. Only kinds 1, 2 and 6 are ever requested (NAME_KIND);
// the tables of kinds 3..5 are unused.
const NAME_TABLES = {
    // kind 1: gangsters ("Джон Гамбино", "Боб Джиновечи", ...)
    gangsters: [
        "Джон Гамбино", "Боб Джиновечи", "Фил Бонанто", "Тим Лукессо", "Фрэнк Коломбо", "Ник Травиченте", "Слим Ланордо", "Гарри Пирелла", "Рой Меллино", "Мэк Риманоа", "Лимпи Полацци", "Док Скелизо",
        "Багз Локаволла", "Моуз Тренолано", "Бао Энтонорио", "Лонджи Ломио", "Чак ЛаСкольза", "Дион Коломизо", "Тони Террио", "Майк Чепино", "Витторио Натта", "Нейл Рикко", "Джулиус Акердо", "Пол Гончано",
        "Витто Баттельо", "Грэг Мэттовече", "Анджело Карро", "Чарльз Гьюппе", "Сэмми Фезьоли", "Бобби Гроното", "Вилли Ренторио", "Тед Мальоцци", "Джонни Колонна", "Джо Ваковетта", "Ральф Бруно", "Джон Бонна",
        "Боб Персеццо", "Фил Рейнато", "Тим Пенцалла", "Фрэнк Гальязо", "Ник Лакоцца", "Слим Трабуцци", "Гарри Гордаро", "Рой Амосси", "Вито Корлеонэ", "Шон Лиз", "Майк Галанца", "Серж Рестолла",
        "Али Амораменте", "Моуз Маттерио", "Бао Лучьянца", "Джим Костенца", "Чак Дженосоно", "Дион Боноцца", "Тони Салермо", "Брэд Лиманти", "Витторио Минто", "Нейл Скаркозэ", "Джулиус Оттимо", "Пол Анастоцци",
        "Вито Гантони", "Чарли Джонка", "Анджело Гентуа", "Чарли Деллано", "Сэмми Джерони", "Бобби Матто", "Билли Гамбини", "Тед Вито", "Джонни Бонанто", "Джордж Лукезэ", "Ральф Коламбо", "Джон Травенте",
        "Боб Ланордо", "Фил Пирелья", "Тим Меллино", "Фрэнк Риманоа", "Ник Полацци", "Пол Скелизо", "Джо Лочаволла", "Лока Бочарони", "Луис Энтонорио", "Альберт Мио", "Джек ЛаСкольца", "Рон Сальваторе",
        "Сальваторе Рио", "Майер Чепино", "Лаки Натта", "Джузеппе Рико", "Фелице Керда", "Майк Гончано", "Джим Баттельо", "Джозеф Альтари", "Тони Карони", "Джон Гай", "Альфред Фецци", "Игнацио Крио",
        "Джон Ромеро", "Датч Мальоци", "Майлз Колоццио", "Ниг Ваковетта", "Эдди Бренчано", "Джэк Готти", "Д.Макклауд", "Ральф Рейнато", "Джон Пенцалла", "Джек Гальяццо", "Джим Лекоцца", "Майк Трабунци",
        "Тим Кордарро", "Фрэнк Амосси", "Билл Марантани", "Билл Бонанди", "Дюк Лянге", "Гарри Ступофф", "Серж Маццино", "Джо Маттерио", "Аль Лучьянцо", "Аль Костенцо", "Аль Дженосоно", "Витто Нуццо",
        "Слим Салерма", "Ник Джиманти", "Винченцо Митто", "Бэн Скаркозио", "Витто Ментимо", "Майк Анастоцци", "Тим Джантони", "Сантос Костено", "Игнацио Дженто", "Винни Деллано", "Анджело Джеджи", "Игнацио Матто",
        "Ник Джембино", "Бобби Престо", "Скар Лукаверче", "Джонни Ларсен", "Витто Колумбо", "Том Травиченте", "Аль Ланорда", "Пол Пирелла", "Аль Меллино", "Винцент Римано", "Джо Полацци", "Дион О'Хара",
        "Тревис Лаволле", "Док Тренолано", "Док Энтонорио", "Джеки О'Брайен", "Тед Кеннеди", "Рой Чепино", "Рой Террио", "Док Чепино", "Док Натто", "Кармин Рикко", "Багз Аккерда", "Рик Валентино",
        "Тони Армани", "Эд Армани", "Эдди Кариоли", "Мэтт Колиземо", "Винченцо Рио", "Ник Кристо", "Нейл Мальоцци", "Люк Мальоцци", "Тим Дигонцо", "Мак Ваковетто", "Ник Бургуччо", "Джек Дисперцио",
        "Бобби Перзеццо", "Боб Цальяно", "Бэн Пенцалло", "Слим Гальяццо", "Рой Лекоцца", "Фрэнк Трабуцци", "Джек Кордаро", "Дюк Амосси", "Джек Марантани", "Тони Бонаддио", "Тони Галанцио", "Брэд Рестолла",
        "Брэдфорт Мацио", "Гарри Маттерио", "Гарри Лучьянцо", "Гарри Костенца", "Пит Диносоно", "Питер Джантоци", "Пит Воченте", "Фил Джимантико", "Дэн Мелизо", "Фил Витторио", "Майк Ментимо", "Джон Анастоцо",
        "Фред Джантони", "Фредди Костели", "Бенджамин Грей", "Тим Делланьи", "Нейл Грандо", "Тори Дженко"
    ],
    // kind 2: businesses ("Лавка Джека", "Клуб Драго", ...)
    businesses: ["Лавка Джека", "Клуб Драго", "Неудачника", "Тихая заводь", "Двадцать два", "Четыре двойки", "Салон 21", "У Люси"],
    // kind 3, never requested ("Ваш выбор", "Подкова", ...)
    unusedKind3: ["Ваш выбор", "Подкова", "Счастливчик", "Две шестерки", "Удача", "Птица-тройка", "Достоевский", "Тихий приют", "Колесо фортуны", "Золотая мечта"],
    // kind 4, never requested ("Две комнаты", "Эксклюзив", ...)
    unusedKind4: [
        "Две комнаты", "Эксклюзив", "Восемнадцать", "Волшебник Го", "Три друга", "Сундучок", "Дева Мария", "Ника", "Семь гномов", "1001 ночь", "Sex machine", "Satisfaction guaranteed",
        "Playmate", "Sadist's", "Masquerade", "As you like it", "Foxy Lady", "Leather Goddess", "Whip-o-matic", "One night stand", "Grooming grove", "Little Bankok", "Cockpit", "Dickinson",
        "Harness heaven", "Hard Core", "Hardware", "Whoopie Boobs"
    ],
    // kind 5, never requested ("Карусель", "Джеймс Бонд", ...)
    unusedKind5: [
        "Карусель", "Джеймс Бонд", "Монако", "Континентал", "Беверли Хиллз", "Блэк Джэк", "Клондайк", "Мост на небо", "Седьмое чудо", "Эльдорадо", "Лихорадка", "Каскада",
        "Вегас Прайм", "Чикаго", "Манхэттен", "Двадцать одно"
    ],
    // kind 6: bosses ("Витто Грандо", "Дон Лучано", ...)
    bosses: ["Витто Грандо", "Дон Лучано", "Антонио Рьяцци", "Витторио Драго", "Дон Престо"],
};

// pickUniqueRandomName's name kinds 1..5, indexed by kind - 1: the name table, and the category list whose objects of
// the same owner may not already have the name. (Kind 6 checks the players' names instead.)
const OWNED_NAME_KINDS = [
    { names: NAME_TABLES.gangsters, list: WORLD_LIST.CHARACTERS },
    { names: NAME_TABLES.businesses, list: WORLD_LIST.BUILDINGS },
    { names: NAME_TABLES.unusedKind3, list: WORLD_LIST.BUILDINGS },
    { names: NAME_TABLES.unusedKind4, list: WORLD_LIST.BUILDINGS },
    { names: NAME_TABLES.unusedKind5, list: WORLD_LIST.BUILDINGS },
];

// Original: sub_43b000 at 0x43b000
// The names come from NAME_TABLES; the original switches on the kind through a jump table. Each try draws
// rand() % (table size); the 5th pick is returned untested. Returns 0 for a kind outside 1..6.
/** Picks a random name of kind 1..6 not already used by owner's objects (max 5 tries) */
export function pickUniqueRandomName(world: CWorld, nameKind: number, owner: CPlayer | 0) {
    let name: string | 0 = 0;
    let tries = 5;
    const kindIdx = int16(nameKind) - 1;
    if (!ugt(kindIdx, 5)) {
        if (kindIdx === NAME_KIND.BOSS - 1) {
            for (;;) {
                name = NAME_TABLES.bosses[(rand() % NAME_TABLES.bosses.length) | 0];
                tries = (tries - 1) & 0xffff;
                if (tries === 0) break;
                const taken = world.getCategoryList(WORLD_LIST.PLAYERS).containsTypeName(name);
                if (taken === 0) break;
            }
        } else {
            const { names, list } = OWNED_NAME_KINDS[kindIdx];
            for (;;) {
                name = names[(rand() % names.length) | 0];
                tries = (tries - 1) & 0xffff;
                if (tries === 0) break;
                const taken = world.getCategoryList(list).containsNamedObjectOfOwner(name, owner);
                if (taken === 0) break;
            }
        }
    }
    return name;
}
