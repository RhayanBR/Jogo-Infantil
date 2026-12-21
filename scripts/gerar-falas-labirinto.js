// Gera as falas e os efeitos do jogo do Labirinto na ElevenLabs (português do Brasil).
// Uso: XI_KEY=<chave> node scripts/gerar-falas-labirinto.js
// Escreve os .mp3 em public/sounds/labirinto/. Arquivos que já existem são pulados.
// O jogo (app/labirinto.js) chama as falas pelo nome do arquivo:
//   vamos-brincar, vem-por-aqui, ajuda-<bicho> e achou-<bicho> (bicho = palavra em minúsculas),
//   as das frutinhas (pega-frutinha(s), hum-maca, hum-uva, todas-frutinhas, falta-frutinha) e
//   arrasta (quando ela ainda não mexeu o bicho).
// Os efeitos (passo, parede, saída) são efeito-*.mp3, feitos com a API de efeitos sonoros.
const fs = require("fs");
const raiz = require("path").resolve(__dirname, "..");
const pasta = `${raiz}/public/sounds/labirinto`;

// Os bichos vêm da lista do jogo (app/bichos.js), para os nomes ficarem iguais
const fonte = fs.readFileSync(`${raiz}/app/bichos.js`, "utf8");
const bichos = [...fonte.matchAll(/palavra: "(\w+)", nome: "([^"]+)"/g)].map(([, palavra, nome]) => [palavra.toLowerCase(), nome]);
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);

const falas = [
  ["vamos-brincar", "Vamos brincar de labirinto!"],
  ["vem-por-aqui", "Vem por aqui!"],
  ["arrasta", "Põe o dedo na tela e arrasta!"],
  ["pega-frutinha", "Pega a frutinha no caminho!"],
  ["pega-frutinhas", "Pega as frutinhas no caminho!"],
  ["hum-maca", "Hum, maçã!"],
  ["hum-uva", "Hum, uva!"],
  ["todas-frutinhas", "Pegou todas as frutinhas! Agora vai para o celeiro!"],
  ["falta-frutinha", "Ainda falta frutinha! Procura!"],
  ...bichos.map(([p, nome]) => [`ajuda-${p}`, `Ajuda ${nome} a achar a saída!`]),
  ...bichos.map(([p, nome]) => [`achou-${p}`, `Aee! ${maiuscula(nome)} achou a saída!`]),
];

const efeitos = [
  ["efeito-passo", "a single soft light cartoon footstep tap on dirt, cute and quiet, very short", 0.5],
  ["efeito-parede", "soft cartoon bump into a leafy bush, gentle leaf rustle with a small boing, for a toddler game", 0.8],
  ["efeito-saida", "short cheerful magical sparkle success jingle for a children's game, bright twinkling chimes", 1.8],
];

const VOZ = "cgSgspJ2msm6clMCkdW9"; // Jessica: alegre e calorosa (a mesma dos outros jogos)
const esperar = (ms) => new Promise((x) => setTimeout(x, ms));

async function gerar(arquivo, pedir) {
  const destino = `${pasta}/${arquivo}.mp3`;
  if (fs.existsSync(destino) && fs.statSync(destino).size > 2000) return true;
  for (let t = 0; t < 5; t++) {
    const r = await pedir();
    if (r.ok) {
      fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
      return true;
    }
    console.log(arquivo, r.status, (await r.text()).slice(0, 120));
    await esperar(2000 * (t + 1));
  }
  return false;
}

const cabecalho = { "xi-api-key": process.env.XI_KEY, "Content-Type": "application/json; charset=utf-8" };

const tarefas = [
  ...falas.map(([arquivo, texto]) => () =>
    gerar(arquivo, () =>
      fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: cabecalho,
        body: JSON.stringify({
          text: texto,
          model_id: "eleven_multilingual_v2",
          language_code: "pt",
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.4 },
        }),
      })
    )
  ),
  ...efeitos.map(([arquivo, texto, duracao]) => () =>
    gerar(arquivo, () =>
      fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
        method: "POST",
        headers: cabecalho,
        body: JSON.stringify({ text: texto, duration_seconds: duracao, prompt_influence: 0.5 }),
      })
    )
  ),
];

(async () => {
  if (!process.env.XI_KEY) throw new Error("Falta a chave: XI_KEY=<chave> node scripts/gerar-falas-labirinto.js");
  fs.mkdirSync(pasta, { recursive: true });
  // No máximo 2 pedidos ao mesmo tempo (limite da conta)
  let proxima = 0;
  let falhas = 0;
  const trabalhar = async () => {
    while (proxima < tarefas.length) {
      const ok = await tarefas[proxima++]();
      if (!ok) falhas++;
    }
  };
  await Promise.all([trabalhar(), trabalhar()]);
  console.log(`pronto: ${tarefas.length - falhas} de ${tarefas.length}`);
})();
