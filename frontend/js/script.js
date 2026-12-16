// EcoTrack - Smart Environmental Reporting System
// BUILDFEST 2026
// Developed by Mallikarjun Bagewadi

const API_URL = window.location.port === "5500"
    ? "http://127.0.0.1:8000"
    : window.location.origin;
const form = document.getElementById("reportForm");
const locationBtn = document.getElementById("locationBtn");
const locationInput = document.getElementById("location");
const locationStatus = document.getElementById("locationStatus");
const searchLocationBtn = document.getElementById("searchLocationBtn");
const submitButton = form.querySelector('button[type="submit"]');

let reports = [];
let categoryChart;
let environmentMap;
let markerLayer;

// ==========================================
// 1. FETCH REPORTS FROM BACKEND
// ==========================================

async function loadReports() {
    try {
        const response = await fetch(`${API_URL}/reports`);

        if (!response.ok) {
            throw new Error("Unable to fetch reports");
        }

        reports = await response.json();

        updateDashboard();
        filterReports();
        updateAnalytics();

    } catch (error) {
        console.error(error);

        document.getElementById("reportList").textContent =
            "Unable to load reports. Check your backend server.";
    }
}

// ==========================================
// 2. UPDATE DASHBOARD
// ==========================================

function updateDashboard() {

    document.getElementById("total").textContent =
        reports.length;

    document.getElementById("pending").textContent =
        reports.filter(r => r.status === "Pending").length;

    document.getElementById("resolved").textContent =
        reports.filter(r => r.status === "Resolved").length;
}

// ==========================================
// 3. CONVERT IMAGE
// ==========================================

function convertImage(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);

        reader.onerror = reject;

        reader.readAsDataURL(file);
    });
}

// ==========================================
// 4. AUTOMATIC GPS LOCATION DETECTION
// ==========================================

locationBtn.addEventListener("click", function () {

    if (!navigator.geolocation) {

        locationStatus.textContent =
            "Geolocation is not supported.";

        return;
    }

    locationStatus.textContent =
        "Detecting your location...";

    locationStatus.style.color = "blue";

    locationBtn.disabled = true;
    searchLocationBtn.disabled = true;
    submitButton.disabled = true;
    locationInput.readOnly = true;

    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            document.getElementById("latitude").value = lat;
            document.getElementById("longitude").value = lon;

            locationInput.value =
                lat.toFixed(6) + ", " + lon.toFixed(6);

            try {

                const url =
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;

                const response = await fetch(url, {
                    signal: AbortSignal.timeout(10000)
                });

                if (!response.ok) {
                    throw new Error("Address unavailable");
                }

                const data = await response.json();

                if (data.display_name) {

                    locationInput.value = data.display_name;

                    locationStatus.textContent =
                        "Location detected successfully!";

                    locationStatus.style.color = "green";

                } else {

                    locationStatus.textContent =
                        "Coordinates detected. Address unavailable.";

                    locationStatus.style.color = "orange";
                }

            } catch (error) {

                console.error(error);

                locationStatus.textContent =
                    "Coordinates detected. Please verify your location.";

                locationStatus.style.color = "orange";

            } finally {

                locationBtn.disabled = false;
                searchLocationBtn.disabled = false;
                submitButton.disabled = false;
                locationInput.readOnly = false;
            }
        },

        function (error) {

            locationStatus.textContent =
                "Unable to detect location. Enter it manually.";

            locationStatus.style.color = "red";

            locationBtn.disabled = false;
            searchLocationBtn.disabled = false;
            submitButton.disabled = false;
            locationInput.readOnly = false;
        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
});

// ==========================================
// 5. MANUAL LOCATION INPUT
// ==========================================

locationInput.addEventListener("input", function () {

    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";

    locationStatus.textContent =
        "Manual location entered. Use Find Location to get coordinates.";

    locationStatus.style.color = "blue";
});

// ==========================================
// 6. SMART LOCATION SEARCH
// ==========================================

searchLocationBtn.addEventListener("click", async function () {

    const location = locationInput.value.trim();

    if (!location) {

        alert("Please enter a location.");

        return;
    }

    locationStatus.textContent = "Searching location...";
    locationStatus.style.color = "blue";

    searchLocationBtn.disabled = true;
    locationBtn.disabled = true;
    submitButton.disabled = true;
    locationInput.readOnly = true;

    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";

    try {

        const url =
            "https://nominatim.openstreetmap.org/search" +
            "?format=json&limit=1&countrycodes=in&q=" +
            encodeURIComponent(location);

        const response = await fetch(url, {
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            throw new Error("Location search failed");
        }

        const data = await response.json();

        if (data.length === 0) {

            locationStatus.textContent =
                "Location not found. Try a detailed address.";

            locationStatus.style.color = "red";

            return;
        }

        const result = data[0];

        const confirmed = confirm(
            "Is this the correct location?\n\n" +
            result.display_name
        );

        if (!confirmed) {

            locationStatus.textContent =
                "Please enter a more specific location.";

            return;
        }

        const lat = Number(result.lat);
        const lon = Number(result.lon);

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lon) ||
            lat < -90 ||
            lat > 90 ||
            lon < -180 ||
            lon > 180
        ) {
            throw new Error("Invalid coordinates");
        }

        document.getElementById("latitude").value = lat;
        document.getElementById("longitude").value = lon;

        locationInput.value = result.display_name;

        locationStatus.textContent =
            "Location found successfully!";

        locationStatus.style.color = "green";

        if (environmentMap) {

            environmentMap.setView([lat, lon], 14);
        }

    } catch (error) {

        console.error(error);

        locationStatus.textContent =
            "Unable to find location. Please try again.";

        locationStatus.style.color = "red";

    } finally {

        searchLocationBtn.disabled = false;
        locationBtn.disabled = false;
        submitButton.disabled = false;
        locationInput.readOnly = false;
    }
});

// ==========================================
// 7. SUBMIT ENVIRONMENTAL REPORT
// ==========================================

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (submitButton.disabled) {
        return;
    }

    submitButton.disabled = true;
    locationBtn.disabled = true;
    searchLocationBtn.disabled = true;

    submitButton.textContent = "Submitting...";

    try {

        const photoFile =
            document.getElementById("photo").files[0];

        let photoData = "";

        if (photoFile) {

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp",
                "image/gif"
            ];

            if (!allowedTypes.includes(photoFile.type)) {

                alert("Please select a JPG, PNG, WEBP or GIF image.");

                return;
            }

            if (photoFile.size > 1024 * 1024) {

                alert("Maximum image size is 1 MB.");

                return;
            }

            photoData = await convertImage(photoFile);
        }

        const report = {

            name: document.getElementById("name").value.trim(),

            location: locationInput.value.trim(),

            latitude: document.getElementById("latitude").value,

            longitude: document.getElementById("longitude").value,

            category: document.getElementById("category").value,

            description: document
                .getElementById("description").value.trim(),

            photo: photoData
        };

        if (
            !report.name ||
            !report.location ||
            !report.category ||
            !report.description
        ) {

            alert("Please complete all required fields.");

            return;
        }

        const response = await fetch(`${API_URL}/reports`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(report)
        });

        if (!response.ok) {

            throw new Error("Report submission failed");
        }

        const result = await response.json();

        alert(
            "Report submitted successfully!\n" +
            "Report ID: " + result.id
        );

        form.reset();

        locationStatus.textContent = "";

        document.getElementById("latitude").value = "";
        document.getElementById("longitude").value = "";

        await loadReports();

    } catch (error) {

        console.error(error);

        alert("Unable to submit report. Check your backend server.");

    } finally {

        submitButton.disabled = false;
        locationBtn.disabled = false;
        searchLocationBtn.disabled = false;

        submitButton.textContent = "Submit Report";
    }
});

// ==========================================
// 8. AUTOMATIC PRIORITY CLASSIFICATION
// ==========================================

function getPriority(category) {

    const highPriority = [

        "Water Pollution",
        "Air Pollution",
        "Deforestation",
        "Illegal Dumping"
    ];

    const mediumPriority = [

        "Garbage Accumulation",
        "Drainage Problem"
    ];

    if (highPriority.includes(category)) {

        return "High";

    } else if (mediumPriority.includes(category)) {

        return "Medium";

    } else {

        return "Low";
    }
}

// ==========================================
// 9. DISPLAY ENVIRONMENTAL REPORTS
// CITIZEN READ-ONLY STATUS
// ==========================================

function displayReports(reportData = reports) {

    const reportList =
        document.getElementById("reportList");

    reportList.replaceChildren();

    if (reportData.length === 0) {

        reportList.textContent = reports.length === 0
            ? "No environmental reports submitted yet."
            : "No matching reports found.";

        return;
    }

    reportData.forEach(report => {

        const card = document.createElement("div");

        card.className = "report-card";

        // Environmental Category

        const heading = document.createElement("h3");

        heading.textContent = report.category;

        card.appendChild(heading);

        // Priority Label

        const priority = getPriority(report.category);

        const priorityLabel =
            document.createElement("span");

        priorityLabel.textContent =
            priority + " Priority";

        priorityLabel.className =
            "priority-label priority-" +
            priority.toLowerCase();

        card.appendChild(priorityLabel);

        // Environmental Photo

        if (
            report.photo &&
            /^data:image\/(png|jpeg|webp|gif);base64,/i.test(report.photo)
        ) {

            const image = document.createElement("img");

            image.src = report.photo;

            image.alt = "Environmental issue evidence";

            image.className = "report-image";

            image.loading = "lazy";

            card.appendChild(image);
        }

        // Report Details

        const details = [

            "Report ID: " + report.id,

            "Reported by: " + report.name,

            "Location: " + report.location,

            "Description: " + report.description,

            "Date: " + report.date
        ];

        details.forEach(detail => {

            const p = document.createElement("p");

            p.textContent = detail;

            card.appendChild(p);
        });

        // GPS Coordinates

        if (report.latitude && report.longitude) {

            const coordinates =
                document.createElement("p");

            coordinates.textContent =
                "GPS: " + report.latitude +
                ", " + report.longitude;

            card.appendChild(coordinates);
        }

        // Report Status - Read Only

        const status = document.createElement("p");

        status.textContent =
            "Status: " + report.status;

        status.className = report.status === "Pending"
            ? "status-pending"
            : "status-resolved";

        card.appendChild(status);

        // Google Maps Integration

        const mapLink = document.createElement("a");

        const mapQuery =
            report.latitude && report.longitude
                ? report.latitude + "," + report.longitude
                : report.location;

        mapLink.href =
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(mapQuery);

        mapLink.textContent = "📍 View on Google Maps";

        mapLink.target = "_blank";

        mapLink.rel = "noopener noreferrer";

        mapLink.className = "map-link";

        card.appendChild(mapLink);

        // Citizen Information

        const note = document.createElement("p");

        note.textContent =
            "Report status is managed by authorized administrators.";

        note.style.fontSize = "12px";
        note.style.color = "#64748b";
        note.style.marginTop = "12px";

        card.appendChild(note);

        // No Resolve or Reopen buttons for citizens

        reportList.appendChild(card);
    });
}

// ==========================================
// 10. ENVIRONMENTAL ANALYTICS
// ==========================================

function updateAnalytics() {

    const categories = {

        "Garbage Accumulation": 0,
        "Water Pollution": 0,
        "Plastic Waste": 0,
        "Illegal Dumping": 0,
        "Air Pollution": 0,
        "Drainage Problem": 0,
        "Deforestation": 0,
        "Other": 0
    };

    reports.forEach(report => {

        const category =
            Object.hasOwn(categories, report.category)
                ? report.category
                : "Other";

        categories[category]++;
    });

    const canvas =
        document.getElementById("categoryChart");

    if (!canvas || typeof Chart === "undefined") {

        console.warn("Chart.js is unavailable.");

        return;
    }

    if (categoryChart) {

        categoryChart.destroy();
    }

    categoryChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: Object.keys(categories),

            datasets: [{

                label: "Environmental Reports",

                data: Object.values(categories),

                backgroundColor: [

                    "#16a34a",
                    "#2563eb",
                    "#eab308",
                    "#ea580c",
                    "#9333ea",
                    "#0d9488",
                    "#65a30d",
                    "#64748b"
                ],

                borderRadius: 8,

                borderWidth: 1
            }]
        },

        options: {

            responsive: true,

            plugins: {

                legend: {
                    display: false
                },

                title: {

                    display: true,

                    text: "Environmental Issues by Category"
                }
            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    },

                    title: {

                        display: true,

                        text: "Number of Reports"
                    }
                }
            }
        }
    });
}

// ==========================================
// 11. INITIALIZE INTERACTIVE POLLUTION MAP
// ==========================================

function initializeMap() {

    const mapContainer =
        document.getElementById("environmentMap");

    const mapStatus =
        document.getElementById("mapStatus");

    if (!mapContainer) {

        console.warn("Map container not found.");

        return;
    }

    if (typeof L === "undefined") {

        console.warn("Leaflet library not loaded.");

        if (mapStatus) {

            mapStatus.textContent =
                "Unable to load map. Check your internet connection.";
        }

        return;
    }

    // Prevent duplicate initialization

    if (environmentMap) {

        return;
    }

    // Default location: Mysuru

    environmentMap = L.map("environmentMap")
        .setView([12.2958, 76.6394], 12);

    // OpenStreetMap Tiles

    const tileLayer = L.tileLayer(

        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

        {
            maxZoom: 19,

            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }

    ).addTo(environmentMap);

    tileLayer.on("tileerror", function () {

        if (mapStatus) {

            mapStatus.textContent =
                "Some map tiles could not load. Check your connection.";
        }
    });

    // Create Marker Layer

    markerLayer = L.layerGroup()
        .addTo(environmentMap);

    environmentMap.invalidateSize();
}

// ==========================================
// 12. MARKER COLOUR BASED ON PRIORITY
// ==========================================

function getMarkerColor(priority) {

    if (priority === "High") {

        return "#dc2626";

    } else if (priority === "Medium") {

        return "#f59e0b";

    } else {

        return "#16a34a";
    }
}

// ==========================================
// 13. UPDATE ENVIRONMENTAL POLLUTION MAP
// ==========================================

function updateMap(reportData = reports) {

    if (!environmentMap || !markerLayer) {

        return;
    }

    const mapStatus =
        document.getElementById("mapStatus");

    markerLayer.clearLayers();

    const markerPositions = [];

    let markerCount = 0;

    reportData.forEach(report => {

        // Skip reports without GPS coordinates

        if (
            report.latitude == null ||
            report.longitude == null ||
            String(report.latitude).trim() === "" ||
            String(report.longitude).trim() === ""
        ) {

            return;
        }

        const lat = Number(report.latitude);

        const lon = Number(report.longitude);

        // Validate GPS coordinates

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lon) ||
            lat < -90 ||
            lat > 90 ||
            lon < -180 ||
            lon > 180
        ) {

            return;
        }

        // Determine priority and colour

        const priority = getPriority(report.category);

        const markerColor = getMarkerColor(priority);

        // Create coloured circle marker

        const marker = L.circleMarker([lat, lon], {

            radius: 10,

            color: "#ffffff",

            weight: 2,

            fillColor: markerColor,

            fillOpacity: 0.9

        }).addTo(markerLayer);

        // Create popup container

        const popup = document.createElement("div");

        const heading = document.createElement("h3");

        heading.textContent = report.category;

        heading.style.color = markerColor;

        popup.appendChild(heading);

        // Popup information

        const details = [

            "Report ID: " + report.id,

            "Priority: " + priority,

            "Location: " + report.location,

            "Description: " + report.description,

            "Status: " + report.status,

            "Date: " + report.date
        ];

        details.forEach(detail => {

            const p = document.createElement("p");

            p.textContent = detail;

            popup.appendChild(p);
        });

        // Google Maps link

        const link = document.createElement("a");

        link.href =
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(lat + "," + lon);

        link.textContent = "📍 Open in Google Maps";

        link.target = "_blank";

        link.rel = "noopener noreferrer";

        popup.appendChild(link);

        // Attach popup

        marker.bindPopup(popup, {

            maxWidth: 300
        });

        // Display category on hover

        const tooltip = document.createElement("span");

        tooltip.textContent =
            report.category + " - " + priority + " Priority";

        marker.bindTooltip(tooltip);

        // Store marker position

        markerPositions.push([lat, lon]);

        markerCount++;
    });

    // Automatically adjust map zoom

    if (markerPositions.length === 1) {

        environmentMap.setView(
            markerPositions[0],
            15
        );

    } else if (markerPositions.length > 1) {

        environmentMap.fitBounds(

            markerPositions,

            {
                padding: [40, 40],

                maxZoom: 15
            }
        );

    } else {

        environmentMap.setView(
            [12.2958, 76.6394],
            12
        );
    }

    // Display map status

    if (mapStatus) {

        if (markerCount === 0) {

            mapStatus.textContent =
                "No matching reports with valid GPS coordinates.";

        } else {

            mapStatus.textContent =
                markerCount + " of " +
                reportData.length +
                " matching environmental reports displayed on map.";
        }
    }
}

// ==========================================
// 14. SEARCH AND FILTER REPORTS
// ==========================================

function filterReports() {

    const search = document
        .getElementById("searchInput")
        .value.trim().toLowerCase();

    const status = document
        .getElementById("statusFilter").value;

    const priority = document
        .getElementById("priorityFilter").value;

    const category = document
        .getElementById("categoryFilter").value;

    const filteredReports = reports.filter(report => {

        const searchText = [

            report.name,

            report.location,

            report.category,

            report.description,

            report.id,

            report.status,

            getPriority(report.category) + " Priority"

        ].join(" ").toLowerCase();

        // Search filter

        const matchesSearch =
            searchText.includes(search);

        // Status filter

        const matchesStatus =
            status === "All" ||
            report.status === status;

        // Priority filter

        const matchesPriority =
            priority === "All" ||
            getPriority(report.category) === priority;

        // Category filter

        const matchesCategory =
            category === "All" ||
            report.category === category;

        return matchesSearch &&
               matchesStatus &&
               matchesPriority &&
               matchesCategory;
    });

    // Display matching reports

    displayReports(filteredReports);

    // Update map according to filters

    updateMap(filteredReports);

    // Display matching report count

    document.getElementById("reportCount").textContent =

        filteredReports.length + " of " +

        reports.length + " reports found";
}

// ==========================================
// 15. SEARCH AND FILTER EVENT LISTENERS
// ==========================================

document.getElementById("searchInput")
    .addEventListener("input", filterReports);

document.getElementById("statusFilter")
    .addEventListener("change", filterReports);

document.getElementById("priorityFilter")
    .addEventListener("change", filterReports);

document.getElementById("categoryFilter")
    .addEventListener("change", filterReports);

// ==========================================
// 16. CLEAR ALL FILTERS
// ==========================================

document.getElementById("clearFilters")
    .addEventListener("click", function () {

        document.getElementById("searchInput").value = "";

        document.getElementById("statusFilter").value = "All";

        document.getElementById("priorityFilter").value = "All";

        document.getElementById("categoryFilter").value = "All";

        filterReports();
    });

// ==========================================
// 17. INITIALIZE ECOTRACK APPLICATION
// ==========================================

initializeMap();

loadReports();

// ==========================================
// END OF ECOTRACK CITIZEN APPLICATION
// ==========================================