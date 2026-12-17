# chemerysov.dev

Personal website of Andrii Chemerysov.

Built with Astro from `src/`, served by nginx.

## Local

```
pnpm install
pnpm dev        # http://localhost:6011
pnpm build
pnpm preview    # http://localhost:6012
```

The production image serves `dist/`, so it is built after the site:

```
pnpm build && docker compose build
docker run --rm -p 6012:80 ghcr.io/chemerysov/chemerysov:latest
```

## Deploy

```
./deploy.sh
```

The image is built on GitHub and runs on `eu1`. The shared steps are in `infrastructure/deploy/`.
