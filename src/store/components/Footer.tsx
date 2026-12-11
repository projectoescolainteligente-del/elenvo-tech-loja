import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { settings } = useStore();

  return (
    <footer className="bg-obsidian text-stone-300 pt-14 pb-24 lg:pb-12 border-t border-white/10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <h3 className="font-editorial text-2xl font-semibold tracking-[0.14em] uppercase text-gold-light">
            {settings.storeName}
          </h3>
          <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
            {settings.policies.about}
          </p>
          <div className="flex gap-3 pt-1 text-xs">
            {settings.socialLinks.instagram && (
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-full border border-white/15 hover:border-gold text-white transition-colors"
              >
                Instagram
              </a>
            )}
            {settings.socialLinks.facebook && (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-full border border-white/15 hover:border-gold text-white transition-colors"
              >
                Facebook
              </a>
            )}
            {settings.socialLinks.tiktok && (
              <a
                href={settings.socialLinks.tiktok}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-full border border-white/15 hover:border-gold text-white transition-colors"
              >
                TikTok
              </a>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
            Contactos & Localização
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm text-stone-400">
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>{settings.contacts.phone}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>{settings.contacts.email}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>
                {settings.location.address} — {settings.location.city}, {settings.location.country}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>{settings.businessHours}</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
            Políticas & Apoio
          </h4>
          <ul className="space-y-2 text-xs sm:text-sm text-stone-400">
            <li>
              <Link to="/info/entregas" className="hover:text-gold transition-colors">
                Política de Entregas
              </Link>
            </li>
            <li>
              <Link to="/info/trocas" className="hover:text-gold transition-colors">
                Trocas e Devoluções
              </Link>
            </li>
            <li>
              <Link to="/info/privacidade" className="hover:text-gold transition-colors">
                Política de Privacidade
              </Link>
            </li>
            <li>
              <Link to="/info/faq" className="hover:text-gold transition-colors">
                Perguntas Frequentes (FAQ)
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
            Encomenda Segura
          </h4>
          <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
            {settings.deliveryInfo}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-stone-500">
        <p>
          © {new Date().getFullYear()} {settings.storeName}. Todos os direitos reservados.
        </p>
        <p>Preços em Meticais (MT / MZN) • Moçambique</p>
      </div>
    </footer>
  );
}
