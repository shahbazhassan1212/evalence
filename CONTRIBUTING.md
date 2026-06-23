# Contributing

Thank you for your interest in contributing to Evalence. This project is intended to be production-ready for demonstration and hiring purposes; please follow these guidelines.

1. Code style
   - Follow existing TypeScript and Python styles.
   - Run linters before committing: `pnpm lint` and `flake8` (if configured).

2. Dependency pinning
   - Avoid using `latest` in `package.json`. Pin versions and commit the lockfile (`pnpm-lock.yaml`).
   - To update dependencies safely: `pnpm up <pkg>@<version>` and run the test suite.

3. Tests
   - Add unit/integration tests for any new feature. Python tests should use `pytest`.

4. CI
   - CI runs on GitHub Actions in `.github/workflows/ci.yml`. Keep the workflow green.

5. Security
   - Do not commit secrets. Use `.env` for local development and GitHub Secrets for workflows.

6. Pull Requests
   - Target the `main` branch and provide a clear description of changes and testing steps.
