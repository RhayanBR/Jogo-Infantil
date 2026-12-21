import { useEffect, useRef } from "react";
import { criarVoz } from "./voz";
import { criarFalas } from "./falas";
import { sortearBicho } from "./bichos";
import { criarControle } from "./controle";

// "Espião": tudo visto de cima. O bicho começa numa salinha. Ela leva o bicho com o controle de
// arrastar (onde ela encosta o dedo aparece uma rodinha, e o bicho anda para o lado que ela puxa)
// ou com as setinhas do teclado; as portas abrem sozinhas quando ele chega perto. No corredor, um
// soldadinho anda para lá e para cá com uma luz vermelha na frente (é o que ele enxerga). Se o
// bicho entrar na luz vermelha, o soldadinho acha ele: "Achei você!", e a polícia vem buscar o
// bicho e leva de volta para o começo (é a parte engraçada). Se passar escondido, pega a chave e
// sai pela porta trancada. Cada fase tem outro bicho e fica um pouquinho mais difícil.
export default function Espiao() {
  const raizRef = useRef(null);

  useEffect(() => iniciarEspiao(raizRef.current), []);

  return (
    <div className="espiao" ref={raizRef}>
      <div className="predio">
        <div className="piso piso-sala" />
        <div className="piso piso-corredor" />
        <div className="piso piso-tesouro" />
        <div className="area-guardas" />
        <div className="paredes" />
        {[0, 1, 2].map((i) => (
          <div className={`porta porta-${i}`} key={i}>
            <span className="macaneta" />
            {i === 2 && <span className="cadeado">🔒</span>}
          </div>
        ))}
        <div className="chave">🔑</div>
        <div className="bicho-esp">
          <div className="vira">
            <div className="passo">
              <img alt="" draggable="false" />
            </div>
          </div>
          <span className="chave-levando">🔑</span>
        </div>
        <div className="viatura">
          <div className="rodas" />
          <div className="lataria">
            <span className="giroflex" />
          </div>
        </div>
      </div>
    </div>
  );
}

// O mundo é medido em "casinhas" (com o celular deitado: 15 de largura e 8 de altura).
// Com o celular em pé, tudo é desenhado girado: a salinha fica em cima e a chave embaixo.
const LARGURA = 15;
const ALTURA = 8;
const GROSSURA = 0.3; // das paredes
const VAO = 1.6; // largura das portas
const SALAS = [
  [0, 4], // a salinha do começo
  [4, 11], // o corredor do soldadinho
  [11, 15], // a sala da chave
];
const PORTAS = [
  { x: 4, y: 4 },
  { x: 11, y: 4 },
  { x: 15, y: 2, saida: true }, // trancada: só abre com a chave
];
const CHAVE = [13.1, 6.3];
const INICIO = [1.8, 4];
const VELOCIDADE = 2.4; // do bicho, em casinhas por segundo
const RAIO = 0.36; // o "tamanho" do bicho para bater nas paredes (menor que o desenho, para passar fácil)
const PERTO = 0.55; // a essa distância da porta (além do raio), ela abre sozinha
const ABERTURA = 32; // metade do ângulo da luz vermelha, em graus
const TOPO = 1.1; // o soldadinho anda entre essas duas alturas do corredor
const FUNDO = 6.9;

// Cada fase: onde ficam os soldadinhos, a velocidade deles e até onde a luz vermelha alcança.
// "fase" 0 começa em cima descendo; 1 começa embaixo subindo.
const NIVEIS = [
  { guardas: [{ x: 7.5, fase: 0 }], vel: 0.9, alcance: 2.6 },
  { guardas: [{ x: 7.5, fase: 0 }], vel: 1.3, alcance: 2.8 },
  { guardas: [{ x: 6, fase: 0 }, { x: 9, fase: 1 }], vel: 1.0, alcance: 2.5 },
  { guardas: [{ x: 6, fase: 0 }, { x: 9, fase: 1 }], vel: 1.3, alcance: 2.7 },
];

const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const limitar = (v, min, max) => Math.max(min, Math.min(max, v));
// Diferença entre dois ângulos, de -180 a 180
const diferenca = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
const regiao = (x) => (x < 4 ? 0 : x < 11 ? 1 : x < 15 ? 2 : 3); // 3 = lá fora

function iniciarEspiao(raiz) {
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
  const falas = criarFalas(voz, depois, "espiao"); // falas gravadas (public/sounds/espiao)
  const efeitos = new Set(); // efeitos tocando, para parar se ela sair do jogo
  const festa = new Set(); // estrelinhas da festa (ficam no body)

  const predio = raiz.querySelector(".predio");
  const pisos = [...raiz.querySelectorAll(".piso")];
  const paredes = raiz.querySelector(".paredes");
  const areaGuardas = raiz.querySelector(".area-guardas");
  const elPortas = [...raiz.querySelectorAll(".porta")];
  const cadeado = raiz.querySelector(".cadeado");
  const elChave = raiz.querySelector(".chave");
  const bicho = raiz.querySelector(".bicho-esp");
  const figura = bicho.querySelector("img");
  const carro = raiz.querySelector(".viatura");

  let deitado = true;
  let u = 40; // pixels por casinha
  let nivel = 0;
  let config = NIVEIS[0];
  let tipo = null;
  let pos = [...INICIO];
  let rota = []; // pontos por onde o bicho anda sozinho (saindo pela porta da saída)
  let portas = PORTAS.map((p) => ({ ...p, aberta: false }));
  let guardas = [];
  let temChave = false;
  let bloqueado = true; // falando no começo de cada fase: o dedo ainda não mexe o bicho
  let alarme = false; // um soldadinho achou o bicho: tudo para e vem a polícia
  let saindo = false; // saiu pela porta: festa
  let viatura = null; // a polícia: { pos, alvo, vel, ang, chegou }
  let quemAchou = null; // o soldadinho que achou o bicho
  let pulandoNoCarro = false;
  let sirene = null;
  let musica = null;
  let mexeu = false; // o bicho já andou nesta fase?
  let jaTocou = false; // ela já encostou na tela alguma vez (aí a mãozinha do infinito some)
  let ultimoToque = Date.now();
  let ultimoAviso = 0;
  const avisos = new Set(); // falas que só aparecem uma vez por fase
  let quadro = 0;
  let antes = 0;

  // O controle de arrastar (e as setinhas do teclado). O primeiro toque liga a musiquinha.
  const controle = criarControle(raiz, {
    aoTocar: () => {
      jaTocou = true;
      ultimoToque = Date.now();
      if (!musica) ligarMusica();
    },
  });

  // ---------- Medidas: do mundo para a tela ----------

  function naTela([x, y]) {
    return deitado ? [x * u, y * u] : [y * u, x * u];
  }

  // Ângulo do mundo (0 = para a direita, 90 = para baixo) para o ângulo na tela
  const angTela = (a) => (deitado ? a : 90 - a);

  function retangulo(el, x, y, w, h) {
    const [l, t, wl, hl] = deitado ? [x, y, w, h] : [y, x, h, w];
    el.style.left = `${l * u}px`;
    el.style.top = `${t * u}px`;
    el.style.width = `${wl * u}px`;
    el.style.height = `${hl * u}px`;
  }

  function medir() {
    const largura = raiz.clientWidth;
    const altura = raiz.clientHeight;
    deitado = largura >= altura;
    raiz.classList.toggle("em-pe", !deitado);
    // Sobra um pouco depois da porta de saída, para o bicho sair. A casinha de voltar fica no
    // canto de cima à esquerda, então sobra uma margem desse lado.
    const [wl, hl] = deitado ? [LARGURA + 1.4, ALTURA + 0.8] : [ALTURA + 0.8, LARGURA + 1.4];
    const esquerda = deitado ? 90 : 14;
    const topo = deitado ? 14 : 90;
    const livreL = largura - esquerda - 14;
    const livreA = altura - topo - 14;
    u = Math.min(livreL / wl, livreA / hl, 90);
    const [sobraL, sobraA] = deitado ? [0.3, 0.4] : [0.4, 0.3];
    retangulo(predio, 0, 0, LARGURA, ALTURA);
    predio.style.left = `${esquerda + (livreL - wl * u) / 2 + sobraL * u}px`;
    predio.style.top = `${topo + (livreA - hl * u) / 2 + sobraA * u}px`;
    raiz.style.setProperty("--u", `${u}px`);

    SALAS.forEach(([de, ate], i) => retangulo(pisos[i], de, 0, ate - de, ALTURA));
    retangulo(areaGuardas, 4, 0, 7, ALTURA);
    desenharParedes();

    // As portas giram na dobradiça (a ponta de cima, com o celular deitado) para o lado de dentro
    portas.forEach((p, i) => {
      const el = elPortas[i];
      retangulo(el, p.x - 0.12, p.y - VAO / 2, 0.24, VAO);
      el.style.transformOrigin = deitado ? "50% 0" : "0 50%";
      el.style.setProperty("--abre", deitado ? "-90deg" : "90deg");
    });

    // A chave balança com rotate/scale (CSS); por isso a posição vai em left/top, não em transform
    const [cx, cy] = naTela(CHAVE);
    elChave.style.left = `${cx}px`;
    elChave.style.top = `${cy}px`;
    desenhar();
  }

  function desenharParedes() {
    const g = GROSSURA / 2;
    const pedacos = [
      [-g, -g, LARGURA + GROSSURA, GROSSURA], // em cima
      [-g, ALTURA - g, LARGURA + GROSSURA, GROSSURA], // embaixo
      [-g, -g, GROSSURA, ALTURA + GROSSURA], // à esquerda
    ];
    // Paredes com porta: a de fora (direita) e as duas de dentro
    for (const p of portas) {
      pedacos.push([p.x - g, -g, GROSSURA, p.y - VAO / 2 + g]);
      pedacos.push([p.x - g, p.y + VAO / 2, GROSSURA, ALTURA - (p.y + VAO / 2) + g]);
    }
    paredes.innerHTML = "";
    for (const [x, y, w, h] of pedacos) {
      const el = document.createElement("div");
      el.className = "parede-esp";
      retangulo(el, x, y, w, h);
      paredes.appendChild(el);
    }
  }

  // ---------- Sons ----------

  // Efeitos gravados (public/sounds/<nome>.mp3). Sem o arquivo, fica em silêncio.
  function tocarEfeito(nome, volume = 0.7, repetir = false) {
    try {
      const audio = new Audio(`/sounds/${nome}.mp3`);
      audio.volume = volume;
      audio.loop = repetir;
      efeitos.add(audio);
      audio.onended = () => efeitos.delete(audio);
      audio.onerror = () => efeitos.delete(audio);
      audio.play().catch(() => efeitos.delete(audio));
      return audio;
    } catch {
      return null;
    }
  }

  // Musiquinha de espião, bem baixinha. Só começa no primeiro toque (o navegador não deixa antes).
  function ligarMusica() {
    try {
      musica = new Audio("/sounds/espiao/musica-fundo.mp3");
      musica.loop = true;
      musica.volume = 0.15;
      musica.play().catch(() => {});
    } catch {
      musica = {};
    }
  }

  const idDe = (t) => t.palavra.toLowerCase();
  const comMaiuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

  // Fala curtinha de ajuda: só se ninguém estiver falando e não falou há pouco
  function avisar(id, texto) {
    const agora = Date.now();
    if (voz.falando || bloqueado || alarme || saindo || agora - ultimoAviso < 3000) return false;
    ultimoAviso = agora;
    falas.falar([id], texto);
    return true;
  }

  // ---------- Portas, chave e o andar do bicho ----------

  // A porta brilha para mostrar aonde ir (e a voz ajuda, se for a hora)
  function chamarPorta(i, falar = true) {
    elPortas[i].classList.add("chamando");
    if (!falar) return;
    if (portas[i].saida && !temChave) avisar("trancada", "Está trancada! Precisa da chave!");
    else avisar("passa-porta", "Passa pela porta!");
  }

  function abrirPorta(i) {
    const porta = portas[i];
    porta.aberta = true;
    elPortas[i].classList.add("aberta");
    elPortas[i].classList.remove("chamando");
    tocarEfeito("espiao/efeito-porta", 0.6);
    if (i === 0 && !avisos.has("cuidado")) {
      avisos.add("cuidado");
      falas.falar(["cuidado"], "Cuidado com o guarda! Não passa na luz vermelha!");
    }
    // A porta de saída abriu: o bicho sai correndo sozinho
    if (porta.saida) rota = [[LARGURA - 0.5, porta.y], [LARGURA + 1.4, porta.y]];
  }

  // O bicho chegou perto de uma porta fechada: ela abre sozinha. A da saída, sem a chave,
  // só chacoalha (uma vez a cada vez que ele encosta).
  function abrirSePerto() {
    portas.forEach((p, i) => {
      if (p.aberta) return;
      const perto = Math.abs(pos[0] - p.x) < RAIO + PERTO && Math.abs(pos[1] - p.y) < VAO / 2 + 0.3;
      if (!perto) {
        p.encostou = false;
        return;
      }
      if (!p.saida || temChave) {
        abrirPorta(i);
        return;
      }
      if (p.encostou) return;
      p.encostou = true;
      const el = elPortas[i];
      el.classList.remove("treme");
      void el.offsetWidth;
      el.classList.add("treme");
      tocarEfeito("espiao/efeito-trancada", 0.6);
      avisar("trancada", "Está trancada! Precisa da chave!");
    });
  }

  // O bicho cabe aqui? Não atravessa as paredes de fora nem as de dentro; nas paredes com porta,
  // só passa pelo vão, e com a porta aberta.
  function livre(x, y) {
    const r = RAIO + GROSSURA / 2;
    if (y < r || y > ALTURA - r || x < r) return false;
    for (const p of portas) {
      if (Math.abs(x - p.x) >= r) continue;
      if (!p.aberta || Math.abs(y - p.y) > VAO / 2 - RAIO) return false;
    }
    return true;
  }

  // Anda para o lado que ela puxa o controle. Se ele está de frente para uma porta mas um
  // pouquinho para o lado, escorrega para o meio dela (assim ela não precisa acertar o vão).
  function mover(dt) {
    const d = controle.ler();
    if (!d) return false;
    ultimoToque = Date.now();
    const [mx, my] = deitado ? [d.x, d.y] : [d.y, d.x];
    const passo = VELOCIDADE * Math.min(1, 0.35 + d.forca) * dt;
    const [x0, y0] = pos;
    const nx = pos[0] + mx * passo;
    if (livre(nx, pos[1])) pos[0] = nx;
    else if (Math.abs(mx) > 0.3) {
      const porta = portas.find(
        (p) => Math.abs(nx - p.x) < RAIO + GROSSURA && Math.abs(pos[1] - p.y) < VAO / 2 + 0.6
      );
      if (porta && (porta.aberta || !porta.saida || temChave)) {
        const dy = porta.y - pos[1];
        pos[1] += Math.sign(dy) * Math.min(Math.abs(dy), passo);
      }
    }
    const ny = pos[1] + my * passo;
    if (livre(pos[0], ny)) pos[1] = ny;
    const andou = Math.hypot(pos[0] - x0, pos[1] - y0) > 0.0005;
    if (andou) mexeu = true;
    return andou;
  }

  function pegarChave() {
    temChave = true;
    elChave.classList.add("pegou");
    elChave.classList.remove("chamando");
    bicho.classList.add("com-chave");
    cadeado.textContent = "🔓";
    elPortas[2].classList.add("chamando");
    tocarEfeito("espiao/efeito-chave", 0.7);
    falas.falar(["pegou-chave"], "Aee! Pegou a chave! Agora vai para a porta!");
  }

  // ---------- Os soldadinhos ----------

  function criarGuardas() {
    areaGuardas.innerHTML = "";
    guardas = config.guardas.map(({ x, fase }) => {
      const el = document.createElement("div");
      el.className = "guarda";
      el.style.setProperty("--alcance", config.alcance);
      el.innerHTML =
        '<div class="visao"></div><div class="corpo-guarda"><div class="ombros"></div><div class="rosto"></div><div class="chapeu"></div></div><span class="alerta">!</span>';
      areaGuardas.appendChild(el);
      const dir = fase === 0 ? 1 : -1;
      return {
        x,
        y: fase === 0 ? TOPO : FUNDO,
        dir,
        ang: dir > 0 ? 90 : -90,
        estado: "andando",
        olhar: [],
        tempo: 0,
        el,
        corpo: el.querySelector(".corpo-guarda"),
        visao: el.querySelector(".visao"),
      };
    });
  }

  function girar(g, alvo, velocidade, dt) {
    const d = diferenca(alvo, g.ang);
    const passo = velocidade * dt;
    g.ang = Math.abs(d) <= passo ? alvo : g.ang + Math.sign(d) * passo;
    return Math.abs(diferenca(alvo, g.ang)) < 1;
  }

  // Anda para baixo e para cima. Em cada ponta, para e olha para um lado e para o outro.
  function moverGuarda(g, dt) {
    if (g.estado === "andando") {
      const virado = girar(g, g.dir > 0 ? 90 : -90, 300, dt);
      if (!virado) return;
      g.y += g.dir * config.vel * dt;
      if ((g.dir > 0 && g.y >= FUNDO) || (g.dir < 0 && g.y <= TOPO)) {
        g.y = limitar(g.y, TOPO, FUNDO);
        g.estado = "olhando";
        g.olhar = Math.random() < 0.5 ? [180, 0] : [0, 180];
        g.tempo = 0;
      }
    } else if (g.estado === "olhando") {
      if (!girar(g, g.olhar[0], 220, dt)) return;
      g.tempo += dt;
      if (g.tempo < 0.8) return;
      g.olhar.shift();
      g.tempo = 0;
      if (!g.olhar.length) {
        g.estado = "andando";
        g.dir = -g.dir;
      }
    }
  }

  // O bicho está na luz vermelha (ou encostou no soldadinho)? Só vale dentro do corredor.
  function viu(g) {
    if (pos[0] < 4.35 || pos[0] > 10.65) return false;
    const dx = pos[0] - g.x;
    const dy = pos[1] - g.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.85) return true;
    if (d > config.alcance) return false;
    return Math.abs(diferenca((Math.atan2(dy, dx) * 180) / Math.PI, g.ang)) < ABERTURA;
  }

  // ---------- Pegou! ----------

  function pego(g) {
    alarme = true;
    rota = [];
    g.estado = "achou";
    quemAchou = g;
    g.el.classList.add("achou");
    bicho.classList.remove("andando");
    bicho.classList.add("assustado");
    tocarEfeito("espiao/efeito-apito", 0.7);
    const id = idDe(tipo);
    depois(
      () => falas.falar(["guarda-achei", `pegou-${id}`], `Achei você! Ihh! O guarda pegou ${tipo.nome}!`, chamarPolicia),
      400
    );
  }

  // A polícia chega com a sirene pelo lado contrário ao do soldadinho (de cima ou de baixo, com o
  // celular deitado), para do lado do bicho, ele pula no carro e o carro vai embora de ré.
  // Depois o bicho aparece no começo.
  function chamarPolicia() {
    sirene = tocarEfeito("espiao/efeito-sirene", 0.5, true);
    falas.falar(["policia"], "Lá vem a polícia!");
    carro.classList.add("visivel");
    const lado = quemAchou && quemAchou.y < pos[1] ? 1 : -1; // 1: vem de baixo; -1: vem de cima
    const longe = lado > 0 ? ALTURA + 3 : -3;
    viatura = {
      pos: [pos[0], longe],
      alvo: [pos[0], pos[1] + lado * 1.6],
      vel: 4,
      ang: lado > 0 ? -90 : 90,
      longe,
      chegou: () => {
        bicho.classList.remove("assustado");
        pulandoNoCarro = true;
      },
    };
  }

  function entrouNoCarro() {
    pulandoNoCarro = false;
    bicho.classList.add("no-carro");
    depois(() => {
      viatura.alvo = [viatura.pos[0], viatura.longe];
      viatura.vel = 5;
      viatura.chegou = voltarAoComeco;
    }, 500);
  }

  function voltarAoComeco() {
    viatura = null;
    carro.classList.remove("visivel");
    if (sirene) sirene.pause();
    sirene = null;
    guardas.forEach((g) => {
      if (g.estado === "achou") g.estado = "andando";
      g.el.classList.remove("achou");
    });
    pos = [...INICIO];
    rota = [];
    bicho.classList.remove("no-carro", "assustado", "direita");
    aparecer();
    alarme = false;
    bloqueado = true;
    falas.falar(["de-novo"], "Tenta de novo!", () => {
      bloqueado = false;
      ultimoToque = Date.now();
    });
  }

  // ---------- Saiu pela porta: festa! ----------

  function saiu() {
    saindo = true;
    bloqueado = true;
    bicho.classList.add("feliz");
    tocarEfeito("labirinto/efeito-saida", 0.7);
    const r = elPortas[2].getBoundingClientRect();
    explosao(r.left + r.width / 2, r.top + r.height / 2);
    const id = idDe(tipo);
    depois(
      () =>
        falas.somEFala(tipo, [`saiu-${id}`], `Aee! ${comMaiuscula(tipo.nome)} conseguiu sair!`, () =>
          depois(() => {
            predio.classList.add("sumindo");
            depois(() => {
              comecarNivel();
              predio.classList.remove("sumindo");
            }, 450);
          }, 700)
        ),
      500
    );
  }

  function explosao(x, y) {
    const emojis = ["⭐", "🌟", "✨", "🎉"];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement("span");
      el.className = "festa";
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const angulo = Math.random() * Math.PI * 2;
      const longe = 60 + Math.random() * 150;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.fontSize = `${1.5 + Math.random() * 2}rem`;
      el.style.animationDelay = `${Math.random() * 0.3}s`;
      el.style.setProperty("--x", `${Math.cos(angulo) * longe}px`);
      el.style.setProperty("--y", `${Math.sin(angulo) * longe}px`);
      el.style.setProperty("--giro", `${Math.random() * 720 - 360}deg`);
      document.body.appendChild(el);
      festa.add(el);
      depois(() => {
        el.remove();
        festa.delete(el);
      }, 2200);
    }
  }

  // ---------- Começo de cada fase ----------

  function aparecer() {
    bicho.classList.remove("aparecendo");
    void bicho.offsetWidth;
    bicho.classList.add("aparecendo");
    depois(() => bicho.classList.remove("aparecendo"), 600);
    tocarEfeito("monstrinho-pop", 0.6);
  }

  function comecarNivel() {
    config = NIVEIS[Math.min(nivel, NIVEIS.length - 1)];
    nivel++;
    portas = PORTAS.map((p) => ({ ...p, aberta: false }));
    elPortas.forEach((el) => el.classList.remove("aberta", "chamando", "treme"));
    cadeado.textContent = "🔒";
    temChave = false;
    elChave.classList.remove("pegou", "chamando");
    avisos.clear();
    saindo = false;
    alarme = false;
    criarGuardas();

    tipo = sortearBicho();
    figura.src = tipo.imagem;
    raiz.style.setProperty("--tam", (0.75 + (0.3 * (tipo.escala - 0.45)) / 1.05).toFixed(2));
    pos = [...INICIO];
    rota = [];
    mexeu = false;
    bicho.className = "bicho-esp";
    medir();
    aparecer();
    if (!jaTocou) controle.mostrarMao();

    bloqueado = true;
    const id = idDe(tipo);
    depois(
      () =>
        falas.falar([`comeco-${id}`], `Vamos ajudar ${tipo.nome} a pegar a chave!`, () => {
          bloqueado = false;
          ultimoToque = Date.now();
          chamarPorta(0, false);
        }),
      500
    );
  }

  // Ela ficou um tempo sem tocar: uma ajudinha do que fazer agora
  function dica() {
    const r = regiao(pos[0]);
    if (!mexeu) {
      controle.mostrarMao();
      avisar("arrasta", "Põe o dedo na tela e arrasta!");
    } else if (r === 0) chamarPorta(0);
    else if (r === 1) {
      chamarPorta(1, false);
      avisar("espera", "Espera o guarda passar e vai!");
    } else if (!temChave) {
      elChave.classList.add("chamando");
      avisar("olha-chave", "Olha a chave! Vai lá pegar!");
    } else chamarPorta(2);
  }

  // ---------- A cada quadro ----------

  function andarPara(alvo, passo) {
    const dx = alvo[0] - pos[0];
    const dy = alvo[1] - pos[1];
    const d = Math.hypot(dx, dy);
    if (d <= passo) {
      pos = [...alvo];
      return true;
    }
    pos = [pos[0] + (dx / d) * passo, pos[1] + (dy / d) * passo];
    return false;
  }

  function passo(agora) {
    const dt = Math.min(0.05, (agora - (antes || agora)) / 1000);
    antes = agora;

    if (!alarme) guardas.forEach((g) => moverGuarda(g, dt));
    else {
      // O soldadinho que achou vira para o bicho
      const g = guardas.find((x) => x.estado === "achou");
      if (g) girar(g, (Math.atan2(pos[1] - g.y, pos[0] - g.x) * 180) / Math.PI, 400, dt);
    }

    // O bicho anda pelo caminho
    const de = naTela(pos);
    let andando = false;
    if (pulandoNoCarro && viatura) {
      if (andarPara(viatura.pos, 3.5 * dt)) entrouNoCarro();
    } else if (rota.length && !alarme) {
      andando = true;
      if (andarPara(rota[0], VELOCIDADE * dt)) rota.shift();
    } else if (!bloqueado && !alarme && !saindo) {
      andando = mover(dt);
    }
    const para = naTela(pos);
    if (para[0] > de[0] + 0.01) bicho.classList.add("direita");
    if (para[0] < de[0] - 0.01) bicho.classList.remove("direita");
    bicho.classList.toggle("andando", andando);

    if (!alarme && !saindo) {
      if (!bloqueado) abrirSePerto();
      if (!temChave && distancia(pos, CHAVE) < 0.8) pegarChave();
      if (regiao(pos[0]) === 2 && !temChave && !avisos.has("chave") && avisar("olha-chave", "Olha a chave! Vai lá pegar!")) {
        avisos.add("chave");
        elChave.classList.add("chamando");
      }
      const achou = guardas.find(viu);
      if (achou) pego(achou);
      else if (pos[0] > LARGURA + 0.4) saiu();
      if (!bloqueado && Date.now() - ultimoToque > 12000 && !voz.falando) {
        ultimoToque = Date.now();
        dica();
      }
    }

    // A polícia
    if (viatura) {
      const v = viatura;
      const dx = v.alvo[0] - v.pos[0];
      const dy = v.alvo[1] - v.pos[1];
      const d = Math.hypot(dx, dy);
      const p = v.vel * dt;
      if (d <= p) {
        v.pos = [...v.alvo];
        if (v.chegou) {
          const fn = v.chegou;
          v.chegou = null;
          fn();
        }
      } else v.pos = [v.pos[0] + (dx / d) * p, v.pos[1] + (dy / d) * p];
    }

    desenhar();
    quadro = requestAnimationFrame(passo);
  }

  function desenhar() {
    const [bx, by] = naTela(pos);
    bicho.style.transform = `translate(${bx}px, ${by}px)`;
    for (const g of guardas) {
      const [gx, gy] = naTela([g.x - 4, g.y]);
      g.el.style.transform = `translate(${gx}px, ${gy}px)`;
      g.el.classList.toggle("andando", g.estado === "andando");
      const a = angTela(g.ang);
      g.corpo.style.transform = `rotate(${a + 90}deg)`;
      g.visao.style.transform = `rotate(${a}deg)`;
    }
    if (viatura) {
      const [cx, cy] = naTela(viatura.pos);
      carro.style.transform = `translate(${cx}px, ${cy}px) rotate(${angTela(viatura.ang) + 90}deg)`;
    }
  }

  window.addEventListener("resize", medir);
  document.body.classList.add("luvinha"); // o mouse vira a luvinha, igual nos outros jogos

  comecarNivel();
  quadro = requestAnimationFrame(passo);

  // Limpeza: para voz, sons, timers e quadros e devolve o DOM ao estado inicial
  return () => {
    cancelAnimationFrame(quadro);
    falas.parar();
    efeitos.forEach((a) => a.pause());
    efeitos.clear();
    if (musica && musica.pause) musica.pause();
    timers.forEach(clearTimeout);
    timers.clear();
    festa.forEach((el) => el.remove());
    festa.clear();
    controle.limpar();
    window.removeEventListener("resize", medir);
    document.body.classList.remove("luvinha");
    paredes.innerHTML = "";
    areaGuardas.innerHTML = "";
    elPortas.forEach((el) => el.classList.remove("aberta", "chamando", "treme"));
    cadeado.textContent = "🔒";
    elChave.classList.remove("pegou", "chamando");
    bicho.className = "bicho-esp";
    bicho.style.transform = "";
    carro.classList.remove("visivel");
    predio.classList.remove("sumindo");
  };
}
