const SOURCE_DATA = window.TAKKEN_QUESTION_DATA;

if (!SOURCE_DATA) {
  throw new Error("問題データが読み込まれていません。");
}

const OFFICIAL_INDEX = SOURCE_DATA.officialIndex;
const EXAMS = SOURCE_DATA.sources;
const CATEGORIES = SOURCE_DATA.categories;
const QUESTIONS = SOURCE_DATA.questions;

const STORAGE_KEY = "takken-one-answer-progress-v6";
const FILTER_KEY = "takken-one-answer-filters-v6";

const elements = {
  studiedCount: document.querySelector("#studiedCount"),
  accuracyRate: document.querySelector("#accuracyRate"),
  reviewCount: document.querySelector("#reviewCount"),
  examFilter: document.querySelector("#examFilter"),
  categoryFilter: document.querySelector("#categoryFilter"),
  modeFilter: document.querySelector("#modeFilter"),
  shuffleButton: document.querySelector("#shuffleButton"),
  resetButton: document.querySelector("#resetButton"),
  examChip: document.querySelector("#examChip"),
  categoryChip: document.querySelector("#categoryChip"),
  topicChip: document.querySelector("#topicChip"),
  bookmarkButton: document.querySelector("#bookmarkButton"),
  questionCounter: document.querySelector("#questionCounter"),
  questionText: document.querySelector("#questionText"),
  trueButton: document.querySelector("#trueButton"),
  falseButton: document.querySelector("#falseButton"),
  feedback: document.querySelector("#feedback"),
  feedbackResult: document.querySelector("#feedbackResult"),
  feedbackText: document.querySelector("#feedbackText"),
  prevButton: document.querySelector("#prevButton"),
  sourceButton: document.querySelector("#sourceButton"),
  nextButton: document.querySelector("#nextButton"),
  examList: document.querySelector("#examList"),
  reviewList: document.querySelector("#reviewList"),
  reviewLabel: document.querySelector("#reviewLabel"),
};

let progress = loadJson(STORAGE_KEY, {});
let filters = loadJson(FILTER_KEY, {
  exam: "all",
  category: "all",
  mode: "all",
});
let queue = [];
let currentIndex = 0;
let freshReviewAnswers = new Set();

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function saveFilters() {
  localStorage.setItem(FILTER_KEY, JSON.stringify(filters));
}

function getExam(id) {
  return EXAMS.find((exam) => exam.id === id);
}

function getQuestionSource(question) {
  return question.exam || question.source;
}

function getQuestion(id) {
  return QUESTIONS.find((question) => question.id === id);
}

function hasReviewMark(question) {
  const item = progress[question.id];
  return Boolean(item?.review || item?.correct === false);
}

function buildFilters() {
  elements.examFilter.innerHTML = [
    `<option value="all">すべて</option>`,
    ...EXAMS.map(
      (exam) => `<option value="${exam.id}">${exam.label}</option>`,
    ),
  ].join("");
  elements.categoryFilter.innerHTML = [
    `<option value="all">すべて</option>`,
    ...CATEGORIES.map(
      (category) => `<option value="${category}">${category}</option>`,
    ),
  ].join("");

  elements.examFilter.value = filters.exam;
  elements.categoryFilter.value = filters.category;
  elements.modeFilter.value = filters.mode;
}

function filteredQuestions() {
  return QUESTIONS.filter((question) => {
    if (filters.exam !== "all" && getQuestionSource(question) !== filters.exam) return false;
    if (filters.category !== "all" && question.category !== filters.category) {
      return false;
    }
    if (filters.mode === "unanswered" && progress[question.id]?.answered) {
      return false;
    }
    if (filters.mode === "review" && !hasReviewMark(question)) return false;
    return true;
  });
}

function rebuildQueue(keepId) {
  queue = filteredQuestions();
  if (!queue.length) {
    currentIndex = 0;
    render();
    return;
  }
  const keptIndex = keepId ? queue.findIndex((question) => question.id === keepId) : -1;
  currentIndex = keptIndex >= 0 ? keptIndex : Math.min(currentIndex, queue.length - 1);
  render();
}

function renderStats() {
  const entries = Object.values(progress).filter((item) => item.answered);
  const correct = entries.filter((item) => item.correct).length;
  const review = QUESTIONS.filter(hasReviewMark).length;
  elements.studiedCount.textContent = String(entries.length);
  elements.accuracyRate.textContent = entries.length
    ? `${Math.round((correct / entries.length) * 100)}%`
    : "0%";
  elements.reviewCount.textContent = String(review);
  elements.reviewLabel.textContent = `${review}問`;
}

function renderQuestion() {
  const question = queue[currentIndex];
  if (!question) {
    elements.examChip.textContent = "対象なし";
    elements.categoryChip.textContent = "条件変更";
    elements.topicChip.textContent = "0問";
    elements.questionCounter.textContent = "0 / 0";
    elements.questionText.textContent = "この条件に合う問題がありません。";
    elements.feedback.hidden = true;
    elements.trueButton.disabled = true;
    elements.falseButton.disabled = true;
    elements.bookmarkButton.disabled = true;
    return;
  }

  const exam = getExam(getQuestionSource(question));
  const record = progress[question.id];
  elements.examChip.textContent = exam.label;
  elements.categoryChip.textContent = question.category;
  elements.topicChip.textContent = question.topic;
  elements.questionCounter.textContent = `${currentIndex + 1} / ${queue.length}`;
  elements.questionText.textContent = question.statement;

  elements.trueButton.disabled = false;
  elements.falseButton.disabled = false;
  elements.bookmarkButton.disabled = false;
  elements.bookmarkButton.textContent = record?.review ? "★" : "☆";
  elements.bookmarkButton.classList.toggle("active", Boolean(record?.review));

  elements.trueButton.classList.remove("is-correct", "is-wrong");
  elements.falseButton.classList.remove("is-correct", "is-wrong");

  const shouldRevealAnswer =
    record?.answered &&
    (filters.mode !== "review" || freshReviewAnswers.has(question.id));

  if (shouldRevealAnswer) {
    const selectedButton = record.answer ? elements.trueButton : elements.falseButton;
    const otherButton = record.answer ? elements.falseButton : elements.trueButton;
    selectedButton.classList.add(record.correct ? "is-correct" : "is-wrong");
    if (!record.correct) otherButton.classList.add("is-correct");
    renderFeedback(question, record.correct);
  } else {
    elements.feedback.hidden = true;
  }
}

function renderFeedback(question, isCorrect) {
  elements.feedback.hidden = false;
  elements.feedback.classList.toggle("wrong", !isCorrect);
  elements.feedbackResult.textContent = isCorrect ? "正解" : "不正解";
  elements.feedbackText.textContent = question.explanation;
}

function renderExamList() {
  elements.examList.innerHTML = EXAMS.map((exam) => {
    const count = QUESTIONS.filter((question) => getQuestionSource(question) === exam.id).length;
    return `
      <a class="exam-item" href="${exam.source || OFFICIAL_INDEX}" target="_blank" rel="noreferrer">
        <strong>${exam.label}</strong>
        <span>${exam.year} / 演習 ${count}問 / PDF</span>
      </a>
    `;
  }).join("");
}

function renderReviewList() {
  const reviewQuestions = QUESTIONS.filter(hasReviewMark);
  if (!reviewQuestions.length) {
    elements.reviewList.innerHTML = `<p class="empty">間違えた問題や☆を付けた問題がここに入ります。</p>`;
    return;
  }

  elements.reviewList.innerHTML = reviewQuestions
    .slice(0, 8)
    .map((question) => {
      const exam = getExam(getQuestionSource(question));
      return `
        <button class="review-item" type="button" data-question-id="${question.id}">
          <strong>${question.topic}</strong>
          <span>${exam.label} / ${question.category}</span>
        </button>
      `;
    })
    .join("");
}

function render() {
  renderStats();
  renderQuestion();
  renderExamList();
  renderReviewList();
}

function answerQuestion(value) {
  const question = queue[currentIndex];
  if (!question) return;

  const correct = value === question.answer;
  const previous = progress[question.id] ?? {};
  progress[question.id] = {
    ...previous,
    answered: true,
    answer: value,
    correct,
    misses: (previous.misses ?? 0) + (correct ? 0 : 1),
    lastAnsweredAt: new Date().toISOString(),
  };

  if (filters.mode === "review") {
    freshReviewAnswers.add(question.id);
  }

  saveProgress();
  render();
}

function move(step) {
  if (!queue.length) return;
  currentIndex = (currentIndex + step + queue.length) % queue.length;
  render();
}

function shuffleQueue() {
  for (let index = queue.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [queue[index], queue[swapIndex]] = [queue[swapIndex], queue[index]];
  }
  currentIndex = 0;
  render();
}

function updateFilter(key, value) {
  filters = { ...filters, [key]: value };
  if (key === "mode") {
    freshReviewAnswers = new Set();
  }
  saveFilters();
  currentIndex = 0;
  rebuildQueue();
}

function resetProgress() {
  const ok = window.confirm("回答記録と復習マークをリセットしますか？");
  if (!ok) return;
  progress = {};
  saveProgress();
  rebuildQueue();
}

function toggleBookmark() {
  const question = queue[currentIndex];
  if (!question) return;
  const previous = progress[question.id] ?? {};
  progress[question.id] = {
    ...previous,
    review: !previous.review,
  };
  saveProgress();
  render();
}

function openSource() {
  const question = queue[currentIndex];
  const exam = question ? getExam(getQuestionSource(question)) : null;
  window.open(exam?.source || OFFICIAL_INDEX, "_blank", "noreferrer");
}

function jumpToQuestion(id) {
  freshReviewAnswers = new Set();
  filters = { ...filters, mode: "review" };
  elements.modeFilter.value = "review";
  saveFilters();
  rebuildQueue(id);
}

function bindEvents() {
  elements.examFilter.addEventListener("change", (event) =>
    updateFilter("exam", event.target.value),
  );
  elements.categoryFilter.addEventListener("change", (event) =>
    updateFilter("category", event.target.value),
  );
  elements.modeFilter.addEventListener("change", (event) =>
    updateFilter("mode", event.target.value),
  );
  elements.trueButton.addEventListener("click", () => answerQuestion(true));
  elements.falseButton.addEventListener("click", () => answerQuestion(false));
  elements.prevButton.addEventListener("click", () => move(-1));
  elements.nextButton.addEventListener("click", () => move(1));
  elements.shuffleButton.addEventListener("click", shuffleQueue);
  elements.resetButton.addEventListener("click", resetProgress);
  elements.bookmarkButton.addEventListener("click", toggleBookmark);
  elements.sourceButton.addEventListener("click", openSource);
  elements.reviewList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-question-id]");
    if (button) jumpToQuestion(button.dataset.questionId);
  });
}

buildFilters();
bindEvents();
rebuildQueue();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
