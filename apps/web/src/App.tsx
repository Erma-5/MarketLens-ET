import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { RootLayout } from './layouts/RootLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { SubmitPricePage } from './pages/SubmitPricePage';
import { ComparisonPage } from './pages/ComparisonPage';
import { HistoryPage } from './pages/HistoryPage';
import { MarketsPage } from './pages/MarketsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ContributorProfilePage } from './pages/ContributorProfilePage';
import { EditProfilePage } from './pages/EditProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SubscribePage } from './pages/SubscribePage';
import { PaymentProcessingPage } from './pages/PaymentProcessingPage';
import { PaymentSuccessPage } from './pages/PaymentSuccessPage';
import { PaymentFailedPage } from './pages/PaymentFailedPage';
import { SubscriptionManagementPage } from './pages/SubscriptionManagementPage';
import { ExploreMarketplacePage } from './pages/ExploreMarketplacePage';
import { VendorDashboardPage } from './pages/VendorDashboardPage';
import { MarketHubPage } from './pages/MarketHubPage';
import { NotificationSettingsPage } from './pages/NotificationSettingsPage';
import { ContributorPublicProfilePage } from './pages/ContributorPublicProfilePage';
import { MessagesPage } from './pages/MessagesPage';
import { AdminNotificationManagementPage } from './pages/AdminNotificationManagementPage';
import { AboutPage, ContactPage, PoliciesPage, SupportPage } from './pages/InfoPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30 * 1000, // 30 seconds
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<RootLayout />}>
                <Route index element={<HomePage />} />
                <Route path="submit" element={<SubmitPricePage />} />
                <Route path="compare" element={<ComparisonPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="markets" element={<MarketsPage />} />
                <Route path="markets/:slug" element={<MarketHubPage />} />
                <Route path="contributors/:id" element={<ContributorPublicProfilePage />} />
                <Route path="settings/notifications" element={<NotificationSettingsPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="messages/:conversationId" element={<MessagesPage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="marketplace" element={<ExploreMarketplacePage />} />
                <Route path="vendor/dashboard" element={<VendorDashboardPage />} />
                <Route path="my-reports" element={<ContributorProfilePage />} />
                <Route path="profile" element={<EditProfilePage />} />
                <Route path="admin" element={<AdminDashboardPage />} />
                <Route path="admin/notifications" element={<AdminNotificationManagementPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="subscribe" element={<SubscribePage />} />
                <Route path="payment/processing" element={<PaymentProcessingPage />} />
                <Route path="payment/success" element={<PaymentSuccessPage />} />
                <Route path="payment/failed" element={<PaymentFailedPage />} />
                <Route path="my-subscription" element={<SubscriptionManagementPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="policies" element={<PoliciesPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
