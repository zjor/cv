# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static CV site. `render.js` compiles the Handlebars template `src/template.hbs` with data from `src/data.yaml`, writes `dist/index.html`, and copies `css/` and `images/` into `dist/`. With `--pdf` it also prints the page to `dist/resume.pdf` with Puppeteer. `dist/` is the whole deployed site and is git-ignored.

## Commands

Package manager is pnpm; the version is pinned in `package.json` (`packageManager`). `pnpm-workspace.yaml` allows Puppeteer's postinstall script, which downloads Chrome.

- `pnpm install` — install dependencies.
- `pnpm run render` — render `dist/` once.
- `pnpm run watch` — render, then re-render on changes in `src/`, `css/` or `images/`.
- `pnpm run pdf` — render, then also build `dist/resume.pdf` (A4, 0.5in margins).
- `pnpm run serve` — serve `dist/` at http://localhost:8000.

There are no tests or linters. The check is `pnpm run render`: Handlebars runs in `strict` mode, so a placeholder that is missing in `data.yaml` fails the build. Optional fields therefore need to exist in the data (or the template must not reference them).

## Notes

- `data.yaml` is the source of truth; never delete data from it. Each job in `experience` has `display: full | brief | hidden`. `project()` in `render.js` turns it into `fullJobs`, `briefJobs` and `briefTerm` for the template, and fails the build on an unknown value. Fields the page does not show (`archive`, `technologies`, education `description`) are kept for reuse.
- Achievements are rendered with `{{{ }}}`, so HTML in those YAML strings is output unescaped.
- `resume.html` is a legacy hand-written file from the first commits; the pipeline does not use or deploy it.

## Deploy

`.github/workflows/deploy.yml`: on push and on PRs to `master` it runs `pnpm install --frozen-lockfile` and `pnpm run pdf`, then uploads `dist/`. Only pushes to `master` deploy to GitHub Pages. In CI (`CI` env set) Chrome starts with `--no-sandbox`.
