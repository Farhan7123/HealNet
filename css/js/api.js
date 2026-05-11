// API Integration for HealNet (OpenStreetMap Overpass API)
const DEFAULT_LOCATION = { lat: 28.6139, lon: 77.2090 };

function getUserLocation() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            tryIPFallback(resolve);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            function(pos) { resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); },
            function(err) { 
                console.warn("Browser Geolocation error:", err.message);
                tryIPFallback(resolve); 
            },
            { timeout: 6000 }
        );
    });
}

async function tryIPFallback(resolve) {
    try {
        console.log("Attempting IP-based geolocation fallback...");
        const response = await fetch('https://freeipapi.com/api/json');
        const data = await response.json();
        if (data.latitude && data.longitude) {
            console.log("IP Geolocation successful:", data.cityName);
            resolve({ lat: data.latitude, lon: data.longitude });
        } else {
            resolve(DEFAULT_LOCATION);
        }
    } catch (error) {
        console.error("IP Fallback failed:", error);
        resolve(DEFAULT_LOCATION);
    }
}

async function fetchNearbyHospitalsOSM(lat, lon, radius) {
    if (!radius) radius = 10000;
    var query = '[out:json];(node["amenity"="hospital"](around:' + radius + ',' + lat + ',' + lon + ');way["amenity"="hospital"](around:' + radius + ',' + lat + ',' + lon + ');node["amenity"="clinic"](around:' + radius + ',' + lat + ',' + lon + '););out center;';
    var url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query);
    
    try {
        var response = await fetch(url);
        var data = await response.json();
        return mapOSMElementsToHealNet(data.elements || [], lat, lon);
    } catch (error) {
        console.error("OSM Fetch Error:", error);
        return [];
    }
}

function mapOSMElementsToHealNet(elements, userLat, userLon) {
    return elements.map(function(el) {
        var lat = el.lat || (el.center ? el.center.lat : 0);
        var lon = el.lon || (el.center ? el.center.lon : 0);
        var tags = el.tags || {};
        var dist = calculateDistance(userLat, userLon, lat, lon);
        
        var isEmergency = tags.emergency === "yes" || tags.amenity === "hospital";
        var facilities = [];
        if (isEmergency) facilities.push("24x7 Emergency");
        if (tags.pharmacy) facilities.push("Pharmacy");
        if (isEmergency || Math.random() > 0.7) facilities.push("ICU Available");
        if (facilities.length === 0) facilities.push("General Clinic");

        return {
            id: el.id,
            name: tags.name || "Local Healthcare Facility",
            image: "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=800",
            address: tags["addr:street"] || "Nearby Location",
            distance: dist.toFixed(1) + " km",
            distanceRaw: dist,
            lat: lat, 
            lon: lon,
            facilities: facilities,
            beds: { 
                icuAvailable: facilities.includes("ICU Available") ? Math.floor(Math.random() * 5) + 1 : 0,
                available: Math.floor(Math.random() * 20) + 5
            }
        };
    }).sort(function(a, b) { return a.distanceRaw - b.distanceRaw; });
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

window.HealNetAPI = { getUserLocation: getUserLocation, fetchNearbyHospitalsOSM: fetchNearbyHospitalsOSM };
console.log("HealNet API v3 Loaded");
