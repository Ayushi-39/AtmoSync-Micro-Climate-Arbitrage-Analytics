print("AtmoSync test started!")

from app.data.cities import CITIES

print("Total cities:", len(CITIES))

for city in CITIES:
    print(city["city"], city["state"], city["latitude"], city["longitude"])

print("Test completed!")