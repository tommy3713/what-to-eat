import { Navigate, createBrowserRouter } from 'react-router'
import { HomeRedirect } from './features/auth/HomeRedirect'
import { LoginPage } from './features/auth/LoginPage'
import { RedirectIfSignedIn } from './features/auth/RedirectIfSignedIn'
import { RequireRole } from './features/auth/RequireRole'
import { ChefHomePage } from './features/chef/ChefHomePage'
import { ChefLayout } from './features/chef/ChefLayout'
import { NotYetPage } from './features/chef/NotYetPage'
import { OrderPage } from './features/order/OrderPage'
import { InventoryEditPage } from './features/inventory/InventoryEditPage'
import { InventoryNewPage } from './features/inventory/InventoryNewPage'
import { InventoryPage } from './features/inventory/InventoryPage'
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
        children: [
          // 有底部分頁列的頁面
          {
            element: <ChefLayout />,
            children: [
              { index: true, element: <ChefHomePage /> },
              { path: 'inventory', element: <InventoryPage /> },
              { path: 'settings', element: <SettingsPage /> },
              // 其餘頁面在 M2–M4 完成
              { path: '*', element: <NotYetPage /> },
            ],
          },
          // 全螢幕子頁面（左上角返回，沒有分頁列）
          { path: 'inventory/new', element: <InventoryNewPage /> },
          { path: 'inventory/:id', element: <InventoryEditPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
