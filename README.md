# pdf-highlight-markup-audit

Zero-dependency Node.js CLI to inventory ISO 32000-1 PDF text markup annotations (`/Highlight`, `/Underline`, `/StrikeOut`, `/Squiggly`), color palettes (`/C`), reviewer author metadata (`/T`), and hidden popup notes (`/Contents`) before sharing legal, financial, or academic PDFs.

## Why Audit PDF Highlights Before Sharing?

Reviewers frequently leave yellow highlights, red strikethroughs, reviewer names (`/T`), and attached comment text (`/Contents`) inside PDF annotation dictionaries even when they think they only marked up a local reading copy.

## Usage

```bash
git clone https://github.com/pdffields/pdf-highlight-markup-audit.git
cd pdf-highlight-markup-audit
node cli.mjs reviewed-contract.pdf
node cli.mjs reviewed-contract.pdf --json
```

Run tests:

```bash
node --test test.mjs
```

## Browser-Local PDF Annotation & Flattening Tools

Need to inspect, annotate, or permanently flatten PDF markups locally in browser RAM with zero server uploads?

- Remove highlights and text markups from PDF locally (by color, author, or row): https://www.pdffields.com/remove-highlights-from-pdf
- Annotate PDF documents locally: https://www.pdffields.com/annotate-pdf
- Flatten PDF annotations and form fields locally: https://www.pdffields.com/flatten-pdf

## License

MIT License. Copyright (c) 2026 PDFFields.
