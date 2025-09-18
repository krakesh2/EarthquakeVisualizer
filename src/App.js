import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './index.css';

const USGS_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';

export default function App() {
  const [quakes, setQuakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [minMag, setMinMag] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchQuakes() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(USGS_URL);
        if (!res.ok) throw new Error('Network response was not ok');
        const data = await res.json();
        if (!cancelled) {
          const features = (data.features || []).map((f) => ({
            id: f.id,
            mag: f.properties.mag,
            place: f.properties.place,
            time: f.properties.time,
            url: f.properties.url,
            coords: [f.geometry.coordinates[1], f.geometry.coordinates[0]],
            depth: f.geometry.coordinates[2]
          }));
          setQuakes(features);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchQuakes();
    // refresh every 5 minutes while app is open
    const id = setInterval(fetchQuakes, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const filtered = useMemo(() => quakes.filter(q => (q.mag || 0) >= minMag).sort((a,b)=> (b.mag||0)-(a.mag||0)), [quakes, minMag]);

  return (
    <div className="app">
      <header className="header">
        <h1>Earthquake Visualizer</h1>
        <p className="subtitle">Recent earthquakes (past 24 hours) · data from USGS · live-refresh every 5 min</p>
      </header>

      <main className="main">
        <aside className="controls">
          <label>
            Min magnitude: <strong>{minMag}</strong>
          </label>
          <input
            type="range"
            min="0"
            max="8"
            step="0.1"
            value={minMag}
            onChange={(e) => setMinMag(Number(e.target.value))}
          />

          <div className="stats">
            <div>Total quakes: <strong>{quakes.length}</strong></div>
            <div>Showing: <strong>{filtered.length}</strong></div>
            <div>Last update: <strong>{new Date().toLocaleString()}</strong></div>
          </div>

          {loading && <div className="notice">Loading earthquakes…</div>}
          {error && <div className="error">Error: {error}</div>}

          <div className="list">
            {filtered.slice(0, 50).map(q => (
              <div key={q.id} className="list-item">
                <div className="row">
                  <div className="mag">{q.mag?.toFixed(1)}</div>
                  <div className="place">{q.place}</div>
                </div>
                <div className="row small">
                  <div>{new Date(q.time).toLocaleString()}</div>
                  <a href={q.url} target="_blank" rel="noreferrer">Details</a>
                </div>
              </div>
            ))}
            {filtered.length === 0 && !loading && <div className="notice">No earthquakes match the filter.</div>}
          </div>
        </aside>

        <section className="mapwrap">
          <MapContainer center={[20,0]} zoom={2} scrollWheelZoom={true} style={{height:'100%', width:'100%'}}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {filtered.map(q => {
              const mag = q.mag || 0;
              const radius = Math.max(4, mag * 4);
              const color = mag >= 5 ? '#d73027' : mag >= 3 ? '#fc8d59' : '#fee08b';
              return (
                <CircleMarker key={q.id} center={q.coords} radius={radius} pathOptions={{color, fillColor: color, fillOpacity: 0.6}}>
                  <Popup>
                    <div style={{minWidth:200}}>
                      <h3>{q.place}</h3>
                      <div><strong>Magnitude:</strong> {q.mag}</div>
                      <div><strong>Depth:</strong> {q.depth} km</div>
                      <div><strong>Time:</strong> {new Date(q.time).toLocaleString()}</div>
                      <div style={{marginTop:8}}><a href={q.url} target="_blank" rel="noreferrer">More details on USGS</a></div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </section>
      </main>

      <footer className="footer">Built for the UI Take-Home Challenge · data from USGS · React + react-leaflet</footer>
    </div>
  );
}
