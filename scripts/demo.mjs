/**
 * End-to-end DEMO: drives the running system through its public API, the
 * admin API and the chat WebSocket, the way a web/mobile client would.
 * Plain Node.js (fetch + socket.io-client), not NestJS.
 *
 *   npm run build
 *   npm run start:all     (terminal 1: keep it running)
 *   npm run demo          (terminal 2)
 *
 * Watch terminal 1 while the demo runs: you will see requests hop between
 * services and events fan out (e.g. one "casting published" event reaching
 * search, recommendation, bookmarks and analytics).
 *
 * All data is in memory: restarting the services forgets everything. Every
 * demo run uses new email addresses, so you can run it many times.
 */
import { createHmac, randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';

const API = process.env.DEMO_API_URL ?? 'http://localhost:3000/api/v1';
const HEALTH = process.env.DEMO_HEALTH_URL ?? 'http://localhost:3000/api/health/services';
const ADMIN = process.env.DEMO_ADMIN_URL ?? 'http://localhost:3100/admin/v1';
const CHAT = process.env.DEMO_CHAT_URL ?? 'http://localhost:3200/chat';
const WEBHOOK_SECRET = process.env.PAYMENTS_WEBHOOK_SECRET ?? 'whsec_dev_secret';
const ADMIN_EMAIL = process.env.DEV_ADMIN_EMAIL ?? 'admin@action.local';
const ADMIN_PASSWORD = process.env.DEV_ADMIN_PASSWORD ?? 'admin-password';

const run = Date.now().toString(36);
const sockets = [];

// ----------------------------------------------------------------- helpers --
let stepNo = 0;
const step = (title) => console.log(`\n\x1b[1m${++stepNo}. ${title}\x1b[0m`);
const info = (text) => console.log(`   ${text}`);

async function call(method, url, { token, body, headers = {}, rawBody } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(body || rawBody ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: rawBody ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    const error = new Error(`${method} ${url} -> ${response.status}: ${JSON.stringify(data)}`);
    error.status = response.status;
    throw error;
  }
  return data;
}
const api = (method, path, options) => call(method, `${API}${path}`, options);
const admin = (method, path, options) => call(method, `${ADMIN}${path}`, options);

/** Events are asynchronous: poll until `check` returns something truthy. */
async function waitFor(label, check, timeoutMs = 10_000) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeoutMs) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for: ${label}${lastError ? ` (last error: ${lastError.message})` : ''}`);
}

function connectChat(token, name) {
  return new Promise((resolve, reject) => {
    const socket = io(CHAT, { auth: { token }, transports: ['websocket'], reconnection: false });
    sockets.push(socket);
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (error) => reject(new Error(`${name} could not connect to chat: ${error.message}`)));
    socket.on('exception', (error) => info(`[ws ${name}] exception ${JSON.stringify(error)}`));
  });
}

/** What the payment provider would do after the user pays: call our webhook. */
async function simulateProviderWebhook(sessionId) {
  const rawBody = JSON.stringify({ id: `evt_${randomUUID()}`, type: 'checkout.session.completed', data: { sessionId } });
  const signature = createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  return api('POST', '/webhooks/payments', { rawBody, headers: { 'x-signature': signature } });
}

// -------------------------------------------------------------------- demo --
async function main() {
  step('Is everything running?');
  let health;
  try {
    health = await call('GET', HEALTH);
  } catch (error) {
    throw new Error(`The API gateway is not reachable (${error.message}).\n   Start the system first: npm run build && npm run start:all`);
  }
  const down = health.services.filter((s) => s.status !== 'ok').map((s) => s.service);
  info(`${health.services.length - down.length}/${health.services.length} services up`);
  if (down.length > 0) {
    throw new Error(`Some services are down: ${down.join(', ')}. The demo needs all of them (npm run start:all).`);
  }

  step('Sign up a director and an actor (auth-service)');
  const director = await api('POST', '/auth/register', {
    body: { email: `olena.${run}@demo.local`, password: 'demo-password', displayName: 'Olena Director', role: 'director' },
  });
  const actor = await api('POST', '/auth/register', {
    body: { email: `taras.${run}@demo.local`, password: 'demo-password', displayName: 'Taras Actor', role: 'actor' },
  });
  info(`director ${director.user.email}, actor ${actor.user.email}`);

  step('Actor fills in the profile (users-service creates it from the USER_REGISTERED event)');
  await waitFor('actor profile created', () => api('GET', '/users/me/profile', { token: actor.accessToken }));
  const profile = await api('PATCH', '/users/me/profile', {
    token: actor.accessToken,
    body: {
      bio: 'Theatre and film actor, 8 years on stage.',
      location: 'Kyiv',
      skills: ['drama', 'stage combat', 'English'],
      ageMin: 25,
      ageMax: 35,
      mediaLinks: [{ kind: 'showreel', url: 'https://vimeo.com/123456', title: 'Showreel 2026' }],
    },
  });
  info(`profile completeness: ${profile.completeness}%`);

  step('Both open the chat WebSocket (messaging-service, Socket.IO)');
  const actorSocket = await connectChat(actor.accessToken, 'actor');
  const directorSocket = await connectChat(director.accessToken, 'director');
  const liveNotifications = [];
  actorSocket.on('notification', (n) => liveNotifications.push(n));
  info('connected');

  step('Director posts a casting -> moderation -> published -> indexed, matched, counted');
  const casting = await api('POST', '/castings', {
    token: director.accessToken,
    body: {
      title: 'Lead actor for a short drama',
      description: 'Looking for a male actor 25-35 for the lead role in a festival short film. Two shooting days.',
      roleType: 'actor',
      location: 'Kyiv',
      payType: 'paid',
      payAmount: 400,
      requirements: ['25-35 years', 'drama experience'],
    },
  });
  info(`created: status=${casting.status}`);
  const published = await waitFor('casting published', async () => {
    const c = await api('GET', `/castings/${casting.id}`, { token: director.accessToken });
    return c.status === 'published' && c;
  });
  info(`after automatic moderation: status=${published.status}`);

  step('Actor finds it: search, personal feed and a "new match" notification');
  const results = await waitFor('casting in the search index', async () => {
    const r = await api('GET', `/search?text=short%20drama&type=casting`);
    return r.items.some((d) => d.id === casting.id) && r;
  });
  info(`search "short drama": ${results.total} result(s), facets ${JSON.stringify(results.facets.location ?? {})}`);
  const feed = await api('GET', '/feed', { token: actor.accessToken });
  const feedItem = feed.find((f) => f.castingId === casting.id);
  info(`feed: ${feed.length} item(s); ours scored ${feedItem?.score} because ${feedItem?.reasons.join(', ')}`);
  const matchNotice = await waitFor('match notification', async () => {
    const list = await api('GET', '/notifications', { token: actor.accessToken });
    return list.find((n) => n.type === 'casting.recommended');
  }).catch(() => undefined);
  info(`notification: ${matchNotice ? `"${matchNotice.title}"` : '(none - check notification-service logs)'}`);

  step('Actor applies, director shortlists (applications-service)');
  const application = await api('POST', `/castings/${casting.id}/applications`, {
    token: actor.accessToken,
    body: { coverLetter: 'I would love to play this role. Showreel is in my profile.' },
  });
  const forCasting = await api('GET', `/castings/${casting.id}/applications`, { token: director.accessToken });
  info(`director sees ${forCasting.length} application(s)`);
  const shortlisted = await api('PATCH', `/applications/${application.id}/status`, {
    token: director.accessToken,
    body: { status: 'shortlisted' },
  });
  info(`application status: ${shortlisted.status}`);
  // notification-service -> IN_APP_NOTIFICATION_CREATED -> messaging-service -> socket
  const statusNotice = await waitFor('live notification over WebSocket', () =>
    liveNotifications.find((n) => n.type === 'application.status_changed'),
  ).catch(() => undefined);
  info(statusNotice
    ? `actor got it live on the socket: "${statusNotice.title}"`
    : `no live notification arrived (got ${liveNotifications.length} other(s))`);

  step('They chat in real time');
  const conversation = await api('POST', '/conversations', {
    token: actor.accessToken,
    body: { participantId: director.user.id },
  });
  const received = new Promise((resolve) => directorSocket.once('message:new', resolve));
  const ack = await actorSocket.timeout(5_000).emitWithAck('message:send', {
    conversationId: conversation.id,
    body: 'Hello! When is the audition?',
  });
  const delivered = await received;
  info(`actor's message acknowledged (id ${ack.id.slice(0, 8)}...), director received: "${delivered.body}"`);

  step('A scam casting is held for review; an admin rejects it (admin-api)');
  const scam = await api('POST', '/castings', {
    token: director.accessToken,
    body: {
      title: 'Easy money for actors',
      description: 'Registration fee 50 USDT required. Contact only via WhatsApp. Pay 50000 USD per day!',
      roleType: 'actor',
      payType: 'paid',
      payAmount: 50000,
    },
  });
  const adminTokens = await api('POST', '/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  const queued = await waitFor('scam casting in the moderation queue', async () => {
    const queue = await admin('GET', '/moderation/queue?status=pending', { token: adminTokens.accessToken });
    return queue.find((item) => item.contentId === scam.id);
  });
  info(`queued with score ${queued.autoScore}, flags: ${queued.flags.join(', ')}`);
  await admin('POST', `/moderation/queue/${queued.id}/decision`, {
    token: adminTokens.accessToken,
    body: { decision: 'rejected', note: 'Asks applicants for money' },
  });
  const rejected = await waitFor('scam casting rejected', async () => {
    const c = await api('GET', `/castings/${scam.id}`, { token: director.accessToken });
    return c.status === 'rejected' && c;
  });
  info(`scam casting status: ${rejected.status}`);
  try {
    await admin('GET', '/analytics/summary', { token: actor.accessToken });
  } catch (error) {
    info(`and an actor calling the admin API gets HTTP ${error.status} (RolesGuard)`);
  }

  step('Actor upgrades to PRO; director boosts the casting (payments -> entitlements)');
  const proCheckout = await api('POST', '/payments/checkout', {
    token: actor.accessToken,
    body: { kind: 'subscription', plan: 'pro' },
  });
  info(`checkout: ${proCheckout.amountCents / 100} ${proCheckout.currency.toUpperCase()} at ${proCheckout.checkoutUrl}`);
  await simulateProviderWebhook(proCheckout.id);
  const actorRights = await waitFor('PRO plan active', async () => {
    const e = await api('GET', '/entitlements/me', { token: actor.accessToken });
    return e.plan === 'pro' && e;
  });
  info(`actor plan: ${actorRights.plan}, features: ${actorRights.features.join(', ')}`);
  const boostCheckout = await api('POST', '/payments/checkout', {
    token: director.accessToken,
    body: { kind: 'boost', boostTargetType: 'casting', boostTargetId: casting.id },
  });
  await simulateProviderWebhook(boostCheckout.id);
  const directorRights = await waitFor('boost active', async () => {
    const e = await api('GET', '/entitlements/me', { token: director.accessToken });
    return e.activeBoosts.length > 0 && e;
  });
  info(`director has ${directorRights.activeBoosts.length} active boost(s), until ${directorRights.activeBoosts[0].expiresAt}`);
  const boostedFeed = await waitFor('boost visible in the feed', async () => {
    const f = await api('GET', '/feed', { token: actor.accessToken });
    return f.find((item) => item.castingId === casting.id && item.boosted) && f;
  }).catch(() => undefined);
  info(boostedFeed ? 'the casting is now marked as boosted in the feed' : 'boost not visible in the feed yet');

  step('Actor uploads a headshot (media-service: pre-signed URL -> processing queue)');
  const asset = await api('POST', '/media/upload-url', {
    token: actor.accessToken,
    body: { kind: 'photo', fileName: 'headshot.jpg', contentType: 'image/jpeg', sizeBytes: 2_000_000 },
  });
  info(`upload to: ${asset.uploadUrl}`);
  await api('POST', `/media/${asset.id}/complete`, { token: actor.accessToken });
  const ready = await waitFor('media processed', async () => {
    const a = await api('GET', `/media/${asset.id}`, { token: actor.accessToken });
    return a.status === 'ready' && a;
  });
  info(`status: ${ready.status}, thumbnails: ${ready.thumbnails.length}`);

  step('Admin runs the aggregation pipeline (aggregation -> parser -> dedup -> moderation -> castings)');
  const { queued: crawls } = await admin('POST', '/aggregation/run', { token: adminTokens.accessToken });
  info(`${crawls} source(s) queued for crawling`);
  const aggregated = await waitFor('aggregated castings published', async () => {
    const page = await api('GET', '/castings?limit=100');
    const items = page.items.filter((c) => c.source === 'aggregated');
    return items.length > 0 && items;
  });
  await new Promise((resolve) => setTimeout(resolve, 1_500)); // let the rest of the pipeline settle
  const queue = await admin('GET', '/moderation/queue?status=pending', { token: adminTokens.accessToken });
  info(`published from external sources: ${aggregated.length} (e.g. "${aggregated[0].title}")`);
  info(`waiting for a human in the moderation queue: ${queue.length}`);

  step('Admin looks at the numbers (analytics-service)');
  const summary = await admin('GET', '/analytics/summary', { token: adminTokens.accessToken });
  for (const t of summary.targets2026) {
    info(`${t.metric.padEnd(28)} ${String(t.current).padStart(4)} / ${t.target}  (${t.progressPercent}%)`);
  }

  console.log('\n\x1b[32mDemo finished successfully.\x1b[0m');
}

main()
  .catch((error) => {
    console.error(`\n\x1b[31mDemo failed:\x1b[0m ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => sockets.forEach((socket) => socket.close()));
