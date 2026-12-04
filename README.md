# CV

Static CV generated from the YAML data file and a Handlebars template.

## How to update

- `pnpm install`
- Edit `src/data.yaml` (content) or `src/template.hbs` (markup); styles are in `css/`.
- `pnpm run watch` re-renders `dist/` on every change; `pnpm run serve` serves it at http://localhost:8000.
- `pnpm run pdf` also renders `dist/resume.pdf`.
- Push to `master`: GitHub Actions builds the site and PDF and deploys `dist/` to GitHub Pages. Pull requests are only built, not deployed.
