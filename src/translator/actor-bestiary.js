// Botão "Traduzir pelo bestiário" na ficha de criatura.
// Traduz o nome, os tokens, as notas e os itens (ataques, habilidades) de uma criatura que já está no
// mundo usando a tradução da ficha de bestiário de onde ela veio. A lógica de comparação está em actor-bestiary-core.js.

import { montarProposta, montarPropostaCampos, pegar, updateDesfazer } from "./actor-bestiary-core.js";

const MODULO = "pf2e-ptbr-zenger";
const ACAO = "pf2e-ptbr-zenger-bestiario";
const referencias = new Map();

const SITUACOES = {
    igual: { texto: "Igual à origem", marcado: true },
    diferente: { texto: "Texto diferente da origem: só o nome", marcado: true },
    glossario: { texto: "Do compêndio (glossário ou equipamento): confira se a aventura mudou o texto", marcado: false },
    "nome-proprio": { texto: "Nome dado pela aventura: marque se quiser trocar", marcado: false },
    "texto-mudado": { texto: "Texto diferente da origem: marque só se quiser trocar", marcado: false },
    "ja-traduzido": { texto: "Já traduzido por este botão", marcado: false, travado: true },
    "sem-traducao": { texto: "Sem tradução na ficha de origem", marcado: false, travado: true },
};

function podeUsar(actor, editavel) {
    return game.user?.isGM && editavel && ["npc", "hazard"].includes(actor?.type);
}

Hooks.on("getHeaderControlsActorSheetV2", (sheet, controls) => {
    if (!podeUsar(sheet.actor, sheet.isEditable) || controls.some((c) => c?.action === ACAO)) {
        return;
    }
    controls.push({
        action: ACAO,
        icon: "fas fa-book-open",
        label: "Tradução do Bestiário",
        onClick: () => traduzirPeloBestiario(sheet.actor),
    });
});

Hooks.on("getActorSheetHeaderButtons", (app, buttons) => {
    if (!podeUsar(app.actor, app.options?.editable) || buttons.some((b) => b?.class === ACAO)) {
        return;
    }
    buttons.unshift({
        label: "Tradução do Bestiário",
        class: ACAO,
        icon: "fas fa-book-open",
        onclick: () => traduzirPeloBestiario(app.actor),
    });
});

async function carregarReferencia(colecao) {
    if (!referencias.has(colecao)) {
        const caminho = `modules/${MODULO}/translation/pt-BR/referencia-en/${colecao}.json`;
        const resposta = await fetch(caminho).catch(() => null);
        referencias.set(colecao, resposta?.ok ? await resposta.json() : null);
    }
    return referencias.get(colecao);
}

/** Acha a ficha de origem e o nome em inglês dela (a chave da tradução). */
async function fichaDeOrigem(actor) {
    const uuid = actor._stats?.compendiumSource ?? actor.flags?.core?.sourceId ?? actor.baseActor?._stats?.compendiumSource;
    if (!uuid?.startsWith("Compendium.")) {
        return { erro: "Esta criatura não guarda de qual bestiário veio." };
    }
    const partes = uuid.split(".");
    const colecao = `${partes[1]}.${partes[2]}`;
    const referencia = await carregarReferencia(colecao);
    if (!referencia) {
        const pack = game.packs.get(colecao);
        return { erro: `O bestiário de origem (${pack?.title ?? colecao}) ainda não foi traduzido.` };
    }
    const origem = await fromUuid(uuid).catch(() => null);
    const nomeIngles = origem?.flags?.babele?.originalName ?? origem?.name;
    if (!origem || !referencia[nomeIngles]) {
        return { erro: `Não achei a ficha de origem desta criatura em ${colecao}.` };
    }
    return { colecao, nomeIngles, nomeTraduzido: origem.name, refCriatura: referencia[nomeIngles] };
}

export async function traduzirPeloBestiario(actor) {
    const origem = await fichaDeOrigem(actor);
    if (origem.erro) {
        ui.notifications.warn(origem.erro);
        return;
    }

    // Passa a criatura do mundo pelo mesmo tradutor que o compêndio usa, com o nome da ficha de origem.
    const mundo = actor.toObject();
    const dados = foundry.utils.deepClone(mundo);
    dados.name = origem.nomeIngles;
    const traduzido = game.babele.translate(origem.colecao, dados, false);

    const tokens = (actor.isToken ? [actor.token] : actor.getActiveTokens(false, true)).filter(Boolean);
    const camposMundo = actor.isToken ? { ...mundo, prototypeToken: undefined } : mundo;
    const campos = montarPropostaCampos(
        camposMundo,
        traduzido,
        origem.refCriatura.campos,
        tokens.map((t) => ({ id: t.id, name: t.name, jaTraduzido: !!t.getFlag(MODULO, "originalName") })),
    ).filter((l) => !(actor.isToken && l.caminho === "prototypeToken.name") && !(actor.isToken && l.id === "ator:token"));
    const itens = montarProposta(mundo.items, traduzido?.items ?? [], origem.refCriatura.itens);

    const escolha = await abrirJanela(actor, origem, campos, itens);
    if (!escolha) {
        return;
    }
    if (escolha.acao === "desfazer") {
        await desfazer(actor, tokens);
        return;
    }

    const marcados = new Set(escolha.ids);

    // Campos da criatura: guarda o valor original de cada caminho trocado.
    const linhasAtor = campos.filter((l) => l.alvo === "ator" && l.caminho && marcados.has(l.id));
    if (linhasAtor.length) {
        const update = {};
        const original = {};
        for (const l of linhasAtor) {
            update[l.caminho] = l.valor;
            original[l.caminho] = pegar(mundo, l.caminho) ?? null;
        }
        update[`flags.${MODULO}.original`] = { campos: original };
        await actor.update(update);
    }

    // Tokens na cena.
    for (const l of campos.filter((x) => x.alvo.startsWith("token:") && x.caminho && marcados.has(x.id))) {
        const token = tokens.find((t) => `token:${t.id}` === l.alvo);
        await token?.update({ name: l.valor, [`flags.${MODULO}.originalName`]: token.name });
    }

    // Itens.
    const updates = itens.filter((p) => p.update && marcados.has(p.id)).map((p) => p.update);
    if (updates.length) {
        await actor.updateEmbeddedDocuments("Item", updates);
    }
    ui.notifications.info(`Traduzido pela ficha "${origem.nomeTraduzido}": ${linhasAtor.length} campo(s), ${updates.length} item(ns).`);
}

async function desfazer(actor, tokens) {
    const original = actor.getFlag(MODULO, "original")?.campos;
    if (original) {
        await actor.update({ ...original, [`flags.${MODULO}.-=original`]: null });
    }
    for (const token of tokens) {
        const nome = token.getFlag(MODULO, "originalName");
        if (nome) {
            await token.update({ name: nome, [`flags.${MODULO}.-=originalName`]: null });
        }
    }
    const updates = actor.items.contents.map((i) => updateDesfazer(i.toObject())).filter(Boolean);
    if (updates.length) {
        await actor.updateEmbeddedDocuments("Item", updates);
    }
    ui.notifications.info("A criatura voltou para o inglês.");
}

function escapar(texto) {
    return foundry.utils.escapeHTML(String(texto ?? ""));
}

function linhaTabela(id, atual, subtitulo, proposto, situacao, temUpdate) {
    const s = SITUACOES[situacao];
    const travado = s.travado || !temUpdate;
    return `<tr class="ptbr-${situacao}">
        <td><input type="checkbox" name="item" value="${escapar(id)}" ${s.marcado && !travado ? "checked" : ""} ${travado ? "disabled" : ""}></td>
        <td>${escapar(atual)}<br><small>${escapar(subtitulo)}</small></td>
        <td>${proposto ? escapar(proposto) : "—"}</td>
        <td><small>${s.texto}</small></td>
    </tr>`;
}

async function abrirJanela(actor, origem, campos, itens) {
    const linhasCampos = campos.map((l) => linhaTabela(l.id, l.atual, l.rotulo, l.proposto, l.situacao, !!l.caminho)).join("");
    const linhasItens = itens.map((p) => linhaTabela(p.id, p.nomeAtual, p.tipo, p.nomeProposto, p.situacao, !!p.update)).join("");
    const temDesfazer =
        itens.some((p) => p.jaTraduzido) || campos.some((l) => l.situacao === "ja-traduzido");

    const content = `
        <p>Origem: <strong>${escapar(origem.nomeTraduzido)}</strong> <small>(${escapar(origem.colecao)})</small></p>
        <table class="ptbr-bestiario">
            <thead><tr><th></th><th>Atual</th><th>Proposto</th><th>Situação</th></tr></thead>
            <tbody>
                <tr class="ptbr-grupo"><th colspan="4">Criatura</th></tr>${linhasCampos}
                <tr class="ptbr-grupo"><th colspan="4">Itens</th></tr>${linhasItens}
            </tbody>
        </table>`;

    const buttons = [
        {
            action: "aplicar",
            label: "Aplicar marcados",
            icon: "fas fa-check",
            default: true,
            callback: (event, button) => ({
                acao: "aplicar",
                ids: [...button.form.querySelectorAll('input[name="item"]:checked')].map((el) => el.value),
            }),
        },
    ];
    if (temDesfazer) {
        buttons.push({ action: "desfazer", label: "Voltar ao inglês", icon: "fas fa-undo", callback: () => ({ acao: "desfazer" }) });
    }
    buttons.push({ action: "cancelar", label: "Cancelar", callback: () => null });

    return foundry.applications.api.DialogV2.wait({
        window: { title: `Traduzir pelo bestiário: ${actor.name}` },
        position: { width: 720 },
        content,
        buttons,
        rejectClose: false,
    });
}
