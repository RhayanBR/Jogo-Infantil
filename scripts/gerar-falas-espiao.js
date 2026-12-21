// Gera as falas, os efeitos e a musiquinha do jogo do Espião na ElevenLabs (português do Brasil).
// Uso: XI_KEY=<chave> node scripts/gerar-falas-espiao.js
// Escreve os .mp3 em public/sounds/espiao/. Arquivos que já existem são pulados.
// O jogo (app/espiao.js) chama as falas pelo nome do arquivo (bicho = palavra em minúsculas):
//   comeco-<bicho>, pegou-<bicho>, saiu-<bicho>, cuidado, passa-porta, arrasta, espera, olha-chave,
//   pegou-chave, trancada, policia, de-novo e guarda-achei (a voz do soldadinho).
// Os efeitos (porta, trancada, apito, sirene, chave) são efeito-*.mp3 e a música é musica-fundo.mp3.
const fs = require("fs");
const raiz = require("path").resolve(__dirname, "..");
const pasta = `${raiz}/public/sounds/espiao`;

// Os bichos vêm da lista do jogo (app/bichos.js), para os nomes ficarem iguais
const fonte = fs.readFileSync(`${raiz}/app/bichos.js`, "utf8");
const bichos = [...fonte.matchAll(/palavra: "(\w+)", nome: "([^"]+)"/g)].map(([, palavra, nome]) => [palavra.toLowerCase(), nome]);
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);

const JESSICA = "cgSgspJ2msm6clMCkdW9"; // a voz que conta a história (a mesma dos outros jogos)
const BILL = "pqHfZKP75CvOlQylNhV4"; // o soldadinho (a mesma voz do fazendeiro)

const falas = [
  ["cuidado", "Cuidado com o guarda! Não passa na luz vermelha!"],
  ["passa-porta", "Passa pela porta!"],
  ["arrasta", "Põe o dedo na tela e arrasta!"],
  ["espera", "Espera o guarda passar e vai!"],
  ["olha-chave", "Olha a chave! Vai lá pegar!"],
  ["pegou-chave", "Aee! Pegou a chave! Agora vai para a porta!"],
  ["trancada", "Está trancada! Precisa da chave!"],
  ["policia", "Lá vem a polícia!"],
  ["de-novo", "Tenta de novo!"],
  ["guarda-achei", "Achei você!", BILL],
  ...bichos.map(([p, nome]) => [`comeco-${p}`, `Vamos ajudar ${nome} a pegar a chave!`]),
  ...bichos.map(([p, nome]) => [`pegou-${p}`, `Ihh! O guarda pegou ${nome}!`]),
  ...bichos.map(([p, nome]) => [`saiu-${p}`, `Aee! ${maiuscula(nome)} conseguiu sair!`]),
];

const efeitos = [
  ["efeito-porta", "a wooden door creaking open, cartoon style, short and playful", 1.2],
  ["efeito-trancada", "a locked door handle rattling, cartoon style, short", 0.8],
  ["efeito-apito", "one short sharp referee whistle blow, cartoon, playful", 0.8],
  ["efeito-sirene", "toy police car siren wailing, cartoon, playful and funny for little kids", 4],
  ["efeito-chave", "a bunch of keys jingling as they are picked up, with a magical sparkle, cartoon", 1.2],
  ["musica-fundo", "playful sneaky pizzicato spy music for a children's game, tiptoeing, light and funny, seamless loop", 20, true],
];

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
    console.log(arquivo, r.status, (await r.text()).slice(0, 160));
    await esperar(2000 * (t + 1));
  }
  return false;
}

const cabecalho = { "xi-api-key": process.env.XI_KEY, "Content-Type": "application/json; charset=utf-8" };

const tarefas = [
  ...falas.map(([arquivo, texto, voz = JESSICA]) => () =>
    gerar(arquivo, () =>
      fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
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
  ...efeitos.map(([arquivo, texto, duracao, repetir = false]) => () =>
    gerar(arquivo, () =>
      fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
        method: "POST",
        headers: cabecalho,
        body: JSON.stringify({ text: texto, duration_seconds: duracao, prompt_influence: 0.5, loop: repetir }),
      })
    )
  ),
];

(async () => {
  if (!process.env.XI_KEY) throw new Error("Falta a chave: XI_KEY=<chave> node scripts/gerar-falas-espiao.js");
  fs.mkdirSync(pasta, { recursive: true });
  console.log("caracteres de fala:", falas.reduce((s, [, t]) => s + t.length, 0));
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
