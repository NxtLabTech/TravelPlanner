import argparse
from datetime import date, timedelta

from app import create_app
from database import get_db
from validation import validate_activity, validate_trip

# name, destination, start and end (days from today), budget, activity
SAMPLE_TRIPS = [
    ("Goa Beach Break", "Goa", -30, -26, 20000, "Visit Baga Beach"),
    ("Jaipur Heritage Tour", "Jaipur", -12, -9, 15000, "See Amber Fort"),
    ("Manali Getaway", "Manali", -1, 3, 25000, "Walk around Old Manali"),
    ("Kerala Backwaters", "Alleppey", 0, 4, 30000, "Houseboat ride"),
    ("Ladakh Road Trip", "Leh", 20, 27, 45000, "Drive to Pangong Lake"),
    ("Rishikesh Weekend", "Rishikesh", 40, 42, 8000, "River rafting"),
]


def check(result):
    data, error = result
    if error:
        raise ValueError(error)
    return data


def add_trips(db):
    today = date.today()
    for name, destination, start, end, budget, title in SAMPLE_TRIPS:
        trip = check(validate_trip({
            "name": name,
            "destination": destination,
            "start_date": (today + timedelta(days=start)).isoformat(),
            "end_date": (today + timedelta(days=end)).isoformat(),
            "budget": budget,
        }))
        cursor = db.execute(
            """INSERT INTO trips (name, destination, start_date, end_date, budget, description)
               VALUES (:name, :destination, :start_date, :end_date, :budget, :description)""",
            trip,
        )
        activity = check(validate_activity(
            {"title": title, "date": trip["start_date"], "time": "10:00"}, trip
        ))
        db.execute(
            """INSERT INTO activities (trip_id, title, date, time, location, notes)
               VALUES (:trip_id, :title, :date, :time, :location, :notes)""",
            {**activity, "trip_id": cursor.lastrowid},
        )
    db.commit()


def main(args=None):
    parser = argparse.ArgumentParser(description="Add sample trips to the database.")
    parser.add_argument("--force", action="store_true", help="add even if trips exist")
    options = parser.parse_args(args)

    app = create_app()  # uses DATABASE_PATH if it is set
    with app.app_context():
        db = get_db()
        if not options.force and db.execute("SELECT COUNT(*) FROM trips").fetchone()[0]:
            print("The database already has trips. Use --force to add samples anyway.")
            return
        add_trips(db)
        print(f"Added {len(SAMPLE_TRIPS)} sample trips.")


if __name__ == "__main__":
    main()