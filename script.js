const API_URL = "YOUR_N8N_WEBHOOK_URL";

const state = { quiz: [], answers: [], currentQuestion: 0, topic: "" };
const elements = {
  topicInput: document.getElementById("topic-input"), generateButton: document.getElementById("generate-button"),
  message: document.getElementById("message"), loading: document.getElementById("loading-overlay"),
  topicSection: document.getElementById("topic-section"), quizSection: document.getElementById("quiz-section"),
  resultSection: document.getElementById("result-section"), quizTopic: document.getElementById("quiz-topic"),
  count: document.getElementById("question-count"), progress: document.getElementById("progress-bar"),
  question: document.getElementById("quiz-heading"), options: document.getElementById("options"),
  explanation: document.getElementById("explanation"), previous: document.getElementById("previous-button"),
  next: document.getElementById("next-button"), retry: document.getElementById("retry-button")
};

elements.generateButton.addEventListener("click", generateQuiz);
elements.topicInput.addEventListener("keydown", event => { if (event.key === "Enter") generateQuiz(); });
elements.previous.addEventListener("click", () => { state.currentQuestion--; displayQuiz(); });
elements.next.addEventListener("click", goToNextQuestion);
elements.retry.addEventListener("click", resetQuiz);

// Sends the requested topic to n8n and validates the returned quiz structure.
async function generateQuiz() {
  const topic = elements.topicInput.value.trim();
  showMessage("");
  if (!topic) { showMessage("Please enter a topic to generate your quiz."); elements.topicInput.focus(); return; }
  if (API_URL === "YOUR_N8N_WEBHOOK_URL") { showMessage("Add your n8n webhook URL in script.js before generating a quiz."); return; }
  setLoading(true);
  try {
    const response = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic }) });
    if (!response.ok) throw new Error("The quiz service returned an error.");
    const data = await response.json();
    if (!isValidQuiz(data.quiz)) throw new Error("We received an invalid quiz. Please try another topic.");
    state.quiz = data.quiz;
    state.answers = new Array(data.quiz.length).fill(null);
    state.currentQuestion = 0;
    state.topic = topic;
    elements.quizSection.classList.remove("hidden");
    elements.resultSection.classList.add("hidden");
    document.querySelector(".hero").classList.add("hidden");
    displayQuiz();
    elements.quizSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showMessage(error.name === "TypeError" ? "Network error. Check your connection and try again." : error.message);
  } finally { setLoading(false); }
}

function isValidQuiz(quiz) {
  return Array.isArray(quiz) && quiz.length > 0 && quiz.every(item => item && typeof item.question === "string" && Array.isArray(item.options) && item.options.length >= 2 && typeof item.answer === "string");
}

// Renders the active question and its stored answer state.
function displayQuiz() {
  const question = state.quiz[state.currentQuestion];
  const selected = state.answers[state.currentQuestion];
  const total = state.quiz.length;
  elements.quizTopic.textContent = state.topic.toUpperCase() + " · DEEP DIVE";
  elements.count.textContent = `Question ${state.currentQuestion + 1}/${total}`;
  elements.progress.style.width = `${((state.currentQuestion + 1) / total) * 100}%`;
  elements.question.textContent = question.question;
  elements.options.innerHTML = "";
  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button"; button.className = "option-button"; button.disabled = selected !== null;
    button.innerHTML = `<span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(option)}</span>`;
    if (selected !== null) {
      if (option === question.answer) button.classList.add("correct");
      if (option === selected && option !== question.answer) button.classList.add("incorrect");
      if (option === selected) button.classList.add("selected");
    }
    button.addEventListener("click", () => selectAnswer(option));
    elements.options.appendChild(button);
  });
  const hasExplanation = selected !== null && question.explanation;
  elements.explanation.textContent = hasExplanation ? `Explanation: ${question.explanation}` : "";
  elements.explanation.classList.toggle("hidden", !hasExplanation);
  elements.previous.disabled = state.currentQuestion === 0;
  elements.next.textContent = state.currentQuestion === total - 1 ? "Submit Quiz" : "Next";
}

// Stores one answer per question, then advances after a brief visual confirmation.
function selectAnswer(answer) {
  if (state.answers[state.currentQuestion] !== null) return;
  state.answers[state.currentQuestion] = answer;
  displayQuiz();
  if (state.currentQuestion < state.quiz.length - 1) setTimeout(goToNextQuestion, 650);
}

function goToNextQuestion() {
  if (state.currentQuestion === state.quiz.length - 1) { calculateScore(); return; }
  state.currentQuestion++;
  displayQuiz();
}

// Calculates results from the answer key supplied by the backend.
function calculateScore() {
  const correct = state.quiz.filter((question, index) => state.answers[index] === question.answer).length;
  const total = state.quiz.length;
  const percentage = Math.round((correct / total) * 100);
  document.getElementById("score-main").textContent = `${correct}/${total} Correct`;
  document.getElementById("score-percentage").textContent = `${percentage}%`;
  document.getElementById("correct-count").textContent = correct;
  document.getElementById("wrong-count").textContent = total - correct;
  elements.quizSection.classList.add("hidden");
  elements.resultSection.classList.remove("hidden");
  elements.resultSection.scrollIntoView({ behavior: "smooth", block: "center" });
}

// Returns the interface to its initial topic-entry state.
function resetQuiz() {
  state.quiz = []; state.answers = []; state.currentQuestion = 0; state.topic = "";
  elements.topicInput.value = "";
  elements.resultSection.classList.add("hidden"); elements.quizSection.classList.add("hidden");
  document.querySelector(".hero").classList.remove("hidden");
  showMessage(""); elements.topicInput.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setLoading(isLoading) { elements.loading.classList.toggle("hidden", !isLoading); elements.generateButton.disabled = isLoading; }
function showMessage(text) { elements.message.textContent = text; }
function escapeHtml(value) { const node = document.createElement("div"); node.textContent = value; return node.innerHTML; }
