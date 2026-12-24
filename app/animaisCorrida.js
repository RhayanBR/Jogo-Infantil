// Catálogo dos bichos da "Corrida no pasto" (o jogo de correr e pular visto de lado).
// Para pôr um bicho novo: renderizar os sprites no Blender (como os da vaca, em
// public/bichos/<id>/, todos olhando para a DIREITA e com a mesma câmera), medir as linhas do
// chão e trocar `disponivel` para true. O jogo lê tudo daqui: nada do bicho fica no código do jogo.

/**
 * Todos os sprites saem da mesma câmera do Blender: o chão (cascos) fica sempre a `groundPadPx`
 * da borda de baixo, então o jogo desenha qualquer um deles no mesmo lugar sem ajustar nada.
 * (No bateu_02 ela está deitada: a barriga fica 1 ou 2 px acima do chão, de propósito.)
 * @typedef {Object} SpritesCorrida
 * @property {string[]} walk    quadros da caminhada, em ordem (o jogo repete em ciclo)
 * @property {string} idle      parado, com as 4 patas no chão
 * @property {string} jump      no ar
 * @property {string} tropeco   tropeção (sobrou da primeira versão; o jogo agora usa `bateu`)
 * @property {string} feliz     comemorando (na tela final)
 * @property {string[]} bateu   bateu ou caiu: susto, desequilíbrio, no chão, levantando
 * @property {string[]} pasta   comendo capim: abaixa, pega, mastiga, volta para o capim
 * @property {string[]} coco    fazendo cocô: agacha, faz força, alívio
 * @property {string} cocoItem  o montinho que fica no chão (PNG pequeno, mesma escala do bicho)
 */

/**
 * @typedef {Object} AnimalCorrida
 * @property {string} id                 nome da pasta e identificador
 * @property {string} nome               como aparece e é falado ("Vaca")
 * @property {string} palavra            as letras que ela junta na fase, em maiúsculas
 * @property {string[]} silabas          a palavra separada em sílabas (juntas formam `palavra`)
 * @property {boolean} disponivel        false = aparece como "Em breve", sem dar para jogar
 * @property {string} figura             imagem do cartão na tela de escolha
 * @property {SpritesCorrida | null} sprites
 * @property {number} tamanhoSprite      lado dos PNGs, em px (são quadrados)
 * @property {number} groundPadPx        px entre a borda de baixo e a linha do chão (cascos) em walk/idle/tropeco
 * @property {number} jumpLiftPx         px que os cascos já ficam acima da linha do chão no jump.png
 * @property {number} cocoItemTamanho    lado do PNG do montinho, em px (mesma escala px/m dos sprites)
 * @property {number} cocoItemPadPx      px entre a borda de baixo do montinho e o chão
 * @property {number} cocoItemEscala     1 = do tamanho de verdade ao lado do bicho; menor = montinho menor
 * @property {string[]} audioNome        gravações do nome, na ordem de preferência (se nenhuma existir, a voz fala `nome`)
 * @property {string[]} audioSom         gravações do som do bicho, na ordem de preferência (sem gravação, fica em silêncio)
 * @property {string} corDestaque        cor da bandeira, do cartão e da festa
 */

const vaca = "/bichos/vaca";

/** @type {AnimalCorrida[]} */
export const ANIMAIS_CORRIDA = [
  {
    id: "vaca",
    nome: "Vaca",
    palavra: "VACA",
    silabas: ["VA", "CA"],
    disponivel: true,
    figura: `${vaca}/feliz.png`,
    sprites: {
      walk: [
        `${vaca}/walk_00.png`,
        `${vaca}/walk_01.png`,
        `${vaca}/walk_02.png`,
        `${vaca}/walk_03.png`,
        `${vaca}/walk_04.png`,
        `${vaca}/walk_05.png`,
        `${vaca}/walk_06.png`,
        `${vaca}/walk_07.png`,
      ],
      idle: `${vaca}/idle.png`,
      jump: `${vaca}/jump.png`,
      tropeco: `${vaca}/tropeco.png`,
      feliz: `${vaca}/feliz.png`,
      bateu: [`${vaca}/bateu_00.png`, `${vaca}/bateu_01.png`, `${vaca}/bateu_02.png`, `${vaca}/bateu_03.png`],
      pasta: [`${vaca}/pasta_00.png`, `${vaca}/pasta_01.png`, `${vaca}/pasta_02.png`, `${vaca}/pasta_03.png`],
      coco: [`${vaca}/coco_00.png`, `${vaca}/coco_01.png`, `${vaca}/coco_02.png`],
      cocoItem: `${vaca}/coco_item.png`,
    },
    tamanhoSprite: 384,
    groundPadPx: 13,
    jumpLiftPx: 47,
    cocoItemTamanho: 128,
    cocoItemPadPx: 13,
    cocoItemEscala: 0.7,
    // As gravações que já existem: "A vaca!" (corrida dos animais) e o mugido
    audioNome: ["/sounds/corrida/nome-vaca.mp3"],
    audioSom: ["/sons/vaca.mp3"],
    corDestaque: "#e0607e",
  },
  // Os próximos: aparecem apagadinhos, com cadeado, até ganharem sprites.
  {
    id: "porco",
    nome: "Porco",
    palavra: "PORCO",
    silabas: ["POR", "CO"],
    disponivel: false,
    figura: "/bichos/porco.png",
    sprites: null,
    tamanhoSprite: 384,
    groundPadPx: 13,
    jumpLiftPx: 47,
    cocoItemTamanho: 128,
    cocoItemPadPx: 13,
    cocoItemEscala: 0.7,
    audioNome: ["/sounds/corrida/nome-porco.mp3"],
    audioSom: ["/sons/porco.mp3"],
    corDestaque: "#f48fb1",
  },
  {
    id: "cavalo",
    nome: "Cavalo",
    palavra: "CAVALO",
    silabas: ["CA", "VA", "LO"],
    disponivel: false,
    figura: "/bichos/cavalo.png",
    sprites: null,
    tamanhoSprite: 384,
    groundPadPx: 13,
    jumpLiftPx: 47,
    cocoItemTamanho: 128,
    cocoItemPadPx: 13,
    cocoItemEscala: 0.7,
    audioNome: ["/sounds/corrida/nome-cavalo.mp3"],
    audioSom: ["/sons/cavalo.mp3"],
    corDestaque: "#8d6e63",
  },
];

/** Todas as imagens de um bicho (para carregar antes de jogar, com a barrinha na tela de escolha). */
export function imagensDoAnimal(animal) {
  const s = animal.sprites;
  if (!s) return [];
  return [
    ...s.walk,
    s.idle,
    s.jump,
    s.tropeco,
    s.feliz,
    ...(s.bateu || []),
    ...(s.pasta || []),
    ...(s.coco || []),
    ...(s.cocoItem ? [s.cocoItem] : []),
  ];
}
