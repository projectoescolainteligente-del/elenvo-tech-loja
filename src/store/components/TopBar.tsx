import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';

export function TopBar() {
  const { settings } = useStore();
  const [index, setIndex] = useState(0);

  const messages = settings.topBarMessages?.filter(Boolean) || [];

  useEffect(() => {
    if (messages.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [messages.length]);

  if (!settings.sections.showTopBar || messages.length === 0) return null;

  return (
    <div className="bg-obsidian text-white text-[11px] sm:text-xs tracking-[0.14em] uppercase border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-center text-center">
        <span className="truncate font-medium text-gold-light">
          {messages[index % messages.length]}
        </span>
      </div>
    </div>
  );
}
