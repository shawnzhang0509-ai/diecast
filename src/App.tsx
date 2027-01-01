import { Routes, Route, useLocation } from 'react-router';
import { useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import CustomCursor from './components/CustomCursor';
import HomePage from './pages/HomePage';
import ProductDetail from './pages/ProductDetail';
import AboutPage from './pages/AboutPage';
import CollectionPage from './pages/CollectionPage';
import ReturnsPage from './pages/ReturnsPage';
import PrivacyPage from './pages/PrivacyPage';
import TikTokCallbackPage from './pages/TikTokCallbackPage';
import TermsPage from './pages/TermsPage';
import CheckoutPage from './pages/CheckoutPage';
import GiveawayPage from './pages/GiveawayPage';
import NotFound from './pages/NotFound';
import { ProductsProvider } from './context/ProductsContext';
import { usePageSeen } from './lib/visits';

export default function App() {
  const location = useLocation();
  usePageSeen(location.pathname);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  return (
    <div className="min-h-screen bg-driftae-black">
      <Analytics />
      <CustomCursor />
      <Navigation />

      <ProductsProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/collection" element={<CollectionPage />} />
          <Route path="/returns" element={<ReturnsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/tiktok-callback" element={<TikTokCallbackPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/checkout/:id" element={<CheckoutPage />} />
          <Route path="/giveaway" element={<GiveawayPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ProductsProvider>

      <Footer />
    </div>
  );
}
