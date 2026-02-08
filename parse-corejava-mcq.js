const fs = require("fs");

const inputFile = "COREJAVA-MCQ1.txt";
const outputFile = "corejava-mcq.json";

const raw = fs.readFileSync(inputFile, "utf8");

// Normalize line endings
const text = raw.replace(/\r\n/g, "\n");

// Split into lines
const lines = text.split("\n");

// Helper: detect topic headings (very simple)
function detectTopic(line) {
  // Examples from file: "🟢 Java Basics & History (1–20)"
  const m = line.match(/🟢\s*(.+?)\s*\(/);
  return m ? m[1].trim() : null;
}

let currentTopic = "General";
let id = 1;
const questions = [];

let i = 0;
while (i < lines.length) {
  const line = lines[i].trim();

  // Update topic when emoji heading appears
  const t = detectTopic(line);
  if (t) {
    currentTopic = t;
    i++;
    continue;
  }

  // Pattern 1: "1. Question text"
  const qMatch = line.match(/^(\d+)\.\s*(.+)/);
  if (qMatch) {
    let questionText = qMatch[2].trim();
    const opts = [];
    let answerLetter = null;
    let answerText = null;

    i++;

    // Collect options A./B./C./D. until we see "Ans:" or blank between blocks
    while (i < lines.length) {
      const l = lines[i].trim();

      // Answer line: "Ans: C"
      const ansMatch = l.match(/^Ans:\s*([A-D])\s*$/i);
      if (ansMatch) {
        answerLetter = ansMatch[1].toUpperCase();
        i++;
        break;
      }

      // Option lines: "A. text"
      const optMatch = l.match(/^([A-D])\.\s*(.+)/);
      if (optMatch) {
        const letter = optMatch[1].toUpperCase();
        const textOpt = optMatch[2].trim();
        const idx = letter.charCodeAt(0) - "A".charCodeAt(0);
        opts[idx] = textOpt;
        i++;
        continue;
      }

      // Empty or unrelated lines: skip
      i++;
    }

    if (answerLetter && opts.length > 0) {
      const idx = answerLetter.charCodeAt(0) - "A".charCodeAt(0);
      answerText = opts[idx];

      questions.push({
        id: id++,
        topic: currentTopic,
        question: questionText,
        options: opts,
        answer: answerText
      });
    }

    continue;
  }

  // Pattern 2: “Question” with A) B) style, answer marked with ✅ C etc.
  // Example in file under headings like "Java Basics & History (1–20)"
  if (line.length > 0 && !line.startsWith("Ans:") && !line.match(/✅/)) {
    // Try to treat as question without number:
    const maybeQuestion = line;
    const opts = [];
    let answerText2 = null;

    // Look ahead a bit
    let j = i + 1;
    const optRegex = /^[A-D]\)\s*(.+)/;
    while (j < lines.length) {
      const ll = lines[j].trim();

      // Stop if new question / heading / blank section
      if (ll === "" || detectTopic(ll) || ll.match(/^\d+\./)) break;

      const o = ll.match(optRegex);
      if (o) {
        opts.push(o[1].trim());
      }

      // Line with check mark: "✅ C"
      const correct = ll.match(/^✅\s*([A-D])/);
      if (correct && opts.length >= 1) {
        const letter = correct[1].toUpperCase();
        const idx = letter.charCodeAt(0) - "A".charCodeAt(0);
        if (opts[idx]) {
          answerText2 = opts[idx];
        }
      }

      j++;
    }

    if (opts.length >= 2 && answerText2) {
      questions.push({
        id: id++,
        topic: currentTopic,
        question: maybeQuestion,
        options: opts,
        answer: answerText2
      });
      i = j;
      continue;
    }
  }

  i++;
}

// Write JSON
fs.writeFileSync(outputFile, JSON.stringify(questions, null, 2), "utf8");
console.log(`Generated ${questions.length} questions into ${outputFile}`);
