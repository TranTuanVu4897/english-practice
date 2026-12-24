"""Inspect, render, OCR, review, and package primary-school English PDFs.

Run with the bundled Python or install requirements-pdf.txt into a venv.
OCR is optional: Tesseract must be installed separately and on PATH.
No network services are contacted. Documents are treated as untrusted data.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import unicodedata
import zipfile
from pathlib import Path, PurePosixPath

SCHEMA_VERSION = 1
MAX_ROWS = 5000
MAX_ASSET_BYTES = 10 * 1024 * 1024
MAX_TOTAL_BYTES = 100 * 1024 * 1024


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def normal(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def relative_asset(value: str) -> PurePosixPath:
    if not isinstance(value, str) or not value or "\\" in value or ":" in value:
        raise ValueError("Asset reference must be a relative POSIX path")
    raw_parts = value.split("/")
    if value.startswith("/") or any(p in ("", ".", "..") for p in raw_parts):
        raise ValueError("Unsafe asset reference")
    return PurePosixPath(value)


def box(value, name="bbox"):
    if (not isinstance(value, list) or len(value) != 4
            or any(isinstance(n, bool) or not isinstance(n, (float, int)) for n in value)):
        raise ValueError(f"{name}: expected four numeric normalized coordinates")
    x0, y0, x1, y1 = value
    if not (0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1):
        raise ValueError(f"{name}: invalid rectangle")
    return value


def selected_pages(value: str | None, total: int) -> list[int]:
    if not value:
        return list(range(1, total + 1))
    pages = set()
    for group in value.split(","):
        parts = group.strip().split("-")
        if len(parts) == 1:
            pages.add(int(parts[0]))
        elif len(parts) == 2:
            first, last = map(int, parts)
            if first > last:
                raise ValueError("Reversed page range")
            pages.update(range(first, last + 1))
        else:
            raise ValueError("Use pages such as 3-5,12-16")
    if not pages or min(pages) < 1 or max(pages) > total:
        raise ValueError(f"Pages must be between 1 and {total}")
    return sorted(pages)


def pdf_libraries():
    try:
        from pypdf import PdfReader
        import pypdfium2
        return PdfReader, pypdfium2
    except ImportError as exc:
        raise ValueError("Install requirements-pdf.txt or use the bundled Python runtime") from exc


def inspect_pdf(args):
    PdfReader, pdfium = pdf_libraries()
    if not args.source.is_file():
        raise ValueError("PDF source does not exist")
    if args.source.stat().st_size > MAX_TOTAL_BYTES:
        raise ValueError("PDF exceeds the 100 MiB conversion limit")
    if not args.source.read_bytes()[:1024].lstrip().startswith(b"%PDF-"):
        raise ValueError("Input is not a PDF")
    reader = PdfReader(args.source)
    if reader.is_encrypted:
        raise ValueError("Use an authorized, decrypted source PDF")
    profile_path = getattr(args, "profile", None)
    profile = read_json(profile_path) if profile_path else {}
    if not isinstance(profile, dict):
        raise ValueError("Conversion profile must be an object")
    expected_pages = profile.get("expected_page_count")
    if expected_pages is not None and (type(expected_pages) is not int or expected_pages != len(reader.pages)):
        raise ValueError("PDF page count differs from the selected profile; review the source before proceeding")
    profile_pages = profile.get("vocabulary_pages", [])
    if (not isinstance(profile_pages, list)
            or any(type(number) is not int for number in profile_pages)):
        raise ValueError("Profile vocabulary_pages must be an array of one-based page integers")
    page_selection = args.pages or (",".join(map(str, profile_pages)) if profile_pages else None)
    page_numbers = selected_pages(page_selection, len(reader.pages))
    args.out.mkdir(parents=True, exist_ok=True)
    document = pdfium.PdfDocument(str(args.source))
    page_info = []
    candidates = []
    for number in page_numbers:
        source_page = reader.pages[number - 1]
        text = source_page.extract_text() or ""
        render_page = document[number - 1]
        bitmap = render_page.render(scale=args.dpi / 72)
        image = bitmap.to_pil()
        target = args.out / "pages" / f"page-{number:03}.png"
        target.parent.mkdir(parents=True, exist_ok=True)
        image.save(target)
        image.close()
        bitmap.close()
        render_page.close()
        (args.out / "pages" / f"page-{number:03}.txt").write_text(text, encoding="utf-8")
        page_info.append({"page": number, "text_characters": len(text),
                          "image": target.relative_to(args.out).as_posix(),
                          "requires_visual_review": True})
        if args.ocr:
            candidates.extend(ocr_page(target, number))
    document.close()
    report = {"schema_version": SCHEMA_VERSION, "source_document_id": args.document_id,
              "source_name": args.source.name,
              "source_sha256": hashlib.sha256(args.source.read_bytes()).hexdigest(),
              "page_count": len(reader.pages), "selected_pages": page_numbers,
              "dpi": args.dpi, "pages": page_info,
              "status": "requires_review", "ocr_enabled": args.ocr,
              "profile_id": profile.get("profile_id"),
              "curriculum_hints": profile.get("courses", []),
              "notice": "Text/OCR is candidate evidence, not an approved vocabulary list."}
    write_json(args.out / "inspection.json", report)
    write_json(args.out / "ocr-candidates.json", candidates)
    template = {"manifest": {"schema_version": SCHEMA_VERSION,
                             "package_id": args.document_id + "-v1",
                             "source_document_id": args.document_id,
                             "source_name": args.source.name,
                             "source_sha256": report["source_sha256"]},
                "vocabulary": [], "excluded": [],
                "review_notes": "Add reviewed rows. Never use OCR lines as approved rows automatically."}
    if not (args.out / "reviewed.json").exists():
        write_json(args.out / "reviewed.json", template)
    print(json.dumps({"rendered_pages": page_numbers, "ocr_candidates": len(candidates),
                      "review_file": str(args.out / "reviewed.json")}))


def ocr_page(image_path: Path, page: int):
    executable = shutil.which("tesseract")
    if not executable:
        raise ValueError("Tesseract is not installed. Omit --ocr and review rendered pages manually.")
    from PIL import Image
    with Image.open(image_path) as im:
        width, height = im.size
    completed = subprocess.run([executable, str(image_path), "stdout", "-l", "eng", "tsv"],
                               capture_output=True, check=True, encoding="utf-8", timeout=120)
    groups = {}
    for row in csv.DictReader(io.StringIO(completed.stdout), delimiter="\t"):
        if row.get("level") != "5" or not row.get("text", "").strip():
            continue
        key = tuple(row[k] for k in ("block_num", "par_num", "line_num"))
        groups.setdefault(key, []).append(row)
    result = []
    for words in groups.values():
        x0 = min(int(w["left"]) for w in words)
        y0 = min(int(w["top"]) for w in words)
        x1 = max(int(w["left"]) + int(w["width"]) for w in words)
        y1 = max(int(w["top"]) + int(w["height"]) for w in words)
        result.append({"source_page": page, "source_label": " ".join(w["text"] for w in words),
                       "source_bbox": [x0 / width, y0 / height, x1 / width, y1 / height],
                       "ocr_confidence": min(float(w["conf"]) for w in words) / 100,
                       "review_status": "pending", "image_bbox": None})
    return result


def validate(data, root: Path | None = None, require_images=False):
    errors = []
    if not isinstance(data, dict):
        return ["Package must be an object"]
    manifest = data.get("manifest", {})
    if not isinstance(manifest, dict):
        return ["manifest must be an object"]
    if type(manifest.get("schema_version")) is not int or manifest.get("schema_version") != SCHEMA_VERSION:
        errors.append("Unsupported schema_version")
    for field in ("package_id", "source_document_id"):
        value = manifest.get(field)
        if not isinstance(value, str) or not value.strip() or len(value) > 200:
            errors.append(f"manifest.{field} must be a nonempty string (max 200)")
    rows = data.get("vocabulary")
    if not isinstance(rows, list) or not rows or len(rows) > MAX_ROWS:
        return errors + [f"vocabulary must contain 1..{MAX_ROWS} rows"]
    ids = set()
    for index, row in enumerate(rows):
        prefix = f"row {index + 1}: "
        if not isinstance(row, dict):
            errors.append(prefix + "must be an object")
            continue
        external = row.get("external_id")
        if not isinstance(external, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,199}", external):
            errors.append(prefix + "invalid external_id")
        elif external in ids:
            errors.append(prefix + "duplicate external_id")
        ids.add(external) if isinstance(external, str) else None
        for field in ("term", "meaning_vi", "course", "unit"):
            value = row.get(field)
            if not isinstance(value, str) or not value.strip() or len(value) > 300:
                errors.append(prefix + field + " must be nonempty text (max 300)")
        if row.get("review_status") not in ("approved", "pending", "rejected"):
            errors.append(prefix + "invalid review_status")
        if "source_page" in row and (isinstance(row["source_page"], bool)
                                        or not isinstance(row["source_page"], int) or row["source_page"] < 1):
            errors.append(prefix + "invalid source_page")
        for field in ("source_bbox", "image_bbox"):
            if row.get(field) is not None:
                try:
                    box(row[field], field)
                except ValueError as exc:
                    errors.append(prefix + str(exc))
        aliases = row.get("accepted_answers", [])
        if not isinstance(aliases, list) or len(aliases) > 20 or any(not isinstance(a, str) or not a.strip() or len(a) > 300 for a in aliases):
            errors.append(prefix + "invalid accepted_answers")
        for field in ("ipa_uk", "ipa_us"):
            if row.get(field) is not None and (not isinstance(row[field], str) or len(row[field]) > 300):
                errors.append(prefix + "invalid " + field)
        image_ref = row.get("image_ref")
        if require_images and row.get("review_status") == "approved" and not image_ref:
            errors.append(prefix + "approved row needs image_ref")
        if image_ref:
            try:
                reference = relative_asset(image_ref)
                if root:
                    asset = root.joinpath(*reference.parts)
                    if not asset.is_file() or not asset.resolve().is_relative_to(root.resolve()):
                        raise ValueError("Image asset missing or outside package")
                    if asset.stat().st_size > MAX_ASSET_BYTES:
                        raise ValueError("Image exceeds 10 MiB")
                    from PIL import Image
                    with Image.open(asset) as im:
                        im.verify()
            except (ValueError, OSError) as exc:
                errors.append(prefix + str(exc))
    return errors


def crop_images(args):
    from PIL import Image
    reviewed = read_json(args.review)
    errors = validate(reviewed)
    if errors:
        raise ValueError("\n".join(errors))
    count = 0
    for row in reviewed["vocabulary"]:
        if row.get("review_status") != "approved" or not row.get("image_bbox"):
            continue
        page = row.get("source_page")
        if not isinstance(page, int):
            raise ValueError("Reviewed image crop requires source_page")
        x0, y0, x1, y1 = box(row["image_bbox"], "image_bbox")
        with Image.open(args.work / "pages" / f"page-{page:03}.png") as image:
            width, height = image.size
            cropped = image.crop((round(x0 * width), round(y0 * height), round(x1 * width), round(y1 * height)))
            if min(cropped.size) < 24:
                raise ValueError(f"Crop too small for {row['external_id']}")
            target = args.work / "assets" / "images" / (row["external_id"] + ".png")
            target.parent.mkdir(parents=True, exist_ok=True)
            cropped.save(target)
            row["image_ref"] = target.relative_to(args.work).as_posix()
            count += 1
    write_json(args.review, reviewed)
    print(json.dumps({"cropped": count, "review_file": str(args.review)}))


def validate_command(args):
    errors = validate(read_json(args.review), args.assets, args.require_images)
    if errors:
        raise ValueError("\n".join(errors))
    print("Package validation passed")


def package_command(args):
    data = read_json(args.review)
    errors = validate(data, args.work, require_images=True)
    if errors:
        raise ValueError("\n".join(errors))
    approved = [r for r in data["vocabulary"] if r["review_status"] == "approved"]
    if not approved:
        raise ValueError("No approved vocabulary rows to package")
    manifest = dict(data["manifest"])
    manifest["item_count"] = len(approved)
    assets = sorted({r["image_ref"] for r in approved if r.get("image_ref")})
    manifest["assets"] = assets
    output = {"manifest": manifest, "vocabulary": approved}
    args.out.mkdir(parents=True, exist_ok=True)
    write_json(args.out / "import.json", output)
    write_json(args.out / "manifest.json", manifest)
    write_json(args.out / "vocabulary.json", approved)
    with (args.out / "review.csv").open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["external_id", "term", "course", "unit", "source_page", "review_status", "image_ref"])
        for row in data["vocabulary"]:
            writer.writerow([row.get(k, "") for k in ("external_id", "term", "course", "unit", "source_page", "review_status", "image_ref")])
    inspection_path = args.work / "inspection.json"
    inspection = read_json(inspection_path) if inspection_path.exists() else {}
    selected = inspection.get("selected_pages", [])
    reviewed_pages = sorted({r["source_page"] for r in data["vocabulary"] if isinstance(r.get("source_page"), int)})
    report = {"approved": len(approved), "pending": sum(r["review_status"] == "pending" for r in data["vocabulary"]),
              "rejected": sum(r["review_status"] == "rejected" for r in data["vocabulary"]),
              "selected_pages": selected, "reviewed_pages": reviewed_pages,
              "pages_without_rows": [p for p in selected if p not in reviewed_pages],
              "unit_count": len({(r["course"], r["unit"]) for r in approved}),
              "excluded": data.get("excluded", []),
              "notice": "A reviewed row does not prove that every label on its source page was extracted. Visually verify coverage."}
    write_json(args.out / "coverage.json", report)
    total_bytes = 0
    for ref in assets:
        source = args.work.joinpath(*relative_asset(ref).parts)
        total_bytes += source.stat().st_size
        if total_bytes > MAX_TOTAL_BYTES:
            raise ValueError("Assets exceed 100 MiB")
        target = args.out.joinpath(*relative_asset(ref).parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        if source.resolve() != target.resolve():
            shutil.copyfile(source, target)
    archive = args.out / "vocabulary-package.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as bundle:
        for name in ["import.json", "manifest.json", "vocabulary.json", "review.csv", "coverage.json", *assets]:
            bundle.write(args.out / name, name)
    print(json.dumps({"approved": len(approved), "package": str(archive), "json": str(args.out / "import.json")}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    inspect = sub.add_parser("inspect", help="Render PDF and optionally collect OCR candidates")
    inspect.add_argument("source", type=Path)
    inspect.add_argument("--out", type=Path, required=True)
    inspect.add_argument("--document-id", required=True)
    inspect.add_argument("--pages", help="One-based PDF pages, e.g. 3-5,12-16")
    inspect.add_argument("--profile", type=Path, help="Reviewed curriculum/page-map JSON; does not approve OCR or crops")
    inspect.add_argument("--dpi", type=int, choices=range(100, 401), default=220)
    inspect.add_argument("--ocr", action="store_true")
    inspect.set_defaults(func=inspect_pdf)
    crop = sub.add_parser("crop", help="Crop image_bbox of visually approved rows")
    crop.add_argument("review", type=Path)
    crop.add_argument("--work", type=Path, required=True)
    crop.set_defaults(func=crop_images)
    verify = sub.add_parser("validate", help="Validate the import contract and optional image assets")
    verify.add_argument("review", type=Path)
    verify.add_argument("--assets", type=Path)
    verify.add_argument("--require-images", action="store_true")
    verify.set_defaults(func=validate_command)
    package = sub.add_parser("package", help="Export approved rows and relative image assets")
    package.add_argument("review", type=Path)
    package.add_argument("--work", type=Path, required=True)
    package.add_argument("--out", type=Path, required=True)
    package.set_defaults(func=package_command)
    args = parser.parse_args()
    try:
        args.func(args)
    except (ValueError, OSError, subprocess.SubprocessError, json.JSONDecodeError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
