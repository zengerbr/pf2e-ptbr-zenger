import { build } from "../helper/src/build/build.js";

const PATHS = [
    "module.json",
    "src/babele-register.js",
    "src/styles.css",
    "src/translator",
    "static",
    "translation/pt-BR",
    "LICENSE",
];

let targetFolder = process.argv[2];

// O módulo alemão tem conversores extras para diários e divindades (src/build/build-converter.js no upstream).
// Eles geram textos em alemão e ficam de fora até termos a versão em português.
build(PATHS, targetFolder, {});
