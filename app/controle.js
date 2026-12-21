// O controle de arrastar dos jogos em que ela leva o bicho pela tela (Labirinto, Espião), igual
// aos joguinhos de celular: onde ela encosta o dedo aparece uma rodinha, e o bicho vai para o
// lado que ela puxa a bolinha do meio. Soltou, a rodinha some e o bicho para.
// Enquanto ela ainda não encostou na tela, uma mãozinha fica fazendo o desenho do infinito (∞)
// para mostrar que é só arrastar o dedo. No computador, as setinhas do teclado também valem.
//
// criarControle(raiz, { aoTocar, aoApertarSeta }) devolve:
//   ler()          a direção puxada agora, na tela: { x, y, forca } (x/y de tamanho 1), ou null
//   mostrarMao()   mostra de novo a mãozinha do infinito (some no próximo toque)
//   soltar()       esquece o dedo e as setinhas apertadas (ex.: quando a fase acaba)
//   limpar()       tira tudo da tela e os ouvintes (para a função de limpeza do jogo)
// aoTocar() é chamado a cada toque ou setinha; aoApertarSeta([dx, dy]) a cada setinha apertada.

const SETAS = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

const PARADO = 0.25; // puxou menos que isso (do raio): ainda não conta, o bicho fica parado

export function criarControle(raiz, { aoTocar = () => {}, aoApertarSeta = () => {} } = {}) {
  const roda = document.createElement("div");
  roda.className = "controle";
  roda.innerHTML = '<span class="pino"></span>';
  const pino = roda.firstChild;

  const mao = document.createElement("div");
  mao.className = "mao-infinito";
  mao.innerHTML =
    '<svg viewBox="0 0 172 92" aria-hidden="true"><path d="M86,46 C114,10 162,10 162,46 C162,82 114,82 86,46 C58,10 10,10 10,46 C10,82 58,82 86,46 Z" /></svg><span class="dedo">👆</span>';

  raiz.appendChild(roda);
  raiz.appendChild(mao);

  let dedo = null; // { id, ox, oy, x, y }: onde encostou e onde está agora
  const apertadas = new Set(); // setinhas do teclado seguradas agora

  // O tamanho da rodinha acompanha a tela (um pouco maior no tablet)
  const raio = () => Math.max(42, Math.min(70, Math.min(raiz.clientWidth, raiz.clientHeight) * 0.12));

  function desenhar() {
    if (!dedo) {
      roda.classList.remove("visivel");
      return;
    }
    const r = raio();
    roda.style.setProperty("--raio", `${r}px`);
    roda.style.left = `${dedo.ox}px`;
    roda.style.top = `${dedo.oy}px`;
    pino.style.transform = `translate(${dedo.x - dedo.ox}px, ${dedo.y - dedo.oy}px)`;
    roda.classList.add("visivel");
  }

  function noJogo(e) {
    const r = raiz.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  const encostar = (e) => {
    if (e.button > 0) return; // só o botão principal do mouse
    e.preventDefault();
    const [x, y] = noJogo(e);
    dedo = { id: e.pointerId, ox: x, oy: y, x, y };
    mao.classList.remove("visivel");
    aoTocar();
    desenhar();
  };

  // A bolinha vai até a borda da rodinha. Se o dedo for mais longe, a rodinha vem atrás dele:
  // assim, quando ela muda de ideia e puxa para o outro lado, o bicho vira na hora.
  const arrastar = (e) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const [x, y] = noJogo(e);
    const r = raio();
    const dx = x - dedo.ox;
    const dy = y - dedo.oy;
    const d = Math.hypot(dx, dy);
    if (d > r) {
      dedo.ox = x - (dx / d) * r;
      dedo.oy = y - (dy / d) * r;
    }
    dedo.x = x;
    dedo.y = y;
    desenhar();
  };

  const tirar = (e) => {
    if (!dedo || (e && e.pointerId !== undefined && e.pointerId !== dedo.id)) return;
    dedo = null;
    desenhar();
  };

  const teclaDesceu = (e) => {
    const seta = SETAS[e.key];
    if (!seta) return;
    e.preventDefault(); // as setinhas não rolam a página
    mao.classList.remove("visivel");
    aoTocar();
    if (!e.repeat) aoApertarSeta(seta);
    apertadas.add(e.key);
  };
  const teclaSubiu = (e) => apertadas.delete(e.key);
  const perdeuFoco = () => {
    apertadas.clear();
    tirar();
  };

  function ler() {
    if (dedo) {
      const r = raio();
      const dx = dedo.x - dedo.ox;
      const dy = dedo.y - dedo.oy;
      const d = Math.hypot(dx, dy);
      if (d < r * PARADO) return null;
      return { x: dx / d, y: dy / d, forca: Math.min(1, d / r) };
    }
    let x = 0;
    let y = 0;
    apertadas.forEach((k) => {
      x += SETAS[k][0];
      y += SETAS[k][1];
    });
    const d = Math.hypot(x, y);
    return d ? { x: x / d, y: y / d, forca: 1 } : null;
  }

  raiz.addEventListener("pointerdown", encostar);
  window.addEventListener("pointermove", arrastar);
  window.addEventListener("pointerup", tirar);
  window.addEventListener("pointercancel", tirar);
  window.addEventListener("keydown", teclaDesceu);
  window.addEventListener("keyup", teclaSubiu);
  window.addEventListener("blur", perdeuFoco);

  return {
    ler,
    mostrarMao: () => mao.classList.add("visivel"),
    soltar: perdeuFoco,
    limpar() {
      raiz.removeEventListener("pointerdown", encostar);
      window.removeEventListener("pointermove", arrastar);
      window.removeEventListener("pointerup", tirar);
      window.removeEventListener("pointercancel", tirar);
      window.removeEventListener("keydown", teclaDesceu);
      window.removeEventListener("keyup", teclaSubiu);
      window.removeEventListener("blur", perdeuFoco);
      roda.remove();
      mao.remove();
    },
  };
}
