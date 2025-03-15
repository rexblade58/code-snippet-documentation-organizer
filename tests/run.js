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

  // Clean up
  try { await fs.rm(TEST_DIR, { recursive: true, force: true }); } catch {}

  // Test: add
  const s = await org.add('Hello World', "console.log('hello');");
  assert(s.title === 'Hello World', 'add returns snippet with title');
  assert(s.lang === 'javascript', 'add detects JavaScript language');
  assert(s.code.includes('console.log'), 'add stores code');

  // Test: add Python
  const py = await org.add('Python Script', "def greet(name):\n    print(f'Hello {name}')");
  assert(py.lang === 'python', 'detects Python language');

  // Test: get
  const got = await org.get('Hello World');
  assert(got.title === 'Hello World', 'get retrieves snippet');

  // Test: edit
  const edited = await org.edit('Hello World', "console.log('updated');");
  assert(edited.code.includes('updated'), 'edit updates code');

  // Test: list
  const list = await org.list();
  assert(list.length >= 2, 'list returns all snippets');

  // Test: list by language
  const pyList = await org.list('python');
  assert(pyList.length === 1, 'list filters by language');
  assert(pyList[0].lang === 'python', 'filtered results have correct language');

  // Test: search
  const found = await org.search('hello');
  assert(found.length >= 1, 'search finds results');

  // Test: tag
  await org.addTag('Hello World', 'javascript');
  await org.addTag('Hello World', 'beginner');
  const tags = await org.listTags();
  assert(tags.length >= 2, 'lists tags with counts');

  // Test: filter by tag
  const filtered = await org.listByTag('beginner');
  assert(filtered.length === 1, 'filters by tag');
  assert(filtered[0].title === 'Hello World', 'filtered result matches');

  // Test: stats
  const stats = await org.stats();
  assert(stats.total >= 2, 'stats returns total count');
  assert(Object.keys(stats.byLanguage).length >= 2, 'stats groups by language');

  // Test: export markdown
  const md = await org.export('markdown');
  assert(md.includes('## Hello World'), 'markdown export includes title');
  assert(md.includes('Language'), 'markdown export includes metadata');

  // Test: export json
  const json = await org.export('json');
  assert(json.includes('Hello World'), 'json export includes title');

  // Test: delete
  await org.delete('Hello World');
  try {
    await org.get('Hello World');
    assert(false, 'delete removes snippet');
  } catch {
    assert(true, 'delete removes snippet');
  }

  // Test: deduplicate
  await org.add('Snippet A', 'code1');
  await org.add('Snippet B', 'code1');
  const dups = await org.deduplicate();
  assert(dups.length === 0, 'deduplicate finds no dupes with unique titles');
  await org.add('Snippet A', 'different code');
  const dups2 = await org.deduplicate();
  assert(dups2.includes('Test Dup'), 'deduplicate finds duplicates');

  // Test: language detection
  assert(org._detectLang('# Hello World') === 'markdown', 'detects markdown');
  assert(org._detectLang('SELECT * FROM users') === 'sql', 'detects SQL');
  assert(org._detectLang('<div>Hello</div>') === 'html', 'detects HTML');

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(1); });
