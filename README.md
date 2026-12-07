# Fieldnotes Quiz

A source-grounded study dashboard built with React, TypeScript, Vite, PDF.js, Zustand, Zod, Lucide and Tailwind CSS. It extracts the questions, answers and explanations from `docs/questions.pdf` in the browser, groups them by 20, and persists progress in local storage.

## Run locally

```sh
npm install
npm run dev
```

The source files are mirrored to `public/docs/` so the browser can load them. If you update either file, copy its replacement to the matching public path too.

## Question bank validation

`docs/questions.json` supplies the four answer choices for each question. At startup, PDF.js extracts the original question text and answers from the PDF; the app checks the question bank against that extraction, validates four distinct choices and confirms that the correct answer appears exactly once. Questions that fail validation are flagged and keep groups locked until reviewed. No AI provider or API key is required.

## Build

```sh
npm run build
```
