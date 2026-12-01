import { useEffect, useState } from "react";

function buildOsmEmbedUrl(latitude, longitude) {
  const lonDelta = 0.08;
  const latDelta = 0.05;
  const bbox = [
    longitude - lonDelta,
    latitude - latDelta,
    longitude + lonDelta,
    latitude + latDelta,
  ].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

export default function DestinationMap({ destination }) {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = destination?.trim();
    if (!query) {
      setCoords(null);
      setError("Map location could not be found for this destination.");
      setLoading(false);
      return;
    }

    let ignore = false;
    setLoading(true);
    setError("");

    fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&format=json`)
      .then((res) => {
        if (!res.ok) throw new Error("Geocoding failed");
        return res.json();
      })
      .then((data) => {
        if (ignore) return;
        const first = data?.results?.[0];
        if (!first || typeof first.latitude !== "number" || typeof first.longitude !== "number") {
          setCoords(null);
          setError("Map location could not be found for this destination.");
        } else {
          setCoords({ latitude: first.latitude, longitude: first.longitude, label: first.name || query });
        }
        setLoading(false);
      })
      .catch(() => {
        if (ignore) return;
        setCoords(null);
        setError("Map location could not be found for this destination.");
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [destination]);

  return (
    <section aria-labelledby="map-heading" className="mt-6 rounded border border-gray-200 bg-white p-4">
      <h2 id="map-heading" className="text-lg font-semibold">
        Destination Map
      </h2>

      {loading && <p className="mt-2 text-sm text-gray-500">Loading map...</p>}
      {!loading && error && <p className="mt-2 text-sm text-gray-600">{error}</p>}

      {!loading && coords && (
        <div className="mt-3">
          <iframe
            title={`Map of ${coords.label}`}
            src={buildOsmEmbedUrl(coords.latitude, coords.longitude)}
            className="h-64 w-full rounded border border-gray-200 sm:h-80"
            loading="lazy"
          />
          <p className="mt-2 text-xs text-gray-500">
            Showing {coords.label} ({coords.latitude.toFixed(2)}, {coords.longitude.toFixed(2)})
          </p>
        </div>
      )}
    </section>
  );
}
