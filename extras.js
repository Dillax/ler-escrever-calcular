/* Recursos inteligentes: repetição espaçada, distratores, ditado, avaliação do traçado, relatório */
const SKEY = "fe_smart_v1", DAY = 864e5, GOAL = 10;
let smart = { words: {}, day: "", count: 0 }, smartList = null;
try { smart = JSON.parse(localStorage.getItem(SKEY)) || smart; } catch (_) {}
const $ = (id) => document.getElementById(id);

[["1","LU-A","🌙"],["1","MA-LA","🧳"],["1","VA-CA","🐮"],["2","TO-MA-TE","🍅"],["2","SA-PA-TO","👞"],["3","PRA-TO","🍽️"],["3","FLOR","🌸"]]
  .forEach(([l, s, emoji]) => DEFAULT_WORDS[l].push({ syllables: s.split("-"), emoji }));
const allWords = () => [...Object.values(DEFAULT_WORDS).flat(), ...state.customWords];
const info = (w) => smart.words[w] || { box: 0, ok: 0, err: 0, due: 0 };

/* Sistema Leitner: acerto sobe de caixa e adia a revisão; erro volta ao início */
function record(ok) {
  const w = getFullWord(getCurrentWord()), i = info(w), today = new Date().toDateString();
  if (smart.day !== today) { smart.day = today; smart.count = 0; }
  if (ok) { i.ok++; smart.count++; if (Date.now() >= i.due) { i.box = Math.min(4, i.box + 1); i.due = Date.now() + [0,1,2,4,7][i.box] * DAY; } }
  else { i.err++; i.box = 0; i.due = 0; }
  smart.words[w] = i;
  localStorage.setItem(SKEY, JSON.stringify(smart));
  showGoal();
}
function showGoal() {
  const n = smart.day === new Date().toDateString() ? smart.count : 0;
  $("goal-bar").value = Math.min(n, GOAL);
  $("goal-text").textContent = n >= GOAL ? "META DE HOJE CUMPRIDA! 🏆" : `META DE HOJE: ${n} DE ${GOAL} ACERTOS`;
}
const baseAward = awardStar;
awardStar = (m) => { record(true); baseAward(m); };
const baseRetry = sfx.retry;
sfx.retry = () => { record(false); baseRetry(); };

const baseList = getWordList;
getWordList = () => {
  if (state.level !== "smart") return baseList();
  const score = (w) => { const i = info(getFullWord(w)); return (Date.now() >= i.due ? 0 : 100) + i.box * 10 - i.err; };
  return (smartList ||= shuffleArray(allWords()).sort((a, b) => score(a) - score(b)).slice(0, 8));
};
els.levelSelect.addEventListener("change", () => (smartList = null), true);

/* Cor do bloco = primeira vogal da sílaba */
const vowel = (t) => (normalizeText(t).match(/[AEIOU]/) || [""])[0];
const paint = (sel) => document.querySelectorAll(sel).forEach((b) => (b.dataset.v = vowel(b.textContent)));
const baseRender = renderFormar;
renderFormar = () => { baseRender(); paint(".syllable-tile,.slot"); };

/* Distratores parecidos (mesma consoante ou vogal), em maior número conforme o domínio */
setupFormar = () => {
  const w = getCurrentWord(), box = info(getFullWord(w)).box;
  const pool = [...new Set(allWords().flatMap((x) => x.syllables))].filter((s) => !w.syllables.includes(s));
  const near = shuffleArray(pool.filter((s) => w.syllables.some((t) => s[0] === t[0] || vowel(s) === vowel(t))));
  const extra = near.slice(0, Math.min(3, box + (state.level === "1" ? 0 : 1)));
  state.bankItems = shuffleArray([...w.syllables, ...extra].map((text, i) => ({ id: i, text, used: false })));
  state.placedItems = [];
  renderFormar();
};

/* Modo OUVIR: do som para a escrita, sem a figura */
els.panels.ouvir = $("mode-ouvir");
function setupOuvir() {
  const target = getFullWord(getCurrentWord());
  const others = [...new Set(allWords().map(getFullWord))].filter((w) => w !== target);
  const like = (w) => (w[0] === target[0] ? 2 : 0) + (w.length === target.length ? 1 : 0) + Math.random();
  const opts = shuffleArray([target, ...others.sort((a, b) => like(b) - like(a)).slice(0, 3)]);
  $("choices").replaceChildren(...opts.map((w) => {
    const b = document.createElement("button");
    b.className = "choice"; b.textContent = w;
    b.onclick = () => {
      if (w === target) { b.classList.add("correct"); awardStar("ouvir"); speakText(target); }
      else { b.classList.add("shake"); b.disabled = true; sfx.retry(); speakText(w); showToast("ESSA É OUTRA PALAVRA. OUÇA DE NOVO!", "warn"); }
    };
    return b;
  }));
  speakText(target);
}
const baseWord = renderCurrentWord;
renderCurrentWord = () => {
  baseWord();
  const listening = state.mode === "ouvir";
  els.wordEmoji.style.visibility = listening ? "hidden" : "visible";
  if (listening) setupOuvir();
  paint(".pron-syllable-btn");
};

/* Avaliação do traçado: cobertura da letra e precisão */
let trace = [];
const baseGuide = drawGuideLetter;
drawGuideLetter = () => { trace = []; baseGuide(); };
els.canvas.addEventListener("pointerdown", (e) => trace.push([getCanvasPoint(e)]));
els.canvas.addEventListener("pointermove", (e) => { if (isDrawing && trace.length) trace.at(-1).push(getCanvasPoint(e)); });
function layer(draw) {
  const c = document.createElement("canvas"); c.width = els.canvas.width; c.height = els.canvas.height;
  const x = c.getContext("2d"); x.lineCap = x.lineJoin = "round"; draw(x);
  return x.getImageData(0, 0, c.width, c.height).data;
}
function traceScore() {
  const ch = getFullWord(getCurrentWord())[state.letterIndex];
  const letter = (pad) => layer((x) => {
    x.font = "700 185px Andika, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    const px = els.canvas.width / 2, py = els.canvas.height * 0.56;
    x.fillText(ch, px, py); if (pad) { x.lineWidth = pad; x.strokeText(ch, px, py); }
  });
  const ink = (width) => layer((x) => {
    x.lineWidth = width;
    trace.forEach((s) => { x.beginPath(); x.moveTo(s[0].x, s[0].y); s.forEach((p) => x.lineTo(p.x + 0.1, p.y)); x.stroke(); });
  });
  const ratio = (a, b) => { let t = 0, h = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 128) { t++; if (b[i] > 128) h++; } return t ? h / t : 0; };
  return { cover: ratio(letter(0), ink(34)), precise: ratio(ink(14), letter(24)) };
}
els.btnNextLetter.addEventListener("click", (e) => {
  if (!state.hasDrawnOnCurrentLetter) return;
  const { cover, precise } = traceScore();
  if (cover >= 0.5 && precise >= 0.65) return;
  e.stopImmediatePropagation(); sfx.retry();
  showToast(cover < 0.5 ? "FALTOU UM PEDAÇO DA LETRA!" : "TENTE FICAR DENTRO DA LETRA!", "warn");
  state.hasDrawnOnCurrentLetter = false; drawGuideLetter();
}, true);

/* Relatório para pais e professores */
const rows = () => Object.entries(smart.words).sort((a, b) => b[1].err - a[1].err);
const baseAdmin = renderAdminContent;
renderAdminContent = () => {
  baseAdmin();
  const r = rows(), ok = r.reduce((s, x) => s + x[1].ok, 0), err = r.reduce((s, x) => s + x[1].err, 0);
  const hard = r.filter((x) => x[1].err).slice(0, 5).map(([w, i]) => `${w} (${i.err})`).join(", ");
  $("report").textContent = ok + err ? `Aproveitamento: ${Math.round(100 * ok / (ok + err))}%. Palavras com mais erros: ${hard || "nenhuma"}.` : "Ainda não há tentativas registradas.";
};
$("btn-export").onclick = () => {
  const csv = "palavra;acertos;erros;caixa\n" + rows().map(([w, i]) => `${w};${i.ok};${i.err};${i.box}`).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = "relatorio-fala-e-escreve.csv"; a.click();
};
els.btnResetProgress.addEventListener("click", () => {
  if (state.stars || Object.keys(state.completed).length) return;
  smart = { words: {}, day: "", count: 0 }; smartList = null; localStorage.removeItem(SKEY); showGoal();
});

showGoal();
renderCurrentWord();
document.fonts?.load("700 185px Andika").then(() => { if (state.mode === "escrever") drawGuideLetter(); });
