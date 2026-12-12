// Lógica pura do botão "Traduzir pelo bestiário" (sem dependência do Foundry, para poder testar no Node).
//
// Ideia: a criatura do mundo guarda de qual ficha de bestiário ela veio. A tradução dos itens sai
// dessa ficha (nunca de um dicionário geral). Antes de trocar a descrição, o texto em inglês do item
// no mundo é comparado com o texto em inglês da ficha original; se a aventura mudou o texto, só o
// nome é traduzido e o item fica marcado para revisão.

const COMPENDIUM_PREFIX = /^<Compendium> tag will get replaced with text from compendium entry @UUID\[[^\]]+\]\n?/;

/** Mesma chave que o conversor de atores usa (translator.js → translateItems). */
export function itemKey(item) {
    if (item.type !== "melee") {
        return `${item.type}->${item.name}`;
    }
    let tipo = "strike-melee";
    if (item.system?.range) {
        tipo = "strike-ranged";
    }
    for (const trait of item.system?.traits?.value ?? []) {
        if (trait.startsWith("range-") || trait.startsWith("thrown-")) {
            tipo = "strike-ranged";
        }
    }
    return `${tipo}->${item.name}`;
}

/** Normaliza HTML para comparar: tira quebras e espaços repetidos, e espaços entre tags. */
export function normalizar(texto) {
    return String(texto ?? "")
        .replace(/\r/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/ /g, " ")
        .replace(/\s*\/>/g, ">")
        .replace(/\s+/g, " ")
        .replace(/>\s+</g, "><")
        .trim();
}

/**
 * Compara a descrição em inglês do item do mundo com a da ficha original.
 * @returns {"igual"|"diferente"}
 */
export function compararTexto(descricaoMundo, referencia) {
    const ref = referencia?.description;
    if (ref === undefined || ref === null) {
        // A ficha original não tem texto próprio para esse item: só o nome é traduzido.
        return "igual";
    }
    const mundo = normalizar(descricaoMundo);
    if (COMPENDIUM_PREFIX.test(ref)) {
        // Texto do glossário + trecho próprio da criatura: o trecho próprio tem que estar no mundo.
        const resto = normalizar(ref.replace(COMPENDIUM_PREFIX, ""));
        return !resto || mundo.includes(resto) ? "igual" : "diferente";
    }
    return mundo === normalizar(ref) ? "igual" : "diferente";
}

/** Pega a referência do item (trata itens repetidos, que vêm como lista com id). */
export function referenciaDoItem(refItens, item) {
    const lista = refItens?.[itemKey(item)];
    if (!lista?.length) {
        return null;
    }
    if (lista.length === 1 && !lista[0].id) {
        return lista[0];
    }
    return lista.find((r) => r.id === item._id) ?? null;
}

/**
 * Monta a proposta de cada item.
 * @param {object[]} itensMundo     item.toObject() de cada item da criatura do mundo (em inglês)
 * @param {object[]} itensTraduzidos mesmos itens depois de passar pelo tradutor do bestiário
 * @param {object} refItens         referência em inglês dos itens da ficha original ({chave: [{name, description}]})
 */
export function montarProposta(itensMundo, itensTraduzidos, refItens) {
    const traduzidoPorId = new Map(itensTraduzidos.map((i) => [i._id, i]));
    return itensMundo.map((mundo) => {
        const traduzido = traduzidoPorId.get(mundo._id);
        const jaTraduzido = !!mundo.flags?.["pf2e-ptbr-zenger"]?.original;
        const ref = referenciaDoItem(refItens, mundo);
        const base = {
            id: mundo._id,
            tipo: mundo.type,
            nomeAtual: mundo.name,
            jaTraduzido,
        };

        if (jaTraduzido) {
            return { ...base, situacao: "ja-traduzido", nomeProposto: mundo.name };
        }
        if (!traduzido || (traduzido.name === mundo.name && descricao(traduzido) === descricao(mundo))) {
            return { ...base, situacao: "sem-traducao", nomeProposto: null };
        }

        const nomeProposto = traduzido.name;
        if (ref) {
            const comparacao = compararTexto(descricao(mundo), ref);
            if (comparacao === "igual") {
                return { ...base, situacao: "igual", nomeProposto, update: updateCompleto(mundo, traduzido) };
            }
            return { ...base, situacao: "diferente", nomeProposto, update: updateSoNome(mundo, traduzido) };
        }
        // Sem tradução própria na ficha: veio do glossário (item ligado a compêndio). Não dá para
        // garantir que a aventura não mudou o texto, então vai desmarcado.
        return { ...base, situacao: "glossario", nomeProposto, update: updateCompleto(mundo, traduzido) };
    });
}

function descricao(item) {
    return item?.system?.description?.value ?? "";
}

function marcas(mundo) {
    return {
        "flags.babele.translated": true,
        "flags.babele.hasTranslation": true,
        "flags.babele.originalName": mundo.name,
        "flags.pf2e-ptbr-zenger.original": {
            name: mundo.name,
            description: descricao(mundo),
            rules: mundo.system?.rules ?? [],
        },
    };
}

function updateCompleto(mundo, traduzido) {
    const update = { _id: mundo._id, name: traduzido.name, ...marcas(mundo) };
    if (descricao(traduzido) !== descricao(mundo)) {
        update["system.description.value"] = descricao(traduzido);
    }
    if (traduzido.system?.rules && JSON.stringify(traduzido.system.rules) !== JSON.stringify(mundo.system?.rules ?? [])) {
        update["system.rules"] = traduzido.system.rules;
    }
    return update;
}

function updateSoNome(mundo, traduzido) {
    return { _id: mundo._id, name: traduzido.name, ...marcas(mundo) };
}

/** Update que devolve o item ao inglês guardado na marca. */
export function updateDesfazer(item) {
    const original = item.flags?.["pf2e-ptbr-zenger"]?.original;
    if (!original) {
        return null;
    }
    return {
        _id: item._id,
        name: original.name,
        "system.description.value": original.description,
        "system.rules": original.rules,
        "flags.babele.-=translated": null,
        "flags.babele.-=hasTranslation": null,
        "flags.babele.-=originalName": null,
        "flags.pf2e-ptbr-zenger.-=original": null,
    };
}

// ---------------------------------------------------------------------------------------------
// Campos da própria criatura: nome, nomes de token, notas e detalhes.

/** Campos de texto do mapeamento de atores (chave na tradução → caminho no ator). */
export const CAMPOS_TEXTO = [
    ["publicNotes", "system.details.publicNotes", "Notas públicas"],
    ["description", "system.details.description", "Descrição"],
    ["blurb", "system.details.blurb", "Resumo"],
    ["acDetails", "system.attributes.ac.details", "Detalhes da CA"],
    ["hpDetails", "system.attributes.hp.details", "Detalhes dos PV"],
    ["saveDetails", "system.attributes.allSaves.value", "Detalhes dos testes de resistência"],
    ["senses", "system.perception.details", "Detalhes de Percepção"],
    ["languages", "system.details.languages.details", "Detalhes de idiomas"],
    ["stealth", "system.attributes.stealth.details", "Furtividade (perigo)"],
    ["disable", "system.details.disable", "Desativar (perigo)"],
    ["reset", "system.details.reset", "Reiniciar (perigo)"],
    ["routine", "system.details.routine", "Rotina (perigo)"],
];
export const CAMPOS_PERICIA = [
    ["skillSpecialAthletics", "system.skills.athletics.special", "Atletismo (especial)"],
    ["skillSpecialCrafting", "system.skills.crafting.special", "Manufatura (especial)"],
    ["skillSpecialStealth", "system.skills.stealth.special", "Furtividade (especial)"],
    ["skillSpecialSurvival", "system.skills.survival.special", "Sobrevivência (especial)"],
];

export function pegar(obj, caminho) {
    return caminho.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function semMarcaBB(nome) {
    return String(nome ?? "").replace(/\s*\(BB\)\s*$/, "");
}

/** Nomes em inglês que contam como "nome padrão" da ficha de origem. */
export function nomesPadrao(refCampos) {
    const nomes = new Set();
    for (const n of [refCampos?.name, refCampos?.tokenName]) {
        if (n) {
            nomes.add(n);
            nomes.add(semMarcaBB(n));
        }
    }
    return nomes;
}

/**
 * Proposta dos campos da criatura.
 * @param {object} mundo       actor.toObject() da criatura do mundo
 * @param {object} traduzido   a mesma criatura depois do tradutor do bestiário
 * @param {object} refCampos   campos em inglês da ficha original
 * @param {{id: string, name: string, jaTraduzido: boolean}[]} tokens tokens da criatura na cena
 */
export function montarPropostaCampos(mundo, traduzido, refCampos, tokens = []) {
    const linhas = [];
    const jaTraduzido = !!mundo.flags?.["pf2e-ptbr-zenger"]?.original;
    const padrao = nomesPadrao(refCampos);
    const nomeNovo = semMarcaBB(traduzido?.prototypeToken?.name ?? traduzido?.name);

    const linhaNome = (id, rotulo, atual, alvo, caminho, jaFeito) => {
        if (jaFeito) {
            return { id, rotulo, atual, proposto: atual, situacao: "ja-traduzido", alvo };
        }
        if (!nomeNovo || nomeNovo === atual) {
            return { id, rotulo, atual, proposto: null, situacao: "sem-traducao", alvo };
        }
        return {
            id, rotulo, atual, proposto: nomeNovo, alvo, caminho, valor: nomeNovo,
            situacao: padrao.has(atual) ? "igual" : "nome-proprio",
        };
    };

    linhas.push(linhaNome("ator:name", "Nome da criatura", mundo.name, "ator", "name", jaTraduzido));
    linhas.push(linhaNome("ator:token", "Nome do token (padrão)", mundo.prototypeToken?.name ?? "", "ator", "prototypeToken.name", jaTraduzido));
    for (const t of tokens) {
        linhas.push(linhaNome(`token:${t.id}`, "Nome do token na cena", t.name, `token:${t.id}`, "name", t.jaTraduzido));
    }

    for (const [chave, caminho, rotulo] of CAMPOS_TEXTO) {
        const atual = pegar(mundo, caminho);
        const novo = pegar(traduzido, caminho);
        if (typeof atual !== "string" || typeof novo !== "string" || !novo || novo === atual) {
            continue;
        }
        const id = `ator:${caminho}`;
        if (jaTraduzido) {
            linhas.push({ id, rotulo, atual: resumo(atual), proposto: null, situacao: "ja-traduzido", alvo: "ator" });
            continue;
        }
        const ref = refCampos?.[chave];
        let situacao;
        if (typeof ref !== "string" || ref.trim().startsWith("{")) {
            situacao = "glossario"; // texto montado pelo tradutor, não dá para comparar
        } else {
            situacao = normalizar(atual) === normalizar(ref) ? "igual" : "texto-mudado";
        }
        linhas.push({ id, rotulo, atual: resumo(atual), proposto: resumo(novo), situacao, alvo: "ator", caminho, valor: novo });
    }

    for (const [chave, caminho, rotulo] of CAMPOS_PERICIA) {
        const atual = pegar(mundo, caminho);
        const novo = pegar(traduzido, caminho);
        const ref = refCampos?.[chave];
        if (!Array.isArray(atual) || !Array.isArray(novo) || !ref || JSON.stringify(atual) === JSON.stringify(novo)) {
            continue;
        }
        const id = `ator:${caminho}`;
        const rotulos = (lista) => lista.map((x) => normalizar(x?.label)).join("|");
        const atualTxt = atual.map((x) => x?.label).join("; ");
        if (jaTraduzido) {
            linhas.push({ id, rotulo, atual: atualTxt, proposto: null, situacao: "ja-traduzido", alvo: "ator" });
            continue;
        }
        const situacao = rotulos(atual) === rotulos(Object.values(ref)) ? "igual" : "texto-mudado";
        linhas.push({ id, rotulo, atual: atualTxt, proposto: novo.map((x) => x?.label).join("; "), situacao, alvo: "ator", caminho, valor: novo });
    }

    return linhas;
}

function resumo(html) {
    const texto = String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return texto.length > 90 ? `${texto.slice(0, 90)}…` : texto;
}
