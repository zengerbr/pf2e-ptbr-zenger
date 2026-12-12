# PF2e – Português (Brasil) · Tradução Zenger

> ⚠️ **Em andamento, ainda não está pronta.** Esta tradução está sendo feita aos poucos e muita coisa ainda vai mudar. Já dá para instalar e testar, mas espere textos em inglês, termos sendo revisados e ajustes a cada versão. Ainda faltam, por exemplo, outros bestiários (como o Monster Core 2 e o NPC Core), os diários e as aventuras. Achou um erro? Abra uma [issue](https://github.com/zengerbr/pf2e-ptbr-zenger/issues).

Tradução **não oficial** dos compêndios do sistema [Pathfinder 2e](https://github.com/foundryvtt/pf2e) para o Foundry VTT, em português do Brasil.

- Termos de regra padronizados pelo glossário e pelo índice dos livros em português (ex.: Acionamento, desacelerado, jogada).
- Parte dos textos acompanha a redação do Livro do Jogador em português; o restante é tradução própria feita a partir do glossário. Os outros livros entram aos poucos.
- Distâncias no formato `9 metros (30 pés)`.

Feita com autorização da New Order Editora para a criação do módulo. Não é um produto oficial da New Order nem da Paizo.

## Como instalar

No Foundry, vá em **Módulos complementares → Instalar módulo**, cole este endereço no campo **URL do manifesto** e clique em **Instalar**:

```
https://github.com/zengerbr/pf2e-ptbr-zenger/releases/latest/download/module.json
```

Depois, no mundo, ative o módulo (com o Babele e o libWrapper) e escolha **Português (Brasil)** como idioma em **Configurações → Configurar ajustes → Idioma padrão**.

## Como fica no Foundry

As imagens abaixo foram tiradas de um mundo de teste com o módulo ativo e o idioma em Português (Brasil). Nada foi editado à mão: é o que aparece ao abrir as fichas e os compêndios do sistema.

### Ficha de personagem

![Ficha de personagem do Valeros traduzida](docs/imagens/ficha-personagem.jpg)

A ficha do Valeros, guerreiro pré-gerado. A interface do sistema aparece em português (Pontos de Vida, Classe de Armadura, Percepção, Salvamentos, Modificadores de Atributo), e a ancestralidade, a herança, o antecedente e a classe vêm dos compêndios traduzidos: Humano, Humano Perito, Lavrador e Guerreiro. O nome do personagem é do mundo de teste e não é traduzido.

### Ações e ataques na ficha

![Aba de ações da ficha com ataques e ações traduzidos](docs/imagens/ficha-acoes.jpg)

A aba de ações, com os botões de Golpear, Dano e Crítico, as armas (Escudo de Aço, Espada Longa Impactante +1, Arco Curto) e as ações e reações do personagem (Corte Duplo, Bloqueio com Escudo, Escudo Reativo). Um ou outro item ainda pode aparecer em inglês na ficha, como o Shield Boss (no compêndio ele já está como Bossa de Escudo).

### Talentos na ficha

![Aba de talentos da ficha](docs/imagens/ficha-talentos.jpg)

Os talentos e as características de classe, separados por tipo e por nível: Golpe Reativo, Bravura, Maestria em Armas de Guerreiro, Ambição Natural, Obstinação Altiva, Corte Duplo, Bloqueio Agressivo e Empurrão Poderoso.

### Magia

![Magia Bola de Fogo traduzida](docs/imagens/magia.jpg)

A magia Bola de Fogo, com tradições, distância convertida para metros, defesa, descrição e o efeito elevado. Os traços (Concentração, Fogo, Manuseio) também ficam em português. A área ainda aparece como "explosão de 20 pé"; essa conversão está na lista de ajustes.

### Ação

![Ação Agarrar traduzida](docs/imagens/acao.jpg)

A ação básica Agarrar, com requerimentos, os quatro graus de sucesso e os links de teste e de condição (Atletismo, agarrado, restringido) funcionando no texto.

### Talento

![Talento Investida Súbita traduzido](docs/imagens/talento.jpg)

O talento Investida Súbita, de bárbaro e guerreiro, com os traços e a descrição em português.

### Condição

![Condição Assustado traduzida](docs/imagens/condicao.jpg)

A condição Assustado, como aparece ao ser aplicada em uma criatura.

### Equipamento

![Arma Espada Longa traduzida](docs/imagens/equipamento.jpg)

A Espada Longa, com o resumo da arma (mãos, volume, tamanho, preço em peças de ouro) e a descrição com as medidas em metros.

## Requisitos

- Foundry VTT 14
- Sistema PF2e
- [Babele](https://foundryvtt.com/packages/babele) 2.9.1 ou mais novo
- [libWrapper](https://foundryvtt.com/packages/lib-wrapper)

Use um módulo de tradução de compêndios por vez: desative outros módulos pt-BR do PF2e que também usem o Babele.

## O que está traduzido

| Compêndio | Entradas |
|---|---|
| Ações | 551 |
| Ancestralidades / características de ancestralidade | 50 / 55 |
| Antecedentes | 490 |
| Classes / características de classe | 27 / 841 |
| Divindades | 478 |
| Equipamentos | 5.622 |
| Habilidades de familiar | 111 |
| Talentos | 5.983 |
| Heranças | 321 |
| Magias | 1.796 |

Desde a versão 0.2.0 também estão traduzidos: a interface do sistema, as condições, os efeitos (de equipamento, de talento, de magia e outros), os glossários de habilidades de criatura, o bestiário da Beginner Box e o Monster Core. Ainda em inglês: diários, aventuras e os demais bestiários.

## Estrutura

| Caminho | Função |
|---|---|
| `translation/pt-BR/compendium/` | Arquivos do Babele (`label` / `mapping` / `entries`, chave pelo nome em inglês) |
| `translation/pt-BR/dictionary.json` | Alcance, duração, tempo e fonte |
| `translation/en/` | Textos em inglês extraídos do sistema, para comparar a cada versão nova |
| `src/babele-register.js`, `src/translator/` | Registro no Babele e conversores do PF2e (regras, elevação, pré-requisitos, variantes de magia) |
| `src/pack-extractor/` | Extrai o inglês de uma release do pf2e (`npm run pack-extractor -- <URL do json-assets.zip>`) |
| `src/helper/` | Submódulo [lang-de-pf2e-helper](https://github.com/Foundry-VTT-PF2-German/lang-de-pf2e-helper) |

Os compêndios são gerados pelo projeto de tradução (pipeline próprio) e copiados para cá.

## Montar o módulo

```sh
git submodule update --init
npm ci
cp buildconfig.example.json buildconfig.json   # ajuste "buildPath" (ex.: "./build"); "systemPath" só é usado pelo extrator
npm run build
```

## Créditos e agradecimentos

Este módulo não começou do zero. O código-base vem do módulo alemão **[lang-de-pf2e](https://github.com/Foundry-VTT-PF2-German/lang-de-pf2e)**, a tradução do PF2e para o alemão mantida pela equipe [Foundry-VTT-PF2-German](https://github.com/Foundry-VTT-PF2-German) (Marco Seither e colaboradores), sob licença MIT. De lá vêm o registro no Babele, os conversores de regras, o extrator de textos em inglês e a automação de versões. Muito obrigado à equipe alemã por deixar esse trabalho aberto para outras línguas aproveitarem.

Agradecimentos também a:

- [lang-de-pf2e-helper](https://github.com/Foundry-VTT-PF2-German/lang-de-pf2e-helper), da mesma equipe, usado para montar o módulo;
- [Babele](https://foundryvtt.com/packages/babele), de Simone Ricciardi, que faz a tradução dos compêndios funcionar;
- [libWrapper](https://foundryvtt.com/packages/lib-wrapper), de Rui Pinheiro;
- a equipe do [sistema PF2e para Foundry VTT](https://github.com/foundryvtt/pf2e);
- a New Order Editora, pelas edições brasileiras de Pathfinder.

## Direitos e avisos

- **Tradução de fã, não oficial e sem fins comerciais.** Este módulo é gratuito e não pode ser vendido. Não é um produto oficial da Paizo Inc. nem da New Order Editora, e não tem o endosso de nenhuma das duas.
- **Pathfinder** e marcas relacionadas são propriedade da Paizo Inc.
- Os termos e trechos em português seguem as edições brasileiras da **New Order Editora**, a quem pertencem os direitos dessas traduções.
- Este produto usa material licenciado sob a ORC License. Pathfinder Player Core © 2023 Paizo Inc., design de Logan Bonner, Jason Bulmahn, Stephen Radney-MacFarland e Mark Seifter. Pathfinder GM Core © 2023 Paizo Inc. Pathfinder Monster Core © 2024 Paizo Inc.
- O código vem do módulo alemão lang-de-pf2e e segue a licença MIT (arquivo `LICENSE`).
- Se você é detentor de algum direito e quer que algo seja retirado, abra uma [issue](https://github.com/zengerbr/pf2e-ptbr-zenger/issues).
