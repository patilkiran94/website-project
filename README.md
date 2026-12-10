# 🌐 Portfolio Website on Kubernetes: CI/CD and GitOps

A personal portfolio website packaged as a Docker image and deployed to a self-managed Kubernetes cluster. Jenkins builds, scans and pushes the image, and ArgoCD keeps the cluster in sync with this repository.

It runs alongside the [Mario game](https://github.com/patilkiran94/mario-project) on the same domain, split by URL path.

## Architecture

```
git push
   │
   ▼
Jenkins: checkout → build image → Trivy scan → push to Docker Hub → deploy → smoke test
                                                                         │
GitHub (k8s/ manifests) ──────> ArgoCD (auto-sync, self-heal) ──────────┘
                                   │
                                   ▼
   Traefik Ingress  /website  ─(strip prefix)─>  website Service ─> 2 × nginx pods
                                                                      │
                        Prometheus + Grafana (metrics) · Loki + Alloy (logs)
```

Both apps share one domain:

```
<your-domain>/          -> Mario game
<your-domain>/website   -> this portfolio
```

## Tech stack

| Area | Tool |
|------|------|
| Frontend | HTML, CSS, JavaScript |
| Container | Docker, `nginx:alpine` |
| Orchestration | Kubernetes (kubeadm) |
| Ingress | Traefik with redirect and strip-prefix middlewares |
| CI | Jenkins |
| Security scan | Trivy (HIGH and CRITICAL, report-only) |
| GitOps | ArgoCD |
| Observability | Prometheus, Grafana, Loki, Alloy |

## Repository layout

```
website-project/
├── site/
│   ├── index.html
│   ├── css/style.css
│   ├── js/script.js
│   └── Dockerfile
├── k8s/
│   ├── 00-namespace.yaml
│   ├── 02-deployment.yaml    # 2 replicas, readiness probe, imagePullPolicy: Always
│   ├── 03-service.yaml       # ClusterIP
│   ├── 04-middleware.yaml    # Traefik redirect + stripPrefix
│   └── 05-ingress.yaml       # path /website
├── Jenkinsfile
└── README.md
```

## Run locally

```bash
cd site
docker build -t portfolio:local .
docker run --rm -p 8080:80 portfolio:local
# open http://localhost:8080
```

## Build and verify the image

```bash
export DH_USER=<your-dockerhub-username>
docker build --no-cache -t $DH_USER/portfolio:1.0 ./site
docker run --rm $DH_USER/portfolio:1.0 grep "<title>" /usr/share/nginx/html/index.html
docker push $DH_USER/portfolio:1.0
```

Always check the built image's content before pushing. An early build in this project shipped nginx's default welcome page instead of the site.

## Deploy

```bash
kubectl apply -f k8s/
kubectl rollout status deploy/website -n website
```

Or register it with ArgoCD:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: website
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/patilkiran94/website-project.git
    targetRevision: main
    path: k8s
  destination:
    server: https://kubernetes.default.svc
    namespace: website
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

## How the sub-path routing works

The page uses relative links (`css/style.css`) but is served at `/website`. Two Traefik middlewares fix this:

- **redirect:** sends `/website` to `/website/` so relative links resolve correctly.
- **strip:** removes the `/website` prefix before the request reaches nginx.

They are attached to the Ingress through the annotation `<namespace>-<middleware>@kubernetescrd`.

## Jenkins credentials

Create these in Jenkins before running the pipeline:

| ID | Type | Used for |
|----|------|----------|
| `dockerhub-creds` | Username and password | Pushing images |
| `github-creds` | Username and token | Committing manifest changes |
| `argocd-creds` | Secret text | ArgoCD CLI login |

Never commit tokens or passwords to this repository.

## Verify

```bash
curl -sI -H "Host: <your-domain>" http://<node-ip>/website     # expect 301
curl -s  -H "Host: <your-domain>" http://<node-ip>/website/    # expect HTML
```

## Screenshots

Add images to a `docs/` folder and link them here:

```markdown
![Portfolio](docs/portfolio.png)
![Jenkins pipeline](docs/jenkins.png)
![ArgoCD](docs/argocd.png)
```

## Known limitations

- No persistent storage for Prometheus, Grafana and Loki
- No HTTPS yet
- Trivy reports findings but does not fail the build
- Jenkins and ArgoCD are on plain HTTP or self-signed HTTPS and should not be exposed publicly

## Roadmap

- [ ] Persistent storage
- [ ] HTTPS with Let's Encrypt
- [ ] Enforce Trivy (`--exit-code 1`) after reviewing a baseline
- [ ] Alertmanager notifications for alerts and pipeline failures
- [ ] Automatic rollback when the smoke test fails

## Related

- [mario-project](https://github.com/patilkiran94/mario-project): the Mario manifests and alerts

## Author

**Kiran Patil**, Senior Engineer
[GitHub](https://github.com/patilkiran94) · [LinkedIn](https://www.linkedin.com/in/kiran-patil-8a9148104/)
