# chemerysov.dev

Personal website of Andrii Chemerysov.

Until the site is ready, the domain serves the placeholder in `placeholder/`: static files behind nginx, with no build step.

## Local

```
docker compose build
docker run --rm -p 6012:80 ghcr.io/chemerysov/chemerysov:latest
```

## Deploy

```
./deploy.sh
```

The image is built on GitHub and runs on `useast1`. The shared steps are in `infrastructure/deploy/`.
