# Regras para o Claude neste projeto

## Simulações de balanceamento
- Rode a simulação da escada sempre com `bash scripts/balance/sim-run.sh <pasta> <prefixo>`: ele encerra sozinho as simulações antigas antes de começar e mostra o resumo no fim.
- Antes de iniciar qualquer outra simulação de `scripts/balance/`, confira se sobrou alguma rodando (`pgrep -fa 'vite-node scripts/balance/'`) e encerre as que não são mais necessárias. Execuções esquecidas disputam o processador e deixam tudo várias vezes mais lento.
- Cada rodada tem um nome (o prefixo: V, W, AA…). Uma simulação é antiga quando o resultado daquele nome já existe (sobra em duplicata) ou quando é de uma rodada anterior à que estou esperando (a tabela mudou).
- Para comparar duas rodadas ao mesmo tempo, use `--junto` (`bash scripts/balance/sim-run.sh --junto <pasta> <prefixo>`): as outras rodadas são mantidas e só uma repetição com o mesmo prefixo é encerrada. Use prefixos diferentes para cada rodada.
- Ao trocar de ideia no meio (novo ajuste, nova rodada), pare a rodada anterior antes de começar a nova.
- Encerre só processos de `scripts/balance/` pelo número (PID); nunca use `pkill` amplo.

## Quando simular
- Só rode a simulação da escada em mudanças grandes de balanceamento (cartas, números, níveis da IA, recompensas). Mudanças pequenas (um ajuste de regra ou de comportamento) vão direto para a PR, sem simular — pedido do jogador.

## Balanceamento de cartas: carta por carta, nunca em bloco
- Pedido do jogador: quando ele aponta um problema ("muitas cartas com 1 e 2 de ataque", "tanque com vida demais"), **não aplique a mesma regra a todas as cartas** nem troque tudo de uma vez. Procure o meio-termo: algumas cartas mudam, outras ficam como estão (ex.: um suporte pode continuar com 1 de ataque e outro não).
- Analise **cada carta** por todos os parâmetros, juntos:
  - **ataque** e **vida**;
  - **habilidades** (o que fazem e em que raridade liberam);
  - **espera** (rodadas para entrar em campo);
  - **função** (tanque, dano/DPS, assassino, mago, arqueiro, suporte/curandeiro): o que se espera dela em campo;
  - **tipo/raça** (Humano, Androide, Monstro, Extraterrestre, Mago Arcano, Necromante) e **sinergia com o grupo** (auras, bônus por raça, combos);
  - **alcance** (perto ou longe), **movimento** e **tipo de dano** (físico ou mágico);
  - **raridade e evolução**: a mesma carta fica igual ou melhor ao subir de raridade. Entre cartas diferentes, o **valor total** é que conta: uma carta pode ter números menores que outra de raridade abaixo quando as habilidades, a função ou a sinergia compensam (ex.: Oculus Olho-Medonho, Mítico 6/4, mas com habilidades muito boas e únicas). Os números sozinhos não decidem. Mas uma carta que **já nasce** numa raridade mais alta é mais difícil de conseguir, então **na maioria dos casos** ela deve ter mais **valor total** que uma carta de raridade menor que evoluiu até ali — senão não valeria a pena tê-la;
  - a **história e a arte** da carta (a habilidade e os números devem combinar com o que o texto conta).
- **Não existe regra fixa nem conta exata** que deixe todas as cartas ou todos os grupos iguais. Cada carta é a soma dos seus fatores, e uma pode ficar mais forte que outra, desde que não se erre a mão. As "regras" que o jogador dá (ex.: "3 de ataque no Comum fica com 1 de vida") são orientação para o caso que ele está apontando, não lei para aplicar em todas.
- O cuidado é com o **conjunto**: nenhum grupo (raça ou função) pode ficar tão mais forte que todo mundo passe a jogar só com ele (ex.: todos jogando com baralho Humano). Ao propor mudanças, confira o efeito em cada raça e função.
- Antes de mexer, mostre um **panorama embasado**: como a carta está, o que muda, e por quê (quais parâmetros justificam). Mudanças consistentes, para não precisar refazer no dia seguinte.
- Não mude cartas que o jogador acabou de definir nem as que ele não pediu. Só aplique depois da aprovação dele.

## Agentes do projeto (`.claude/agents/`)
- São 7: **balanceador**, **testador-jogabilidade**, **designer-modos**, **revisor-cartas**, **economia-progressao**, **teste-tela** e **conferente-referencia** (compara com o jogo original em `docs/referencia-original.md`, junto com o balanceador). Eles só analisam e propõem; quem aplica sou eu, depois da aprovação do jogador.
- **Antes de cada mudança**, verifique se algum agente pode ajudar e use os que servirem (ex.: mudança em cartas → balanceador e revisor-cartas; recompensa ou banner → economia-progressao; tela nova → teste-tela).
- **Depois**, confira se a resposta do agente está adequada: segue as regras deste arquivo, analisa carta por carta, não mexe no que não foi pedido, números conferem com o código. Se algo estiver **fora do padrão, conte ao jogador antes de acatar**.
- **Período de confiança:** cada agente é revisado por completo nas primeiras **5 respostas**. Com 5 seguidas sem correção, passa para **conferência leve** (só os números principais e as regras fixas). Qualquer erro encontrado volta a contagem para zero. Registre aqui:

| Agente | Respostas conferidas sem correção (de 5) | Situação |
|---|---|---|
| balanceador | 2 | revisão completa (20/12: errou um detalhe da Sora; voltou a 0 e somou 2) |
| testador-jogabilidade | 0 | revisão completa |
| designer-modos | 0 | revisão completa |
| revisor-cartas | 1 | revisão completa (16/12: errou a habilidade do Pip e a lista do Corte Diagonal) |
| economia-progressao | 1 | revisão completa |
| teste-tela | 0 | revisão completa |
| conferente-referencia | 0 | revisão completa |
