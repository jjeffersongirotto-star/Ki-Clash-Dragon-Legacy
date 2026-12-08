#!/usr/bin/env bash
# Roda a simulação da escada (scripts/balance/ladder.ts) em paralelo e mostra o resumo por região.
#
#   bash scripts/balance/sim-run.sh [--junto] <pasta-de-saida> <prefixo> [jogadores-por-processo=4] [processos=4] [primeiro=40]
#
# Cada rodada tem um nome (o prefixo: V, W, AA…), que também nomeia os arquivos de resultado.
# Limpeza antes de começar:
#   - sem --junto (padrão): encerra TODAS as simulações de scripts/balance/ que ainda estejam rodando.
#     Só existe uma rodada por vez; a anterior mede uma tabela que já mudou ou foi esquecida.
#     Execuções esquecidas disputam o processador e deixam a nova várias vezes mais lenta.
#   - com --junto: para comparar rodadas ao mesmo tempo. Mantém as outras rodadas e só encerra
#     uma rodada antiga com o MESMO prefixo (repetição dela).
# Só mata processos cuja linha de comando contém "vite-node scripts/balance/" (nunca um pkill amplo).
set -euo pipefail
cd "$(dirname "$0")/../.."

JUNTO=0
args=()
for a in "$@"; do
  if [ "$a" = "--junto" ]; then JUNTO=1; else args+=("$a"); fi
done
set -- "${args[@]}"

OUT=${1:?pasta de saída}
PREFIX=${2:?prefixo dos arquivos}
N=${3:-4}
P=${4:-4}
FIRST=${5:-40}
mkdir -p "$OUT"

# PIDs das simulações a encerrar
alvo() {
  if [ "$JUNTO" = 1 ]; then
    pgrep -af 'vite-node scripts/balance/' | grep -E "/${PREFIX}[0-9]+\.json" | awk '{print $1}' || true
  else
    pgrep -f 'vite-node scripts/balance/' || true
  fi
}

old=$(alvo)
if [ -n "$old" ]; then
  if [ "$JUNTO" = 1 ]; then echo "Encerrando rodada antiga \"$PREFIX\": $(echo $old | wc -w) processo(s)"
  else echo "Encerrando simulações antigas: $(echo $old | wc -w) processo(s)"; fi
  kill $old 2>/dev/null || true
  sleep 3
  old=$(alvo)
  [ -n "$old" ] && kill -9 $old 2>/dev/null || true
fi
if [ "$JUNTO" = 1 ]; then
  outras=$(pgrep -f 'vite-node scripts/balance/' | wc -l || true)
  [ "$outras" -gt 0 ] && echo "Mantendo $outras processo(s) de outras rodadas (--junto)"
fi

pids=()
for ((i = 0; i < P; i++)); do
  f=$((FIRST + N * i))
  SIM_MISSIONS=1 SIM_TOWER=1 CALIB=0 npx vite-node scripts/balance/ladder.ts "$N" "$f" "$OUT/$PREFIX$i.json" > "$OUT/$PREFIX$i.out" 2>&1 &
  pids+=($!)
done
echo "Rodada \"$PREFIX\": $P processo(s) com $N jogador(es) cada..."
wait "${pids[@]}"
npx vite-node scripts/balance/ladderSummary.ts "$OUT" "$PREFIX" "$P"
