const { Organizer } = require('../src/index');
const path = require('path');
const fs = require('fs').promises;

const TEST_DIR = path.join(__dirname, '..', 'test-snippets');
let passed = 0;
let failed = 0;

function assert(condition, name) {
  if (condition) { passed++; console.log('  PASS: ' + name); }
  else { failed++; console.error('  FAIL: ' + name); }
}

async function run() {
  console.log('CodeSnip Tests\n');
  const org = new Organizer(TEST_DIR);

  try { await fs.rm(TEST_DIR, { recursive: true, force: true }); } catch {}

  const s = await org.add('Hello World', "console.log('hello');");
  assert(s.title === 'Hello World', 'add returns snippet with title');
  assert(s.lang === 'javascript', 'add detects JavaScript language');
  assert(s.code.includes('console.log'), 'add stores code');

  const py = await org.add('Python Script', "def greet(name):\n    print(f'Hello {name}')");
  assert(py.lang === 'python', 'detects Python language');

  const got = await org.get('Hello World');
  assert(got.title === 'Hello World', 'get retrieves snippet');

  const edited = await org.edit('Hello World', "console.log('updated');");
  assert(edited.code.includes('updated'), 'edit updates code');

  const list = await org.list();
  assert(list.length >= 2, 'list returns all snippets');

  const pyList = await org.list('python');
  assert(pyList.length === 1, 'list filters by language');
  assert(pyList[0].lang === 'python', 'filtered results have correct language');

  const found = await org.search('hello');
  assert(found.length >= 1, 'search finds results');

  await org.addTag('Hello World', 'javascript');
  await org.addTag('Hello World', 'beginner');
  const tags = await org.listTags();
  assert(tags.length >= 2, 'lists tags with counts');

  const filtered = await org.listByTag('beginner');
  assert(filtered.length === 1, 'filters by tag');
  assert(filtered[0].title === 'Hello World', 'filtered result matches');

  const stats = await org.stats();
  assert(stats.total >= 2, 'stats returns total count');
  assert(Object.keys(stats.byLanguage).length >= 2, 'stats groups by language');

  const md = await org.export('markdown');
  assert(md.includes('## Hello World'), 'markdown export includes title');
  assert(md.includes('Language'), 'markdown export includes metadata');

  const json = await org.export('json');
  assert(json.includes('Hello World'), 'json export includes title');

  await org.delete('Hello World');
  try { await org.get('Hello World'); assert(false, 'delete removes snippet'); }
  catch { assert(true, 'delete removes snippet'); }

  const dups = await org.deduplicate();
  assert(dups.length === 0, 'deduplicate finds no duplicates');

  assert(org._detectLang('# Hello World') === 'markdown', 'detects markdown');
  assert(org._detectLang('SELECT * FROM users') === 'sql', 'detects SQL');
  assert(org._detectLang('<div>Hello</div>') === 'html', 'detects HTML');

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(1); });
