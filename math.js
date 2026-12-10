/* Matemática do 1º ano (6 anos) e instalação do aplicativo */
const KINDS = { contar: "🍎 CONTAR", somar: "➕ JUNTAR", tirar: "➖ TIRAR", comparar: "⚖️ MAIOR", sequencia: "🔢 SEQUÊNCIA", formas: "🔺 FORMAS" };
const SHAPES = { "CÍRCULO": '<circle cx="50" cy="50" r="42"/>', "QUADRADO": '<rect x="12" y="12" width="76" height="76"/>', "TRIÂNGULO": '<path d="M50 8L94 88H6z"/>', "RETÂNGULO": '<rect x="4" y="26" width="92" height="48"/>' };
let kind = "contar", question = null, hits = 0;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const stat = () => ((smart.math ||= {})[kind] ||= { ok: 0, err: 0, level: 1, run: 0 });

function newQuestion() {
  const max = [5, 10, 20][stat().level - 1];
  const icon = ["🍎", "⭐", "🐟", "🎈", "🐥"][rnd(0, 4)];
  let a = rnd(1, max), b, q;
  if (kind === "contar") q = { ask: "QUANTOS SÃO?", show: icon.repeat(a), answer: a };
  if (kind === "somar") { a = rnd(1, max - 1); b = rnd(1, max - a); q = { ask: `QUANTO É ${a} MAIS ${b}?`, show: `${icon.repeat(a)} + ${icon.repeat(b)}`, answer: a + b }; }
  if (kind === "tirar") { a = rnd(2, max); b = rnd(1, a - 1); q = { ask: `TINHA ${a}. SAÍRAM ${b}. QUANTOS FICARAM?`, show: icon.repeat(a - b) + `<s>${icon.repeat(b)}</s>`, answer: a - b }; }
  if (kind === "comparar") { b = a; while (b === a) b = rnd(1, max); q = { ask: "TOQUE NO NÚMERO MAIOR.", show: "", answer: Math.max(a, b), options: [a, b] }; }
  if (kind === "sequencia") { a = rnd(1, max - 3); const gap = rnd(1, 3); q = { ask: "QUAL NÚMERO ESTÁ FALTANDO?", show: [0, 1, 2, 3].map((i) => (i === gap ? "❓" : a + i)).join("  "), answer: a + gap }; }
  if (kind === "formas") { const names = Object.keys(SHAPES), n = names[rnd(0, 3)]; q = { ask: "QUE FORMA É ESTA?", show: `<svg viewBox="0 0 100 100" width="130" fill="#f5b82e">${SHAPES[n]}</svg>`, answer: n, options: names }; }
  if (!q.options) {
    const set = new Set([q.answer]);
    while (set.size < 3) set.add(Math.max(0, q.answer + rnd(-3, 3)));
    q.options = shuffleArray([...set]);
  }
  return q;
}

function drawMath() {
  question = newQuestion();
  let locked = false;
  $("math-ask").textContent = question.ask;
  $("math-show").innerHTML = question.show; // conteúdo gerado apenas por este arquivo
  $("math-options").replaceChildren(...question.options.map((o) => {
    const b = make("button", "choice", o);
    b.onclick = () => {
      if (locked) return;
      const s = stat(), ok = o === question.answer;
      s[ok ? "ok" : "err"]++;
      s.run = ok ? Math.max(1, s.run + 1) : Math.min(-1, s.run - 1);
      if (s.run >= 3) { s.level = Math.min(3, s.level + 1); s.run = 0; }
      if (s.run <= -2) { s.level = Math.max(1, s.level - 1); s.run = 0; }
      if (ok) { locked = true; b.classList.add("correct"); win(); setTimeout(() => state.mode === "matematica" && drawMath(), 1500); }
      else { b.disabled = true; b.classList.add("shake"); prevRetry(); say("QUASE! CONTE COM CALMA.", "sad"); }
      localStorage.setItem(SKEY, JSON.stringify(smart));
    };
    return b;
  }));
  speakText(question.ask);
}

function win() {
  const today = new Date().toDateString();
  if (smart.day !== today) { smart.day = today; smart.count = 0; }
  smart.count++; showGoal();
  if (streak.last !== today) {
    streak = { days: streak.last === yesterday() ? streak.days + 1 : 1, last: today };
    localStorage.setItem(UKEY, JSON.stringify(streak)); showStreak();
  }
  sfx.success();
  if (++hits % 5 === 0) { state.stars++; saveState(); els.starsCount.textContent = state.stars; confetti(); say("5 ACERTOS: +1 ESTRELA!", "happy"); }
  else say("ACERTOU!", "happy");
}

els.panels.matematica = $("mode-matematica");
$("math-kinds").replaceChildren(...Object.entries(KINDS).map(([key, label]) => {
  const b = make("button", `btn btn-sm${key === kind ? " btn-secondary" : ""}`, label);
  b.onclick = () => {
    kind = key;
    [...$("math-kinds").children].forEach((c) => c.classList.toggle("btn-secondary", c === b));
    drawMath();
  };
  return b;
}));
$("btn-math-repeat").onclick = () => speakText(question.ask);

const wordRender = renderCurrentWord;
renderCurrentWord = () => {
  wordRender();
  const isMath = state.mode === "matematica";
  document.body.classList.toggle("math-on", isMath);
  if (isMath) { say("VAMOS BRINCAR COM NÚMEROS!"); drawMath(); }
};
const wordAdmin = renderAdminContent;
renderAdminContent = () => {
  wordAdmin();
  const parts = Object.entries(smart.math || {}).map(([k, s]) => `${KINDS[k]}: ${s.ok} acertos, ${s.err} erros, nível ${s.level}`);
  if (parts.length) $("report").textContent += ` Matemática: ${parts.join("; ")}.`;
};

/* Instalação */
let installEvent = null;
const install = $("btn-install");
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; });
addEventListener("appinstalled", () => (install.hidden = true));
install.hidden = matchMedia("(display-mode: standalone)").matches || !!navigator.standalone;
install.onclick = async () => {
  if (installEvent) { installEvent.prompt(); await installEvent.userChoice; installEvent = null; return; }
  $("install-help").hidden = false;
};
