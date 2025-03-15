#!/usr/bin/env node

const { Organizer } = require('./index');
const path = require('path');
const fs = require('fs');

function printHelp() {
  console.log('CodeSnip - Code Snippet Organizer');
  console.log('');
  console.log('Usage: codsnip <command> [options]');
  console.log('');
  console.log('Commands:');
  console.log('  add <title> <code>       Add a new snippet');
  console.log('  get <title>               View a snippet');
  console.log('  edit <title> <new-code>   Edit a snippet');
  console.log('  delete <title>            Delete a snippet');
  console.log('  list [language]           List all snippets');
  console.log('  search <query>            Search snippets');
  console.log('  tag <title> <tag>         Add a tag');
  console.log('  untag <title> <tag>       Remove a tag');
  console.log('  tags                      List all tags');
  console.log('  filter <tag>              Filter by tag');
  console.log('  export [format]           Export snippets (markdown, json)');
  console.log('  import <file>             Import snippets from markdown');
  console.log('  stats                     Show statistics');
  console.log('  dedupe                    Find duplicate snippets');
}

function printSnippet(s) {
  console.log('\n' + '='.repeat(60));
  console.log('  Title:    ' + s.title);
  console.log('  Language: ' + s.lang);
  console.log('  Created:  ' + (s.created || '').split('T')[0]);
  if (s.updated) console.log('  Updated:  ' + s.updated.split('T')[0]);
  console.log('='.repeat(60));
  console.log(s.code || s.preview);
  console.log('='.repeat(60) + '\n');
}

async function main() {
  const configDir = process.env.CODSNIP_DIR || path.join(process.cwd(), 'snippets');
  const organizer = new Organizer(configDir);
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  try {
    switch (cmd) {
      case 'add': {
        const title = args[1];
        const code = args.slice(2).join(' ');
        if (!title || !code) { console.error('Usage: codsnip add <title> <code>'); process.exit(1); }
        const s = await organizer.add(title, code);
        console.log('Added: [' + s.lang + '] ' + s.title);
        break;
      }

      case 'get': {
        const s = await organizer.get(args[1]);
        printSnippet(s);
        break;
      }

      case 'edit': {
        const title = args[1];
        const code = args.slice(2).join(' ');
        if (!title || !code) { console.error('Usage: codsnip edit <title> <new-code>'); process.exit(1); }
        await organizer.edit(title, code);
        console.log('Updated: ' + title);
        break;
      }

      case 'delete':
      case 'rm': {
        if (!args[1]) { console.error('Usage: codsnip delete <title>'); process.exit(1); }
        await organizer.delete(args[1]);
        console.log('Deleted: ' + args[1]);
        break;
      }

      case 'list':
      case 'ls': {
        const results = await organizer.list(args[1]);
        if (results.length === 0) { console.log('No snippets found.'); break; }
        results.forEach(s => console.log('[' + s.lang + '] ' + s.title + '  (' + s.created.split('T')[0] + ')'));
        console.log('\nTotal: ' + results.length);
        break;
      }

      case 'search': {
        const query = args.slice(1).join(' ');
        if (!query) { console.error('Usage: codsnip search <query>'); process.exit(1); }
        const found = await organizer.search(query);
        if (found.length === 0) { console.log('No results for: ' + query); break; }
        found.forEach(s => console.log('[' + s.lang + '] ' + s.title));
        console.log('\nFound: ' + found.length);
        break;
      }

      case 'tag': {
        if (!args[1] || !args[2]) { console.error('Usage: codsnip tag <title> <tag>'); process.exit(1); }
        await organizer.addTag(args[1], args[2]);
        console.log('Tagged ' + args[1] + ' with ' + args[2]);
        break;
      }

      case 'untag': {
        if (!args[1] || !args[2]) { console.error('Usage: codsnip untag <title> <tag>'); process.exit(1); }
        await organizer.removeTag(args[1], args[2]);
        console.log('Removed tag ' + args[2] + ' from ' + args[1]);
        break;
      }

      case 'tags': {
        const tags = await organizer.listTags();
        if (tags.length === 0) { console.log('No tags found.'); break; }
        tags.forEach(t => console.log('  ' + t.tag + ' (' + t.count + ')'));
        break;
      }

      case 'filter': {
        if (!args[1]) { console.error('Usage: codsnip filter <tag>'); process.exit(1); }
        const filtered = await organizer.listByTag(args[1]);
        filtered.forEach(s => console.log('[' + s.lang + '] ' + s.title));
        console.log('\nTagged with ' + args[1] + ': ' + filtered.length);
        break;
      }

      case 'export': {
        const output = await organizer.export(args[1] || 'markdown');
        console.log(output);
        break;
      }

      case 'import': {
        if (!args[1]) { console.error('Usage: codsnip import <file>'); process.exit(1); }
        const filePath = path.resolve(args[1]);
        if (!fs.existsSync(filePath)) { console.error('File not found: ' + filePath); process.exit(1); }
        const count = await organizer.importFromFile(filePath);
        console.log('Imported ' + count + ' snippets from ' + args[1]);
        break;
      }

      case 'stats': {
        const s = await organizer.stats();
        console.log('Total snippets: ' + s.total);
        console.log('\nBy Language:');
        Object.entries(s.byLanguage).sort((a, b) => b[1] - a[1]).forEach(([l, c]) => console.log('  ' + l + ': ' + c));
        if (s.tags.length > 0) {
          console.log('\nTop Tags:');
          s.tags.slice(0, 10).forEach(t => console.log('  ' + t.tag + ': ' + t.count));
        }
        console.log('\nBy Month:');
        Object.entries(s.byMonth).sort().forEach(([m, c]) => console.log('  ' + m + ': ' + c));
        break;
      }

      case 'dedupe': {
        const dups = await organizer.deduplicate();
        if (dups.length === 0) { console.log('No duplicates found.'); break; }
        console.log('Duplicate snippets:');
        dups.forEach(d => console.log('  - ' + d));
        break;
      }

      default:
        console.error('Unknown command: ' + cmd);
        printHelp();
        process.exit(1);
    }
  } catch (e) {
    if (e.code === 'ENOENT') {
      console.error('Snippet not found: ' + args[1]);
    } else {
      console.error('Error: ' + e.message);
    }
    process.exit(1);
  }
}

main();