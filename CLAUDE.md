# Regras para o Claude neste projeto

## Simulações de balanceamento
- Rode a simulação da escada sempre com `bash scripts/balance/sim-run.sh <pasta> <prefixo>`: ele encerra sozinho as simulações antigas antes de começar e mostra o resumo no fim.
- Antes de iniciar qualquer outra simulação de `scripts/balance/`, confira se sobrou alguma rodando (`pgrep -fa 'vite-node scripts/balance/'`) e encerre as que não são mais necessárias. Execuções esquecidas disputam o processador e deixam tudo várias vezes mais lento.
- Ao trocar de ideia no meio (novo ajuste, nova rodada), pare a rodada anterior antes de começar a nova.
- Encerre só processos de `scripts/balance/` pelo número (PID); nunca use `pkill` amplo.
