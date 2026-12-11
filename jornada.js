/* Jornada: 3 níveis de 50 atividades sem repetição, com progresso salvo */
const JKEY = "fe_jornada_v1";
let jr = { level: 0, index: 0 };
try { jr = JSON.parse(localStorage.getItem(JKEY)) || jr; } catch (_) {}
const WORDS = [
  "BOLA ⚽,CASA 🏠,GATO 🐱,PATO 🦆,UVA 🍇,SAPO 🐸,BOLO 🎂,DADO 🎲,FOCA 🦭,LUA 🌙,MALA 🧳,VACA 🐮,PIPA 🪁,RATO 🐭,SOFÁ 🛋️",
  "BANANA 🍌,TOMATE 🍅,SAPATO 👞,JANELA 🪟,BONECA 🪆,CAVALO 🐴,MACACO 🐵,PANELA 🍲,CAMELO 🐫,SORVETE 🍨,PIPOCA 🍿,GIRAFA 🦒,ABELHA 🐝,PETECA 🏸,COELHO 🐰",
  "PRATO 🍽️,FLOR 🌸,ZEBRA 🦓,TIGRE 🐯,COBRA 🐍,LIVRO 📕,TREM 🚆,BRUXA 🧙,DRAGÃO 🐉,PLANETA 🪐,BICICLETA 🚲,ESTRELA ⭐,CHAVE 🔑,GALINHA 🐔,FOGUETE 🚀",
];
/* texto|pergunta|certa|errada|errada */
const STORIES = [
  ["EVA VIU UM PEIXE NO RIO.|O QUE EVA VIU?|PEIXE|GATO|BOI", "O BEBÊ DORME NA REDE.|ONDE O BEBÊ DORME?|REDE|CAMA|SOFÁ", "DUDA COMEU UMA MAÇÃ.|O QUE DUDA COMEU?|MAÇÃ|PERA|PÃO", "O CÃO CORRE NO PARQUE.|QUEM CORRE?|O CÃO|O GATO|O PATO", "A MENINA PINTOU O SOL DE AMARELO.|QUAL É A COR?|AMARELO|AZUL|PRETO", "PAPAI FEZ SUCO DE UVA.|SUCO DE QUÊ?|UVA|LIMÃO|CAJU", "NINA CALÇOU A BOTA.|O QUE NINA CALÇOU?|BOTA|MEIA|LUVA", "O SINO TOCOU NA ESCOLA.|ONDE O SINO TOCOU?|ESCOLA|PRAIA|LOJA"],
  ["TECA TEM UM PEIXINHO. ELE VIVE NO AQUÁRIO.|ONDE VIVE O PEIXINHO?|AQUÁRIO|NINHO|TOCA", "HOJE FEZ MUITO FRIO. RUI VESTIU O CASACO.|POR QUE RUI VESTIU O CASACO?|FEZ FRIO|FEZ CALOR|ERA FESTA", "A GALINHA BOTOU TRÊS OVOS. UM PINTINHO JÁ NASCEU.|QUANTOS OVOS ELA BOTOU?|TRÊS|UM|CINCO", "VOVÓ FAZ PÃO CEDO. A CASA FICA CHEIROSA.|QUEM FAZ PÃO?|VOVÓ|TITIO|MAMÃE", "LEO PERDEU O LÁPIS. A AMIGA EMPRESTOU OUTRO.|O QUE LEO PERDEU?|LÁPIS|LIVRO|BONÉ", "O SAPO PULOU NA LAGOA. A ÁGUA ESPIRROU.|ONDE O SAPO PULOU?|LAGOA|PEDRA|MATO", "MARA LAVOU AS MÃOS. DEPOIS ELA ALMOÇOU.|O QUE MARA FEZ PRIMEIRO?|LAVOU AS MÃOS|ALMOÇOU|DORMIU", "O PALHAÇO TEM NARIZ VERMELHO. ELE FAZ TODOS RIREM.|QUEM FAZ RIR?|O PALHAÇO|O MÉDICO|O PADEIRO"],
  ["IVO QUERIA VER ESTRELAS. ELE ESPEROU A NOITE CHEGAR.|QUANDO IVO VÊ AS ESTRELAS?|DE NOITE|DE MANHÃ|NO ALMOÇO", "A FORMIGA ACHOU UM FARELO GRANDE. ELA CHAMOU AS AMIGAS PARA CARREGAR.|POR QUE ELA CHAMOU AS AMIGAS?|PARA CARREGAR|PARA DORMIR|PARA NADAR", "SOFIA REGOU A PLANTA TODO DIA. AS FOLHAS FICARAM BEM VERDES.|O QUE SOFIA FEZ?|REGOU A PLANTA|CORTOU A FLOR|VARREU A SALA", "O ÔNIBUS ATRASOU. BRUNO CHEGOU DEPOIS DO SINAL.|POR QUE BRUNO SE ATRASOU?|O ÔNIBUS ATRASOU|ELE DORMIU|ESTAVA DOENTE", "CLARA GUARDOU OS BRINQUEDOS. O QUARTO FICOU ARRUMADO.|COMO FICOU O QUARTO?|ARRUMADO|BAGUNÇADO|ESCURO", "O PASSARINHO JUNTOU GALHOS. COM ELES FEZ UM NINHO.|PARA QUE SERVIRAM OS GALHOS?|FAZER O NINHO|FAZER FOGO|COMER", "DAVI DIVIDIU O LANCHE COM O COLEGA. OS DOIS FICARAM CONTENTES.|O QUE DAVI FEZ?|DIVIDIU O LANCHE|ESCONDEU O LANCHE|PERDEU O LANCHE", "A NUVEM ESCURECEU O CÉU. MAMÃE RECOLHEU A ROUPA.|O QUE MAMÃE ACHOU QUE IA ACONTECER?|IA CHOVER|IA NEVAR|IA ANOITECER"],
];
/* pergunta|certa|errada|errada */
const GEOMETRY = [
  ["QUAL É O CÍRCULO?|⚪|🔺|🟦", "QUAL É O TRIÂNGULO?|🔺|⚪|🟩", "QUAL É O QUADRADO?|🟩|🔺|⚪", "QUAL FIGURA NÃO TEM PONTAS?|CÍRCULO|QUADRADO|TRIÂNGULO", "A BOLA LEMBRA QUAL SÓLIDO?|ESFERA|CUBO|CONE", "O DADO LEMBRA QUAL SÓLIDO?|CUBO|ESFERA|CILINDRO", "A LATA LEMBRA QUAL SÓLIDO?|CILINDRO|CONE|CUBO", "O CHAPÉU DE FESTA LEMBRA?|CONE|ESFERA|CUBO"],
  ["QUANTOS LADOS TEM O TRIÂNGULO?|3|4|5", "QUANTOS LADOS TEM O QUADRADO?|4|3|6", "QUANTOS LADOS TEM O PENTÁGONO?|5|4|6", "QUANTOS LADOS TEM O HEXÁGONO?|6|5|8", "UMA PORTA LEMBRA QUAL FIGURA?|RETÂNGULO|CÍRCULO|TRIÂNGULO", "UMA MOEDA LEMBRA QUAL FIGURA?|CÍRCULO|QUADRADO|RETÂNGULO", "UMA CAIXA DE SAPATO LEMBRA?|BLOCO RETANGULAR|ESFERA|CONE", "QUAL SÓLIDO ROLA PARA TODO LADO?|ESFERA|CUBO|BLOCO RETANGULAR"],
  ["QUANTOS CANTOS TEM O TRIÂNGULO?|3|2|4", "QUANTOS CANTOS TEM O RETÂNGULO?|4|3|6", "2 TRIÂNGULOS TÊM QUANTOS LADOS AO TODO?|6|5|8", "2 QUADRADOS TÊM QUANTOS LADOS AO TODO?|8|6|4", "TENHO 4 LADOS IGUAIS. SOU O?|QUADRADO|TRIÂNGULO|CÍRCULO", "QUANTAS FACES TEM UM CUBO?|6|4|8", "QUE FIGURA É A FACE DO CUBO?|QUADRADO|CÍRCULO|TRIÂNGULO", "QUE FIGURA É A BASE DO CONE?|CÍRCULO|QUADRADO|TRIÂNGULO"],
];

/* Gerador com semente: a jornada é sempre a mesma, então dá para continuar depois */
let seed = 7;
const rand = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const used = new Set();
function sum(level) {
  const max = [10, 20, 50][level];
  for (;;) {
    const type = rand(4), a = 1 + rand(max - 1), b = 1 + rand(Math.max(1, max - a));
    let q, r;
    if (type === 0) { q = `QUANTO É ${a} + ${b}?`; r = a + b; }
    else if (type === 1) { q = `QUANTO É ${a + b} − ${b}?`; r = a; }
    else if (type === 2) { q = `QUE NÚMERO VEM ${b % 2 ? "DEPOIS" : "ANTES"} DO ${a}?`; r = b % 2 ? a + 1 : a - 1; }
    else { const step = [1, 2, 5][level]; q = `COMPLETE: ${a}, ${a + step}, ${a + 2 * step}, ?`; r = a + 3 * step; }
    if (used.has(q)) continue;
    used.add(q);
    return { q, opts: [r, r + 1 + rand(2), r > 0 ? r - 1 : r + 4] };
  }
}
const COURSE = [0, 1, 2].map((level) => {
  const words = WORDS[level].split(",").map((w) => w.split(" "));
  const list = [
    ...words.map(([word, icon], i) => {
      const wrong = mix(words.filter((w) => w[0] !== word)).slice(0, 2).map((w) => w[0]);
      return i % 2 ? { q: "OUÇA E ESCOLHA A PALAVRA.", say: word, opts: [word, ...wrong] } : { q: "QUE PALAVRA É ESTA?", big: icon, opts: [word, ...wrong] };
    }),
    ...STORIES[level].map((s) => { const [text, q, ...opts] = s.split("|"); return { text, q, opts }; }),
    ...GEOMETRY[level].map((g) => { const [q, ...opts] = g.split("|"); return { q, opts }; }),
    ...Array.from({ length: 19 }, () => sum(level)),
  ];
  return mix(list).map((item) => ({ ...item, answer: item.opts[0], opts: mix(item.opts) }));
});

const course = $("course"), box = $("course-box");
const saveJourney = () => localStorage.setItem(JKEY, JSON.stringify(jr));
const button = (label, cls, fn) => { const b = make("button", cls, label); b.onclick = fn; return b; };
const later = () => button("Continuar depois", "btn", () => (course.hidden = true));

function showStep() {
  course.hidden = false;
  if (jr.level >= COURSE.length) {
    box.replaceChildren(make("h2", "", "🏆 JORNADA CONCLUÍDA!"), make("p", "", "VOCÊ FEZ AS 150 ATIVIDADES."), button("Ir ao treino livre", "btn btn-secondary", () => (course.hidden = true)));
    return;
  }
  const list = COURSE[jr.level];
  if (jr.index >= list.length) {
    confetti();
    const more = jr.level + 1 < COURSE.length;
    box.replaceChildren(make("h2", "", `🏆 NÍVEL ${jr.level + 1} CONCLUÍDO!`), button(more ? `Começar o nível ${jr.level + 2}` : "Finalizar", "btn btn-success", () => { jr = { level: jr.level + 1, index: 0 }; saveJourney(); showStep(); }), later());
    return;
  }
  const it = list[jr.index];
  const bar = make("progress", ""); bar.max = list.length; bar.value = jr.index;
  const options = make("div", "choices"), note = make("p", "");
  let done = false;
  options.append(...it.opts.map((o) => button(o, "choice", (e) => {
    if (done) return;
    if (o !== it.answer) { e.target.disabled = true; e.target.classList.add("shake"); sfx.click(); note.textContent = "QUASE! TENTE OUTRA."; return; }
    done = true; e.target.classList.add("correct"); note.textContent = "MUITO BEM! 🎉";
    jr.index++; saveJourney(); win();
    setTimeout(() => !course.hidden && showStep(), 1200);
  })));
  const parts = [make("strong", "", `NÍVEL ${jr.level + 1}: ATIVIDADE ${jr.index + 1} DE ${list.length}`), bar];
  if (it.text) { const t = make("p", "line", it.text); parts.push(t, button("🎤 Ler em voz alta", "btn", () => listen(it.text, t))); }
  if (it.big) parts.push(make("div", "emoji-display", it.big));
  parts.push(make("h3", "", it.q), button("🔊 Ouvir", "btn btn-primary", () => speakText(it.say || it.q)), options, note, later());
  box.replaceChildren(...parts);
  if (it.say) speakText(it.say);
}
$("btn-journey").onclick = showStep;
els.btnResetProgress.addEventListener("click", () => { if (!state.stars) { jr = { level: 0, index: 0 }; localStorage.removeItem(JKEY); } });
showStep();
