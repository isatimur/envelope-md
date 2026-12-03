# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `envelope-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `labels`, `tracker`, `preview`, `pdf`, `themes` and `sizes`.
- One envelope page per recipient at true size: DL, C5, C6, US #10, A7 and A2. Return address, stamp box and recipient block placed by postal convention.
- Mail merge from a recipients list or a CSV file (RFC 4180 parser).
- Address line order for the UK, US, Germany, France and Japan, with a generic order for other countries.
- Address-label sheets (3×7 and 2×8 on A4, 3×10 and 2×5 on Letter) and an RSVP tracker.
- Five themes: `calligraphy`, `minimal`, `festive`, `kraft` and `corporate`.
- Right-to-left and non-Latin names work. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/envelope-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/envelope-md/releases/tag/v0.1.0
