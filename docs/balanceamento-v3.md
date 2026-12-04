# Balanceamento v3: diretrizes (combinadas com o jogador em 04/12/2026)

> Ainda não aplicado. Serve de base para o rebalanceamento das 120 cartas.

## Ideia central
- Hoje o **ataque e a vida decidem mais que as habilidades**. Tem que ser o contrário: o que faz uma carta especial é a **habilidade**.
- **Nada de mudança igual para todos** (como foi o ataque em dobro). Cada carta é pensada na combinação de **habilidade + ataque + vida + espera (rodadas)**.
- **Cartas diferentes entre si:** variedade é o que faz o jogador mudar o baralho. Se tudo for igual, fica chato.

## Regras combinadas
1. **Vida máxima 25** para qualquer carta (teto, não meta). Cada tanque tem a vida que faz sentido para ele.
2. **Carta sem habilidade nunca é mais forte** que uma parecida com habilidade. A compensação dela é **entrar mais cedo** (espera menor).
3. **A habilidade define os números.** Exemplo: Espinhos só ativa quando apanha, então justifica um pouco mais de vida.
4. **Lutadores (DPS):** menos vida que os tanques (referência 12 a 14 no topo, não fixa) e **alcance 2**, para poder ficar atrás de um tanque. Assassinos com outras formas de chegar (diagonal, costas, teleporte) continuam corpo a corpo.
5. **Cartas de longe são as mais perigosas:** atacam com segurança. Precisam de ataque contido e o jogo precisa de formas de matá-las (assassinos, feitiços). Conferir as cartas de longe com muita vida.
6. **Vorax corpo a corpo (alcance 1).** O alcance 4 ficou por engano da v0.67.5.
7. **Ataque:** a maioria com **6 ou menos**. Poucos Épicos acima disso; alguns Lendários e Míticos mais. **8 ou 9 já é muito forte**: acima disso, só casos extremos (ex.: uma carta 15|2 que morre em 2 rodadas).
8. **Habilidade muito boa = números mais baixos, em qualquer raridade**, comparando com a força média da raridade dela.
9. **Faixas por raridade e função** (ex.: tanque Raro com 9 a 13 de vida e 1 a 4 de ataque) servem só de **guia**. Uma carta pode sair um pouco acima ou abaixo pela raridade máxima, pelo papel no grupo, pela espera e pelas habilidades.
10. **Sem regras automáticas.** Sai a "Regra de Origem" e sai a espera calculada pela força. Fica o princípio: **carta que nasce numa raridade baixa não recebe habilidade muito forte**, para não ficar, ao evoluir, mais forte que as cartas que já nascem na raridade alta. Cartas fracas mas úteis podem existir; o que não pode é virar regra.
11. **Fim do ataque em dobro:** cada carta tem o ataque que aparece na carta.
12. **A espera é parte do balanceamento** de cada carta.
13. **Comandantes por último:** a vida deles é ajustada no final, de acordo com as mudanças.

## Decisões sobre cartas e habilidades
- **"Reduzir em 2 terços" descartado:** as regras acima já baixam os ataques de forma mais equilibrada.
- **Contra-ataque Crescente** (estilo Goten) só em cartas que **já nascem Lendárias**. Ryuji e Nhyra nascem Épicas e perdem a habilidade; ela vai para cartas Lendárias, a escolher no rebalanceamento.
- **Vingança com limite pela raridade:** até +2 no Incomum, +1 a cada raridade acima (Raro +3, Épico +4, Lendário +5) e **sem limite no Mítico**. Vale para a Lamenta (Incomum a Épico) e para as outras cartas com Vingança.

## Grupos (raças) — decidido em 04/12/2026
1. **Cada raça tem um estilo de jogo.** A maioria das habilidades dela segue o estilo, e o resto varia.
   - Humano: técnica e disciplina.
   - Extraterrestre: mobilidade e proteção cósmica.
   - Androide: máquina resistente.
   - Mago Arcano: magia e controle.
   - Monstro: força bruta e aflição.
   - Necromante: a morte como recurso.
2. **Dá para montar um baralho completo com uma raça só, mas cada raça tem diferenças** (pontos fortes e fracos, sem exagero).
   - Nenhuma raça só com cartas de perto ou só de longe: isso trancaria a fileira.
   - Existem **habilidades gerais**, que aparecem em qualquer raça, e **habilidades específicas** de cada raça.
   - Algumas cartas são boas também em baralhos de outras raças, para dar variedade. A maioria funciona melhor dentro da própria raça.
3. **Bônus de raça:** auras de cartas-chave (como hoje) e **habilidades que contam a raça** (ex.: "+1 de ataque por aliado Necromante em campo").
   - A carta que conta a raça **começa mais fraca**, porque o bônus é dela.
   - Nas raridades baixas, precisa de **2 aliados da raça para cada +1**. No Lendário e no Mítico, **1 aliado já dá +1**.
4. **Uma carta-pilar por raça:** uma Lendária com habilidade extrema que define a raça.
   - Já existem o Vorax (Necromante) e o Oculus (Monstro).
   - O Contra-ataque Crescente vai para uma Lendária (a escolher).
   - **Habilidades novas** para fazer isso funcionar.

## Habilidades novas pedidas (gerais, qualquer raça)
- **Ataque em área, 3 versões:**
  1. acerta também o inimigo **ao lado** (mesma coluna, na outra fileira);
  2. acerta também o inimigo **de trás** do alvo;
  3. acerta **ao lado e atrás**.
- A 1ª e a 2ª têm a mesma força; a 3ª é mais forte.
- Outras habilidades podem ser criadas.

- **Aprovadas (04/12/2026):** Golpe Amplo (ao lado), Golpe Atravessado (atrás) e Onda de Choque (ao lado e atrás, mais forte). A Brasa e o Feixe Perfurante são revistos para não repetir essas habilidades.
- **Cartas-pilar:** definidas na revisão de cada raça.

## Habilidades com números concretos (sem porcentagem de quantidade)
O jogador precisa ver o número: "+30% de ataque" num ataque 8 não diz quanto é. Toda habilidade que mexe em **quantidade** (dano, vida, cura) passa a mostrar **um número por raridade**. A **chance** (crítico, congelar, atordoar, reconstruir) continua em %, porque é probabilidade. Os valores saem na revisão de cada raça, já na escala nova de ataque.

| Habilidade | Hoje (%) | Passa a ser |
|---|---|---|
| Golpe Amplo / Atravessado / Onda de Choque | — | X de dano em cada alvo extra |
| Feixe Perfurante | 50–100% do dano nos de trás | X de dano nos de trás |
| Raio em Cadeia | 60% e 30% do dano | X e Y de dano |
| Maldição | +25–50% de dano recebido | +X de dano em cada golpe recebido |
| Reflexo de Magia | −30–50% do dano mágico, devolve | −X de dano mágico, devolve X |
| Protetor | recebe 30–50% do dano dos vizinhos | recebe até X do dano de cada golpe nos vizinhos |
| Vampirismo | cura 25–40% do dano causado | cura X a cada golpe que causa dano |
| Renascer | volta com 30–60% da vida | volta com X de vida |
| Ressurreição | traz de volta com 50% da vida | traz de volta com X de vida |
| Execução | derrota com 25–30% da vida ou menos | derrota com X de vida ou menos |
| Disparo Instável | 50/100/150/200% do dano | dano a mais ou a menos, em números (ex.: −2, 0, +2, +4) |

## Cartas de apoio ao grupo
Cada raça tem cartas que fortalecem **o próprio grupo**:
- **+vida** para a raça (como a Aura de Vida de hoje);
- **+ataque** para a raça (como a Aura de Ataque);
- **−espera:** diminui as rodadas de espera das cartas da raça que estão na mão (nova, versão de raça da Preparação).

## Faixas-guia (proposta de 04/12/2026, aguardando aprovação)
Valores **como aparecem na carta** (sem o ataque em dobro), na raridade indicada e sem "+". São só **guia**: habilidade forte puxa para baixo (ou abaixo da faixa); carta sem habilidade nunca passa de uma parecida com habilidade (compensa com espera menor); cartas extremas podem sair da faixa.

**Ataque**
| Função | C | I | R | É | L | M |
|---|---|---|---|---|---|---|
| Tanque | 1–2 | 1–2 | 1–3 | 2–3 | 2–4 | 3–5 |
| Lutador (alcance 2) | 2–3 | 2–3 | 3–4 | 3–5 | 4–6 | 5–7 |
| Assassino | 2–3 | 2–4 | 3–4 | 4–5 | 5–7 | 6–8 |
| Mago (longe) | 1–2 | 1–3 | 2–3 | 3–4 | 3–5 | 4–6 |
| Arqueiro (longe) | 1–2 | 1–3 | 2–3 | 3–4 | 3–5 | 4–6 |
| Suporte (de longe ou de perto) | 1–2 | 1–2 | 1–2 | 1–3 | 1–3 | 1–3 |

**Vida**
| Função | C | I | R | É | L | M |
|---|---|---|---|---|---|---|
| Tanque | 6–8 | 8–10 | 10–13 | 13–17 | 17–21 | 20–25 |
| Lutador | 3–5 | 4–6 | 5–8 | 7–10 | 9–12 | 11–14 |
| Assassino | 2–3 | 2–5 | 4–6 | 5–8 | 7–10 | 9–12 |
| Mago | 2–3 | 2–4 | 3–5 | 4–5 | 4–6 | 5–7 |
| Arqueiro | 2–3 | 2–4 | 3–5 | 4–5 | 4–6 | 5–7 |
| Suporte de longe | 2–3 | 2–4 | 3–5 | 4–5 | 4–6 | 5–7 |
| Suporte de perto | 3–5 | 4–6 | 5–7 | 6–9 | 7–11 | 8–13 |

**Espera:** não depende da raridade. Sai da **soma de tudo**: ataque, vida e habilidades. Carta fraca ou sem habilidade entra cedo; carta forte ou com habilidade muito boa entra mais tarde, em qualquer raridade.

**Quem ataca de longe** (magos, arqueiros e suportes de longe) tem pouca vida: **6, no máximo 7**.

Toda célula tem pelo menos 2 valores: dentro da mesma função e raridade, as cartas se espalham pela faixa conforme as habilidades e o papel, para não ficarem iguais.

**Golpes para derrubar (Mítico, conferência das faixas)**
- Lutador (6) contra tanque (23): 4 golpes. Contra lutador (12): 2.
- Mago ou arqueiro (5) contra tanque (23): 5 golpes. Contra mago ou arqueiro (6): 2.
- Assassino (7) contra mago ou arqueiro (6): 1 golpe.

## Cartas mágicas

Ver [balanceamento-v3-magias.md](balanceamento-v3-magias.md).

## Para debater depois
- **Grupos (raças):** melhorar as cartas pensando no complemento do grupo. A forma de fazer isso ainda vai ser discutida.
