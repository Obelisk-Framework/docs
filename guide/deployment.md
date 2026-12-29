# Deployment

Obelisk's server stack combines the framework resource, the separate `oblsk_connector` resource, a database, and FXServer. The framework and connector are mounted read-only in Docker, so generate registries and build Vue assets on the host before starting FXServer. See [Installation](/guide/installation) for the initial setup.

## Runtime configuration

- Ensure `oblsk_connector` before `core` in `server.cfg`.
- Start one database profile at a time. MariaDB uses `db_driver "mysql"`; PostgreSQL uses `db_driver "postgres"` and requires `oblsk_connector`.
- The database hostname in the connection string must match the Compose service name: `mariadb` or `postgres`.
- In Docker, the FXServer entrypoint generates a process-scoped connector token and passes it to the connector sidecar and FXServer. For a non-Docker setup, configure the same secret for both processes according to the connector's deployment guide.
- Keep `server.cfg`, `.env`, license keys, database passwords, and connector tokens out of source control.

## Prepare a release

Use a tested framework and connector revision together. Before the maintenance window:

1. Review framework and plugin migrations for compatibility with the current database and any planned rollback.
2. Run the framework unit suites and the NUI build from the framework checkout. See [Testing](/guide/testing).
3. Regenerate module/plugin registries after adding or removing any module or plugin directory.
4. Keep the prior code revision and a verified database backup available.

The registries and NUI assets are generated from the local framework tree. Do this on the host because the framework mount is read-only inside FXServer. This preflight checks the currently installed revision; repeat the NUI build after pulling the new framework revision below.

~~~bash
FRAMEWORK_DIR=core
npm ci --prefix "$FRAMEWORK_DIR"
npm --prefix "$FRAMEWORK_DIR" run cli -- registry:generate
npm ci --prefix "$FRAMEWORK_DIR/web"
npm run build --prefix "$FRAMEWORK_DIR/web"
~~~

The published Compose file mounts `./core` as the `core` resource, so keep `FRAMEWORK_DIR=core`. If you rename the checkout to `framework`, update the Compose volume path to mount `./framework` at `/fxserver/server/resources/core` too.

## Safe upgrade with Docker Compose

From the infrastructure repository root, choose the active database profile and framework checkout directory. The published Compose file mounts `./core` as the `core` FXServer resource.

~~~bash
FRAMEWORK_DIR=core
DB_PROFILE=mariadb
~~~

Stop FXServer to prevent new writes while taking the backup and replacing resources:

~~~bash
docker compose stop fxserver
mkdir -p backups
docker compose --profile mariadb exec -T mariadb sh -c 'exec mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' > backups/mariadb-before-upgrade.sql
~~~

For PostgreSQL, leave `DB_PROFILE=postgres` and use the PostgreSQL dump command instead:

~~~bash
docker compose --profile postgres exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/postgres-before-upgrade.sql
~~~

Update only the selected code checkouts. `--ff-only` stops if a local checkout has diverged instead of rewriting it.

~~~bash
git pull --ff-only
git -C "$FRAMEWORK_DIR" pull --ff-only
git -C oblsk_connector pull --ff-only
npm ci --prefix "$FRAMEWORK_DIR"
npm ci --prefix oblsk_connector
npm --prefix "$FRAMEWORK_DIR" run cli -- registry:generate
npm ci --prefix "$FRAMEWORK_DIR/web"
npm run build --prefix "$FRAMEWORK_DIR/web"
~~~

Review any changed migrations, then update the FXServer artifact if needed and start the matching profile:

~~~bash
./scripts/update-fivem-server.sh
docker compose --profile "$DB_PROFILE" up --build -d "$DB_PROFILE" fxserver
docker compose logs --tail=200 fxserver
~~~

Compose profiles are named `mariadb` and `postgres`; do not start both. Watch the logs through migrations and confirm `[Obelisk] READY`. If boot stops at a migration error, leave FXServer stopped and inspect the migration and backup before retrying. Bootstrap runs pending migrations automatically and does not automatically roll back a migration.

Keep the SQL dump outside the live database volume. A code rollback does not reverse schema changes; restore a backup only as part of a deliberate rollback plan with FXServer stopped.

## Database switch

Change both the Compose profile and the ORM driver. For PostgreSQL, set the connection string to the `postgres` service and set `db_driver "postgres"`. Start `postgres` and `fxserver` under the PostgreSQL profile. Do not run the MariaDB profile alongside it. See [ORM dialects](/concepts/orm#dialects).

Native atomic transactions require a selected resource with a native `transactionSync` adapter. Obelisk includes adapters for `oblsk_connector`, `oxmysql`, and `ghmattimysql`; a compatible third-party resource can be selected with `db_connector`. `mysql-async` supports ordinary ORM queries but not `Database.transaction`. Only `oblsk_connector` supports `expectedAffectedRows`; other adapters reject guarded batches before dispatch.
