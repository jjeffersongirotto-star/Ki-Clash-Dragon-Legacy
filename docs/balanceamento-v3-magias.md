# Balanceamento v3: cartas mágicas (combinado com o jogador em 04/12/2026)

> **Implementado na v0.75.0.** O feitiço evolui juntando cópias: Incomum com 1 a 3, **Raro com 4** e **Épico com 7**.

## Regras
* Toda mágica começa **Incomum**, evolui para **Raro** e termina no **Épico**.
* Quem pode lançar continua sendo definido pelo **papel** (tanque, lutador, assassino, arqueiro, mago, suporte).
* Números concretos (sem porcentagem do ataque de quem lança).
* **Raça favorita:** se quem lança for de uma raça favorita da mágica, o efeito ganha o bônus.
  Algumas mágicas têm duas raças favoritas (as duas ganham o mesmo bônus).
* **Mágicas de raça:** só podem ser lançadas com uma carta daquela raça em campo (qualquer papel).
* Cada raça fica com 4 mágicas favoritas ou exclusivas.

## Mágicas gerais (valores Incomum · Raro · Épico)

| Mágica | Raça(s) favorita(s) | Efeito normal | Bônus da raça favorita |
|---|---|---|---|
| Chuva de Flechas | Humano | 1 · 1 · 2 de dano em todos os inimigos | +1 de dano |
| Investida de Ki | Humano | 3 · 4 · 5 de dano e empurra 1 casa | +1 de dano |
| Anjo da Guarda | Extraterrestre, Humano | quando o aliado cairia, fica com 1 de vida | fica com 3 de vida |
| Lâmina Giratória | Extraterrestre, Androide | 1 · 2 · 2 de dano na fileira | +1 de dano |
| Raio Paralisante | Extraterrestre, Mago | 1 · 2 · 2 de dano e atordoa | atordoa por 2 rodadas |
| Muralha | Androide | escudo de 3 · 4 · 5 por 2 rodadas | +2 de escudo |
| Cura em Massa | Androide | cura 2 · 3 · 4 na fileira | +1 de cura |
| Flecha Envenenada | Mago, Necromante | 1 de dano e veneno de 1 · 1 · 2 por rodada (3 rodadas) | veneno +1 |
| Bola de Fogo | Mago | 3 · 4 · 4 de dano e queimadura de 1 (2 rodadas) | queimadura de 2 |
| Tremor | Monstro | 1 · 2 · 2 de dano, atordoa e empurra | +1 de dano |
| Explosão de Ki | Monstro | +1 · +2 · +2 de ataque para todos os aliados e queimadura de 1 por rodada (3 rodadas) | Monstros não sofrem a queimadura |
| Veneno Mortal | Necromante, Monstro | veneno de 1 · 2 · 2 por rodada (3 rodadas), ignora resistência | +1 por rodada |
| Golpe nas Sombras | Necromante | 3 · 4 · 5 de dano, ignora resistência | +1 de dano |
| Chamado da Necropolis | Necromante | traz de volta a última carta derrotada; ela espera 2 rodadas na mão | lançado por um Necromante, a carta volta pronta para jogar |

## Mágicas de raça (só com uma carta da raça em campo)

| Mágica | Raça | Incomum | Raro | Épico |
|---|---|---|---|---|
| Grito de Guerra | Humano | Humanos em campo +1 de ataque por 2 rodadas | +1 | +2 |
| Teleporte | Extraterrestre | move um aliado para qualquer casa livre | e ele cura 2 | e ele cura 3 |
| Reinicialização | Androide | um Androide cura 3 e perde veneno, queimadura e atordoamento | cura 4 | cura 6 |
| Fluxo de Mana | Mago | 1 carta da mão espera 1 rodada a menos | 2 cartas | toda a mão |
| Frenesi | Monstro | um Monstro +1 de ataque por 2 rodadas e cura 1 a cada acerto | +2 de ataque | +2 de ataque, cura 2 |

## Contagem por raça
* Humano: Chuva de Flechas, Investida de Ki, Anjo da Guarda, Grito de Guerra
* Extraterrestre: Anjo da Guarda, Lâmina Giratória, Raio Paralisante, Teleporte
* Androide: Lâmina Giratória, Muralha, Cura em Massa, Reinicialização
* Mago: Raio Paralisante, Flecha Envenenada, Bola de Fogo, Fluxo de Mana
* Monstro: Tremor, Explosão de Ki, Veneno Mortal, Frenesi
* Necromante: Flecha Envenenada, Veneno Mortal, Golpe nas Sombras, Chamado da Necropolis

Custos (rodadas de espera) e números serão conferidos no simulador.
