# Entrega 3 · primeiro acesso, perfil, amigos, ranking, gamificação, placar e dupla ideal (SPEC pro bit)

Estado: **proposta, aguardando aprovação do Pedrão** (bit não foi avisado). Mesmo sistema de `visual-lowpoly/` + componentes da entrega 2.
Header: placeholder de texto **"bora pro play"** (nada do logo animado do "?"). Lexend, texto base 17/24, apoio mínimo 14 (selos 12/13 caixa alta bold), toque ≥ 48, botão principal 56, contraste de texto ≥ 6:1 (menor par usado: branco sobre coral-700 6,6:1; o resto 7 a 17:1). Estado nunca só por cor: nível = número + nome + borda; status = ícone + palavra; faixas de clima = ícone + texto + medidor.
Dados de exemplo são fictícios (Lucas = você, Julia, Rafa, Lu, Carol, Biel, Dudu, Mari, Téo, Gabi, Nando, Bia). Só existem 4 bonecos, então eles **se repetem** entre pessoas: o apelido e a borda de nível é que diferenciam.

## Arquivos
- `telas/NOME.png` (390×844), `NOME@2x.png`, `NOME-completo@2x.png` onde rola (primeiro-acesso, perfil, amigos, ranking, pontos-como-ganho e as 4 da dupla).
- `comparativo.png` (14 telas) · `prancha-gamificacao.png` (bordas, tamanhos, conquistas).
- `tokens/componentes-entrega3.css` (só variáveis do `tokens.css`; usar junto com `componentes.css` e `componentes-entrega2.css`).
- `bordas/borda-nivel-{1..5}.svg` (180×180, viewBox -10..170: anel de 160 + espaço pros raios).
- `src/` gerador (não é entrega).

## Tokens novos (adicionados em `visual-lowpoly/src/tokens_build.py` → `tokens.css`/`tokens.json`)
| token | valor | uso |
|---|---|---|
| `--color-coral-700` | #A8341A | faixa do nome e pips do parceiro na dupla ideal (branco em cima 6,6:1) |
| `--color-mar-50` | #F4F9FE | fundo de item selecionado (rádio de amigo, boneco, minha posição) |
| `--color-nivel-1..5` | #CDBB92 · #1EA7B5 · #2E7D3C · #FFC21A · #FF6B4A | cor principal de cada borda (só borda/acento, nunca texto) |
| `--size-avatar-perfil` | 128px | busto no perfil (tamanho máximo, sem esticar) |
| `--size-borda-nivel` | 160px | caixa da borda em volta do busto de 128 |
| `--size-badge-conquista` | 72px | referência; nas telas uso 64 (perfil) e 56 (sheet) |
`tokens.json` ganhou `niveis` (lista com n, nome, xp). Nada existente mudou.

## Avatar com borda de nível (`.lv`)
Caixa `--d` (ex. 160, 72, 52, 44). Busto `avatares/{boneco}-busto-128.png` em 80% da caixa, centrado (160 → 128). Borda SVG por cima a 112,5% e deslocada -6,25%. Abaixo de 44px a borda fica ilegível: usar só o busto e o texto "Nv N". **Nunca** mostrar o busto acima de 128px.
Níveis (limiares **a definir pelo Pedrão**): 1 Areia 0 XP · 2 Onda 150 · 3 Coqueiro 400 · 4 Sol 800 · 5 Lenda da orla 1.500. XP = soma de todos os pontos ganhos (nunca zera). Bordas: 10/12/14/16/18 facetas; Sol com 8 raios e Lenda com 12 raios.
Pílula de nível `.lvp`: h28, tinta-900, texto branco 14/700, ícone star 16: "Nível 4 · Sol".

## 1. `primeiro-acesso` (depois do primeiro login)
- Título "Como te chamam?" 28/34 + "Seu apelido aparece pros amigos e no ranking."
- Campo "Apelido" 56px com ícone at-sign. Regra: 3 a 20 caracteres, minúsculas, números, ponto e _ (texto fino 14 abaixo). Checar disponibilidade 400 ms depois de parar de digitar.
- **Estados do campo**: vazio (borda #6B7A8A) · checando (spinner 20 à direita, "Conferindo…") · livre (borda otimo-700 + ícone circle-check + "@lucas.bt tá livre") · **já existe** (desenhado: borda nao-700 + halo nao-100, texto 15/600 nao-700 "@lucas já existe. Que tal um destes?" e até 3 sugestões em chips 48px; toque preenche) · inválido ("Use só letras minúsculas, números, ponto e _" / "Mínimo de 3 caracteres").
- "Escolha seu boneco" + "dá pra trocar depois": grade 2×2, cartões 170px de altura (raio 18, borda 2px), busto 128 mostrado a 112px (redução, nunca ampliação), nome do boneco 15/600: Boné coral (`rafa`), Viseira azul (`lu`), Viseira verde (`carol`), Viseira amarela (`biel`). Selecionado: borda 3px mar-700, fundo mar-50, check 32px no canto. Nenhum vem pré-selecionado.
- CTA 56px: desabilitado ("Escolha um apelido livre", areia-100/tinta-700, borda #6B7A8A) até ter apelido livre **e** boneco; habilitado = "Bora jogar!" (mar-700). Se faltar só o boneco: "Escolha seu boneco".

## 2. `perfil` (aba Perfil)
- Topo: header + botão de ajustes 48px. Avatar `.lv` 160 (busto 128) com pílula de nível sobreposta embaixo; apelido 26/32 700 "@lucas.bt"; linha 15 "Lucas · joga no Lelis e na Arena Santista".
- Card de nível: "Nível 4 · Sol" e "Nível 5 · Lenda da orla" (15/600), barra XP h18 (borda 2px tinta, preenchimento sol-400), legenda "1.250 XP" / "faltam 250 XP". Trio (areia-100, raio 14): "1.250 pontos no total", "120 nesta semana", "5º entre amigos".
- Dois botões 48px: "Amigos · 5" e "Dupla ideal".
- Points favoritos: 2 cards (mini 48 + nome 16/600 + "N check-ins"), os 2 com mais check-ins.
- Conquistas "6 de 10 · ver todas": grade 4 colunas, ícone 64 + nome 14/600; bloqueada = ícone cinza 40% + cadeado 28 + progresso "7/10" (nunca só cinza).
- Histórico (últimos 7 dias, até 3 itens): ícone 44 + título 17/600 + local/dia 14; à direita status `pendente` (arriscado-100/800, ampulheta) ou `confirmado` (otimo-100/700, check) ou "+10" pros check-ins.

## 3. Amigos (`amigos`, `amigos-vazio`)
Entrada: botão "Amigos" do perfil, chip "Amigos" de Points. Sem tab bar (tela empilhada).
- "Adicionar por apelido": campo 56 + botão quadrado 56 mar-700 com user-plus. Resultado: encontrado = linha com avatar + "Enviar pedido"; não existe = "Ninguém com esse apelido"; já é amigo = "Vocês já são amigos"; pedido enviado = chip "pedido enviado".
- "Convidar por link" (secundário 48, ícone link) abre o card de convite.
- **Pedidos pendentes**: linha 72 com `.lv` 52, nome, "@apelido · Nível N", "Aceitar" (48, mar-700) e recusar (48×48, ícone x, rótulo acessível "Recusar"). Some quando não há pedidos.
- **Jogando agora**: quem tem check-in ativo; selo verde "agora" (ícone + palavra) e "map-pin Arena Santista · desde 16h". Quem marcou intenção: "calendar vai às 17h · Arena Santista" (sem selo). Ordem: jogando agora → vai jogar → outros (por último jogo).
- **Estado vazio** (`amigos-vazio`): ilustração 150px com 3 bustos, "Bora chamar a galera?", texto "Com amigos você vê quem tá jogando e onde, e disputa o ranking com eles.", campo de apelido e card **Convite por link**: selo tracejado "texto da lia", caixa tracejada com **[TEXTO DO CONVITE · placeholder, a lia escreve]** e **[link do convite]**, botões "Copiar link" (secundário) e "Compartilhar" (mar-700, abre a folha nativa). Ao copiar: toast "Link copiado".

## 4. Ranking (`ranking`, `pontos-como-ganho`)
- Aba Ranking. Título "Ranking da semana", "7–13/12 · fecha dom, 23h59", link "Como pontuar?" (48 de toque) → `pontos-como-ganho`.
- Filtros: segmentado 48 **Amigos | Santos** (desenhado em Santos) + chips 48 de point: Todos os points, Lelis, Italiano, Santista, Família (rolagem horizontal). Por point = pontos ganhos naquele point na semana.
- **Pódio**: 2º · 1º · 3º; `.lv` 60/72/60, coroa no 1º, nome 16/600, "N pts" 15/700; blocos 64/92/46 de altura com "2º/1º/3º" 30/700 (posição também por texto). Lista do 4º em diante: linha 64, posição 19/700, `.lv` 44, nome + "Nível N · nome", pontos 19/700.
- **Minha posição fixa** (`.mine`): acima da tab bar (bottom 92), fundo mar-50, borda 3px mar-700: "38º · Você · de 412 · faltam 6 pts pro 37º · 120 pts". Some quando minha linha está visível na lista; em Amigos a linha é destacada em mar-50 na própria lista.
- Empate: mesma posição, desempate por quem chegou primeiro aos pontos. Semana zera segunda 0h (America/Sao_Paulo). Estado vazio (ninguém pontuou): "Ninguém pontuou ainda esta semana. Faça um check-in e saia na frente." + botão "Fazer check-in".
- **Como ganho pontos** (todos os valores, exceto o check-in, são **a definir pelo Pedrão** e devem ser configuráveis no servidor):
  | ação | valor | regra |
  |---|---|---|
  | Check-in no point | **+10** (já no app) | 1 por point por dia |
  | Placar confirmado | +5 · a definir | vale pros 4 jogadores |
  | Vitória confirmada | +3 · a definir | extra pra dupla vencedora |
  | Cumpriu o "vou jogar" | +5 · a definir | marcou intenção e fez check-in na janela |
  | Conquista nova | +20 · a definir | uma vez por conquista |
  Card "Não contam pontos: autoavaliação de jogo e placar que ninguém confirmou." e "O ranking zera toda segunda, 0h. Seus pontos somam XP, e XP nunca zera." Lista de níveis com borda 48 + "Nível N · nome" + XP.

## 5. Gamificação (`subiu-de-nivel`, `prancha-gamificacao.png`)
- **Sheet "subiu de nível / conquista nova"** sobre a tela atual escurecida (tinta-900 62%): raio 28 no topo, handle 44×5, raios facetados sol atrás do `.lv` 160, pílula "Nível 4 · Sol" (34px), "Subiu de nível!" 32/38, "Você passou de 800 XP e ganhou a borda Sol.", card de conquista nova (ícone 56, "CONQUISTA NOVA", nome 19/600, regra 14, "+20"), CTA "Bora!" e link "Ver minhas conquistas". Só conquista (sem nível): mesmo sheet com o ícone da conquista em 96 no lugar do avatar e título "Conquista nova!". Vários eventos juntos: um sheet só, empilhando os cards. Mostrar depois do sucesso de check-in ou da confirmação de placar, nunca no meio de um fluxo.
- **Conquistas** (10, ícones de `visual-lowpoly/icones/`, regras **a definir pelo Pedrão**): Primeiro check-in (pin) · Fiel ao point, 5 check-ins no mesmo point (estrela) · 3 semanas seguidas (chama) · Leu o tempo, 5 jogos em horário "ótimo pro play" (nuvem-sol) · Primeira vitória confirmada (troféu) · Dupla entrosada, química ≥ 80% (coração) · 10 partidas confirmadas (raquete) · Rodou a orla, jogar nos 4 points (bola) · Cedo na areia, check-in antes das 8h (sol) · Jogo limpo, 10 placares confirmados sem contestação (escudo). Nenhuma conquista premia jogar com chuva, raio ou "não recomendado".

## 6. Placar no check-in (`placar-registrar`, `placar-enviado`, `placar-confirmar`)
Entrada: botão "Registrar partida" no `checkin-sucesso` e no detalhe do point enquanto o check-in estiver ativo. Só entre amigos com check-in no mesmo point no mesmo dia.
- **Registrar**: nav "Registrar partida" / "Arena Santista · hoje, 17h". Dois cartões de dupla (Sua dupla: borda 3px mar-700, fundo mar-50; Adversários: borda 2px tinta), bustos 52, nomes, link "trocar" (abre lista de amigos no point). "Formato": segmentado 48 "1 set" | "Melhor de 3 sets". Card por set: "Set 1" + "até 6 games · 6 a 6 vai pro tie-break"; dois steppers (−/+ 48×48, número 36/700) "Vocês" × "Eles". Prévia: pílula "Vitória de vocês · 6–4" (sol-400, troféu) ou "Derrota de vocês" (areia-100, swords). Dica: "Biel ou Lu confirmam o placar. Só conta pra pontos e química depois de confirmado." CTA "Registrar placar" + link "Agora não".
- **Validação de set** (beach tennis, games no-ad): válido = 6–0…6–4, 7–5, 7–6 (tie-break). Inválido mostra texto nao-700 com ícone: "Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6." e desabilita o CTA. Melhor de 3: 3º set só aparece se 1–1; o 3º pode ser super tie-break (10 pontos) se o Pedrão quiser (a definir).
- **Pendente** (`placar-enviado`, visão de quem registrou): card do resultado (bustos 44, "6 × 4" 48/700, pílula do resultado, status `pendente`) + linha do tempo: "Você registrou o placar · hoje, 18:42" (check verde), "Aguardando Biel ou Lu confirmar · o pedido vale por 48 horas" (ampulheta sol-400), "Depois da confirmação: +5 pts pelo placar, +3 pela vitória e a química com a Julia atualiza". CTA "Voltar pro início", link "Corrigir placar" (só enquanto pendente).
- **Confirmar** (`placar-confirmar`, visão do adversário, via notificação): "Lucas registrou uma partida com você. Tá certo?", mesmo card com status "aguardando você" e resultado do ponto de vista dele ("Derrota de vocês"). CTA "Confirmar placar"; secundário "Não foi esse placar" (abre o registrar já preenchido pra corrigir; volta pro outro lado confirmar).
- **Estados finais**: confirmado = status `confirmado` (otimo, check) no card e no histórico, pontos entram, química atualiza; contestado = `pendente` com "Biel corrigiu o placar · confirme"; expirado (48 h sem confirmação) = status `não contou` (areia-100, borda tracejada) e não entra em nada. Basta **um** adversário confirmar.
- O placar confirmado é o **único** dado da química da dupla ideal.

## 7. Dupla ideal (`dupla-escolher`, `dupla-quimica`, `dupla-confirmar`, `dupla-vazio`)
Refeitas no sistema novo mantendo **todas** as regras de `/workspace/bitstatus/dupla-ideal/SPEC.md` (lá continuam valendo os textos, a tela de autoavaliação e as medidas que não mudaram). Mudanças: bonecos novos no lugar das artes (busto 52 com borda de nível na lista, corpo inteiro `-corpo-256.png` reduzido a 104px nos cards e 140px na arte de confirmação), header 390×100 com `cena-praia-sol.svg`, voltar 48 e pílula "bora pro play" (h36, tinta-900).
- **Regra de dados**: MEDIDO (selo verde, ícone barras, borda sólida) = química, jogos juntos, vitórias, vitórias seguidas, points em comum, tudo de placar **confirmado** no check-in. AUTOAVALIAÇÃO (selo sol-100/arriscado-800, ícone lápis, **borda tracejada**) = saque, defesa, rede, resistência, estilo, chips, pontos fortes, perfil da dupla. Autoavaliação **não entra em pontos, ranking nem química**, nunca vira % nem barra.
- **Química**: `g` jogos juntos, `w` vitórias. `g < 3` → estado vazio "1/3" (nunca 0% nem barra). `g ≥ 3` → `round(100*(w+2)/(g+4))` (16 jogos, 15 vitórias → 85%). Faixas: 0–39 Ainda se encontrando · 40–59 Boa base · 60–79 Entrosamento bom · 80–100 Entrosamento excelente. Origem sempre visível: "Baseado em **N jogos registrados juntos**" (singular "1 jogo").
- **Autoavaliação**: 3 níveis em evolução/bom/forte = 3 pips 26×10 + a palavra (cor do jogador: você mar-700, parceiro coral-700; nome da coluna identifica). Pontos fortes: `score = nivelA + nivelB`, 3 maiores, só se ≥ 4, empate na ordem saque, defesa, rede, resistência; subtítulo "Você: bom · Julia: forte". Perfil da dupla pela tabela do SPEC antigo ("ofensiva & equilibrada").
- `dupla-escolher`: stepper 1; busca 52; chips Todos/Meus points/Agora; linhas 88 (`.lv` 52, nome 18/600 + selo "agora", points 14, "N jogos juntos" 15/600 mar-700 ou "nunca jogaram juntos" tinta-600, rádio 32). Selecionado: borda 2,5 mar-700, fundo mar-50. CTA "Ver química com a Julia" (desabilitado "Escolha um parceiro" sem seleção).
- `dupla-quimica`: stepper 2; cards dos jogadores (171, faixa 40 VOCÊ mar-700 / JULIA coral-700, chips "{skill} forte", selo de estilo); card de química MEDIDO (85% 48/52, "Entrosamento excelente", barra h18 com marcas 40/60/80, origem, trio 16 jogos juntos / 15 vitórias / 6 vitórias seguidas); "Como cada um se avalia" (tracejado); pontos fortes (tracejados); perfil da dupla (sol-100, borda tracejada); "Editar minha autoavaliação"; CTA **"Formar dupla"** mar-700 (navy).
- `dupla-confirmar`: stepper 3; arte com os dois bonecos + "Lucas + Julia" 26/32; resumo com selos (Química · 85% excelente MEDIDO, Points em comum MEDIDO, Perfil da dupla AUTOAVALIAÇÃO); aviso azul "a Julia recebe o convite e escolhe aceitar ou recusar. O convite vale por **48 horas**. A dupla só vale depois do aceite." CTA "Enviar convite à Julia" + "Voltar". Estados enviado/aceito/recusado/expirado: iguais ao SPEC antigo.
- `dupla-vazio`: Carol com 1 jogo e sem autoavaliação: card de química tracejado, selo "SEM DADOS", "1/3 partida registrada", 3 círculos 44 (feito = check), "Joguem 3 partidas juntos pra ver a química.", "Ir pro check-in"; card da Carol com chip tracejado "ainda não fez a autoavaliação" e "estilo: —"; coluna dela com pips vazios "sem resposta"; "Chamar a Carol pra se avaliar"; aviso azul "Pontos fortes e perfil da dupla aparecem quando os dois fizerem a autoavaliação."; CTA "Formar dupla mesmo assim".

## Decisões
1. Telas empilhadas (amigos, como ganho pontos, placar, dupla) sem tab bar; Perfil e Ranking são abas. Amigos entra pelo Perfil (e pelo chip "Amigos" de Points), sem aba nova.
2. Ranking desenhado no filtro **Santos** pra mostrar a posição fixa (em Amigos a minha linha costuma estar visível).
3. Placar: basta 1 adversário confirmar; 48 h de validade (igual ao convite da dupla). Química passa a usar só placar **confirmado** (mudança pequena em relação ao SPEC antigo, que dizia "registrado pelos dois").
4. Pontos e XP: XP = soma de pontos de sempre; ranking = pontos da semana.
5. "Pontos fortes" usa "Você" no lugar do nome do usuário.

## Pendente (Pedrão decide)
- Valores de pontos (exceto check-in +10), limiares de nível, regras das 10 conquistas.
- Placar: 1 ou 2 confirmações? Super tie-break no 3º set? Placar entre quem não é amigo?
- Texto do convite (lia) e domínio do link.
- Nomes dos níveis (Areia, Onda, Coqueiro, Sol, Lenda da orla) e dos bonecos.
- Ranking por point: só semanal ou também do mês?
