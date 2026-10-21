import { Navigate, createBrowserRouter } from 'react-router'
import { HomeRedirect } from './features/auth/HomeRedirect'
import { LoginPage } from './features/auth/LoginPage'
import { RedirectIfSignedIn } from './features/auth/RedirectIfSignedIn'
import { RequireRole } from './features/auth/RequireRole'
import { ChefHomePage } from './features/chef/ChefHomePage'
import { ChefLayout } from './features/chef/ChefLayout'
import { OrderPage } from './features/order/OrderPage'
import { FeedbackPage } from './features/feedback/FeedbackPage'
import { ChefFeedbackPage } from './features/feedback/ChefFeedbackPage'
import { ChefOrdersPage } from './features/orders/ChefOrdersPage'
import { StartOrderPage } from './features/orders/StartOrderPage'
import { InventoryEditPage } from './features/inventory/InventoryEditPage'
import { InventoryNewPage } from './features/inventory/InventoryNewPage'
import { InventoryPage } from './features/inventory/InventoryPage'
import { DinerGate } from './features/push/DinerGate'
import { IngredientPickerPage } from './features/recipes/IngredientPickerPage'
import { RecipeDraftLayout } from './features/recipes/RecipeDraftLayout'
import { RecipeEditPage } from './features/recipes/RecipeEditPage'
import { RecipesPage } from './features/recipes/RecipesPage'
import { RecipeViewPage } from './features/recipes/RecipeViewPage'
import { SeasoningPickerPage } from './features/recipes/SeasoningPickerPage'
import { EnablePushPage } from './features/push/EnablePushPage'
import { InstallPage } from './features/push/InstallPage'
import { SettingsPage } from './features/settings/SettingsPage'

/** 食譜編輯與兩個選擇頁共用同一份草稿（RecipeDraftLayout） */
const RECIPE_EDIT_CHILDREN = [
  { index: true, element: <RecipeEditPage /> },
  { path: 'ingredients', element: <IngredientPickerPage /> },
  { path: 'seasonings', element: <SeasoningPickerPage /> },
]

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
        children: [
          { path: '/order', element: <OrderPage /> },
          { path: '/feedback', element: <FeedbackPage /> },
        ],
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
              { path: 'recipes', element: <RecipesPage /> },
              { path: 'orders', element: <ChefOrdersPage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: '*', element: <Navigate to="/chef" replace /> },
            ],
          },
          // 全螢幕子頁面（左上角返回，沒有分頁列）
          { path: 'start', element: <StartOrderPage /> },
          { path: 'feedback', element: <ChefFeedbackPage /> },
          { path: 'inventory/new', element: <InventoryNewPage /> },
          { path: 'inventory/:id', element: <InventoryEditPage /> },
          { path: 'recipes/new', element: <RecipeDraftLayout />, children: RECIPE_EDIT_CHILDREN },
          { path: 'recipes/:id', element: <RecipeDraftLayout />, children: RECIPE_EDIT_CHILDREN },
          { path: 'orders/recipes/:id', element: <RecipeViewPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
