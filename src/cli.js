#!/usr/bin/env node
const { Organizer } = require('./index');
const path = require('path');
const args = process.argv.slice(2);
const cmd = args[0];
const organizer = new Organizer(path.join(process.cwd(), 'snippets'));
async function main() {
  switch (cmd) {
    case 'add':
      await organizer.add(args[1], args.slice(2).join(' '));
      console.log('Added:', args[1]);
      break;
    case 'list':
      const results = await organizer.list(args[1]);
      results.forEach(s => console.log('[' + s.lang + '] ' + s.title));
      console.log('Total:', results.length);
      break;
    case 'search':
      const found = await organizer.search(args.slice(1).join(' '));
      found.forEach(s => console.log('[' + s.lang + '] ' + s.title));
      break;
    case 'export':
      console.log(await organizer.export(args[1] || 'markdown'));
      break;
    case 'stats':
      const stats = await organizer.stats();
      console.log('Total:', stats.total);
      Object.entries(stats.byLanguage).forEach(([l, c]) => console.log('  ' + l + ': ' + c));
      break;
    default:
      console.log('CodeSnip - Code Snippet Organizer');
      console.log('  codsnip add <title> <code>');
      console.log('  codsnip list [language]');
      console.log('  codsnip search <query>');
      console.log('  codsnip export [format]');
      console.log('  codsnip stats');
  }
}
main().catch(e => console.error(e.message));
