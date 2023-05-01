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
    default:
      console.log('CodeSnip - Code Snippet Organizer');
      console.log('  codsnip add <title> <code>');
      console.log('  codsnip list [language]');
      console.log('  codsnip search <query>');
  }
}
main().catch(e => console.error(e.message));
