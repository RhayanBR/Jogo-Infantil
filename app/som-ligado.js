// Som ligado ou desligado, guardado no aparelho (vale da próxima vez que ela abrir o jogo).
// Por enquanto só a "Corrida no pasto" usa; os outros jogos podem passar a ler daqui também.
const CHAVE = "som-ligado";
let ligado = true;
let lido = false;
const ouvintes = new Set();

export function somLigado() {
  if (!lido) {
    lido = true;
    try {
      ligado = localStorage.getItem(CHAVE) !== "nao";
    } catch {}
  }
  return ligado;
}

export function ligarSom(valor) {
  ligado = valor;
  lido = true;
  try {
    localStorage.setItem(CHAVE, valor ? "sim" : "nao");
  } catch {}
  ouvintes.forEach((avisar) => avisar(valor));
}

export function alternarSom() {
  ligarSom(!somLigado());
  return ligado;
}

// Avisa quando o som muda; devolve a função que para de avisar.
export function aoMudarSom(avisar) {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}
