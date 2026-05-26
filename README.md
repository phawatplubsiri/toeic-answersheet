# TOEIC Answer Sheet & Scoring Tool

A modern, fast, and responsive web application designed for TOEIC exam practice. This tool provides a digital answer sheet with automated scoring, timer management, and performance history tracking.

## Features

- **Multiple Test Modes:**
  - **Full Test:** 200 questions (100 Listening, 100 Reading) with a 120-minute timer.
  - **Listening Only:** 100 questions (1-100) with a 45-minute timer.
  - **Reading Only:** 100 questions (101-200) with a 75-minute timer.
- **Automated Scoring:** Instantly calculates your TOEIC score based on raw correct counts using official conversion tables.
- **History Tracking:** Automatically saves your test results to local storage, allowing you to track progress over time.
- **Data Management:**
  - **Export to CSV:** Backup your entire history for use in Excel or other tools.
  - **Import from CSV:** Robust CSV restoration with support for complex formatting and empty fields.
  - **JSON Key Import:** Easily import correct answer keys from JSON format.
- **Responsive UI:** Clean, high-contrast interface built with a components-based architecture and Tailwind CSS v4.

## Tech Stack

- **Framework:** [React 19](https://react.dev/)
- **Build Tool:** [Vite 8](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Linting:** [ESLint](https://eslint.org/)

## Project Structure

```text
src/
├── components/       # Reusable UI components (Button, Card, etc.)
├── utils/            # Scoring logic and TOEIC conversion data
├── App.tsx           # Main application logic and state management
├── main.tsx          # Application entry point
└── index.css         # Global styles and Tailwind imports
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (Latest LTS recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```
