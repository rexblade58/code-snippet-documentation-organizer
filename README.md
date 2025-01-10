# CodeSnip

CLI tool to organize, search, tag, and export code snippets.

## Quick Start

```bash
git clone https://github.com/rexblade58/code-snippet-documentation-organizer.git
cd code-snippet-documentation-organizer
npm install
npm start
```

## Usage

```bash
codsnip add "hello world" "console.log('hello')"
codsnip list javascript
codsnip search "hello"
codsnip export markdown
codsnip stats
```

## Features

- Add and organize snippets by language
- Full-text search across titles and code previews
- Tag-based categorization and filtering
- Export to Markdown and JSON formats
- Language usage statistics
- JSON file-based persistence

## Structure

```
src/
  cli.js     command-line interface
  index.js   Organizer class with storage, search, tags, and export
snippets/    stored snippet JSON files
package.json
```

## License

MIT (c) 2022-2025 Menard Rosal
