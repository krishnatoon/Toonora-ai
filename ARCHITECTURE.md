# Toonora AI — Architecture Notes

## Current Stack

### Frontend
- React 19
- CRACO / Create React App
- React Router
- Tailwind CSS
- shadcn/Radix-style UI components
- Framer Motion
- Lucide icons
- Axios/SWR/React Query available

### Backend
- FastAPI
- MongoDB
- JWT authentication
- Stripe integration
- fal.ai/mock AI generation support
- Resend/email support

## Current Route Structure
Public routes:
- `/`
- `/login`
- `/signup`
- `/verify`
- `/forgot`
- `/auth/google/callback`

Protected routes:
- `/dashboard`
- `/create-image`
- `/animate-image`
- `/create-video`
- `/storyboard`
- `/characters`
- `/projects`
- `/credits`
- `/settings`

Admin-only routes:
- `/admin`
- `/admin/settings`
- `/admin/help`

## Recommended Frontend Structure
Keep existing UI library and add feature folders:

```text
frontend/src/components/
  ui/            existing base UI components
  layout/        app shell, page header, containers
  shared/        reusable product components
  studio/        AI Studio 2.0 components
  storyboard/    timeline and scene components
  characters/    character cards and editor
  projects/      project cards and filters
  billing/       pricing and credit components
  admin/         admin-specific components
```

## Recommended Backend Structure
Gradually split backend code:

```text
backend/
  routes/
  services/
  providers/
  billing/
  auth/
  storage/
  queue/
  analytics/
```

## Key Rule
Avoid large rewrites. Add structure gradually and preserve working logic.
