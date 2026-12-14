/**
 * Starts the BUILT apps (dist/apps/<name>/main.js) in one terminal, each line
 * prefixed with the app's name. Plain Node.js, not NestJS.
 *
 *   npm run start:all                                   -> all 21 apps
 *   npm run start:all -- api-gateway auth-service castings-service
 *                                                       -> only those
 *
 * Build first: `npm run build`. Stop everything with Ctrl+C.
 *
 * In production each app is its own container/process instead (see
 * docker-compose.yml); this script is only a convenience for development.
 */
import { existsSync, readFileSync } from 'node:fs';
import { concurrently } from 'concurrently';

const nestCli = JSON.parse(readFileSync(new URL('../nest-cli.json', import.meta.url), 'utf8'));
const allApps = Object.entries(nestCli.projects)
  .filter(([, project]) => project.type === 'application')
  .map(([name]) => name);

const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !allApps.includes(name));
if (unknown.length > 0) {
  console.error(`Unknown app(s): ${unknown.join(', ')}\nKnown apps: ${allApps.join(', ')}`);
  process.exit(1);
}
const apps = requested.length > 0 ? requested : allApps;

const missing = apps.filter((name) => !existsSync(`dist/apps/${name}/main.js`));
if (missing.length > 0) {
  console.error(`Not built yet: ${missing.join(', ')}\nRun "npm run build" first.`);
  process.exit(1);
}

// Start the services before the HTTP entry points (not required: clients
// connect lazily, but it keeps the first requests from failing).
const httpApps = ['api-gateway', 'admin-api'];
const ordered = [...apps.filter((a) => !httpApps.includes(a)), ...apps.filter((a) => httpApps.includes(a))];

const colors = ['cyan', 'magenta', 'green', 'yellow', 'blue', 'red', 'white', 'gray'];
const { result } = concurrently(
  ordered.map((name, i) => ({
    name: name.replace(/-service$/, ''),
    command: `node dist/apps/${name}/main.js`,
    prefixColor: colors[i % colors.length],
  })),
  {
    prefix: 'name',
    padPrefix: true,
    killOthersOn: ['failure'], // one app crashes -> stop all, so you notice
    restartTries: 0,
  },
);

console.log(`Starting ${ordered.length} app(s). Press Ctrl+C to stop.`);
result.then(
  () => process.exit(0),
  () => process.exit(1),
);
