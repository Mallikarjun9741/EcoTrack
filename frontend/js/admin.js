const API_URL = window.location.port === "5500"
    ? "http://127.0.0.1:8000"
    : window.location.origin;

const loginForm = document.getElementById("loginForm");
const loginSection = document.getElementById("loginSection");
const adminDashboard = document.getElementById("adminDashboard");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

let token = null;
let sessionTimer;

// ==========================================
// ADMIN LOGIN
// ==========================================

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    loginMessage.textContent = "";

    try {

        const response = await fetch(`${API_URL}/admin/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : "Login failed"
            );
        }

        token = data.access_token;

        await verifyAdmin();

        loginForm.reset();

    } catch (error) {

        token = null;

        loginMessage.style.color = "red";
        loginMessage.textContent = error.message;

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login as Administrator";
    }
});


// ==========================================
// VERIFY ADMINISTRATOR
// ==========================================

async function verifyAdmin() {

    const response = await fetch(`${API_URL}/admin/me`, {

        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Administrator verification failed");
    }

    const admin = await response.json();

    document.getElementById("adminWelcome").textContent =
        `Welcome, ${admin.username}`;

    await loadReports();

    loginSection.hidden = true;
    adminDashboard.hidden = false;

    clearTimeout(sessionTimer);

    sessionTimer = setTimeout(() => {
        logout("Session expired. Please login again.");
    }, 60 * 60 * 1000);
}


// ==========================================
// LOAD ENVIRONMENTAL REPORTS
// ==========================================
async function loadReports() {

    const response = await fetch(
        `${API_URL}/admin/reports`,
        {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Unable to load reports");
    }

    const reports = await response.json();

    updateDashboard(reports);

    displayReports(reports);
}


// ==========================================
// UPDATE DASHBOARD STATISTICS
// ==========================================

function updateDashboard(reports) {

    document.getElementById("adminTotal").textContent =
        reports.length;

    document.getElementById("adminPending").textContent =
        reports.filter(report => report.status === "Pending").length;

    document.getElementById("adminResolved").textContent =
        reports.filter(report => report.status === "Resolved").length;
}


// ==========================================
// DISPLAY ENVIRONMENTAL REPORTS
// ==========================================

function displayReports(reports) {

    const container = document.getElementById("adminReportList");

    container.replaceChildren();

    if (reports.length === 0) {

        container.textContent = "No environmental reports available.";

        return;
    }

    reports.forEach(report => {

        const card = document.createElement("div");

        card.className = "report-card";

        const heading = document.createElement("h3");

        heading.textContent = report.category;

        card.appendChild(heading);

        const details = [
            ["Report ID", report.id],
            ["Name", report.name],
            ["Location", report.location],
            ["Description", report.description],
            ["Date", report.date]
        ];

        details.forEach(([label, value]) => {

            const paragraph = document.createElement("p");

            paragraph.textContent = `${label}: ${value ?? ""}`;

            card.appendChild(paragraph);
        });

        if (
            report.photo &&
            /^data:image\/(png|jpeg|webp|gif);base64,/i.test(report.photo)
        ) {

            const image = document.createElement("img");

            image.src = report.photo;
            image.className = "report-image";
            image.alt = "Environmental issue photograph";
            image.loading = "lazy";

            card.appendChild(image);
        }

        const status = document.createElement("span");

        status.textContent = report.status;

        status.className =
            report.status === "Resolved"
                ? "status-resolved"
                : "status-pending";

        card.appendChild(status);

        const button = document.createElement("button");

        if (report.status === "Pending") {

            button.textContent = "Mark as Resolved";
            button.className = "resolve-btn";

        } else {

            button.textContent = "Reopen Report";
            button.className = "reopen-btn";
        }

        button.addEventListener("click", async () => {

            button.disabled = true;

            try {

                await updateStatus(report.id, report.status);

            } finally {

                button.disabled = false;
            }
        });

        card.appendChild(button);

        container.appendChild(card);
    });
}


// ==========================================
// UPDATE REPORT STATUS
// ==========================================

async function updateStatus(id, currentStatus) {

    if (!token) {

        logout("Please login again.");

        return;
    }

    const newStatus =
        currentStatus === "Pending" ? "Resolved" : "Pending";

    if (!confirm(`Change report status to ${newStatus}?`)) {
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/reports/${id}/status`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        if (response.status === 401) {

            logout("Session expired. Please login again.");

            return;
        }

        if (!response.ok) {

            throw new Error("Unable to update report status");
        }

        await loadReports();

        alert("Report status updated successfully!");

    } catch (error) {

        alert(error.message);
    }
}


// ==========================================
// LOGOUT
// ==========================================

function logout(message = "Logged out successfully.") {

    token = null;

    clearTimeout(sessionTimer);

    adminDashboard.hidden = true;
    loginSection.hidden = false;

    document.getElementById("adminReportList").replaceChildren();

    loginForm.reset();

    loginMessage.style.color = "green";
    loginMessage.textContent = message;
}

logoutButton.addEventListener("click", () => logout());