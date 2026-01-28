# Deploying the SeeWhy backend

Local (Docker Compose)

1. Build and start the service using Docker Compose:

```bash
docker-compose up --build -d
```

1. Confirm container is running:

```bash
docker ps
```

1. View container logs:

```bash
docker-compose logs -f server
```

1. Verify API:

```bash
curl http://localhost:4001/ping
curl -X POST http://localhost:4001/api/auth/login -H "Content-Type: application/json" -d '{"username":"@creator"}'
```

CI / Registry

- The repository contains a GitHub Actions workflow at `.github/workflows/docker-publish.yml` that builds and pushes the `server` image to GitHub Container Registry (`ghcr.io`).
- On push to `main` the action will tag and push `ghcr.io/<owner>/seewhy:latest`.
- Ensure `GITHUB_TOKEN` has `packages:write` permission (default in GitHub Actions) and the repository owner permits package publishing.

If you want Docker Hub instead, this repo also includes `.github/workflows/dockerhub-publish.yml` which pushes to Docker Hub using `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` repository secrets.

To use Docker Hub from GitHub Actions:

1. Add repository secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` (a personal access token or Docker Hub access token).
2. Push to `main` or run the workflow manually from the Actions tab.
