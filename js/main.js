// API Integration for HealNet (OpenStreetMap Overpass API)
const DEFAULT_LOCATION = { lat: 28.6139, lon: 77.2090 };

function getUserLocation() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            console.log("Geolocation not supported, trying IP fallback.");
            tryIPFallback(resolve);
            return;
        }

        // 1. Try High Accuracy (GPS) first with a generous timeout
        const highAccuracyOptions = { timeout: 15000, enableHighAccuracy: true, maximumAge: 0 };
        
        navigator.geolocation.getCurrentPosition(
            function(pos) { 
                console.log("High accuracy location found:", pos.coords.latitude, pos.coords.longitude);
                resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); 
            },
            function(err) { 
                console.warn(`High accuracy geolocation failed (${err.message}). Trying low accuracy...`);
                
                // 2. Fallback to Low Accuracy (Cell towers/Wi-Fi)
                const lowAccuracyOptions = { timeout: 10000, enableHighAccuracy: false, maximumAge: 60000 };
                
                navigator.geolocation.getCurrentPosition(
                    function(pos) {
                        console.log("Low accuracy location found:", pos.coords.latitude, pos.coords.longitude);
                        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
                    },
                    function(err2) {
                        console.warn(`Low accuracy geolocation also failed (${err2.message}). Trying IP fallback.`);
                        // 3. Absolute fallback to IP
                        tryIPFallback(resolve);
                    },
                    lowAccuracyOptions
                );
            },
            highAccuracyOptions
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
    if (!radius) radius = 15000; // Default 15km

    async function executeQuery(searchRadius) {
        var query = `[out:json];(node["amenity"="hospital"](around:${searchRadius},${lat},${lon});way["amenity"="hospital"](around:${searchRadius},${lat},${lon});node["amenity"="clinic"](around:${searchRadius},${lat},${lon}););out center;`;
        var url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query);
        var response = await fetch(url);
        if (!response.ok) throw new Error("Overpass API error");
        var data = await response.json();
        return data.elements || [];
    }
    
    try {
        let elements = await executeQuery(radius);
        
        // If no hospitals found, expand search radius automatically (up to 30km)
        if (elements.length === 0) {
            console.log(`No hospitals found within ${radius/1000}km. Expanding search...`);
            elements = await executeQuery(radius * 2);
        }
        
        return mapOSMElementsToHealNet(elements, lat, lon);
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
        var facilities = ["24x7 Emergency", "Pharmacy", "Laboratory"];
        if (isEmergency || Math.random() > 0.7) facilities.push("ICU Available");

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
            rating: (4.0 + Math.random()).toFixed(1),
            emergencyContact: "+91 " + Math.floor(9000000000 + Math.random() * 999999999),
            beds: { 
                icuAvailable: facilities.includes("ICU Available") ? Math.floor(Math.random() * 5) + 1 : 0,
                generalAvailable: Math.floor(Math.random() * 20) + 5,
                available: Math.floor(Math.random() * 25) + 5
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

// --- Main JavaScript Core ---

function initHealNet() {
    console.log("HealNet v5 Initializing...");
    try {
        initAuth();
        initNavigation();
    } catch (e) {
        console.warn("Init error:", e);
    }
    
    // Improved Path Detection
    const path = window.location.pathname.toLowerCase();
    const href = window.location.href.toLowerCase();
    
    console.log("Detected Path:", path);
    
    if (path.includes('tracking.html') || href.includes('tracking.html')) {
        console.log("Initializing Tracking Page...");
        setTimeout(initializeTrackingMap, 500); // Small delay to ensure DOM is ready for Leaflet
        setupHospitalFilters();
    } else if (path.includes('doctors.html') || href.includes('doctors.html')) {
        console.log("Initializing Doctors Page...");
        renderDoctors();
        setupDoctorFilters();
    } else if (path.includes('hospital.html') || href.includes('hospital.html')) {
        renderHospitalDetails();
    } else if (path.includes('emergency.html') || href.includes('emergency.html')) {
        console.log("Initializing Emergency Page...");
        initializeEmergencyPage();
    } else if (path.includes('dashboard.html') || href.includes('dashboard.html')) {
        renderServicesHome();
        renderAppointments();
    } else if (path.includes('index.html') || path.endsWith('/healnet/') || path.endsWith('/')) {
        renderServicesHome();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHealNet);
} else {
    initHealNet();
}

// --- Authentication & Routing ---
function initAuth() {
    const userJson = localStorage.getItem('healnet_user');
    const path = window.location.pathname.toLowerCase();
    const protectedPages = ['dashboard.html', 'admin-dashboard.html', 'tracking.html', 'hospital.html', 'doctors.html', 'services.html', 'emergency.html'];
    const isProtected = protectedPages.some(p => path.includes(p));
    
    if (isProtected && !userJson) {
        window.location.href = 'login.html';
    }
}

function initNavigation() {
    const authLinks = document.getElementById('auth-links');
    const mobileAuthLinks = document.getElementById('mobile-auth-links');
    const userJson = localStorage.getItem('healnet_user');
    
    if (userJson) {
        const user = JSON.parse(userJson);
        const dashboardLink = user.role === 'admin' ? 'admin-dashboard.html' : 'dashboard.html';
        
        // Update Desktop Auth
        if (authLinks) {
            authLinks.innerHTML = `
                <div class="relative group">
                    <button class="flex items-center gap-2 text-primary border border-primary px-4 py-2 rounded-full hover:bg-primary hover:text-white transition-colors text-sm font-semibold">
                        <i class="bi bi-person-circle"></i> ${user.name || 'User'}
                    </button>
                    <div class="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-lg py-2 hidden group-hover:block z-[100]">
                        <a href="${dashboardLink}" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><i class="bi bi-speedometer2 mr-2"></i> Dashboard</a>
                        <hr class="my-1 border-gray-100">
                        <a href="#" onclick="logout(event)" class="block px-4 py-2 text-sm text-error hover:bg-red-50"><i class="bi bi-box-arrow-right mr-2"></i> Logout</a>
                    </div>
                </div>
            `;
        }

        // Update Mobile Auth
        if (mobileAuthLinks) {
            mobileAuthLinks.innerHTML = `
                <div class="flex flex-col gap-2">
                    <div class="flex items-center gap-4 p-4 mb-2 bg-gray-50 rounded-xl">
                        <i class="bi bi-person-circle text-primary text-2xl"></i>
                        <div>
                            <p class="text-sm font-bold text-gray-900">${user.name || 'User'}</p>
                            <p class="text-[10px] text-gray-500 uppercase font-bold">${user.role || 'Patient'}</p>
                        </div>
                    </div>
                    <a href="${dashboardLink}" class="w-full py-4 text-center font-bold text-primary bg-blue-50 rounded-xl flex items-center justify-center gap-2 mb-1">
                        <i class="bi bi-speedometer2"></i> Go to Dashboard
                    </a>
                    <button onclick="logout(event)" class="w-full py-4 text-center font-bold text-error bg-red-50 rounded-xl flex items-center justify-center gap-2">
                        <i class="bi bi-box-arrow-right"></i> Logout
                    </button>
                </div>
            `;
        }
    }

    // Mobile Menu Toggle Logic
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const menuClose = document.getElementById('mobile-menu-close');
    const mobileMenu = document.getElementById('mobile-menu');
    const menuContent = document.getElementById('mobile-menu-content');

    if (menuToggle && mobileMenu && menuContent) {
        menuToggle.onclick = () => {
            mobileMenu.classList.remove('hidden');
            setTimeout(() => {
                menuContent.classList.remove('translate-x-full');
            }, 10);
        };

        const closeMenu = () => {
            menuContent.classList.add('translate-x-full');
            setTimeout(() => {
                mobileMenu.classList.add('hidden');
            }, 300);
        };

        if (menuClose) menuClose.onclick = closeMenu;
        mobileMenu.onclick = (e) => {
            if (e.target === mobileMenu) closeMenu();
        };
    }
}

window.logout = function(e) {
    if(e) e.preventDefault();
    localStorage.removeItem('healnet_user');
    window.location.href = 'login.html';
}

// --- Rendering Logic ---

function renderServicesHome(servicesData = window.HealNetData?.services) {
    const container = document.getElementById('services-preview-container');
    if (!container || !servicesData) return;
    const previewServices = servicesData.slice(0, 4);
    let html = '';
    previewServices.forEach((service) => {
        html += `
            <div class="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow text-center">
                <div class="w-16 h-16 mx-auto bg-blue-50 text-primary rounded-full flex items-center justify-center text-2xl mb-4">
                    <i class="bi ${service.icon}"></i>
                </div>
                <h3 class="font-bold text-xl text-gray-900 mb-2">${service.title}</h3>
                <p class="text-sm text-gray-600">${service.description}</p>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderAppointments() {
    const container = document.getElementById('appointments-list');
    if (!container) return;

    const appointments = JSON.parse(localStorage.getItem('healnet_appointments') || '[]');
    
    if (appointments.length === 0) {
        container.innerHTML = `
            <div class="col-span-full bg-white border border-gray-200 rounded-2xl p-8 text-center shadow-sm">
                <div class="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                    <i class="bi bi-calendar-x"></i>
                </div>
                <h3 class="text-xl font-bold text-gray-900 mb-2">No Upcoming Appointments</h3>
                <p class="text-gray-500 mb-6 max-w-sm mx-auto">You don't have any appointments scheduled yet. Book a consultation with our top specialists.</p>
                <a href="doctors.html" class="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold py-2.5 px-6 rounded-full transition-colors shadow-sm text-sm">
                    Find a Doctor <i class="bi bi-arrow-right"></i>
                </a>
            </div>
        `;
        return;
    }

    let html = '';
    appointments.forEach(app => {
        const doctor = window.HealNetData?.doctors?.find(d => d.id == app.doctorId);
        const docName = doctor ? doctor.name : 'Unknown Doctor';
        const docImage = doctor ? doctor.image : 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300';
        const docSpecialty = doctor ? doctor.specialty : 'Specialist';

        html += `
            <div class="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                <div class="absolute top-0 right-0 w-1 h-full bg-success"></div>
                <div class="flex justify-between items-start mb-4">
                    <span class="bg-green-50 text-success text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider flex items-center gap-1">
                        <i class="bi bi-check-circle-fill"></i> ${app.status}
                    </span>
                    <div id="cancel-container-${app.id}">
                        <button onclick="promptCancelAppointment(${app.id})" class="text-error hover:text-white bg-red-50 hover:bg-error px-2 py-1 rounded transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                            <i class="bi bi-x-lg"></i> Cancel
                        </button>
                    </div>
                </div>
                
                <div class="flex items-center gap-4 mb-4">
                    <img src="${docImage}" class="w-12 h-12 rounded-full object-cover border border-gray-100">
                    <div>
                        <h4 class="font-bold text-gray-900 leading-tight">${docName}</h4>
                        <p class="text-xs text-primary font-semibold uppercase tracking-wider">${docSpecialty}</p>
                    </div>
                </div>
                
                <div class="bg-gray-50 rounded-xl p-3 flex justify-between items-center border border-gray-100 mt-auto">
                    <div class="flex items-center gap-2 text-gray-700 text-sm font-medium">
                        <i class="bi bi-calendar-event text-primary"></i>
                        ${app.date || 'TBD'}
                    </div>
                    <div class="flex items-center gap-2 text-gray-700 text-sm font-medium">
                        <i class="bi bi-clock text-primary"></i>
                        ${app.slot || 'TBD'}
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

window.promptCancelAppointment = function(id) {
    const container = document.getElementById(`cancel-container-${id}`);
    if(!container) return;
    
    container.innerHTML = `
        <div class="flex items-center gap-1 transition-all">
            <span class="text-[9px] text-gray-500 font-bold uppercase mr-1">Sure?</span>
            <button onclick="confirmCancelAppointment(${id})" class="bg-error hover:bg-red-700 text-white px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm transition-colors">
                Yes
            </button>
            <button onclick="abortCancelAppointment()" class="bg-gray-200 hover:bg-gray-300 text-gray-700 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm transition-colors">
                No
            </button>
        </div>
    `;
}

window.abortCancelAppointment = function() {
    renderAppointments();
}

window.confirmCancelAppointment = function(id) {
    let appointments = JSON.parse(localStorage.getItem('healnet_appointments') || '[]');
    appointments = appointments.filter(app => app.id != id);
    localStorage.setItem('healnet_appointments', JSON.stringify(appointments));
    renderAppointments();
}

function renderEmergencyHospitals() {
    const container = document.getElementById('emergency-hospitals-container');
    if (!container || !window.HealNetData || !window.HealNetData.hospitals) return;
    let emergencyHospitals = window.HealNetData.hospitals.filter(h => h.facilities.includes('24x7 Emergency')).slice(0, 3);
    if (emergencyHospitals.length === 0 && window.HealNetData.hospitals.length > 0) {
        emergencyHospitals = window.HealNetData.hospitals.slice(0, 3);
    }
    let html = '';
    emergencyHospitals.forEach(h => {
        const driveTime = Math.ceil(parseFloat(h.distanceRaw) * 4) || 5;
        html += `
            <div class="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow group">
                <div class="flex items-center gap-4">
                    <div class="w-14 h-14 bg-blue-50 text-primary rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                        <i class="bi bi-hospital text-xl"></i>
                    </div>
                    <div>
                        <h3 class="font-bold text-lg text-gray-900 mb-1 leading-tight">${h.name}</h3>
                        <div class="flex gap-2 mb-2">
                            ${h.beds.icuAvailable > 0 ? '<span class="bg-red-50 text-error text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">ICU Active</span>' : ''}
                            <span class="bg-green-50 text-success text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">24/7 ER</span>
                        </div>
                        <p class="text-xs text-gray-500 flex items-center gap-1"><i class="bi bi-geo-alt-fill text-error"></i> ${h.distance} • ~${driveTime} min drive</p>
                    </div>
                </div>
                <a href="tracking.html?hospitalId=${h.id}" class="bg-primary hover:bg-primary-hover text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-sm flex items-center gap-2 text-sm whitespace-nowrap">
                    <i class="bi bi-cursor-fill"></i> Navigate
                </a>
            </div>
        `;
    });
    container.innerHTML = html;
}

window.map = null;
window.hospitalMarkers = [];

async function initializeTrackingMap() {
    console.log("Initializing Tracking Map...");
    const listContainer = document.getElementById('hospitals-list');
    const mapElement = document.getElementById('map');
    
    if (!mapElement) {
        console.error("Map container not found!");
        return;
    }

    if (!window.HealNetAPI) {
        console.error("HealNetAPI not found!");
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const targetHospitalId = params.get('hospitalId');
    
    try {
        if (listContainer) {
            listContainer.innerHTML = `<div class="text-center py-10"><div class="spinner-border text-primary inline-block w-8 h-8 border-4 border-t-transparent rounded-full animate-spin mb-4" role="status"></div><p class="text-gray-500 text-sm font-medium">Scanning area for hospitals...</p></div>`;
        }

        const loc = await window.HealNetAPI.getUserLocation();
        
        if (!window.map) {
            window.map = L.map('map').setView([loc.lat, loc.lon], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { 
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(window.map);
            
            L.marker([loc.lat, loc.lon], { 
                icon: L.divIcon({ 
                    className: 'custom-user-marker', 
                    html: '<div class="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg animate-pulse"></div>', 
                    iconSize: [16, 16] 
                }) 
            }).addTo(window.map).bindPopup("You are here").openPopup();
        }
        
        const hospitals = await window.HealNetAPI.fetchNearbyHospitalsOSM(loc.lat, loc.lon, 15000);
        window.HealNetData.hospitals = hospitals;
        sessionStorage.setItem('osm_hospitals', JSON.stringify(hospitals));
        renderHospitals(hospitals);
        
        window.hospitalMarkers.forEach(m => window.map.removeLayer(m));
        window.hospitalMarkers = [];
        
        let targetMarker = null;
        hospitals.forEach(h => {
            const marker = L.marker([h.lat, h.lon]).addTo(window.map);
            marker.bindPopup(`<b>${h.name}</b><br>${h.distance}`);
            window.hospitalMarkers.push(marker);
            if (targetHospitalId && h.id.toString() === targetHospitalId) targetMarker = marker;
        });
        
        if (targetMarker) {
            window.map.setView(targetMarker.getLatLng(), 15);
            targetMarker.openPopup();
        } else {
            window.map.setView([loc.lat, loc.lon], 13);
        }
    } catch (e) {
        console.error("Map Init Error:", e);
        if (listContainer) listContainer.innerHTML = '<p class="text-red-500 p-4">Error loading map data. Please check your GPS permissions.</p>';
    }
}

async function initializeEmergencyPage(retryCount = 0) {
    const container = document.getElementById('emergency-hospitals-container');
    if (!container) return;
    if (!window.HealNetAPI) {
        if (retryCount < 20) {
            setTimeout(() => initializeEmergencyPage(retryCount + 1), 200);
            return;
        }
    }
    container.innerHTML = `<div class="text-center py-10 bg-white border border-gray-100 rounded-2xl shadow-sm"><div class="spinner-border text-primary inline-block w-8 h-8 border-4 border-t-transparent rounded-full animate-spin mb-4" role="status"></div><p class="text-gray-500 text-sm font-medium">Scanning area...</p></div>`;
    try {
        const loc = await window.HealNetAPI.getUserLocation();
        
        // Reverse Geocode for Pickup Location
        try {
            const addressRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${loc.lat}&lon=${loc.lon}`);
            const addressData = await addressRes.json();
            const pickupInput = document.getElementById('pickup-location-input');
            if (pickupInput && addressData && addressData.display_name) {
                pickupInput.value = addressData.display_name;
            }
        } catch(e) { console.warn("Reverse geocode failed", e); }
        
        // Init Mini Map
        const miniMapEl = document.getElementById('mini-map');
        if (miniMapEl && window.L) {
            miniMapEl.innerHTML = ''; // Clear spinner
            const miniMap = L.map('mini-map', { zoomControl: false, attributionControl: false }).setView([loc.lat, loc.lon], 15);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(miniMap);
            L.marker([loc.lat, loc.lon], { 
                icon: L.divIcon({ 
                    className: 'custom-user-marker', 
                    html: '<div class="w-4 h-4 bg-error rounded-full border-2 border-white shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-pulse"></div>', 
                    iconSize: [16, 16] 
                }) 
            }).addTo(miniMap);
        }

        const hospitals = await window.HealNetAPI.fetchNearbyHospitalsOSM(loc.lat, loc.lon, 20000);
        window.HealNetData.hospitals = hospitals;
        sessionStorage.setItem('osm_hospitals', JSON.stringify(hospitals));
        renderEmergencyHospitals();
    } catch (e) {
        console.error("Emergency Page Error:", e);
        if (window.HealNetData?.hospitals?.length > 0) renderEmergencyHospitals();
    }
}

function renderHospitals(hospitalsData = window.HealNetData?.hospitals) {
    const container = document.getElementById('hospitals-list');
    if (!container || !hospitalsData) return;
    if (hospitalsData.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-12"><h4 class="mt-3 text-gray-500 font-medium">No hospitals found nearby.</h4></div>`;
        return;
    }
    let html = '';
    hospitalsData.forEach((h) => {
        const isEmergency = h.beds.icuAvailable > 0;
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lon}`;
        html += `
            <div class="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm flex flex-col mb-4 hover:shadow-md transition-shadow">
                <div class="flex gap-4">
                    <img src="${h.image}" alt="${h.name}" class="w-20 h-20 rounded-xl object-cover border border-gray-100">
                    <div class="flex-grow">
                        <h3 class="font-bold text-gray-900 text-base leading-tight mb-1">${h.name}</h3>
                        <p class="text-xs text-gray-500 mb-2 flex items-center gap-1"><i class="bi bi-geo-alt"></i> ${h.distance}</p>
                        <div class="flex flex-wrap gap-2">
                            <span class="bg-blue-100 text-primary text-[10px] font-bold px-2 py-1 rounded">${h.beds.icuAvailable} ICU</span>
                            <span class="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-1 rounded">${h.beds.generalAvailable} General</span>
                        </div>
                    </div>
                </div>
                <div class="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2 justify-between items-center">
                    <div class="flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full ${isEmergency ? 'bg-error' : 'bg-gray-400'}"></span>
                        <span class="text-xs ${isEmergency ? 'text-error font-semibold' : 'text-gray-600 font-medium'}">${isEmergency ? 'Emergency Active' : 'Standard Intake'}</span>
                    </div>
                    <div class="flex gap-2">
                        <a href="${googleMapsUrl}" target="_blank" class="bg-primary hover:bg-primary-hover text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors flex items-center gap-1">
                            <i class="bi bi-cursor-fill"></i> Navigate
                        </a>
                        <button onclick="window.location.href='hospital.html?id=${h.id}'" class="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-[10px] font-bold py-2 px-3 rounded-lg transition-colors shadow-sm">
                            Details
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function setupHospitalFilters() {
    const searchInput = document.getElementById('searchHospital');
    if(searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            const filtered = window.HealNetData.hospitals.filter(h => 
                h.name.toLowerCase().includes(query) || (h.address && h.address.toLowerCase().includes(query))
            );
            renderHospitals(filtered);
        });
    }
}

function renderHospitalDetails() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    
    const cachedData = sessionStorage.getItem('osm_hospitals');
    if (cachedData) {
        const osmHospitals = JSON.parse(cachedData);
        if (osmHospitals && osmHospitals.length > 0) {
            if (!window.HealNetData) window.HealNetData = { hospitals: [] };
            window.HealNetData.hospitals = osmHospitals;
        }
    }

    if (!window.HealNetData) return;
    const hospital = window.HealNetData.hospitals.find(h => h.id == id) || window.HealNetData.hospitals[0];
    
    document.title = `${hospital.name} - HealNet`;
    const header = document.getElementById('hospital-header');
    if (header) {
        header.innerHTML = `
            <div class="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                <div class="flex flex-col md:flex-row">
                    <div class="md:w-1/3"><img src="${hospital.image}" class="w-full h-full object-cover min-h-[300px]" alt="${hospital.name}"></div>
                    <div class="md:w-2/3 p-8">
                        <h1 class="text-3xl font-bold text-gray-900 mb-4">${hospital.name}</h1>
                        <p class="text-gray-500 mb-6 flex items-center gap-2"><i class="bi bi-geo-alt-fill text-error"></i> ${hospital.address}</p>
                        <div class="flex flex-wrap gap-3">
                            <a href="tel:${hospital.emergencyContact}" class="bg-error text-white font-semibold py-3 px-6 rounded-xl shadow-sm flex items-center gap-2">
                                <i class="bi bi-telephone-fill"></i> Emergency: ${hospital.emergencyContact}
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Populate Beds
    const bedsContainer = document.getElementById('hospital-beds');
    if (bedsContainer) {
        const beds = hospital.beds || { available: 20, icuAvailable: 5, generalAvailable: 15 };
        bedsContainer.innerHTML = `
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="p-6 bg-blue-50 rounded-2xl text-center">
                    <h3 class="text-3xl font-bold text-primary">${beds.generalAvailable || 15}</h3>
                    <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">General Available</p>
                </div>
                <div class="p-6 bg-red-50 rounded-2xl text-center">
                    <h3 class="text-3xl font-bold text-error">${beds.icuAvailable || 5}</h3>
                    <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">ICU Available</p>
                </div>
                <div class="p-6 bg-green-50 rounded-2xl text-center">
                    <h3 class="text-3xl font-bold text-success">${beds.available || 20}</h3>
                    <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Vacancy</p>
                </div>
                <div class="p-6 bg-gray-50 rounded-2xl text-center">
                    <h3 class="text-3xl font-bold text-gray-700">${Math.floor(Math.random() * 10) + 1}</h3>
                    <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Oxygen Support</p>
                </div>
            </div>
        `;
    }

    // Populate Facilities
    const facilitiesContainer = document.getElementById('hospital-facilities');
    if (facilitiesContainer) {
        const facilities = (hospital.facilities && hospital.facilities.length > 0) ? hospital.facilities : ["24x7 Emergency", "Pharmacy", "Laboratory", "Blood Bank", "Diagnostic Services", "Ambulance Support"];
        facilitiesContainer.innerHTML = facilities.map(f => `
            <span class="bg-gray-100 text-gray-700 text-xs font-bold px-3 py-2 rounded-lg border border-gray-200">
                <i class="bi bi-check2-circle text-primary mr-1"></i> ${f}
            </span>
        `).join('');
    }

    // Populate Associated Doctors
    const doctorsContainer = document.getElementById('hospital-doctors');
    if (doctorsContainer) {
        const hospitalDoctors = window.HealNetData.doctors.filter(d => d.hospitalId == hospital.id || Math.random() > 0.5).slice(0, 4);
        doctorsContainer.innerHTML = hospitalDoctors.map(d => `
            <div class="flex items-center gap-4 p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                <img src="${d.image}" class="w-12 h-12 rounded-full object-cover border border-gray-100">
                <div>
                    <h4 class="font-bold text-gray-900 text-sm">${d.name}</h4>
                    <p class="text-xs text-gray-500">${d.specialty}</p>
                </div>
            </div>
        `).join('');
    }
}

function renderDoctors(doctorsData = window.HealNetData?.doctors) {
    const container = document.getElementById('doctors-list');
    const countDisplay = document.querySelector('.text-gray-600.text-sm span.font-bold');
    
    if (!container || !doctorsData) return;
    if (countDisplay) countDisplay.innerText = doctorsData.length;

    if (doctorsData.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-12"><h4 class="text-gray-500 font-medium">No specialists found matching your search.</h4></div>`;
        return;
    }

    let html = '';
    doctorsData.forEach((d) => {
        const rating = d.rating || (4.0 + (d.id % 10) / 10).toFixed(1);
        html += `
            <div class="premium-card rounded-2xl p-6 flex flex-col">
                <div class="flex justify-between items-start mb-6">
                    <div class="flex items-center gap-4">
                        <div class="relative">
                            <img src="${d.image}" alt="${d.name}" class="w-14 h-14 rounded-full object-cover border-2 border-primary/10">
                            <div class="absolute -bottom-1 -right-1 w-5 h-5 bg-success border-2 border-white rounded-full flex items-center justify-center">
                                <i class="bi bi-check text-white text-xs"></i>
                            </div>
                        </div>
                        <div>
                            <h3 class="font-bold text-lg text-gray-900">${d.name}</h3>
                            <p class="text-xs font-semibold text-primary uppercase tracking-wider">${d.specialty}</p>
                        </div>
                    </div>
                    <span class="bg-warning/10 text-warning text-xs font-bold px-2 py-1 rounded flex items-center gap-1"><i class="bi bi-star-fill"></i> ${rating}</span>
                </div>
                <div class="bg-gray-50 rounded-xl p-4 flex justify-between mb-6 border border-gray-100">
                    <div>
                        <p class="text-[10px] uppercase font-bold text-gray-400 mb-1">Exp</p>
                        <p class="font-bold text-gray-900 text-sm">${d.experience}</p>
                    </div>
                    <div>
                        <p class="text-[10px] uppercase font-bold text-gray-400 mb-1">Status</p>
                        <p class="font-bold ${d.available ? 'text-success' : 'text-warning'} text-sm flex items-center gap-1">
                             ${d.available ? 'Available' : 'Busy'}
                        </p>
                    </div>
                </div>
                <button onclick="openBookingModal('${d.id}')" class="mt-auto w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm">
                    Book Appointment <i class="bi bi-calendar-check"></i>
                </button>
            </div>
        `;
    });
    container.innerHTML = html;
}

// --- Booking Logic ---
let selectedBookingData = {
    doctorId: null,
    date: null,
    slot: null
};

window.openBookingModal = function(doctorId) {
    const doctor = window.HealNetData.doctors.find(d => d.id == doctorId);
    if (!doctor) return;

    selectedBookingData.doctorId = doctorId;
    selectedBookingData.date = null;
    selectedBookingData.slot = null;

    const modal = document.getElementById('booking-modal');
    const doctorInfo = document.getElementById('selected-doctor-info');
    const dateContainer = document.getElementById('booking-dates');
    const slotContainer = document.getElementById('booking-slots');
    
    if (!modal || !doctorInfo) return;

    // Set Doctor Info
    doctorInfo.innerHTML = `
        <img src="${doctor.image}" class="w-12 h-12 rounded-full object-cover border-2 border-primary/20">
        <div>
            <h4 class="font-bold text-gray-900 text-sm">${doctor.name}</h4>
            <p class="text-[10px] font-bold text-primary uppercase tracking-wider">${doctor.specialty}</p>
        </div>
    `;

    // Generate Dates (Next 4 days)
    const dates = [];
    for (let i = 1; i <= 4; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        dates.push({
            full: d.toDateString(),
            day: d.toLocaleDateString('en-US', { weekday: 'short' }),
            date: d.getDate()
        });
    }

    dateContainer.innerHTML = dates.map(d => `
        <button onclick="selectBookingDate(this, '${d.full}')" class="flex-grow flex flex-col items-center p-3 border border-gray-100 rounded-2xl hover:bg-gray-50 transition-all">
            <span class="text-[10px] font-bold text-gray-400 uppercase mb-1">${d.day}</span>
            <span class="text-lg font-black text-gray-900">${d.date}</span>
        </button>
    `).join('');

    // Generate Slots
    const slots = ["09:00 AM", "10:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"];
    slotContainer.innerHTML = slots.map(s => `
        <button onclick="selectBookingSlot(this, '${s}')" class="p-3 border border-gray-100 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all">
            ${s}
        </button>
    `).join('');

    // Show Modal
    modal.classList.remove('hidden');
    setTimeout(() => modal.querySelector('.booking-modal').classList.add('active'), 10);
};

window.closeBookingModal = function() {
    const modal = document.getElementById('booking-modal');
    if (!modal) return;
    modal.querySelector('.booking-modal').classList.remove('active');
    setTimeout(() => modal.classList.add('hidden'), 300);
};

window.selectBookingDate = function(el, date) {
    selectedBookingData.date = date;
    const parent = el.parentElement;
    parent.querySelectorAll('button').forEach(btn => btn.classList.remove('bg-primary', 'text-white', 'border-primary'));
    el.classList.add('bg-primary', 'text-white', 'border-primary');
};

window.selectBookingSlot = function(el, slot) {
    selectedBookingData.slot = slot;
    const parent = el.parentElement;
    parent.querySelectorAll('button').forEach(btn => btn.classList.remove('bg-primary', 'text-white', 'border-primary'));
    el.classList.add('bg-primary', 'text-white', 'border-primary');
};

window.confirmBooking = function() {
    if (!selectedBookingData.date || !selectedBookingData.slot) {
        alert("Please select both a date and a time slot.");
        return;
    }

    const btn = document.getElementById('confirm-booking-btn');
    btn.innerHTML = `<div class="spinner-border text-white inline-block w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"></div> Confirming...`;
    btn.disabled = true;

    // Save to localStorage immediately to prevent data loss if user navigates away
    const appointments = JSON.parse(localStorage.getItem('healnet_appointments') || '[]');
    appointments.push({
        ...selectedBookingData,
        id: Date.now(),
        status: 'Confirmed'
    });
    localStorage.setItem('healnet_appointments', JSON.stringify(appointments));

    // Simulate API Call delay for UX
    setTimeout(() => {
        closeBookingModal();
        showSuccessNotification();
        
        btn.innerHTML = `Confirm Appointment <i class="bi bi-check-circle-fill"></i>`;
        btn.disabled = false;
        
        // Redirect to dashboard to show the appointment
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 800);
    }, 1200);
};

function showSuccessNotification() {
    const notification = document.getElementById('success-notification');
    if (!notification) return;
    notification.classList.add('active');
    setTimeout(() => notification.classList.remove('active'), 4000);
}

function setupDoctorFilters() {
    const deptInput = document.getElementById('searchDepartment');
    const symptomInput = document.getElementById('searchDoctor');
    const deptSuggestions = document.getElementById('dept-suggestions');
    const symptomSuggestions = document.getElementById('symptom-suggestions');
    const deptCheckboxes = document.querySelectorAll('input[name="dept-filter"]');
    const searchBtn = document.getElementById('btn-search-doctors');

    if (!deptInput || !symptomInput) return;

    const performFilter = () => {
        const dQuery = deptInput.value.toLowerCase().trim();
        const sQuery = symptomInput.value.toLowerCase().trim();
        const selectedDepts = Array.from(deptCheckboxes).filter(cb => cb.checked).map(cb => cb.value.toLowerCase());

        const filtered = window.HealNetData.doctors.filter(d => {
            // Broaden matches: search symptoms in departments and vice versa
            const deptMatches = d.department.toLowerCase().includes(dQuery) || d.specialty.toLowerCase().includes(dQuery) || (d.symptoms && d.symptoms.some(s => s.toLowerCase().includes(dQuery)));
            const symptomMatches = d.name.toLowerCase().includes(sQuery) || d.department.toLowerCase().includes(sQuery) || (d.symptoms && d.symptoms.some(s => s.toLowerCase().includes(sQuery)));
            
            const matchesDept = !dQuery || deptMatches;
            const matchesSymptom = !sQuery || symptomMatches;
            const matchesCheckbox = selectedDepts.length === 0 || selectedDepts.includes(d.department.toLowerCase());
            
            return matchesDept && matchesSymptom && matchesCheckbox;
        });
        renderDoctors(filtered);
    };

    const showSuggestions = (input, container, list) => {
        const query = input.value.toLowerCase().trim();
        if (!query) {
            container.innerHTML = '';
            container.classList.add('hidden');
            return;
        }
        const filtered = list.filter(item => item.toLowerCase().includes(query)).slice(0, 5);
        if (filtered.length === 0) {
            container.innerHTML = '';
            container.classList.add('hidden');
            return;
        }
        container.innerHTML = filtered.map(item => `<div class="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm border-b last:border-0">${item}</div>`).join('');
        container.classList.remove('hidden');
        
        container.querySelectorAll('div').forEach((div, i) => {
            div.onclick = () => {
                input.value = filtered[i];
                container.classList.add('hidden');
                performFilter();
            };
        });
    };

    deptInput.addEventListener('input', () => {
        showSuggestions(deptInput, deptSuggestions, window.HealNetData.departments);
        performFilter();
    });

    symptomInput.addEventListener('input', () => {
        const allSymptoms = [...new Set(window.HealNetData.doctors.flatMap(d => d.symptoms || []))];
        showSuggestions(symptomInput, symptomSuggestions, allSymptoms);
        performFilter();
    });

    deptCheckboxes.forEach(cb => cb.addEventListener('change', performFilter));
    if (searchBtn) searchBtn.addEventListener('click', performFilter);

    // Fixed Pill clicks
    document.querySelectorAll('.bg-gray-100.cursor-pointer').forEach(pill => {
        pill.addEventListener('click', () => {
            const text = pill.textContent.trim().toLowerCase();
            // Clear others first for clean state
            deptInput.value = '';
            symptomInput.value = '';

            if (text.includes('cardiology')) {
                symptomInput.value = "Chest Pain";
                deptInput.value = "Cardiology";
            } else if (text.includes('headache')) {
                symptomInput.value = "Headache";
            } else if (text.includes('rash')) {
                symptomInput.value = "Skin Rash";
            } else {
                symptomInput.value = pill.textContent.trim();
            }
            performFilter();
        });
    });

    // Close suggestions on click outside
    document.addEventListener('click', (e) => {
        if (!deptInput.contains(e.target)) deptSuggestions.classList.add('hidden');
        if (!symptomInput.contains(e.target)) symptomSuggestions.classList.add('hidden');
    });
}
// End of HealNet Main