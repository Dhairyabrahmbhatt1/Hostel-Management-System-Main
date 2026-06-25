# The Concierge - Backend API

The backend of The Concierge is a robust RESTful API built with Python and Flask. It handles business logic, database transactions, and secure authentication for the Hostel Management System.

## 🛠 Tech Stack

- **Framework:** Python 3.x, Flask
- **Database ORM:** Flask-SQLAlchemy
- **Database:** PostgreSQL
- **Authentication:** Flask-JWT-Extended (JSON Web Tokens)
- **CORS:** Flask-CORS
- **Password Hashing:** Werkzeug Security

## ✨ Key Backend Features

1. **RESTful Architecture:** Clean, modular Blueprint architecture separating endpoints by domain (e.g., Auth, Rooms, Students, Complaints, Attendance).
2. **PostgreSQL Integration:** Relational database mapping with foreign key constraints, cascading deletes, and complex multi-table joins.
3. **JWT Authentication:** Secure stateless authentication with role validation middleware.
4. **Data Aggregation:** Advanced SQL queries and aggregation pipelines to serve analytical data to the frontend dashboard.
5. **Database Seeding:** Included Python scripts for migrating schemas and injecting mock data for testing.

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- PostgreSQL Server running locally or remotely

### Installation

1. Navigate to the backend directory:
   ```bash
   cd hostel_management_system
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **Windows:** `venv\Scripts\activate`
   - **Mac/Linux:** `source venv/bin/activate`

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Configure Database Configuration:
   Open `app/__init__.py` and ensure the `SQLALCHEMY_DATABASE_URI` matches your local PostgreSQL credentials. Example:
   ```python
   app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://postgres:password@localhost/hms'
   ```

### Running the Server

1. **First-time setup (Database Initialization):**
   Before running the server, ensure you have created the database `hms` in PostgreSQL. The application is configured to create the necessary tables automatically on the first request if they don't exist. You can also run the seed script to populate test data:
   ```bash
   python seed_50.py
   ```

2. **Start the API Server:**
   ```bash
   python run.py
   ```
   The server will start on `http://127.0.0.1:5000`.

## 📁 Directory Structure

- `/app`: Main application package
  - `/api`: Flask Blueprints defining the REST endpoints.
  - `/models`: SQLAlchemy ORM classes defining the database tables.
  - `/services`: Core business logic and database transaction handlers.
  - `/database`: Migration scripts and raw SQL backups.
- `run.py`: The application entry point.
- `seed_*.py`: Scripts for populating the database with realistic mock data.
