import django, os, re
os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
django.setup()
from users.models import CustomUser

users = CustomUser.objects.all().values('id', 'username', 'phone_number')
print('All users:')
for u in users:
    norm = re.sub(r'^\+92|^0|[^0-9]', '', u['phone_number'])
    print(f'  {u["username"]:12s} phone={u["phone_number"]:15s} normalized={norm}')

# Check for potential duplicates
seen = {}
for u in users:
    norm = re.sub(r'^\+92|^0|[^0-9]', '', u['phone_number'])
    if norm in seen:
        print(f'\nPOTENTIAL DUPE: {u["username"]}({u["phone_number"]}) matches {seen[norm]["username"]}({seen[norm]["phone_number"]}) via normalized "{norm}"')
    seen[norm] = {'username': u['username'], 'phone_number': u['phone_number']}
