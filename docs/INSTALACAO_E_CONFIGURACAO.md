# Elenvo Tech — Guia de Instalação, Configuração das APIs e Publicação

Este documento explica como configurar, testar localmente e publicar a plataforma **Elenvo Tech** (Loja Pública + Aplicação Administrativa PWA) com **Firebase Firestore**, **Firebase Authentication**, **Firebase Cloud Messaging (FCM)** e **Google Drive API + Google Picker**.

---

## 1. Pré-requisitos

- **Node.js 22+** e **npm**
- Uma conta **Google / Firebase** (plano Spark ou Blaze para Cloud Functions)
- Conta Google Pro (ou Google Drive padrão) do proprietário para armazenar todas as fotografias

Instale as dependências:

```bash
npm install
```

Copie o ficheiro de exemplo de variáveis de ambiente:

```bash
cp .env.example .env
```

---

## 2. Configuração do Firebase

1. Aceda à [Consola Firebase](https://console.firebase.google.com/) e crie um projecto (ex.: `elenvo-tech-mz`).
2. **Web App:** Adicione uma aplicação Web e copie os valores para o `.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. **Authentication:**
   - Active o método **E-mail / Palavra-passe**.
   - Crie o utilizador administrador (ex.: `admin@elenvotech.co.mz`) e adicione esse e-mail a `ADMIN_EMAILS` no `.env`.
   - Em *Authentication > Settings > Authorized domains*, adicione `localhost` (para testes) e o seu domínio final.
4. **Cloud Firestore:**
   - Crie a base de dados em modo de produção (região próxima recomendada, ex.: `eur3` ou `europe-west1`).
   - Publique as regras e índices incluídos no projecto:
     ```bash
     npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes
     ```
5. **Firebase Cloud Messaging (Notificações Push no telemóvel):**
   - Em *Project Settings > Cloud Messaging > Web configuration*, gere um par de chaves **Web Push certificates (VAPID)**.
   - Copie a chave pública para `VITE_FIREBASE_VAPID_KEY` no `.env`.
6. **Conta de Serviço (Backend Seguro):**
   - Em *Project Settings > Service accounts*, gere uma nova chave privada JSON.
   - Guarde o ficheiro fora do controlo de versões (ex.: `service-account.json`, já ignorado no `.gitignore`) e aponte `GOOGLE_APPLICATION_CREDENTIALS=./service-account.json` no `.env` (ou defina `FIREBASE_SERVICE_ACCOUNT_JSON`).
   - **Nunca** coloque esta chave em variáveis `VITE_*`.

---

## 3. Configuração do Google Drive API e Google Picker API

Todas as imagens são armazenadas exclusivamente no Google Drive do proprietário (nunca no Firebase Storage).

1. Aceda à [Google Cloud Console](https://console.cloud.google.com/) no mesmo projecto.
2. Active as seguintes APIs em *APIs & Services > Library*:
   - **Google Drive API**
   - **Google Picker API**
3. Configure o **OAuth Consent Screen** (Tipo *External* ou *Internal*):
   - Adicione os scopes:
     - `https://www.googleapis.com/auth/drive.file`
     - `https://www.googleapis.com/auth/drive.readonly`
     - `https://www.googleapis.com/auth/userinfo.email`
   - Adicione o e-mail do proprietário em *Test users* (enquanto em modo de testes).
4. Em *Credentials*:
   - Crie um **OAuth 2.0 Client ID** (Tipo *Web application*).
   - Adicione em *Authorized redirect URIs*:
     - `http://localhost:4000/api/admin/drive/oauth/callback` (desenvolvimento)
     - `https://<seu-dominio>/api/admin/drive/oauth/callback` (produção)
   - Copie o *Client ID* para `GOOGLE_CLIENT_ID` e `VITE_GOOGLE_CLIENT_ID`, e o *Client Secret* para `GOOGLE_CLIENT_SECRET`.
5. Crie uma **API Key** restrita à **Google Picker API** e aos seus domínios autorizados, e coloque-a em `VITE_GOOGLE_PICKER_API_KEY`.
6. Entre no painel administrativo (`/admin/drive`), clique em **Ligar Conta Google** e autorize. O backend guardará o *Refresh Token* encriptado (AES-256-GCM) no Firestore em `systemSecrets/googleDrive` e criará automaticamente a árvore de pastas:
   - `Loja Virtual / Produtos / {Relógios, Colares, Pulseiras, Anéis, Conjuntos, Outros acessórios}`
   - `Loja Virtual / Banners`
   - `Loja Virtual / Categorias`
   - `Loja Virtual / Colecções`
   - `Loja Virtual / Identidade visual`

---

## 4. Carregar Dados Demonstrativos Iniciais (Opcional)

Após configurar o Firebase Admin no `.env`, pode popular o Firestore com o catálogo inicial de demonstração:

```bash
npm run seed:demo
```

Ou clique em **Carregar Catálogo Demonstrativo** em `/admin/configuracoes`.

---

## 5. Executar Localmente & Testar

```bash
# Arrancar frontend (5173) e backend seguro (4000) em simultâneo
npm run dev

# Executar testes automatizados críticos
npm test

# Verificar tipagem TypeScript
npm run typecheck

# Gerar build de produção (loja + admin PWA + servidor)
npm run build
```

- **Loja Pública:** `http://localhost:5173/`
- **Aplicação Administrativa Privada (PWA):** `http://localhost:5173/admin`

---

## 6. Instalação da Aplicação Administrativa como PWA no Android

1. Aceda ao endereço privado `https://<seu-dominio>/admin` no Google Chrome do telemóvel Android.
2. Inicie sessão com a conta administrativa.
3. Toque no botão **Instalar App no Telemóvel** dentro do painel (ou no menu `⋮ > Instalar aplicação` do Chrome).
4. A aplicação será instalada com ícone próprio (`Elenvo Admin`), aberta em ecrã inteiro independente da loja pública e pronta a receber notificações push em tempo real via FCM (mesmo fechada, quando permitida pelo utilizador).

---

## 7. Publicação e Alojamento (Firebase Hosting + Cloud Functions)

1. Construa o projecto:
   ```bash
   npm run build
   ```
2. Instale dependências das funções em `functions/`:
   ```bash
   cd functions && npm install && cd ..
   ```
3. Configure os segredos de ambiente para Cloud Functions e publique:
   ```bash
   npx -y firebase-tools@latest deploy
   ```
   O ficheiro `firebase.json` encaminha automaticamente `/api/**` para a Cloud Function `api`, `/admin/**` para `/admin/index.html` e as restantes rotas para a vitrine pública `/index.html`.
