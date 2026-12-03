import { readFile } from 'node:fs/promises';
import { Marked, Renderer } from 'marked';
import { esc } from '../app/ui.mjs';

export const masterManualName = 'JLU_RPG_Manual_Mestre.md';
export const masterManualSource = new URL('../docs/' + masterManualName, import.meta.url);
export const masterManualModule = '/app/master-manual.generated.mjs';

const plain = (source) => source.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').trim();
const slug = (title) => plain(title).toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');

export function compileManual(markdown) {
  const markdownParser = new Marked({ gfm: true });
  const tokens = markdownParser.lexer(markdown);
  const headings = new Map();
  const sections = [];
  const records = [];
  const ids = new Set();
  let currentEntry = '';

  markdownParser.use({ renderer: {
    heading(token) {
      const id = token.anchor;
      const tag = 'h' + token.depth;
      return '<' + tag + ' id="' + esc(id) + '">' + this.parser.parseInline(token.tokens) + '</' + tag + '>\n';
    },
    table(token) {
      return '<div class="guide-table" role="region" aria-label="' + esc(token.sectionTitle) + '" tabindex="0">' +
        Renderer.prototype.table.call(this, token) + '</div>\n';
    },
    html(token) { return esc(token.raw); },
  } });

  for (const token of tokens) {
    if (token.type === 'heading') {
      for (const depth of [...headings.keys()]) {
        if (depth >= token.depth) headings.delete(depth);
      }
      const title = plain(token.text);
      const base = slug(title);
      let id = base;
      for (let i = 1; ids.has(id); i++) id = base + '-' + i;
      ids.add(id);
      token.anchor = id;
      headings.set(token.depth, { title, id });
      currentEntry = '';
      if (token.depth >= 2) sections.push({ id, title, depth: token.depth });
      continue;
    }
    if (token.type === 'space' || headings.size < 2) continue;
    const section = [...headings.values()].at(-1);
    const add = (title, body) => records.push({ title, id: section.id, body: plain(body) });
    if (token.type === 'table') {
      token.sectionTitle = section.title;
      for (const row of token.rows) {
        const titleIndex = token.header[0].text === 'd20' ? 1 : 0;
        const remaining = row.flatMap((cell, index) => index === titleIndex ? [] : [token.header[index].text + ' · ' + cell.text]);
        add(plain(row[titleIndex].text), remaining.join(' | '));
      }
    } else if (token.type === 'list') {
      const body = token.items.map((item) => item.text).join('\n');
      add(currentEntry || section.title, body);
    } else if (token.type === 'paragraph') {
      const lead = token.text.match(/^\*\*([^*]+)\*\*/)?.[1];
      currentEntry = lead && token.text.includes(' · p. ') ? plain(lead) : '';
      add(lead ? plain(lead) : section.title, token.text);
    }
  }
  // The page supplies its own h1 above the compiled guide.
  const html = markdownParser.parser(tokens.filter((token) => token.type !== 'heading' || token.depth !== 1));
  return { html, sections, records };
}

export async function masterManualJavaScript() {
  const markdown = await readFile(masterManualSource, 'utf8');
  return 'export const masterManual = ' + JSON.stringify(compileManual(markdown)) + ';\n';
}
