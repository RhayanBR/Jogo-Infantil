import { useEffect, useRef } from "react";
import { criarVoz } from "./voz";
import { GRAVADAS } from "./falas-soletrar";
import { ANIMAIS_CORRIDA, imagensDoAnimal } from "./animaisCorrida";
import { FASES_CORRIDA, NIVEIS_CORRIDA } from "./fasesCorrida";
import { somLigado, alternarSom, aoMudarSom } from "./som-ligado";
import { criarMusica } from "./musicaCorrida";

// "Corrida no pasto": um joguinho de correr e pular visto de lado, bem simplesinho.
// Ela escolhe o bicho (a vaca, o cavalo ou o porco) e SEGURA o botão CORRER (ou a setinha → / D)
// para ele andar: primeiro devagar, depois trotando e, segurando bastante, correndo rápido. Soltou,
// ele vai parando. Mal parou, ele faz uma gracinha, e na parada seguinte faz a outra: a vaca faz um
// cocô (e o montinho fica no pasto) ou solta um pum e muge; o cavalo dá um coice ou empina e relincha;
// o porco fuça o chão ou rola na lama (e a poça fica no pasto). Depois da gracinha, a vaca fica
// pastando. Para pular os fardos, cercas e poças ela toca em PULAR (ou espaço/setinha para cima).
// Se bater, o bicho cai de um jeito engraçado, fica tontinho e levanta: não tem "perdeu".
// Pelo caminho ficam as letras do nome do bicho (V-A-C-A); a que passar sem ela pegar volta mais
// para a frente, então a palavra sempre se completa. No fim tem um mastro com bandeira (quanto mais
// alto ela pular nele, mais estrelas) e o celeiro, onde o bicho entra. Aí vem a festa.
// Na fase da montanha o chão tem paredões: o bicho gruda na pedra e cada toque no botão (que vira
// ESCALAR) sobe mais um pedaço, até a bandeira lá no topo.
// São várias fases (app/fasesCorrida.js), cada uma com a sua palavra e o seu cenário. Todas já vêm
// abertas: ela escolhe qualquer uma no mapa, e a que falta fazer fica chamando. Dentro da fase ela
// escolhe o nível (devagar, rápido, muito rápido), que muda a velocidade e os obstáculos.
// A música (app/musicaCorrida.js) acelera junto com o bicho.
export default function Pasto() {
  const raizRef = useRef(null);

  useEffect(() => iniciarPasto(raizRef.current), []);

  const prontos = ANIMAIS_CORRIDA.filter((a) => a.disponivel);
  const emBreve = ANIMAIS_CORRIDA.filter((a) => !a.disponivel).slice(0, 2);

  return (
    <div className="corrida-pasto" data-fase="escolhendo" ref={raizRef}>
      <canvas className="pasto-tela" />
      <div className="pasto-palavra" aria-hidden="true" />
      <button className="pasto-som" aria-label="Ligar ou desligar o som" />
      <button className="pasto-correr" aria-label="Correr (segurar)">
        <span className="velocimetro" aria-hidden="true" />
        <span className="seta">➡</span>
        CORRER
      </button>
      <button className="pasto-pular" aria-label="Pular">
        <span className="para-pular">
          <span className="seta">⬆</span>
          PULAR
        </span>
        <span className="para-escalar">
          <span className="seta">👆</span>
          ESCALAR
        </span>
      </button>

      <div className="pasto-escolha">
        <h1 className="pasto-titulo">Corrida no pasto</h1>
        <div className="pasto-bichos">
          {prontos.map((a) => (
            <button key={a.id} className="pasto-bicho" data-id={a.id} style={{ "--cor": a.corDestaque }}>
              <img src={a.figura} alt="" draggable="false" />
              <span className="nome">{a.nome}</span>
            </button>
          ))}
          {emBreve.map((a) => (
            <button key={a.id} className="pasto-bicho em-breve" disabled aria-label="Em breve">
              <img src={a.figura} alt="" draggable="false" />
              <span className="cadeado">🔒</span>
              <span className="nome">Em breve</span>
            </button>
          ))}
        </div>
        <div className="pasto-carregando">
          <span className="barra">
            <span />
          </span>
          Carregando…
        </div>
      </div>

      <div className="pasto-mapa">
        {FASES_CORRIDA.map((f, i) => (
          <button
            key={f.id}
            className="pasto-fase"
            aria-label={`Fase ${i + 1}: ${f.nome}`}
            style={{ "--ceu-1": f.cenario.ceu[0], "--ceu-2": f.cenario.ceu[1], "--grama": f.cenario.grama[0], "--terra": f.cenario.terra[0] }}
          >
            <span className="numero">{i + 1}</span>
            {f.figura ? <span className="figura">{f.figura}</span> : <img className="figura do-bicho" alt="" draggable="false" />}
            <span className="bandeirinhas" aria-hidden="true">
              {NIVEIS_CORRIDA.map((n) => (
                <span key={n.nome}>🚩</span>
              ))}
            </span>
          </button>
        ))}
      </div>

      <div className="pasto-niveis">
        {NIVEIS_CORRIDA.map((n, i) => (
          <button key={n.nome} className="pasto-fase pasto-nivel" aria-label={`Nível ${i + 1}: ${n.nome}`}>
            <span className="ventinho" aria-hidden="true">{"💨".repeat(i + 1)}</span>
            <img className="figura" alt="" draggable="false" />
            <span className="estrelinhas" />
          </button>
        ))}
        <button className="pasto-volta-mapa" aria-label="Voltar para as fases">↩️</button>
      </div>

      <div className="pasto-final">
        <div className="pasto-festa">
          <div className="pasto-estrelas" />
          <div className="pasto-quem">
            <img className="pasto-feliz" alt="" draggable="false" />
            <span className="pasto-figura-final" />
          </div>
          <div className="pasto-palavra-final" />
          <div className="pasto-silabas" />
          <div className="pasto-botoes">
            <button className="pasto-proxima">▶️ Próxima fase</button>
            <button className="pasto-de-novo">🔁 Jogar de novo</button>
            <button className="pasto-voltar">↩️ Voltar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// O mundo é medido em "unidades": a tela mostra pelo menos ALTURA_VISTA de altura e
// LARGURA_VISTA de largura (o que for menor manda, para caber no celular em pé e deitado).
const ALTURA_VISTA = 560;
const LARGURA_VISTA = 470; // no celular em pé é a largura que manda: assim a vaca não fica pequenininha
const TAMANHO_BICHO = 190; // lado do sprite desenhado (vezes a `escala` do bicho)
const METADE_BICHO = 18; // metade da largura do "corpo" que bate nos obstáculos (pequena: é para ser fácil)

// Velocidades (unidades por segundo). Segurando CORRER ela passa por caminhada → trote → corrida.
const VEL_ANDAR = 70;
const VEL_TROTE = 150;
const VEL_MAX = 260;
// Quanto a velocidade sobe por segundo enquanto ela segura: sai logo do lugar e demora mais para
// chegar no máximo (~0,5 s andando, ~1,6 s trotando, ~4 s correndo rápido)
const acelerar = (v) => (v < VEL_ANDAR ? 150 : v < VEL_TROTE ? 70 : 42);
const frear = (v) => 70 + v * 1.1; // soltou: vai parando suave (do máximo até parar em ~1,2 s)
const PULO_FRENTE = 95; // pulando parada, ela ainda dá um pulinho para a frente (passa o obstáculo)
// O andamento da música acompanha a velocidade: parada ~82, andando ~105, trotando ~140, correndo ~192
const BPM_DA_VELOCIDADE = [
  [0, 82],
  [VEL_ANDAR, 105],
  [VEL_TROTE, 140],
  [VEL_MAX, 192],
];

const GRAVIDADE = 1300;
const IMPULSO = 780; // o pulo sobe ~234 unidades e fica ~1,2 s no ar: dá para errar um pouco a hora e passar
const PULO_FLOR = 900; // a flor pula-pula joga mais alto (~311 unidades)
const PULO_FLOR_FRENTE = 120;
const ALCANCE_FLOR = 42; // pisou perto do meio da flor: pula
const COYOTE = 0.15; // ainda pode pular logo depois de sair do chão
const LEMBRA_PULO = 0.15; // se ela tocar um tiquinho antes de cair, pula quando encostar no chão
const VEL_GALOPE = 180; // daqui para cima, o bicho que tem galope galopa
const PASSO_DO_GALOPE = 0.65; // cada galope anda mais que um passo: os quadros dele trocam mais devagar
const CASCOS_ANDANDO = [0, 4]; // em quais quadros o casco faz "poc"
const CASCOS_GALOPANDO = [1, 2, 4]; // po-co-tó
const QPS_TROTE = 9; // quadros por segundo da caminhada no trote; os 8 quadros andam junto com a velocidade
const INCLINA_MAX = 0.06; // correndo no máximo, o bicho inclina um pouquinho para a frente (~3,4°)

// Batida: susto, desequilíbrio, no chão tontinho, levantando (~1,1 s)
const QUADROS_BATEU = [0.16, 0.24, 0.42, 0.3];
const DURA_BATEU = QUADROS_BATEU.reduce((a, b) => a + b, 0);
const TREMOR = 0.35; // a câmera treme um tiquinho na batida

// Parada: mal parou, faz uma gracinha (uma vez uma, na outra vez a outra) e depois pasta
const RESPIRA = 2.5; // até aqui só respira
const GRACINHA_APOS = 0.7; // parou de correr: a gracinha vem logo
const GRACINHA_NO_COMECO = 3; // antes de correr a primeira vez, dá um tempinho para ela olhar a tela
const GRACINHA_ESPERA = 8; // continuou parada: tempo até a próxima gracinha
const ESPERA_A_VOZ = 3; // na hora da gracinha, espera a voz terminar, mas não mais que isto (tem celular que nunca avisa)
// As gracinhas que existem (cada bicho diz quais são as dele em animaisCorrida.js). `quadros` é quanto
// tempo fica em cada desenho; `chama`: no terceiro ele faz o som dele ("muuu", relincho).
const GRACINHAS = {
  coco: { sprites: "coco", quadros: [0.4, 0.95, 0.5] }, // agacha, faz força (o som), alívio (cai o montinho)
  pum: { sprites: "coco", quadros: [0.4, 0.95, 2.5], chama: true }, // agacha, solta o pum, levanta a cabeça e muge
  coice: { sprites: "coice", quadros: [0.4, 0.12, 0.55, 0.4] }, // prepara, impulso, pernas lá atrás, pousa
  empinar: { sprites: "empinar", quadros: [0.35, 0.2, 2.2, 0.35], chama: true }, // agacha, sobe, relincha em pé, desce
  // abaixa, fuça e empurra (duas vezes, a última mais demorada: achou alguma coisa!), levanta
  focinhar: { sprites: "focinhar", quadros: [0.35, 0.55, 0.3, 0.55, 0.7, 0.35], desenhos: [0, 1, 2, 1, 2, 3] },
  lama: { sprites: "lama", quadros: [0.45, 0.45, 2.6, 0.45], chama: true }, // abaixa, deita, rola de costas roncando, levanta
};
// Qual desenho da gracinha aparece no momento `q` (quase todas passam pelos desenhos na ordem)
const desenhoDaGracinha = (qual, q) => (GRACINHAS[qual].desenhos ? GRACINHAS[qual].desenhos[q] : q);
// Os pulinhos que o pum faz ela dar: [começo, duração, altura], junto com os três "prrrt" do som
const PULINHOS_PUM = [
  [0, 0.2, 5],
  [0.26, 0.14, 5],
  [0.46, 0.46, 17],
];
const MAX_MONTINHOS = 3; // na tela ao mesmo tempo
const CORES_LAMA = ["#6e452f", "#5a3624"];
const ROLADINHA = 0.13; // quanto ele balança de costas na lama, para um lado e para o outro (~7°)
const AFUNDA = 5; // e quanto afunda nela
const PASTA_ABAIXA = 0.4; // pasta_00 (abaixando a cabeça), só na entrada
const QUADROS_PASTA = [0.5, 0.6, 0.35]; // pasta_01, pasta_02, pasta_03 em ciclo
const CICLO_PASTA = QUADROS_PASTA.reduce((a, b) => a + b, 0);

// Escalada: o bicho encosta no paredão, gruda sozinho e sobe um pedaço a cada toque
const ENCOSTA = 78; // distância do meio do bicho até a pedra quando ele encosta
const GRUDADO = 75; // altura em que ele fica de pé na pedra (daqui para baixo não escorrega)
const PEDACO = 46; // quanto cada toque sobe
const VEL_ESCALAR = 320;
const VEL_SEGURANDO = 110; // segurando o botão também sobe, só que mais devagar que tocando
const ESCORREGA = [0, 18, 34]; // nos níveis rápidos, parado na pedra ele vai descendo devagarinho
const TEMPO_BEIRADA = 0.42; // chegou lá em cima: dobra a beirada e fica de pé
const PASSA_BEIRADA = 70;

const MASTRO = 340; // altura do mastro da bandeira
const LETRA = 150; // tamanho da imagem da letra (a letra mesmo ocupa uns 47% dela)
const CELEIRO = 400; // tamanho da imagem do celeiro
const CELEIRO_CHAO = 298 / 400; // onde fica o chão dentro da imagem do celeiro
const PORTA = (105 + 218) / 2 / 400; // meio da porta, na imagem do celeiro
const CORES_CONFETE = ["#ff5252", "#ffca28", "#66bb6a", "#42a5f5", "#ab47bc", "#ff8a65"];
const CORES_CAPIM = ["#7cb342", "#9ccc65", "#558b2f"];
const CORES_FLORES = ["#ff6f91", "#ffd54f", "#ba68c8", "#ffffff", "#ff8a65"];

const IMG_CELEIRO = "/cenario/celeiro-aberto.png";
const IMG_CERCA = "/cenario/cerca-h.png";
const IMG_TUFO = "/cenario/tufo.png";
const letraViva = (l, i) => `/letras/c${i % 5}/${l}.png`;
const letraCinza = (l) => `/letras/cinza/${l}.png`;

// Sons gravados; os outros efeitos (pulo, letra, tontura, mastigar, pum, plop, fanfarra) são da música
const SONS = {
  batida: ["/sounds/porquinhos/efeito-blonk.mp3", 0.5],
  lama: ["/sounds/dinossauro/efeito-respingo.mp3", 0.6],
  festa: ["/sounds/comemoracao.mp3", 0.5],
};

const OBSTACULOS = {
  fardo: { largura: 78, altura: 58, som: "batida" },
  cerca: { largura: 80, altura: 62, som: "batida" },
  poca: { largura: 112, altura: 4, som: "lama" },
  tronco: { largura: 88, altura: 46, som: "batida" },
  abobora: { largura: 76, altura: 56, som: "batida" },
  rolo: { largura: 74, altura: 74, som: "batida" }, // fardo redondo, que rola um pouquinho para lá e para cá
  riacho: { largura: 150, altura: 4, som: "lama" },
  pedra: { largura: 86, altura: 50, som: "batida" },
  balde: { largura: 56, altura: 60, som: "batida" }, // balde de leite: bateu, espirra leite
  carrinho: { largura: 112, altura: 64, som: "batida" },
  pilha: { largura: 88, altura: 100, som: "batida" }, // dois fardos, um em cima do outro
  cogumelo: { largura: 72, altura: 62, som: "batida" },
  vaso: { largura: 58, altura: 58, som: "batida" },
  lampiao: { largura: 48, altura: 78, som: "batida" },
  boneco: { largura: 62, altura: 88, som: "batida" }, // boneco de neve
  bola: { largura: 72, altura: 72, som: "batida" }, // bola de neve, que rola igual ao fardo redondo
};
const rola = (o) => o.tipo === "rolo" || o.tipo === "bola";
// A cor dos pedacinhos que voam na batida (o resto é palha)
const COR_DOS_PEDACOS = {
  riacho: "#4fc3f7",
  poca: "#6d4c41",
  tronco: "#a1703f",
  abobora: "#fb8c00",
  pedra: "#90a4ae",
  balde: "#ffffff",
  cogumelo: "#e53935",
  vaso: "#c8663c",
  lampiao: "#ffd54f",
  boneco: "#ffffff",
  bola: "#ffffff",
};
const molhado = (o) => o.tipo === "poca" || o.tipo === "riacho"; // não tomba: espirra
const VAIVEM_ROLO = 45; // quanto o fardo redondo (ou a bola de neve) rola para cada lado

const CHAVE_ESTRELAS = "estrelas-do-pasto"; // as estrelas de cada fase, guardadas no aparelho

const FALA_COMECO = "Segura a setinha para correr! Pega as letras!";
const FALA_MAPA = "Escolhe uma fase!";
const FALA_NIVEL = "Escolhe! Devagar ou rápido?";
const FALA_ESCALAR = "Escala! Toca, toca, toca!";
const FALA_PROXIMA = "Muito bem! Agora vamos para outra palavra!"; // já gravada, do jogo de soletrar
const FALA_MAIS_RAPIDO = "Muito bem! Agora mais rápido!";

// Número "aleatório" que é sempre o mesmo para o mesmo i (tufinhos, pedrinhas e nuvens não pulam de lugar)
const sorte = (i) => {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function bpmDaVelocidade(v) {
  const t = BPM_DA_VELOCIDADE;
  if (v <= t[0][0]) return t[0][1];
  for (let k = 1; k < t.length; k++) {
    if (v <= t[k][0]) {
      const [v0, b0] = t[k - 1];
      const [v1, b1] = t[k];
      return b0 + ((b1 - b0) * (v - v0)) / (v1 - v0);
    }
  }
  return t[t.length - 1][1];
}

// Em qual quadro de uma sequência estamos, `t` segundos depois de começar (-1 = acabou)
function quadroDaSequencia(duracoes, t) {
  let soma = 0;
  for (let k = 0; k < duracoes.length; k++) {
    soma += duracoes[k];
    if (t < soma) return k;
  }
  return -1;
}

// Monta o caminho de um nível: paredões, obstáculos, flores pula-pula, letras, mastro e celeiro.
// `alto` é a altura do chão onde a coisa está (0 no pasto; na montanha, cada paredão sobe mais).
function montarCaminho(percurso, palavra) {
  // Se a palavra do bicho é mais comprida que VACA, entram os lugares a mais, na ordem do caminho
  const lugares = [...percurso.letras];
  if (palavra.length > lugares.length) {
    lugares.push(...(percurso.maisLetras || []).slice(0, palavra.length - lugares.length));
    lugares.sort((a, b) => a[0] - b[0]);
  }
  const degraus = [];
  const patamares = [{ de: -Infinity, ate: Infinity, alto: 0 }];
  let topo = 0;
  (percurso.degraus || []).forEach(([x, altura]) => {
    degraus.push({ x, altura, base: topo });
    topo += altura;
    patamares[patamares.length - 1].ate = x;
    patamares.push({ de: x, ate: Infinity, alto: topo });
  });
  patamares.forEach((p) => (p.neve = topo > 0 && p.alto >= topo * 0.5)); // da metade para cima, neve
  const altoEm = (x) => patamares.find((p) => x < p.ate).alto;
  const obstaculos = percurso.obstaculos.map(([tipo, x]) => ({ tipo, x, x0: x, alto: altoEm(x), volta: 0, ...OBSTACULOS[tipo], passou: false, caindo: 0 }));
  const pulapulas = percurso.pulapulas.map((x) => ({ x, usada: -10 }));
  const letras = [...palavra].map((letra, i) => ({ letra, i, x: lugares[i][0], y: lugares[i][1], alto: altoEm(lugares[i][0]), pega: false, voltou: 0 }));
  const bandeira = percurso.bandeira;
  const celeiro = bandeira + 250; // borda esquerda da imagem do celeiro (pertinho: ela não espera muito)
  return { degraus, patamares, altoEm, topo, obstaculos, pulapulas, letras, bandeira, celeiro, fim: celeiro + CELEIRO + 40 };
}

// Estrelas guardadas, por bicho, fase e nível: { "vaca:pasto:1": 3, ... }
function lerEstrelas() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_ESTRELAS)) || {};
  } catch {
    return {};
  }
}
function guardarEstrelas(chave, quantas) {
  try {
    const todas = lerEstrelas();
    if ((todas[chave] || 0) >= quantas) return; // guarda sempre a melhor vez
    localStorage.setItem(CHAVE_ESTRELAS, JSON.stringify({ ...todas, [chave]: quantas }));
  } catch {}
}

function iniciarPasto(raiz) {
  const timers = new Set();
  function depois(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  const voz = criarVoz(depois);
  const musica = criarMusica();
  const efeitos = new Set(); // sons tocando agora (para parar se ela desligar o som ou sair)
  let vivo = true;

  const tela = raiz.querySelector(".pasto-tela");
  const ctx = tela.getContext("2d");
  const palavraEl = raiz.querySelector(".pasto-palavra");
  const somBtn = raiz.querySelector(".pasto-som");
  const correrBtn = raiz.querySelector(".pasto-correr");
  const pularBtn = raiz.querySelector(".pasto-pular");
  const barra = raiz.querySelector(".pasto-carregando .barra span");
  const estrelasEl = raiz.querySelector(".pasto-estrelas");
  const felizEl = raiz.querySelector(".pasto-feliz");
  const palavraFinal = raiz.querySelector(".pasto-palavra-final");
  const silabasEl = raiz.querySelector(".pasto-silabas");
  const figuraFinal = raiz.querySelector(".pasto-figura-final");
  const proximaBtn = raiz.querySelector(".pasto-proxima");
  const deNovoBtn = raiz.querySelector(".pasto-de-novo");
  const voltarBtn = raiz.querySelector(".pasto-voltar");
  const cartoes = [...raiz.querySelectorAll(".pasto-bicho:not(.em-breve)")];
  const cartoesFase = [...raiz.querySelectorAll(".pasto-mapa .pasto-fase")];
  const niveisEl = raiz.querySelector(".pasto-niveis");
  const cartoesNivel = [...raiz.querySelectorAll(".pasto-nivel")];
  const voltaMapaBtn = raiz.querySelector(".pasto-volta-mapa");

  // ---------- Som ----------
  function tocar(caminho, volume = 0.6, quandoAcabar) {
    const avisar = (tocou) => quandoAcabar && quandoAcabar(tocou);
    if (!somLigado()) {
      depois(() => avisar(false), 0);
      return;
    }
    try {
      const a = new Audio(caminho);
      a.volume = volume;
      efeitos.add(a);
      let feito = false;
      const fim = (tocou) => {
        efeitos.delete(a);
        if (feito) return;
        feito = true;
        avisar(tocou);
      };
      a.onended = () => fim(true);
      a.onerror = () => fim(false);
      a.play().catch(() => fim(false));
    } catch {
      depois(() => avisar(false), 0);
    }
  }

  const efeito = (nome) => tocar(SONS[nome][0], SONS[nome][1]);

  // Tenta as gravações em ordem; avisa se alguma tocou
  function tocarPrimeira(lista, volume, quandoAcabar) {
    let i = 0;
    const proxima = () => {
      if (i >= lista.length) return quandoAcabar(false);
      tocar(lista[i++], volume, (tocou) => (tocou ? quandoAcabar(true) : proxima()));
    };
    proxima();
  }

  // Fala: usa a gravação se existir (ex.: "Pegou a letra A!"); se não, a voz do navegador
  let gravacaoFalando = null;
  function falar(texto) {
    if (!somLigado()) return;
    if (gravacaoFalando) gravacaoFalando.pause();
    gravacaoFalando = null;
    if (GRAVADAS[texto]) {
      voz.calar();
      voz.falando = false; // quem fala agora é a gravação (senão a música ficava baixinha para sempre)
      try {
        const a = new Audio(GRAVADAS[texto]);
        gravacaoFalando = a;
        efeitos.add(a);
        a.onended = () => efeitos.delete(a);
        a.onerror = () => {
          efeitos.delete(a);
          voz.falar(texto);
        };
        a.play().catch(() => voz.falar(texto));
      } catch {
        voz.falar(texto);
      }
      return;
    }
    voz.falar(texto);
  }

  // A música abaixa enquanto alguém fala (gravação ou voz do navegador)
  const falandoAgora = () =>
    voz.falando || (!!gravacaoFalando && !gravacaoFalando.paused && !gravacaoFalando.ended);

  function silenciar() {
    efeitos.forEach((a) => a.pause());
    efeitos.clear();
    voz.parar();
  }

  function mostrarSom() {
    somBtn.textContent = somLigado() ? "🔊" : "🔇";
  }
  mostrarSom();
  musica.ligar(somLigado());
  const pararDeOuvir = aoMudarSom((ligado) => {
    mostrarSom();
    musica.ligar(ligado);
  });
  somBtn.onclick = () => {
    somBtn.blur();
    if (!alternarSom()) silenciar();
  };

  // O navegador só libera o som da música depois do primeiro toque ou tecla
  const destravarSom = () => musica.destravar();
  // No toque com o dedo, o navegador só libera o som quando o dedo SOLTA (com o mouse, já ao apertar)
  const QUE_DESTRAVAM = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  QUE_DESTRAVAM.forEach((e) => window.addEventListener(e, destravarSom, true));

  // ---------- Imagens (carregam enquanto ela está escolhendo o bicho) ----------
  const imagens = new Map();
  const lista = new Set([IMG_CELEIRO, IMG_CERCA, IMG_TUFO]);
  ANIMAIS_CORRIDA.filter((a) => a.disponivel).forEach((a) => {
    imagensDoAnimal(a).forEach((src) => lista.add(src));
    FASES_CORRIDA.forEach((f) => {
      [...(f.palavra || a.palavra)].forEach((l, i) => {
        lista.add(letraViva(l, i));
        lista.add(letraCinza(l));
      });
    });
  });
  let carregadas = 0;
  let pronto = false;
  let querJogar = null;
  lista.forEach((src) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = () => {
      if (!vivo) return;
      carregadas++;
      barra.style.width = `${(100 * carregadas) / lista.size}%`;
      if (carregadas === lista.size) {
        pronto = true;
        raiz.dataset.carregado = "sim";
        if (querJogar) abrirMapa(querJogar);
      }
    };
    img.src = src;
    imagens.set(src, img);
  });
  const img = (src) => {
    const i = imagens.get(src);
    return i && i.complete && i.naturalWidth ? i : null;
  };

  // As figuras do fundo (cerca, capim, celeiro) já escurecidas para a noite: uma cópia por imagem
  const escuras = new Map();
  function imgDoFundo(src) {
    const figura = img(src);
    const { sombra } = cenario();
    if (!figura || !sombra) return figura;
    if (!escuras.has(src)) {
      const c = document.createElement("canvas");
      c.width = figura.naturalWidth;
      c.height = figura.naturalHeight;
      const cc = c.getContext("2d");
      cc.drawImage(figura, 0, 0);
      cc.globalCompositeOperation = "source-atop"; // pinta só em cima do desenho, não do transparente
      cc.fillStyle = sombra;
      cc.fillRect(0, 0, c.width, c.height);
      escuras.set(src, c);
    }
    return escuras.get(src);
  }

  // Onde fica o alto da cabeça em cada quadro da batida (para as estrelinhas da tontura girarem em
  // cima dela): o ponto mais alto da metade da frente do desenho, medido uma vez por imagem
  const cabecas = new Map();
  function altoDaCabeca(src) {
    if (cabecas.has(src)) return cabecas.get(src);
    const figura = img(src);
    if (!figura) return null;
    let alto = { x: 0.72, y: 0.3 };
    try {
      const n = 96;
      const c = document.createElement("canvas");
      c.width = n;
      c.height = n;
      const cc = c.getContext("2d", { willReadFrequently: true });
      cc.drawImage(figura, 0, 0, n, n);
      const dados = cc.getImageData(0, 0, n, n).data;
      procura: for (let y = 0; y < n; y++) {
        for (let x = Math.floor(n * 0.5); x < n; x++) {
          if (dados[(y * n + x) * 4 + 3] > 60) {
            alto = { x: (x + 0.5) / n, y: y / n };
            break procura;
          }
        }
      }
    } catch {}
    cabecas.set(src, alto);
    return alto;
  }

  // ---------- Medidas da tela ----------
  let W = 0;
  let H = 0;
  let s = 1; // pixels por unidade
  let chao = 0; // linha do chão na tela (px)
  let vistaL = 0; // largura da tela em unidades
  let vista = 1; // 1 = perto; maior = a câmera mais longe (NIVEIS_CORRIDA)
  let camX = -200;
  let camY = 0; // na montanha a câmera sobe junto com o bicho

  function medir() {
    W = raiz.clientWidth || window.innerWidth;
    H = raiz.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ajustarVista();
  }

  // Quanto do pasto aparece na tela: nos níveis rápidos a câmera se afasta um pouquinho
  function ajustarVista() {
    const alto = ALTURA_VISTA * vista;
    s = Math.min(H / alto, W / (LARGURA_VISTA * vista));
    // No celular em pé sobra céu: o chão sobe, e a corrida fica no meio da tela (os botões ficam na terra)
    chao = H - Math.max(H * 0.17, 92 * s, H - alto * s - 70);
    vistaL = W / s;
  }
  medir();
  window.addEventListener("resize", medir);

  const X = (wx) => (wx - camX) * s;
  const Y = (wy) => chao - wy * s;
  const naTela = (alto) => Y(alto - camY); // altura contada desde o pé da montanha
  // Desenha uma coisa em cima do chão que fica nesta altura (quem desenha só conhece o `chao`)
  function noAlto(alto, desenhar) {
    const antes = chao;
    chao = antes + (camY - alto) * s;
    desenhar();
    chao = antes;
  }

  // ---------- Estado do jogo ----------
  let fase = "escolhendo"; // escolhendo | mapa | niveis | jogando | bandeira | celeiro | final
  let animal = null;
  let etapaN = 0; // qual das FASES_CORRIDA ela está jogando
  let etapa = null; // (null enquanto escolhe: o fundo fica no pasto de dia)
  let nivelN = 0; // qual dos NIVEIS_CORRIDA
  let rapidez = 1; // quantas vezes mais depressa ela anda pelo pasto neste nível
  let festa = 0; // conta as festas: se ela sair no meio, as falas que faltavam não tocam
  const cenario = () => (etapa || FASES_CORRIDA[0]).cenario;
  const palavraDaVez = () => (etapa && etapa.palavra) || animal.palavra;
  const escolhendo = () => fase === "escolhendo" || fase === "mapa" || fase === "niveis";
  const chaveDoNivel = (f, n) => `${animal.id}:${f.id}:${n + 1}`;
  let nivel = null;
  let bicho = null;
  let slots = [];
  let tempo = 0;
  let pedidoDePulo = -1;
  let ultimoPulo = -10;
  let estrelas = 0;
  let bandeiraAltura = MASTRO - 40;
  let contatoMastro = -1; // quando o bicho encostou no mastro (para as estrelas aparecerem)
  let terminando = false;
  let particulas = [];
  let voando = []; // letras pegas voando até o quadradinho lá em cima
  let montinhos = []; // os cocôs que ficaram no pasto
  let pocas = []; // e as poças de lama onde o porco rolou
  let batida = -1; // segundos desde que bateu (-1 = não está batida)
  let tremor = 0; // quanto falta da tremidinha da câmera
  let inclinacao = 0; // correndo rápido, o bicho inclina para a frente
  let poeira = 0; // acumula a poeirinha que sai dos cascos
  let ultimoQuadro = 0; // para tocar o poc-poc quando o casco encosta no chão
  let galopando = false;
  // Parada: há quanto tempo, e o que ela está fazendo (pastando / a gracinha)
  let parado = 0;
  let pastaDesde = -1;
  let pastaQuadro = -1;
  let gracinha = -1; // segundos desde que começou a gracinha (-1 = não está fazendo)
  let gracinhaQuadro = -1;
  let gracinhaEm = 0; // continuando parada, a próxima só quando `parado` chegar aqui
  let qualGracinha = ""; // qual das GRACINHAS está fazendo
  let vezDaGracinha = 0; // qual é a próxima (posição em animal.gracinhas)
  let nuvem = 0; // acumula a nuvenzinha do pum (e as gotinhas de lama)
  let escalada = null; // grudado no paredão: { d, u: altura, impulso, semToque, virada, beirada }
  let ensinouEscalar = false; // a voz explica só no primeiro paredão de cada nível
  let aprendeuCorrer = false; // até ela segurar CORRER a primeira vez, o botão chama
  const teclas = { direita: false, cima: false };
  const apertos = new Set(); // dedos (ou mouse) segurando CORRER agora
  const segurandoCorrer = () => apertos.size > 0 || teclas.direita;
  const apertosPular = new Set(); // e segurando PULAR (só faz diferença na escalada)
  const tamanhoDoBicho = () => TAMANHO_BICHO * animal.escala;
  const segurandoPular = () => apertosPular.size > 0 || teclas.cima;

  // A fase fica num data-fase (e não numa classe) para não esbarrar nas classes de outros jogos
  function mudarFase(nova) {
    fase = nova;
    raiz.dataset.fase = nova;
  }

  // Os quadradinhos da palavra, lá em cima: começam com a letra cinza bem clarinha
  function montarPalavra() {
    palavraEl.innerHTML = "";
    palavraEl.classList.remove("completa");
    palavraEl.style.setProperty("--letras", palavraDaVez().length); // palavra comprida: quadradinhos menores
    slots = [...palavraDaVez()].map((letra, i) => {
      const el = document.createElement("span");
      el.className = "slot";
      const figura = document.createElement("img");
      figura.src = letraCinza(letra);
      figura.alt = "";
      figura.draggable = false;
      el.append(figura);
      palavraEl.append(el);
      return { el, figura, letra, i, reservado: false };
    });
  }

  function escolher(id) {
    // O toque de "jogar" é o que deixa o navegador falar (no iPhone a voz só sai depois de um toque)
    falar(FALA_MAPA);
    if (!pronto) {
      querJogar = id;
      raiz.dataset.esperando = "sim";
      return;
    }
    abrirMapa(id);
  }

  function limparPasto() {
    particulas = [];
    voando = [];
    montinhos = [];
    pocas = [];
    palavraEl.innerHTML = "";
    largarParedao();
    camY = 0;
    vista = 1;
    ajustarVista();
  }

  // O mapa das fases: uma bandeirinha para cada nível já feito, e a primeira fase que ainda tem
  // nível para fazer fica chamando
  function abrirMapa(id) {
    querJogar = null;
    delete raiz.dataset.esperando;
    animal = ANIMAIS_CORRIDA.find((a) => a.id === id);
    etapa = null;
    limparPasto();
    const guardadas = lerEstrelas();
    const feitos = FASES_CORRIDA.map((f) => NIVEIS_CORRIDA.map((_, n) => !!guardadas[chaveDoNivel(f, n)]));
    const falta = feitos.findIndex((niveis) => niveis.includes(false));
    cartoesFase.forEach((c, i) => {
      c.classList.toggle("chamando", i === falta);
      [...c.querySelector(".bandeirinhas").children].forEach((b, n) => b.classList.toggle("feita", feitos[i][n]));
      const doBicho = c.querySelector(".do-bicho");
      if (doBicho) doBicho.src = animal.figura;
    });
    mudarFase("mapa");
  }

  // Escolheu a fase: agora o nível. O fundo já vira o cenário dela, e os cartões também
  function abrirNiveis(qual) {
    etapaN = qual;
    etapa = FASES_CORRIDA[qual];
    limparPasto();
    const { ceu, grama, terra } = etapa.cenario;
    const cores = { "--ceu-1": ceu[0], "--ceu-2": ceu[1], "--grama": grama[0], "--terra": terra[0] };
    Object.entries(cores).forEach(([nome, cor]) => niveisEl.style.setProperty(nome, cor));
    const guardadas = lerEstrelas();
    const quantas = NIVEIS_CORRIDA.map((_, n) => guardadas[chaveDoNivel(etapa, n)] || 0);
    const falta = quantas.indexOf(0);
    const { idle, walk, jump, galope } = animal.sprites; // parado, andando e voando (ou galopando): ela entende sem ler
    cartoesNivel.forEach((c, n) => {
      c.classList.toggle("chamando", n === falta);
      c.querySelector(".figura").src = [idle, walk[2], galope ? galope[3] : jump][n];
      c.querySelector(".estrelinhas").textContent = "★".repeat(quantas[n]) + "☆".repeat(3 - quantas[n]);
    });
    mudarFase("niveis");
  }

  function comecar(qual, qualNivel) {
    etapaN = qual;
    etapa = FASES_CORRIDA[qual];
    nivelN = qualNivel;
    rapidez = NIVEIS_CORRIDA[nivelN].rapidez;
    vista = NIVEIS_CORRIDA[nivelN].vista;
    ajustarVista();
    nivel = montarCaminho(etapa.niveis[nivelN], palavraDaVez());
    // `h` é a altura acima do chão onde ele está, e `piso` é a altura desse chão na montanha
    bicho = { x: 0, h: 0, piso: 0, degrau: 0, vy: 0, vx: 0, noChao: true, pulou: false, ultimoChao: tempo, passo: 0, alpha: 1 };
    pedidoDePulo = -1;
    ultimoPulo = tempo;
    estrelas = 0;
    bandeiraAltura = MASTRO - 40;
    contatoMastro = -1;
    terminando = false;
    particulas = [];
    voando = [];
    montinhos = [];
    pocas = [];
    batida = -1;
    tremor = 0;
    inclinacao = 0;
    ultimoQuadro = 0;
    galopando = false;
    vezDaGracinha = 0; // cada nível começa pela primeira
    pararDeComer();
    soltarTudo();
    largarParedao();
    ensinouEscalar = false;
    chamarPular(false);
    aprendeuCorrer = false;
    correrBtn.classList.add("chamando");
    montarPalavra();
    camX = bicho.x - vistaL * 0.3;
    camY = 0;
    raiz.style.setProperty("--cor", animal.corDestaque);
    mudarFase("jogando");
    musica.tocar();
    musica.carregar(animal.audioSom[0]); // o som do bicho já fica pronto para a hora da gracinha
    if (animal.gracinhas.includes("lama")) musica.carregar(SONS.lama[0]);
  }

  // ---------- Pulo (com "coyote time" e o toque guardado um tiquinho antes de cair) ----------
  function pedirPulo() {
    if (fase !== "jogando") return;
    if (escalada) {
      subirUmPedaco();
      return;
    }
    pedidoDePulo = tempo;
    tentarPular();
  }

  function tentarPular() {
    if (pedidoDePulo < 0 || tempo - pedidoDePulo > LEMBRA_PULO) return;
    if (batida >= 0) return; // caída no chão não pula (logo levanta)
    const logoDepoisDeSair = !bicho.noChao && !bicho.pulou && tempo - bicho.ultimoChao <= COYOTE;
    if (!bicho.noChao && !logoDepoisDeSair) return;
    bicho.vy = IMPULSO;
    bicho.vx = Math.max(bicho.vx, PULO_FRENTE);
    bicho.noChao = false;
    bicho.pulou = true;
    pedidoDePulo = -1;
    ultimoPulo = tempo;
    pararDeComer();
    musica.efeito("pulo");
  }

  // ---------- Escalada: gruda no paredão e sobe um pedaço a cada toque ----------
  // Não dá para cair: se ela parar de tocar, o bicho fica grudado esperando (nos níveis rápidos,
  // escorrega bem devagarinho).
  function agarrar(d) {
    bicho.x = d.x - ENCOSTA;
    bicho.vx = 0;
    bicho.vy = 0;
    bicho.noChao = false;
    pedidoDePulo = -1;
    inclinacao = 0;
    galopando = false; // lá em cima ele recomeça andando
    pararDeComer();
    // Sobe sozinho até ficar de pé na pedra: assim dá para ver que é para escalar
    escalada = { d, u: bicho.h, impulso: Math.max(0, GRUDADO - bicho.h), semToque: 1, virada: 0, beirada: -1 };
    pularBtn.dataset.modo = "escalar";
    if (!ensinouEscalar) falar(FALA_ESCALAR);
    ensinouEscalar = true;
  }

  function largarParedao() {
    escalada = null;
    delete pularBtn.dataset.modo;
  }

  function subirUmPedaco() {
    const e = escalada;
    if (e.beirada >= 0) return;
    e.impulso = Math.min(e.impulso + PEDACO, PEDACO * 2); // tocando sem parar, não acumula demais
    e.semToque = 0;
    musica.efeito("escalar", e.u / e.d.altura); // a notinha sobe junto com o bicho
    for (let k = 0; k < 3; k++) {
      particulas.push({
        tipo: "lama", // bolinhas: aqui são pedrinhas que se soltam
        x: e.d.x - 4,
        y: e.u - 40 + Math.random() * 60,
        vx: -30 - Math.random() * 90,
        vy: 30 + Math.random() * 90,
        vida: 0.8,
        giro: 0,
        cor: cenario().terra[1],
      });
    }
  }

  function escalar(dt) {
    const e = escalada;
    e.virada = Math.min(1, e.virada + dt / 0.2);
    if (e.beirada >= 0) {
      e.beirada = Math.min(1, e.beirada + dt / TEMPO_BEIRADA);
      bicho.x = e.d.x - ENCOSTA + (ENCOSTA + PASSA_BEIRADA) * e.beirada;
      bicho.passo += dt * 10;
      if (e.beirada === 1) chegarEmCima();
      return;
    }
    const antes = e.u;
    e.semToque += dt;
    if (segurandoPular()) {
      e.impulso = Math.max(e.impulso, VEL_SEGURANDO * dt);
      e.semToque = 0;
    }
    if (e.impulso > 0) {
      const sobe = Math.min(e.impulso, VEL_ESCALAR * dt);
      e.u += sobe;
      e.impulso -= sobe;
    } else if (e.semToque > 1 && e.u > GRUDADO) {
      e.u = Math.max(GRUDADO, e.u - ESCORREGA[nivelN] * dt);
    }
    bicho.passo += (e.u - antes) * 0.09;
    if (e.u >= e.d.altura) {
      e.u = e.d.altura;
      e.beirada = 0;
      musica.efeito("topo");
    }
    bicho.h = e.u;
    chamarPular(e.beirada < 0 && e.semToque > 0.4);
  }

  function chegarEmCima() {
    const { d } = escalada;
    largarParedao();
    chamarPular(false);
    bicho.piso = d.base + d.altura;
    bicho.degrau++;
    bicho.h = 0;
    bicho.noChao = true;
    bicho.pulou = false;
    bicho.vx = segurandoCorrer() ? VEL_ANDAR : 0;
    bicho.ultimoChao = tempo;
    ultimoPulo = tempo;
  }

  // ---------- Batida: para, cai de um jeito engraçado, fica tontinho e levanta ----------
  // (Hoje só acontece nos obstáculos: todos os pulos têm a mesma altura, não existe queda forte.
  // Se um dia tiver, é só chamar bater() quando ela aterrissar.)
  function bater(o) {
    batida = 0;
    tremor = TREMOR;
    bicho.vx = 0;
    bicho.vy = 0;
    bicho.h = 0;
    bicho.noChao = true;
    bicho.pulou = false;
    pedidoDePulo = -1;
    pararDeComer();
    musica.efeito("bateu");
    if (!o) return;
    o.passou = true;
    o.batida = tempo;
    efeito(o.som);
    const lama = molhado(o);
    for (let k = 0; k < 14; k++) {
      particulas.push({
        tipo: lama ? "lama" : "palha",
        x: o.x + (Math.random() - 0.5) * o.largura,
        y: lama ? 4 : o.altura * Math.random(),
        vx: (Math.random() - 0.3) * 160,
        vy: 120 + Math.random() * 220,
        vida: 0.9,
        giro: Math.random() * 6,
        cor: COR_DOS_PEDACOS[o.tipo] || "#e8b93c",
      });
    }
  }

  // ---------- Flor pula-pula: pisou, ela joga o bicho lá no alto (tem letra esperando) ----------
  function pularNaFlor(f) {
    f.usada = tempo;
    bicho.h = 0;
    bicho.vy = PULO_FLOR;
    bicho.vx = Math.max(bicho.vx, PULO_FLOR_FRENTE);
    bicho.noChao = false;
    bicho.pulou = true;
    pedidoDePulo = -1;
    ultimoPulo = tempo;
    pararDeComer();
    musica.efeito("mola");
    for (let k = 0; k < 12; k++) {
      particulas.push({
        tipo: "petala",
        x: f.x + (Math.random() - 0.5) * 70,
        y: 26,
        vx: (Math.random() - 0.5) * 200,
        vy: 90 + Math.random() * 160,
        vida: 1,
        giro: Math.random() * 6,
        cor: CORES_FLORES[k % CORES_FLORES.length],
      });
    }
  }

  // ---------- Parada: faz uma gracinha, respira e pasta ----------
  function pararDeComer() {
    parado = 0;
    pastaDesde = -1;
    pastaQuadro = -1;
    gracinha = -1;
    gracinhaQuadro = -1;
    gracinhaEm = 0;
  }

  const montinhosNaTela = () => montinhos.filter((m) => X(m.x) > -60 && X(m.x) < W + 60).length;

  function cuidarDaParada(dt, segurando) {
    const quieta = bicho.noChao && batida < 0 && bicho.vx < 0.5 && !segurando;
    if (!quieta) {
      if (parado > 0 || gracinha >= 0) pararDeComer();
      return;
    }
    parado += dt;

    // A gracinha vem logo que ela para; só espera a voz terminar, para não falarem juntas.
    // Com montinho demais na tela, em vez de mais um cocô vem o pum.
    const hora = Math.max(gracinhaEm, aprendeuCorrer ? GRACINHA_APOS : GRACINHA_NO_COMECO);
    if (gracinha < 0 && parado >= hora && (!falandoAgora() || parado >= hora + ESPERA_A_VOZ)) {
      gracinha = 0;
      gracinhaQuadro = -1;
      nuvem = 0;
      qualGracinha = animal.gracinhas[vezDaGracinha];
      if (qualGracinha === "coco" && montinhosNaTela() >= MAX_MONTINHOS) qualGracinha = "pum";
    }
    if (gracinha >= 0) {
      gracinha += dt;
      const q = quadroDaSequencia(GRACINHAS[qualGracinha].quadros, gracinha);
      if (q !== gracinhaQuadro && q >= 0) {
        gracinhaQuadro = q;
        mudouAGracinha(q);
      }
      if (qualGracinha === "pum" && q === 1) soltarNuvem(dt);
      if (qualGracinha === "lama" && q === 2) espirrarLama(dt);
      if (q < 0) {
        gracinha = -1;
        gracinhaQuadro = -1;
        gracinhaEm = parado + GRACINHA_ESPERA;
        pastaDesde = tempo; // volta a pastar, abaixando a cabeça de novo
        pastaQuadro = -1;
      }
      return;
    }

    if (parado >= RESPIRA && animal.sprites.pasta) {
      if (pastaDesde < 0) pastaDesde = tempo;
      const e = tempo - pastaDesde;
      const k = quadroDaSequencia(QUADROS_PASTA, (e - PASTA_ABAIXA) % CICLO_PASTA);
      const q = e < PASTA_ABAIXA ? 0 : 1 + (k < 0 ? QUADROS_PASTA.length - 1 : k);
      if (q !== pastaQuadro) {
        pastaQuadro = q;
        if (q === 1) soltarCapim(false);
        if (q === 2) {
          musica.efeito("mastigar");
          soltarCapim(true);
        }
      }
    }
  }

  // O que acontece (som, montinho, terra voando) quando a gracinha passa para o momento `q`
  function mudouAGracinha(q) {
    const desenho = desenhoDaGracinha(qualGracinha, q);
    if (desenho === 0 && qualGracinha === "lama") abrirPoca();
    if (desenho === 1) {
      if (qualGracinha === "coco" || qualGracinha === "pum") musica.efeito("pum");
      if (qualGracinha === "coice") {
        musica.efeito("coice");
        soltarTerra(-0.24, -1);
      }
      if (qualGracinha === "focinhar") {
        musica.efeito("fucar");
        soltarTerra(0.4, 0.4, 5);
      }
      if (qualGracinha === "lama") {
        musica.gravacao(...SONS.lama); // sai sozinho, sem toque: no iPhone só toca por aqui
        soltarLama(14);
      }
    }
    if (desenho === 2) {
      if (GRACINHAS[qualGracinha].chama) musica.gravacao(animal.audioSom[0]);
      if (qualGracinha === "coco") soltarMontinho();
      // A vez só passa quando ele fez mesmo: se saiu correndo no meio, na próxima parada tenta de novo
      vezDaGracinha = (animal.gracinhas.indexOf(qualGracinha) + 1) % animal.gracinhas.length;
    }
    // Os cascos batem no chão quando ele volta do coice, de empinar ou da lama (fuçando, não saem do lugar)
    if (desenho === 3 && qualGracinha !== "focinhar") {
      musica.passo(0, 1);
      depois(() => musica.passo(1, 1), 70);
    }
  }

  // Terra e capim que voam: das patas de trás no coice, do focinho quando o porco fuça. `onde` é o
  // lugar no corpo (-0,5 = rabo, 0,5 = focinho) e `lado`, para onde e com que força vão (-1 = para trás)
  function soltarTerra(onde, lado, quantos = 12) {
    const { terra } = cenario();
    const forca = Math.abs(lado);
    for (let k = 0; k < quantos; k++) {
      particulas.push({
        tipo: k % 3 === 0 ? "capim" : "lama",
        x: bicho.x + (onde + (Math.random() - 0.5) * 0.12) * tamanhoDoBicho(),
        y: 4 + Math.random() * 10,
        vx: lado * (90 + Math.random() * 170),
        vy: (110 + Math.random() * 190) * (0.4 + 0.6 * forca),
        vida: 0.9,
        giro: Math.random() * 6,
        cor: k % 3 === 0 ? CORES_CAPIM[k % CORES_CAPIM.length] : terra[k % 2],
      });
    }
  }

  // O montinho cai de trás do bicho e fica no pasto (quando ela voltar a correr, ele fica para trás)
  function soltarMontinho() {
    let x = bicho.x - 0.28 * tamanhoDoBicho();
    for (let k = 0; k < 6 && montinhos.some((m) => Math.abs(m.x - x) < 26); k++) x -= 30;
    // Pertinho da beirada do paredão, ele cai lá embaixo
    const base = nivel.altoEm(x);
    montinhos.push({ x, h: 52 + bicho.piso - base, base, vy: 0, pousou: -1 });
    if (montinhos.length > 12) montinhos.shift();
  }

  // A poça de lama que se abre embaixo do porco e fica no pasto (rolou de novo no mesmo lugar: é a mesma)
  function abrirPoca() {
    if (pocas.some((p) => Math.abs(p.x - bicho.x) < 40)) return;
    pocas.push({ x: bicho.x, base: bicho.piso, abriu: tempo });
    if (pocas.length > 12) pocas.shift();
  }

  // Gotinhas de lama pulando dos dois lados dele
  function soltarLama(quantas) {
    for (let k = 0; k < quantas; k++) {
      const lado = Math.random() < 0.5 ? -1 : 1;
      particulas.push({
        tipo: "lama",
        x: bicho.x + lado * (0.36 + Math.random() * 0.12) * tamanhoDoBicho(), // das beiradas, para não tapar a carinha
        y: 2 + Math.random() * 8,
        vx: lado * (20 + Math.random() * 90),
        vy: 110 + Math.random() * 170,
        vida: 1,
        giro: 0,
        cor: CORES_LAMA[k % 2],
      });
    }
  }
  function espirrarLama(dt) {
    nuvem += dt * 11;
    for (; nuvem >= 1; nuvem--) soltarLama(1);
  }

  // De costas na lama ele balança para lá e para cá (devagar no começo e no fim, para não dar tranco)
  function roladinha() {
    if (gracinha < 0 || qualGracinha !== "lama") return 0;
    const [abaixa, deita, rola] = GRACINHAS.lama.quadros;
    const t = gracinha - abaixa - deita;
    if (t < 0 || t > rola) return 0;
    return ROLADINHA * Math.sin((Math.PI * 2 * 3 * t) / rola) * Math.min(1, t / 0.3, (rola - t) / 0.3);
  }

  // A nuvenzinha verde que sai de trás do bicho enquanto o pum faz barulho
  function soltarNuvem(dt) {
    nuvem += dt * 16;
    for (; nuvem >= 1; nuvem--) {
      particulas.push({
        tipo: "poeira",
        x: bicho.x - 0.36 * tamanhoDoBicho() + (Math.random() - 0.5) * 10,
        y: 0.3 * tamanhoDoBicho() + (Math.random() - 0.5) * 14,
        vx: -70 - Math.random() * 60,
        vy: 6 + Math.random() * 34,
        vida: 1,
        tam: 7 + Math.random() * 5,
        giro: 0,
        cor: "rgba(178, 205, 96, 0.9)",
      });
    }
  }

  // Quanto o pum levanta o bicho do chão agora (só no desenho: ele continua "no chão")
  function pulinhoDoPum() {
    if (gracinha < 0 || qualGracinha !== "pum") return 0;
    const t = gracinha - GRACINHAS.pum.quadros[0];
    const p = PULINHOS_PUM.find(([comeco, dura]) => t >= comeco && t < comeco + dura);
    return p ? p[2] * Math.sin((Math.PI * (t - p[0])) / p[1]) : 0;
  }

  // Pedacinhos de capim: quando ela arranca (saem do chão) e quando mastiga (caem da boca)
  function soltarCapim(mastigando) {
    const x = bicho.x + (mastigando ? 0.36 : 0.34) * tamanhoDoBicho();
    const y = mastigando ? 0.2 * tamanhoDoBicho() : 6;
    for (let k = 0; k < (mastigando ? 3 : 5); k++) {
      particulas.push({
        tipo: "capim",
        x: x + (Math.random() - 0.5) * 16,
        y,
        vx: (Math.random() - 0.3) * 70,
        vy: mastigando ? 10 + Math.random() * 40 : 70 + Math.random() * 90,
        vida: 0.7,
        giro: Math.random() * 6,
        cor: CORES_CAPIM[k % CORES_CAPIM.length],
      });
    }
  }

  // ---------- Letras ----------
  function pegarLetra(l, deOnde) {
    l.pega = true;
    const slot = slots.find((sl) => sl.letra === l.letra && !sl.reservado);
    if (!slot) return;
    slot.reservado = true;
    const caixa = slot.el.getBoundingClientRect();
    const base = raiz.getBoundingClientRect();
    voando.push({
      figura: img(letraViva(l.letra, slot.i)),
      slot,
      de: deOnde,
      para: [caixa.left - base.left + caixa.width / 2, caixa.top - base.top + caixa.height / 2],
      tam0: LETRA * s,
      tam1: caixa.width * 1.9, // a letra ocupa ~47% da imagem: assim ela enche o quadradinho
      t: 0,
    });
    musica.efeito("letra");
    falar(`Pegou a letra ${l.letra}!`);
  }

  function encherQuadradinho(slot) {
    slot.figura.src = letraViva(slot.letra, slot.i);
    slot.el.classList.add("cheio");
    if (slots.every((sl) => sl.el.classList.contains("cheio"))) palavraEl.classList.add("completa");
  }

  // A letra que ficou para trás volta mais para a frente, no chão, longe dos obstáculos
  function devolverLetra(l) {
    const longeDeTudo = (x) =>
      nivel.obstaculos.every((o) => Math.abs(o.x - x) > 230 * rapidez) &&
      nivel.pulapulas.every((f) => x < f.x - 60 || x > f.x + 420 * rapidez) && // depois da flor ela passa voando por cima
      nivel.degraus.every((d) => x < d.x - 170 || x > d.x + 130) &&
      nivel.letras.every((o) => o === l || o.pega || Math.abs(o.x - x) > 200);
    let novo = -1;
    for (let x = bicho.x + 520 * rapidez; x < nivel.bandeira - 220; x += 40) {
      if (longeDeTudo(x)) {
        novo = x;
        break;
      }
    }
    if (novo < 0) novo = Math.min(bicho.x + 280, nivel.bandeira - 120);
    l.x = novo;
    l.y = 85;
    l.alto = nivel.altoEm(novo);
    l.voltou = tempo;
  }

  // ---------- Mastro, celeiro e festa ----------
  function tocarMastro() {
    mudarFase("bandeira");
    estrelas = bicho.h >= 140 ? 3 : bicho.h >= 60 ? 2 : 1;
    contatoMastro = tempo;
    guardarEstrelas(chaveDoNivel(etapa, nivelN), estrelas);
    bicho.x = nivel.bandeira - 70;
    bicho.vx = 0;
    bicho.vy = 0;
    inclinacao = 0;
    chamarPular(false);
    correrBtn.classList.remove("chamando");
    efeito("festa");
    soltarConfete(nivel.bandeira, MASTRO, 70);
    // Se ainda faltar alguma letra, ela voa sozinha para o lugar: a palavra sempre fica completa
    nivel.letras.forEach((l) => {
      if (!l.pega) pegarLetraSemFalar(l);
    });
    depois(() => mudarFase("celeiro"), 1900);
  }

  function pegarLetraSemFalar(l) {
    l.pega = true;
    const slot = slots.find((sl) => sl.letra === l.letra && !sl.reservado);
    if (!slot) return;
    slot.reservado = true;
    const caixa = slot.el.getBoundingClientRect();
    voando.push({
      figura: img(letraViva(l.letra, slot.i)),
      slot,
      de: [X(nivel.bandeira), naTela(nivel.topo + MASTRO)],
      para: [caixa.left + caixa.width / 2, caixa.top + caixa.height / 2],
      tam0: LETRA * s * 0.6,
      tam1: caixa.width * 1.9,
      t: 0,
    });
  }

  // Depois deste nível: o próximo da mesma fase; no último, a fase seguinte (null = acabou tudo)
  function oQueVemDepois() {
    if (nivelN < NIVEIS_CORRIDA.length - 1) return [etapaN, nivelN + 1];
    return etapaN < FASES_CORRIDA.length - 1 ? [etapaN + 1, 0] : null;
  }

  function mostrarFinal() {
    mudarFase("final");
    musica.parar(); // a música para e entra a fanfarra
    musica.efeito("fanfarra");
    estrelasEl.textContent = "★".repeat(estrelas) + "☆".repeat(3 - estrelas);
    felizEl.src = animal.sprites.feliz;
    figuraFinal.textContent = etapa.figuraDaPalavra || etapa.figura; // a flor, o sol ou a lua: mostra o que a palavra quer dizer
    const proxima = oQueVemDepois();
    proximaBtn.hidden = !proxima;
    if (proxima) proximaBtn.textContent = proxima[0] === etapaN ? "💨 Mais rápido!" : "▶️ Próxima fase";
    // Se ela tocar em "próxima" no meio da festa, as falas que faltavam não tocam na outra fase
    const minhaFesta = ++festa;
    const naFesta = () => fase === "final" && festa === minhaFesta;
    const depoisNaFesta = (fn, ms) => depois(() => naFesta() && fn(), ms);
    palavraFinal.innerHTML = "";
    silabasEl.innerHTML = "";
    const letrasEl = [...palavraDaVez()].map((l, i) => {
      const figura = document.createElement("img");
      figura.src = letraViva(l, i);
      figura.alt = l;
      figura.draggable = false;
      figura.style.animationDelay = `${i * 0.12}s`;
      palavraFinal.append(figura);
      return figura;
    });
    let comeco = 0;
    const todasSilabas = etapa.silabas || animal.silabas;
    // Palavra de uma sílaba só (FLOR, SOL): não tem o que separar, vai direto para a palavra inteira
    const silabas = (todasSilabas.length > 1 ? todasSilabas : []).map((sil, k) => {
      if (k > 0) {
        const ponto = document.createElement("span");
        ponto.className = "ponto";
        ponto.textContent = "•";
        silabasEl.append(ponto);
      }
      const el = document.createElement("span");
      el.className = "silaba";
      el.textContent = sil;
      silabasEl.append(el);
      const letras = letrasEl.slice(comeco, comeco + sil.length);
      comeco += sil.length;
      return { el, letras, texto: sil };
    });

    const acender = (lista) => {
      letrasEl.forEach((f) => f.classList.remove("acesa"));
      silabas.forEach((sl) => sl.el.classList.remove("acesa"));
      lista.forEach((el) => el.classList.add("acesa"));
    };
    // Depois da fanfarra, uma sílaba de cada vez (a voz fala), depois a palavra inteira e o som do bicho
    const COMECO_SILABAS = 1100;
    silabas.forEach((sl, k) => {
      depoisNaFesta(() => {
        acender([sl.el, ...sl.letras]);
        falar(sl.texto.toLowerCase());
      }, COMECO_SILABAS + k * 1100);
    });
    const somDoBicho = (ms) => depoisNaFesta(() => tocarPrimeira(animal.audioSom, 0.8, () => {}), ms);
    depoisNaFesta(() => {
      acender([...letrasEl, ...silabas.map((sl) => sl.el)]);
      if (etapa.fala) {
        falar(etapa.fala);
        somDoBicho(1500);
        return;
      }
      tocarPrimeira(animal.audioNome, 0.9, (tocou) => {
        if (!naFesta()) return;
        if (!tocou) falar(`${animal.nome}!`);
        somDoBicho(tocou ? 200 : 1300);
      });
    }, COMECO_SILABAS + silabas.length * 1100 + 200);
  }

  // ---------- Confete ----------
  function soltarConfete(x, y, quantos) {
    for (let k = 0; k < quantos; k++) {
      const angulo = Math.random() * Math.PI;
      const forca = 160 + Math.random() * 260;
      particulas.push({
        tipo: "confete",
        x,
        y,
        vx: Math.cos(angulo) * forca,
        vy: Math.sin(angulo) * forca + 120,
        vida: 2.4,
        giro: Math.random() * 6,
        cor: CORES_CONFETE[k % CORES_CONFETE.length],
      });
    }
  }

  // ---------- Atualização ----------
  let ultimaChamada = false;
  let velMostrada = -1;
  let ritmoMostrado = "";
  let segurandoMostrado = false;

  function atualizar(dt) {
    tempo += dt;
    if (escolhendo()) camX += 25 * dt; // o pasto passa devagarinho atrás da escolha
    if (fase === "jogando") correr(dt);
    if (fase === "bandeira") {
      bicho.h = Math.max(0, bicho.h - 280 * dt); // escorrega pelo mastro até o chão
      bandeiraAltura = Math.max(36, bandeiraAltura - 260 * dt); // e a bandeira desce
    }
    if (fase === "celeiro") andarAteOCeleiro(dt);
    if (fase === "final" && particulas.length < 140) {
      // chuva de confete na festa
      for (let k = 0; k < 2; k++) {
        particulas.push({
          tipo: "confete",
          x: camX + Math.random() * vistaL,
          y: chao / s + 20,
          vx: (Math.random() - 0.5) * 60,
          vy: -40 - Math.random() * 60,
          vida: 4,
          giro: Math.random() * 6,
          cor: CORES_CONFETE[Math.floor(Math.random() * CORES_CONFETE.length)],
        });
      }
    }
    if (fase === "jogando" || fase === "bandeira" || fase === "celeiro") seguirComACamera(dt);
    tremor = Math.max(0, tremor - dt);

    particulas.forEach((p) => {
      if (p.base === undefined) p.base = bicho ? bicho.piso : 0; // nasce sempre perto do bicho
      p.vida -= dt;
      if (p.tipo === "poeira") {
        // a poeirinha sobe devagar, espalha e some
        p.vx *= 1 - dt * 3;
        p.vy *= 1 - dt * 2;
        p.tam += 22 * dt;
      } else {
        p.vy -= (p.tipo === "confete" || p.tipo === "petala" ? 260 : p.tipo === "capim" ? 520 : 900) * dt;
      }
      if (p.tipo === "confete") {
        p.vx *= 1 - dt * 0.8;
        p.vy = Math.max(p.vy, -120); // cai devagar, balançando
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.giro += dt * 8;
    });
    particulas = particulas.filter((p) => p.vida > 0 && p.y > -20);

    // Os montinhos que estão caindo
    montinhos.forEach((m) => {
      if (m.pousou >= 0) return;
      m.vy -= GRAVIDADE * dt;
      m.h += m.vy * dt;
      if (m.h <= 0) {
        m.h = 0;
        m.pousou = tempo;
        musica.efeito("plop");
      }
    });

    voando.forEach((v) => {
      v.t += dt / 0.55;
      if (v.t >= 1 && !v.chegou) {
        v.chegou = true;
        encherQuadradinho(v.slot);
      }
    });
    voando = voando.filter((v) => v.t < 1);

    atualizarBotoes();

    // Música: o andamento acompanha o bicho e ela abaixa quando alguém fala
    const andando = escalada ? 130 : bicho && (fase === "jogando" || fase === "celeiro") ? Math.abs(bicho.vx) : 0;
    musica.ritmo(bpmDaVelocidade(andando) + NIVEIS_CORRIDA[nivelN].bpm * limitar(andando / VEL_MAX, 0, 1));
    musica.abaixar(falandoAgora() || gracinha >= 0); // na gracinha também, para dar para ouvir o pum, o "muuu" e o relincho
    musica.atualizar();
  }

  // O velocímetro em volta do CORRER, a cor dele (andando/trotando/correndo) e o botão afundado
  function atualizarBotoes() {
    const v = fase === "jogando" && bicho ? limitar(bicho.vx / VEL_MAX, 0, 1) : 0;
    if (Math.abs(v - velMostrada) > 0.004) {
      velMostrada = v;
      correrBtn.style.setProperty("--vel", v.toFixed(3));
    }
    const vx = v * VEL_MAX;
    const ritmo = vx < 3 ? "parado" : vx < VEL_TROTE - 25 ? "anda" : vx < 205 ? "trota" : "corre";
    if (ritmo !== ritmoMostrado) {
      ritmoMostrado = ritmo;
      correrBtn.dataset.ritmo = ritmo;
    }
    const segurando = fase === "jogando" && segurandoCorrer();
    if (segurando !== segurandoMostrado) {
      segurandoMostrado = segurando;
      correrBtn.classList.toggle("segurando", segurando);
    }
  }

  // Os quadros da caminhada (ou do galope) andam junto com a velocidade (quanto mais rápido, mais
  // quadros por segundo) e o casco faz "poc" quando encosta no chão
  function avancarPasso(dt, vezes = 1) {
    // Para voltar a andar precisa ficar um pouco mais lento: assim não fica trocando no limite
    const rapido = !!animal.sprites.galope && bicho.vx > (galopando ? VEL_GALOPE - 25 : VEL_GALOPE);
    if (rapido !== galopando) {
      galopando = rapido;
      bicho.passo = 0;
      ultimoQuadro = 0;
    }
    bicho.passo += dt * QPS_TROTE * (bicho.vx / VEL_TROTE) * vezes * (galopando ? PASSO_DO_GALOPE : 1);
    const q = Math.floor(bicho.passo);
    if (q !== ultimoQuadro) {
      ultimoQuadro = q;
      const cascos = galopando ? CASCOS_GALOPANDO : CASCOS_ANDANDO;
      const qual = cascos.indexOf(q % (galopando ? animal.sprites.galope : animal.sprites.walk).length);
      if (qual >= 0) musica.passo(qual % 2, limitar(0.45 + bicho.vx / VEL_MAX / 1.8, 0.45, 1));
    }
  }

  // O botão PULAR (ou ESCALAR) chama quando é a hora dele
  function chamarPular(sim) {
    if (sim === ultimaChamada) return;
    ultimaChamada = sim;
    pularBtn.classList.toggle("chamando", sim);
  }

  function correr(dt) {
    if (escalada) {
      escalar(dt);
      cuidarDasLetras();
      return;
    }
    const segurando = segurandoCorrer();
    if (segurando && !aprendeuCorrer) {
      aprendeuCorrer = true;
      correrBtn.classList.remove("chamando");
    }

    // Velocidade: segurando sobe em rampa; soltou, vai parando (no ar não freia)
    if (batida >= 0) {
      batida += dt;
      if (batida < 0.22) bicho.x -= 75 * (1 - batida / 0.22) * dt; // escorrega um tiquinho para trás
      bicho.vx = 0;
      if (batida >= DURA_BATEU) batida = -1; // levantou: pronta para correr de novo
    } else if (segurando) {
      bicho.vx = Math.min(VEL_MAX, bicho.vx + acelerar(bicho.vx) * dt);
    } else if (bicho.noChao) {
      bicho.vx = Math.max(0, bicho.vx - frear(bicho.vx) * dt);
    }
    // `vx` vai sempre de 0 a VEL_MAX (botão, música e poeira dependem disso); o nível só faz o
    // pasto passar mais depressa
    bicho.x += bicho.vx * rapidez * dt;

    // Pulo e queda
    if (!bicho.noChao) {
      bicho.vy -= GRAVIDADE * dt;
      bicho.h += bicho.vy * dt;
      if (bicho.h <= 0) {
        bicho.h = 0;
        bicho.vy = 0;
        bicho.noChao = true;
        bicho.pulou = false;
      }
    }
    if (bicho.noChao) bicho.ultimoChao = tempo;

    // Encostou no paredão (andando ou no meio de um pulo): gruda nele
    const paredao = nivel.degraus[bicho.degrau];
    if (paredao && bicho.x >= paredao.x - ENCOSTA) {
      agarrar(paredao);
      return;
    }
    tentarPular();

    if (bicho.noChao && bicho.vx > 3) avancarPasso(dt, rapidez);

    // Correndo no máximo: inclina para a frente e solta poeirinha dos cascos de trás
    const rapido = limitar((bicho.vx - 200) / (VEL_MAX - 200), 0, 1);
    inclinacao += ((bicho.noChao ? rapido * INCLINA_MAX : 0) - inclinacao) * Math.min(1, dt * 6);
    if (bicho.noChao && bicho.vx > 185) {
      poeira += dt * (bicho.vx - 170) * 0.14;
      for (; poeira >= 1; poeira--) {
        particulas.push({
          tipo: "poeira",
          x: bicho.x - 0.2 * tamanhoDoBicho() + (Math.random() - 0.5) * 24,
          y: 3 + Math.random() * 6,
          vx: -30 - Math.random() * 50,
          vy: 25 + Math.random() * 35,
          vida: 0.55,
          tam: 6 + Math.random() * 4,
          giro: 0,
          cor: "rgba(190, 150, 105, 0.95)",
        });
      }
    }

    cuidarDaParada(dt, segurando);

    // Flor pula-pula: pisou (andando ou caindo em cima), pula bem alto
    const flor = batida < 0 && bicho.h < 22 && bicho.vy <= 0 && nivel.pulapulas.find((f) => Math.abs(bicho.x - f.x) < ALCANCE_FLOR && tempo - f.usada > 0.6);
    if (flor) pularNaFlor(flor);

    // O fardo redondo rola para lá e para cá, mas só enquanto ela anda (parada, ele espera: não
    // pode vir bater nela enquanto ela pasta)
    nivel.obstaculos.forEach((o) => {
      if (!rola(o) || o.batida !== undefined || bicho.vx < 5) return;
      o.volta += dt * 1.3;
      o.x = o.x0 + Math.sin(o.volta) * VAIVEM_ROLO;
    });

    // Obstáculos: a área que bate é menor que o desenho e só conta se ele estiver baixinho
    // (passando raspando por cima, conta como passou: é para ser fácil)
    for (const o of nivel.obstaculos) {
      if (o.passou) continue;
      const dx = bicho.x - o.x;
      const alcance = o.largura * 0.35 + METADE_BICHO;
      // Pulou e já está chegando no meio do obstáculo: passou, mesmo que desça antes do fim dele
      if (dx > alcance || (!bicho.noChao && dx > -alcance * 0.2)) {
        o.passou = true;
        continue;
      }
      if (Math.abs(dx) < alcance && bicho.h < Math.max(3, o.altura * 0.5)) {
        bater(o);
        break;
      }
    }
    nivel.obstaculos.forEach((o) => {
      if (o.batida !== undefined && !molhado(o)) o.caindo = Math.min(1, o.caindo + dt * 3);
    });

    cuidarDasLetras();

    // Mastro da bandeira
    if (bicho.x + 70 >= nivel.bandeira) {
      tocarMastro();
      return;
    }

    // O botão PULAR chama quando ela está andando, vem um obstáculo e ela ainda não pulou
    const proximo = nivel.obstaculos.find((o) => !o.passou && o.x > bicho.x);
    // (devagar o pulo é curtinho: chama mais de perto, senão ela cairia antes do obstáculo)
    const deLonge = 320 * rapidez * Math.max(0.35, bicho.vx / VEL_MAX);
    // O que rola pode ir para longe durante o pulo: chama um tiquinho depois, para ela não cair em cima
    const falta = proximo ? proximo.x - bicho.x + (rola(proximo) ? VAIVEM_ROLO : 0) : Infinity;
    const chamar = falta < deLonge && tempo - ultimoPulo > 1.5 && bicho.vx > 20 && batida < 0;
    chamarPular(chamar);
  }

  // Pega com folga: perto na horizontal e na altura do corpo. Escalando, só quando chega pertinho
  // (a letra do paredão é o prêmio por subir)
  function cuidarDasLetras() {
    const alto = bicho.piso + bicho.h;
    const alcance = escalada ? 115 : 180;
    for (const l of nivel.letras) {
      if (l.pega) continue;
      const altoDaLetra = l.alto + l.y;
      if (Math.abs(bicho.x - l.x) < 95 && altoDaLetra > alto - 60 && altoDaLetra < alto + alcance) {
        pegarLetra(l, [X(l.x), naTela(altoDaLetra)]);
      } else if (l.x < bicho.x - 170) {
        devolverLetra(l);
      }
    }
  }

  function andarAteOCeleiro(dt) {
    bicho.vx = 135;
    bicho.x += bicho.vx * dt;
    bicho.h = 0;
    avancarPasso(dt);
    const porta = nivel.celeiro + PORTA * CELEIRO;
    bicho.alpha = limitar(1 - (bicho.x - (porta - 40)) / 90, 0, 1); // vai sumindo pela porta
    if (bicho.alpha === 0 && !terminando) {
      terminando = true;
      depois(mostrarFinal, 500);
    }
  }

  function seguirComACamera(dt) {
    // O bicho fica a 30% da tela desde o começo (parado no começo, ele não pode ficar atrás do CORRER)
    const fim = Math.max(-vistaL, nivel.fim - vistaL);
    const alvo = limitar(bicho.x - vistaL * 0.3, -vistaL, fim);
    camX += (alvo - camX) * Math.min(1, dt * 5);
    camY += (bicho.piso + (escalada ? escalada.u : 0) - camY) * Math.min(1, dt * 4);
  }

  // ---------- Desenho ----------
  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    // Tremidinha da batida: mexe a câmera e o chão um pouquinho (sem abrir buraco nas bordas)
    const camSalva = camX;
    const chaoSalvo = chao;
    if (tremor > 0) {
      const forca = (tremor / TREMOR) * 7;
      camX += ((Math.random() * 2 - 1) * forca) / s;
      chao += (Math.random() * 2 - 1) * forca * 0.6;
    }
    desenharCeu();
    // Subindo a montanha, o que está longe desce devagarinho (as nuvens, um pouco mais)
    const longe = (quanto, desenharLonge) => noAlto(camY * (1 - quanto), desenharLonge);
    const { morros, enfeites } = cenario();
    const montanha = enfeites.includes("montanhas");
    longe(0.3, desenharNuvens);
    if (montanha) longe(0.1, desenharPicos);
    longe(0.2, () => desenharMorro(0.2, 150, 50, 0.004, morros[0]));
    longe(0.35, () => desenharMorro(0.45, 80, 34, 0.007, morros[1]));
    if (!montanha) desenharCercasDoFundo();
    if (enfeites.includes("trigo")) desenharTrigo();
    if (montanha) desenharMontanha();
    else desenharChao();
    if (enfeites.includes("flores")) desenharFloresDoCampo();
    if (nivel && !escolhendo()) {
      noAlto(nivel.topo, desenharCeleiro);
      noAlto(nivel.topo, desenharMastro);
      nivel.pulapulas.forEach(desenharPulaPula);
      nivel.obstaculos.forEach((o) => noAlto(o.alto, () => desenharObstaculo(o)));
      desenharMontinhos();
      desenharPocas();
      nivel.letras.forEach((l) => noAlto(l.alto, () => desenharLetra(l)));
      desenharParticulas((p) => p.tipo === "poeira");
      if (fase !== "final") noAlto(bicho.piso, escalada ? desenharEscalando : desenharBicho);
      noAlto(nivel.topo, desenharEstrelasDoMastro);
    }
    if (enfeites.includes("neve")) desenharNeve();
    if (enfeites.includes("borboletas")) desenharBorboletas();
    if (enfeites.includes("vagalumes")) desenharVagalumes();
    desenharParticulas((p) => p.tipo !== "poeira");
    camX = camSalva;
    chao = chaoSalvo;
    desenharVoando();
  }

  function desenharCeu() {
    const g = ctx.createLinearGradient(0, 0, 0, chao);
    const { ceu, astro, enfeites } = cenario();
    g.addColorStop(0, ceu[0]);
    g.addColorStop(1, ceu[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (enfeites.includes("estrelas")) desenharEstrelasDoCeu();
    if (astro === "poente") return desenharSolPoente();
    if (astro === "lua") return desenharLua();
    // Sol
    const sx = W * 0.84;
    const sy = Math.min(chao * 0.28, 150);
    const r = 34 * s;
    const brilho = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 2.6);
    brilho.addColorStop(0, "rgba(255, 241, 150, 0.6)");
    brilho.addColorStop(1, "rgba(255, 241, 150, 0)");
    ctx.fillStyle = brilho;
    ctx.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
    ctx.fillStyle = "#ffe066";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Solzão do fim da tarde, quase se escondendo atrás do morro
  function desenharSolPoente() {
    const sx = W * 0.7;
    const sy = Y(215);
    const r = 66 * s;
    const brilho = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 3.2);
    brilho.addColorStop(0, "rgba(255, 238, 150, 0.75)");
    brilho.addColorStop(1, "rgba(255, 200, 120, 0)");
    ctx.fillStyle = brilho;
    ctx.fillRect(sx - r * 3.2, sy - r * 3.2, r * 6.4, r * 6.4);
    ctx.fillStyle = "#ffdd55";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharLua() {
    const sx = W * 0.84;
    const sy = Math.min(chao * 0.3, 160);
    const r = 38 * s;
    const brilho = ctx.createRadialGradient(sx, sy, r * 0.7, sx, sy, r * 3);
    brilho.addColorStop(0, "rgba(255, 250, 210, 0.45)");
    brilho.addColorStop(1, "rgba(255, 250, 210, 0)");
    ctx.fillStyle = brilho;
    ctx.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6);
    ctx.fillStyle = "#fff6cf";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(214, 200, 150, 0.6)";
    [[-0.35, -0.2, 0.2], [0.25, 0.3, 0.26], [0.35, -0.38, 0.13], [-0.25, 0.48, 0.12]].forEach(([dx, dy, k]) => {
      ctx.beginPath();
      ctx.arc(sx + dx * r, sy + dy * r, k * r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function desenharEstrelasDoCeu() {
    ctx.fillStyle = "#fffbe6";
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(tempo * (0.6 + sorte(i + 30)) + i)); // piscando
      ctx.beginPath();
      ctx.arc(sorte(i + 10) * W, sorte(i + 20) * chao * 0.72, (1 + sorte(i + 40) * 1.6) * Math.max(0.8, s), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function desenharNuvens() {
    const vao = vistaL + 600;
    ctx.fillStyle = cenario().nuvem;
    for (let i = 0; i < 9; i++) {
      const base = i * 330 + sorte(i) * 200;
      const px = ((((base - camX * 0.12 - tempo * 9) % vao) + vao) % vao) - 300;
      const altura = 260 + sorte(i + 50) * 700;
      const tam = (0.7 + sorte(i + 99) * 0.7) * s;
      const cx = px * s;
      const cy = Y(altura);
      if (cy < -80) continue;
      // Um desenho só (e não bolinha por bolinha), para a nuvem transparente da noite não ficar manchada
      ctx.beginPath();
      [[0, 0, 34], [32, 6, 26], [-32, 8, 24], [12, -18, 26], [-12, -14, 22]].forEach(([dx, dy, r]) => {
        ctx.moveTo(cx + (dx + r) * tam, cy + dy * tam);
        ctx.arc(cx + dx * tam, cy + dy * tam, r * tam, 0, Math.PI * 2);
      });
      ctx.fill();
    }
  }

  function desenharMorro(par, base, amp, freq, cor) {
    ctx.fillStyle = cor;
    const fundo = Math.max(H, chao + 2);
    ctx.beginPath();
    ctx.moveTo(0, fundo);
    for (let px = 0; px <= W + 16; px += 16) {
      const wx = camX * par + px / s;
      const y = base + amp * (0.6 * Math.sin(wx * freq) + 0.4 * Math.sin(wx * freq * 2.3 + 1.7));
      ctx.lineTo(px, Y(y));
    }
    ctx.lineTo(W, fundo);
    ctx.closePath();
    ctx.fill();
  }

  function desenharCercasDoFundo() {
    const cerca = imgDoFundo(IMG_CERCA);
    if (!cerca) return;
    const alt = 58;
    const larg = (alt * 400) / 260;
    const des = camX * 0.8;
    const primeira = Math.floor(des / larg) - 1;
    ctx.globalAlpha = 0.85;
    for (let k = primeira; (k * larg - des) * s < W + larg * s; k++) {
      const px = (k * larg - des) * s;
      ctx.drawImage(cerca, px, Y(16) - alt * s, larg * s + 1, alt * s);
    }
    ctx.globalAlpha = 1;
  }

  function desenharChao(grama = cenario().grama, comCapim = true) {
    // Terra
    const g = ctx.createLinearGradient(0, chao, 0, H);
    const { terra, pedrinha } = cenario();
    g.addColorStop(0, terra[0]);
    g.addColorStop(1, terra[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, chao, W, H - chao);
    // Faixa de grama
    ctx.fillStyle = grama[0];
    ctx.fillRect(0, chao - 2 * s, W, 16 * s);
    ctx.fillStyle = grama[1];
    ctx.fillRect(0, chao - 2 * s, W, 5 * s);
    // Pedrinhas na terra
    ctx.fillStyle = pedrinha;
    const passo = 70;
    for (let k = Math.floor(camX / passo) - 1; (k * passo - camX) * s < W + 40; k++) {
      if (sorte(k) < 0.45) continue;
      const px = X(k * passo + sorte(k + 7) * 40);
      const py = chao + (24 + sorte(k + 3) * 60) * s;
      if (py > H - 4) continue;
      ctx.beginPath();
      ctx.ellipse(px, py, (4 + sorte(k + 1) * 5) * s, (3 + sorte(k + 2) * 2) * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tufinhos de capim
    const tufo = comCapim && imgDoFundo(IMG_TUFO);
    if (tufo) {
      const vao = 190;
      for (let k = Math.floor(camX / vao) - 1; (k * vao - camX) * s < W + 60; k++) {
        if (sorte(k + 400) < 0.35) continue;
        const larg = (40 + sorte(k + 401) * 22) * s;
        const alt = (larg * 220) / 240;
        ctx.drawImage(tufo, X(k * vao + sorte(k + 402) * 90) - larg / 2, chao - alt * 0.85, larg, alt);
      }
    }
  }

  // ---- A montanha: um patamar mais alto que o outro, com os paredões no meio ----
  function desenharMontanha() {
    const patamares = nivel && !escolhendo() ? nivel.patamares : [{ de: -Infinity, ate: Infinity, alto: 0, neve: false }];
    patamares.forEach((p) => {
      const de = Math.max(-20, Math.round(X(p.de)));
      const ate = Math.min(W + 20, Math.round(X(p.ate)));
      if (ate < -12 * s || de > W) return;
      noAlto(p.alto, () => {
        desenharPinheiros(p);
        if (chao > H) return; // já ficou lá embaixo, fora da tela
        ctx.save();
        ctx.beginPath();
        ctx.rect(de, 0, ate - de, H);
        ctx.clip();
        desenharChao(p.neve ? ["#dcebfa", "#ffffff"] : undefined, !p.neve);
        desenharPedrasDaMontanha(p);
        ctx.restore();
      });
    });
    if (!nivel || escolhendo()) return;
    nivel.degraus.forEach((d, i) => desenharParedao(d, patamares[i + 1].neve));
  }

  // Pedras dentro da montanha: ficam sempre no mesmo lugar, contadas desde o pé dela
  function desenharPedrasDaMontanha(p) {
    const vaoX = 96;
    const vaoY = 66;
    const maisAlta = Math.floor((p.alto - 96) / vaoY);
    for (let linha = maisAlta; ; linha--) {
      const py = Y(linha * vaoY - p.alto);
      if (py > H + 20) break;
      if (py < -20) continue;
      for (let k = Math.floor(camX / vaoX) - 1; (k * vaoX - camX) * s < W + 60; k++) {
        const n = k * 31 + linha * 17;
        if (sorte(n) < 0.42) continue;
        ctx.fillStyle = sorte(n + 5) < 0.5 ? "rgba(255, 255, 255, 0.13)" : "rgba(45, 55, 85, 0.13)";
        ctx.beginPath();
        ctx.ellipse(X(k * vaoX + sorte(n + 1) * 60), py + sorte(n + 2) * 26 * s, (13 + sorte(n + 3) * 15) * s, (8 + sorte(n + 4) * 7) * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // O paredão: a pedra mais escura, com degrauzinhos onde o bicho apoia os cascos
  function desenharParedao(d, neve) {
    const px = X(d.x);
    if (px < -70 * s || px > W + 20 * s) return;
    const pe = naTela(d.base);
    const alto = naTela(d.base + d.altura);
    if (alto > H || pe < 0) return;
    ctx.fillStyle = "#7b86a0";
    ctx.fillRect(px, alto, 34 * s, pe - alto);
    for (let y = 26, k = 0; y < d.altura - 30; y += 44, k++) {
      const n = Math.round(d.x) + k * 7;
      const larg = (30 + sorte(n) * 20) * s;
      ctx.fillStyle = "#98a3ba";
      caixaRedonda(px - 6 * s, naTela(d.base + y + 24), larg, 24 * s, 7 * s);
      ctx.fill();
      ctx.fillStyle = "#bcc5d6";
      caixaRedonda(px - 6 * s, naTela(d.base + y + 24), larg, 8 * s, 4 * s);
      ctx.fill();
    }
    // A beirada de cima, de grama ou de neve (com pingentes de gelo)
    const [escura, clara] = neve ? ["#dcebfa", "#ffffff"] : cenario().grama;
    if (neve) {
      ctx.fillStyle = "#cfe8fb";
      [[-7, 22], [3, 34], [13, 20], [24, 28]].forEach(([dx, tam]) => {
        forma([[px + (dx - 5) * s, alto + 10 * s], [px + (dx + 5) * s, alto + 10 * s], [px + dx * s, alto + (10 + tam) * s]]);
        ctx.fill();
      });
    }
    ctx.fillStyle = escura;
    caixaRedonda(px - 13 * s, alto - 2 * s, 56 * s, 18 * s, 8 * s);
    ctx.fill();
    ctx.fillStyle = clara;
    caixaRedonda(px - 13 * s, alto - 2 * s, 56 * s, 7 * s, 3.5 * s);
    ctx.fill();
  }

  function desenharPinheiros(p) {
    const vao = 215;
    for (let k = Math.floor(camX / vao) - 1; (k * vao - camX) * s < W + 80; k++) {
      if (sorte(k + 900) < 0.3) continue;
      const x = k * vao + sorte(k + 910) * 110;
      if (x < p.de + 90 || x > p.ate - 60) continue;
      const px = X(x);
      const alt = (92 + sorte(k + 920) * 62) * s;
      ctx.fillStyle = "#7a5540";
      ctx.fillRect(px - 5 * s, chao - 20 * s, 10 * s, 22 * s);
      [[0.14, 0.42, 0.34], [0.38, 0.34, 0.3], [0.62, 0.25, 0.38]].forEach(([de, larg, sobe], i) => {
        const y = chao - alt * de;
        ctx.fillStyle = ["#3f7f5f", "#4a8f6b", "#559d76"][i];
        forma([[px - larg * alt * 0.8, y], [px + larg * alt * 0.8, y], [px, y - alt * sobe]]);
        ctx.fill();
        if (!p.neve) return;
        ctx.fillStyle = "#ffffff"; // a neve em cima de cada galho
        const m = 0.45;
        forma([[px - larg * alt * 0.8 * m, y - alt * sobe * (1 - m)], [px, y - alt * sobe * 0.42], [px + larg * alt * 0.8 * m, y - alt * sobe * (1 - m)], [px, y - alt * sobe]]);
        ctx.fill();
      });
    }
  }

  // As montanhas lá longe, com a ponta branquinha
  function desenharPicos() {
    const vao = 210;
    const des = camX * 0.08;
    for (let k = Math.floor(des / vao) - 2; (k * vao - des) * s < W + 260 * s; k++) {
      const cx = (k * vao + sorte(k + 600) * 90 - des) * s;
      const alt = 270 + sorte(k + 610) * 170;
      const meia = alt * 0.62;
      const lado = (h, sinal) => cx + sinal * meia * (1 - h) * s; // a beirada do pico na altura h (0 a 1)
      ctx.fillStyle = sorte(k + 620) < 0.5 ? "#a9c4dc" : "#9ab8d4";
      forma([[lado(0, -1), Y(0)], [cx, Y(alt)], [lado(0, 1), Y(0)]]);
      ctx.fill();
      ctx.fillStyle = "#f5faff";
      forma([
        [cx, Y(alt)],
        [lado(0.66, 1), Y(alt * 0.66)],
        [cx + meia * 0.14 * s, Y(alt * 0.74)],
        [cx, Y(alt * 0.62)],
        [cx - meia * 0.14 * s, Y(alt * 0.74)],
        [lado(0.66, -1), Y(alt * 0.66)],
      ]);
      ctx.fill();
    }
  }

  // Neve caindo: lá embaixo só uns floquinhos; quanto mais alto, mais neve
  function desenharNeve() {
    const subiu = nivel && nivel.topo && !escolhendo() ? limitar(camY / nivel.topo, 0, 1) : 0.2;
    const quantos = Math.round(14 + 70 * subiu);
    const volta = (v, total) => ((v % total) + total) % total;
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    for (let i = 0; i < quantos; i++) {
      const r = (2 + sorte(i + 830) * 2.6) * Math.max(0.8, s);
      const px = volta(sorte(i + 800) * W * 3 + Math.sin(tempo * 0.9 + i) * 16 - camX * 0.5 * s, W + 20) - 10;
      const py = volta(sorte(i + 810) * H * 3 + tempo * (45 + sorte(i + 820) * 45) + camY * 0.6 * s, H + 20) - 10;
      ctx.moveTo(px + r, py);
      ctx.arc(px, py, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Trigo balançando no vento, atrás do caminho
  function desenharTrigo() {
    const vao = 14;
    const primeiro = Math.floor(camX / vao) - 1;
    const hastes = [];
    for (let k = primeiro; (k * vao - camX) * s < W + 20; k++) {
      const alt = 34 + sorte(k + 700) * 24;
      hastes.push([X(k * vao + sorte(k + 710) * 8), alt, Math.sin(tempo * 1.8 + k * 0.35) * 5]);
    }
    ctx.strokeStyle = "#c99a33";
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    hastes.forEach(([px, alt, vento]) => {
      ctx.moveTo(px, chao);
      ctx.quadraticCurveTo(px, chao - alt * 0.6 * s, px + vento * s, chao - alt * s);
    });
    ctx.stroke();
    ctx.fillStyle = "#e9bd4f";
    ctx.beginPath();
    hastes.forEach(([px, alt, vento]) => {
      const cx = px + vento * s;
      const cy = chao - (alt + 6) * s;
      ctx.moveTo(cx + 3.6 * s, cy);
      ctx.ellipse(cx, cy, 3.6 * s, 9 * s, vento * 0.03, 0, Math.PI * 2);
    });
    ctx.fill();
  }

  function florzinha(cx, cy, r, cor) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      ctx.moveTo(px + r * 0.75, py);
      ctx.arc(px, py, r * 0.75, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = cor === "#ffd54f" ? "#fb8c00" : "#ffca28";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharFloresDoCampo() {
    const vao = 58;
    for (let k = Math.floor(camX / vao) - 1; (k * vao - camX) * s < W + 40; k++) {
      if (sorte(k + 500) < 0.3) continue;
      const px = X(k * vao + sorte(k + 510) * 40);
      const alt = (12 + sorte(k + 520) * 18) * s;
      const vento = Math.sin(tempo * 1.6 + k) * 2 * s;
      ctx.strokeStyle = "#4b9b4f";
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(px, chao);
      ctx.lineTo(px + vento, chao - alt);
      ctx.stroke();
      florzinha(px + vento, chao - alt, (3.6 + sorte(k + 530) * 2.2) * s, CORES_FLORES[Math.floor(sorte(k + 540) * CORES_FLORES.length)]);
    }
  }

  // Enfeites que voam: dão a volta e reaparecem do outro lado
  const voltaNaTela = (wx) => {
    const vao = vistaL + 200;
    return (((wx % vao) + vao) % vao) - 100;
  };

  function desenharBorboletas() {
    for (let i = 0; i < 4; i++) {
      const px = voltaNaTela(i * 290 + sorte(i + 60) * 150 - camX * 0.9 + Math.sin(tempo * 0.7 + i * 2) * 60 + tempo * 14) * s;
      const py = Y(150 + sorte(i + 70) * 130 + Math.sin(tempo * 1.7 + i) * 22);
      const asa = 0.25 + 0.75 * Math.abs(Math.sin(tempo * 9 + i)); // batendo as asas
      ctx.fillStyle = CORES_FLORES[(i * 2) % CORES_FLORES.length];
      [-1, 1].forEach((lado) => {
        ctx.beginPath();
        ctx.ellipse(px + lado * 7 * asa * s, py - 4 * s, 7 * asa * s, 9 * s, lado * 0.4, 0, Math.PI * 2);
        ctx.ellipse(px + lado * 5 * asa * s, py + 6 * s, 5 * asa * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#5d4037";
      ctx.beginPath();
      ctx.ellipse(px, py, 1.8 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function desenharVagalumes() {
    for (let i = 0; i < 11; i++) {
      const px = voltaNaTela(i * 131 + sorte(i + 80) * 90 - camX * 0.95 + Math.sin(tempo * 0.6 + i * 1.7) * 40) * s;
      const py = Y(30 + sorte(i + 90) * 190 + Math.sin(tempo * 1.1 + i * 2.3) * 16);
      const luz = Math.max(0, Math.sin(tempo * 1.5 + i * 1.9)); // acende e apaga
      if (luz < 0.05) continue;
      const r = 15 * s;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(240, 255, 140, ${0.95 * luz})`);
      g.addColorStop(0.25, `rgba(225, 255, 110, ${0.5 * luz})`);
      g.addColorStop(1, "rgba(220, 255, 100, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }

  // A flor pula-pula: grandona e baixinha; amassa quando ela pisa e balança até parar
  function desenharPulaPula(f) {
    const px = X(f.x);
    if (px < -100 * s || px > W + 100 * s) return;
    const t = tempo - f.usada;
    const mola = t < 0.9 ? Math.cos(t * 22) * Math.exp(-t * 5) : 0; // 1 = toda amassada
    const alt = (30 * (1 - 0.55 * mola) + Math.sin(tempo * 3 + f.x) * 1.5) * s;
    const larg = 1 + 0.18 * mola;
    // Talo e folhas
    ctx.strokeStyle = "#388e3c";
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(px, chao + 2 * s);
    ctx.lineTo(px, chao - alt);
    ctx.stroke();
    ctx.fillStyle = "#4caf50";
    [-1, 1].forEach((lado) => {
      ctx.beginPath();
      ctx.ellipse(px + lado * 20 * s, chao - 5 * s, 18 * s, 6 * s, lado * -0.35, 0, Math.PI * 2);
      ctx.fill();
    });
    // Pétalas abertas (vistas de lado) e o miolo macio, onde ela pisa
    [[-36, 3, "#f06292"], [36, 3, "#f06292"], [-20, 8, "#ec407a"], [20, 8, "#ec407a"], [0, 10, "#f06292"]].forEach(([dx, dy, cor]) => {
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.ellipse(px + dx * larg * s, chao - alt + dy * s, 20 * larg * s, 11 * s, dx * 0.008, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#ffca28";
    ctx.beginPath();
    ctx.ellipse(px, chao - alt, 34 * larg * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.beginPath();
    ctx.ellipse(px - 8 * s, chao - alt - 2 * s, 16 * larg * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharCeleiro() {
    const celeiro = imgDoFundo(IMG_CELEIRO);
    if (!celeiro) return;
    const px = X(nivel.celeiro);
    if (px > W + 20 || px + CELEIRO * s < -20) return;
    ctx.drawImage(celeiro, px, chao - CELEIRO_CHAO * CELEIRO * s, CELEIRO * s, CELEIRO * s);
    if (cenario().astro !== "lua") return;
    // De noite, uma luzinha quente na porta: é para lá que ela vai dormir
    const lx = px + PORTA * CELEIRO * s;
    const ly = chao - 50 * s;
    const r = 120 * s;
    const luz = ctx.createRadialGradient(lx, ly, 8 * s, lx, ly, r);
    luz.addColorStop(0, "rgba(255, 214, 110, 0.75)");
    luz.addColorStop(1, "rgba(255, 200, 90, 0)");
    ctx.fillStyle = luz;
    ctx.fillRect(lx - r, ly - r, r * 2, chao + 4 * s - (ly - r));
  }

  function desenharMastro() {
    const px = X(nivel.bandeira);
    if (px < -150 || px > W + 150) return;
    // Pezinho de pedra
    ctx.fillStyle = "#8d6e63";
    caixaRedonda(px - 24 * s, chao - 26 * s, 48 * s, 28 * s, 6 * s);
    ctx.fill();
    // Mastro
    const g = ctx.createLinearGradient(px - 6 * s, 0, px + 6 * s, 0);
    g.addColorStop(0, "#cfd8dc");
    g.addColorStop(0.5, "#ffffff");
    g.addColorStop(1, "#90a4ae");
    ctx.fillStyle = g;
    ctx.fillRect(px - 6 * s, Y(MASTRO), 12 * s, (MASTRO - 24) * s);
    // Bolinha dourada
    ctx.fillStyle = "#ffc107";
    ctx.beginPath();
    ctx.arc(px, Y(MASTRO) - 9 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    // Bandeira (triângulo virado para quem vem chegando), balançando no vento
    const topo = Y(bandeiraAltura);
    const ponta = 92 + Math.sin(tempo * 6) * 6;
    ctx.fillStyle = animal.corDestaque;
    ctx.beginPath();
    ctx.moveTo(px - 6 * s, topo);
    ctx.quadraticCurveTo(px - (ponta / 2) * s, topo + (8 + Math.sin(tempo * 6 + 1) * 4) * s, px - ponta * s, topo + 32 * s);
    ctx.lineTo(px - 6 * s, topo + 64 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(px - 34 * s, topo + 32 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharEstrelasDoMastro() {
    if (contatoMastro < 0) return;
    const px = X(nivel.bandeira);
    for (let i = 0; i < 3; i++) {
      const t = limitar((tempo - contatoMastro - 0.3 - i * 0.25) / 0.35, 0, 1);
      if (t <= 0) continue;
      const escala = t < 1 ? 1.4 - 0.4 * t : 1 + Math.sin(tempo * 4 + i) * 0.05;
      // Do lado direito do alto do mastro (em cima dele ficaria atrás da palavra)
      estrela(px + (62 + i * 58) * s, Y(MASTRO - 30), 25 * s * escala * Math.min(1, t * 2), i < estrelas);
    }
  }

  function estrela(cx, cy, r, cheia) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r * 0.45 : r;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = cheia ? "#ffc107" : "rgba(255, 255, 255, 0.7)";
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.strokeStyle = cheia ? "#ff8f00" : "#b0bec5";
    ctx.stroke();
  }

  function caixaRedonda(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function desenharObstaculo(o) {
    const px = X(o.x);
    const w = o.largura * s;
    if (px < -w * 2 || px > W + w * 2) return;
    if (molhado(o)) {
      const agua = o.tipo === "riacho";
      ctx.fillStyle = agua ? "#0288d1" : "#6d4c41";
      ctx.beginPath();
      ctx.ellipse(px, chao + 3 * s, w / 2, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = agua ? "#4fc3f7" : "#8d6e63";
      ctx.beginPath();
      ctx.ellipse(px - 6 * s, chao + 1 * s, w * 0.36, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.ellipse(px - 18 * s, chao, w * 0.12, 2.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const h = o.altura * s;
    ctx.save();
    // Quando ela bate, o obstáculo tomba para a frente (e deixa o caminho livre)
    ctx.translate(px + w / 2, chao);
    ctx.rotate(o.caindo * Math.PI * 0.48);
    ctx.globalAlpha = 1 - 0.45 * o.caindo;
    if (o.tipo === "fardo") desenharFardo(w, h);
    else if (o.tipo === "pilha") {
      desenharFardo(w, h * 0.53);
      ctx.translate(-w * 0.12, -h * 0.51);
      desenharFardo(w * 0.76, h * 0.49);
    } else if (o.tipo === "pedra") desenharPedra(w, h);
    else if (o.tipo === "balde") desenharBalde(w, h);
    else if (o.tipo === "carrinho") desenharCarrinho(w, h);
    else if (o.tipo === "cogumelo") desenharCogumelo(w, h);
    else if (o.tipo === "vaso") desenharVaso(w, h);
    else if (o.tipo === "lampiao") desenharLampiao(w, h);
    else if (o.tipo === "tronco") desenharTronco(w, h);
    else if (o.tipo === "abobora") desenharAbobora(w, h);
    else if (o.tipo === "rolo") desenharRolo(w / 2, (o.x - o.x0) / (o.largura / 2));
    else if (o.tipo === "bola") desenharBola(w / 2, (o.x - o.x0) / (o.largura / 2));
    else if (o.tipo === "boneco") desenharBoneco(w, h);
    else {
      const cerca = img(IMG_CERCA);
      if (cerca) ctx.drawImage(cerca, -w, -h * 1.1, w, h * 1.1);
    }
    ctx.restore();
  }

  // Os obstáculos são desenhados com o canto direito do chão no ponto (0, 0): é por ali que tombam
  function desenharFardo(w, h) {
    ctx.fillStyle = "#f2c14e";
    caixaRedonda(-w, -h, w, h, 12 * s);
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    caixaRedonda(-w + 5 * s, -h + 4 * s, w - 10 * s, 10 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = "#b9801a";
    ctx.fillRect(-w * 0.72, -h, 5 * s, h);
    ctx.fillRect(-w * 0.32, -h, 5 * s, h);
    ctx.strokeStyle = "#c8901f";
    ctx.lineWidth = 3 * s;
    caixaRedonda(-w, -h, w, h, 12 * s);
    ctx.stroke();
  }

  // Uma forma com cantos retos (ou só um risco, com `fechar` falso)
  function forma(pontos, fechar = true) {
    ctx.beginPath();
    pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (fechar) ctx.closePath();
  }
  function oval(x, y, rx, ry, cor) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharPedra(w, h) {
    const p = (lista) => lista.map(([x, y]) => [x * w, y * h]);
    ctx.lineJoin = "round"; // as pontas ficam macias
    ctx.lineWidth = 5 * s;
    // O corpo e as duas faces que pegam sol
    [
      ["#78909c", [[-0.97, 0], [-0.92, -0.48], [-0.7, -0.84], [-0.4, -0.96], [-0.14, -0.7], [-0.03, -0.28], [-0.03, 0]]],
      ["#a9bcc5", [[-0.9, -0.48], [-0.7, -0.82], [-0.42, -0.92], [-0.52, -0.5]]],
      ["#90a4ae", [[-0.38, -0.9], [-0.16, -0.68], [-0.26, -0.36], [-0.46, -0.5]]],
    ].forEach(([cor, pontos]) => {
      ctx.fillStyle = cor;
      ctx.strokeStyle = cor;
      forma(p(pontos));
      ctx.fill();
      ctx.stroke();
    });
    ctx.lineJoin = "miter";
  }

  function desenharBalde(w, h) {
    ctx.strokeStyle = "#607d8b"; // a alça
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.ellipse(-w / 2, -h * 0.8, w * 0.44, h * 0.3, 0, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#b0bec5";
    forma([[-w, -h * 0.8], [0, -h * 0.8], [-w * 0.14, 0], [-w * 0.86, 0]]);
    ctx.fill();
    ctx.fillStyle = "#cfd8dc";
    forma([[-w * 0.9, -h * 0.8], [-w * 0.68, -h * 0.8], [-w * 0.66, 0], [-w * 0.8, 0]]);
    ctx.fill();
    ctx.fillStyle = "#90a4ae";
    ctx.fillRect(-w * 0.93, -h * 0.44, w * 0.86, 4 * s);
    oval(-w / 2, -h * 0.8, w / 2, h * 0.13, "#90a4ae");
    oval(-w / 2, -h * 0.79, w * 0.42, h * 0.095, "#ffffff"); // o leite
  }

  function desenharCarrinho(w, h) {
    oval(-w * 0.58, -h * 0.74, w * 0.3, h * 0.26, "#f2c14e"); // palha dentro dele
    oval(-w * 0.64, -h * 0.84, w * 0.16, h * 0.14, "#ffe08a");
    ctx.strokeStyle = "#8d5a34"; // os braços e o pé
    ctx.lineWidth = 6 * s;
    ctx.lineCap = "round";
    forma([[-w * 0.8, -h * 0.26], [-w * 0.34, -h * 0.34], [-w * 0.03, -h * 0.66]], false);
    ctx.stroke();
    forma([[-w * 0.36, -h * 0.34], [-w * 0.3, -h * 0.05]], false);
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#e53935";
    forma([[-w * 0.96, -h * 0.74], [-w * 0.2, -h * 0.74], [-w * 0.34, -h * 0.32], [-w * 0.72, -h * 0.32]]);
    ctx.fill();
    ctx.fillStyle = "#ff6f60";
    ctx.fillRect(-w * 0.96, -h * 0.78, w * 0.76, 6 * s);
    oval(-w * 0.82, -h * 0.22, h * 0.22, h * 0.22, "#455a64");
    oval(-w * 0.82, -h * 0.22, h * 0.1, h * 0.1, "#cfd8dc");
  }

  function desenharCogumelo(w, h) {
    ctx.fillStyle = "#fff3e0";
    caixaRedonda(-w * 0.67, -h * 0.55, w * 0.34, h * 0.55, 8 * s);
    ctx.fill();
    ctx.fillStyle = "#e53935";
    ctx.beginPath();
    ctx.ellipse(-w / 2, -h * 0.42, w / 2, h * 0.58, 0, Math.PI, 0);
    ctx.quadraticCurveTo(-w / 2, -h * 0.28, -w, -h * 0.42);
    ctx.fill();
    [[-0.74, -0.58, 0.085], [-0.48, -0.8, 0.1], [-0.24, -0.56, 0.075], [-0.5, -0.48, 0.05]].forEach(([x, y, r]) => oval(x * w, y * h, r * w, r * w, "#ffffff"));
  }

  function desenharVaso(w, h) {
    ctx.strokeStyle = "#4b9b4f";
    ctx.lineWidth = 4 * s;
    [[-0.72, -1.02], [-0.5, -1.16], [-0.28, -1]].forEach(([x, y]) => {
      forma([[-w / 2, -h * 0.6], [x * w, y * h]], false);
      ctx.stroke();
    });
    florzinha(-w * 0.76, -h * 1.02, 6 * s, "#ff6f91");
    florzinha(-w * 0.24, -h * 1, 6 * s, "#ba68c8");
    florzinha(-w * 0.5, -h * 1.18, 7 * s, "#ffd54f");
    ctx.fillStyle = "#c8663c";
    forma([[-w * 0.92, -h * 0.55], [-w * 0.08, -h * 0.55], [-w * 0.22, 0], [-w * 0.78, 0]]);
    ctx.fill();
    ctx.fillStyle = "#e08a5e";
    caixaRedonda(-w, -h * 0.68, w, h * 0.2, 4 * s);
    ctx.fill();
  }

  function desenharLampiao(w, h) {
    // A luz quentinha em volta (só aparece bem de noite)
    const r = 90 * s;
    const luz = ctx.createRadialGradient(-w / 2, -h * 0.45, 4 * s, -w / 2, -h * 0.45, r);
    luz.addColorStop(0, "rgba(255, 214, 110, 0.6)");
    luz.addColorStop(1, "rgba(255, 200, 90, 0)");
    ctx.fillStyle = luz;
    ctx.fillRect(-w / 2 - r, -h * 0.45 - r, r * 2, r * 2);
    ctx.strokeStyle = "#5d4037";
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.arc(-w / 2, -h * 0.84, w * 0.24, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#ffe082";
    caixaRedonda(-w * 0.86, -h * 0.72, w * 0.72, h * 0.58, 8 * s);
    ctx.fill();
    oval(-w / 2, -h * 0.38, w * 0.13, h * 0.15, "#ff9800"); // a chaminha
    oval(-w / 2, -h * 0.34, w * 0.07, h * 0.09, "#fff59d");
    ctx.fillStyle = "#5d4037";
    caixaRedonda(-w * 0.95, -h * 0.16, w * 0.9, h * 0.16, 4 * s);
    ctx.fill();
    forma([[-w * 0.92, -h * 0.68], [-w * 0.08, -h * 0.68], [-w * 0.3, -h * 0.86], [-w * 0.7, -h * 0.86]]);
    ctx.fill();
    ctx.fillRect(-w * 0.86, -h * 0.7, 3 * s, h * 0.58);
    ctx.fillRect(-w * 0.14 - 3 * s, -h * 0.7, 3 * s, h * 0.58);
  }

  function desenharTronco(w, h) {
    ctx.fillStyle = "#8d5a34";
    caixaRedonda(-w, -h, w - h * 0.25, h, h * 0.42);
    ctx.fill();
    ctx.fillStyle = "#a9713f";
    caixaRedonda(-w + 4 * s, -h + 4 * s, w - h * 0.6, h * 0.24, h * 0.1);
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 40, 20, 0.45)";
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.86, -h * 0.42);
    ctx.lineTo(-w * 0.6, -h * 0.42);
    ctx.moveTo(-w * 0.74, -h * 0.2);
    ctx.lineTo(-w * 0.5, -h * 0.2);
    ctx.stroke();
    // A ponta cortada, com os anéis
    [["#e2b98a", 0.5], ["#c9965f", 0.33], ["#e2b98a", 0.2]].forEach(([cor, k]) => {
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.ellipse(-h * 0.36, -h / 2, h * k * 0.72, h * k, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function desenharAbobora(w, h) {
    const cy = -h * 0.44;
    [[-0.27, 0.23, "#ef6c00"], [0.27, 0.23, "#ef6c00"], [-0.13, 0.22, "#fb8c00"], [0.13, 0.22, "#fb8c00"], [0, 0.17, "#ffa726"]].forEach(([dx, rx, cor]) => {
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.ellipse(-w / 2 + dx * w, cy, rx * w, h * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = "#558b2f";
    ctx.lineWidth = 7 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h * 0.85);
    ctx.quadraticCurveTo(-w / 2, -h * 1.02, -w * 0.38, -h * 1.05);
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  function desenharRolo(r, giro) {
    ctx.translate(-r, -r);
    ctx.rotate(giro);
    ctx.fillStyle = "#e9b949";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b9801a";
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    // A palha enrolada em caracol: dá para ver que ele está rolando
    ctx.strokeStyle = "#c8901f";
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.25) ctx.lineTo(Math.cos(a) * r * 0.86 * (a / (Math.PI * 6)), Math.sin(a) * r * 0.86 * (a / (Math.PI * 6)));
    ctx.stroke();
  }

  function desenharBola(r, giro) {
    ctx.translate(-r, -r);
    oval(0, 0, r, r, "#c5dcf0");
    oval(-r * 0.1, -r * 0.12, r * 0.86, r * 0.84, "#ffffff");
    // As marquinhas giram junto: dá para ver que ela está rolando
    ctx.rotate(giro);
    [[0.45, -0.3, 0.17], [-0.4, 0.38, 0.2], [-0.35, -0.42, 0.12], [0.3, 0.5, 0.11]].forEach(([x, y, k]) => oval(x * r, y * r, k * r, k * r * 0.8, "#dcebf8"));
  }

  function desenharBoneco(w, h) {
    const cx = -w / 2;
    ctx.strokeStyle = "#7a5540"; // os bracinhos de galho
    ctx.lineWidth = 3.4 * s;
    ctx.lineCap = "round";
    [[-1, 0.62], [1, 0.66]].forEach(([lado, alto]) => {
      forma([[cx + lado * w * 0.26, -h * 0.46], [cx + lado * w * 0.62, -h * alto]], false);
      ctx.stroke();
    });
    ctx.lineCap = "butt";
    oval(cx, -h * 0.27, w * 0.48, h * 0.29, "#c5dcf0");
    oval(cx - w * 0.04, -h * 0.29, w * 0.42, h * 0.26, "#ffffff");
    oval(cx, -h * 0.68, w * 0.33, h * 0.21, "#c5dcf0");
    oval(cx - w * 0.03, -h * 0.69, w * 0.29, h * 0.19, "#ffffff");
    ctx.fillStyle = "#e53935"; // cachecol
    caixaRedonda(cx - w * 0.3, -h * 0.54, w * 0.6, h * 0.09, 4 * s);
    ctx.fill();
    caixaRedonda(cx + w * 0.08, -h * 0.52, w * 0.15, h * 0.22, 3 * s);
    ctx.fill();
    [[-0.17, -0.73], [0.03, -0.73]].forEach(([x, y]) => oval(cx + x * w, y * h, 2.8 * s, 3.4 * s, "#37474f"));
    ctx.fillStyle = "#fb8c00"; // nariz de cenoura, virado para quem vem chegando
    forma([[cx - w * 0.06, -h * 0.7], [cx - w * 0.06, -h * 0.63], [cx - w * 0.4, -h * 0.65]]);
    ctx.fill();
    ctx.fillStyle = "#37474f"; // cartola
    ctx.fillRect(cx - w * 0.34, -h * 0.88, w * 0.68, h * 0.045);
    ctx.fillRect(cx - w * 0.21, -h * 1.05, w * 0.42, h * 0.18);
    [-0.4, -0.28].forEach((y) => oval(cx - w * 0.04, y * h, 2.6 * s, 2.6 * s, "#37474f"));
  }

  // Os montinhos de cocô: mesma escala do bicho (vezes cocoItemEscala), apoiados no chão;
  // quando caem, dão uma amassadinha
  function desenharMontinhos() {
    if (!montinhos.length || !animal.sprites || !animal.sprites.cocoItem) return;
    const figura = img(animal.sprites.cocoItem);
    if (!figura) return;
    const fator = (tamanhoDoBicho() / animal.tamanhoSprite) * (animal.cocoItemEscala || 1) * s;
    const D = (animal.cocoItemTamanho || 128) * fator;
    const pad = (animal.cocoItemPadPx || 13) * fator;
    montinhos.forEach((m) => {
      const px = X(m.x);
      if (px < -D || px > W + D) return;
      const amasso = m.pousou >= 0 ? Math.max(0, 1 - (tempo - m.pousou) / 0.3) : 0;
      ctx.save();
      ctx.translate(px, naTela(m.base + m.h));
      ctx.scale(1 + 0.22 * amasso, 1 - 0.22 * amasso);
      ctx.drawImage(figura, -D / 2, -D + pad, D, D);
      ctx.restore();
    });
  }

  // As poças de lama: o porco pisa no meio delas (a metade de trás aparece atrás dele). O desenho tem
  // uma gotinha saltando em cada canto de cima; paradas no pasto elas ficariam flutuando, então os dois
  // cantos ficam de fora (quem faz as gotinhas pularem é soltarLama)
  function desenharPocas() {
    const figura = animal.sprites.lamaItem && img(animal.sprites.lamaItem);
    if (!figura) return;
    const fator = (tamanhoDoBicho() / animal.tamanhoSprite) * animal.lamaItemEscala * s;
    pocas.forEach((p) => {
      const px = X(p.x);
      const abre = limitar((tempo - p.abriu) / 0.45, 0, 1);
      const k = fator * (1 - (1 - abre) ** 3);
      const larg = figura.naturalWidth * k;
      const alt = figura.naturalHeight * k;
      if (px < -larg || px > W + larg) return;
      const topo = naTela(p.base) - alt + animal.lamaItemMeioPx * k;
      const canto = topo + alt * 0.52;
      const fora = larg * 0.37;
      ctx.save();
      forma([[px - fora, topo], [px + fora, topo], [px + fora, canto], [px + larg, canto], [px + larg, topo + alt], [px - larg, topo + alt], [px - larg, canto], [px - fora, canto]]);
      ctx.clip();
      ctx.drawImage(figura, px - larg / 2, topo, larg, alt);
      ctx.restore();
    });
  }

  function desenharLetra(l) {
    if (l.pega) return;
    const px = X(l.x);
    if (px < -LETRA * s || px > W + LETRA * s) return;
    const balanco = Math.sin(tempo * 3 + l.i) * 8;
    const cy = Y(l.y + balanco);
    const aparecendo = l.voltou ? limitar((tempo - l.voltou) / 0.4, 0, 1) : 1;
    const tam = LETRA * s * (0.4 + 0.6 * aparecendo);
    // Brilho em volta, para a letra chamar atenção
    const brilho = ctx.createRadialGradient(px, cy, 4 * s, px, cy, 58 * s);
    brilho.addColorStop(0, "rgba(255, 255, 255, 0.85)");
    brilho.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = brilho;
    ctx.beginPath();
    ctx.arc(px, cy, 58 * s, 0, Math.PI * 2);
    ctx.fill();
    const figura = img(letraViva(l.letra, l.i));
    if (figura) ctx.drawImage(figura, px - tam / 2, cy - tam / 2, tam, tam);
  }

  // Quadro de uma lista de sprites (com reserva, para bichos que ainda não têm essa animação)
  const quadroDe = (lista, i, reserva) => (lista && lista.length ? lista[limitar(i, 0, lista.length - 1)] : reserva);

  function desenharBicho() {
    const sp = animal.sprites;
    const D = tamanhoDoBicho() * s;
    const pad = (animal.groundPadPx / animal.tamanhoSprite) * D;
    const cx = X(bicho.x);
    const base = Y(bicho.h); // onde ficam os cascos
    // Sombra: presa no chão, menor e mais clarinha quanto mais alto ele está
    const k = limitar(bicho.h / 220, 0, 1);
    ctx.globalAlpha = bicho.alpha;
    ctx.fillStyle = `rgba(60, 40, 20, ${0.25 * (1 - 0.6 * k)})`;
    ctx.beginPath();
    ctx.ellipse(cx + 0.03 * D, chao + 1 * s, 0.34 * D * (1 - 0.45 * k), 0.055 * D * (1 - 0.45 * k), 0, 0, Math.PI * 2);
    ctx.fill();

    const jogando = fase === "jogando";
    const noAr = !bicho.noChao && bicho.h > 0.5;
    let src;
    let lift = 0;
    let angulo = 0;
    let rolou = 0;
    let escalaY = 1;
    if (jogando && batida >= 0) src = quadroDe(sp.bateu, quadroDaSequencia(QUADROS_BATEU, batida), sp.tropeco);
    else if (noAr || (fase === "bandeira" && bicho.h > 0.5)) {
      src = sp.jump;
      // No jump.png os cascos já estão jumpLiftPx acima da linha do chão: desconta, para não dar tranco
      lift = (animal.jumpLiftPx / animal.tamanhoSprite) * D;
    } else if (jogando && gracinha >= 0 && gracinhaQuadro >= 0) {
      const { sprites, chama } = GRACINHAS[qualGracinha];
      const desenho = desenhoDaGracinha(qualGracinha, gracinhaQuadro);
      src = quadroDe(sp[sprites], desenho, sp.idle);
      lift = -pulinhoDoPum() * s;
      if (qualGracinha === "lama") {
        angulo = roladinha();
        rolou = angulo * 0.3 * D; // ele rola, não escorrega: vai um tiquinho para o lado que inclina
        if (desenho === 1 || desenho === 2) lift = AFUNDA * s;
      }
      if (chama && gracinhaQuadro === 2) escalaY = 1 + 0.012 * Math.sin(tempo * 24); // treme um tiquinho mugindo
    } else if (jogando && pastaQuadro >= 0) src = quadroDe(sp.pasta, pastaQuadro, sp.idle);
    else if (fase === "bandeira" || bicho.vx < 3) {
      src = sp.idle;
      escalaY = 1 + 0.014 * Math.sin(tempo * 2.4); // respirando
    } else if (galopando) {
      src = sp.galope[Math.floor(bicho.passo) % sp.galope.length]; // o galope já se inclina sozinho
    } else {
      src = sp.walk[Math.floor(bicho.passo) % sp.walk.length];
      angulo = inclinacao;
    }
    const figura = img(src);
    if (figura) {
      // Gira e "respira" em volta do ponto entre os cascos, para não sair do chão
      ctx.save();
      ctx.translate(cx + rolou, base);
      if (angulo) ctx.rotate(angulo);
      if (escalaY !== 1) ctx.scale(1, escalaY);
      ctx.drawImage(figura, -D / 2, -D + pad + lift, D, D);
      ctx.restore();
    }
    if (jogando && batida >= 0) desenharTontura(src, cx, base, D, pad);
    ctx.globalAlpha = 1;
  }

  // Escalando: a caminhada de lado, com os cascos na pedra. Embaixo ele vai se levantando até
  // ficar de pé; lá em cima, dobra a beirada e volta a ficar deitado no chão.
  function desenharEscalando() {
    const { d, u, virada, beirada, impulso, semToque } = escalada;
    const suave = (k) => k * k * (3 - 2 * k);
    const D = tamanhoDoBicho() * s;
    const pad = (animal.groundPadPx / animal.tamanhoSprite) * D;
    let emPe = suave(Math.min(limitar(u / GRUDADO, 0, 1), virada)); // 0 = no chão, 1 = de pé na pedra
    let px = d.x - ENCOSTA * (1 - emPe);
    let py = u;
    if (beirada >= 0) {
      const k = suave(beirada);
      emPe = 1 - k;
      px = d.x + PASSA_BEIRADA * k;
      py = d.altura + Math.sin(Math.PI * k) * 26;
    }
    const figura = img(animal.sprites.walk[Math.floor(bicho.passo) % animal.sprites.walk.length]);
    if (!figura) return;
    // Esperando o toque, ele balança um tiquinho
    const balanco = beirada < 0 && impulso <= 0 && semToque > 0.4 ? Math.sin(tempo * 5) * 0.025 : 0;
    ctx.save();
    ctx.translate(X(px), Y(py));
    ctx.rotate((-Math.PI / 2) * emPe + balanco);
    ctx.drawImage(figura, -D / 2, -D + pad, D, D);
    ctx.restore();
  }

  // Estrelinhas girando em cima da cabeça depois da batida
  function desenharTontura(src, cx, base, D, pad) {
    const alto = altoDaCabeca(src);
    if (!alto) return;
    const hx = cx - D / 2 + alto.x * D;
    const hy = base - D + pad + alto.y * D - 14 * s;
    const aparece = limitar(batida / 0.12, 0, 1) * limitar((DURA_BATEU - batida) / 0.2, 0, 1);
    if (aparece <= 0) return;
    for (let k = 0; k < 3; k++) {
      const a = tempo * 6 + (k * Math.PI * 2) / 3;
      const frente = Math.sin(a);
      estrela(hx + Math.cos(a) * 26 * s, hy + frente * 8 * s, (7 + 2 * frente) * s * aparece, true);
    }
  }

  function desenharParticulas(quais) {
    particulas.forEach((p) => {
      if (!quais(p)) return;
      const px = X(p.x);
      const py = naTela((p.base || 0) + p.y);
      if (px < -20 || px > W + 20 || py > H + 20) return;
      ctx.fillStyle = p.cor;
      if (p.tipo === "poeira") {
        ctx.globalAlpha = limitar(p.vida / 0.55, 0, 1) * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, p.tam * s, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.globalAlpha = limitar(p.vida * 2, 0, 1);
      if (p.tipo === "lama") {
        ctx.beginPath();
        ctx.arc(px, py, 5 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.giro);
        if (p.tipo === "palha") ctx.fillRect(-9 * s, -1.5 * s, 18 * s, 3 * s);
        else if (p.tipo === "capim") ctx.fillRect(-5 * s, -1.3 * s, 10 * s, 2.6 * s);
        else if (p.tipo === "petala") {
          ctx.beginPath();
          ctx.ellipse(0, 0, 7 * s, 4 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        else ctx.fillRect(-6 * s, -3.5 * s * Math.abs(Math.cos(p.giro)) - 1, 12 * s, 7 * s * Math.abs(Math.cos(p.giro)) + 2);
        ctx.restore();
      }
    });
    ctx.globalAlpha = 1;
  }

  function desenharVoando() {
    voando.forEach((v) => {
      if (!v.figura) return;
      const t = limitar(v.t, 0, 1);
      const e = 1 - (1 - t) * (1 - t);
      const x = v.de[0] + (v.para[0] - v.de[0]) * e;
      const y = v.de[1] + (v.para[1] - v.de[1]) * e - Math.sin(t * Math.PI) * 60;
      const tam = v.tam0 + (v.tam1 - v.tam0) * e;
      ctx.drawImage(v.figura, x - tam / 2, y - tam / 2, tam, tam);
    });
  }

  // ---------- Laço da animação (o tempo de cada quadro é limitado, para não dar saltos) ----------
  let quadro = 0;
  let ultimo = performance.now();
  function animar(agora) {
    const dt = Math.min(1 / 30, Math.max(0, (agora - ultimo) / 1000));
    ultimo = agora;
    atualizar(dt);
    desenhar();
    quadro = requestAnimationFrame(animar);
  }
  quadro = requestAnimationFrame(animar);

  // ---------- Controles ----------
  // CORRER: segurar (→ ou D no teclado). PULAR: tocar (espaço, ↑ ou W).
  function teclaDesceu(e) {
    if (fase !== "jogando") return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      teclas.cima = true;
      if (!e.repeat) pedirPulo();
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      e.preventDefault();
      teclas.direita = true;
    }
  }
  function teclaSubiu(e) {
    if (e.code === "ArrowRight" || e.code === "KeyD") teclas.direita = false;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") teclas.cima = false;
  }
  // Saiu da janela (ou trocou de aba) segurando: solta tudo, para o bicho não sair correndo sozinho
  function soltarTudo() {
    apertos.clear();
    apertosPular.clear();
    teclas.direita = false;
    teclas.cima = false;
  }
  window.addEventListener("keydown", teclaDesceu);
  window.addEventListener("keyup", teclaSubiu);
  window.addEventListener("blur", soltarTudo);

  const semMenu = (e) => e.preventDefault(); // segurar o dedo não abre menu nem seleciona texto
  correrBtn.onpointerdown = (e) => {
    e.preventDefault();
    if (fase !== "jogando") return;
    apertos.add(e.pointerId);
  };
  const soltarCorrer = (e) => {
    apertos.delete(e.pointerId);
    apertosPular.delete(e.pointerId);
  };
  correrBtn.onpointerup = soltarCorrer;
  correrBtn.onpointerleave = soltarCorrer;
  correrBtn.onpointercancel = soltarCorrer;
  correrBtn.oncontextmenu = semMenu;
  // Se o botão sumir com o dedo em cima (chegou no mastro), o soltar chega aqui
  window.addEventListener("pointerup", soltarCorrer);
  window.addEventListener("pointercancel", soltarCorrer);

  pularBtn.onpointerdown = (e) => {
    e.preventDefault();
    if (fase !== "jogando") return;
    apertosPular.add(e.pointerId);
    pedirPulo();
  };
  pularBtn.oncontextmenu = semMenu;
  tela.onpointerdown = (e) => {
    e.preventDefault();
    pedirPulo();
  };
  cartoes.forEach((c) => {
    c.onclick = () => {
      c.blur();
      escolher(c.dataset.id);
    };
  });
  cartoesFase.forEach((c, i) => {
    c.onclick = () => {
      c.blur();
      if (fase !== "mapa") return;
      falar(FALA_NIVEL);
      abrirNiveis(i);
    };
  });
  cartoesNivel.forEach((c, n) => {
    c.onclick = () => {
      c.blur();
      if (fase !== "niveis") return;
      falar(FALA_COMECO);
      comecar(etapaN, n);
    };
  });
  voltaMapaBtn.onclick = () => {
    voltaMapaBtn.blur();
    if (fase !== "niveis") return;
    falar(FALA_MAPA);
    abrirMapa(animal.id);
  };
  proximaBtn.onclick = () => {
    proximaBtn.blur();
    const proxima = oQueVemDepois();
    if (fase !== "final" || !proxima) return; // toque repetido não pula nível
    silenciar();
    falar(proxima[0] === etapaN ? FALA_MAIS_RAPIDO : FALA_PROXIMA);
    comecar(...proxima);
  };
  deNovoBtn.onclick = () => {
    deNovoBtn.blur();
    if (fase !== "final") return;
    silenciar();
    falar(FALA_COMECO);
    comecar(etapaN, nivelN);
  };
  voltarBtn.onclick = () => {
    voltarBtn.blur();
    silenciar();
    musica.parar();
    falar(FALA_MAPA);
    abrirMapa(animal.id);
  };

  document.body.classList.add("luvinha"); // o mouse vira a luvinha, igual nos outros jogos
  falar("Corrida no pasto! Escolhe um bichinho!");

  // Limpeza: para som, música, voz, animação e timers e deixa tudo como estava
  return () => {
    vivo = false;
    silenciar();
    musica.destruir();
    pararDeOuvir();
    cancelAnimationFrame(quadro);
    timers.forEach(clearTimeout);
    window.removeEventListener("resize", medir);
    window.removeEventListener("keydown", teclaDesceu);
    window.removeEventListener("keyup", teclaSubiu);
    window.removeEventListener("blur", soltarTudo);
    window.removeEventListener("pointerup", soltarCorrer);
    window.removeEventListener("pointercancel", soltarCorrer);
    QUE_DESTRAVAM.forEach((e) => window.removeEventListener(e, destravarSom, true));
    tela.onpointerdown = null;
    pularBtn.onpointerdown = null;
    pularBtn.oncontextmenu = null;
    correrBtn.onpointerdown = null;
    correrBtn.onpointerup = null;
    correrBtn.onpointerleave = null;
    correrBtn.onpointercancel = null;
    correrBtn.oncontextmenu = null;
    somBtn.onclick = null;
    deNovoBtn.onclick = null;
    voltarBtn.onclick = null;
    proximaBtn.onclick = null;
    proximaBtn.hidden = false;
    proximaBtn.textContent = "▶️ Próxima fase";
    figuraFinal.textContent = "";
    cartoes.forEach((c) => (c.onclick = null));
    cartoesFase.forEach((c) => {
      c.onclick = null;
      c.classList.remove("chamando");
      c.querySelectorAll(".feita").forEach((b) => b.classList.remove("feita"));
    });
    cartoesNivel.forEach((c) => {
      c.onclick = null;
      c.classList.remove("chamando");
      c.querySelector(".estrelinhas").textContent = "";
    });
    voltaMapaBtn.onclick = null;
    niveisEl.removeAttribute("style");
    pularBtn.classList.remove("chamando");
    delete pularBtn.dataset.modo;
    correrBtn.classList.remove("chamando", "segurando");
    correrBtn.style.removeProperty("--vel");
    delete correrBtn.dataset.ritmo;
    palavraEl.innerHTML = "";
    palavraFinal.innerHTML = "";
    silabasEl.innerHTML = "";
    estrelasEl.textContent = "";
    barra.style.width = "";
    raiz.style.removeProperty("--cor");
    raiz.dataset.fase = "escolhendo";
    delete raiz.dataset.carregado;
    delete raiz.dataset.esperando;
    document.body.classList.remove("luvinha");
  };
}
