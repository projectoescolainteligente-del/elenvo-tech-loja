import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  Box,
  Download,
  FolderOpen,
  HardDrive,
  Image,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  Percent,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/encomendas', label: 'Encomendas', icon: ShoppingCart },
  { to: '/admin/produtos', label: 'Produtos', icon: Package },
  { to: '/admin/categorias', label: 'Categorias', icon: FolderOpen },
  { to: '/admin/marcas', label: 'Marcas', icon: Award },
  { to: '/admin/coleccoes', label: 'Colecções', icon: Layers },
  { to: '/admin/stock', label: 'Stock', icon: Box },
  { to: '/admin/clientes', label: 'Clientes', icon: Users },
  { to: '/admin/promocoes', label: 'Promoções', icon: Percent },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/drive', label: 'Google Drive', icon: HardDrive },
  { to: '/admin/notificacoes', label: 'Notificações', icon: Bell },
  { to: '/admin/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, unreadNotifications, orders, settings } = useAdmin();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const newOrdersCount = orders.filter((o) => o.status === 'nova_encomenda').length;

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-obsidian text-stone-300 border-r border-white/10">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div>
          <p className="font-editorial text-xl font-bold tracking-[0.12em] uppercase text-gold-light">
            {settings.storeName}
          </p>
          <p className="text-[10px] tracking-[0.2em] uppercase text-stone-500 mt-0.5">
            Painel Administrativo
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-gold text-obsidian font-semibold'
                    : 'text-stone-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.label === 'Encomendas' && newOrdersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {newOrdersCount}
                </span>
              )}
              {item.label === 'Notificações' && unreadNotifications > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-obsidian text-[10px] font-bold">
                  {unreadNotifications}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2.5">
        {installPrompt && (
          <button
            type="button"
            onClick={handleInstallPwa}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gold/15 border border-gold/40 text-gold-light text-xs font-semibold hover:bg-gold hover:text-obsidian transition-colors"
          >
            <Download className="w-4 h-4" />
            Instalar App no Telemóvel
          </button>
        )}
        <div className="text-[11px] text-stone-400 truncate px-1">{user?.email}</div>
        <button
          type="button"
          onClick={() => logout()}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-white/15 hover:border-red-400 hover:text-red-300 text-xs transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Terminar Sessão
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#111114] text-white flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{navContent}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/70 flex">
          <div className="w-72 max-w-[85vw] h-full">{navContent}</div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-obsidian/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-stone-300 hover:text-gold"
              aria-label="Abrir menu administrativo"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-light">
              Elenvo Tech Admin PWA
            </span>
          </div>

          <div className="flex items-center gap-3">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold text-obsidian text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                Instalar PWA
              </button>
            )}
            <NavLink
              to="/admin/notificacoes"
              className="relative p-2 rounded-full hover:bg-white/10 text-stone-300"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
              )}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Barra inferior rápida no telemóvel */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-obsidian/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 h-14">
          {[
            { to: '/admin', label: 'Resumo', icon: LayoutDashboard, end: true },
            { to: '/admin/encomendas', label: 'Pedidos', icon: ShoppingCart },
            { to: '/admin/produtos', label: 'Produtos', icon: Package },
            { to: '/admin/stock', label: 'Stock', icon: Box },
            { to: '/admin/notificacoes', label: 'Alertas', icon: Bell },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 text-[10px] ${
                    isActive ? 'text-gold-light font-semibold' : 'text-stone-400'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
