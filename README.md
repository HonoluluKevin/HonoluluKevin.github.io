# kevin's blog

Source for <https://kevin-huang-vf.github.io>, built with [Quarto](https://quarto.org).
Every merge into `main` rebuilds the site and publishes it (see `.github/workflows/publish.yml`).

## Add a post

1. Copy `posts/_template/` to a new folder such as `posts/2027-01-fantasy-team-strength/`.
2. Edit `index.qmd` inside it: title, date, description, `topic`, `type`, then write.
   Data files and images can sit in the same folder.
3. Preview it on your computer with `quarto preview` (opens a browser and reloads as you save).
4. Run `quarto render` once before committing, so the `_freeze/` folder saves the code results.
   GitHub then publishes those saved results instead of rerunning your analysis.
5. Commit on a branch, open a pull request, and merge it. The site updates a minute or two later.

New topics and types show up as filter buttons automatically. To give a new topic its own color,
add a line next to the others near the top of `assets/theme.scss`.

## Post handwritten notes

You can post handwritten pages as they are, without retyping them. A GitHub Action cleans up
the scan and traces the pencil into sharp vector images (SVG files).

1. Scan the pages into one PDF. On iPhone: Notes app → camera button → **Scan Documents**,
   then share → **Save to Files**. Any scanner app that makes a PDF works.
2. Put the PDF in a `handwritten/` folder inside the post, for example
   `posts/2027-01-my-post/handwritten/notes.pdf`. On github.com you can do this from your
   phone: open the post folder on your branch → **Add file** → **Upload files**, and type
   `handwritten/` before the file name.
3. Commit it to a branch. About two minutes later the Action adds `notes-p1-1.svg`,
   `notes-p1-2.svg`, … next to the PDF (page 1 section 1, page 1 section 2, …).
   Pull the branch before editing on your computer so you get them.
4. Show them in `index.qmd`, one line per image:

   ```markdown
   ![](handwritten/notes-p1-1.svg){.handwriting fig-alt="Short typed version, for screen readers."}
   ```

Tips:

- **Draw a line across the page** to start a new section. Each section becomes its own image,
  so you can put typed headings or text between them. A page with no line is one image.
- Page numbers at the very bottom of a page are left out automatically.
- Upload a new version of the PDF with the same name to redo it. Unchanged PDFs are skipped.
- To run it on your own computer instead:
  `pip install -r tools/requirements.txt`, then `python tools/digitize_handwriting.py`.

## Where things live

| Path | What it is |
|---|---|
| `_quarto.yml` | Site settings: title, nav buttons, shared options |
| `index.qmd`, `assets/listing.ejs` | The Posts page and the layout of each post row |
| `about.qmd` | About / FAQ page |
| `posts/_metadata.yml` | Options every post shares (folded code, "On this page", etc.) |
| `assets/theme.scss` | Colors, fonts, buttons, the post window |
| `assets/site.js` | Click sound, sound toggle, filters, the post window and X button |
| `assets/liquid-chrome.js`, `assets/chrome-bar.webp` | The moving chrome bar and its still fallback |
| `requirements.txt` | Python packages the posts use |
| `tools/digitize_handwriting.py`, `.github/workflows/digitize.yml` | Turns handwritten PDFs into SVGs |
