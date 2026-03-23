# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Luban is a frontend-only admin panel for managing users, models, and system statistics. It communicates with a backend API at `http://localhost:8080`.

## Development

### Running the Application

- Open `login.html` in a browser to access the login page
- After successful login, navigate to `index.html` for the main dashboard
- Backend must be running on `http://localhost:8080`

### API Base URL

The frontend automatically detects the environment:
- **Development**: `http://localhost:8080` (when on localhost/127.0.0.1)
- **Production**: Empty string (assumes relative paths)

## Architecture

### State Management

The application uses a global `state` object (`app.js:2-10`) to manage:
- `token`: JWT token from localStorage
- `users`: Array of user objects
- `models`: Array of model objects
- `selectedUserIds`: Set of selected user IDs for batch operations
- `selectedModels`: Set of selected model IDs for batch operations
- `currentTab`: Currently active tab ('dashboard', 'users', or 'models')
- `theme`: Current theme ('light' or 'dark')

### API Wrapper

The `api(path, options)` function (`app.js:197-242`) handles:
- Token injection (Bearer authentication)
- Response parsing and data extraction
- Error handling and 401 redirect to login
- Consistent API response format parsing

**API Response Structure**: Most endpoints return `{ data: {...}, message: "..." }`. The `api()` function extracts the `data` field automatically.

### Data Loading Pattern

Each tab follows a consistent pattern:
1. Call `api(endpoint)` to fetch data
2. Extract arrays from response (e.g., `response.users`, `response.models`)
3. Validate data structure (array check)
4. Call render function with data
5. Handle errors with `showAlert()`

See `loadUsers()` (`app.js:424-474`) and `loadModels()` (`app.js:558-607`) for examples.

### Rendering Pattern

The render functions generate HTML strings using template literals:
1. Check for empty data → show empty state
2. Map over data to create table rows
3. Handle null/undefined values with fallbacks (e.g., `'N/A'`)
4. Determine status classes and text based on status field
5. Inject icons based on action (edit, activate/deactivate, delete)

See `renderUsers()` (`app.js:476-555`) and `renderModels()` (`app.js:610-712`).

### Authentication Flow

1. Login (`login.html`): POST to `/api/admin/login`, store token in localStorage
2. Protected routes: Check `state.token` on page load
3. Invalid token: Redirect to `/login.html`
4. API calls: Attach `Authorization: Bearer {token}` header
5. 401 response: Clear token and redirect to login

## Key Components

### Modals

Two modal systems exist:
- **User Modal** (`app.js:714-789`): Create/edit users
- **Model Modal** (`app.js:917-1026`): Create/edit models

Both use the same pattern: form submission → API call → reload data → close modal.

### Batch Operations

Models support batch operations (`app.js:124-175`):
- Delete: POST `/api/admin/models/batch/delete`
- Activate: POST `/api/admin/models/batch/activate`
- Deactivate: POST `/api/admin/models/batch/deactivate`

Users support batch status updates (`app.js:813-855`):
- POST `/api/admin/users/batch/status`

Both require selection state management with `Set` objects.

### Theme System

CSS variables in `:root` define the design system:
- Colors: `--primary`, `--bg-primary`, `--text-primary`, etc.
- Elevation: `--shadow-sm`, `--shadow-md`, `--shadow-lg`
- Spacing: `--space-1` through `--space-8`
- Border radius: `--radius-sm` through `--radius-xl`
- Dark mode overrides in `html[data-theme="dark"]`

Theme applied via `applyTheme()` function and stored in localStorage.

### Data Types

**User Object**:
- `id`: string/number
- `name`: string
- `email`: string
- `status`: 'active' | 'inactive'
- `created_at`: timestamp or ISO string
- `last_login_at`: timestamp or ISO string
- `message_count`: number (if available)
- `session_count`: number (if available)

**Model Object**:
- `id`: string/number
- `name`: string
- `model_id`: string
- `status`: 'active' | 'inactive'
- `description`: string
- `created_at`: timestamp or ISO string
- `message_count`: number (if available)

## Styling

- **CSS Variables**: Use theme variables for all colors, spacing, and shadows
- **Responsive**: Sidebar hidden on mobile (< 1024px) with overlay
- **Accessibility**: `:focus-visible` styles for keyboard navigation
- **Transitions**: CSS variables for smooth transitions (`--transition-fast`, `--transition-base`, `--transition-slow`)
- **Empty States**: Reusable `.empty-state` component with icon and title

