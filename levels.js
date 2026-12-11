/* Geometria extra, leitura de textos curtos, XP por nível e limite diário */
const pick = (list) => list[rnd(0, list.length - 1)];
Object.assign(KINDS, { lados: "📐 LADOS", solidos: "🎲 SÓLIDOS", padrao: "🟦 PADRÃO" });
const POLY = { 3: "50,8 94,88 6,88", 4: "12,12 88,12 88,88 12,88", 5: "50,6 94,39 77,92 23,92 6,39", 6: "27,10 73,10 96,50 73,90 27,90 4,50" };
const SOLIDS = [["ESFERA", "⚽"], ["CUBO", "🎲"], ["CILINDRO", "🥫"], ["CONE", "🍦"]];
const oldQuestion = newQuestion;
newQuestion = () => {
  if (kind === "lados") { const n = pick([3, 4, 5, 6].slice(0, stat().level + 1)); return { ask: "QUANTOS LADOS TEM?", show: `<svg viewBox="0 0 100 100" width="130" fill="#f5b82e"><polygon points="${POLY[n]}"/></svg>`, answer: n, options: [3, 4, 5, 6] }; }
  if (kind === "solidos") { const [name, icon] = pick(SOLIDS); return { ask: `QUAL OBJETO TEM A FORMA DE ${name}?`, show: "", answer: icon, options: shuffleArray(SOLIDS.map((s) => s[1])) }; }
  if (kind === "padrao") {
    const set = shuffleArray(["🔴", "🟦", "🔺", "⭐"]).slice(0, stat().level > 1 ? 3 : 2);
    const size = rnd(5, 7);
    return { ask: "O QUE VEM DEPOIS?", show: Array.from({ length: size }, (_, i) => set[i % set.length]).join("") + "❓", answer: set[size % set.length], options: shuffleArray([...set]) };
  }
  return oldQuestion();
};
["lados", "solidos", "padrao"].forEach((key) => {
  const b = make("button", "btn btn-sm", KINDS[key]);
  b.onclick = () => { kind = key; [...$("math-kinds").children].forEach((c) => c.classList.toggle("btn-secondary", c === b)); drawMath(); };
  $("math-kinds").append(b);
});

/* Textos curtos originais: [título, frases, pergunta, opções (a primeira é a correta)] */
const TEXTS = [
  ["O GATO", ["O GATO É DA ANA.", "O GATO PULA NA CAMA."], "ONDE O GATO PULA?", ["CAMA", "MESA", "RUA"]],
  ["A BOLA", ["BETO TEM UMA BOLA.", "A BOLA É AZUL."], "QUAL É A COR DA BOLA?", ["AZUL", "VERDE", "ROSA"]],
  ["O PATO", ["O PATO NADA NO LAGO.", "DEPOIS ELE COME MILHO.", "ELE FICA FELIZ."], "O QUE O PATO COME?", ["MILHO", "BOLO", "UVA"]],
  ["A PIPA", ["LIA FEZ UMA PIPA.", "O VENTO ESTAVA FORTE.", "A PIPA SUBIU MUITO."], "QUEM FEZ A PIPA?", ["LIA", "ANA", "BETO"]],
  ["A SEMENTE", ["CAIO PLANTOU UMA SEMENTE.", "TODO DIA ELE REGOU A TERRA.", "UM DIA NASCEU UMA FLOR."], "O QUE NASCEU?", ["UMA FLOR", "UM PEIXE", "UMA PEDRA"]],
  ["A CHUVA", ["BIA QUERIA BRINCAR LÁ FORA.", "COMEÇOU A CHOVER FORTE.", "ENTÃO ELA LEU UM LIVRO EM CASA."], "POR QUE BIA FICOU EM CASA?", ["POR CAUSA DA CHUVA", "POR CAUSA DO SOL", "PARA DORMIR"]],
];
const level = () => 1 + Math.floor((smart.xp || 0) / 100);
let textIndex = 0;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(sentence, line) {
  if (!Recognition) return showToast("SEM MICROFONE NESTE NAVEGADOR. LEIA PARA UM ADULTO.", "warn");
  const r = new Recognition();
  r.lang = "pt-BR";
  r.onresult = (e) => {
    const heard = normalizeText(e.results[0][0].transcript).split(/\s+/);
    const words = normalizeText(sentence).replace(/[.!?]/g, "").split(/\s+/);
    const found = words.filter((w) => heard.includes(w)).length / words.length;
    line.classList.toggle("read", found >= 0.7);
    say(found >= 0.7 ? "BOA LEITURA!" : "VAMOS LER DE NOVO, DEVAGAR.", found >= 0.7 ? "happy" : "sad");
  };
  r.onerror = () => showToast("NÃO CONSEGUI OUVIR. TENTE DE NOVO.", "warn");
  r.start();
  say("ESTOU OUVINDO...");
}
function drawText() {
  const open = Math.min(TEXTS.length, level() * 2);
  textIndex = ((textIndex % open) + open) % open;
  const [title, lines, ask, options] = TEXTS[textIndex];
  $("read-title").textContent = `${title} (${textIndex + 1} DE ${open})`;
  $("read-lines").replaceChildren(...lines.map((s) => {
    const line = make("div", "line"), hear = make("button", "btn btn-sm", "🔊"), mic = make("button", "btn btn-sm", "🎤");
    hear.setAttribute("aria-label", "Ouvir frase"); mic.setAttribute("aria-label", "Ler frase");
    hear.onclick = () => speakText(s); mic.onclick = () => listen(s, line);
    line.append(make("span", "", s), hear, mic);
    return line;
  }));
  $("read-ask").textContent = ask;
  let done = false;
  $("read-options").replaceChildren(...shuffleArray([...options]).map((o) => {
    const b = make("button", "choice", o);
    b.onclick = () => {
      if (done) return;
      if (o === options[0]) { done = true; b.classList.add("correct"); win(); }
      else { b.disabled = true; b.classList.add("shake"); prevRetry(); say("LEIA O TEXTO OUTRA VEZ.", "sad"); }
    };
    return b;
  }));
}
els.panels.ler = $("mode-ler");
$("btn-next-text").onclick = () => { textIndex++; drawText(); };
const mathRender = renderCurrentWord;
renderCurrentWord = () => {
  mathRender();
  const reading = state.mode === "ler";
  document.body.classList.toggle("read-on", reading);
  if (reading) { drawText(); say("LEIA UMA FRASE DE CADA VEZ."); }
};

/* XP, níveis, lições de 10 atividades e limite diário */
const today = () => (smart.day === new Date().toDateString() ? smart.count : 0);
const limit = () => smart.limit ?? 30;
const lock = $("day-lock");
const checkLimit = () => (lock.hidden = !limit() || today() < limit());
const oldGoal = showGoal;
showGoal = () => {
  oldGoal();
  const n = today(), xp = smart.xp || 0;
  $("goal-bar").max = 100; $("goal-bar").value = xp % 100;
  $("goal-text").textContent = `NÍVEL ${level()}: ${xp % 100} DE 100 XP. LIÇÃO: ${n % 10} DE 10. HOJE: ${n}${limit() ? ` DE ${limit()}` : ""}.`;
};
function gain(before) {
  smart.xp = (smart.xp || 0) + 10;
  localStorage.setItem(SKEY, JSON.stringify(smart));
  showGoal();
  if (level() > before) { confetti(); say(`VOCÊ SUBIU PARA O NÍVEL ${level()}!`, "happy"); }
  else if (today() % 10 === 0) { confetti(); say("LIÇÃO COMPLETA! 🏆", "happy"); }
  setTimeout(checkLimit, 1600);
}
const oldAward = awardStar;
awardStar = (mode) => { const l = level(); oldAward(mode); gain(l); };
const oldWin = win;
win = () => { const l = level(); oldWin(); gain(l); };
$("limit-select").value = String(limit());
$("limit-select").onchange = (e) => { smart.limit = Number(e.target.value); localStorage.setItem(SKEY, JSON.stringify(smart)); showGoal(); checkLimit(); };
showGoal(); checkLimit();
$("btn-adult").onclick = () => $("btn-parent").click();
