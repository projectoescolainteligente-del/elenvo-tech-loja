import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './context/AdminContext';
import { AdminLayout } from './components/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductsPage } from './pages/ProductsPage';
import { TaxonomyPage } from './pages/TaxonomyPage';
import { StockPage } from './pages/StockPage';
import { CustomersPage } from './pages/CustomersPage';
import { PromotionsPage } from './pages/PromotionsPage';
import { BannersPage } from './pages/BannersPage';
import { DriveManagerPage } from './pages/DriveManagerPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function AdminRoutesGate() {
  const { authLoading, adminVerified } = useAdmin();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-obsidian text-gold-light flex items-center justify-center text-sm tracking-widest uppercase">
        A verificar credenciais...
      </div>
    );
  }

  if (!adminVerified) {
    return <AdminLoginPage />;
  }

  return (
    <AdminLayout>
      <Routes>
        <Route path="/admin" element={<DashboardPage />} />
        <Route path="/admin/encomendas" element={<OrdersPage />} />
        <Route path="/admin/produtos" element={<ProductsPage />} />
        <Route path="/admin/categorias" element={<TaxonomyPage mode="categories" />} />
        <Route path="/admin/marcas" element={<TaxonomyPage mode="brands" />} />
        <Route path="/admin/coleccoes" element={<TaxonomyPage mode="collections" />} />
        <Route path="/admin/stock" element={<StockPage />} />
        <Route path="/admin/clientes" element={<CustomersPage />} />
        <Route path="/admin/promocoes" element={<PromotionsPage />} />
        <Route path="/admin/banners" element={<BannersPage />} />
        <Route path="/admin/drive" element={<DriveManagerPage />} />
        <Route path="/admin/notificacoes" element={<NotificationsPage />} />
        <Route path="/admin/relatorios" element={<ReportsPage />} />
        <Route path="/admin/configuracoes" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export function AdminApp() {
  return (
    <AdminProvider>
      <BrowserRouter>
        <AdminRoutesGate />
      </BrowserRouter>
    </AdminProvider>
  );
}
