import React, { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';
import { auth, isFirebaseConfigured } from '@shared/firebase';
import { useAdmin } from '../context/AdminContext';

function formatFirebaseAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
    return 'E-mail ou palavra-passe incorrectos. Verifique os dados ou use «Esqueci a palavra-passe».';
  }
  if (msg.includes('auth/too-many-requests')) {
    return 'Demasiadas tentativas seguidas. Aguarde alguns minutos ou redefina a palavra-passe.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return 'Este domínio ainda não está autorizado em Firebase Authentication > Settings > Authorized domains.';
  }
  return msg || 'Credenciais inválidas. Verifique o e-mail e a palavra-passe.';
}

export function AdminLoginPage() {
  const { login, authError, user, logout } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetSending, setResetSending] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetNotice('');
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setError('');
    setResetNotice('');
    if (!auth) return;
    if (!email.trim()) {
      setError('Introduza primeiro o seu e-mail administrativo para receber o link de recuperação.');
      return;
    }
    setResetSending(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetNotice(
        `Enviámos um e-mail de redefinição de palavra-passe para ${email.trim()}. Verifique a caixa de entrada e o spam.`,
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setResetSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161619] border border-white/15 rounded-3xl p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gold/15 border border-gold/40 text-gold mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-editorial text-3xl font-semibold text-white">
            Elenvo Tech Admin
          </h1>
          <p className="text-xs text-stone-400">
            Acesso privado reservado à administração da loja
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs rounded-2xl p-4 flex gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Configuração Firebase pendente:</strong> Preencha as variáveis{' '}
              <code>VITE_FIREBASE_*</code> e <code>ADMIN_EMAILS</code> no ficheiro <code>.env</code>{' '}
              conforme a documentação de instalação.
            </div>
          </div>
        )}

        {user && authError ? (
          <div className="space-y-4 text-center">
            <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-xl p-3">
              {authError}
            </p>
            <button
              type="button"
              onClick={() => logout()}
              className="w-full py-3 rounded-xl border border-white/20 text-xs font-semibold uppercase tracking-wider"
            >
              Sair desta conta ({user.email})
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                E-mail Administrativo
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu-email@gmail.com"
                className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-gold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Palavra-passe
                </label>
                <button
                  type="button"
                  disabled={resetSending}
                  onClick={handlePasswordReset}
                  className="text-[11px] text-gold-light hover:underline disabled:opacity-50"
                >
                  {resetSending ? 'A enviar...' : 'Esqueci a palavra-passe'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/50 border border-white/15 rounded-xl pl-4 pr-11 py-3 text-sm text-white outline-none focus:border-gold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white p-1"
                  aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {resetNotice && (
              <p className="text-xs text-emerald-200 bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-3">
                {resetNotice}
              </p>
            )}

            {(error || authError) && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-xl p-3">
                {error || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !isFirebaseConfigured}
              className="w-full bg-gold hover:bg-gold-light text-obsidian font-bold text-xs uppercase tracking-[0.16em] py-3.5 rounded-xl transition-colors disabled:opacity-40"
            >
              {submitting ? 'A autenticar...' : 'Entrar no Painel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
