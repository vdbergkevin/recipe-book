# Antojo a la mano

A small, self-hosted recipe collection for food, drinks, and all the notes that make a recipe yours. It has no accounts or sign-in: edit mode is a lightweight interface toggle, intended for a trusted private network.

## What is included

- Browse, search, and filter food and drink recipes
- Switch between the custom Antojo a la mano look and every built-in DaisyUI theme
- Switch the complete interface between English, Dutch, and Spanish
- Detailed recipe pages with checkable ingredients and a print layout
- Upload, preview, replace, and remove your own recipe photos
- Autosave unfinished recipe edits as local drafts and restore them when you return
- Store chefs once and link them to multiple recipes, with individual creator filtering and sorting
- Scale ingredient quantities to any serving count and mark ingredients as optional
- Link related recipes such as sauces, sides, drinks, and components
- An edit-mode toggle that reveals add and edit controls
- Structured ingredients, ordered steps, categories, tags, timings, sources, and notes
- Selectable SQLite and PostgreSQL persistence with automatic migrations and a small starter collection
- A Bun-powered production build, Docker Compose setup, and multi-architecture container workflow

## Local development

Requirements: [Bun](https://bun.sh/) 1.3 or newer.

```sh
bun install
cp .env.example .env
bun run dev
```

The SQLite file is created at `data/recipes.db` on first use. Uploaded photos (up to 8 MB each) are stored in `data/uploads`. The app also applies migrations and inserts three starter recipes when the database is empty.

Useful checks:

```sh
bun run check
bun run test
bun run lint
bun run build
```

After changing the SQLite schema, create a migration with:

```sh
bun run db:generate:sqlite
```

For PostgreSQL schema changes, use:

```sh
bun run db:generate:postgres
```

## Self-host with Docker Compose

Copy the example configuration and change any values you want to override:

```sh
cp .env.example .env
```

```sh
docker compose up -d --build
```

Docker Compose starts PostgreSQL 17 and waits for it to become healthy before starting the application. The app is available at `http://localhost:3000`. Recipe data lives in the named `postgres-data` volume; uploaded photos live in the local `data` directory. Back up both regularly.

Change `POSTGRES_PASSWORD` in `.env` before deploying. Set `PUBLIC_APP_NAME` to change the name shown in the header and browser titles, and set `ORIGIN` to the real HTTPS address when you place the app behind a reverse proxy. If the app is reachable beyond a trusted home network, put it behind a private VPN or an authenticated reverse proxy—the edit-mode switch is intentionally not a security boundary.

## Container builds on GitHub

The `Build and publish container` GitHub Actions workflow validates the Docker image for pull requests. Pushes to `main`, `v*` tags, and manual workflow runs publish AMD64 and ARM64 images to GitHub Container Registry with `latest` and commit-SHA tags. The workflow also publishes a build-provenance attestation.

Push `main` to `vdbergkevin/recipe-book` to trigger the first publication:

```text
ghcr.io/vdbergkevin/recipe-book:latest
```

GitHub creates a new container package as private. After the first successful workflow, open the package settings for `vdbergkevin/recipe-book`, choose **Change visibility**, and make it public. This is a one-time setting; later workflow runs keep replacing the public `latest` image without needing a personal access token.

Anyone can then pull it anonymously:

```sh
docker pull ghcr.io/vdbergkevin/recipe-book:latest
```

## Database backends

SQLite remains the zero-configuration default for `bun run dev`. Set `DATABASE_DIALECT=postgres` to use PostgreSQL instead. A `postgres://` or `postgresql://` `DATABASE_URL` also selects PostgreSQL automatically when `DATABASE_DIALECT` is omitted.

The PostgreSQL connection accepts `POSTGRES_URL`, a PostgreSQL `DATABASE_URL`, or the individual `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_SSLMODE` values. Docker Compose selects PostgreSQL automatically. Both backends apply their own versioned migrations and seed an empty database on startup.

To verify a local PostgreSQL instance with the same migration and repository code used by the app:

```sh
DATABASE_DIALECT=postgres \
POSTGRES_HOST=127.0.0.1 \
POSTGRES_DB=antojo \
POSTGRES_USER=antojo \
POSTGRES_PASSWORD=your-password \
bun run db:smoke:postgres
```

The smoke test migrates and seeds the database, then verifies search, multi-author relations, optional ingredients, and complete recipe create/update/delete behavior. Switching backends does not copy existing SQLite recipes into PostgreSQL automatically; export/import migration remains a separate operation if you already have data to preserve.
