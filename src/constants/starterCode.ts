import { CodeBundle } from '../types/editor';

export const STARTER_CODE: CodeBundle = {
  html: `<main class="card">
  <p class="eyebrow">CodeStudio Starter</p>
  <h1 class="title">Build on the web, instantly.</h1>
  <p id="status-text" class="description">
    Edit the HTML, CSS, or JavaScript panels to see your changes rendered live in the preview.
  </p>
  <div class="actions">
    <button id="interact-btn" class="primary-btn" type="button">
      Click to Interact
    </button>
    <span id="click-counter" class="counter">0 clicks</span>
  </div>
</main>`,

  css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
  color: #f8fafc;
}

.card {
  width: 100%;
  max-width: 480px;
  padding: 2.25rem;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.45);
}

.eyebrow {
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #38bdf8;
  margin-bottom: 0.625rem;
}

.title {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 0.875rem;
  color: #ffffff;
}

.description {
  font-size: 0.95rem;
  line-height: 1.65;
  color: #cbd5e1;
  margin-bottom: 1.75rem;
  transition: color 0.2s ease;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.primary-btn {
  padding: 0.75rem 1.35rem;
  border: none;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  cursor: pointer;
  transition: transform 0.15s ease, filter 0.15s ease;
}

.primary-btn:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.primary-btn:active {
  transform: translateY(0);
}

.counter {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: #94a3b8;
}`,

  js: `const button = document.getElementById("interact-btn");
const paragraph = document.getElementById("status-text");
const counter = document.getElementById("click-counter");

const messages = [
  "JavaScript is running! Try modifying the styles or adding new elements.",
  "Every edit updates this sandboxed preview automatically.",
  "Use Format to tidy your code, or Download to export separate HTML, CSS, and JS files."
];

let clicks = 0;

button.addEventListener("click", () => {
  clicks += 1;
  const nextMessage = messages[(clicks - 1) % messages.length];

  paragraph.textContent = nextMessage;
  paragraph.style.color = "#7dd3fc";
  counter.textContent = clicks === 1 ? "1 click" : \`\${clicks} clicks\`;

  console.log(\`Button clicked (\${clicks}x)\`);
});`,
};
