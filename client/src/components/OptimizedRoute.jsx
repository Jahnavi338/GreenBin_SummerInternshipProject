import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { GoogleMap, LoadScript, Marker, Polyline } from '@react-google-maps/api';

const mapContainerStyle = {
  height: '500px',
  width: '100%',
};

const center = {
  lat: 16.75,
  lng: 80.85,
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
};

const OptimizedRoute = () => {
  const [startLocation, setStartLocation] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [bins, setBins] = useState([]);
  const [optimizedRoute, setOptimizedRoute] = useState([]);
  const [totalDistance, setTotalDistance] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch bins once (from backend)
  useEffect(() => {
    const fetchBins = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('http://localhost:5000/api/bins', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBins(res.data);
      } catch (err) {
        console.error('Error fetching bins:', err);
        alert('Failed to fetch bins.');
      }
    };
    fetchBins();
  }, []);

  // Fetch optimized route from backend
  const fetchRoute = async (start) => {
    if (!start || bins.length === 0) return;
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('User not logged in');

      // Add startLocation to bins list
      const binsWithStart = [
        { _id: 'start', coordinates: start }, 
        ...bins,
      ];

      const res = await axios.post(
        'http://localhost:5000/api/route/optimized',
        { bins: binsWithStart },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.optimizedRoute?.length > 0) {
        setOptimizedRoute(res.data.optimizedRoute);
        setTotalDistance(res.data.totalApproxDistanceKm || null);
      } else if (res.data.message) {
        alert(res.data.message);
        setOptimizedRoute([]);
        setTotalDistance(null);
      }
    } catch (err) {
      console.error('Error fetching optimized route:', err);
      alert('Failed to fetch route.');
      setOptimizedRoute([]);
      setTotalDistance(null);
    } finally {
      setLoading(false);
    }
  };

  // Convert location name to coordinates
  const handleLocationSearch = async () => {
    if (!locationName) return;

    setLoading(true);
    try {
      const res = await axios.get(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          locationName
        )}&format=json&limit=1`
      );

      if (res.data.length === 0) {
        alert('Location not found. Please try again.');
        setLoading(false);
        return;
      }

      const loc = {
        lat: parseFloat(res.data[0].lat),
        lng: parseFloat(res.data[0].lon),
      };
      setStartLocation(loc);
      fetchRoute(loc);
    } catch (err) {
      console.error('Error fetching coordinates:', err);
      alert('Failed to get location coordinates.');
    } finally {
      setLoading(false);
    }
  };

  //  Handle map click
  const handleMapClick = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    const start = { lat, lng };
    setStartLocation(start);
    fetchRoute(start);
  };

  // Build polyline path
  const polylinePath = startLocation
    ? [startLocation, ...optimizedRoute.map((bin) => ({
        lat: bin.coordinates?.lat || bin.lat,
        lng: bin.coordinates?.lng || bin.lng,
      }))]
    : [];

  return (
    <div className="max-w-6xl mx-auto bg-white rounded-xl shadow p-6">
      <h1 className="text-2xl font-semibold mb-4">Optimized Route</h1>

      {/* Location input */}
      <div className="mb-4 flex gap-2">
        <input
          type="text"
          placeholder="Enter start location..."
          value={locationName}
          onChange={(e) => setLocationName(e.target.value)}
          className="flex-1 border border-gray-300 px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <button
          onClick={handleLocationSearch}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
        >
          Go
        </button>
      </div>

      {startLocation && (
        <p className="mb-2 text-blue-600">
          Start Location: {startLocation.lat.toFixed(5)}, {startLocation.lng.toFixed(5)}
        </p>
      )}

      {loading ? (
        <p>Loading route...</p>
      ) : optimizedRoute.length === 0 ? (
        <p className="text-red-500">Select a start location to see the route.</p>
      ) : (
        <div className="mb-4 text-green-600 font-medium">
          Total Approx. Distance: {totalDistance ?? 'N/A'} km
        </div>
      )}

      <LoadScript googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={startLocation || center}
          zoom={13}
          options={mapOptions}
          onClick={handleMapClick}
        >
          {/* Start Marker */}
          {startLocation && (
            <Marker
              position={startLocation}
              label="Start"
              icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' }}
            />
          )}

          {/* Bin Markers */}
          {optimizedRoute.map((bin, index) => (
            <Marker
              key={bin._id || index}
              position={{
                lat: bin.coordinates?.lat || bin.lat,
                lng: bin.coordinates?.lng || bin.lng,
              }}
              label={(index + 1).toString()}
              title={`${bin.location || 'Bin'} (${bin.fillLevel || 'N/A'})`}
            />
          ))}

          {/* Route Polyline */}
          {polylinePath.length > 1 && (
            <Polyline
              path={polylinePath}
              options={{ strokeColor: '#1E90FF', strokeOpacity: 0.8, strokeWeight: 4 }}
            />
          )}
        </GoogleMap>
      </LoadScript>
    </div>
  );
};

export default OptimizedRoute;
