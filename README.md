# Open Dental Onboarding Dashboard

A modern React application for tracking and managing Open Dental clinic onboarding steps. Built with a clean, professional UI similar to IT support team dashboards.

## Features

- **Phase-based Organization**: Steps are grouped by phases (Initial Engagement, Compliance & Legal Setup, Technical Provisioning, etc.)
- **Progress Tracking**: Visual progress bar showing overall completion percentage
- **Status Indicators**: Color-coded status badges (Not Started, In Progress, Completed)
- **Team Assignments**: Clear display of responsible teams for each step
- **Filter by Phase**: Quick filtering to view specific phases
- **ETA Milestones**: Key milestone tracking section
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
├── src/
│   ├── components/
│   │   └── OnboardingDashboard.jsx  # Main dashboard component
│   ├── data/
│   │   └── onboardingSteps.js       # Step data
│   ├── App.jsx                       # Root component
│   ├── main.jsx                      # Entry point
│   └── index.css                     # Global styles
├── index.html
├── package.json
└── vite.config.js
```

## Customization

To update the onboarding steps, edit `src/data/onboardingSteps.js`. You can modify:
- Task descriptions
- Responsible teams
- Status values
- Completion dates
- Notes

## Technologies Used

- React 18
- Vite
- Tailwind CSS
- Modern ES6+ JavaScript
