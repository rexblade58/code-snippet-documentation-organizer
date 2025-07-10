const fs = require('fs').promises;
const path = require('path');
class Organizer {
  constructor(dir, opts = {}) { this.dir = dir; this.tagsFile = opts.tagsFile || '.tags.json'; }
  async addTag(title, tag) {
    const tags = await this._loadTags();
    if (!tags[title]) tags[title] = [];
    if (!tags[title].includes(tag)) tags[title].push(tag);
    await fs.writeFile(path.join(this.dir, this.tagsFile), JSON.stringify(tags, null, 2));
  }
  async _loadTags() {
    try { return JSON.parse(await fs.readFile(path.join(this.dir, this.tagsFile), 'utf-8')); } catch { return {}; }
  }
  async listByTag(tag) {
    const tags = await this._loadTags();
    const titles = Object.entries(tags).filter(([,ts]) => ts.includes(tag)).map(([t]) => t);
    const all = await this.list();
    return all.filter(s => titles.includes(s.title));
  }

class Organizer {
  constructor(dir) { this.dir = dir; }
  async add(title, code) {
    await fs.mkdir(this.dir, { recursive: true });
    const lang = (code.match(/`(\w+)/)?.[1]) || 'text';
    const snippet = { title, lang, code, created: new Date().toISOString() };
    const file = path.join(this.dir, title.replace(/[^a-zA-Z0-9]/g,'_') + '.json');
    await fs.writeFile(file, JSON.stringify(snippet, null, 2));
  }
  async list(lang) {
    await fs.mkdir(this.dir, { recursive: true });
    const files = await fs.readdir(this.dir);
    const snippets = [];
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      const s = JSON.parse(await fs.readFile(path.join(this.dir, f), 'utf-8'));
      if (!lang || s.lang === lang) snippets.push({ title: s.title, lang: s.lang, preview: s.code.split('\n')[0] });
    }
    return snippets;
  }
  async search(query) {
    const all = await this.list();
    const q = query.toLowerCase();
    return all.filter(s => s.title.toLowerCase().includes(q) || s.lang.toLowerCase().includes(q));
  }
}
  async export(format = 'markdown') {
    const all = await this.list();
    if (format === 'markdown') {
      return all.map(s => '## ' + s.title + '\n\n' + '`' + s.lang + '\n' + s.preview + '\n' + '`' + '\n').join('\n');
    }
    return JSON.stringify(all, null, 2);
  }
  async stats() {
    const all = await this.list();
    const byLang = {};
    all.forEach(s => { byLang[s.lang] = (byLang[s.lang] || 0) + 1; });
    return { total: all.length, byLanguage: byLang };
  }

module.exports = { Organizer };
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
  async importFromFile(filePath) {
    const content = await fs.readFile(filePath, 'utf-8');
    const blocks = content.match(/`(\w+)\n([\s\S]*?)`/g) || [];
    for (const block of blocks) {
      const lang = block.match(/`(\w+)/)[1];
      const code = block.match(/`\w+\n([\s\S]*?)`/)[1];
      await this.add('import-' + Date.now() + '-' + lang, code);
    }
    return blocks.length;
  }
