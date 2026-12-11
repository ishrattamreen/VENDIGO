import { createBrowserRouter } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import AuthPage from "../features/auth/AuthPage";
import ProtectedRoute from "../features/auth/ProtectedRoute";
import { PATHS } from "./navigation";

// Route-level code splitting: each page (and Leaflet, for the map) loads on demand.
const page = (loader) => ({ lazy: async () => ({ Component: (await loader()).default }) });

export const routes = [
  { path: PATHS.login, element: <AuthPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, ...page(() => import("../pages/Overview")) },
          { path: PATHS.vendorDashboard, ...page(() => import("../pages/VendorDashboard")) },
          { path: PATHS.inventory, ...page(() => import("../pages/Inventory")) },
          { path: PATHS.marketplace, ...page(() => import("../pages/Marketplace")) },
          { path: PATHS.liveMap, ...page(() => import("../pages/LiveMap")) },
          { path: PATHS.requestStop, ...page(() => import("../pages/RequestStop")) },
          { path: PATHS.notifications, ...page(() => import("../pages/Notifications")) },
          { path: "*", ...page(() => import("../pages/NotFound")) },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
