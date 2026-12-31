from datetime import date

from database import get_db

TRIP_STATUSES = ("upcoming", "ongoing", "completed")


def get_trip_status(start_date, end_date):
    today = date.today().isoformat()
    if today < start_date:
        return "upcoming"
    if today > end_date:
        return "completed"
    return "ongoing"


def get_trip_destinations(trip_id):
    rows = get_db().execute(
        "SELECT name FROM trip_destinations WHERE trip_id = ? ORDER BY position, id",
        (trip_id,),
    ).fetchall()
    return [row["name"] for row in rows]


def get_destinations_by_trip_ids(trip_ids):
    if not trip_ids:
        return {}
    placeholders = ",".join("?" for _ in trip_ids)
    rows = get_db().execute(
        f"""SELECT trip_id, name FROM trip_destinations
            WHERE trip_id IN ({placeholders})
            ORDER BY trip_id, position, id""",
        trip_ids,
    ).fetchall()
    grouped = {}
    for row in rows:
        grouped.setdefault(row["trip_id"], []).append(row["name"])
    return grouped


def replace_trip_destinations(db, trip_id, destinations):
    db.execute("DELETE FROM trip_destinations WHERE trip_id = ?", (trip_id,))
    db.executemany(
        "INSERT INTO trip_destinations (trip_id, name, position) VALUES (?, ?, ?)",
        [(trip_id, name, index) for index, name in enumerate(destinations)],
    )


def trip_to_dict(row, destinations=None):
    trip = dict(row)
    if destinations is None:
        destinations = get_trip_destinations(trip["id"])
    if not destinations and trip.get("destination"):
        destinations = [trip["destination"]]
    trip["destinations"] = destinations
    trip["status"] = get_trip_status(trip["start_date"], trip["end_date"])
    return trip


def find_trip(trip_id):
    return get_db().execute("SELECT * FROM trips WHERE id = ?", (trip_id,)).fetchone()


def find_activity(activity_id):
    return get_db().execute("SELECT * FROM activities WHERE id = ?", (activity_id,)).fetchone()
