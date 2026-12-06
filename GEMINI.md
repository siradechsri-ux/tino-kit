# Tino Kit — Project Rules & Thai Localization Policy

## 1. Mandatory Thai + English Localization (แปลภาษาไทยทุกครั้งที่เพิ่มฟีเจอร์)

**Every time any new feature, hub, tool, modal, roadmap entry, setting, or UI component is added or updated, you MUST provide complete, natural Thai (`th`) translations alongside English (`en`).**

- **Default language is Thai (`th`)**, toggleable to English (`en`) via `useLanguage()` (`src/hooks/useLanguage.ts`).
- **Tool Registries (`src/data/*Tools.ts`, `src/data/hubs.ts`, `src/data/upcomingCatalog.ts`)**:
  - Every tool and roadmap item MUST include both Thai (`name` / `description` or `nameTh` / `descriptionTh`) and English (`englishName` / `englishDescription` or `name` / `description`) fields.
  - Category labels in `CATEGORY_LABELS` (`src/data/toolsRegistry.ts`) MUST always have `{ th, en }`.
  - Keep well-known technical terms readable in Thai (e.g. `คำนวณ Subnet / CIDR`, `จัดรูปแบบโค้ด SQL`, `สร้างรหัสผ่านปลอดภัย`), never leave UI descriptions untranslated in English when `lang === 'th'`.
- **UI Components (`src/components/**`)**:
  - Always import `useLanguage` and wrap **all** user-facing strings with `t(th, en)` — including headings, section titles, button text, input labels, placeholders, empty states, validation/error messages, status pills, table column headers, tooltips, and confirmation prompts.
  - Never hardcode English-only UI labels or error messages inside components.
- **Page Metadata (`generateMetadata`)**:
  - Format titles cleanly in Thai without duplicating parenthetical English names (e.g., avoid `"นักพัฒนา (Developer) (Developer)"`).
- **Search & Filtering**:
  - Always match user queries against **both** Thai and English names/descriptions/tags/slugs.

## 2. Architecture & Technical Conventions

- **100% Client-Side Privacy**: All data, media, crypto, and file processing MUST execute locally in the browser with zero server uploads.
- **JellyKit Visual System**: Use CSS custom properties from `src/app/globals.css` (`--paper`, `--surface`, `--surface-2`, `--field`, `--edge`, `--ink`, `--ink-2`, `--ink-3`, `--cat`, `--on-cat`, `--cat-soft`) so every hub adapts cleanly to both Dark (default) and Light themes.
- **Windows Tooling**: Use `npm.cmd` and `npx.cmd` in PowerShell (do not rely on `npm.ps1`).
- **React 19 / Next.js 16 Rules**:
  - Never call `setState` synchronously inside `useEffect` bodies or read `ref.current` during render; use `useSyncExternalStore` or event handlers.
  - Import `js-yaml` as namespace: `import * as yaml from 'js-yaml';`.
  - Run `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd run build` with 0 errors and 0 warnings before finishing.
