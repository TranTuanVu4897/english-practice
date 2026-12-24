"""Compress reviewed PDF image crops and update their relative references.

This only resizes/converts extracted crops. It does not synthesize, remove,
or approve content. Run after pdf_vocab.py crop and before package.
"""
from pathlib import Path
import argparse
import json
from PIL import Image
from pdf_vocab import read_json, write_json, relative_asset


def optimize(review: Path, work: Path, max_edge: int = 512, quality: int = 88) -> int:
    data = read_json(review)
    count = 0
    for row in data['vocabulary']:
        if row.get('review_status') != 'approved' or not row.get('image_ref'):
            continue
        reference = relative_asset(row['image_ref'])
        source = work.joinpath(*reference.parts)
        if not source.resolve().is_relative_to(work.resolve()):
            raise ValueError('Image path is outside work directory')
        destination = source.with_suffix('.jpg')
        with Image.open(source) as image:
            image = image.convert('RGB')
            image.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
            image.save(destination, format='JPEG', quality=quality, optimize=True)
        row['image_ref'] = destination.relative_to(work).as_posix()
        count += 1
    write_json(review, data)
    return count


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review', type=Path)
    parser.add_argument('--work', type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps({'optimized': optimize(args.review, args.work)}))
