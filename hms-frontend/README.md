# The Concierge - Frontend Application

The frontend of The Concierge is a modern Single Page Application (SPA) built with React and Vite. It provides an intuitive, high-performance interface for managing all aspects of the hostel system.

## 🛠 Tech Stack

- **Framework:** React 18
- **Build Tool:** Vite
- **Styling:** Tailwind CSS (Utility-first CSS)
- **Routing:** React Router DOM (v6)
- **State Management:** Zustand (Lightweight global state)
- **Data Visualization:** Recharts
- **Icons:** Google Material Symbols
- **API Communication:** Axios

## ✨ Key Frontend Features

1. **Role-Based Layouts:** Dynamic sidebar navigation and dashboard components depending on whether the logged-in user is an Admin, Warden, or Student.
2. **Global Search:** A quick-navigation search bar with fuzzy filtering and instant route navigation.
3. **Dark Mode:** A persistent, fully styled dark mode that remembers user preferences via `localStorage`.
4. **Data Widgets:** Complex Recharts implementations including area charts with simulated data feeds and distribution donuts with hover tooltips.
5. **Form Handling:** Controlled components with interactive feedback (toasts, loading states, error handling).

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Navigate to the frontend directory:
   ```bash
   cd hms-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to the local URL provided by Vite (usually `http://localhost:5173`).

### Configuration
The application communicates with the Flask backend. By default, Axios is configured to point to `http://127.0.0.1:5000/api`. If your backend runs on a different port or host, update the `baseURL` in `src/services/api.js`.

## 📁 Directory Structure

- `/src/components`: Reusable UI elements (Buttons, Cards, Widgets, Recharts components).
- `/src/layouts`: Layout wrappers (e.g., `DashboardLayout`) that contain sidebars and headers.
- `/src/pages`: Individual route components structured by role (`/admin`, `/warden`, `/student`).
- `/src/services`: Axios interceptors and API wrapper functions.
- `/src/store`: Zustand stores (e.g., `authStore.js` for managing JWTs and user sessions).
