import { Hono } from 'hono';
import { cors } from "hono/cors";
import { createAuth } from "./auth";
import settingsRoutes from "./routes/settings";
import listingsRoutes from "./routes/listings";
import dialogsRoutes from "./routes/dialogs";
import pollRoutes from "./routes/poll";
import proxyRoutes from "./routes/proxy";
import subscriptionRoutes from "./routes/subscription";
import adminRoutes from "./routes/admin";
import { authMiddleware } from "./middleware/authentication";

const app = new Hono<{ Bindings: CloudflareBindings; Variables: { user: any; session: any } }>()
  .basePath('api');

app.use(cors({ origin: "*", credentials: true }));
app.use(authMiddleware);

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

// Better Auth handler — all /api/auth/* requests
app.all('/auth/*', (c) => {
  const auth = createAuth(`${new URL(c.req.url).protocol}//${new URL(c.req.url).host}`);
  return auth.handler(c.req.raw);
});

app.route('/settings', settingsRoutes);
app.route('/listings', listingsRoutes);
app.route('/dialogs', dialogsRoutes);
app.route('/poll', pollRoutes);
app.route('/proxy', proxyRoutes);
app.route('/subscription', subscriptionRoutes);
app.route('/admin', adminRoutes);

// Current user endpoint
app.get('/me', (c) => {
  const user = c.get("user");
  if (!user) return c.json({ user: null });
  return c.json({ user });
});

export default app;
