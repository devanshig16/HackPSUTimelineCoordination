# HackPSU Timeline Coordination System

An internal operations coordination web application for HackPSU (Penn State's hackathon organization). This system coordinates multiple teams across a semester using a dependency-aware timeline with fixed and flexible milestones.

## Purpose

This application prioritizes:

- **Accountability** - Clear ownership and status tracking for all milestones
- **Dependency Enforcement** - Visual and logical enforcement of milestone dependencies
- **Timeline Clarity** - Clear visualization of deadlines and timelines across teams
- **Prevention of Last-Minute Chaos** - Proactive coordination and dependency management

## Tech Stack (Phase 0)

- **Frontend**: Next.js 14+ with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React local state (backend integration planned for future phases)
- **No authentication** (Phase 0)
- **No external APIs** (Phase 0)

## Teams

The system supports the following teams (hardcoded in Phase 0):

- Co-Executive
- Education
- Finance
- Marketing
- Sponsorship
- Logistics
- Entertainment
- Design
- Technology

## Features

### Phase 0 - Foundations

- ✅ Team filtering and selection
- ✅ Timeline view with milestone visualization
- ✅ List view with status grouping (Blocked, In Progress, Available, Completed)
- ✅ Dependency graph visualization
- ✅ Milestone status management
- ✅ Dependency-aware milestone blocking
- ✅ Fixed and flexible milestone types
- ✅ Color-coded team identification

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install dependencies:

```bash
npm install
```

2. Run the development server:

```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
timeline/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Main page component
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── TeamSelector.tsx   # Team filter component
│   ├── TimelineView.tsx   # Timeline visualization
│   ├── MilestoneList.tsx  # List view of milestones
│   ├── MilestoneCard.tsx  # Individual milestone card
│   └── DependencyGraph.tsx # Dependency visualization
├── data/                  # Hardcoded data (Phase 0)
│   ├── teams.ts          # Team definitions
│   └── milestones.ts     # Sample milestones
├── types/                 # TypeScript type definitions
│   └── index.ts          # Core types
└── utils/                 # Utility functions
    └── dependencies.ts   # Dependency graph utilities
```

## Core Concepts

### Milestones

Milestones follow the Phase 2 data model:
- `id`: Unique identifier
- `title`: Milestone name
- `team`: Team ID (TeamId)
- `startDate`: Start date (Date)
- `endDate`: End date (Date)
- `type`: `"fixed"` (hard deadline) or `"flexible"` (no hard deadline)
- `status`: Current status
- `dependencies`: Array of milestone IDs that must be completed first

### Status

Milestones can have the following statuses:
- `not_started`: Initial state
- `in_progress`: Work has begun
- `blocked`: Cannot proceed due to unmet dependencies
- `complete`: Finished

### Dependencies

Milestones can depend on other milestones. The system:
- Blocks milestones with unmet dependencies
- Shows dependency relationships in the graph view
- Prevents completion of blocked milestones

## Future Phases

- **Phase 1**: Backend integration (API, database)
- **Phase 2**: Authentication and user management
- **Phase 3**: Real-time updates and notifications
- **Phase 4**: Advanced analytics and reporting
- **Phase 5**: Integration with external tools (Slack, email, etc.)

## Development

### Build

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

### Lint

```bash
npm run lint
```

## License

Internal use for HackPSU operations.

