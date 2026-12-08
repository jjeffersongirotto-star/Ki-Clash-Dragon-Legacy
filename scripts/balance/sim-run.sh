#!/usr/bin/env bash
# Roda a simulação da escada (scripts/balance/ladder.ts) em paralelo e mostra o resumo por região.
#
#   bash scripts/balance/sim-run.sh <pasta-de-saida> <prefixo> [jogadores-por-processo=4] [processos=4] [primeiro=40]
#
# ANTES de começar, encerra qualquer simulação antiga de scripts/balance/ que ainda esteja rodando:
# execuções esquecidas disputam o processador e deixam a nova várias vezes mais lenta.
# Só mata processos cuja linha de comando contém "scripts/balance/" (nunca um pkill amplo).
set -euo pipefail
cd "$(dirname "$0")/../.."

OUT=${1:?pasta de saída}
PREFIX=${2:?prefixo dos arquivos}
N=${3:-4}
P=${4:-4}
FIRST=${5:-40}
mkdir -p "$OUT"

old=$(pgrep -f 'vite-node scripts/balance/' || true)
if [ -n "$old" ]; then
  echo "Encerrando simulações antigas: $(echo $old | wc -w) processo(s)"
  kill $old 2>/dev/null || true
  sleep 3
  old=$(pgrep -f 'vite-node scripts/balance/' || true)
  [ -n "$old" ] && kill -9 $old 2>/dev/null || true
fi

pids=()
for ((i = 0; i < P; i++)); do
  f=$((FIRST + N * i))
  SIM_MISSIONS=1 SIM_TOWER=1 CALIB=0 npx vite-node scripts/balance/ladder.ts "$N" "$f" "$OUT/$PREFIX$i.json" > "$OUT/$PREFIX$i.out" 2>&1 &
  pids+=($!)
done
echo "Rodando $P processo(s) com $N jogador(es) cada..."
wait "${pids[@]}"
npx vite-node scripts/balance/ladderSummary.ts "$OUT" "$PREFIX" "$P"
