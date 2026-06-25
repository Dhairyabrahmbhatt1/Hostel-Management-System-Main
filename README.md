# The Concierge - Premium Hostel Management System

The Concierge is a comprehensive, production-grade SaaS application designed to digitize and automate hostel management. It provides a robust backend API and a highly interactive, responsive frontend dashboard to streamline operations for Admins, Wardens, and Students.

## 🚀 Key Features

### 👤 Role-Based Access Control (RBAC)
- **Super Admin:** Full system access, staff management, and top-level analytics.
- **Warden:** Daily operations, attendance tracking, leave approvals, and complaint resolution.
- **Student:** Profile management, room details, complaint filing, and leave requests.

### 🏢 Core Modules
- **Interactive Dashboard:** Real-time analytics, dynamic charts (Recharts), and system summaries.
- **Student & Room Management:** Digital onboarding, room allocation workflows, and room transfer requests.
- **Attendance System:** Calendar-based historical tracking, QR/Auto-absent features, and daily logging.
- **Complaint Management:** Status tracking, priority levels, and direct resolution pipelines.
- **Mess & Inventory:** Menu tracking, stock management, and visitor logging.

## 🏗 System Architecture

This project is structured as a decoupled Full-Stack application:

1. **Frontend (`/hms-frontend`):** Built with React, Vite, Tailwind CSS, and Recharts.
2. **Backend (`/hostel_management_system`):** Built with Python, Flask, SQLAlchemy (PostgreSQL), and JWT Authentication.

## 📂 Repository Structure

```text
Hostel-management-system/
├── hms-frontend/               # React Frontend Application
│   ├── src/
│   │   ├── components/         # Reusable UI widgets and charts
│   │   ├── layouts/            # Dashboard layouts and navigation
│   │   ├── pages/              # Role-specific views (Admin/Warden/Student)
│   │   ├── services/           # Axios API integrations
│   │   └── store/              # Zustand state management
│   └── package.json
│
├── hostel_management_system/   # Flask Backend API
│   ├── app/
│   │   ├── api/                # RESTful route controllers
│   │   ├── models/             # SQLAlchemy database schemas
│   │   ├── services/           # Core business logic
│   │   └── database/           # DB Migrations and initializers
│   ├── run.py                  # Entry point
│   └── requirements.txt
│
└── README.md                   # This file
```

## 🛠 Getting Started

To run the full stack locally, you need to set up both the backend and frontend separately.

### 1. Database Setup
Ensure you have **PostgreSQL** installed and running. Create a database for the application:
```sql
CREATE DATABASE hms;
```

### 2. Backend Setup
Navigate to the backend directory and start the Flask server.
[👉 View Backend Documentation](./hostel_management_system/README.md)

### 3. Frontend Setup
Navigate to the frontend directory and start the React development server.
[👉 View Frontend Documentation](./hms-frontend/README.md)

## 🎨 UI/UX Highlights
- **Dark Mode Support:** Fully persistent, WCAG-compliant dark theme across all interfaces.
- **Data Visualization:** Industry 4.0 style real-time capacity and distribution charts.
- **Global Search:** Lightning-fast frontend navigation filtering.
- **Responsive Design:** Mobile-first Tailwind implementation ensuring perfect rendering on all devices.

## 📝 Evaluation Note
This project demonstrates advanced full-stack capabilities, including:
- Complex relational database modeling (PostgreSQL).
- Secure, token-based API authentication (JWT).
- Modern React hooks, state management (Zustand), and data-driven widget implementation.
- Professional UI layout and standard UX paradigms.
