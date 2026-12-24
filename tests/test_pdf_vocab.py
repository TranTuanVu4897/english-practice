"""Independent regression checks for the PDF vocabulary converter."""
from __future__ import annotations

import argparse
import contextlib
import importlib.util
import io
import json
import shutil
import uuid
import unittest
import zipfile
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "pdf_vocab.py"
SPEC = importlib.util.spec_from_file_location("pdf_vocab_under_test", MODULE_PATH)
converter = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(converter)


@contextlib.contextmanager
def test_workspace():
    parent = Path(__file__).resolve().parent
    root = parent / ("qa-tmp-" + uuid.uuid4().hex)
    root.mkdir()
    try:
        yield root
    finally:
        if root.resolve().parent != parent:
            raise RuntimeError("Temporary test root escaped tests directory")
        shutil.rmtree(root)


def row(**updates):
    value = {
        "external_id": "apple-1", "term": "apple", "meaning_vi": "quả táo",
        "course": "Test course", "unit": "Unit 1", "accepted_answers": [],
        "review_status": "approved", "source_page": 1,
        "source_bbox": [0.1, 0.1, 0.9, 0.9],
    }
    value.update(updates)
    return value


def package(*rows, **manifest_updates):
    manifest = {"schema_version": 1, "package_id": "test-v1", "source_document_id": "test-document"}
    manifest.update(manifest_updates)
    return {"manifest": manifest, "vocabulary": list(rows or [row()])}


class PageSelectionTests(unittest.TestCase):
    def test_default_and_ranges(self):
        self.assertEqual(converter.selected_pages(None, 3), [1, 2, 3])
        self.assertEqual(converter.selected_pages(" 3-5, 2,3 ", 6), [2, 3, 4, 5])

    def test_invalid_or_out_of_range_input(self):
        for pages in ("0", "-1", "4", "3-1", "1-2-3", "a", "1,"):
            with self.subTest(pages=pages), self.assertRaises(ValueError):
                converter.selected_pages(pages, 3)


class ValidationTests(unittest.TestCase):
    def test_minimal_reviewed_package(self):
        self.assertEqual(converter.validate(package()), [])

    def test_invalid_envelopes_and_schema(self):
        for value in (None, [], {"manifest": None}, package(schema_version=99)):
            with self.subTest(value=value):
                self.assertTrue(converter.validate(value))

    def test_boolean_is_not_a_schema_version(self):
        self.assertTrue(converter.validate(package(schema_version=True)))

    def test_nonempty_required_strings(self):
        for field in ("term", "meaning_vi", "course", "unit"):
            for invalid in ("", " ", None, True, 123, "x" * 301):
                with self.subTest(field=field, invalid=invalid):
                    self.assertTrue(converter.validate(package(row(**{field: invalid}))))

    def test_external_ids_and_duplicates(self):
        for external_id in (None, "", "../apple", "a/b", "a\\b", "a:b", "x" * 201):
            with self.subTest(external_id=external_id):
                self.assertTrue(converter.validate(package(row(external_id=external_id))))
        self.assertTrue(converter.validate(package(row(), row())))

    def test_coordinate_validation_rejects_boolean_nonfinite_and_inversion(self):
        for coords in ([True, 0, 1, 1], [0, 0, float("nan"), 1], [0, 0, float("inf"), 1],
                       [0.9, 0.1, 0.2, 0.8], [-0.1, 0, 1, 1], [0, 0, 1], "0,0,1,1"):
            with self.subTest(coords=coords), self.assertRaises(ValueError):
                converter.box(coords)

    def test_source_page_requires_positive_integer(self):
        for source_page in (True, 0, -1, 1.5, "1"):
            with self.subTest(source_page=source_page):
                self.assertTrue(converter.validate(package(row(source_page=source_page))))

    def test_aliases_reject_nonstrings_empty_and_excessive_values(self):
        for aliases in ("apple", [None], [1], [""], [" "], ["a"] * 21):
            with self.subTest(aliases=aliases):
                self.assertTrue(converter.validate(package(row(accepted_answers=aliases))))

    def test_asset_refs_reject_absolute_traversal_and_windows_paths(self):
        for path in ("/image.png", "../image.png", "assets/../image.png", "assets//image.png",
                     "assets/./image.png", "C:/image.png", "C:\\image.png", "https://example.com/image.png"):
            with self.subTest(path=path), self.assertRaises(ValueError):
                converter.relative_asset(path)

    def test_asset_must_exist_and_be_a_real_image(self):
        with test_workspace() as directory:
            root = Path(directory)
            value = package(row(image_ref="assets/fake.png"))
            self.assertTrue(converter.validate(value, root, require_images=True))
            (root / "assets").mkdir()
            (root / "assets/fake.png").write_bytes(b"not an image")
            self.assertTrue(converter.validate(value, root, require_images=True))


class ConverterIntegrationTests(unittest.TestCase):
    def test_real_pdf_render_crop_and_approved_only_package(self):
        from PIL import Image
        from pypdf import PdfWriter

        with test_workspace() as directory:
            root = Path(directory)
            source, work, out = root / "synthetic.pdf", root / "work", root / "out"
            writer = PdfWriter()
            writer.add_blank_page(width=144, height=144)
            writer.add_blank_page(width=144, height=144)
            with source.open("wb") as handle:
                writer.write(handle)
            with contextlib.redirect_stdout(io.StringIO()):
                converter.inspect_pdf(argparse.Namespace(source=source, out=work, document_id="qa-pdf", pages=None, dpi=100, ocr=False))
            self.assertTrue((work / "pages/page-001.png").is_file())
            inspection = converter.read_json(work / "inspection.json")
            self.assertEqual(inspection["page_count"], 2)
            self.assertEqual(inspection["selected_pages"], [1, 2])
            self.assertEqual(converter.read_json(work / "ocr-candidates.json"), [])

            reviewed = package(
                row(image_bbox=[0.1, 0.1, 0.9, 0.9]),
                row(external_id="pending-word", review_status="pending"),
                row(external_id="rejected-word", review_status="rejected"),
            )
            review_path = work / "reviewed.json"
            converter.write_json(review_path, reviewed)
            with contextlib.redirect_stdout(io.StringIO()):
                converter.crop_images(argparse.Namespace(review=review_path, work=work))
            updated = converter.read_json(review_path)
            image_ref = updated["vocabulary"][0]["image_ref"]
            with Image.open(work / image_ref) as cropped:
                self.assertGreaterEqual(min(cropped.size), 24)
            self.assertEqual(converter.validate(updated, work, True), [])

            with contextlib.redirect_stdout(io.StringIO()):
                converter.package_command(argparse.Namespace(review=review_path, work=work, out=out))
            exported = converter.read_json(out / "import.json")
            self.assertEqual(len(exported["vocabulary"]), 1)
            self.assertEqual(exported["manifest"]["item_count"], 1)
            coverage = converter.read_json(out / "coverage.json")
            self.assertEqual((coverage["approved"], coverage["pending"], coverage["rejected"]), (1, 1, 1))
            self.assertEqual(coverage["pages_without_rows"], [2])
            with zipfile.ZipFile(out / "vocabulary-package.zip") as archive:
                self.assertIn("coverage.json", archive.namelist())
                self.assertIn(image_ref, archive.namelist())
                self.assertTrue(all(not name.startswith("/") and ".." not in Path(name).parts for name in archive.namelist()))

    def test_tiny_crop_is_rejected_before_packaging(self):
        from PIL import Image

        with test_workspace() as directory:
            root = Path(directory)
            (root / "pages").mkdir()
            Image.new("RGB", (100, 100), "white").save(root / "pages/page-001.png")
            review = root / "reviewed.json"
            converter.write_json(review, package(row(image_bbox=[0.1, 0.1, 0.11, 0.11])))
            with self.assertRaisesRegex(ValueError, "too small"):
                converter.crop_images(argparse.Namespace(review=review, work=root))

    def test_no_approved_rows_cannot_be_published(self):
        with test_workspace() as directory:
            root = Path(directory)
            review = root / "reviewed.json"
            converter.write_json(review, package(row(review_status="pending")))
            with self.assertRaisesRegex(ValueError, "No approved"):
                converter.package_command(argparse.Namespace(review=review, work=root, out=root / "out"))


class ConversionProfileTests(unittest.TestCase):
    def setup_profile_case(self, root, profile, pages=None):
        from pypdf import PdfWriter
        source = root / "source.pdf"
        writer = PdfWriter()
        for _ in range(3):
            writer.add_blank_page(width=72, height=72)
        with source.open("wb") as handle:
            writer.write(handle)
        profile_path = root / "profile.json"
        converter.write_json(profile_path, profile)
        return argparse.Namespace(source=source, out=root / "work", document_id="profile-test", pages=pages, dpi=100, ocr=False, profile=profile_path)

    def test_profile_selects_pages_and_retains_unapproved_provenance(self):
        with test_workspace() as root:
            args = self.setup_profile_case(root, {"profile_id": "qa", "expected_page_count": 3, "vocabulary_pages": [2], "courses": [{"name": "QA"}]})
            with contextlib.redirect_stdout(io.StringIO()):
                converter.inspect_pdf(args)
            inspection = converter.read_json(args.out / "inspection.json")
            self.assertEqual(inspection["selected_pages"], [2])
            self.assertEqual(inspection["profile_id"], "qa")
            self.assertEqual(inspection["curriculum_hints"], [{"name": "QA"}])
            self.assertEqual(inspection["status"], "requires_review")
            self.assertFalse((args.out / "pages/page-001.png").exists())
            self.assertEqual(converter.read_json(args.out / "reviewed.json")["vocabulary"], [])

    def test_explicit_page_selection_overrides_profile_pages(self):
        with test_workspace() as root:
            args = self.setup_profile_case(root, {"expected_page_count": 3, "vocabulary_pages": [2]}, pages="3")
            with contextlib.redirect_stdout(io.StringIO()):
                converter.inspect_pdf(args)
            self.assertEqual(converter.read_json(args.out / "inspection.json")["selected_pages"], [3])

    def test_incompatible_or_boolean_expected_page_count_is_rejected(self):
        for expected in (4, True, "3", 3.0):
            with self.subTest(expected=expected), test_workspace() as root:
                args = self.setup_profile_case(root, {"expected_page_count": expected})
                with self.assertRaises(ValueError):
                    converter.inspect_pdf(args)
                self.assertFalse(args.out.exists())

    def test_invalid_profile_shapes_and_page_values_are_rejected(self):
        for profile in ([], {"vocabulary_pages": "2"}, {"vocabulary_pages": [True]}, {"vocabulary_pages": [1.5]}, {"vocabulary_pages": [4]}):
            with self.subTest(profile=profile), test_workspace() as root:
                args = self.setup_profile_case(root, profile)
                with self.assertRaises(ValueError):
                    converter.inspect_pdf(args)

    def test_saved_grade_two_profile_has_distinct_course_unit_identities(self):
        profile = converter.read_json(MODULE_PATH.parent / "profiles/grade2-term1-2026-2027.json")
        self.assertEqual(profile["expected_page_count"], 19)
        self.assertEqual(profile["vocabulary_pages"], [3, 4, 5, 12, 13, 14, 15, 16])
        self.assertEqual([len(course["units"]) for course in profile["courses"]], [7, 8])
        units = [unit for course in profile["courses"] for unit in course["units"]]
        self.assertEqual(len({unit["unit_id"] for unit in units}), 15)
        self.assertTrue(all(unit["source_page"] in profile["vocabulary_pages"] for unit in units))
        self.assertTrue(profile["requires_visual_review"])


if __name__ == "__main__":
    unittest.main()
