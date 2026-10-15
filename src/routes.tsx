import { Navigate, createBrowserRouter } from 'react-router'
import { HomeRedirect } from './features/auth/HomeRedirect'
import { LoginPage } from './features/auth/LoginPage'
import { RedirectIfSignedIn } from './features/auth/RedirectIfSignedIn'
import { RequireRole } from './features/auth/RequireRole'
import { ChefLayout } from './features/chef/ChefLayout'
import { NotYetPage } from './features/chef/NotYetPage'
import { OrderPage } from './features/order/OrderPage'
import { DinerGate } from './features/push/DinerGate'
import { EnablePushPage } from './features/push/EnablePushPage'
import { InstallPage } from './features/push/InstallPage'
import { SettingsPage } from './features/settings/SettingsPage'

export const router = createBrowserRouter([
  { path: '/', element: <HomeRedirect /> },
  {
    element: <RedirectIfSignedIn />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <RequireRole role="diner" />,
    children: [
      { path: '/install', element: <InstallPage /> },
      { path: '/enable-push', element: <EnablePushPage /> },
      {
        element: <DinerGate />,
        children: [{ path: '/order', element: <OrderPage /> }],
      },
    ],
  },
  {
    element: <RequireRole role="chef" />,
    children: [
      {
        path: '/chef',
        element: <ChefLayout />,
        children: [
          { path: 'settings', element: <SettingsPage /> },
          // 其餘頁面在 M1–M4 完成
          { index: true, element: <NotYetPage /> },
          { path: '*', element: <NotYetPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
