/* Interface em formato de jogo: trilha, mascote, sequência de dias e comemoração */
const UKEY = "fe_streak_v1";
let streak = { days: 0, last: "" };
try { streak = JSON.parse(localStorage.getItem(UKEY)) || streak; } catch (_) {}
const make = (tag, cls, text = "") => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const yesterday = () => new Date(Date.now() - 864e5).toDateString();

const buddy = make("div", "buddy");
buddy.innerHTML = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 4l10 22 24 3-18 17 5 25-21-13-21 13 5-25L6 29l24-3z" fill="#f5b82e" stroke="#f5b82e" stroke-width="7" stroke-linejoin="round"/><circle cx="32" cy="38" r="4" fill="#10264f"/><circle cx="48" cy="38" r="4" fill="#10264f"/><path d="M32 47q8 9 16 0" fill="none" stroke="#10264f" stroke-width="3" stroke-linecap="round"/></svg>';
const bubble = make("div", "bubble");
buddy.append(bubble);
const trail = make("nav", "trail");
trail.setAttribute("aria-label", "Trilha de palavras");
document.querySelector(".mode-tabs").after(trail, buddy);

const fire = make("div", "stars-badge");
document.querySelector(".topbar-controls").prepend(fire);
const showStreak = () => (fire.textContent = `🔥 ${[new Date().toDateString(), yesterday()].includes(streak.last) ? streak.days : 0}`);

function say(text, mood = "") {
  bubble.textContent = text;
  buddy.className = "buddy";
  void buddy.offsetWidth; // reinicia a animação
  buddy.className = `buddy ${mood}`;
}

function drawTrail() {
  trail.replaceChildren(...getWordList().map((w, i) => {
    const done = state.completed[`${getFullWord(w)}_${state.mode}`];
    const b = make("button", `node${done ? " done" : ""}${i === state.wordIndex ? " now" : ""}`, done ? "★" : i + 1);
    b.setAttribute("aria-label", `Palavra ${i + 1}`);
    b.onclick = () => { state.wordIndex = i; renderCurrentWord(); };
    return b;
  }));
  const now = trail.querySelector(".now");
  if (now) trail.scrollLeft = now.offsetLeft - trail.clientWidth / 2;
}

let sheet = null;
const closeSheet = () => { sheet?.remove(); sheet = null; };

function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 40; i++) {
    const c = make("i", "confetti");
    c.style.cssText = `left:${Math.random() * 100}vw;background:${["#f5b82e", "#fff", "#4cc38a", "#ff7a6b"][i % 4]};animation-delay:${Math.random() * 0.4}s`;
    document.body.append(c);
    setTimeout(() => c.remove(), 2200);
  }
}

const prevAward = awardStar;
awardStar = (mode) => {
  prevAward(mode);
  els.toast.classList.add("hidden");
  const today = new Date().toDateString();
  if (streak.last !== today) {
    streak = { days: streak.last === yesterday() ? streak.days + 1 : 1, last: today };
    localStorage.setItem(UKEY, JSON.stringify(streak));
  }
  showStreak(); drawTrail(); confetti();
  say("VOCÊ CONSEGUIU!", "happy");
  closeSheet();
  sheet = make("div", "sheet");
  sheet.setAttribute("role", "status");
  const next = make("button", "btn btn-success", "Continuar");
  next.onclick = () => { state.wordIndex += 1; renderCurrentWord(); };
  sheet.append(make("span", "", `🎉 MUITO BEM! ${getFullWord(getCurrentWord())}`), next);
  document.body.append(sheet);
};
const prevRetry = sfx.retry;
sfx.retry = () => { prevRetry(); say("QUASE! TENTE DE NOVO.", "sad"); };

const prevRender = renderCurrentWord;
renderCurrentWord = () => {
  closeSheet(); prevRender(); drawTrail();
  say({ formar: "MONTE A PALAVRA!", escrever: "VAMOS DESENHAR AS LETRAS!", pronunciar: "AGORA É SUA VEZ DE FALAR!", ouvir: "ABRA BEM OS OUVIDOS!" }[state.mode]);
  els.wordEmoji.style.animation = "none"; void els.wordEmoji.offsetWidth; els.wordEmoji.style.animation = "";
};
els.btnResetProgress.addEventListener("click", () => {
  if (state.stars) return;
  streak = { days: 0, last: "" }; localStorage.removeItem(UKEY); showStreak(); drawTrail();
});

showStreak();
renderCurrentWord();
