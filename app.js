const conversation = document.querySelector("#conversation");
const form = document.querySelector("#chat-form");
const questionInput = document.querySelector("#question");
const resourceStatus = document.querySelector("#resource-status");

const stopWords = new Set([
  "a", "about", "after", "am", "an", "and", "are", "as", "at", "be", "can",
  "do", "does", "for", "from", "get", "how", "i", "in", "is", "it", "me",
  "my", "of", "on", "or", "say", "the", "this", "to", "what", "when", "where",
  "which", "who", "why", "with", "would",
  "axo",
]);

let answerEntries = [];

function tokenize(value) {
  return (value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .map((word) => {
      if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
      if (word.endsWith("s") && word.length > 3 && !word.endsWith("ss")) return word.slice(0, -1);
      return word;
    })
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function scoreEntry(entry, terms) {
  const entryTerms = tokenize(entry.keywords.join(" "));
  const counts = countTerms(entry.keywords.join(" "));
  let score = 0;
  let matchedTerms = 0;

  for (const term of terms) {
    const occurrences = counts.get(term) ?? 0;
    if (occurrences > 0) {
      matchedTerms += 1;
      score += Math.min(occurrences, 4);
    }
  }

  if (containsOrderedPhrase(entryTerms, terms)) score += 8;
  return { entry, score, matchedTerms };
}

function containsOrderedPhrase(words, terms) {
  let matched = 0;
  for (const word of words) {
    if (word === terms[matched]) {
      matched += 1;
      if (matched === terms.length) return true;
    } else {
      matched = word === terms[0] ? 1 : 0;
    }
  }
  return false;
}

function countTerms(text) {
  const counts = new Map();
  for (const term of tokenize(text)) {
    counts.set(term, (counts.get(term) ?? 0) + 1);
  }
  return counts;
}

function findAnswers(question) {
  const terms = [...new Set(tokenize(question))];
  if (terms.length === 0) return [];
  const minimumMatches = Math.min(2, terms.length);

  const ranked = answerEntries
    .map((entry) => scoreEntry(entry, terms))
    .filter((result) => result.matchedTerms >= minimumMatches)
    .sort((left, right) => right.score - left.score);
  if (ranked.length === 0) return [];

  const minimumScore = ranked[0].score * 0.75;
  return ranked.filter((result) => result.score >= minimumScore).slice(0, 3);
}

function makeMessage(text, type, citations = []) {
  const article = document.createElement("article");
  article.className = `message ${type}-message`;

  if (type === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = "Δ";
    article.append(avatar);
  }

  const content = document.createElement("div");
  content.className = "message-content";
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  content.append(paragraph);

  for (const citation of citations) {
    const label = document.createElement("span");
    label.className = "citation";
    label.textContent = `${citation.document}, p. ${citation.page}`;
    content.append(label);
  }

  article.append(content);
  conversation.append(article);
  conversation.scrollTop = conversation.scrollHeight;
}

function formatAnswer(results) {
  if (results.length === 0) {
    return "I don’t have a reliable answer for that from the resources I have. For Delta-specific details or guidance that isn’t covered here, please ask your new member educator or a chapter officer.";
  }

  const answers = results.map(({ entry }) => entry.answer);
  const citations = results.map(({ entry }) => ({
    document: entry.document,
    page: entry.page,
  }));
  const answer = `${answers.join("\n\n")}\n\nThese resources may describe general AXO guidance rather than Delta Chapter practice.`;

  return { answer, citations };
}

function ask(question) {
  const cleanedQuestion = question.trim();
  if (!cleanedQuestion) return;

  makeMessage(cleanedQuestion, "user");
  const result = formatAnswer(findAnswers(cleanedQuestion));
  if (typeof result === "string") {
    makeMessage(result, "assistant");
  } else {
    makeMessage(result.answer, "assistant", result.citations);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  ask(questionInput.value);
  questionInput.value = "";
  questionInput.style.height = "auto";
  questionInput.focus();
});

questionInput.addEventListener("input", () => {
  questionInput.style.height = "auto";
  questionInput.style.height = `${Math.min(questionInput.scrollHeight, 110)}px`;
});

questionInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

for (const suggestion of document.querySelectorAll(".suggestion")) {
  suggestion.addEventListener("click", () => ask(suggestion.textContent));
}

fetch("./faq.json")
  .then((response) => {
    if (!response.ok) throw new Error(`Resource index returned ${response.status}`);
    return response.json();
  })
  .then((knowledge) => {
    answerEntries = knowledge.answers;
    const sourceCount = new Set(answerEntries.map((entry) => entry.document)).size;
    const incompleteCount = knowledge.incompleteDocuments.length;
    const omittedCount = knowledge.excludedDocuments.length;
    const notes = [];
    if (incompleteCount > 0) notes.push(`${incompleteCount} PDF(s) not fully searchable`);
    if (omittedCount > 0) notes.push(`${omittedCount} unrelated PDF(s) omitted`);

    resourceStatus.textContent = `${answerEntries.length} guided topics from ${sourceCount} resources${notes.length ? ` · ${notes.join(" · ")}` : ""}`;
    if (answerEntries.length === 0) {
      resourceStatus.textContent = "No guided topics are available.";
      resourceStatus.classList.add("error");
    }
  })
  .catch((error) => {
    console.error("Could not load the resource index:", error);
    resourceStatus.textContent = "Could not load the local resource index. Try refreshing the page.";
    resourceStatus.classList.add("error");
  });
