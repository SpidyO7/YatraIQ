import { Navbar } from './components/Navbar';
import { ToastStack } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { EmergencyPage } from './pages/EmergencyPage';
import { ExplorePage } from './pages/ExplorePage';
import { LandingPage } from './pages/LandingPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { RailwayPage } from './pages/RailwayPage';
import { SettingsPage } from './pages/SettingsPage';
import { TrafficPage } from './pages/TrafficPage';

function AppShell() {
  const { page } = useApp();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <Navbar />
      <main>
        {page === 'landing' && <LandingPage />}
        {page === 'explore' && <ExplorePage />}
        {page === 'traffic' && <TrafficPage />}
        {page === 'railway' && <RailwayPage />}
        {page === 'emergency' && <EmergencyPage />}
        {page === 'trips' && <MyTripsPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ThemeProvider>
  );
}
