from django.core.management.base import BaseCommand
from users.models import City, Country

COUNTRIES = [
    ('PK', 'Pakistan'), ('IN', 'India'), ('BD', 'Bangladesh'),
    ('AE', 'United Arab Emirates'), ('SA', 'Saudi Arabia'),
    ('GB', 'United Kingdom'), ('US', 'United States'), ('CA', 'Canada'),
    ('AU', 'Australia'), ('MY', 'Malaysia'), ('SG', 'Singapore'),
    ('QA', 'Qatar'), ('KW', 'Kuwait'), ('OM', 'Oman'), ('BH', 'Bahrain'),
]

PAKISTAN_CITIES = [
    "Abbottabad", "Adam Khan", "Ahmadpur East", "Alipur", "Arifwala", "Attock", "Awaran",
    "Badin", "Bagh", "Bahawalnagar", "Bahawalpur", "Bannu", "Batagram", "Bhakkar", "Bhalwal",
    "Bhit Shah", "Buner", "Burhan", "Chakwal", "Chaman", "Charsadda", "Chiniot", "Chishtian",
    "Chitral", "Chowk Azam", "Chuhar Kana", "Dadu", "Daska", "Dera Bugti", "Dera Ghazi Khan",
    "Dera Ismail Khan", "Dinga", "Dir", "Dunyapur", "Eminabad", "Faisalabad", "Fateh Jang",
    "Fazilpur", "Ferozewala", "Gadoon", "Gambat", "Garhi Khairo", "Gharo", "Ghazni", "Ghotki",
    "Gilgit", "Gojra", "Gujar Khan", "Gujranwala", "Gujrat", "Gwadar", "Hafizabad", "Hala",
    "Hangu", "Haroonabad", "Haripur", "Hasan Abdal", "Hasilpur", "Hattar", "Haveli",
    "Haveli Lakha", "Hingorja", "Hub", "Hyderabad", "Islamabad", "Jacobabad", "Jahanian",
    "Jalalpur Jattan", "Jalalpur Pirwala", "Jampur", "Jamshoro", "Jaranwala", "Jatoi",
    "Jauharabad", "Jhang", "Jhelum", "Johi", "Kabirwala", "Kabul", "Kadhan", "Kahror Pakka",
    "Kahuta", "Kalabagh", "Kalat", "Kamalia", "Kamber", "Kandhkot", "Kandiaro", "Karak",
    "Karachi", "Karianwala", "Karor", "Kashmore", "Kasur", "Kazi Ahmed", "Khairpur",
    "Khanewal", "Khanpur", "Kharan", "Kharian", "Khipro", "Khot", "Khushab", "Khuzdar",
    "Killa Abdullah", "Killa Saifullah", "Kot Addu", "Kot Diji", "Kot Ghulam Muhammad",
    "Kot Radha Kishan", "Kotli", "Kohat", "Kunri", "Lahore", "Lakki Marwat", "Lala Musa",
    "Lalamusa", "Larkana", "Layyah", "Lodhran", "Loralai", "Mailsi", "Makhdoom", "Malakand",
    "Malakwal", "Mandi Bahauddin", "Mangla", "Mardan", "Matiari", "Mehar", "Mehrabpur",
    "Mian Channu", "Mianwali", "Mirpur", "Mirpur Khas", "Mirpur Mathelo", "Mithi", "Moro",
    "Multan", "Muridke", "Murree", "Muzaffarabad", "Muzaffargarh", "Nankana Sahib",
    "Narowal", "Nasirabad", "Naudero", "Naushahro Feroze", "Nawabshah", "Nazimabad",
    "Neelum", "New Bong", "Noorabad", "Nowshera", "Nushki", "Okara", "Orakzai", "Pad Idan",
    "Pakpattan", "Panjgur", "Pasni", "Pattoki", "Peshawar", "Pir Mahal", "Pishin", "Qambar",
    "Qila Didar Singh", "Quetta", "Rabwah", "Rahim Yar Khan", "Rajanpur", "Rato Dero",
    "Rawalakot", "Rawalpindi", "Renala Khurd", "Risalpur", "Rohri", "Saddar", "Sadiqabad",
    "Sahiwal", "Saidu Sharif", "Sakrand", "Samara", "Sambrial", "Sanghar", "Sangla Hill",
    "Sann", "Sarai Alamgir", "Sargodha", "Sehwan", "Shabqadar", "Shahdad Kot", "Shahdadpur",
    "Shahkot", "Shahpur Chakar", "Shakargarh", "Shangla", "Sharaqpur", "Sheikhupura",
    "Shikarpur", "Shujaabad", "Sialkot", "Sibi", "Sihala", "Sillanwali", "Sita Road",
    "Skardu", "Sohawa", "Sukkur", "Swabi", "Swat", "Talagang", "Tando Adam", "Tando Allahyar",
    "Tando Muhammad Khan", "Tank", "Taru Jabba", "Taunsa", "Taxila", "Tharparkar", "Thatta",
    "Thul", "Toba Tek Singh", "Tordher", "Turbat", "Ubauro", "Umarkot", "Upper Dir",
    "Usta Muhammad", "Vehari", "Wah Cantonment", "Wana", "Warburton", "Wazirabad", "Waziristan",
    "Yazman", "Zafarwal", "Zahir Pir", "Zhob",
]


class Command(BaseCommand):
    help = 'Seeds countries and Pakistani cities'

    def handle(self, *args, **options):
        pk, _ = Country.objects.get_or_create(code='PK', defaults={'name': 'Pakistan'})
        for code, name in COUNTRIES:
            Country.objects.get_or_create(code=code, defaults={'name': name})
        self.stdout.write(self.style.SUCCESS(f'Seeded {Country.objects.count()} countries'))

        created = 0
        for name in PAKISTAN_CITIES:
            _, is_new = City.objects.get_or_create(
                name_ascii=name.lower(),
                defaults={'name': name, 'name_ascii': name.lower(), 'country': pk}
            )
            if is_new:
                created += 1
        # Link existing cities to Pakistan if not set
        City.objects.filter(country__isnull=True).update(country=pk)
        self.stdout.write(self.style.SUCCESS(f'Seeded {created} new cities (total: {City.objects.count()})'))
