"""Turn scanned handwriting (a PDF) into clean vector SVGs for the blog.

Usage:
    python tools/digitize_handwriting.py                      # every posts/*/handwritten/*.pdf
    python tools/digitize_handwriting.py path/to/notes.pdf    # just these files
    python tools/digitize_handwriting.py --force               # redo even if nothing changed

For notes.pdf it writes, next to the PDF:
    notes-p1-1.svg, notes-p1-2.svg, ...   page 1 section 1, page 1 section 2, ...

A line drawn across most of the page width starts a new section, so each section becomes its
own image and you can put typed headings or text between them. A page with no divider line
becomes a single image (notes-p2-1.svg).

Each SVG records the PDF's fingerprint, so files whose PDF hasn't changed are skipped.
"""

import argparse
import hashlib
import re
import sys
from pathlib import Path

import cv2
import numpy as np
import potrace
import pymupdf

INK = "#23272E"        # ink color of the output, close to the site's text color
WORK_WIDTH = 2300      # every page is rendered at this width, so the settings below fit any scan
PAD = 12               # blank pixels kept around each trimmed section


def render_page(page):
    zoom = WORK_WIDTH / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), colorspace=pymupdf.csGRAY)
    return np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width).astype(np.float32)


def ink_strength(gray):
    """0 for paper, 1 for full ink. Removes paper color, shadows and specks; keeps faint pencil."""
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))
    paper = cv2.GaussianBlur(cv2.morphologyEx(gray, cv2.MORPH_CLOSE, kernel), (0, 0), 15)
    flat = np.clip(gray / np.maximum(paper, 1) * 255, 0, 255)
    ink = np.clip((246.0 - flat) / (246 - 150), 0, 1) ** 0.8

    # keep faint strokes only when they touch some clearly dark ink, and drop tiny specks
    weak = (ink > 0.08).astype(np.uint8)
    strong = ink > 0.45
    n, labels, stats, _ = cv2.connectedComponentsWithStats(weak, 8)
    keep = np.zeros(n, bool)
    keep[np.unique(labels[strong])] = True
    keep[0] = False
    keep &= stats[:, cv2.CC_STAT_AREA] >= 6
    ink = ink * keep[labels]

    # clear the outer edge, where scans often have a dark border or the table showing
    m = int(0.015 * ink.shape[1])
    ink[:m, :] = ink[-m:, :] = 0
    ink[:, :m] = ink[:, -m:] = 0
    # page numbers sit in the bottom strip; leave them out of the post
    ink[-int(0.045 * ink.shape[0]):, :] = 0
    return cv2.GaussianBlur(ink, (0, 0), 0.6)


def split_sections(ink):
    """Cut the page at hand-drawn divider lines (long, flat strokes) and erase the lines."""
    h, w = ink.shape
    mask = (ink > 0.33).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    cuts = []
    for i in range(1, n):
        x, y, bw, bh, _ = stats[i]
        if bw > 0.55 * w and bh < 0.03 * h:
            ink[labels == i] = 0
            cuts.append(y + bh // 2)
    edges = [0] + sorted(cuts) + [h]
    sections = []
    for top, bottom in zip(edges, edges[1:]):
        part = ink[top:bottom]
        rows = np.where(part.max(axis=1) > 0.33)[0]
        cols = np.where(part.max(axis=0) > 0.33)[0]
        if len(rows) < 10:
            continue
        r0, r1 = max(rows[0] - PAD, 0), min(rows[-1] + PAD, part.shape[0])
        c0, c1 = max(cols[0] - PAD, 0), min(cols[-1] + PAD, part.shape[1])
        sections.append(part[r0:r1, c0:c1])
    return sections


def to_svg(ink, fingerprint, label):
    big = cv2.resize(ink, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    traced = potrace.Bitmap(~(big > 0.33)).trace(
        turdsize=6, alphamax=1.0, opticurve=True, opttolerance=0.2)
    h, w = big.shape
    paths = []
    for curve in traced:
        s = curve.start_point
        d = [f"M{s.x:.1f},{s.y:.1f}"]
        for seg in curve:
            e = seg.end_point
            if seg.is_corner:
                d.append(f"L{seg.c.x:.1f},{seg.c.y:.1f}L{e.x:.1f},{e.y:.1f}")
            else:
                d.append(f"C{seg.c1.x:.1f},{seg.c1.y:.1f} {seg.c2.x:.1f},{seg.c2.y:.1f} {e.x:.1f},{e.y:.1f}")
        paths.append("".join(d) + "Z")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img">'
            f'<!-- source-sha256: {fingerprint} ({label}) -->'
            f'<path fill="{INK}" fill-rule="evenodd" d="{"".join(paths)}"/></svg>\n')


def up_to_date(pdf, fingerprint):
    outputs = list(pdf.parent.glob(f"{pdf.stem}-p*-*.svg"))
    return bool(outputs) and all(f"source-sha256: {fingerprint}" in o.read_text()[:400] for o in outputs)


def digitize(pdf, force=False):
    fingerprint = hashlib.sha256(pdf.read_bytes()).hexdigest()[:16]
    if not force and up_to_date(pdf, fingerprint):
        print(f"{pdf}: unchanged, skipped")
        return
    for old in pdf.parent.glob(f"{pdf.stem}-p*-*.svg"):
        if re.fullmatch(rf"{re.escape(pdf.stem)}-p\d+-\d+\.svg", old.name):
            old.unlink()
    with pymupdf.open(pdf) as doc:
        for p, page in enumerate(doc, start=1):
            for s, section in enumerate(split_sections(ink_strength(render_page(page))), start=1):
                out = pdf.parent / f"{pdf.stem}-p{p}-{s}.svg"
                out.write_text(to_svg(section, fingerprint, f"page {p}, section {s}"))
                print(f"{pdf}: wrote {out.name} ({out.stat().st_size // 1024} KB)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdfs", nargs="*", type=Path)
    ap.add_argument("--force", action="store_true", help="redo files even if the PDF hasn't changed")
    args = ap.parse_args()
    pdfs = args.pdfs or sorted(Path("posts").glob("*/handwritten/*.pdf"))
    if not pdfs:
        print("No PDFs found in posts/*/handwritten/")
        return 0
    for pdf in pdfs:
        digitize(pdf, args.force)
    return 0


if __name__ == "__main__":
    sys.exit(main())
