// Música da "Corrida no pasto", feita na hora com Web Audio (sem MP3): uma musiquinha alegre de
// fazendinha num "xilofone", com baixo de marimba. O andamento acompanha a vaca: parada ou
// pastando fica calminha (~82 BPM) e, quanto mais ela corre, mais rápida fica (até ~192 BPM).
// Daqui também saem os passinhos (poc-poc) e os efeitos do jogo (pulo, mola, letra, batida,
// mastigada, pum, plop, coice, fuçada e a fanfarra da festa), no mesmo tom da música.
//
// O navegador só deixa tocar som depois de um toque: o jogo chama `destravar()` no primeiro toque
// ou tecla. A música não tem relógio próprio: o jogo chama `atualizar()` a cada quadro e ela agenda
// as notas um tiquinho à frente (por isso, com a aba escondida, ela para junto com o jogo).

const VOL_MUSICA = 0.32;
const VOL_ABAIXADA = 0.08; // enquanto a voz fala, a música quase some
const VOL_EFEITOS = 0.75;
const VOL_GRAVACAO = 0.8; // o "muuu", o relincho e o ronco do porco
const ADIANTE = 0.14; // quanto tempo à frente as notas são agendadas (s)
const BPM_CALMO = 82;
const BPM_MAXIMO = 192;

// A melodia: 8 compassos de colcheias (null = pausa). Dó maior, fácil de cantarolar.
const MELODIA = [
  72, 76, 79, 76, 72, 76, 79, null,
  81, 79, 76, 72, 74, null, null, null,
  74, 77, 81, 77, 74, 77, 81, null,
  79, 77, 74, 71, 72, null, null, null,
  76, 76, 79, 79, 81, 79, 76, null,
  77, 77, 81, 81, 79, null, 76, null,
  72, 74, 76, 79, 81, 79, 76, 74,
  72, null, 67, null, 72, null, null, null,
];
// A nota do baixo de cada meio compasso (tônica do acorde; a quinta vem no tempo seguinte)
const BAIXO = [48, 48, 41, 43, 50, 50, 43, 48, 48, 45, 41, 48, 48, 43, 48, 48];

const freq = (m) => 440 * 2 ** ((m - 69) / 12);
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

export function criarMusica() {
  let ac = null;
  let mestre = null;
  let musica = null;
  let efeitos = null;
  let ruidoBranco = null;
  let ligado = true;
  let tocando = false;
  let abaixada = false;
  let bpm = BPM_CALMO;
  let bpmAlvo = BPM_CALMO;
  let passo = 0;
  let proxima = 0;
  let relogio = 0;

  // ---------- Começo (no primeiro toque) ----------
  function destravar() {
    if (typeof window === "undefined") return;
    if (!ac) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      try {
        ac = new Contexto();
      } catch {
        ac = null;
        return;
      }
      mestre = ac.createGain();
      mestre.gain.value = ligado ? 1 : 0;
      const segura = ac.createDynamicsCompressor(); // evita estourar quando tudo toca junto
      mestre.connect(segura).connect(ac.destination);
      musica = ac.createGain();
      musica.gain.value = 0;
      musica.connect(mestre);
      efeitos = ac.createGain();
      efeitos.gain.value = VOL_EFEITOS;
      efeitos.connect(mestre);
      ruidoBranco = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const dados = ruidoBranco.getChannelData(0);
      for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
      if (tocando) musica.gain.value = abaixada ? VOL_ABAIXADA : VOL_MUSICA;
    }
    // "suspended" (ainda sem toque) ou, no iPhone, "interrupted" (chegou uma ligação, trocou de app)
    if (ac.state !== "running" && ac.state !== "closed") ac.resume().catch(() => {});
  }

  const pronto = () => !!ac && ac.state === "running" && ligado;

  // ---------- Instrumentos ----------
  function tom(t, f, { tipo = "sine", vol = 0.2, ataque = 0.004, dur = 0.4, ate = 0, destino = efeitos }) {
    const o = ac.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur * 0.8);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(destino);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function ruido(t, { vol = 0.1, dur = 0.05, filtro = "bandpass", corte = 2000, q = 1, destino = efeitos }) {
    const fonte = ac.createBufferSource();
    fonte.buffer = ruidoBranco;
    const f = ac.createBiquadFilter();
    f.type = filtro;
    f.frequency.value = corte;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    fonte.connect(f).connect(g).connect(destino);
    fonte.start(t, Math.random() * 0.5);
    fonte.stop(t + dur + 0.03);
  }

  // Xilofone: a nota com um brilho agudo bem curtinho
  function xilofone(t, m, vol, destino = efeitos, dur = 0.38) {
    tom(t, freq(m), { vol, dur, destino });
    tom(t, freq(m) * 3, { vol: vol * 0.28, dur: 0.07, destino });
  }

  // Marimba (o baixo): mais grave e redondinha
  function marimba(t, m, vol, destino = efeitos) {
    tom(t, freq(m), { vol, dur: 0.55, ataque: 0.006, destino });
    tom(t, freq(m) * 4, { vol: vol * 0.22, dur: 0.05, destino });
  }

  // Um som "de trombone" engraçado (sawtooth abafado), com vibrato na última nota
  function trombone(t, m, dur, vibrato) {
    const o = ac.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(freq(m), t);
    if (vibrato) {
      const lfo = ac.createOscillator();
      lfo.frequency.value = 6.5;
      const quanto = ac.createGain();
      quanto.gain.value = freq(m) * 0.035;
      lfo.connect(quanto).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
      o.frequency.linearRampToValueAtTime(freq(m) * 0.93, t + dur);
    }
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 950;
    f.Q.value = 2;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    g.gain.setValueAtTime(0.16, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(efeitos);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // ---------- A música ----------
  function agendar(i, t) {
    // Quanto mais rápido, mais instrumentos entram (bloquinho de madeira, depois o chocalho)
    const animacao = limitar((bpm - BPM_CALMO) / (BPM_MAXIMO - BPM_CALMO), 0, 1);
    const nota = MELODIA[i];
    if (nota) xilofone(t, nota, 0.15, musica);
    if (i % 2 === 0) {
      const raiz = BAIXO[Math.floor(i / 4)];
      marimba(t, i % 4 === 0 ? raiz : raiz + 7, 0.2, musica);
    }
    if (animacao > 0.25 && i % 2 === 1) tom(t, 1150, { tipo: "triangle", vol: 0.05, dur: 0.05, ate: 820, destino: musica });
    if (animacao > 0.6) ruido(t, { vol: i % 2 ? 0.05 : 0.03, dur: 0.04, filtro: "highpass", corte: 6500, destino: musica });
  }

  function atualizar() {
    if (!ac || !tocando || !ligado || ac.state !== "running") return;
    const agora = ac.currentTime;
    const dt = limitar(agora - relogio, 0, 0.1);
    relogio = agora;
    bpm += (bpmAlvo - bpm) * Math.min(1, dt * 2.5); // muda de andamento sem tranco
    if (proxima < agora - 0.05) proxima = agora + 0.03; // voltou de uma pausa: recomeça do agora
    while (proxima < agora + ADIANTE) {
      agendar(passo, proxima);
      proxima += 30 / bpm; // colcheia
      passo = (passo + 1) % MELODIA.length;
    }
  }

  function tocar() {
    if (tocando) return;
    tocando = true;
    passo = 0;
    proxima = 0;
    if (ac) {
      relogio = ac.currentTime;
      musica.gain.cancelScheduledValues(ac.currentTime);
      musica.gain.setTargetAtTime(abaixada ? VOL_ABAIXADA : VOL_MUSICA, ac.currentTime, 0.08);
    }
  }

  function parar() {
    tocando = false;
    if (ac) {
      musica.gain.cancelScheduledValues(ac.currentTime);
      musica.gain.setTargetAtTime(0, ac.currentTime, 0.12);
    }
  }

  // Um pedaço do pum: um zumbido (de `f0` até `f1`) que treme depressa, como bochecha soprando
  function prrt(t, dur, f0, f1, vol) {
    const o = ac.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f1, t + dur);
    const boca = ac.createBiquadFilter(); // deixa passar só o meio: é o que o celular consegue tocar
    boca.type = "bandpass";
    boca.frequency.setValueAtTime(620, t);
    boca.frequency.linearRampToValueAtTime(620 * (f1 / f0), t + dur);
    boca.Q.value = 0.9;
    const envelope = ac.createGain();
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    envelope.gain.setValueAtTime(vol, t + dur * 0.7);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const tremido = ac.createGain();
    tremido.gain.value = 0.62;
    const lfo = ac.createOscillator();
    lfo.type = "square";
    lfo.frequency.setValueAtTime(34, t);
    lfo.frequency.linearRampToValueAtTime(24, t + dur);
    const quanto = ac.createGain();
    quanto.gain.value = 0.38;
    lfo.connect(quanto).connect(tremido.gain);
    o.connect(boca).connect(envelope).connect(tremido).connect(efeitos);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.03);
    lfo.stop(t + dur + 0.03);
  }

  // ---------- Efeitos do jogo ----------
  const EFEITOS = {
    // "Boing" subindo
    pulo(t) {
      tom(t, 290, { vol: 0.3, dur: 0.3, ate: 880 });
      tom(t, 145, { tipo: "triangle", vol: 0.1, dur: 0.22, ate: 440 });
    },
    // "Bóóóing" da flor pula-pula: sobe mais que o pulo e fica balançando no fim, como uma mola
    mola(t) {
      tom(t, 180, { vol: 0.34, dur: 0.42, ate: 1150 });
      tom(t, 90, { tipo: "triangle", vol: 0.14, dur: 0.3, ate: 520 });
      [0, 1, 2].forEach((k) => tom(t + 0.3 + k * 0.09, 900 - k * 130, { vol: 0.13 - k * 0.035, dur: 0.1, ate: 1100 - k * 130 }));
    },
    // Um "toc" do casco na pedra e uma notinha que sobe junto com o bicho (`quanto` vai de 0 a 1)
    escalar(t, quanto = 0) {
      const notas = [72, 74, 76, 79, 81, 84, 86, 88];
      xilofone(t, notas[Math.round(limitar(quanto, 0, 1) * (notas.length - 1))], 0.22);
      tom(t, 420, { tipo: "triangle", vol: 0.16, dur: 0.07, ate: 230 });
      ruido(t, { vol: 0.1, dur: 0.04, corte: 1500 });
    },
    // Chegou em cima do paredão
    topo(t) {
      [79, 84, 91].forEach((m, k) => xilofone(t + k * 0.08, m, 0.24));
    },
    // Arpejo brilhante de acerto
    letra(t) {
      [84, 88, 91, 96].forEach((m, k) => xilofone(t + k * 0.07, m, 0.24));
    },
    // "Bonk" + "uó-uó-uó-uóóóm" descendo (engraçado, sem cara de "perdeu")
    bateu(t) {
      tom(t, 230, { vol: 0.42, dur: 0.18, ate: 80 });
      ruido(t, { vol: 0.22, dur: 0.06, filtro: "lowpass", corte: 900 });
      [67, 66, 65].forEach((m, k) => trombone(t + 0.2 + k * 0.17, m, 0.15, false));
      trombone(t + 0.71, 64, 0.42, true);
    },
    // Nhac-nhac, baixinho
    mastigar(t) {
      [0, 0.17].forEach((d) => {
        ruido(t + d, { vol: 0.14, dur: 0.06, corte: 1600, q: 0.8 });
        tom(t + d, 170, { vol: 0.08, dur: 0.06, ate: 95 });
      });
    },
    // Pum: três "prrrt" seguidos, o último mais comprido e subindo no fim (é a parte engraçada).
    // O corpo do som fica entre 500 e 1200 Hz: mais grave que isso a caixinha do celular não toca
    pum(t) {
      prrt(t, 0.2, 150, 118, 0.5);
      prrt(t + 0.26, 0.14, 165, 135, 0.45);
      prrt(t + 0.46, 0.46, 128, 210, 0.6);
    },
    // Plop do montinho caindo no chão: uma gota gordinha e um "plaf" molhado
    plop(t) {
      tom(t, 1150, { vol: 0.5, dur: 0.16, ate: 260 });
      tom(t + 0.01, 560, { tipo: "triangle", vol: 0.24, dur: 0.13, ate: 170 });
      ruido(t + 0.05, { vol: 0.3, dur: 0.09, corte: 1100, q: 0.7 });
    },
    // Coice: um "vuuupt" das pernas indo lá para trás
    coice(t) {
      tom(t, 170, { tipo: "triangle", vol: 0.24, dur: 0.24, ate: 620 });
      ruido(t, { vol: 0.3, dur: 0.2, corte: 900, q: 0.7 });
      ruido(t + 0.07, { vol: 0.22, dur: 0.18, corte: 2300, q: 0.8 });
    },
    // Fuçando: o focinho raspando a terra, "rasp-rasp"
    fucar(t) {
      [0, 0.15].forEach((d, k) => {
        ruido(t + d, { vol: 0.26, dur: 0.11, corte: 850 + k * 300, q: 0.9 });
        ruido(t + d + 0.03, { vol: 0.12, dur: 0.07, corte: 2100, q: 0.8 });
      });
    },
    // Fanfarra curtinha da festa
    fanfarra(t) {
      [72, 76, 79].forEach((m, k) => xilofone(t + k * 0.11, m, 0.24));
      [72, 76, 79, 84].forEach((m) => {
        xilofone(t + 0.36, m, 0.18, efeitos, 0.8);
        tom(t + 0.36, freq(m), { tipo: "triangle", vol: 0.07, ataque: 0.03, dur: 0.75 });
      });
      xilofone(t + 0.62, 84, 0.16);
    },
  };

  function efeito(nome, quanto) {
    if (!pronto() || !EFEITOS[nome]) return;
    EFEITOS[nome](ac.currentTime + 0.01, quanto);
  }

  // ---------- Gravações (o "muuu", o relincho, o ronco do porco) ----------
  // O som do bicho sai sozinho, sem ela tocar em nada, e no iPhone um `new Audio()` só toca dentro de um
  // toque. Por aqui ele usa o mesmo som que a música já destravou.
  const gravacoes = new Map(); // arquivo -> promessa do som pronto para tocar

  function carregar(arquivo) {
    if (!ac) return Promise.resolve(null);
    if (!gravacoes.has(arquivo)) {
      const contexto = ac;
      gravacoes.set(
        arquivo,
        fetch(arquivo)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("sem gravação"))))
          .then((dados) => new Promise((certo, errado) => contexto.decodeAudioData(dados, certo, errado)))
          .catch(() => {
            gravacoes.delete(arquivo); // sem internet agora: tenta de novo na próxima
            return null;
          })
      );
    }
    return gravacoes.get(arquivo);
  }

  function gravacao(arquivo, vol = VOL_GRAVACAO) {
    if (!pronto()) return;
    carregar(arquivo).then((som) => {
      if (!som || !pronto()) return;
      const fonte = ac.createBufferSource();
      fonte.buffer = som;
      const g = ac.createGain();
      g.gain.value = vol;
      fonte.connect(g).connect(mestre);
      fonte.start();
    });
  }

  // Passinho no chão (poc-poc): `lado` alterna a altura, `forca` de 0 a 1 (mais forte correndo)
  function passoNoChao(lado, forca = 0.7) {
    if (!pronto()) return;
    const t = ac.currentTime + 0.005;
    const f = lado ? 540 : 450;
    tom(t, f, { vol: 0.16 * forca, dur: 0.07, ate: f * 0.55 });
    ruido(t, { vol: 0.05 * forca, dur: 0.03, filtro: "highpass", corte: 2500 });
  }

  // ---------- Volume ----------
  function abaixar(sim) {
    if (sim === abaixada) return;
    abaixada = sim;
    if (ac && tocando) musica.gain.setTargetAtTime(sim ? VOL_ABAIXADA : VOL_MUSICA, ac.currentTime, 0.1);
  }

  // Som ligado/desligado (app/som-ligado.js): desligar silencia tudo na hora
  function ligar(valor) {
    ligado = valor;
    if (!ac) return;
    mestre.gain.cancelScheduledValues(ac.currentTime);
    if (valor) mestre.gain.setTargetAtTime(1, ac.currentTime, 0.05);
    else mestre.gain.setValueAtTime(0, ac.currentTime);
  }

  function ritmo(novoBpm) {
    bpmAlvo = limitar(novoBpm, 60, 220);
  }

  function destruir() {
    tocando = false;
    if (ac) ac.close().catch(() => {});
    ac = null;
  }

  return {
    destravar,
    tocar,
    parar,
    atualizar,
    ritmo,
    abaixar,
    ligar,
    efeito,
    carregar,
    gravacao,
    passo: passoNoChao,
    destruir,
    get bpm() {
      return bpm;
    },
  };
}
