import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Landing from './pages/Landing';
import ProfileSetup from './pages/ProfileSetup';
import Discover from './pages/Discover';
import Messages from './pages/Messages';
import EditProfile from './pages/EditProfile';
import Settings from './pages/Settings';
import AdminPanel from './pages/AdminPanel';
import BottomNavigation from './components/BottomNavigation';
import { ReactNode } from 'react';

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return user ? <>{children}</> : <Navigate to="/login" replace />;
};

// Component to conditionally show bottom navigation
const NavigationWrapper = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const { user } = useAuth();
  
  const showNavigation = user && ['/discover', '/messages', '/edit-profile', '/settings'].includes(location.pathname);
  
  return (
    <>
      {children}
      {showNavigation && <BottomNavigation />}
    </>
  );
};

function AppRoutes() {
  const { user } = useAuth();
  
  return (
    <NavigationWrapper>
      <Routes>
        {/* Redirect root to appropriate page based on auth status */}
        <Route path="/" element={user ? <Navigate to="/discover" replace /> : <Navigate to="/login" replace />} />
        
        {/* Public Routes */}
        <Route path="/login" element={user ? <Navigate to="/discover" replace /> : <Landing isLogin={true} />} />
        <Route path="/signup" element={user ? <Navigate to="/discover" replace /> : <Landing isLogin={false} />} />
        
        {/* Protected Routes */}
        <Route path="/discover" element={
          <ProtectedRoute>
            <Discover />
          </ProtectedRoute>
        } />
        
        <Route path="/profile-setup" element={
          <ProtectedRoute>
            <ProfileSetup />
          </ProtectedRoute>
        } />
        
        <Route path="/messages" element={
          <ProtectedRoute>
            <SocketProvider>
              <Messages />
            </SocketProvider>
          </ProtectedRoute>
        } />
        
        <Route path="/edit-profile" element={
          <ProtectedRoute>
            <EditProfile />
          </ProtectedRoute>
        } />
        
        <Route path="/settings" element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        } />
        
        <Route path="/admin" element={
          <ProtectedRoute>
            <AdminPanel />
          </ProtectedRoute>
        } />
        
        {/* Catch-all route redirects to appropriate page */}
        <Route path="*" element={<Navigate to={user ? "/discover" : "/login"} replace />} />
      </Routes>
    </NavigationWrapper>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;