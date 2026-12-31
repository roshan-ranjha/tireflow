# TireFlow

TireFlow is an operations dashboard for tyre and wheel retailers. It provides authenticated product, inventory, customer and order workflows backed by MySQL.

> **Production status:** This repository is an application codebase, not a hosted production service. Before serving real customers, configure a production database and authentication provider, run migrations, complete the release checklist below, and deploy to a managed HTTPS host.

## Technology

- React 19, TypeScript, Vite
- Express and tRPC
- Drizzle ORM and MySQL 8+
- Tailwind CSS and Framer Motion
- Vitest

## Requirements

- Node.js 22 or later
- pnpm 10 or later
- MySQL 8.0 or compatible managed MySQL service
- The authentication platform configuration used by `server/_core` (see Environment)

## Local setup

1. Install dependencies:

   ```bash
   corepack enable
   pnpm install --frozen-lockfile
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

3. Set `DATABASE_URL` to a dedicated, empty development database. Do not use production credentials locally.
4. Configure the authentication variables required by your deployment platform. The current authentication implementation is platform-integrated; it is not a standalone username/password login system.
5. Generate and apply database migrations:

   ```bash
   pnpm db:push
   ```

6. Start the development server:

   ```bash
   pnpm dev
   ```

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm check` | Type-check the project |
| `pnpm test` | Run automated tests |
| `pnpm build` | Build the client and server |
| `pnpm start` | Start the production build |
| `pnpm db:push` | Generate and apply schema migrations |
| `pnpm db:migrate` | Apply checked-in migrations |

## Environment variables

See `.env.example`. Never commit `.env`, production credentials, OAuth secrets, signing keys, or database passwords. Use your hosting provider's secret manager for production values.

## Data policy

TireFlow does not ship with business seed records. Products, customers and orders should be created through the application and stored in the configured database. An empty database is expected to show empty states, not sample business records.

## Pre-release checklist

- [ ] Configure a dedicated production MySQL database and backups.
- [ ] Configure and verify production authentication, OAuth callback URLs and session secrets.
- [ ] Review administrator provisioning and least-privilege access.
- [ ] Apply migrations to the intended database and verify schema state.
- [ ] Verify product, customer, order and inventory workflows against real records.
- [ ] Complete order detail, payment-provider and reporting integrations before presenting those capabilities as live.
- [ ] Run `pnpm check`, `pnpm test` and `pnpm build` in CI.
- [ ] Configure HTTPS, trusted origins, logging, monitoring and backup restoration tests.
- [ ] Confirm `.env` and all secrets are excluded from Git history.

## License

MIT. See `package.json` for project metadata.
