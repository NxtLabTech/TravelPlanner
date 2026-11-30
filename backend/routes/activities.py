from flask import Blueprint, jsonify, request

from database import get_db
from models import activity_to_dict, find_activity, find_overlapping_activity, find_trip
from validation import parse_id, validate_activity

bp = Blueprint("activities", __name__, url_prefix="/api")


def overlap_error(other):
    other = activity_to_dict(other)
    if other["end_time"]:
        end_display = (
            f"{other['end_time']} ({other['end_date']})"
            if other["end_date"] and other["end_date"] != other["date"]
            else other["end_time"]
        )
        times = f"{other['time']}–{end_display}"
    else:
        times = other["time"]
    return jsonify(error=f'Overlaps with "{other["title"]}" ({times})'), 409


@bp.get("/trips/<trip_id>/activities")
def list_activities(trip_id):
    trip_id = parse_id(trip_id)
    if trip_id is None:
        return jsonify(error="Invalid trip id"), 400
    if find_trip(trip_id) is None:
        return jsonify(error="Trip not found"), 404

    rows = get_db().execute(
        "SELECT * FROM activities WHERE trip_id = ? ORDER BY date, time, id", (trip_id,)
    ).fetchall()
    return jsonify([activity_to_dict(row) for row in rows])


@bp.post("/trips/<trip_id>/activities")
def create_activity(trip_id):
    trip_id = parse_id(trip_id)
    if trip_id is None:
        return jsonify(error="Invalid trip id"), 400
    trip = find_trip(trip_id)
    if trip is None:
        return jsonify(error="Trip not found"), 404

    activity, error = validate_activity(request.get_json(silent=True), trip)
    if error:
        return jsonify(error=error), 400
    other = find_overlapping_activity(trip_id, activity)
    if other is not None:
        return overlap_error(other)

    db = get_db()
    cursor = db.execute(
        """INSERT INTO activities (trip_id, title, date, time, duration_minutes, location, notes)
           VALUES (:trip_id, :title, :date, :time, :duration_minutes, :location, :notes)""",
        {**activity, "trip_id": trip_id},
    )
    db.commit()
    return jsonify(activity_to_dict(find_activity(cursor.lastrowid))), 201


@bp.put("/activities/<activity_id>")
def update_activity(activity_id):
    activity_id = parse_id(activity_id)
    if activity_id is None:
        return jsonify(error="Invalid activity id"), 400
    existing = find_activity(activity_id)
    if existing is None:
        return jsonify(error="Activity not found"), 404

    trip = find_trip(existing["trip_id"])
    activity, error = validate_activity(request.get_json(silent=True), trip)
    if error:
        return jsonify(error=error), 400
    other = find_overlapping_activity(existing["trip_id"], activity, exclude_id=activity_id)
    if other is not None:
        return overlap_error(other)

    db = get_db()
    db.execute(
        """UPDATE activities SET title = :title, date = :date, time = :time,
           duration_minutes = :duration_minutes, location = :location, notes = :notes WHERE id = :id""",
        {**activity, "id": activity_id},
    )
    db.commit()
    return jsonify(activity_to_dict(find_activity(activity_id)))


@bp.delete("/activities/<activity_id>")
def delete_activity(activity_id):
    activity_id = parse_id(activity_id)
    if activity_id is None:
        return jsonify(error="Invalid activity id"), 400
    if find_activity(activity_id) is None:
        return jsonify(error="Activity not found"), 404

    db = get_db()
    db.execute("DELETE FROM activities WHERE id = ?", (activity_id,))
    db.commit()
    return jsonify(message="Activity deleted")
