"""
Standalone OCR worker script.
Called via subprocess from the Django app to avoid EasyOCR DLL conflicts on Windows.
Usage: python ocr_worker.py <image_path>
Outputs JSON result to stdout.
"""
import sys, json, re, logging

logging.basicConfig(level=logging.INFO, stream=sys.stderr)
logger = logging.getLogger('ocr_worker')

GENDER_KEYWORDS = {
    'female': 'FEMALE',
    'اناث': 'FEMALE',
    'male': 'MALE',
    'نر': 'MALE',
}

CNIC_NUMBER_PATTERN = re.compile(r'\b\d{5}[-\s]?\d{7}[-\s]?\d\b')


def run_ocr(image_path):
    import easyocr
    reader = easyocr.Reader(['en', 'ur'], gpu=False)
    logger.info(f"Running OCR on {image_path}")
    results = reader.readtext(image_path)

    full_text = ' '.join([r[1] for r in results])
    avg_confidence = sum(r[2] for r in results) / len(results) if results else 0.0

    logger.debug(f"OCR text: {full_text[:300]}")
    logger.debug(f"Confidence: {avg_confidence:.3f}")

    detected_gender = None
    for word, gender in GENDER_KEYWORDS.items():
        if word.lower() in full_text.lower().replace(' ', ''):
            detected_gender = gender
            logger.info(f"Gender detected: {gender} via keyword '{word}'")
            break

    cnic_match = CNIC_NUMBER_PATTERN.search(full_text.replace(' ', ''))
    cnic_number = cnic_match.group(0) if cnic_match else None

    return {
        'detected_gender': detected_gender,
        'cnic_number': cnic_number,
        'raw_text': full_text[:500],
        'confidence': round(avg_confidence, 4),
    }


if __name__ == '__main__':
    if len(sys.argv) < 2:
        json.dump({'error': 'No image path provided'}, sys.stdout)
        sys.exit(1)

    image_path = sys.argv[1]
    try:
        result = run_ocr(image_path)
        json.dump(result, sys.stdout)
    except Exception as e:
        logger.exception("OCR failed")
        json.dump({'error': str(e)}, sys.stdout)
        sys.exit(1)
