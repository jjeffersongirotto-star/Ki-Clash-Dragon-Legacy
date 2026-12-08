# Balanceamento v4 — ataque e vida variados (v0.76.0)

Pedido do jogador: as cartas estavam muito repetidas (até 18 cartas com o mesmo ataque/vida na mesma raridade). Comparado com o jogo de referência (85 personagens, 254 cartas lidas), onde quase nenhuma combinação se repete.

Regras:
- No máximo 4 cartas com o mesmo ataque/vida em cada raridade.
- A força total (ataque × 2 + vida) de cada carta fica igual ou sobe; piso por raridade (Comum 6, Incomum 7, Raro 9, Épico 11, Lendário 13, Mítico 16; 1 a menos com habilidade épica).
- Quem ataca de longe (alcance 4): ataque alto e vida baixa (1 a 3). Suporte de cura: 1 de ataque no começo, 2 do Raro em diante, até 3 no Lendário/Mítico. Outros suportes: mais fortes. Alcance 2: mais ataque.
- Tanque: pouco ataque e muita vida. DPS e assassino: mais ataque. Nunca 0 de ataque; ataque e vida nunca caem ao subir de raridade.

Legenda: C Comum · I Incomum · R Raro · É Épico · L Lendário · M Mítico (ataque/vida). Alcance 1 = corpo a corpo, 2 = perto, 4 = longe.

## 🌍 Humanos

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Hana Pena-Veloz | Arqueiro · 4 | C 1/2 · I 2/3 · R 2/4 | C 2/2 · I 3/2 · R 4/2 |
| Ren Presa-Oculta | DPS · 2 | C 2/3 · I 2/4 · R 3/5 · É 3/7 | C 3/2 · I 3/3 · R 4/4 · É 5/4 |
| Riku Vendaval | DPS · 1 | C 2/4 · I 2/5 · R 3/6 · É 3/8 | C 3/2 · I 4/2 · R 4/4 · É 4/6 |
| Shin Passo-Fantasma | Assassino · 1 | C 2/2 · I 3/3 · R 3/4 · É 4/5 | C 2/3 · I 4/3 · R 5/3 · É 5/4 |
| Taro Escudo-de-Bambu | Tanque · 1 | C 1/6 · I 1/8 · R 2/10 | C 1/7 · I 1/9 · R 1/13 |
| Akemi Lança-Dupla | DPS · 1 | I 2/4 · R 3/5 · É 3/7 | I 2/5 · R 4/5 · É 4/6 |
| Rin Flecha-do-Amanhecer | Arqueiro · 4 | I 2/3 · R 2/4 · É 3/5 | I 3/2 · R 4/2 · É 5/2 |
| Yuna Mão-Curadora | Suporte · 4 | I 1/3 · R 1/4 · É 1/5 | I 1/5 · R 2/5 · É 2/6 |
| Emi Brisa-Arcana | Mago · 4 | R 2/4 · É 3/5 · L 3/6 | R 3/2 · É 4/2 · L 5/2 |
| Goro Martelo-Solar | Tanque · 1 | R 1/10 · É 2/13 · L 3/17 | R 1/10 · É 1/15 · L 2/19 |
| Masao Leque-Cortante | DPS · 2 | R 2/6 · É 3/8 · L 4/10 | R 2/6 · É 5/6 · L 6/6 |
| Kaori Vendaval-Sagrado | Suporte · 1 | É 1/7 · L 2/9 · M 2/11 | É 2/8 · L 2/9 · M 2/12 |
| Ryuji Punho-de-Tempestade | DPS · 2 | É 4/8 · L 5/10 · M 6/12 | É 6/4 · L 7/6 · M 8/8 |
| Sayuri Agulha-Venenosa | Mago · 4 | É 3/4 · L 4/5 · M 5/6 | É 4/2 · L 5/2 · M 6/3 |
| Tetsuo Muralha-Viva | Tanque · 1 | É 2/14 · L 3/18 · M 3/22 | É 1/15 · L 2/19 · M 2/24 |
| Aya Vontade-Inquebrável | DPS · 1 | L 5/10 · M 6/12 | L 7/6 · M 8/8 |
| Daisuke Arco-de-Ferro | Assassino · 1 | L 5/7 · M 6/9 | L 7/3 · M 8/5 |
| Kaito Selo-do-Vazio | DPS · 1 | L 4/9 · M 5/11 | L 4/9 · M 5/11 |
| Kenji Punho-Espelhado | Tanque · 1 | L 2/17 · M 3/20 | L 1/19 · M 2/22 |
| Mestre Hayato Céu-Partido | DPS · 2 | L 4/9 · M 5/11 | L 6/5 · M 7/7 |

## 🪐 Extraterrestres

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Nara Lâmina-Lunar | DPS · 1 | C 2/4 · I 2/5 · R 3/6 | C 2/4 · I 3/4 · R 4/5 |
| Pip Faísca-Lunar | Suporte · 4 | C 1/2 · I 1/3 · R 1/4 | C 1/3 · I 2/4 · R 3/4 |
| Quorr Casco-Estelar | Tanque · 1 | C 1/7 · I 1/9 · R 2/11 · É 2/13 | C 1/8 · I 1/10 · R 1/14 · É 1/16 |
| Suri Maré-Gélida | Mago · 4 | C 1/2 · I 2/3 · R 2/4 | C 2/2 · I 3/2 · R 4/2 |
| Aiko Flecha-Celeste | Arqueiro · 4 | I 2/3 · R 2/4 · É 3/4 | I 3/1 · R 4/2 · É 5/2 |
| Orun Arpão-Gélido | Arqueiro · 4 | I 1/3 · R 2/4 · É 3/5 | I 2/2 · R 3/2 · É 4/5 |
| Thessa Espiral-Prateada | DPS · 1 | I 2/4 · R 3/5 · É 3/6 | I 1/6 · R 4/6 · É 4/7 |
| Velka Garra-de-Cometa | DPS · 2 | I 2/4 · R 3/5 · É 3/7 | I 3/2 · R 4/3 · É 5/3 |
| Zynna Portal-Errante | Assassino · 1 | I 3/3 · R 3/4 · É 4/5 | I 3/4 · R 3/5 · É 5/5 |
| Brakk Couraça-de-Meteoro | Tanque · 1 | R 1/11 · É 2/14 · L 3/18 | R 1/12 · É 1/17 · L 2/21 |
| Kryx Lâmina-Nebulosa | DPS · 2 | R 2/6 · É 3/8 · L 4/10 | R 2/7 · É 5/7 · L 6/7 |
| Morv Coração-de-Gelo | Mago · 4 | R 2/4 · É 3/5 · L 3/6 | R 4/1 · É 5/2 · L 5/4 |
| Ilun Olho-Cósmico | Mago · 4 | É 3/4 · L 3/5 · M 4/6 | É 3/4 · L 4/5 · M 6/5 |
| Nhyra Fantasma-Estelar | Assassino · 1 | É 4/6 · L 5/8 · M 6/10 | É 6/3 · L 6/6 · M 7/8 |
| Sylith Tecelã-de-Luz | Suporte · 1 | É 1/7 · L 1/9 · M 2/11 | É 2/7 · L 2/9 · M 3/10 |
| Aurel Farol-Celeste | Suporte · 4 | L 1/5 · M 2/6 | L 4/3 · M 5/5 |
| Gorm Titã-Orbital | Tanque · 1 | L 3/18 · M 3/21 | L 2/20 · M 2/23 |
| Lunaris Arqueira-do-Vácuo | Arqueiro · 4 | L 3/5 · M 4/6 | L 5/2 · M 7/3 |
| Vexar Rei-das-Marés | DPS · 1 | L 4/9 · M 5/11 | L 5/7 · M 6/9 |
| Zarek do Eclipse | DPS · 4 | L 2/5 · M 3/6 | L 4/3 · M 5/5 |

## 🤖 Androides

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Bolt-12 Rebite-Veloz | DPS · 2 | C 2/3 · I 2/4 · R 3/5 · É 3/7 | C 2/3 · I 3/3 · R 4/3 · É 5/3 |
| Jin Arco-Trovão | Arqueiro · 4 | C 1/2 · I 1/3 · R 2/4 · É 2/5 | C 1/3 · I 1/6 · R 3/6 · É 3/7 |
| Medi-3 Faísca-Azul | Suporte · 4 | C 1/2 · I 1/3 · R 1/4 · É 1/5 | C 1/3 · I 1/5 · R 2/5 · É 2/7 |
| Toru Sombra-Reversa | Tanque · 1 | C 1/6 · I 1/8 · R 2/10 · É 2/12 | C 1/7 · I 1/9 · R 1/13 · É 1/15 |
| Bastion-2 Placa-Pesada | Tanque · 1 | I 1/9 · R 1/11 · É 2/14 | I 1/9 · R 1/11 · É 1/16 |
| Cryo-6 Bobina-Gélida | Mago · 4 | I 1/3 · R 2/4 · É 3/5 | I 2/2 · R 2/4 · É 4/4 |
| Kraz-9 Serra-Dupla | DPS · 1 | I 2/4 · R 3/5 · É 3/7 | I 3/4 · R 3/6 · É 4/6 |
| Vex-4 Caçador-Furtivo | Assassino · 1 | I 3/3 · R 3/4 · É 4/5 | I 4/2 · R 4/3 · É 6/3 |
| Echo-5 Mira-Laser | Arqueiro · 4 | R 2/4 · É 3/5 · L 3/6 | R 4/1 · É 4/2 · L 5/4 |
| Nyx-07 | Suporte · 4 | R 1/3 · É 1/4 · L 1/5 | R 3/2 · É 3/4 · L 4/5 |
| Phase-3 Salto-Quântico | Assassino · 1 | R 3/4 · É 4/6 · L 5/8 | R 2/6 · É 5/6 · L 7/6 |
| Spike-11 Punho-Pistão | DPS · 2 | R 3/5 · É 3/7 · L 4/9 | R 4/3 · É 5/3 · L 6/5 |
| Halo-8 Reparadora | Suporte · 4 | É 1/4 · L 1/5 · M 2/6 | É 2/7 · L 2/9 · M 3/10 |
| Pulse-7 Tempestade-Elétrica | Mago · 4 | É 3/4 · L 3/5 · M 4/6 | É 3/4 · L 4/4 · M 5/5 |
| Sentinel-0 Guardião-Prime | Tanque · 1 | É 2/15 · L 3/18 · M 3/21 | É 1/18 · L 2/21 · M 2/24 |
| Aegis-Ω Protocolo-Final | Tanque · 1 | L 2/16 · M 3/19 | L 1/18 · M 2/21 |
| Mímesis Copiadora | DPS · 1 | L 4/8 · M 5/10 | L 5/6 · M 6/8 |
| Omega-9 Domínio | Mago · 4 | L 2/5 · M 3/6 | L 4/4 · M 6/5 |
| Razor-V Lâmina-Fantasma | DPS · 1 | L 3/9 · M 4/11 | L 4/7 · M 5/9 |
| Titan-X Núcleo-de-Aço | Tanque · 1 | L 3/18 · M 3/22 | L 2/19 · M 2/24 |

## 🔮 Magos Arcanos

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Bram Guardião-do-Tomo | Tanque · 1 | C 1/7 · I 1/9 · R 2/11 · É 2/13 | C 1/8 · I 1/10 · R 1/14 · É 1/16 |
| Fen Aprendiz-das-Brasas | Mago · 4 | C 1/2 · I 1/3 · R 2/3 · É 2/4 | C 1/4 · I 2/4 · R 3/4 · É 3/6 |
| Sora Brisa-Serena | Suporte · 4 | C 1/2 · I 1/3 · R 1/4 | C 1/3 · I 1/6 · R 2/6 |
| Dorian Pena-Encantada | Suporte · 4 | I 1/3 · R 1/4 · É 2/5 | I 2/2 · R 2/4 · É 3/5 |
| Isel Bruma-Cortante | DPS · 1 | I 2/4 · R 3/5 · É 3/7 | I 2/5 · R 4/5 · É 5/5 |
| Lyra Olho-de-Falcão | Mago · 4 | I 1/3 · R 2/4 · É 3/4 | I 2/2 · R 3/2 · É 3/4 |
| Mei Lótus-Celeste | Suporte · 4 | I 1/3 · R 1/4 · É 1/5 | I 1/4 · R 2/6 · É 2/8 |
| Celina Geada-Eterna | Mago · 4 | R 2/3 · É 2/4 · L 3/5 | R 4/1 · É 4/2 · L 5/4 |
| Nalia Arco-Rúnico | Arqueiro · 4 | R 2/4 · É 3/5 · L 3/6 | R 2/4 · É 4/4 · L 5/4 |
| Varo Golem-de-Cristal | Tanque · 1 | R 1/10 · É 2/13 · L 3/17 | R 1/11 · É 1/15 · L 2/19 |
| Kaela Lâmina-Espectral | Assassino · 1 | É 4/6 · L 5/8 · M 6/10 | É 6/3 · L 6/6 · M 7/8 |
| Odo Sombra-de-Papel | Suporte · 4 | É 1/4 · L 1/5 · M 2/6 | É 3/6 · L 4/6 · M 6/6 |
| Selene Lua-Arcana | Mago · 4 | É 3/4 · L 3/5 · M 4/6 | É 4/3 · L 4/5 · M 6/5 |
| Aethra Tecelã-do-Trovão | Mago · 4 | L 2/5 · M 3/6 | L 4/4 · M 6/4 |
| Corvin Lâmina-das-Runas | DPS · 2 | L 5/10 · M 6/12 | L 6/8 · M 8/8 |
| Eldrin Arquimago-Solar | Mago · 4 | L 3/5 · M 4/6 | L 6/1 · M 6/4 |
| Kael Chama-Rubra | DPS · 4 | L 3/5 · M 4/6 | L 5/2 · M 6/3 |
| Morgause Espelho-Duplo | Mago · 4 | L 3/5 · M 4/6 | L 4/4 · M 5/6 |
| Tiberius Runa-Viva | Suporte · 4 | L 1/5 · M 2/6 | L 2/9 · M 3/10 |
| Vesna Senhora-do-Inverno | Arqueiro · 4 | L 3/5 · M 4/6 | L 4/5 · M 6/5 |

## 👹 Monstros

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Daichi Punho-de-Rocha | Tanque · 1 | C 1/7 · I 1/9 · R 2/11 | C 1/8 · I 1/10 · R 1/14 |
| Grub Presa-Lamacenta | DPS · 2 | C 2/3 · I 2/4 · R 2/6 · É 3/7 | C 2/3 · I 3/3 · R 3/6 · É 5/6 |
| Kuro Garra-Noturna | Assassino · 1 | C 2/2 · I 3/3 · R 3/4 · É 4/5 | C 2/2 · I 3/4 · R 3/5 · É 4/7 |
| Ysmera Serpente-Abissal | Suporte · 4 | C 1/2 · I 1/3 · R 1/4 · É 2/5 | C 1/4 · I 1/5 · R 2/5 · É 3/5 |
| Bufo Sapo-Ácido | Mago · 4 | I 1/3 · R 2/4 · É 3/5 | I 2/3 · R 3/3 · É 4/4 |
| Ghul Devora-Ossos | DPS · 1 | I 2/4 · R 3/5 · É 3/7 | I 2/5 · R 4/5 · É 4/6 |
| Gorath Muralha-de-Ferro | Tanque · 1 | I 1/8 · R 2/10 · É 2/13 | I 1/9 · R 1/13 · É 1/17 |
| Tobi Tambor-de-Guerra | Suporte · 1 | I 1/4 · R 1/5 · É 2/7 | I 1/5 · R 2/7 · É 2/8 |
| Fenra Loba-Uivante | Suporte · 1 | R 1/5 · É 1/7 · L 2/9 | R 2/5 · É 2/7 · L 3/7 |
| Mag'ra Colosso-de-Lava | Tanque · 1 | R 1/11 · É 2/14 · L 3/18 | R 1/11 · É 2/14 · L 2/20 |
| Rhazor Rei-das-Feras | DPS · 2 | R 2/6 · É 3/8 · L 4/10 | R 3/5 · É 5/5 · L 6/6 |
| Spindra Aranha-Tecelã | Arqueiro · 4 | R 2/4 · É 3/5 · L 3/6 | R 4/1 · É 5/2 · L 5/3 |
| Borgo Tronco-Antigo | Tanque · 1 | É 2/15 · L 3/19 · M 3/22 | É 1/17 · L 2/22 · M 2/24 |
| Krag Javali-de-Guerra | DPS · 1 | É 4/8 · L 5/10 · M 6/12 | É 5/7 · L 6/9 · M 7/11 |
| Skarr Escorpião-de-Areia | Assassino · 1 | É 4/6 · L 5/8 · M 6/10 | É 5/4 · L 7/4 · M 8/6 |
| Grendar Pai-da-Ninhada | Tanque · 1 | L 3/19 · M 4/23 | L 2/21 · M 3/25 |
| Kolossus Couraça-Viva | Tanque · 1 | L 3/18 · M 3/21 | L 2/20 · M 2/23 |
| Oculus Olho-Medonho | Mago · 4 | L 2/5 · M 3/6 | L 5/3 · M 6/4 |
| Trokk Chifre-Partido | DPS · 1 | L 4/9 · M 5/11 | L 5/7 · M 6/9 |
| Vharga Ceifadora-Voraz | DPS · 2 | L 4/9 · M 5/11 | L 6/5 · M 7/7 |

## ☠️ Necromantes

| Carta | Função · alcance | Antes (v0.75) | Agora (v0.76) |
|---|---|---|---|
| Grav Coveiro-Robusto | Tanque · 1 | C 1/7 · I 1/9 · R 2/11 · É 2/13 | C 1/8 · I 1/10 · R 1/14 · É 1/16 |
| Mira Sussurro-Frio | Suporte · 4 | C 1/2 · I 1/3 · R 1/4 · É 1/5 | C 1/4 · I 2/4 · R 3/4 · É 3/5 |
| Ossian Esqueleto-Lanceiro | DPS · 2 | C 2/3 · I 2/4 · R 3/5 · É 3/7 | C 3/2 · I 3/3 · R 4/4 · É 5/4 |
| Wex Bruxo-do-Pântano | Mago · 4 | C 1/2 · I 1/3 · R 2/4 · É 3/4 | C 1/4 · I 2/4 · R 3/4 · É 3/5 |
| Cador Arqueiro-Ossudo | Arqueiro · 4 | I 2/3 · R 2/4 · É 3/4 | I 2/3 · R 3/3 · É 4/3 |
| Drakon Lorde-dos-Ossos | DPS · 2 | I 2/4 · R 2/6 · É 3/7 | I 2/6 · R 3/6 · É 5/6 |
| Lamenta Viúva-Vingativa | Mago · 4 | I 1/3 · R 2/4 · É 2/5 | I 2/3 · R 3/3 · É 4/3 |
| Lethe Sombra-Rastejante | Arqueiro · 4 | I 1/3 · R 2/4 · É 3/5 | I 2/3 · R 3/3 · É 4/4 |
| Yume Caçadora | Assassino · 1 | I 3/3 · R 3/4 · É 4/5 | I 2/5 · R 3/5 · É 5/5 |
| Elegia Arauta-do-Retorno | Suporte · 4 | R 1/3 · É 1/4 · L 1/5 | R 2/4 · É 2/6 · L 3/6 |
| Morrigan Lâmina-Cinzenta | DPS · 1 | R 3/5 · É 4/7 · L 4/9 | R 4/4 · É 5/7 · L 5/8 |
| Nocturna Bruxa-Pestilenta | Mago · 4 | É 3/4 · L 3/5 · M 4/6 | É 4/3 · L 5/3 · M 6/4 |
| Sabbath Ceifador-Pálido | Assassino · 1 | É 4/6 · L 5/8 · M 6/10 | É 5/3 · L 6/5 · M 7/8 |
| Thane Cavaleiro-Caído | Tanque · 1 | É 2/15 · L 3/19 · M 3/23 | É 1/17 · L 2/21 · M 2/25 |
| Brunna Carniçal-Faminta | DPS · 1 | L 4/9 · M 5/11 | L 5/7 · M 6/9 |
| Ghor Abominação-Costurada | Tanque · 1 | L 3/18 · M 3/21 | L 2/20 · M 2/23 |
| Ivra Fiandeira-de-Almas | Suporte · 4 | L 1/5 · M 2/6 | L 3/7 · M 3/10 |
| Pira Vela-Fúnebre | Mago · 4 | L 3/5 · M 4/6 | L 5/3 · M 7/3 |
| Sanguis Sede-Eterna | DPS · 1 | L 5/10 · M 6/12 | L 5/10 · M 7/10 |
| Vorax | Tanque · 1 | L 2/18 · M 3/21 | L 1/20 · M 2/23 |
