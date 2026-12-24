import { useEffect, useRef } from "react";
import { criarVoz } from "./voz";
import { GRAVADAS } from "./falas-soletrar";
import { ANIMAIS_CORRIDA, imagensDoAnimal } from "./animaisCorrida";
import { somLigado, alternarSom, aoMudarSom } from "./som-ligado";
import { criarMusica } from "./musicaCorrida";

// "Corrida no pasto": um joguinho de correr e pular visto de lado, bem simplesinho.
// Ela escolhe o bicho (por enquanto só a vaca) e SEGURA o botão CORRER (ou a setinha → / D) para ele
// andar: primeiro devagar, depois trotando e, segurando bastante, correndo rápido. Soltou, ele vai
// parando. Parado, ele respira, depois pasta e, de vez em quando, faz um cocô (e o montinho fica no
// pasto). Para pular os fardos, cercas e poças ela toca em PULAR (ou espaço/setinha para cima).
// Se bater, o bicho cai de um jeito engraçado, fica tontinho e levanta: não tem "perdeu".
// Pelo caminho ficam as letras do nome do bicho (V-A-C-A); a que passar sem ela pegar volta mais
// para a frente, então a palavra sempre se completa. No fim tem um mastro com bandeira (quanto mais
// alto ela pular nele, mais estrelas) e o celeiro, onde o bicho entra. Aí vem a festa.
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
        <span className="seta">⬆</span>
        PULAR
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

      <div className="pasto-final">
        <div className="pasto-festa">
          <div className="pasto-estrelas" />
          <img className="pasto-feliz" alt="" draggable="false" />
          <div className="pasto-palavra-final" />
          <div className="pasto-silabas" />
          <div className="pasto-botoes">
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
const TAMANHO_BICHO = 190; // lado do sprite desenhado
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
const COYOTE = 0.15; // ainda pode pular logo depois de sair do chão
const LEMBRA_PULO = 0.15; // se ela tocar um tiquinho antes de cair, pula quando encostar no chão
const QPS_TROTE = 9; // quadros por segundo da caminhada no trote; os 8 quadros andam junto com a velocidade
const INCLINA_MAX = 0.06; // correndo no máximo, o bicho inclina um pouquinho para a frente (~3,4°)

// Batida: susto, desequilíbrio, no chão tontinho, levantando (~1,1 s)
const QUADROS_BATEU = [0.16, 0.24, 0.42, 0.3];
const DURA_BATEU = QUADROS_BATEU.reduce((a, b) => a + b, 0);
const TREMOR = 0.35; // a câmera treme um tiquinho na batida

// Parada: respira, pasta e, de vez em quando, faz cocô
const RESPIRA = 2.5; // até aqui só respira
const COCO_APOS = 7; // parada há tanto tempo, faz cocô
const QUADROS_COCO = [0.4, 0.55, 0.45];
const DURA_COCO = QUADROS_COCO.reduce((a, b) => a + b, 0);
const COCO_ESPERA = 10; // entre um cocô e outro
const MAX_MONTINHOS = 3; // na tela ao mesmo tempo
const PASTA_ABAIXA = 0.4; // pasta_00 (abaixando a cabeça), só na entrada
const QUADROS_PASTA = [0.5, 0.6, 0.35]; // pasta_01, pasta_02, pasta_03 em ciclo
const CICLO_PASTA = QUADROS_PASTA.reduce((a, b) => a + b, 0);

const MASTRO = 340; // altura do mastro da bandeira
const LETRA = 150; // tamanho da imagem da letra (a letra mesmo ocupa uns 47% dela)
const CELEIRO = 400; // tamanho da imagem do celeiro
const CELEIRO_CHAO = 298 / 400; // onde fica o chão dentro da imagem do celeiro
const PORTA = (105 + 218) / 2 / 400; // meio da porta, na imagem do celeiro
const CORES_CONFETE = ["#ff5252", "#ffca28", "#66bb6a", "#42a5f5", "#ab47bc", "#ff8a65"];
const CORES_CAPIM = ["#7cb342", "#9ccc65", "#558b2f"];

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
};

const FALA_COMECO = "Segura a setinha para correr! Pega as letras!";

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

// A fase: para cada letra um trechinho com um obstáculo. As letras de número par ficam no chão
// (ele pega andando); as outras ficam no alto, em cima do obstáculo (só pega pulando).
function montarFase(palavra) {
  const tipos = ["fardo", "poca", "cerca"];
  const obstaculos = [];
  const letras = [];
  let x = 750;
  [...palavra].forEach((letra, i) => {
    const xo = x + 420;
    obstaculos.push({ tipo: tipos[i % 3], x: xo, ...OBSTACULOS[tipos[i % 3]], passou: false, caindo: 0 });
    if (i % 2 === 1) letras.push({ letra, i, x: xo, y: 230, pega: false, voltou: 0 });
    else letras.push({ letra, i, x, y: 85, pega: false, voltou: 0 });
    x += 880;
  });
  obstaculos.push({ tipo: "fardo", x: x + 200, ...OBSTACULOS.fardo, passou: false, caindo: 0 }); // um último, para treinar
  const bandeira = x + 700;
  const celeiro = bandeira + 250; // borda esquerda da imagem do celeiro (pertinho: ela não espera muito)
  return { obstaculos, letras, bandeira, celeiro, fim: celeiro + CELEIRO + 40 };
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
  const deNovoBtn = raiz.querySelector(".pasto-de-novo");
  const voltarBtn = raiz.querySelector(".pasto-voltar");
  const cartoes = [...raiz.querySelectorAll(".pasto-bicho:not(.em-breve)")];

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
  window.addEventListener("pointerdown", destravarSom, true);
  window.addEventListener("keydown", destravarSom, true);

  // ---------- Imagens (carregam enquanto ela está escolhendo o bicho) ----------
  const imagens = new Map();
  const lista = new Set([IMG_CELEIRO, IMG_CERCA, IMG_TUFO]);
  ANIMAIS_CORRIDA.filter((a) => a.disponivel).forEach((a) => {
    imagensDoAnimal(a).forEach((src) => lista.add(src));
    [...a.palavra].forEach((l, i) => {
      lista.add(letraViva(l, i));
      lista.add(letraCinza(l));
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
        if (querJogar) comecar(querJogar);
      }
    };
    img.src = src;
    imagens.set(src, img);
  });
  const img = (src) => {
    const i = imagens.get(src);
    return i && i.complete && i.naturalWidth ? i : null;
  };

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
  let camX = -200;

  function medir() {
    W = raiz.clientWidth || window.innerWidth;
    H = raiz.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s = Math.min(H / ALTURA_VISTA, W / LARGURA_VISTA);
    // No celular em pé sobra céu: o chão sobe, e a corrida fica no meio da tela (os botões ficam na terra)
    chao = H - Math.max(H * 0.17, 92 * s, H - ALTURA_VISTA * s - 70);
    vistaL = W / s;
  }
  medir();
  window.addEventListener("resize", medir);

  const X = (wx) => (wx - camX) * s;
  const Y = (wy) => chao - wy * s;

  // ---------- Estado do jogo ----------
  let fase = "escolhendo"; // escolhendo | jogando | bandeira | celeiro | final
  let animal = null;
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
  let batida = -1; // segundos desde que bateu (-1 = não está batida)
  let tremor = 0; // quanto falta da tremidinha da câmera
  let inclinacao = 0; // correndo rápido, o bicho inclina para a frente
  let poeira = 0; // acumula a poeirinha que sai dos cascos
  let ultimoQuadro = 0; // para tocar o poc-poc quando o casco encosta no chão
  // Parada: há quanto tempo, e o que ela está fazendo (pastando / cocô)
  let parado = 0;
  let pastaDesde = -1;
  let pastaQuadro = -1;
  let coco = -1; // segundos desde que começou o cocô (-1 = não está fazendo)
  let cocoQuadro = -1;
  let ultimoCoco = -99;
  let aprendeuCorrer = false; // até ela segurar CORRER a primeira vez, o botão chama
  const teclas = { direita: false };
  const apertos = new Set(); // dedos (ou mouse) segurando CORRER agora
  const segurandoCorrer = () => apertos.size > 0 || teclas.direita;

  // A fase fica num data-fase (e não numa classe) para não esbarrar nas classes de outros jogos
  function mudarFase(nova) {
    fase = nova;
    raiz.dataset.fase = nova;
  }

  // Os quadradinhos da palavra, lá em cima: começam com a letra cinza bem clarinha
  function montarPalavra() {
    palavraEl.innerHTML = "";
    palavraEl.classList.remove("completa");
    palavraEl.style.setProperty("--letras", animal.palavra.length); // palavra comprida: quadradinhos menores
    slots = [...animal.palavra].map((letra, i) => {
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
    falar(FALA_COMECO);
    if (!pronto) {
      querJogar = id;
      raiz.dataset.esperando = "sim";
      return;
    }
    comecar(id);
  }

  function comecar(id) {
    querJogar = null;
    delete raiz.dataset.esperando;
    animal = ANIMAIS_CORRIDA.find((a) => a.id === id);
    nivel = montarFase(animal.palavra);
    bicho = { x: 0, h: 0, vy: 0, vx: 0, noChao: true, pulou: false, ultimoChao: tempo, passo: 0, alpha: 1 };
    pedidoDePulo = -1;
    ultimoPulo = tempo;
    estrelas = 0;
    bandeiraAltura = MASTRO - 40;
    contatoMastro = -1;
    terminando = false;
    particulas = [];
    voando = [];
    montinhos = [];
    batida = -1;
    tremor = 0;
    inclinacao = 0;
    ultimoQuadro = 0;
    ultimoCoco = -99;
    pararDeComer();
    apertos.clear();
    teclas.direita = false;
    ultimaChamada = false;
    pularBtn.classList.remove("chamando");
    aprendeuCorrer = false;
    correrBtn.classList.add("chamando");
    montarPalavra();
    camX = bicho.x - vistaL * 0.3;
    raiz.style.setProperty("--cor", animal.corDestaque);
    mudarFase("jogando");
    musica.tocar();
  }

  // ---------- Pulo (com "coyote time" e o toque guardado um tiquinho antes de cair) ----------
  function pedirPulo() {
    if (fase !== "jogando") return;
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
    const lama = o.tipo === "poca";
    for (let k = 0; k < 14; k++) {
      particulas.push({
        tipo: lama ? "lama" : "palha",
        x: o.x + (Math.random() - 0.5) * o.largura,
        y: lama ? 4 : o.altura * Math.random(),
        vx: (Math.random() - 0.3) * 160,
        vy: 120 + Math.random() * 220,
        vida: 0.9,
        giro: Math.random() * 6,
        cor: lama ? "#6d4c41" : "#e8b93c",
      });
    }
  }

  // ---------- Parada: respira, pasta e faz cocô ----------
  function pararDeComer() {
    parado = 0;
    pastaDesde = -1;
    pastaQuadro = -1;
    coco = -1;
    cocoQuadro = -1;
  }

  const montinhosNaTela = () => montinhos.filter((m) => X(m.x) > -60 && X(m.x) < W + 60).length;

  function cuidarDaParada(dt, segurando) {
    const quieta = bicho.noChao && batida < 0 && bicho.vx < 0.5 && !segurando;
    if (!quieta) {
      if (parado > 0 || coco >= 0) pararDeComer();
      return;
    }
    parado += dt;

    // Cocô: depois de um tempinho parada (e não muito seguido, nem montinho demais na tela)
    if (coco < 0 && parado >= COCO_APOS && tempo - ultimoCoco >= COCO_ESPERA && montinhosNaTela() < MAX_MONTINHOS) {
      coco = 0;
      cocoQuadro = -1;
      ultimoCoco = tempo;
    }
    if (coco >= 0) {
      coco += dt;
      const q = quadroDaSequencia(QUADROS_COCO, coco);
      if (q !== cocoQuadro && q >= 0) {
        cocoQuadro = q;
        if (q === 1) musica.efeito("pum");
        if (q === 2) soltarMontinho();
      }
      if (q < 0) {
        coco = -1;
        cocoQuadro = -1;
        pastaDesde = tempo; // volta a pastar, abaixando a cabeça de novo
        pastaQuadro = -1;
      }
      return;
    }

    if (parado >= RESPIRA) {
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

  // O montinho cai de trás do bicho e fica no pasto (quando ela voltar a correr, ele fica para trás)
  function soltarMontinho() {
    let x = bicho.x - 0.28 * TAMANHO_BICHO;
    for (let k = 0; k < 6 && montinhos.some((m) => Math.abs(m.x - x) < 26); k++) x -= 30;
    montinhos.push({ x, h: 52, vy: 0, pousou: -1 });
    if (montinhos.length > 12) montinhos.shift();
  }

  // Pedacinhos de capim: quando ela arranca (saem do chão) e quando mastiga (caem da boca)
  function soltarCapim(mastigando) {
    const x = bicho.x + (mastigando ? 0.36 : 0.34) * TAMANHO_BICHO;
    const y = mastigando ? 0.2 * TAMANHO_BICHO : 6;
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
      nivel.obstaculos.every((o) => Math.abs(o.x - x) > 230) &&
      nivel.letras.every((o) => o === l || o.pega || Math.abs(o.x - x) > 200);
    let novo = -1;
    for (let x = bicho.x + 520; x < nivel.bandeira - 220; x += 40) {
      if (longeDeTudo(x)) {
        novo = x;
        break;
      }
    }
    if (novo < 0) novo = Math.min(bicho.x + 280, nivel.bandeira - 120);
    l.x = novo;
    l.y = 85;
    l.voltou = tempo;
  }

  // ---------- Mastro, celeiro e festa ----------
  function tocarMastro() {
    mudarFase("bandeira");
    estrelas = bicho.h >= 140 ? 3 : bicho.h >= 60 ? 2 : 1;
    contatoMastro = tempo;
    bicho.x = nivel.bandeira - 70;
    bicho.vx = 0;
    bicho.vy = 0;
    inclinacao = 0;
    ultimaChamada = false;
    pularBtn.classList.remove("chamando");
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
      de: [X(nivel.bandeira), Y(MASTRO)],
      para: [caixa.left + caixa.width / 2, caixa.top + caixa.height / 2],
      tam0: LETRA * s * 0.6,
      tam1: caixa.width * 1.9,
      t: 0,
    });
  }

  function mostrarFinal() {
    mudarFase("final");
    musica.parar(); // a música para e entra a fanfarra
    musica.efeito("fanfarra");
    estrelasEl.textContent = "★".repeat(estrelas) + "☆".repeat(3 - estrelas);
    felizEl.src = animal.sprites.feliz;
    palavraFinal.innerHTML = "";
    silabasEl.innerHTML = "";
    const letrasEl = [...animal.palavra].map((l, i) => {
      const figura = document.createElement("img");
      figura.src = letraViva(l, i);
      figura.alt = l;
      figura.draggable = false;
      figura.style.animationDelay = `${i * 0.12}s`;
      palavraFinal.append(figura);
      return figura;
    });
    let comeco = 0;
    const silabas = animal.silabas.map((sil, k) => {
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
      depois(() => {
        acender([sl.el, ...sl.letras]);
        falar(sl.texto.toLowerCase());
      }, COMECO_SILABAS + k * 1100);
    });
    depois(() => {
      acender([...letrasEl, ...silabas.map((sl) => sl.el)]);
      tocarPrimeira(animal.audioNome, 0.9, (tocou) => {
        if (!tocou) falar(`${animal.nome}!`);
        depois(() => tocarPrimeira(animal.audioSom, 0.8, () => {}), tocou ? 200 : 1300);
      });
    }, COMECO_SILABAS + silabas.length * 1100 + 200);
  }

  function mostrarEscolha() {
    silenciar();
    musica.parar();
    particulas = [];
    voando = [];
    montinhos = [];
    palavraEl.innerHTML = "";
    mudarFase("escolhendo");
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
    if (fase === "escolhendo") camX += 25 * dt; // o pasto passa devagarinho atrás da escolha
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
      p.vida -= dt;
      if (p.tipo === "poeira") {
        // a poeirinha sobe devagar, espalha e some
        p.vx *= 1 - dt * 3;
        p.vy *= 1 - dt * 2;
        p.tam += 22 * dt;
      } else {
        p.vy -= (p.tipo === "confete" ? 260 : p.tipo === "capim" ? 520 : 900) * dt;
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
    const andando = bicho && (fase === "jogando" || fase === "celeiro") ? Math.abs(bicho.vx) : 0;
    musica.ritmo(bpmDaVelocidade(andando));
    musica.abaixar(falandoAgora());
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

  // Os 8 quadros da caminhada andam junto com a velocidade (quanto mais rápido, mais quadros por
  // segundo) e o casco faz "poc" quando encosta no chão (quadros 0 e 4)
  function avancarPasso(dt) {
    bicho.passo += dt * QPS_TROTE * (bicho.vx / VEL_TROTE);
    const q = Math.floor(bicho.passo);
    if (q !== ultimoQuadro) {
      ultimoQuadro = q;
      const f = q % 8;
      if (f === 0 || f === 4) musica.passo(f === 0 ? 0 : 1, limitar(0.45 + bicho.vx / VEL_MAX / 1.8, 0.45, 1));
    }
  }

  function correr(dt) {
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
    bicho.x += bicho.vx * dt;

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
    tentarPular();

    if (bicho.noChao && bicho.vx > 3) avancarPasso(dt);

    // Correndo no máximo: inclina para a frente e solta poeirinha dos cascos de trás
    const rapido = limitar((bicho.vx - 200) / (VEL_MAX - 200), 0, 1);
    inclinacao += ((bicho.noChao ? rapido * INCLINA_MAX : 0) - inclinacao) * Math.min(1, dt * 6);
    if (bicho.noChao && bicho.vx > 185) {
      poeira += dt * (bicho.vx - 170) * 0.14;
      for (; poeira >= 1; poeira--) {
        particulas.push({
          tipo: "poeira",
          x: bicho.x - 0.2 * TAMANHO_BICHO + (Math.random() - 0.5) * 24,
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
      if (o.batida !== undefined && o.tipo !== "poca") o.caindo = Math.min(1, o.caindo + dt * 3);
    });

    // Letras (pega com folga: perto na horizontal e na altura do corpo)
    for (const l of nivel.letras) {
      if (l.pega) continue;
      if (Math.abs(bicho.x - l.x) < 95 && l.y > bicho.h - 60 && l.y < bicho.h + 180) {
        pegarLetra(l, [X(l.x), Y(l.y)]);
      } else if (l.x < bicho.x - 170) {
        devolverLetra(l);
      }
    }

    // Mastro da bandeira
    if (bicho.x + 70 >= nivel.bandeira) {
      tocarMastro();
      return;
    }

    // O botão PULAR chama quando ela está andando, vem um obstáculo e ela ainda não pulou
    const proximo = nivel.obstaculos.find((o) => !o.passou && o.x > bicho.x);
    const chamar = !!proximo && proximo.x - bicho.x < 320 && tempo - ultimoPulo > 1.5 && bicho.vx > 20 && batida < 0;
    if (chamar !== ultimaChamada) {
      ultimaChamada = chamar;
      pularBtn.classList.toggle("chamando", chamar);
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
    desenharNuvens();
    desenharMorro(0.2, 150, 50, 0.004, "#bfe3a8");
    desenharMorro(0.45, 80, 34, 0.007, "#94d07a");
    desenharCercasDoFundo();
    desenharChao();
    if (nivel && fase !== "escolhendo") {
      desenharCeleiro();
      desenharMastro();
      nivel.obstaculos.forEach(desenharObstaculo);
      desenharMontinhos();
      nivel.letras.forEach(desenharLetra);
      desenharParticulas((p) => p.tipo === "poeira");
      if (fase !== "final") desenharBicho();
      desenharEstrelasDoMastro();
    }
    desenharParticulas((p) => p.tipo !== "poeira");
    camX = camSalva;
    chao = chaoSalvo;
    desenharVoando();
  }

  function desenharCeu() {
    const g = ctx.createLinearGradient(0, 0, 0, chao);
    g.addColorStop(0, "#7fcfff");
    g.addColorStop(1, "#e3f6ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, chao + 2);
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

  function desenharNuvens() {
    const vao = vistaL + 600;
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    for (let i = 0; i < 9; i++) {
      const base = i * 330 + sorte(i) * 200;
      const px = ((((base - camX * 0.12 - tempo * 9) % vao) + vao) % vao) - 300;
      const altura = 260 + sorte(i + 50) * 700;
      const tam = (0.7 + sorte(i + 99) * 0.7) * s;
      const cx = px * s;
      const cy = Y(altura);
      if (cy < -80) continue;
      [[0, 0, 34], [32, 6, 26], [-32, 8, 24], [12, -18, 26], [-12, -14, 22]].forEach(([dx, dy, r]) => {
        ctx.beginPath();
        ctx.arc(cx + dx * tam, cy + dy * tam, r * tam, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function desenharMorro(par, base, amp, freq, cor) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.moveTo(0, chao + 2);
    for (let px = 0; px <= W + 16; px += 16) {
      const wx = camX * par + px / s;
      const y = base + amp * (0.6 * Math.sin(wx * freq) + 0.4 * Math.sin(wx * freq * 2.3 + 1.7));
      ctx.lineTo(px, Y(y));
    }
    ctx.lineTo(W, chao + 2);
    ctx.closePath();
    ctx.fill();
  }

  function desenharCercasDoFundo() {
    const cerca = img(IMG_CERCA);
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

  function desenharChao() {
    // Terra
    const g = ctx.createLinearGradient(0, chao, 0, H);
    g.addColorStop(0, "#c79a68");
    g.addColorStop(1, "#9c714a");
    ctx.fillStyle = g;
    ctx.fillRect(0, chao, W, H - chao);
    // Faixa de grama
    ctx.fillStyle = "#7cb342";
    ctx.fillRect(0, chao - 2 * s, W, 16 * s);
    ctx.fillStyle = "#9ccc65";
    ctx.fillRect(0, chao - 2 * s, W, 5 * s);
    // Pedrinhas na terra
    ctx.fillStyle = "rgba(110, 76, 48, 0.35)";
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
    const tufo = img(IMG_TUFO);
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

  function desenharCeleiro() {
    const celeiro = img(IMG_CELEIRO);
    if (!celeiro) return;
    const px = X(nivel.celeiro);
    if (px > W + 20 || px + CELEIRO * s < -20) return;
    ctx.drawImage(celeiro, px, chao - CELEIRO_CHAO * CELEIRO * s, CELEIRO * s, CELEIRO * s);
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
    if (o.tipo === "poca") {
      ctx.fillStyle = "#6d4c41";
      ctx.beginPath();
      ctx.ellipse(px, chao + 3 * s, w / 2, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8d6e63";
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
    if (o.tipo === "fardo") {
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
    } else {
      const cerca = img(IMG_CERCA);
      if (cerca) ctx.drawImage(cerca, -w, -h * 1.1, w, h * 1.1);
    }
    ctx.restore();
  }

  // Os montinhos de cocô: mesma escala do bicho (vezes cocoItemEscala), apoiados no chão;
  // quando caem, dão uma amassadinha
  function desenharMontinhos() {
    if (!montinhos.length || !animal.sprites || !animal.sprites.cocoItem) return;
    const figura = img(animal.sprites.cocoItem);
    if (!figura) return;
    const fator = (TAMANHO_BICHO / animal.tamanhoSprite) * (animal.cocoItemEscala || 1) * s;
    const D = (animal.cocoItemTamanho || 128) * fator;
    const pad = (animal.cocoItemPadPx || 13) * fator;
    montinhos.forEach((m) => {
      const px = X(m.x);
      if (px < -D || px > W + D) return;
      const amasso = m.pousou >= 0 ? Math.max(0, 1 - (tempo - m.pousou) / 0.3) : 0;
      ctx.save();
      ctx.translate(px, Y(m.h));
      ctx.scale(1 + 0.22 * amasso, 1 - 0.22 * amasso);
      ctx.drawImage(figura, -D / 2, -D + pad, D, D);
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
    const D = TAMANHO_BICHO * s;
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
    let escalaY = 1;
    if (jogando && batida >= 0) src = quadroDe(sp.bateu, quadroDaSequencia(QUADROS_BATEU, batida), sp.tropeco);
    else if (noAr || (fase === "bandeira" && bicho.h > 0.5)) {
      src = sp.jump;
      // No jump.png os cascos já estão jumpLiftPx acima da linha do chão: desconta, para não dar tranco
      lift = (animal.jumpLiftPx / animal.tamanhoSprite) * D;
    } else if (jogando && coco >= 0 && cocoQuadro >= 0) src = quadroDe(sp.coco, cocoQuadro, sp.idle);
    else if (jogando && pastaQuadro >= 0) src = quadroDe(sp.pasta, pastaQuadro, sp.idle);
    else if (fase === "bandeira" || bicho.vx < 3) {
      src = sp.idle;
      escalaY = 1 + 0.014 * Math.sin(tempo * 2.4); // respirando
    } else {
      src = sp.walk[Math.floor(bicho.passo) % sp.walk.length];
      angulo = inclinacao;
    }
    const figura = img(src);
    if (figura) {
      // Gira e "respira" em volta do ponto entre os cascos, para não sair do chão
      ctx.save();
      ctx.translate(cx, base);
      if (angulo) ctx.rotate(angulo);
      if (escalaY !== 1) ctx.scale(1, escalaY);
      ctx.drawImage(figura, -D / 2, -D + pad + lift, D, D);
      ctx.restore();
    }
    if (jogando && batida >= 0) desenharTontura(src, cx, base, D, pad);
    ctx.globalAlpha = 1;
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
      const py = Y(p.y);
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
      if (!e.repeat) pedirPulo();
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      e.preventDefault();
      teclas.direita = true;
    }
  }
  function teclaSubiu(e) {
    if (e.code === "ArrowRight" || e.code === "KeyD") teclas.direita = false;
  }
  // Saiu da janela (ou trocou de aba) segurando: solta tudo, para o bicho não sair correndo sozinho
  function soltarTudo() {
    apertos.clear();
    teclas.direita = false;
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
  const soltarCorrer = (e) => apertos.delete(e.pointerId);
  correrBtn.onpointerup = soltarCorrer;
  correrBtn.onpointerleave = soltarCorrer;
  correrBtn.onpointercancel = soltarCorrer;
  correrBtn.oncontextmenu = semMenu;
  // Se o botão sumir com o dedo em cima (chegou no mastro), o soltar chega aqui
  window.addEventListener("pointerup", soltarCorrer);
  window.addEventListener("pointercancel", soltarCorrer);

  pularBtn.onpointerdown = (e) => {
    e.preventDefault();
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
  deNovoBtn.onclick = () => {
    deNovoBtn.blur();
    silenciar();
    falar(FALA_COMECO);
    comecar(animal.id);
  };
  voltarBtn.onclick = () => {
    voltarBtn.blur();
    mostrarEscolha();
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
    window.removeEventListener("pointerdown", destravarSom, true);
    window.removeEventListener("keydown", destravarSom, true);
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
    cartoes.forEach((c) => (c.onclick = null));
    pularBtn.classList.remove("chamando");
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
