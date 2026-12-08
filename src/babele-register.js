import { mappings } from "./translator/translator-config.js";

// Prevent errors due to data structure changes - thanks to n1xx1 from the italian localization for the coding
function removeMismatchingTypes(fallback, other = {}) {
    for (let k of Object.keys(other)) {
        const replacement = other[k];
        const replacementType = foundry.utils.getType(replacement);

        if (!fallback.hasOwnProperty(k)) {
            delete other[k];
            continue;
        }

        const original = fallback[k];
        const originalType = foundry.utils.getType(original);

        if (replacementType === "Object" && originalType === "Object") {
            removeMismatchingTypes(original, replacement);
            continue;
        }

        if (originalType !== "undefined" && replacementType !== originalType) {
            delete other[k];
        }
    }

    return fallback;
}

// Automated Animations compatibility for translated items - thanks to n1xx1 from the italian localization for the coding

function hookOnAutoAnimations() {
    if (!game.modules.has("autoanimations")) {
        return;
    }

    Hooks.on("AutomatedAnimations-WorkflowStart", (data, animationData) => {
        if (data.item?.flags?.babele?.originalName) {
            data.recheckAnimation = true;
            data.item = AACreateItemNameProxy(data.item, data.item.flags.babele.originalName);
        }

        if (data.ammoItem?.flags?.babele?.originalName) {
            data.recheckAnimation = true;
            data.ammoItem = AACreateItemNameProxy(data.ammoItem, data.ammoItem.flags.babele.originalName);
        }

        if (data.originalItem?.flags?.babele?.originalName) {
            data.recheckAnimation = true;
            data.originalItem = AACreateItemNameProxy(data.originalItem, data.originalItem.flags.babele.originalName);
        }
    });
}

function AACreateItemNameProxy(item, realName) {
    return new Proxy(item, {
        get(target, p, receiver) {
            return "name" === p ? realName : Reflect.get(target, p, receiver);
        },
    });
}

// Patch spell range function - thanks to Kromko from the russian localization for the coding
// Required, because the pf2 system currently checks spell range based on thetext in the range field
// This updates the system's logic to match the localized ranges

function patchSpellRange() {
    libWrapper?.register(
        "pf2e-ptbr-zenger",
        "CONFIG.PF2E.Item.documentClasses.spell.prototype.isMelee",
        function (wrapped) {
            return game.pf2e.system.sluggify(this.system.range.value) === "toque" || wrapped();
        },
        "MIXED",
    );

    libWrapper?.register(
        "pf2e-ptbr-zenger",
        "CONFIG.PF2E.Item.documentClasses.spell.prototype.isRanged",
        function (wrapped) {
            const res = wrapped();
            if (res) return res;
            const slug = game.pf2e.system.sluggify(this.system.range.value);
            const rangeFeet = Math.floor(Math.abs(Number(/(\d+)-(pés|pes|ft|feet)(?![\p{L}\d])/u.exec(slug)?.at(1))));
            return Number.isInteger(rangeFeet) ? { increment: null, max: rangeFeet } : null;
        },
        "MIXED",
    );
}

// Temporary fix for searching original item name in sidebar
// and localized sources in compendium browser since babele currently breaks both
// Thanks to Kromko from the russian localization for the coding
Hooks.once("babele.ready", () => {
    // Sidebar fix
    for (const pack of game.packs.values()) {
        for (const idx of pack.index.values()) {
            if (!idx.originalName || idx.originalName == idx.name) {
                continue;
            }
            const temp = idx.name;
            idx.name = idx.originalName;
            game.documentIndex._addLeaves(idx, { pack });
            idx.name = temp;
        }
    }

    // Compendium browser fix
    game.babele.invalidateCaches();
});

Hooks.once("babele.init", (babele) => {
    if (babele) {
        game.settings.register("pf2e-ptbr-zenger", "dual-language-names", {
            name: "Nomes em português e inglês",
            hint: "Mostra o nome em inglês junto do nome em português.",
            scope: "world",
            type: Boolean,
            default: false,
            config: true,
            onChange: foundry.utils.debounce(() => {
                window.location.reload();
            }, 100),
        });

        babele.register({
            module: "pf2e-ptbr-zenger",
            lang: "pt-BR",
            dirs: ["translation/pt-BR/compendium", "translation/pt-BR/modules/compendium"],
        });

        babele.registerMapping(mappings);

        babele.registerConverters({
            normalizeName: (_data, translation) => {
                return game.ptBrZengerPf2e.normalizeName(translation);
            },
            translateAdventureActorItems: (data, translation) => {
                return game.ptBrZengerPf2e.translateItems(data, translation, true, false);
            },
            translateActorDescription: (data, translation) => {
                return game.ptBrZengerPf2e.translateActorDescription(data, translation);
            },
            translateActorItems: (data, translation) => {
                return game.ptBrZengerPf2e.translateItems(data, translation, true);
            },
            translateAdventureActors: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "adventureActor");
            },
            translateAdventureItems: (data, translation) => {
                return game.ptBrZengerPf2e.translateItems(data, translation, false, false);
            },
            translateAdventureJournals: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "adventureJournal");
            },
            translateAdventureJournalPages: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "adventureJournalPage");
            },
            translateAdventureScenes: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "adventureScene");
            },
            translateAdventureTables: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "adventureTable");
            },
            translateBadges: (_data, translation) => {
                return translation;
            },
            translateDualLanguage: (data, translation) => {
                return game.ptBrZengerPf2e.translateDualLanguage(data, translation);
            },
            translateDuration: (data) => {
                return game.ptBrZengerPf2e.translateValue("duration", data);
            },
            translateHeightening: (data, translation) => {
                return game.ptBrZengerPf2e.dynamicObjectListMerge(
                    data,
                    translation,
                    game.ptBrZengerPf2e.getMapping("heightening", true),
                );
            },
            translatePageCategories: (data, translation) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "pageCategory");
            },
            translatePrerequisites: (data, translation) => {
                return game.ptBrZengerPf2e.translatePrerequisites(data, translation);
            },
            translateRange: (data) => {
                return game.ptBrZengerPf2e.translateValue("range", data);
            },
            translateRules: (data, translation) => {
                return game.ptBrZengerPf2e.translateRules(data, translation);
            },
            translateSkillSpecial: (data, translation) => {
                return game.ptBrZengerPf2e.dynamicArrayMerge(
                    data,
                    translation,
                    game.ptBrZengerPf2e.getMapping("skillSpecial", true),
                );
            },
            translateSource: (data) => {
                return game.ptBrZengerPf2e.translateValue("source", data);
            },
            translateSpellVariant: (data, translation) => {
                return game.ptBrZengerPf2e.dynamicObjectListMerge(
                    data,
                    translation,
                    game.ptBrZengerPf2e.getMapping("item", true),
                );
            },
            translateTableResults: (data, translation) => {
                return game.ptBrZengerPf2e.translateTableResults(data, translation);
            },
            translateTiles: (data, translation) => {
                return game.ptBrZengerPf2e.dynamicArrayMerge(data, translation, game.ptBrZengerPf2e.getMapping("tile", true));
            },
            translateTime: (data) => {
                return game.ptBrZengerPf2e.translateValue("time", data);
            },
            translateTokens: (data, translation, _dataObject, _translatedCompendium) => {
                return game.ptBrZengerPf2e.translateArrayOfObjects(data, translation, "token");
            },
            translateTokenName: (data, translation, _dataObject, _translatedCompendium, translationObject) => {
                return game.ptBrZengerPf2e.translateTokenName(data, translation, translationObject);
            },
            updateActorImage: (data, _translations, dataObject, translatedCompendium) => {
                return game.ptBrZengerPf2e.updateImage("portrait", data, dataObject, translatedCompendium);
            },
            updateTokenImage: (data, _translations, dataObject, translatedCompendium) => {
                return game.ptBrZengerPf2e.updateImage("token", data, dataObject, translatedCompendium);
            },
        });

        hookOnAutoAnimations();

        patchSpellRange();
    }
});

Hooks.once("i18nInit", () => {
    if (game.i18n.lang === "pt-BR") {
        const fallback = game.i18n._fallback;
        removeMismatchingTypes(fallback, game.i18n.translations);
    }
});
