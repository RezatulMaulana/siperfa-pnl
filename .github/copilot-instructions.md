# SIPERFA-PNL — GitHub Copilot Instructions

## Project context

SIPERFA-PNL is a campus facility complaint and management application
for Politeknik Negeri Lhokseumawe.

Read `DESIGN.md` before making UI, UX, or frontend design changes.

Preserve the existing Next.js App Router, React, TypeScript, Prisma,
and Supabase architecture unless explicitly asked to change it.

## Mandatory design skills

Use the repository Agent Skills when relevant:

- `designing-frontend-interfaces`: visual direction, layout, typography,
  color, spacing, composition, and frontend implementation.
- `designing-user-experience`: user flows, forms, validation, loading,
  empty, partial, error, and success states.
- `building-accessible-interfaces`: semantic HTML, keyboard access,
  focus management, screen readers, contrast, and WCAG 2.2 AA.
- `reviewing-interface-quality`: evidence-based visual and interaction
  review before considering frontend work complete.

For landing page, login, registration, and dashboard design tasks,
use the relevant skills together rather than treating visual styling
as the only requirement.

## Design requirements

- Follow `DESIGN.md` as the SIPERFA-PNL visual source of truth.
- Use the hybrid editorial campus identity and modern SaaS direction.
- Do not copy Harvard branding, logo, wording, or proprietary assets.
- Use approved PNL imagery and verified institutional information.
- Avoid generic AI-generated dashboard patterns and unnecessary decoration.
- Do not invent statistics, testimonials, user data, or service promises.
- Keep design tokens and shared components consistent.
- Design responsive desktop, tablet, and mobile layouts.
- Include loading, empty, error, partial, and success states where relevant.
- Keep accessibility in the implementation, not as a final cosmetic pass.

## Implementation safety

- Inspect existing components and routes before editing.
- Prefer focused changes over broad rewrites.
- Preserve existing application behavior and API contracts.
- Never weaken authentication, authorization, or private Storage policies.
- Never expose Supabase secret keys or other server credentials.
- Do not modify database data or run destructive migrations as part
  of a visual redesign.
- Do not remove existing functionality to simplify the UI.

## Quality review

Before finishing frontend work:

1. Review the implementation against `DESIGN.md`.
2. Apply the relevant UX and accessibility skill checklists.
3. Run available project checks.
4. Inspect the rendered interface at desktop and mobile widths when
   the runtime is available.
5. Report what was tested and identify anything not verified.
