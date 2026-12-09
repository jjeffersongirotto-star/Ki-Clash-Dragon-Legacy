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
