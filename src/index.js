const fs = require('fs').promises;
const path = require('path');

class Organizer {
  constructor(dir, opts = {}) {
    this.dir = dir;
    this.tagsFile = opts.tagsFile || '.tags.json';
  }

  // --- Snippet CRUD ---

  async add(title, code) {
    if (!title || !code) throw new Error('Title and code are required');
    await fs.mkdir(this.dir, { recursive: true });
    const lang = this._detectLang(code);
    const snippet = { title, lang, code, created: new Date().toISOString(), updated: new Date().toISOString() };
    const filename = this._filename(title);
    const filePath = path.join(this.dir, filename);
    await fs.writeFile(filePath, JSON.stringify(snippet, null, 2));
    return snippet;
  }

  async get(title) {
    const filePath = path.join(this.dir, this._filename(title));
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  }

  async edit(title, newCode) {
    const snippet = await this.get(title);
    snippet.code = newCode;
    snippet.lang = this._detectLang(newCode);
    snippet.updated = new Date().toISOString();
    const filePath = path.join(this.dir, this._filename(title));
    await fs.writeFile(filePath, JSON.stringify(snippet, null, 2));
    return snippet;
  }

  async delete(title) {
    const filePath = path.join(this.dir, this._filename(title));
    await fs.unlink(filePath);
  }

  async list(lang) {
    await fs.mkdir(this.dir, { recursive: true });
    const files = await fs.readdir(this.dir);
    const snippets = [];
    for (const f of files) {
      if (!f.endsWith('.json') || f.startsWith('.')) continue;
      try {
        const s = JSON.parse(await fs.readFile(path.join(this.dir, f), 'utf-8'));
        if (!lang || s.lang === lang) {
          snippets.push({
            title: s.title,
            lang: s.lang,
            preview: s.code.split('\n')[0].substring(0, 80),
            created: s.created,
            updated: s.updated,
          });
        }
      } catch { /* skip corrupt files */ }
    }
    return snippets.sort((a, b) => a.title.localeCompare(b.title));
  }

  async search(query) {
    const all = await this.list();
    const q = query.toLowerCase();
    return all.filter(s =>
      s.title.toLowerCase().includes(q) ||
      s.lang.toLowerCase().includes(q) ||
      s.preview.toLowerCase().includes(q)
    );
  }

  // --- Tags ---

  async addTag(title, tag) {
    const tags = await this._loadTags();
    if (!tags[title]) tags[title] = [];
    if (!tags[title].includes(tag)) tags[title].push(tag);
    await this._saveTags(tags);
  }

  async removeTag(title, tag) {
    const tags = await this._loadTags();
    if (tags[title]) {
      tags[title] = tags[title].filter(t => t !== tag);
      await this._saveTags(tags);
    }
  }

  async listTags() {
    const tags = await this._loadTags();
    const all = {};
    for (const [title, t] of Object.entries(tags)) {
      t.forEach(tag => { all[tag] = (all[tag] || 0) + 1; });
    }
    return Object.entries(all).sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count }));
  }

  async listByTag(tag) {
    const tags = await this._loadTags();
    const titles = Object.entries(tags)
      .filter(([, ts]) => ts.includes(tag))
      .map(([t]) => t);
    const all = await this.list();
    return all.filter(s => titles.includes(s.title));
  }

  async _loadTags() {
    try {
      return JSON.parse(await fs.readFile(path.join(this.dir, this.tagsFile), 'utf-8'));
    } catch { return {}; }
  }

  async _saveTags(tags) {
    await fs.writeFile(path.join(this.dir, this.tagsFile), JSON.stringify(tags, null, 2));
  }

  // --- Export ---

  async export(format = 'markdown', filter = {}) {
    let snippets = await this.list(filter.lang);
    if (filter.tag) snippets = await this.listByTag(filter.tag);
    if (filter.query) snippets = await this.search(filter.query);

    if (format === 'json') {
      return JSON.stringify(snippets, null, 2);
    }

    if (format === 'markdown') {
      return snippets.map(s =>
        '## ' + s.title + '\n\n' +
        '**Language:** ' + s.lang + ' | **Created:** ' + s.created.split('T')[0] + '\n\n' +
        '```' + s.lang + '\n' + s.preview + '\n```\n'
      ).join('\n');
    }

    throw new Error('Unsupported format: ' + format);
  }

  // --- Stats ---

  async stats() {
    const all = await this.list();
    const byLang = {};
    const byMonth = {};
    all.forEach(s => {
      byLang[s.lang] = (byLang[s.lang] || 0) + 1;
      const month = s.created.substring(0, 7);
      byMonth[month] = (byMonth[month] || 0) + 1;
    });
    const tags = await this.listTags();
    return { total: all.length, byLanguage: byLang, byMonth, tags };
  }

  async deduplicate() {
    const all = await this.list();
    const seen = new Set();
    const dups = [];
    for (const s of all) {
      const key = s.lang + ':' + s.title.toLowerCase();
      if (seen.has(key)) dups.push(s.title);
      else seen.add(key);
    }
    return dups;
  }

  // --- Bulk Import ---

  async importFromFile(filePath) {
    const content = await fs.readFile(filePath, 'utf-8');
    const blocks = content.match(/```(\w+)\n([\s\S]*?)```/g) || [];
    let count = 0;
    for (const block of blocks) {
      const langMatch = block.match(/```(\w+)/);
      const codeMatch = block.match(/```\w+\n([\s\S]*?)```/);
      if (langMatch && codeMatch) {
        const lang = langMatch[1];
        const code = codeMatch[1].trim();
        await this.add((lang === 'text' ? 'import' : lang) + '-' + Date.now() + '-' + (++count), code);
      }
    }
    return count;
  }

  // --- Helpers ---

  _filename(title) {
    return title.replace(/[^a-zA-Z0-9-_]/g, '_').substring(0, 100) + '.json';
  }

  _detectLang(code) {
    if (code.includes('```')) return 'text';
    const patterns = {
      javascript: /\b(const|let|var|function|=>|require|module\.exports|console\.log)\b/,
      typescript: /\b(interface|type\s+\w+|:\s*\w+\[\]|as\s+\w+)\b/,
      python: /\b(def\s+|import\s+\w+|print\(|class\s+\w+.*:)\b/,
      html: /<\/?\w+[^>]*>/,
      css: /\b(color|margin|padding|font-size|background)\s*:/,
      sql: /\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|FROM|WHERE)\b/i,
      bash: /\b(echo|export|chmod|sudo|apt|npm)\b/,
      json: /^\s*[{[]/,
      markdown: /^#+\s/m,
    };
    for (const [lang, pattern] of Object.entries(patterns)) {
      if (pattern.test(code)) return lang;
    }
    return 'text';
  }
}

module.exports = { Organizer };