# 🌱 EcoTrack – Smart Environmental Reporting System

### Report. Resolve. Restore.

**BUILDFEST 2026 | Open Innovation & Social Impact**

## 🌐 Live Demonstration

- [EcoTrack Website](https://ecotrack-u7dj.onrender.com/)
- [Admin Dashboard](https://ecotrack-u7dj.onrender.com/admin.html)
- [API Documentation](https://ecotrack-u7dj.onrender.com/docs)

## 📌 Problem Statement

Environmental problems such as garbage accumulation, water pollution, illegal dumping and plastic waste often remain unreported or unresolved due to the lack of accessible reporting and tracking systems.

## 💡 Proposed Solution

EcoTrack is a full-stack environmental reporting platform that enables citizens to report environmental issues, attach photographic evidence, identify locations and track resolution status.

Authorized administrators can review reports and update their resolution status through a dedicated dashboard.

## 🚀 Key Features

- Citizen environmental reporting portal
- GPS-based location detection
- Manual location search
- Photographic evidence upload
- Environmental report tracking
- Interactive pollution map
- Category-based analytics
- Rule-based priority classification
- Search and filtering
- JWT-based administrator authentication
- Report resolution management
- Privacy-aware public reporting
- Cloud deployment

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite |
| Maps | Leaflet.js, OpenStreetMap |
| Analytics | Chart.js |
| Authentication | JWT, Argon2 |
| Version Control | Git and GitHub |
| Cloud Hosting | Render |

## 🏗️ System Architecture

Citizen Interface / Admin Dashboard  
↓  
FastAPI REST API  
↓  
Authentication and Report Management  
↓  
SQLite Database

## 📂 Project Structure

```text
EcoTrack/
├── backend/
│   ├── main.py
│   ├── database.py
│   └── auth.py
├── frontend/
│   ├── index.html
│   ├── admin.html
│   ├── css/
│   │   ├── style.css
│   │   └── admin.css
│   └── js/
│       ├── script.js
│       └── admin.js
├── requirements.txt
├── .gitignore
└── README.md
```

## ⚙️ How It Works

1. Citizens identify an environmental issue.
2. They enter the issue category, description and location.
3. Optional photographic evidence is uploaded.
4. The backend validates and stores the report.
5. Public dashboards display privacy-aware report information.
6. Authorized administrators review the report.
7. Administrators update the status from Pending to Resolved.

## 🔒 Security and Privacy

- JWT-based administrator authentication
- Password hashing using Argon2
- Protected administrative API endpoints
- Environment-based secret management
- Input validation
- Anonymized public report information
- Approximate public map coordinates

## 🌍 Social Impact

EcoTrack aims to encourage citizen participation, improve environmental awareness and support organized tracking of environmental issues.

The project contributes toward:

- SDG 11 – Sustainable Cities and Communities
- SDG 12 – Responsible Consumption and Production
- SDG 13 – Climate Action

## ⚠️ Current Limitations

- The application is a hackathon prototype.
- Free cloud hosting may experience startup delays.
- SQLite data may be lost during cloud restarts or redeployments.
- Priority classification is rule-based.
- Report resolution requires administrator action.
- The platform is not currently integrated with municipal authorities.

## 🔮 Future Enhancements

- AI-assisted environmental issue classification
- Duplicate report detection
- Email and mobile notifications
- Municipal authority integration
- Persistent PostgreSQL database
- Multilingual support
- Mobile application
- Advanced environmental analytics

## 👨‍💻 Developer

**MALLIKARJUN BAGEWADI**

Second-Year Engineering Student

Solo Developer – BUILDFEST 2026

## 💚 Vision

Small Actions. Cleaner Cities.

Building technology for a cleaner, greener and more sustainable future.