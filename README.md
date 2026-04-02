# Robot Path Simulator

A modern, technical robotics dashboard for simulating and analyzing robot paths. Built with Vue 3, TypeScript, and Pinia, this application provides real-time visualization of robot movement, speed heatmaps, cleaning area coverage, and synchronized telemetry data.

## 🚀 Features

- **Advanced Visualization**: 
  - **Speed Heatmap**: Path segments are color-coded based on velocity (Green for max speed, Red for sharp turns).
  - **Cleaning Trail**: Semi-transparent blue overlay representing the area covered by the cleaning gadget.
  - **Robot Direction**: A clear indicator on the robot body showing its current heading.
  - **Legend Overlay**: On-canvas guide for color meanings and object types.
- **Data Ingestion**: 
  - Supports custom JSON path data uploads.
  - Includes a built-in "Dummy Data" mode for instant demonstration.
- **Synchronized Telemetry**:
  - **Velocity Profile**: Robot speed vs. cumulative distance.
  - **Curvature Analysis**: Path sharpness vs. cumulative distance.
  - **Cleaning Efficiency**: Cleaned area progress over time.
- **Interactive Controls**:
  - Reset and simulation controls.
  - Visualization toggles (Show Path, Show Robot, Show Area).
- **Hover Telemetry**: Real-time X/Y coordinates, curvature, and speed display on canvas hover.

## 🛠️ Tech Stack

- **Framework**: Vue 3 (Composition API)
- **State Management**: Pinia
- **Language**: TypeScript (Strict Mode)
- **Styling/UI**: Vuetify 3, Font Awesome Free
- **Graphics**: HTML5 Canvas API
- **Geometry Logic**: `polygon-clipping` (for unique cleaning area union)
- **Charts**: `chart.js` & `vue-chartjs`
- **Build Tool**: Vite
- **Testing**: Vitest

## 📦 Project Structure

The project follows a clean architecture pattern:

- `src/domain`: Pure business logic, types, and mathematical computations (Robot physics/geometry).
- `src/application`: Services for orchestrating data processing and simulation.
- `src/presentation`: UI layer (Vue components, layout, and visualization).
- `src/store`: Pinia state management (Single source of truth).
- `src/shared`: Global constants (Robot speed limits, etc.) and utilities.

## 🚦 Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```

### Build (Production)
```bash
npm run build
```

### Running Tests
```bash
npm run test
```

## 📝 License
This project is for demonstration and analysis of robotics path planning and simulation.
