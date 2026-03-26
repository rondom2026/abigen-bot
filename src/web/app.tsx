import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AuthGuard } from "./components/auth-guard";
import { AdminGuard } from "./components/admin-guard";
import { Toaster } from "@/components/ui/sonner";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

// User pages
import ListingsPage from "./pages/index";
import SettingsPage from "./pages/settings";
import ListingDetailPage from "./pages/listing-detail";
import DialogsPage from "./pages/dialogs";
import ChatDetailPage from "./pages/chat-detail";
import SignInPage from "./pages/sign-in";
import SignUpPage from "./pages/sign-up";
import SubscribePage from "./pages/subscribe";

// Admin pages
import AdminLoginPage from "./pages/admin/login";
import AdminDashboard from "./pages/admin/dashboard";
import AdminUsers from "./pages/admin/users";
import UserDetailPage from "./pages/admin/user-detail";
import AdminSubscriptions from "./pages/admin/subscriptions";
import AdminInvoices from "./pages/admin/invoices";

function App() {
  return (
    <Provider>
      <Switch>
        {/* Public */}
        <Route path="/sign-in" component={SignInPage} />
        <Route path="/sign-up" component={SignUpPage} />
        <Route path="/subscribe" component={SubscribePage} />

        {/* Admin */}
        <Route path="/admin/login" component={AdminLoginPage} />
        <Route path="/admin/users/:id">
          {(p) => <AdminGuard><UserDetailPage /></AdminGuard>}
        </Route>
        <Route path="/admin/users">
          <AdminGuard><AdminUsers /></AdminGuard>
        </Route>
        <Route path="/admin/subscriptions">
          <AdminGuard><AdminSubscriptions /></AdminGuard>
        </Route>
        <Route path="/admin/invoices">
          <AdminGuard><AdminInvoices /></AdminGuard>
        </Route>
        <Route path="/admin">
          <AdminGuard><AdminDashboard /></AdminGuard>
        </Route>

        {/* Protected user app */}
        <Route path="/">
          <AuthGuard><ListingsPage /></AuthGuard>
        </Route>
        <Route path="/listings/:id">
          {() => <AuthGuard><ListingDetailPage /></AuthGuard>}
        </Route>
        <Route path="/dialogs">
          <AuthGuard><DialogsPage /></AuthGuard>
        </Route>
        <Route path="/dialogs/:chatId">
          {() => <AuthGuard><ChatDetailPage /></AuthGuard>}
        </Route>
        <Route path="/settings">
          <AuthGuard><SettingsPage /></AuthGuard>
        </Route>
      </Switch>
      <Toaster position="top-right" richColors />
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
