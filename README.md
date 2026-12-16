# kevin's blog

Source for <https://honolulukevin.github.io>, built with [Quarto](https://quarto.org).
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
