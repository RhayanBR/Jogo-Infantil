import { useEffect, useRef } from "react";
import { criarVoz } from "./voz";
import { criarFalas } from "./falas";
import { sortearBicho } from "./bichos";

// "Labirinto": um labirinto de arbustos visto de cima. O bicho começa na entrada (no cantinho de
// cima) e ela arrasta o dedo (ou toca no caminho) para levar o bicho até a saída, onde fica o
// celeiro. Também dá para andar uma casinha por vez com as setinhas da tela (uma cruz de botões
// grandes) ou com as setinhas do teclado.
// Achou a saída: festa, o bicho entra no celeiro e vem outro bicho num labirinto novo, um
// pouquinho maior.
export default function Labirinto() {
  const raizRef = useRef(null);

  useEffect(() => iniciarLabirinto(raizRef.current), []);

  return (
    <div className="labirinto" ref={raizRef}>
      <div className="tabuleiro">
        <div className="pisadas" />
        <div className="paredes" />
        <div className="dicas" />
        <img className="casinha" src="/cenario/celeiro-aberto.png" alt="" draggable="false" />
        <div className="bicho-lab">
          <div className="vira">
            <div className="passo">
              <img alt="" draggable="false" />
            </div>
          </div>
        </div>
      </div>
      <div className="setinhas">
        {SETINHAS.map(([lado, tecla, nome]) => (
          <button key={lado} type="button" className={`setinha ${lado}`} data-tecla={tecla} aria-label={nome}>
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}

// Tamanho de cada labirinto (colunas x linhas com o celular deitado; em pé, ele gira).
// Começa bem pequenininho e cresce a cada bicho que acha a saída, até o último tamanho.
const TAMANHOS = [
  [3, 2],
  [4, 3],
  [5, 3],
  [5, 4],
  [6, 4],
  [7, 5],
];
const PASSO = 220; // quanto tempo o bicho leva para andar uma casinha, em ms
const ALCANCE = 3; // até quantas casinhas ele anda de uma vez quando o caminho tem encruzilhada
const DICA = 12000; // se ela ficar esse tempo sem mexer o bicho, o caminho brilha

// As setinhas do teclado, na direção da tela (coluna, linha)
const SETAS = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

// As setinhas da tela (para tocar ou clicar), arrumadas numa cruz: em cima, dos lados e embaixo
const SETINHAS = [
  ["cima", "ArrowUp", "Para cima"],
  ["esquerda", "ArrowLeft", "Para a esquerda"],
  ["direita", "ArrowRight", "Para a direita"],
  ["baixo", "ArrowDown", "Para baixo"],
];

const LADOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const chaveDe = ([x, y]) => `${x},${y}`;
const igual = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const juntar = (a, b) => {
  const [p, q] = chaveDe(a) < chaveDe(b) ? [a, b] : [b, a];
  return `${chaveDe(p)}|${chaveDe(q)}`;
};

// Labirinto "perfeito": de qualquer casinha dá para chegar em qualquer outra por um caminho só.
// Cava corredores andando ao acaso e voltando quando fica sem saída (busca em profundidade).
function cavar(colunas, linhas) {
  const abertos = new Set();
  const visto = new Set(["0,0"]);
  const pilha = [[0, 0]];
  while (pilha.length) {
    const [x, y] = pilha[pilha.length - 1];
    const livres = LADOS.map(([dx, dy]) => [x + dx, y + dy]).filter(
      ([a, b]) => a >= 0 && b >= 0 && a < colunas && b < linhas && !visto.has(`${a},${b}`)
    );
    if (!livres.length) {
      pilha.pop();
      continue;
    }
    const prox = livres[Math.floor(Math.random() * livres.length)];
    abertos.add(juntar([x, y], prox));
    visto.add(chaveDe(prox));
    pilha.push(prox);
  }
  return abertos;
}

function iniciarLabirinto(raiz) {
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
  const falas = criarFalas(voz, depois, "labirinto"); // falas gravadas (public/sounds/labirinto)
  const efeitos = new Set(); // efeitos tocando, para parar se ela sair do jogo
  const festa = new Set(); // estrelinhas da festa (ficam no body)

  const tabuleiro = raiz.querySelector(".tabuleiro");
  const paredes = raiz.querySelector(".paredes");
  const pisadas = raiz.querySelector(".pisadas");
  const dicas = raiz.querySelector(".dicas");
  const casinha = raiz.querySelector(".casinha");
  const bicho = raiz.querySelector(".bicho-lab");
  const figura = bicho.querySelector("img");

  let nivel = 0;
  let colunas = 3;
  let linhas = 2;
  let abertos = new Set();
  let saida = [2, 1];
  let tipo = null;
  let atual = [0, 0]; // onde o bicho está
  let indo = null; // a casinha para onde ele está andando agora (ou null, parado)
  let fila = []; // as próximas casinhas do caminho
  const pisou = new Set(); // casinhas por onde ele já passou (ficam com pegadinhas)
  let bloqueado = true; // enquanto fala no começo e na festa, o dedo não mexe o bicho
  let arrastando = false;
  let primeiraVez = true;
  let tempoDaDica = null;
  let ultimaBatida = 0;

  // Medidas da tela: o labirinto é guardado sempre "deitado"; com o celular em pé, ele é
  // desenhado girado (as colunas viram linhas), e a entrada fica em cima e a saída embaixo.
  let deitado = true;
  let celula = 60;

  function naTela([x, y]) {
    const [c, l] = deitado ? [x, y] : [y, x];
    return [c * celula, l * celula];
  }

  function daTela(px, py) {
    const c = Math.floor(px / celula);
    const l = Math.floor(py / celula);
    return deitado ? [c, l] : [l, c];
  }

  const dentro = ([x, y]) => x >= 0 && y >= 0 && x < colunas && y < linhas;

  function vizinhos(c) {
    return LADOS.map(([dx, dy]) => [c[0] + dx, c[1] + dy]).filter((v) => dentro(v) && abertos.has(juntar(c, v)));
  }

  // O caminho (único) de uma casinha até outra, com as duas pontas
  function caminho(de, ate) {
    const veio = new Map([[chaveDe(de), null]]);
    const fila = [de];
    while (fila.length) {
      const c = fila.shift();
      if (igual(c, ate)) break;
      for (const v of vizinhos(c)) {
        if (!veio.has(chaveDe(v))) {
          veio.set(chaveDe(v), c);
          fila.push(v);
        }
      }
    }
    if (!veio.has(chaveDe(ate))) return null;
    const lista = [];
    for (let c = ate; c; c = veio.get(chaveDe(c))) lista.unshift(c);
    return lista;
  }

  // Escolhe, entre alguns labirintos sorteados, um em que o caminho até a saída não seja nem
  // curto demais (sem graça) nem passe por todas as casinhas (sem nenhuma escolha)
  function novoDesenho() {
    const alvo = colunas * linhas * 0.55;
    let melhor = null;
    let nota = Infinity;
    for (let i = 0; i < 12; i++) {
      abertos = cavar(colunas, linhas);
      const tamanho = caminho([0, 0], saida).length;
      if (Math.abs(tamanho - alvo) < nota) {
        nota = Math.abs(tamanho - alvo);
        melhor = abertos;
      }
    }
    abertos = melhor;
  }

  // ---------- Desenho ----------

  function medir() {
    const largura = raiz.clientWidth;
    const altura = raiz.clientHeight;
    deitado = largura >= altura;
    // Um lugar a mais depois da saída, para o celeiro. A casinha de voltar fica no canto de
    // cima à esquerda, então sobra uma margem desse lado. As setinhas da tela ficam à direita
    // (deitado) ou embaixo (em pé), e também guardam o espaço delas.
    const [cTela, lTela] = deitado ? [colunas + 1, linhas] : [linhas, colunas + 1];
    const tecla = Math.round(Math.max(46, Math.min(72, Math.min(largura, altura) * 0.15)));
    raiz.style.setProperty("--tecla", `${tecla}px`);
    raiz.classList.toggle("em-pe", !deitado);
    const reserva = tecla * 3 + 44; // a cruz (3 botões e os vãos) e uma folga para o celeiro
    const esquerda = deitado ? 90 : 14;
    const topo = deitado ? 14 : 90;
    const livreL = largura - esquerda - (deitado ? reserva : 14);
    const livreA = altura - topo - (deitado ? 14 : reserva);
    celula = Math.floor(Math.min(livreL / cTela, livreA / lTela, 150));
    const x0 = esquerda + (livreL - cTela * celula) / 2;
    const y0 = topo + (livreA - lTela * celula) / 2;
    tabuleiro.style.left = `${x0}px`;
    tabuleiro.style.top = `${y0}px`;
    tabuleiro.style.width = `${(deitado ? colunas : linhas) * celula}px`;
    tabuleiro.style.height = `${(deitado ? linhas : colunas) * celula}px`;
    raiz.style.setProperty("--celula", `${celula}px`);

    desenharParedes();
    const [cx, cy] = naTela([colunas, linhas - 1]);
    casinha.style.left = `${cx}px`;
    casinha.style.top = `${cy}px`;
    pisadas.innerHTML = "";
    pisou.forEach((k) => pintarPisada(k.split(",").map(Number)));
    limparDica();

    bicho.classList.add("sem-transicao");
    colocar(indo || atual);
    void bicho.offsetWidth;
    bicho.classList.remove("sem-transicao");
  }

  // As paredes de arbusto: cada pedaço reto vira uma barra (pedaços em linha são juntados)
  function desenharParedes() {
    const deitadas = []; // [linha da grade, de x, até x]
    const empe = []; // [coluna da grade, de y, até y]
    for (let x = 0; x < colunas; x++) {
      deitadas.push([0, x, x + 1]);
      deitadas.push([linhas, x, x + 1]);
    }
    for (let y = 0; y < linhas; y++) {
      if (y !== 0) empe.push([0, y, y + 1]); // a entrada, à esquerda da primeira casinha
      if (y !== linhas - 1) empe.push([colunas, y, y + 1]); // a saída, à direita da última
    }
    for (let x = 0; x < colunas; x++) {
      for (let y = 0; y < linhas; y++) {
        if (x < colunas - 1 && !abertos.has(juntar([x, y], [x + 1, y]))) empe.push([x + 1, y, y + 1]);
        if (y < linhas - 1 && !abertos.has(juntar([x, y], [x, y + 1]))) deitadas.push([y + 1, x, x + 1]);
      }
    }

    const juntas = (lista) => {
      lista.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const saida = [];
      for (const p of lista) {
        const ultimo = saida[saida.length - 1];
        if (ultimo && ultimo[0] === p[0] && ultimo[2] === p[1]) ultimo[2] = p[2];
        else saida.push([...p]);
      }
      return saida;
    };

    const grossura = Math.max(8, celula * 0.2);
    paredes.innerHTML = "";
    const barra = (a, b) => {
      // a e b são cantos da grade, já na tela
      const el = document.createElement("div");
      el.className = "parede";
      el.style.left = `${Math.min(a[0], b[0]) * celula - grossura / 2}px`;
      el.style.top = `${Math.min(a[1], b[1]) * celula - grossura / 2}px`;
      el.style.width = `${Math.abs(a[0] - b[0]) * celula + grossura}px`;
      el.style.height = `${Math.abs(a[1] - b[1]) * celula + grossura}px`;
      paredes.appendChild(el);
    };
    const girar = ([x, y]) => (deitado ? [x, y] : [y, x]);
    juntas(deitadas).forEach(([y, de, ate]) => barra(girar([de, y]), girar([ate, y])));
    juntas(empe).forEach(([x, de, ate]) => barra(girar([x, de]), girar([x, ate])));
  }

  function colocar(c) {
    const [px, py] = naTela(c);
    bicho.style.transform = `translate(${px}px, ${py}px)`;
  }

  function pintarPisada(c) {
    const [px, py] = naTela(c);
    const el = document.createElement("span");
    el.className = "pisada";
    el.textContent = "🐾";
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
    pisadas.appendChild(el);
  }

  function pisar(c) {
    const k = chaveDe(c);
    if (pisou.has(k)) return;
    pisou.add(k);
    pintarPisada(c);
  }

  // Os emojis e as figuras olham para a esquerda: andando para a direita, o bicho vira
  function virar(de, para) {
    const dx = naTela(para)[0] - naTela(de)[0];
    if (dx > 0) bicho.classList.add("direita");
    if (dx < 0) bicho.classList.remove("direita");
  }

  // ---------- Sons ----------

  // Efeitos gravados (public/sounds/<nome>.mp3): passinho, batida no arbusto, saída.
  // Sem o arquivo, fica em silêncio.
  function tocarEfeito(nome, volume = 0.7) {
    try {
      const audio = new Audio(`/sounds/${nome}.mp3`);
      audio.volume = volume;
      efeitos.add(audio);
      audio.onended = () => efeitos.delete(audio);
      audio.onerror = () => efeitos.delete(audio);
      audio.play().catch(() => efeitos.delete(audio));
    } catch {}
  }

  const idDe = (t) => t.palavra.toLowerCase();
  const comMaiuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

  // ---------- Andar ----------

  // O dedo está em cima da casinha "alvo": o bicho vai até lá pelo caminho, se for perto
  // (até ALCANCE casinhas) ou se for um corredor reto sem encruzilhada (aí ela não está
  // pulando nenhuma escolha). Se o alvo for do outro lado de um arbusto, o bicho bate nele.
  function irPara(alvo) {
    const origem = indo || atual;
    if (igual(alvo, origem)) {
      fila = [];
      return;
    }
    const rota = caminho(origem, alvo);
    if (!rota) return;
    const semEncruzilhada = rota.slice(1, -1).every((c) => vizinhos(c).length <= 2);
    if (rota.length - 1 <= ALCANCE || semEncruzilhada) {
      fila = rota.slice(1);
      if (!indo) andar();
    } else if (Math.abs(alvo[0] - origem[0]) + Math.abs(alvo[1] - origem[1]) === 1) {
      bater();
    }
  }

  function andar() {
    if (!fila.length) {
      indo = null;
      bicho.classList.remove("andando");
      return;
    }
    const prox = fila.shift();
    indo = prox;
    virar(atual, prox);
    bicho.classList.add("andando");
    colocar(prox);
    tocarEfeito("labirinto/efeito-passo", 0.3);
    esperarDica();
    depois(() => {
      atual = prox;
      indo = null;
      pisar(atual);
      if (igual(atual, saida)) chegou();
      else andar();
    }, PASSO);
  }

  // Tentou passar pelo arbusto: o bicho balança e faz "tum" (no máximo uma vez a cada pouco)
  function bater() {
    const agora = Date.now();
    if (agora - ultimaBatida < 700) return;
    ultimaBatida = agora;
    bicho.classList.remove("bateu");
    void bicho.offsetWidth;
    bicho.classList.add("bateu");
    depois(() => bicho.classList.remove("bateu"), 400);
    tocarEfeito("labirinto/efeito-parede", 0.5);
  }

  function mexer(evento) {
    if (bloqueado) return;
    const r = tabuleiro.getBoundingClientRect();
    const px = evento.clientX - r.left;
    const py = evento.clientY - r.top;
    if (px < 0 || py < 0 || px >= r.width || py >= r.height) return;
    irPara(daTela(px, py));
  }

  const apertar = (e) => {
    arrastando = true;
    mexer(e);
  };
  const arrastar = (e) => {
    if (arrastando) mexer(e);
  };
  const soltar = () => {
    arrastando = false;
    soltarSetinha();
  };

  // Um passo para um lado da tela (setinha da tela ou do teclado): o bicho anda uma casinha para
  // lá e vira para esse lado; se tiver arbusto, bate nele. Guarda no máximo 2 passos, para não
  // sair disparado quando ela segura a setinha.
  function darPasso([dc, dl]) {
    if (bloqueado || fila.length >= 2) return;
    const [dx, dy] = deitado ? [dc, dl] : [dl, dc]; // em pé, o labirinto está girado
    const de = fila.length ? fila[fila.length - 1] : indo || atual;
    const para = [de[0] + dx, de[1] + dy];
    if (dentro(para) && abertos.has(juntar(de, para))) {
      fila.push(para);
      if (!indo) andar();
    } else bater();
  }

  const teclar = (e) => {
    const seta = SETAS[e.key];
    if (!seta) return;
    e.preventDefault(); // as setinhas não rolam a página
    darPasso(seta);
  };

  // Setinhas da tela: tocar dá um passo; segurando, o bicho continua andando até ela soltar
  let segurada = null; // { botao, vez }

  function soltarSetinha() {
    if (!segurada) return;
    segurada.botao.classList.remove("apertada");
    clearTimeout(segurada.vez);
    timers.delete(segurada.vez);
    segurada = null;
  }

  const apertarSetinha = (e) => {
    e.stopPropagation(); // não conta como toque no labirinto
    e.preventDefault();
    soltarSetinha();
    const botao = e.currentTarget;
    const seta = SETAS[botao.dataset.tecla];
    botao.classList.add("apertada");
    const minha = { botao, vez: null };
    segurada = minha;
    const repetir = () => {
      if (segurada !== minha) return;
      darPasso(seta);
      minha.vez = depois(repetir, PASSO);
    };
    repetir();
  };

  const setinhas = [...raiz.querySelectorAll(".setinha")];

  // ---------- Dica ----------

  // Ela ficou um tempo sem mexer: as próximas casinhas do caminho certo brilham
  function esperarDica() {
    if (tempoDaDica) {
      clearTimeout(tempoDaDica);
      timers.delete(tempoDaDica);
    }
    tempoDaDica = depois(mostrarDica, DICA);
  }

  function mostrarDica() {
    tempoDaDica = null;
    if (bloqueado) return;
    limparDica();
    const rota = caminho(indo || atual, saida);
    rota.slice(1, 4).forEach((c, i) => {
      const [px, py] = naTela(c);
      const el = document.createElement("span");
      el.className = "dica-lab";
      el.style.left = `${px}px`;
      el.style.top = `${py}px`;
      el.style.animationDelay = `${i * 0.25}s`;
      dicas.appendChild(el);
    });
    falas.falar(["vem-por-aqui"], "Vem por aqui!");
    depois(limparDica, 5000);
    esperarDica();
  }

  function limparDica() {
    dicas.innerHTML = "";
  }

  // ---------- Começo e fim de cada labirinto ----------

  function novoLabirinto() {
    [colunas, linhas] = TAMANHOS[Math.min(nivel, TAMANHOS.length - 1)];
    nivel++;
    saida = [colunas - 1, linhas - 1];
    novoDesenho();

    tipo = sortearBicho();
    figura.src = tipo.imagem;
    // Bichos grandes ocupam a casinha toda; os pequenos (formiga) ficam menores
    raiz.style.setProperty("--tam", (0.7 + (0.22 * (tipo.escala - 0.45)) / 1.05).toFixed(2));

    atual = [0, 0];
    indo = null;
    fila = [];
    pisou.clear();
    bicho.classList.remove("andando", "feliz", "entrando", "direita");
    casinha.classList.remove("feliz");
    medir();
    pisar(atual);

    bicho.classList.add("aparecendo");
    depois(() => bicho.classList.remove("aparecendo"), 600);
    tocarEfeito("monstrinho-pop", 0.6);

    bloqueado = true;
    const id = idDe(tipo);
    const pedido = `Ajuda ${tipo.nome} a achar a saída!`;
    const gravacoes = primeiraVez ? ["vamos-brincar", `ajuda-${id}`] : [`ajuda-${id}`];
    const texto = primeiraVez ? `Vamos brincar de labirinto! ${pedido}` : pedido;
    primeiraVez = false;
    depois(
      () =>
        falas.falar(gravacoes, texto, () => {
          bloqueado = false;
          esperarDica();
        }),
      500
    );
  }

  // Chegou na saída: festa! O bicho faz o som dele, a voz comemora e ele entra no celeiro
  function chegou() {
    bloqueado = true;
    arrastando = false;
    fila = [];
    limparDica();
    if (tempoDaDica) clearTimeout(tempoDaDica);
    tempoDaDica = null;
    bicho.classList.remove("andando");
    bicho.classList.add("feliz");
    casinha.classList.add("feliz");
    tocarEfeito("labirinto/efeito-saida", 0.7);
    const r = casinha.getBoundingClientRect();
    explosao(r.left + r.width / 2, r.top + r.height / 2);

    const id = idDe(tipo);
    depois(
      () =>
        falas.somEFala(tipo, [`achou-${id}`], `Aee! ${comMaiuscula(tipo.nome)} achou a saída!`, () => {
          bicho.classList.remove("feliz");
          const celeiro = [colunas, linhas - 1];
          virar(atual, celeiro);
          colocar(celeiro);
          depois(() => bicho.classList.add("entrando"), PASSO);
          depois(trocar, PASSO + 900);
        }),
      600
    );
  }

  function trocar() {
    tabuleiro.classList.add("sumindo");
    depois(() => {
      novoLabirinto();
      tabuleiro.classList.remove("sumindo");
    }, 450);
  }

  function explosao(x, y) {
    const emojis = ["⭐", "🌟", "✨", "🎉"];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement("span");
      el.className = "festa";
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const angulo = Math.random() * Math.PI * 2;
      const distancia = 60 + Math.random() * 150;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.fontSize = `${1.5 + Math.random() * 2}rem`;
      el.style.animationDelay = `${Math.random() * 0.3}s`;
      el.style.setProperty("--x", `${Math.cos(angulo) * distancia}px`);
      el.style.setProperty("--y", `${Math.sin(angulo) * distancia}px`);
      el.style.setProperty("--giro", `${Math.random() * 720 - 360}deg`);
      document.body.appendChild(el);
      festa.add(el);
      depois(() => {
        el.remove();
        festa.delete(el);
      }, 2200);
    }
  }

  raiz.addEventListener("pointerdown", apertar);
  raiz.addEventListener("pointermove", arrastar);
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
  window.addEventListener("resize", medir);
  window.addEventListener("keydown", teclar);
  setinhas.forEach((b) => b.addEventListener("pointerdown", apertarSetinha));
  document.body.classList.add("luvinha"); // o mouse vira a luvinha, igual nos outros jogos

  novoLabirinto();

  // Limpeza: para voz, sons e timers e devolve o DOM ao estado inicial
  return () => {
    falas.parar();
    efeitos.forEach((a) => a.pause());
    efeitos.clear();
    timers.forEach(clearTimeout);
    timers.clear();
    festa.forEach((el) => el.remove());
    festa.clear();
    raiz.removeEventListener("pointerdown", apertar);
    raiz.removeEventListener("pointermove", arrastar);
    window.removeEventListener("pointerup", soltar);
    window.removeEventListener("pointercancel", soltar);
    window.removeEventListener("resize", medir);
    window.removeEventListener("keydown", teclar);
    setinhas.forEach((b) => b.removeEventListener("pointerdown", apertarSetinha));
    soltarSetinha();
    document.body.classList.remove("luvinha");
    paredes.innerHTML = "";
    pisadas.innerHTML = "";
    dicas.innerHTML = "";
    bicho.className = "bicho-lab";
    bicho.style.transform = "";
    casinha.classList.remove("feliz");
    tabuleiro.classList.remove("sumindo");
  };
}
