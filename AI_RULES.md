# AI Rules — sudo-update

## Tech Stack

- **Framework:** Next.js 16 (App Router) — all routes live in `src/app/`
- **UI Library:** React 19 + Tailwind CSS 4 — use Tailwind classes for all styling
- **Icons:** lucide-react — the only icon library allowed
- **Database:** PostgreSQL via Prisma ORM (`@prisma/client`) — schema in `prisma/schema.prisma`
- **Authentication:** NextAuth.js 4 + `@auth/prisma-adapter` — auth routes in `src/app/api/auth/[...nextauth]/route.ts`
- **Validation:** Zod — all form and API input validation
- **Class utilities:** `clsx` + `tailwind-merge` — for conditional className composition
- **Components:** shadcn/ui-style components live in `src/components/ui/` — do not modify these; create new components instead
- **State & data fetching:** React Server Components by default; use `'use client'` only when interactivity is required
- **TypeScript:** strict mode — all new files must be `.ts` or `.tsx` with proper types

## Library Usage Rules

| Purpose | Library | Rule |
|---------|---------|------|
| Styling | Tailwind CSS 4 | Always use Tailwind classes; no custom CSS files except `globals.css` |
| Icons | lucide-react | Import icons from `lucide-react` only; no SVG inline or other icon packs |
| Forms/validation | Zod | Define schemas in `src/lib/validations.ts`; use for all API and form input |
| Database | Prisma | Use `src/lib/prisma.ts` singleton client; never import `@prisma/client` directly in components |
| Auth | NextAuth.js + Prisma adapter | Auth logic in `src/lib/auth.ts` and `src/lib/auth-utils.ts`; session via `SessionProvider` |
| Class names | clsx + tailwind-merge | Use `cn()` helper from `src/lib/utils.ts` for merging classes |
| UI primitives | shadcn/ui (custom) | Components in `src/components/ui/` are base primitives; extend them, don't edit them |
| Date/time | Native `Date` + `date-fns` if needed | Keep time helpers in `src/components/news/time.ts` |

## Conventions

- Keep routes in `src/app/` — do not use `src/pages/`
- Put shared components in `src/components/`, page-specific components near their route
- Use Server Components by default; add `'use client'` only for event handlers, state, or browser APIs
- All environment variables must be validated at startup; never hardcode secrets
- Follow the minimal editorial design: light theme by default (dark optional), readable sans-serif type, theme colors via the CSS variables in `globals.css`
- Never show made-up news in production: demo data (`src/lib/mock-data.ts`) is for local development only