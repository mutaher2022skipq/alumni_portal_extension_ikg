import json
import logging
import platform
import subprocess
import sys
from pathlib import Path

logger = logging.getLogger('users')

WORKER_SCRIPT = Path(__file__).parent / 'ocr_worker.py'
# On Windows, importing easyocr crashes due to OpenCV/skimage DLL conflicts.
# On Linux (production), it works fine.
_IS_WINDOWS = platform.system() == 'Windows'


def _ocr_direct(image_path):
    """Import easyocr directly and run OCR (works on Linux)."""
    import easyocr
    import re

    GENDER_KEYWORDS = {
        'female': 'FEMALE', 'اناث': 'FEMALE',
        'male': 'MALE', 'نر': 'MALE',
    }
    CNIC_PATTERN = re.compile(r'\b\d{5}[-\s]?\d{7}[-\s]?\d\b')

    reader = easyocr.Reader(['en', 'ur'], gpu=False)
    results = reader.readtext(image_path)

    full_text = ' '.join([r[1] for r in results])
    avg_confidence = sum(r[2] for r in results) / len(results) if results else 0.0

    detected_gender = None
    text_clean = full_text.lower().replace(' ', '').replace('\n', '')
    for word, gender in GENDER_KEYWORDS.items():
        if word.lower() in text_clean:
            detected_gender = gender
            break

    cnic_match = CNIC_PATTERN.search(full_text.replace(' ', ''))
    cnic_number = cnic_match.group(0) if cnic_match else None

    return {
        'detected_gender': detected_gender,
        'cnic_number': cnic_number,
        'raw_text': full_text[:500],
        'confidence': round(avg_confidence, 4),
    }


def _ocr_subprocess(image_path):
    """Run OCR in a subprocess to isolate DLL conflicts."""
    python_exe = sys.executable
    cmd = [python_exe, str(WORKER_SCRIPT), image_path]

    logger.info(f"Launching OCR worker for {image_path}")
    proc = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        timeout=300,
    )

    if proc.returncode != 0:
        raise RuntimeError(f"OCR worker failed (rc={proc.returncode}): {proc.stderr[:200]}")

    result = json.loads(proc.stdout)
    if 'error' in result:
        raise RuntimeError(result['error'])

    return result


def extract_gender_and_cnic(image_path):
    """On Linux: use direct EasyOCR. On Windows: try subprocess worker."""
    if not _IS_WINDOWS:
        try:
            logger.info("Using direct EasyOCR import (Linux)")
            return _ocr_direct(image_path)
        except Exception as e:
            logger.warning(f"Direct EasyOCR failed: {e}")

    try:
        logger.info("Using subprocess OCR worker")
        return _ocr_subprocess(image_path)
    except Exception as e:
        logger.error(f"OCR worker also failed: {e}")
        return {
            'detected_gender': None,
            'cnic_number': None,
            'raw_text': '',
            'confidence': 0.0,
        }