// As fases da "Corrida no pasto" (o jogo lê tudo daqui: para fazer uma fase nova, é só pôr mais uma).
// Cada fase tem uma palavra para juntar, um cenário (cores e enfeites) e o que vem pelo caminho.
// E cada fase tem 3 níveis: a mesma palavra e o mesmo cenário, mas a vaca corre mais (NIVEIS_CORRIDA)
// e os obstáculos são outros.
// Tudo é medido em "unidades" a partir de onde o bicho começa (x = 0). Dicas para montar:
// - segurando CORRER até o máximo, um pulo anda ~310, ~370 e ~430 unidades (níveis 1, 2 e 3): deixar
//   pelo menos 500, 600 e 700 entre os obstáculos. Depois de uma flor pula-pula, 600, 700 e 800;
// - letra com y 85 ela pega andando (deixar 320 longe dos obstáculos); com y 230, em cima de um
//   obstáculo, só pulando;
// - letra com y 330, um pouquinho depois de uma flor pula-pula, ela pega voando;
// - paredão (`degraus`) com pelo menos 260 de altura (menos que isso ela passa pulando, sem escalar),
//   350 depois de um obstáculo e 600 antes do próximo. Letra no paredão: x 70 antes dele e y entre
//   230 e a altura dele. O y é sempre contado do chão onde a coisa está.

// O que muda de um nível para o outro. `vista`: a câmera se afasta um pouco, para ela ver o
// obstáculo chegando com tempo de pular mesmo correndo mais
export const NIVEIS_CORRIDA = [
  { nome: "devagar", rapidez: 1, vista: 1, bpm: 0 },
  { nome: "rápido", rapidez: 1.2, vista: 1.08, bpm: 8 },
  { nome: "muito rápido", rapidez: 1.4, vista: 1.16, bpm: 16 },
];

/**
 * @typedef {Object} FaseCorrida
 * @property {string} id
 * @property {string} nome             só para leitor de tela (a criança ainda não lê)
 * @property {string} figura           emoji do cartão e da festa ("" = usa o desenho do bicho)
 * @property {string} [figuraDaPalavra] emoji da festa, quando não é o mesmo do cartão
 * @property {string | null} palavra   em maiúsculas (null = a palavra do bicho)
 * @property {string[] | null} silabas a palavra separada em sílabas (null = as do bicho)
 * @property {string | null} fala      a palavra falada na festa, igual à chave da gravação (null = a do bicho)
 * @property {Cenario} cenario
 * @property {Percurso[]} niveis       um para cada NIVEIS_CORRIDA
 */

/**
 * @typedef {Object} Percurso
 * @property {[string, number][]} obstaculos  [tipo, x] (os tipos estão em OBSTACULOS, em pasto.js)
 * @property {[number, number][]} [degraus]  [x, altura] dos paredões para escalar (a bandeira fica lá em cima)
 * @property {number[]} pulapulas      x das flores pula-pula
 * @property {[number, number][]} letras      [x, y] de cada letra da palavra, em ordem
 * @property {[number, number][]} [maisLetras]  lugares a mais, para quando a palavra é a do bicho e tem mais
 *                                     letras que VACA (PORCO usa o primeiro; CAVALO, os dois)
 * @property {number} bandeira         x do mastro
 */

/**
 * @typedef {Object} Cenario
 * @property {[string, string]} ceu     cor de cima e cor do horizonte
 * @property {"sol" | "poente" | "lua"} astro
 * @property {string} nuvem
 * @property {[string, string]} morros  o de longe e o de perto
 * @property {[string, string]} grama   a faixa e o brilho de cima
 * @property {[string, string]} terra   em cima e embaixo
 * @property {string} pedrinha
 * @property {string} sombra            véu por cima do fundo, para escurecer a noite ("" = nenhum)
 * @property {string[]} enfeites        "flores", "borboletas", "trigo", "estrelas", "vagalumes", "montanhas", "neve"
 */

/** @type {FaseCorrida[]} */
export const FASES_CORRIDA = [
  {
    id: "pasto",
    nome: "Pasto",
    figura: "",
    palavra: null,
    silabas: null,
    fala: null,
    cenario: {
      ceu: ["#7fcfff", "#e3f6ff"],
      astro: "sol",
      nuvem: "rgba(255, 255, 255, 0.95)",
      morros: ["#bfe3a8", "#94d07a"],
      grama: ["#7cb342", "#9ccc65"],
      terra: ["#c79a68", "#9c714a"],
      pedrinha: "rgba(110, 76, 48, 0.35)",
      sombra: "",
      enfeites: [],
    },
    niveis: [
      {
        obstaculos: [["fardo", 1170], ["poca", 2050], ["cerca", 2930], ["fardo", 3810], ["fardo", 4470]],
        pulapulas: [],
        letras: [[750, 85], [2050, 230], [2510, 85], [3810, 230]],
        maisLetras: [[3370, 85], [1610, 85]],
        bandeira: 4970,
      },
      {
        obstaculos: [["pedra", 1250], ["balde", 1950], ["carrinho", 2700], ["poca", 3450], ["fardo", 4200], ["cerca", 4950], ["balde", 5650]],
        pulapulas: [],
        letras: [[760, 85], [1950, 230], [3080, 85], [4200, 230]],
        maisLetras: [[5300, 85], [2325, 85]],
        bandeira: 6250,
      },
      {
        obstaculos: [["pilha", 1300], ["carrinho", 2150], ["poca", 2950], ["balde", 3750], ["cerca", 4650], ["pedra", 5450], ["pilha", 6250], ["fardo", 7100]],
        pulapulas: [],
        letras: [[780, 85], [2150, 230], [4200, 85], [6250, 230]],
        maisLetras: [[5050, 85], [3350, 85]],
        bandeira: 7750,
      },
    ],
  },
  {
    id: "flores",
    nome: "Campo florido",
    figura: "🌸",
    palavra: "FLOR",
    silabas: ["FLOR"],
    fala: "Flor!",
    cenario: {
      ceu: ["#8ecbff", "#ffe9f3"],
      astro: "sol",
      nuvem: "rgba(255, 246, 251, 0.95)",
      morros: ["#cdeab0", "#a5d977"],
      grama: ["#66bb6a", "#a5d6a7"],
      terra: ["#c99a72", "#9a6d50"],
      pedrinha: "rgba(110, 76, 48, 0.3)",
      sombra: "",
      enfeites: ["flores", "borboletas"],
    },
    niveis: [
      {
        obstaculos: [["tronco", 1200], ["poca", 2450], ["tronco", 3400], ["cerca", 4700]],
        pulapulas: [1800, 4000],
        letras: [[720, 85], [1920, 330], [2920, 85], [4120, 330]],
        bandeira: 5250,
      },
      {
        obstaculos: [["cogumelo", 1250], ["pedra", 2750], ["vaso", 3500], ["riacho", 5000], ["cogumelo", 5700]],
        pulapulas: [1900, 4150],
        letras: [[740, 85], [2030, 330], [3500, 230], [4280, 330]],
        bandeira: 6300,
      },
      {
        obstaculos: [["vaso", 1300], ["cogumelo", 3000], ["riacho", 3800], ["pedra", 5500], ["tronco", 6300], ["vaso", 7100]],
        pulapulas: [2050, 4550],
        letras: [[780, 85], [2190, 330], [4690, 330], [6300, 230]],
        bandeira: 7750,
      },
    ],
  },
  {
    id: "tarde",
    nome: "Fim de tarde",
    figura: "☀️",
    palavra: "SOL",
    silabas: ["SOL"],
    fala: "Sol!",
    cenario: {
      ceu: ["#ff9a6b", "#ffe9b0"],
      astro: "poente",
      nuvem: "rgba(255, 226, 205, 0.9)",
      morros: ["#e8b36c", "#d99a4e"],
      grama: ["#c0a13a", "#e6c65a"],
      terra: ["#b9805a", "#8a5a40"],
      pedrinha: "rgba(90, 52, 34, 0.35)",
      sombra: "",
      enfeites: ["trigo"],
    },
    niveis: [
      {
        obstaculos: [["abobora", 1200], ["rolo", 1900], ["riacho", 2700], ["abobora", 3500], ["rolo", 4350], ["riacho", 5050]],
        pulapulas: [],
        letras: [[720, 85], [1900, 230], [3930, 85]],
        bandeira: 5650,
      },
      {
        obstaculos: [["rolo", 1250], ["abobora", 1950], ["carrinho", 2700], ["riacho", 3450], ["pilha", 4250], ["rolo", 5000], ["abobora", 5700]],
        pulapulas: [],
        letras: [[740, 85], [2700, 230], [3850, 85]],
        bandeira: 6300,
      },
      {
        obstaculos: [["pilha", 1300], ["rolo", 2100], ["riacho", 2950], ["carrinho", 3750], ["abobora", 4550], ["rolo", 5400], ["pilha", 6250], ["riacho", 7050]],
        pulapulas: [],
        letras: [[780, 85], [2100, 230], [5400, 230]],
        bandeira: 7700,
      },
    ],
  },
  {
    id: "noite",
    nome: "Noite de lua",
    figura: "🌙",
    palavra: "LUA",
    silabas: ["LU", "A"],
    fala: "Lua!",
    cenario: {
      ceu: ["#0f1b4c", "#4a5aa8"],
      astro: "lua",
      nuvem: "rgba(150, 165, 220, 0.35)",
      morros: ["#33458a", "#26376f"],
      grama: ["#3f7d4e", "#5fa56b"],
      terra: ["#6b5468", "#453650"],
      pedrinha: "rgba(30, 22, 50, 0.4)",
      sombra: "rgba(16, 24, 84, 0.34)",
      enfeites: ["estrelas", "vagalumes"],
    },
    niveis: [
      {
        obstaculos: [["tronco", 1200], ["poca", 1850], ["abobora", 3150], ["rolo", 3850], ["cerca", 4600], ["riacho", 5300]],
        pulapulas: [2450],
        letras: [[720, 85], [2570, 330], [4600, 230]],
        bandeira: 5900,
      },
      {
        obstaculos: [["cogumelo", 1250], ["lampiao", 1950], ["pedra", 3450], ["rolo", 4200], ["riacho", 4950], ["lampiao", 5650]],
        pulapulas: [2600],
        letras: [[740, 85], [2730, 330], [4580, 85]],
        bandeira: 6250,
      },
      {
        obstaculos: [["lampiao", 1300], ["pilha", 2100], ["cogumelo", 3800], ["riacho", 4600], ["rolo", 6300], ["cerca", 7100]],
        pulapulas: [2850, 5350],
        letras: [[780, 85], [2990, 330], [5490, 330]],
        bandeira: 7750,
      },
    ],
  },
  {
    id: "montanha",
    nome: "Montanha de escalar",
    figura: "🏔️",
    figuraDaPalavra: "❄️",
    palavra: "NEVE",
    silabas: ["NE", "VE"],
    fala: "Neve!",
    cenario: {
      ceu: ["#64b5f0", "#e6f4ff"],
      astro: "sol",
      nuvem: "rgba(255, 255, 255, 0.95)",
      morros: ["#b4cfe2", "#8fbba6"],
      grama: ["#6aa84f", "#a0cf6b"],
      terra: ["#a3acc0", "#6d7892"],
      pedrinha: "rgba(50, 60, 90, 0.28)",
      sombra: "",
      enfeites: ["montanhas", "neve"],
    },
    niveis: [
      {
        degraus: [[1250, 260], [2600, 300], [4000, 340]],
        obstaculos: [["pedra", 1950], ["boneco", 3300]],
        pulapulas: [],
        letras: [[720, 85], [2530, 250], [3300, 230], [3930, 290]],
        bandeira: 4600,
      },
      {
        degraus: [[1200, 280], [2500, 320], [3900, 300], [5200, 380]],
        obstaculos: [["tronco", 1850], ["boneco", 3150], ["bola", 4550]],
        pulapulas: [],
        letras: [[700, 85], [2430, 270], [3150, 230], [5130, 320]],
        bandeira: 5850,
      },
      {
        degraus: [[1150, 300], [2550, 360], [4000, 320], [6150, 440]],
        obstaculos: [["bola", 1800], ["pedra", 3250], ["boneco", 4700], ["bola", 5450]],
        pulapulas: [],
        letras: [[680, 85], [2480, 300], [4700, 230], [6080, 380]],
        bandeira: 6850,
      },
    ],
  },
];
