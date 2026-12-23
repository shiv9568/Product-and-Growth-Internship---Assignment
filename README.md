# HireFlow

## Start locally on Ubuntu
Use Node 24 LTS with npm as a normal user. Node 26 is also allowed. First launch needs internet to install packages, including the local PostgreSQL binaries.

```sh
npm run dev
```

Wait for “HireFlow ready”, then open http://localhost:3000. In a second terminal in this same folder, run `npm run password` to get your local login password. Keep it private. Stop with Ctrl+C. Use the same start command after changes.

The launcher builds the UI, starts a loopback-only PostgreSQL 17 database and applies the migration. The local launcher uses .hireflow/local.json and .hireflow/postgres. Keep the entire .hireflow directory private and backed up. Existing .env and Docker volumes are left alone. Previous records are not imported. If port 3000 is already occupied, stop the previous service first.

## Checks
Run `npm run verify` for a typechecked build and tests with a separate local PostgreSQL cluster. For browser QA start the app, then run `npx playwright install chromium` and `npm run browser` from another terminal. Browser QA creates a fictional plan in the local workspace.

## Production
Use a hosted persistent PostgreSQL database, npm run build, npm run migrate and npm start. The local launcher is for development only. See [architecture](docs/BLUEPRINT.md), [release and Claude setup](docs/RELEASE.md), [recording script](docs/DEMO.md) and [verification log](docs/PROGRESS.md).
# Product-and-Growth-Internship---Assignment
# Product-and-Growth-Internship---Assignment
# Product-and-Growth-Internship---Assignment
