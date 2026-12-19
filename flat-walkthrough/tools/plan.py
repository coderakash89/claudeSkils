"""Large picture of a PDF plan, or of one part of it.
.venv/Scripts/python.exe tools/plan.py <plan.pdf> <out.png> [page] [left top right bottom, as parts of the page 0..1] [width in pixels]"""
import sys, pymupdf as fitz
a = sys.argv[1:]; p = fitz.open(a[0])[int(a[2]) - 1 if len(a) > 2 else 0]; b = [float(q) for q in a[3:7]] if len(a) > 6 else [0, 0, 1, 1]; w = int(a[7]) if len(a) > 7 else 2000
r = p.rect; c = fitz.Rect(r.x0 + r.width * b[0], r.y0 + r.height * b[1], r.x0 + r.width * b[2], r.y0 + r.height * b[3]); z = w / c.width; p.get_pixmap(matrix=fitz.Matrix(z, z), clip=c).save(a[1])
print("page", round(r.width / 72 * 25.4), "x", round(r.height / 72 * 25.4), "mm;", len(p.get_drawings()), "drawn lines;", len(p.get_text("words")), "words of real text;", len(p.get_images()), "pictures")
