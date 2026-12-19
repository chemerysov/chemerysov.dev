# chemerysov.dev

The personal website of Andrii Chemerysov, at [chemerysov.dev](https://chemerysov.dev). Built with Astro and served by nginx.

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

`./deploy.sh` has the workflow build the site and the image on GitHub, then runs the image on the server, using shared steps kept in a private repository.

## Licence

The code is under the MIT License. The text, the CV and the images are © 2026 Andrii Chemerysov, all rights reserved. The fonts, Newsreader and Figtree, are under the SIL Open Font License, copied into `public/fonts/`.
