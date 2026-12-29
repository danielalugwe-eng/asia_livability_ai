# Archive

Kept for reference. Nothing here is used by the current site, and nothing here runs in CI.

- `terraform/`, `kestra/`, `.dvc/`, `Dockerfile`, `docker-compose.yml`, `.github/`: the old cloud setup.
  Paths inside these files still assume the repository root.
- `streamlit/`: the old Streamlit app, its nine pipeline scripts, model settings, tests and package
  list. It was replaced by `src/livability/` and `web/`. Its data files were never in Git; on the
  owner's computer they are still in `data/raw`, `data/processed`, `data/features` and `data/forecasts`.
  Its package list includes versions with known security advisories, so do not put it online.
