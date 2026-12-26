// Catálogo dos bichos da "Corrida no pasto" (o jogo de correr e pular visto de lado).
// Para pôr um bicho novo: renderizar os sprites no Blender (como os da vaca, em
// public/bichos/<id>/, todos olhando para a DIREITA e com a mesma câmera), medir as linhas do
// chão e trocar `disponivel` para true. O jogo lê tudo daqui: nada do bicho fica no código do jogo.
// (Se o nome tiver mais letras que os lugares da fase "pasto", pôr mais em `maisLetras`, em fasesCorrida.js.)

/**
 * Todos os sprites de um bicho saem da mesma câmera do Blender: o chão (cascos) fica sempre a
 * `groundPadPx` da borda de baixo, então o jogo desenha qualquer um deles no mesmo lugar sem ajustar
 * nada. (No bateu_02 ele está deitado: a barriga fica 1 ou 2 px acima do chão, de propósito.)
 * Os que têm "se tiver" são opcionais: cada bicho tem as suas manias.
 * @typedef {Object} SpritesCorrida
 * @property {string[]} walk    quadros da caminhada, em ordem (o jogo repete em ciclo)
 * @property {string[]} [galope] correndo rápido, se tiver (sem isso, ele só anda mais depressa)
 * @property {string} idle      parado, com as 4 patas no chão
 * @property {string} jump      no ar
 * @property {string} tropeco   tropeção (sobrou da primeira versão; o jogo agora usa `bateu`)
 * @property {string} feliz     comemorando (na tela final)
 * @property {string[]} bateu   bateu ou caiu: susto, desequilíbrio, no chão, levantando
 * @property {string[]} [pasta] comendo capim, se tiver: abaixa, pega, mastiga, volta para o capim
 * @property {string[]} [coco]  fazendo cocô, se tiver: agacha, faz força, alívio
 * @property {string} [cocoItem] o montinho que fica no chão (PNG pequeno, mesma escala do bicho)
 * @property {string[]} [coice] dando coice, se tiver: prepara, impulso, pernas lá atrás, pousa
 * @property {string[]} [empinar] empinando, se tiver: agacha, sobe, em pé relinchando, desce
 * @property {string[]} [focinhar] fuçando o chão, se tiver: abaixa, fuça, empurra com o focinho, levanta
 * @property {string[]} [lama]  rolando na lama, se tiver: abaixa, deita, de costas com as patinhas para o ar, levanta
 * @property {string} [lamaItem] a poça de lama que aparece embaixo dele (PNG pequeno, mesma escala do bicho)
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
 * @property {number} escala             tamanho na tela (1 = o da vaca). Se a câmera do Blender precisou abrir mais para
 *                                       este bicho, compensa aqui: ortho_scale dele ÷ 4,4 (o da vaca)
 * @property {string[]} gracinhas        o que ele faz quando para, uma de cada vez (GRACINHAS, em pasto.js)
 * @property {number} groundPadPx        px entre a borda de baixo e a linha do chão (cascos) em walk/idle/tropeco
 * @property {number} jumpLiftPx         px que os cascos já ficam acima da linha do chão no jump.png
 * @property {number} [cocoItemTamanho]    lado do PNG do montinho, em px (mesma escala px/m dos sprites)
 * @property {number} [cocoItemPadPx]      px entre a borda de baixo do montinho e o chão
 * @property {number} [cocoItemEscala]     1 = do tamanho de verdade ao lado do bicho; menor = montinho menor
 * @property {number} [lamaItemMeioPx]     px entre a borda de baixo do PNG da poça e o meio dela (é ali que ele pisa)
 * @property {number} [lamaItemEscala]     1 = do tamanho em que saiu do Blender; maior = poça maior
 * @property {string[]} audioNome        gravações do nome, na ordem de preferência (se nenhuma existir, a voz fala `nome`)
 * @property {string[]} audioSom         gravações do som do bicho, na ordem de preferência (sem gravação, fica em silêncio)
 * @property {string} corDestaque        cor da bandeira, do cartão e da festa
 */

const vaca = "/bichos/vaca";
const cavalo = "/bichos/cavalo";
const porco = "/bichos/porco";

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
    escala: 1,
    gracinhas: ["coco", "pum"],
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
  {
    id: "cavalo",
    nome: "Cavalo",
    palavra: "CAVALO",
    silabas: ["CA", "VA", "LO"],
    disponivel: true,
    figura: `${cavalo}/feliz.png`,
    sprites: {
      walk: [
        `${cavalo}/walk_00.png`,
        `${cavalo}/walk_01.png`,
        `${cavalo}/walk_02.png`,
        `${cavalo}/walk_03.png`,
        `${cavalo}/walk_04.png`,
        `${cavalo}/walk_05.png`,
        `${cavalo}/walk_06.png`,
        `${cavalo}/walk_07.png`,
      ],
      galope: [
        `${cavalo}/galope_00.png`,
        `${cavalo}/galope_01.png`,
        `${cavalo}/galope_02.png`,
        `${cavalo}/galope_03.png`,
        `${cavalo}/galope_04.png`,
        `${cavalo}/galope_05.png`,
      ],
      idle: `${cavalo}/idle.png`,
      jump: `${cavalo}/jump.png`,
      tropeco: `${cavalo}/tropeco.png`,
      feliz: `${cavalo}/feliz.png`,
      bateu: [`${cavalo}/bateu_00.png`, `${cavalo}/bateu_01.png`, `${cavalo}/bateu_02.png`, `${cavalo}/bateu_03.png`],
      coice: [`${cavalo}/coice_00.png`, `${cavalo}/coice_01.png`, `${cavalo}/coice_02.png`, `${cavalo}/coice_03.png`],
      empinar: [`${cavalo}/empinar_00.png`, `${cavalo}/empinar_01.png`, `${cavalo}/empinar_02.png`, `${cavalo}/empinar_03.png`],
    },
    // O coice e o empinar ocupam mais espaço: a câmera dele abriu até 5,0. Assim ele fica um
    // pouquinho mais alto que a vaca, como de verdade.
    escala: 5 / 4.4,
    gracinhas: ["coice", "empinar"],
    tamanhoSprite: 384,
    groundPadPx: 12,
    jumpLiftPx: 41,
    audioNome: ["/sounds/corrida/nome-cavalo.mp3"],
    audioSom: ["/sons/cavalo.mp3"],
    corDestaque: "#8d6e63",
  },
  {
    id: "porco",
    nome: "Porco",
    palavra: "PORCO",
    silabas: ["POR", "CO"],
    disponivel: true,
    figura: `${porco}/feliz.png`,
    sprites: {
      walk: [
        `${porco}/walk_00.png`,
        `${porco}/walk_01.png`,
        `${porco}/walk_02.png`,
        `${porco}/walk_03.png`,
        `${porco}/walk_04.png`,
        `${porco}/walk_05.png`,
        `${porco}/walk_06.png`,
        `${porco}/walk_07.png`,
      ],
      idle: `${porco}/idle.png`,
      jump: `${porco}/jump.png`,
      tropeco: `${porco}/tropeco.png`,
      feliz: `${porco}/feliz.png`,
      bateu: [`${porco}/bateu_00.png`, `${porco}/bateu_01.png`, `${porco}/bateu_02.png`, `${porco}/bateu_03.png`],
      focinhar: [`${porco}/focinhar_00.png`, `${porco}/focinhar_01.png`, `${porco}/focinhar_02.png`, `${porco}/focinhar_03.png`],
      lama: [`${porco}/lama_00.png`, `${porco}/lama_01.png`, `${porco}/lama_02.png`, `${porco}/lama_03.png`],
      lamaItem: `${porco}/lama_item.png`,
    },
    // Ele é menor que a vaca de verdade: a câmera chegou mais perto, então aqui ele encolhe de volta
    escala: 3.6 / 4.4,
    gracinhas: ["focinhar", "lama"],
    tamanhoSprite: 384,
    groundPadPx: 12,
    jumpLiftPx: 44,
    lamaItemMeioPx: 44,
    lamaItemEscala: 1.6, // sobra um pouquinho de lama dos dois lados quando ele deita
    audioNome: ["/sounds/corrida/nome-porco.mp3"],
    audioSom: ["/sons/porco.mp3"],
    corDestaque: "#f48fb1",
  },
];

/** Todas as imagens de um bicho (para carregar antes de jogar, com a barrinha na tela de escolha). */
export function imagensDoAnimal(animal) {
  const s = animal.sprites;
  if (!s) return [];
  return [
    ...s.walk,
    ...(s.galope || []),
    s.idle,
    s.jump,
    s.tropeco,
    s.feliz,
    ...(s.bateu || []),
    ...(s.pasta || []),
    ...(s.coco || []),
    ...(s.cocoItem ? [s.cocoItem] : []),
    ...(s.coice || []),
    ...(s.empinar || []),
    ...(s.focinhar || []),
    ...(s.lama || []),
    ...(s.lamaItem ? [s.lamaItem] : []),
  ];
}
