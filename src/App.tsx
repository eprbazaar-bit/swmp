/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useRouter } from './hooks/useRouter';
import { useSeo } from './hooks/useSeo';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileBottomBar } from './components/MobileBottomBar';
import { RegistrationAssistModal } from './components/RegistrationAssistModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { SwmRegistrationPage } from './pages/SwmRegistrationPage';
import { BwgRegistrationPage } from './pages/BwgRegistrationPage';
import { WasteFacilitiesPage } from './pages/WasteFacilitiesPage';
import { SwmCompliancePage } from './pages/SwmCompliancePage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ScraplinePartnerPage } from './pages/ScraplinePartnerPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { LegalPage } from './pages/LegalPages';
import { SwmFeeCalculatorPage } from './pages/SwmFeeCalculatorPage';
import { RegulatoryLibraryPage } from './pages/RegulatoryLibraryPage';

function AppShell() {
  const { route, navigate } = useRouter();
  const [assistModalOpen, setAssistModalOpen] = useState(false);

  useSeo(route);

  const openAssistModal = () => setAssistModalOpen(true);
  const closeAssistModal = () => setAssistModalOpen(false);

  // Dedicated full-viewport layouts for Admin Login, Admin Dashboard & Staff-Only Admin Settings
  if (route === '/admin/login') {
    return <AdminLoginPage onNavigate={navigate} />;
  }
  if (route === '/admin/dashboard') {
    return <AdminDashboardPage onNavigate={navigate} />;
  }
  if (route === '/admin-settings') {
    return <AdminSettingsPage onNavigate={navigate} />;
  }

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
      case '/about':
        return <AboutPage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
      case '/swm-registration':
        return <SwmRegistrationPage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
      case '/bwg-registration':
        return <BwgRegistrationPage onOpenAssistModal={openAssistModal} />;
      case '/waste-facilities':
        return <WasteFacilitiesPage onOpenAssistModal={openAssistModal} />;
      case '/swm-compliance':
        return <SwmCompliancePage onOpenAssistModal={openAssistModal} />;
      case '/resources':
        return <ResourcesPage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
      case '/regulatory-library':
        return <RegulatoryLibraryPage onNavigate={navigate} />;
      case '/swm-fee-calculator':
        return (
          <SwmFeeCalculatorPage onNavigate={navigate} onOpenAssistModal={openAssistModal} />
        );
      case '/scrapline-partnership':
        return <ScraplinePartnerPage onOpenAssistModal={openAssistModal} />;
      case '/contact':
        return <ContactPage onOpenAssistModal={openAssistModal} />;
      case '/login':
        return <LoginPage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
      case '/customer/dashboard':
        return <CustomerDashboardPage onNavigate={navigate} />;
      case '/privacy-policy':
        return <LegalPage variant="privacy" />;
      case '/terms-and-conditions':
        return <LegalPage variant="terms" />;
      case '/disclaimer':
        return <LegalPage variant="disclaimer" />;
      default:
        return <HomePage onNavigate={navigate} onOpenAssistModal={openAssistModal} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF9] text-[#0B1F3A]">
      <Header
        currentRoute={route}
        onNavigate={navigate}
        onOpenAssistModal={openAssistModal}
      />

      <main className="flex-1">{renderPage()}</main>

      <Footer onNavigate={navigate} onOpenAssistModal={openAssistModal} />

      <MobileBottomBar
        currentRoute={route}
        onNavigate={navigate}
        onOpenAssistModal={openAssistModal}
      />

      <RegistrationAssistModal isOpen={assistModalOpen} onClose={closeAssistModal} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SettingsProvider>
          <LanguageProvider>
            <AppShell />
          </LanguageProvider>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
