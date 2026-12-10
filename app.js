/* =========================================================
   FALA & ESCREVE - PWA de Alfabetização (6 anos)
   ========================================================= */

const DEFAULT_WORDS = {
  // Nível 1: Dissílabas canônicas simples (CV-CV)
  "1": [
    { syllables: ["BO", "LA"], emoji: "⚽", distractors: ["CA"] },
    { syllables: ["CA", "SA"], emoji: "🏠", distractors: ["PA"] },
    { syllables: ["PA", "TO"], emoji: "🦆", distractors: ["BO"] },
    { syllables: ["GA", "TO"], emoji: "🐱", distractors: ["MA"] },
    { syllables: ["SA", "PO"], emoji: "🐸", distractors: ["LA"] },
    { syllables: ["DA", "DO"], emoji: "🎲", distractors: ["TA"] }
  ],
  // Nível 2: Trissílabas simples (CV-CV-CV)
  "2": [
    { syllables: ["BA", "NA", "NA"], emoji: "🍌", distractors: ["CA", "TO"] },
    { syllables: ["MA", "CA", "CO"], emoji: "🐒", distractors: ["PA", "LA"] },
    { syllables: ["CA", "VA", "LO"], emoji: "🐴", distractors: ["BO", "SA"] },
    { syllables: ["PI", "PO", "CA"], emoji: "🍿", distractors: ["MA", "TO"] },
    { syllables: ["BO", "NE", "CA"], emoji: "🪆", distractors: ["GA", "LA"] },
    { syllables: ["JA", "CA", "RÉ"], emoji: "🐊", distractors: ["BO", "PA"] }
  ],
  // Nível 3: Sílabas com CVC, dígrafos e encontros consonantais
  "3": [
    { syllables: ["LI", "VRO"], emoji: "📖", distractors: ["CA", "TO"] },
    { syllables: ["POR", "TA"], emoji: "🚪", distractors: ["PA", "LA"] },
    { syllables: ["CHA", "VE"], emoji: "🔑", distractors: ["CA", "BO"] },
    { syllables: ["NU", "VEM"], emoji: "☁️", distractors: ["MA", "TO"] },
    { syllables: ["ES", "TRE", "LA"], emoji: "⭐", distractors: ["CA", "PO"] },
    { syllables: ["BAR", "CO"], emoji: "⛵", distractors: ["BA", "TA"] }
  ]
};

const STORAGE_KEY = "fala_escreve_state_v1";

// Estado da aplicação
const state = {
  level: "1",
  mode: "formar", // "formar" | "escrever" | "pronunciar"
  wordIndex: 0,
  stars: 0,
  speechRate: 0.8,
  completed: {}, // Ex: { "BOLA_formar": true }
  customWords: [],
  // Módulo Formar
  bankItems: [],
  placedItems: [],
  // Módulo Escrever
  letterIndex: 0,
  tracedLetters: new Set(),
  hasDrawnOnCurrentLetter: false,
  // Controle de voz
  ptVoice: null,
  isListening: false,
  recognition: null,
  gateExpected: 8
};

// Elementos DOM
const els = {
  starsCount: document.getElementById("stars-count"),
  levelSelect: document.getElementById("level-select"),
  tabBtns: document.querySelectorAll(".tab-btn"),
  panels: {
    formar: document.getElementById("mode-formar"),
    escrever: document.getElementById("mode-escrever"),
    pronunciar: document.getElementById("mode-pronunciar")
  },
  wordEmoji: document.getElementById("word-emoji"),
  wordProgress: document.getElementById("word-progress"),
  btnPrevWord: document.getElementById("btn-prev-word"),
  btnNextWord: document.getElementById("btn-next-word"),
  btnSpeakWord: document.getElementById("btn-speak-word"),
  btnSpeakSyllables: document.getElementById("btn-speak-syllables"),
  // Formar
  wordSlots: document.getElementById("word-slots"),
  syllableBank: document.getElementById("syllable-bank"),
  btnFormarReset: document.getElementById("btn-formar-reset"),
  // Escrever
  letterPills: document.getElementById("letter-pills"),
  canvas: document.getElementById("trace-canvas"),
  btnClearCanvas: document.getElementById("btn-clear-canvas"),
  btnPrevLetter: document.getElementById("btn-prev-letter"),
  btnNextLetter: document.getElementById("btn-next-letter"),
  // Pronunciar
  pronunciarSyllables: document.getElementById("pronunciar-syllables"),
  btnMic: document.getElementById("btn-mic"),
  micLabel: document.getElementById("mic-label"),
  sttStatus: document.getElementById("stt-status"),
  sttHeard: document.getElementById("stt-heard"),
  btnManualPass: document.getElementById("btn-manual-pass"),
  // Toast e Modal
  toast: document.getElementById("feedback-toast"),
  btnParent: document.getElementById("btn-parent"),
  parentModal: document.getElementById("parent-modal"),
  btnCloseModal: document.getElementById("btn-close-modal"),
  parentGate: document.getElementById("parent-gate"),
  gateQuestion: document.getElementById("gate-question"),
  gateAnswer: document.getElementById("gate-answer"),
  btnGateSubmit: document.getElementById("btn-gate-submit"),
  gateError: document.getElementById("gate-error"),
  parentContent: document.getElementById("parent-content"),
  statsSummary: document.getElementById("stats-summary"),
  speechRate: document.getElementById("speech-rate"),
  speechRateVal: document.getElementById("speech-rate-val"),
  customWordForm: document.getElementById("custom-word-form"),
  inputSyllables: document.getElementById("input-syllables"),
  inputEmoji: document.getElementById("input-emoji"),
  customWordsList: document.getElementById("custom-words-list"),
  btnResetProgress: document.getElementById("btn-reset-progress")
};

/* =========================================================
   PERSISTÊNCIA (LocalStorage)
   ========================================================= */
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;
    state.stars = saved.stars || 0;
    state.speechRate = saved.speechRate || 0.8;
    state.completed = saved.completed || {};
    state.customWords = Array.isArray(saved.customWords) ? saved.customWords : [];
  } catch (e) {
    console.warn("Não foi possível carregar o progresso salvo:", e);
  }
}

function saveState() {
  const payload = {
    stars: state.stars,
    speechRate: state.speechRate,
    completed: state.completed,
    customWords: state.customWords
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

/* =========================================================
   ÁUDIO SINTETIZADO (Web Audio API - sem arquivos externos)
   ========================================================= */
let audioCtx = null;

function playTone(freqs, duration = 0.14) {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    freqs.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, audioCtx.currentTime + i * duration);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (i + 1) * duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + i * duration);
      osc.stop(audioCtx.currentTime + (i + 1) * duration);
    });
  } catch (_) {
    // Silencioso se o navegador bloquear áudio automático
  }
}

const sfx = {
  tap: () => playTone([520], 0.06),
  success: () => playTone([523.25, 659.25, 783.99], 0.12),
  retry: () => playTone([260, 210], 0.14)
};

/* =========================================================
   SÍNTESE DE VOZ (TTS - pt-BR)
   ========================================================= */
function initVoices() {
  if (!("speechSynthesis" in window)) return;
  const pickVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    state.ptVoice =
      voices.find((v) => v.lang.toLowerCase() === "pt-br") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("pt")) ||
      null;
  };
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

function speakText(text, customRate) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  // Converte para minúsculas para evitar que o TTS soletre sílabas como siglas
  const utter = new SpeechSynthesisUtterance(text.toLowerCase());
  utter.lang = "pt-BR";
  if (state.ptVoice) utter.voice = state.ptVoice;
  utter.rate = customRate ?? state.speechRate;
  utter.pitch = 1.05;
  window.speechSynthesis.speak(utter);
}

function speakWordSyllables(wordObj, onHighlight) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const syllables = wordObj.syllables;
  syllables.forEach((syl, idx) => {
    const u = new SpeechSynthesisUtterance(syl.toLowerCase());
    u.lang = "pt-BR";
    if (state.ptVoice) u.voice = state.ptVoice;
    u.rate = Math.max(0.55, state.speechRate - 0.1);
    u.onstart = () => onHighlight && onHighlight(idx);
    u.onend = () => {
      if (idx === syllables.length - 1 && onHighlight) onHighlight(-1);
    };
    window.speechSynthesis.speak(u);
  });

  // Ao final das sílabas, pronuncia a palavra inteira
  const full = new SpeechSynthesisUtterance(getFullWord(wordObj).toLowerCase());
  full.lang = "pt-BR";
  if (state.ptVoice) full.voice = state.ptVoice;
  full.rate = state.speechRate;
  window.speechSynthesis.speak(full);
}

/* =========================================================
   UTILITÁRIOS DE PALAVRAS E PONTUAÇÃO
   ========================================================= */
function getWordList() {
  if (state.level === "custom") {
    return state.customWords.length > 0 ? state.customWords : DEFAULT_WORDS["1"];
  }
  return DEFAULT_WORDS[state.level] || DEFAULT_WORDS["1"];
}

function getCurrentWord() {
  const list = getWordList();
  if (state.wordIndex >= list.length) state.wordIndex = 0;
  if (state.wordIndex < 0) state.wordIndex = list.length - 1;
  return list[state.wordIndex];
}

function getFullWord(wordObj) {
  return wordObj.syllables.join("");
}

function normalizeText(str) {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let toastTimer = null;
function showToast(message, type = "") {
  els.toast.textContent = message;
  els.toast.className = `feedback-toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 2600);
}

function awardStar(modeName) {
  const word = getFullWord(getCurrentWord());
  const key = `${word}_${modeName}`;
  if (!state.completed[key]) {
    state.completed[key] = true;
    state.stars += 1;
    saveState();
    els.starsCount.textContent = state.stars;
    showToast(`⭐ PARABÉNS! +1 ESTRELA EM "${word}"!`, "success");
  } else {
    showToast(`🎉 MUITO BEM! VOCÊ ACERTOU "${word}"!`, "success");
  }
  sfx.success();
}

/* =========================================================
   MÓDULO 1: FORMAR PALAVRAS (SÍLABAS)
   ========================================================= */
function setupFormar() {
  const wordObj = getCurrentWord();
  const distractors = state.level === "1" ? [] : (wordObj.distractors || []);
  const combined = [...wordObj.syllables, ...distractors];

  state.bankItems = shuffleArray(
    combined.map((text, idx) => ({ id: `${idx}_${text}`, text, used: false }))
  );
  state.placedItems = [];
  renderFormar();
}

function renderFormar() {
  const wordObj = getCurrentWord();
  const totalSlots = wordObj.syllables.length;

  els.wordSlots.innerHTML = "";
  for (let i = 0; i < totalSlots; i++) {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot";
    const placed = state.placedItems[i];
    if (placed) {
      slot.textContent = placed.text;
      slot.classList.add("filled");
      slot.title = "Toque para remover";
      slot.addEventListener("click", () => {
        sfx.tap();
        placed.used = false;
        state.placedItems.splice(i, 1);
        renderFormar();
      });
    }
    els.wordSlots.appendChild(slot);
  }

  els.syllableBank.innerHTML = "";
  state.bankItems.forEach((item) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = `syllable-tile ${item.used ? "used" : ""}`;
    tile.textContent = item.text;
    tile.addEventListener("click", () => {
      if (item.used || state.placedItems.length >= totalSlots) return;
      sfx.tap();
      speakText(item.text);
      item.used = true;
      state.placedItems.push(item);
      renderFormar();
      checkFormarCompletion();
    });
    els.syllableBank.appendChild(tile);
  });
}

function checkFormarCompletion() {
  const wordObj = getCurrentWord();
  if (state.placedItems.length < wordObj.syllables.length) return;

  const built = state.placedItems.map((i) => i.text).join("");
  const target = getFullWord(wordObj);
  const slotEls = els.wordSlots.querySelectorAll(".slot");

  if (built === target) {
    slotEls.forEach((s) => s.classList.add("correct"));
    awardStar("formar");
    setTimeout(() => speakText(`Muito bem! ${target}`), 350);
  } else {
    sfx.retry();
    slotEls.forEach((s) => s.classList.add("shake"));
    showToast("QUASE! TOQUE NA SÍLABA PARA TROCAR.", "warn");
    setTimeout(() => speakText("Quase! Vamos tentar de novo."), 250);
  }
}

/* =========================================================
   MÓDULO 2: ESCREVER (TRAÇADO GUIADO EM CANVAS)
   ========================================================= */
const ctx = els.canvas.getContext("2d");
let isDrawing = false;
let lastPoint = null;

function setupEscrever() {
  state.letterIndex = 0;
  state.tracedLetters = new Set();
  state.hasDrawnOnCurrentLetter = false;
  renderLetterPills();
  drawGuideLetter();
}

function renderLetterPills() {
  const letters = getFullWord(getCurrentWord()).split("");
  els.letterPills.innerHTML = "";

  letters.forEach((char, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "letter-pill";
    if (idx === state.letterIndex) btn.classList.add("active");
    if (state.tracedLetters.has(idx)) btn.classList.add("done");
    btn.textContent = char;
    btn.addEventListener("click", () => {
      state.letterIndex = idx;
      state.hasDrawnOnCurrentLetter = false;
      sfx.tap();
      speakText(char);
      renderLetterPills();
      drawGuideLetter();
    });
    els.letterPills.appendChild(btn);
  });
}

function drawGuideLetter() {
  const letters = getFullWord(getCurrentWord()).split("");
  const currentChar = letters[state.letterIndex] || "A";
  const w = els.canvas.width;
  const h = els.canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Linhas de caderno de caligrafia
  ctx.save();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(20, h * 0.25);
  ctx.lineTo(w - 20, h * 0.25);
  ctx.moveTo(20, h * 0.55);
  ctx.lineTo(w - 20, h * 0.55);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(20, h * 0.82);
  ctx.lineTo(w - 20, h * 0.82);
  ctx.stroke();

  // Letra guia em cinza claro com contorno tracejado
  ctx.font = "700 185px Andika, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#eef2f7";
  ctx.fillText(currentChar, w / 2, h * 0.56);

  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.strokeText(currentChar, w / 2, h * 0.56);
  ctx.restore();
}

function getCanvasPoint(e) {
  const rect = els.canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * els.canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * els.canvas.height
  };
}

function initCanvasEvents() {
  els.canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    els.canvas.setPointerCapture(e.pointerId);
    isDrawing = true;
    lastPoint = getCanvasPoint(e);
    state.hasDrawnOnCurrentLetter = true;

    ctx.save();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.arc(lastPoint.x, lastPoint.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  els.canvas.addEventListener("pointermove", (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);

    ctx.save();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPoint = pt;
  });

  const stopDrawing = () => {
    isDrawing = false;
    lastPoint = null;
  };
  els.canvas.addEventListener("pointerup", stopDrawing);
  els.canvas.addEventListener("pointercancel", stopDrawing);
}

/* =========================================================
   MÓDULO 3: PRONUNCIAR (Web Speech Recognition + Fallback)
   ========================================================= */
function setupPronunciar() {
  const wordObj = getCurrentWord();
  els.pronunciarSyllables.innerHTML = "";
  els.sttHeard.textContent = "";

  wordObj.syllables.forEach((syl, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pron-syllable-btn";
    btn.dataset.index = idx;
    btn.textContent = syl;
    btn.addEventListener("click", () => {
      sfx.tap();
      btn.classList.add("speaking");
      speakText(syl, Math.max(0.55, state.speechRate - 0.1));
      setTimeout(() => btn.classList.remove("speaking"), 600);
    });
    els.pronunciarSyllables.appendChild(btn);
  });

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    els.sttStatus.textContent =
      "ESTE NAVEGADOR NÃO TEM MICROFONE AUTOMÁTICO. OUÇA, REPITA E USE O BOTÃO VERDE ABAIXO.";
    els.btnMic.disabled = true;
    els.btnMic.style.opacity = "0.5";
  } else {
    els.sttStatus.textContent = "CLIQUE NO MICROFONE E FALE A PALAVRA BEM CLARO.";
    els.btnMic.disabled = false;
    els.btnMic.style.opacity = "1";
  }
}

function toggleMicrophone() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) return;

  if (state.isListening && state.recognition) {
    state.recognition.stop();
    return;
  }

  const recognition = new SpeechRec();
  recognition.lang = "pt-BR";
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;
  state.recognition = recognition;

  recognition.onstart = () => {
    state.isListening = true;
    els.btnMic.classList.add("listening");
    els.micLabel.textContent = "OUVINDO...";
    els.sttStatus.textContent = "PODE FALAR AGORA!";
    els.sttHeard.textContent = "";
  };

  recognition.onresult = (event) => {
    const target = normalizeText(getFullWord(getCurrentWord()));
    const alternatives = Array.from(event.results[0]).map((r) => r.transcript);
    const firstHeard = alternatives[0] || "";
    els.sttHeard.textContent = `VOCÊ DISSE: "${firstHeard.toUpperCase()}"`;

    const matched = alternatives.some((alt) => {
      const clean = normalizeText(alt);
      return clean === target || clean.includes(target);
    });

    if (matched) {
      els.sttStatus.textContent = "EXCELENTE PRONÚNCIA! ⭐";
      awardStar("pronunciar");
      setTimeout(() => speakText(`Muito bem! ${getFullWord(getCurrentWord())}`), 300);
    } else {
      sfx.retry();
      els.sttStatus.textContent = "QUASE LÁ! OUÇA A PALAVRA E TENTE MAIS UMA VEZ.";
      setTimeout(() => speakWordSyllables(getCurrentWord()), 300);
    }
  };

  recognition.onerror = (event) => {
    if (event.error === "not-allowed") {
      els.sttStatus.textContent = "PERMISSÃO DE MICROFONE NEGADA. LIBERE NAS CONFIGURAÇÕES DO NAVEGADOR.";
    } else if (event.error === "no-speech") {
      els.sttStatus.textContent = "NÃO OUVI NADA. CHEGUE MAIS PERTO E FALE ALTO.";
    } else {
      els.sttStatus.textContent = "NÃO CONSEGUI OUVIR. TENTE NOVAMENTE OU USE O BOTÃO VERDE.";
    }
  };

  recognition.onend = () => {
    state.isListening = false;
    els.btnMic.classList.remove("listening");
    els.micLabel.textContent = "TOCAR E FALAR";
  };

  recognition.start();
}

/* =========================================================
   NAVEGAÇÃO E RENDERIZAÇÃO GERAL
   ========================================================= */
function renderCurrentWord() {
  const list = getWordList();
  const wordObj = getCurrentWord();

  els.starsCount.textContent = state.stars;
  els.wordEmoji.textContent = wordObj.emoji;
  els.wordProgress.textContent = `${state.wordIndex + 1} / ${list.length}`;

  if (state.mode === "formar") setupFormar();
  if (state.mode === "escrever") setupEscrever();
  if (state.mode === "pronunciar") setupPronunciar();
}

function switchMode(newMode) {
  state.mode = newMode;
  els.tabBtns.forEach((btn) => {
    const active = btn.dataset.mode === newMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  Object.entries(els.panels).forEach(([key, panel]) => {
    panel.classList.toggle("active", key === newMode);
  });

  renderCurrentWord();
}

/* =========================================================
   ÁREA DOS PAIS / PROFESSORES
   ========================================================= */
function openParentModal() {
  const a = Math.floor(Math.random() * 6) + 3;
  const b = Math.floor(Math.random() * 5) + 2;
  state.gateExpected = a + b;
  els.gateQuestion.textContent = `${a} + ${b} = ?`;
  els.gateAnswer.value = "";
  els.gateError.classList.add("hidden");
  els.parentGate.classList.remove("hidden");
  els.parentContent.classList.add("hidden");
  els.parentModal.classList.remove("hidden");
}

function renderAdminContent() {
  const totalTasks = Object.keys(state.completed).length;
  els.statsSummary.textContent = `Estrelas acumuladas: ${state.stars} | Atividades concluídas: ${totalTasks}`;
  els.speechRate.value = state.speechRate;
  els.speechRateVal.textContent = `${Number(state.speechRate).toFixed(2)}x`;

  els.customWordsList.innerHTML = "";
  if (state.customWords.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Nenhuma palavra personalizada cadastrada.";
    els.customWordsList.appendChild(li);
    return;
  }

  state.customWords.forEach((w, idx) => {
    const li = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = `${w.emoji} ${w.syllables.join("-")}`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "REMOVER";
    delBtn.addEventListener("click", () => {
      state.customWords.splice(idx, 1);
      saveState();
      renderAdminContent();
      if (state.level === "custom") {
        state.wordIndex = 0;
        renderCurrentWord();
      }
    });

    li.appendChild(label);
    li.appendChild(delBtn);
    els.customWordsList.appendChild(li);
  });
}

/* =========================================================
   EVENTOS E INICIALIZAÇÃO
   ========================================================= */
function bindEvents() {
  // Troca de abas
  els.tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.tap();
      switchMode(btn.dataset.mode);
    });
  });

  // Troca de nível
  els.levelSelect.addEventListener("change", (e) => {
    state.level = e.target.value;
    state.wordIndex = 0;
    if (state.level === "custom" && state.customWords.length === 0) {
      showToast("CADASTRE PALAVRAS EM ⚙️ ÁREA DOS PAIS.", "warn");
    }
    renderCurrentWord();
  });

  // Navegação de palavras
  els.btnPrevWord.addEventListener("click", () => {
    sfx.tap();
    state.wordIndex -= 1;
    renderCurrentWord();
  });

  els.btnNextWord.addEventListener("click", () => {
    sfx.tap();
    state.wordIndex += 1;
    renderCurrentWord();
  });

  // Botões de áudio
  els.btnSpeakWord.addEventListener("click", () => {
    speakText(getFullWord(getCurrentWord()));
  });

  els.btnSpeakSyllables.addEventListener("click", () => {
    speakWordSyllables(getCurrentWord(), (idx) => {
      els.pronunciarSyllables.querySelectorAll(".pron-syllable-btn").forEach((b, i) => {
        b.classList.toggle("speaking", i === idx);
      });
    });
  });

  // Módulo Formar
  els.btnFormarReset.addEventListener("click", () => {
    sfx.tap();
    setupFormar();
  });

  // Módulo Escrever
  els.btnClearCanvas.addEventListener("click", () => {
    sfx.tap();
    state.hasDrawnOnCurrentLetter = false;
    drawGuideLetter();
  });

  els.btnPrevLetter.addEventListener("click", () => {
    if (state.letterIndex > 0) {
      state.letterIndex -= 1;
      state.hasDrawnOnCurrentLetter = false;
      renderLetterPills();
      drawGuideLetter();
    }
  });

  els.btnNextLetter.addEventListener("click", () => {
    const letters = getFullWord(getCurrentWord()).split("");
    if (!state.hasDrawnOnCurrentLetter) {
      showToast("PASSE O DEDO NA LETRA PRIMEIRO!", "warn");
      return;
    }
    state.tracedLetters.add(state.letterIndex);

    if (state.letterIndex < letters.length - 1) {
      state.letterIndex += 1;
      state.hasDrawnOnCurrentLetter = false;
      sfx.tap();
      speakText(letters[state.letterIndex]);
      renderLetterPills();
      drawGuideLetter();
    } else {
      renderLetterPills();
      awardStar("escrever");
      speakText(`Muito bem! Você escreveu ${getFullWord(getCurrentWord())}!`);
    }
  });

  // Módulo Pronunciar
  els.btnMic.addEventListener("click", toggleMicrophone);

  els.btnManualPass.addEventListener("click", () => {
    awardStar("pronunciar");
    speakText(`Muito bem! ${getFullWord(getCurrentWord())}`);
  });

  // Modal dos Pais
  els.btnParent.addEventListener("click", openParentModal);
  els.btnCloseModal.addEventListener("click", () => els.parentModal.classList.add("hidden"));

  els.btnGateSubmit.addEventListener("click", () => {
    if (Number(els.gateAnswer.value) === state.gateExpected) {
      els.parentGate.classList.add("hidden");
      els.parentContent.classList.remove("hidden");
      renderAdminContent();
    } else {
      els.gateError.classList.remove("hidden");
    }
  });

  els.speechRate.addEventListener("input", (e) => {
    state.speechRate = Number(e.target.value);
    els.speechRateVal.textContent = `${state.speechRate.toFixed(2)}x`;
    saveState();
  });

  els.customWordForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = els.inputSyllables.value.trim().toUpperCase();
    const emoji = els.inputEmoji.value.trim() || "🌟";
    const syllables = raw
      .split("-")
      .map((s) => s.trim())
      .filter(Boolean);

    if (syllables.length < 1) return;

    state.customWords.push({
      syllables,
      emoji,
      distractors: ["CA", "BO"]
    });
    saveState();
    els.inputSyllables.value = "";
    els.inputEmoji.value = "";
    renderAdminContent();
    showToast("PALAVRA ADICIONADA!", "success");
  });

  els.btnResetProgress.addEventListener("click", () => {
    if (!confirm("Deseja zerar todas as estrelas e o progresso?")) return;
    state.stars = 0;
    state.completed = {};
    saveState();
    renderAdminContent();
    renderCurrentWord();
  });
}

// Registro do Service Worker (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Falha ao registrar Service Worker:", err);
    });
  });
}

// Boot
loadState();
initVoices();
initCanvasEvents();
bindEvents();
renderCurrentWord();
