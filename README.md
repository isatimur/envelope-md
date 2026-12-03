# envelope-md

[![CI](https://github.com/isatimur/envelope-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/envelope-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/envelope-md)](https://github.com/isatimur/envelope-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/envelope-md/)

Turn an address list into printed envelopes, one per guest.

![Three printed envelopes: calligraphy, kraft and festive](site/og.png)

envelope-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/envelope-md/

## What it does

- Prints one page per recipient at true size: DL, C5, C6, US #10, A7 and A2.
- Places the return address, the optional stamp box and the recipient block where post offices expect them.
- Reads a list from JSON or a CSV file.
- Orders address lines for the UK, US, Germany, France and Japan.
- Makes address-label sheets (3×7 on A4, 3×10 on Letter and more) and an RSVP tracker from the same list.
- Ships five themes, each with its own type and decoration.
- Escapes all user text. Arabic, Hebrew, CJK and Cyrillic names work.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/envelope-md
/plugin install envelope-md@envelope-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/envelope-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/envelope-md render guests.json --out envelopes.html
```

## Ask your agent

> Print envelopes for my wedding guest list. Calligraphy, A7, my address top left.

The skill will:

1. Ask for what it does not have yet.
2. Write a small JSON file next to your list, and point it at your CSV.
3. Validate it and tell you about odd postcodes.
4. Show your first envelope in three themes, so you can pick one.
5. Render the pages, and the labels or the tracker if you want them.

The skill never invents names or addresses.

## Themes

| | |
| --- | --- |
| ![Calligraphy](site/shots/calligraphy.jpg) **calligraphy**: script name, gold frame | ![Minimal](site/shots/minimal.jpg) **minimal**: clean sans, one blue rule |
| ![Festive](site/shots/festive.jpg) **festive**: candy stripes and holly | ![Kraft](site/shots/kraft.jpg) **kraft**: typewriter on brown paper |
| ![Corporate](site/shots/corporate.jpg) **corporate**: navy monogram, teal rule | |

More in [skills/envelope-md/references/themes.md](skills/envelope-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/envelope-md.mjs <command>`.

```text
envelope-md validate <guests.json>
envelope-md render   <guests.json> [--theme <id>] [--size dl|c5|c6|us10|a7|a2] [--ink-only] [--out envelopes.html]
envelope-md labels   <guests.json> [--sheet a4-3x7|a4-2x8|letter-3x10|letter-2x5] [--skip <n>] [--out labels.html]
envelope-md tracker  <guests.json> [--paper a4|letter] [--out tracker.html]
envelope-md preview  <guests.json> [--themes a,b,c] [--recipient <n>] [--out previews.html]
envelope-md pdf      <file.html> [--out file.pdf]    # only when Playwright is installed
envelope-md themes | sizes
```

The input format is in [skills/envelope-md/references/schema.md](skills/envelope-md/references/schema.md) and [schema/envelope-md.schema.json](schema/envelope-md.schema.json). The five guest lists in [examples/](examples/) are fictional, on example streets.

## Address order

The engine orders the lines for five countries and warns about odd postcodes. It does not look addresses up. It has no vertical Japanese and no CEDEX. See [skills/envelope-md/references/countries.md](skills/envelope-md/references/countries.md) for the rules and the limits.

## Develop

```bash
npm test             # engine, CSV, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x size prints on the right pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
