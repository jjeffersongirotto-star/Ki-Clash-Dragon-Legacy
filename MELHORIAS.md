# Melhorias futuras do Ki-Clash: Dragon Legacy

> Só o que **ainda não foi feito**. Quando um item entra no jogo, ele sai daqui e vai para o [CHANGELOG.md](CHANGELOG.md) (e as regras para o [REGRAS.md](REGRAS.md)).
> Novos itens só entram aqui quando o jogador pedir.

## 🕓 Para depois (decidido)
- **Novas fases e novas cartas:** serão criadas no futuro. Os banners (`BANNERS` em `src/core/banner.ts`) já estão prontos para receber cartas novas.
- **Progressão e dificuldades:** o Normal (+1 degrau) e o Difícil (+2 degraus) ficam como estão. Depois que todas as fases existirem, refazer a progressão completa.
- **Arte própria do Comandante de cada fase:** hoje cada fase usa a arte de um personagem do baralho dela (minotauro só na fase 10).
- **Modo online:** a conferência das partidas já existe (`verifyMatch`); faltam o servidor e as contas online.

- **Locais do hub em breve (🔒):** Invasão de Chefe, Arena, Masmorra em Dupla, Santuário dos 7 Diamantes, Praça de Eventos e Mina de Cristais — hoje só abrem "Em breve".
- **Arte do hub:** Aventura, Coleção & Baralho, Torre e Invasão de Chefe ainda usam a arte do 1º pacote; caminhante, dragão, faíscas de ki e quadros de animação dos prédios ainda não estão no jogo.

## ❓ Para decidir
- **Quem não faz as Missões diárias nem a Torre trava bem mais** (v0.72.0). A dificuldade foi recalibrada contando com elas. Sem elas, no simulador, a vitória ao chegar cai para 7 a 15% no fim do Fácil, e zerar o Difícil leva cerca de 430 dias, contra cerca de 114 dias para quem faz.
  - **Opção:** baixar um pouco os prêmios das missões e da Torre e deixar as fases um pouco mais leves, para aproximar os dois jogadores.
  - O **Ouro** é o recurso que mais pesa: com metade do Ouro o jogador trava quase sempre por falta de recurso; com o dobro, zera em cerca de 59 dias.

- **Pressão no Comandante forte demais para uma carta comum** (pedido do jogador, 02/12/2026): hoje só a **Lamenta Viúva-Vingativa** (Necromante, Incomum a Épico) tem. Ela causa 1 a 2 de dano direto no Comandante inimigo todo turno, ignorando resistência, e aparece cedo e em muitos baralhos rivais. A ideia é ela virar habilidade rara, como o Contra-ataque Crescente (estilo Goten) e a Prole Sombria do Vorax (estilo Cell): **só em 1 carta Lendária, ou em poucas**.
  - **Proposta do jogador (03/12/2026):** uma carta **Lendária/Mítica nova** com 3 habilidades:
    - **Pressão no Comandante:** dano direto no Comandante inimigo todo turno.
    - **Veneno de 1 rodada:** quem ela ataca perde 2 de vida no começo da rodada seguinte dele, antes de atacar. Dura 1 rodada; para envenenar de novo, ela precisa atacar de novo.
    - **Aura de −1 de vida:** ao entrar em campo, todos os inimigos perdem 1 de vida atual. **Pode matar** quem fica com 0. Não afeta o Comandante.
      - Enquanto ela está em campo, a vida máxima deles também fica 1 menor, para que a cura não devolva esse ponto.
      - Quando ela sai de campo, os inimigos vivos recuperam o 1 de vida (atual e máxima).
  - Números fracos para compensar: **2|5 no Lendário e 3|6 no Mítico**.
  - A Lamenta perde a Pressão e ganha a **Vingança** (+1 de ataque a cada aliado derrotado).
  - Falta fechar: o ataque mostrado (hoje o jogo mostra em dobro), o efeito da aura, a espera, o nome e a arte.

## 💡 Ideias anotadas (ainda sem data)
- **Tipo do personagem com função — bônus de equipe:** ter 3 ou mais personagens do mesmo tipo (Humano, Extraterrestre, Monstro, Mago Arcano, Androide, Necromante) no baralho dá um bônus pequeno a eles (ex.: 3 Androides = +5% de vida para os Androides). Hoje o tipo é só visual e filtro da Coleção.
- **Tipo do personagem nos objetivos:** objetivos de estrela ou missões ligados ao tipo (ex.: "vencer com 3 Humanos no baralho").
