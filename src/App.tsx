import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { isSupabaseConfigured } from '@/lib/supabase'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PageLoader } from '@/components/ui/Spinner'

// Lazy-load every page so only the shell renders at startup
const Setup      = lazy(() => import('@/pages/Setup').then(m => ({ default: m.Setup })))
const AppLayout  = lazy(() => import('@/layouts/AppLayout').then(m => ({ default: m.AppLayout })))
const AuthLayout = lazy(() => import('@/layouts/AuthLayout').then(m => ({ default: m.AuthLayout })))
const WeeklyPlanner = lazy(() => import('@/pages/WeeklyPlanner').then(m => ({ default: m.WeeklyPlanner })))
const Dashboard  = lazy(() => import('@/pages/Dashboard').then(m => ({ default: m.Dashboard })))
const Tasks      = lazy(() => import('@/pages/Tasks').then(m => ({ default: m.Tasks })))
const Habits     = lazy(() => import('@/pages/Habits').then(m => ({ default: m.Habits })))
const Goals      = lazy(() => import('@/pages/Goals').then(m => ({ default: m.Goals })))
const Analytics  = lazy(() => import('@/pages/Analytics').then(m => ({ default: m.Analytics })))
const Settings   = lazy(() => import('@/pages/Settings').then(m => ({ default: m.Settings })))
const Login      = lazy(() => import('@/pages/auth/Login').then(m => ({ default: m.Login })))
const Register   = lazy(() => import('@/pages/auth/Register').then(m => ({ default: m.Register })))
const FinanceOverview = lazy(() => import('@/pages/finance/FinanceOverview').then(m => ({ default: m.FinanceOverview })))
const Transactions    = lazy(() => import('@/pages/finance/Transactions').then(m => ({ default: m.Transactions })))
const FinanceGoals    = lazy(() => import('@/pages/finance/FinanceGoals').then(m => ({ default: m.FinanceGoals })))

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  return user ? <Navigate to="/" replace /> : <>{children}</>
}

const AppRoutes: React.FC = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route element={<PublicRoute><AuthLayout /></PublicRoute>}>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        {/* Finance is the default landing screen */}
        <Route path="/"          element={<Navigate to="/finance/goals" replace />} />
        <Route path="/weekly"    element={<WeeklyPlanner />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/tasks"     element={<Tasks />} />
        <Route path="/habits"    element={<Habits />} />
        <Route path="/goals"     element={<Goals />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings"  element={<Settings />} />
        <Route path="/finance/goals"        element={<FinanceGoals />} />
        <Route path="/finance"              element={<FinanceOverview />} />
        <Route path="/finance/transactions" element={<Transactions />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
)

const App: React.FC = () => (
  <ThemeProvider>
    <ErrorBoundary>
      {!isSupabaseConfigured ? (
        <Suspense fallback={<PageLoader />}>
          <Setup />
        </Suspense>
      ) : (
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      )}
    </ErrorBoundary>
  </ThemeProvider>
)

export default App
