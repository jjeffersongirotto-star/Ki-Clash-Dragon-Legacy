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
- **Modelos 3D na arena** (pedido do jogador, 03/12/2026): **fazer só depois que a jogabilidade estiver finalizada e rodando certinho.** A ideia é que, quando a carta entra na arena, apareça o modelo 3D do personagem andando e atacando.
  - **Jeito técnico:** uma camada 3D com Three.js por cima da grade da arena (`src/ui/battleView.ts`), com 1 arquivo `.glb` leve (low poly) por personagem. O ataque pode ser feito no código: avançar, brilhar e tremer.
  - **Plano:**
    1. Primeiro, um teste com um boneco provisório e uma opção "Arena 3D" nas Configurações, desligada por padrão, para medir no celular se roda leve com 10 ou mais bonecos.
    2. Depois, 1 a 3 personagens de verdade, gerados no Hunyuan3D ou no Tripo, com esqueleto e animações no Mixamo. Eu não gero os modelos: o jogador gera e manda os `.glb`.
    3. Se ficar pesado: usar os recortes animados em 2D. Existem 80 recortes, e faltam 41 dos 121 personagens.
  - **Custo e tamanho:**
    - Um modelo por personagem, não um por cor: a cor da raridade aparece por brilho, aura e contorno.
    - São 121 personagens, de 0,5 a 1,5 MB cada, o que soma 60 a 180 MB. Melhor baixar os modelos quando forem usados, em vez de colocar todos no APK.
  - **Licenças:** o Tripo grátis é só para uso não comercial. Antes de usar o Hunyuan3D, ler a licença da Tencent. O Mixamo é grátis e permite uso comercial.
  - O resumo completo da pesquisa (ferramentas, preços e fontes) foi enviado pelo jogador em 03/12/2026, no arquivo "Ki-Clash: modelos 3D na arena".
- **Balanceamento v3 das 120 cartas** (combinado em 04/12/2026): as diretrizes estão em [docs/balanceamento-v3.md](docs/balanceamento-v3.md). Os grupos (raças) ainda vão ser debatidos.

## ❓ Para decidir
- **Quem não faz as Missões diárias nem a Torre trava bem mais** (v0.72.0). A dificuldade foi recalibrada contando com elas. Sem elas, no simulador, a vitória ao chegar cai para 7 a 15% no fim do Fácil, e zerar o Difícil leva cerca de 430 dias, contra cerca de 114 dias para quem faz.
  - **Opção:** baixar um pouco os prêmios das missões e da Torre e deixar as fases um pouco mais leves, para aproximar os dois jogadores.
  - O **Ouro** é o recurso que mais pesa: com metade do Ouro o jogador trava quase sempre por falta de recurso; com o dobro, zera em cerca de 59 dias.

## 💡 Ideias anotadas (ainda sem data)
- **Tipo do personagem com função — bônus de equipe:** ter 3 ou mais personagens do mesmo tipo (Humano, Extraterrestre, Monstro, Mago Arcano, Androide, Necromante) no baralho dá um bônus pequeno a eles (ex.: 3 Androides = +5% de vida para os Androides). Hoje o tipo é só visual e filtro da Coleção.
- **Tipo do personagem nos objetivos:** objetivos de estrela ou missões ligados ao tipo (ex.: "vencer com 3 Humanos no baralho").
