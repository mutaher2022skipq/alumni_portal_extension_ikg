import django, os
os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
django.setup()
from users.models import CnicVerification

records = CnicVerification.objects.all().order_by('-created_at')
print(f"Total CNIC verification records: {records.count()}")
for v in records:
    print(f"User: {v.user.username}")
    print(f"  Image: {v.image}")
    print(f"  Detected gender: {v.detected_gender}")
    print(f"  Is verified: {v.is_verified}")
    print(f"  Confidence: {v.confidence}")
    print(f"  Raw text: {v.raw_text[:300] if v.raw_text else '(empty)'}")
    print(f"  Created: {v.created_at}")
    print()
    # Check if the image file exists
    img_path = os.path.join('media', str(v.image))
    print(f"  Image path: {img_path}, exists: {os.path.exists(img_path)}")
    print(f"  File size: {os.path.getsize(img_path) if os.path.exists(img_path) else 'N/A'}")
    print()
