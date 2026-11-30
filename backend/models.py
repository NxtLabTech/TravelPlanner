from datetime import date, datetime, timedelta

from database import get_db

TRIP_STATUSES = ("upcoming", "ongoing", "completed")


def get_trip_status(start_date, end_date):
    today = date.today().isoformat()
    if today < start_date:
        return "upcoming"
    if today > end_date:
        return "completed"
    return "ongoing"


def trip_to_dict(row):
    trip = dict(row)
    trip["status"] = get_trip_status(trip["start_date"], trip["end_date"])
    return trip


def find_trip(trip_id):
    return get_db().execute("SELECT * FROM trips WHERE id = ?", (trip_id,)).fetchone()


def find_activity(activity_id):
    return get_db().execute("SELECT * FROM activities WHERE id = ?", (activity_id,)).fetchone()


def parse_activity_start(activity_date, start_time):
    if not activity_date or not start_time:
        return None
    return datetime.strptime(f"{activity_date} {start_time}", "%Y-%m-%d %H:%M")


def get_activity_window(activity_date, start_time, duration_minutes):
    start = parse_activity_start(activity_date, start_time)
    if start is None or duration_minutes is None:
        return None
    return start, start + timedelta(minutes=duration_minutes)


def get_end_datetime(activity_date, start_time, duration_minutes):
    window = get_activity_window(activity_date, start_time, duration_minutes)
    if window is None:
        return None, None
    _, end = window
    return end.strftime("%H:%M"), end.date().isoformat()


def activity_to_dict(row):
    activity = dict(row)
    end_time, end_date = get_end_datetime(
        activity["date"], activity["time"], activity["duration_minutes"]
    )
    activity["end_time"] = end_time
    activity["end_date"] = end_date
    return activity


def activity_bounds(activity):
    # An activity without a duration occupies only its start timestamp.
    start = parse_activity_start(activity["date"], activity["time"])
    if start is None:
        return None, None
    duration = activity["duration_minutes"]
    end = start + timedelta(minutes=duration) if duration is not None else None
    return start, end


def spans_overlap(first_start, first_end, second_start, second_end):
    if first_end is not None and second_end is not None:
        return first_start < second_end and second_start < first_end
    if first_end is not None:
        return first_start <= second_start < first_end
    if second_end is not None:
        return second_start <= first_start < second_end
    return first_start == second_start


def find_overlapping_activity(trip_id, activity, exclude_id=None):
    """Return another activity on the same trip whose time window overlaps."""
    first_start, first_end = activity_bounds(activity)
    if first_start is None:
        return None
    rows = get_db().execute(
        """SELECT * FROM activities
           WHERE trip_id = ? AND time != '' AND id IS NOT ?
           ORDER BY date, time, id""",
        (trip_id, exclude_id),
    ).fetchall()
    for row in rows:
        second_start, second_end = activity_bounds(row)
        if second_start is not None and spans_overlap(first_start, first_end, second_start, second_end):
            return row
    return None
