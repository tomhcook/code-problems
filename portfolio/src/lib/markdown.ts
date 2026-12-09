import { Marked } from "marked";
import hljs from "highlight.js";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Shared markdown renderer: code fences become cards with a language label and a copy button.
const marked = new Marked({
  renderer: {
    code({ text, lang }) {
      const requested = (lang || "").split(/\s+/)[0].toLowerCase();
      const language = requested && hljs.getLanguage(requested) ? requested : undefined;
      const value = language ? hljs.highlight(text, { language }).value : escapeHtml(text);
      const label = requested || "text";
      return `<div class="code-block"><div class="code-block-header"><span class="code-block-lang">${escapeHtml(label)}</span><button type="button" class="code-copy-btn" data-copy-code>Copy</button></div><pre><code class="hljs language-${language ?? "text"}">${value}</code></pre></div>`;
    },
  },
});

export function renderMarkdown(source: string): string {
  return marked.parse(source) as string;
}
