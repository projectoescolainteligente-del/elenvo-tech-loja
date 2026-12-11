import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { TopBar } from './components/TopBar';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CartDrawer } from './components/CartDrawer';
import { QuickOrderModal } from './components/QuickOrderModal';
import { SearchOverlay } from './components/SearchOverlay';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { CollectionPage } from './pages/CollectionPage';
import { InfoPolicyPage } from './pages/InfoPolicyPage';

export function App() {
  return (
    <StoreProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-ivory text-obsidian">
            <TopBar />
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalogo" element={<CatalogPage />} />
                <Route path="/produto/:slug" element={<ProductDetailPage />} />
                <Route path="/favoritos" element={<FavoritesPage />} />
                <Route path="/coleccao/:slug" element={<CollectionPage />} />
                <Route path="/info/:slug" element={<InfoPolicyPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </main>
            <Footer />
            <MobileBottomNav />
            <CartDrawer />
            <QuickOrderModal />
            <SearchOverlay />
          </div>
        </BrowserRouter>
      </CartProvider>
    </StoreProvider>
  );
}
