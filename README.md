# Ultra Driver App (Mobile)

Aplicativo mobile de mobilidade urbana (React Native + Expo + TypeScript).

## Repositórios do ecossistema
- **Mobile (este repo):** https://github.com/lidierynascimento/ultradriver-app.git
- **Backend (separado):** https://github.com/lidierynascimento/ultradriver-backend.git

> O backend fica exclusivamente no repositório `ultradriver-backend`. Este repositório contém apenas o app mobile. O app nunca acessa o Neon diretamente.

## Stack
- React Native + Expo (SDK estável) + TypeScript (strict)
- Expo Router
- Clerk (`@clerk/clerk-expo`) + Expo SecureStore
- Google Maps (`react-native-maps`) + Expo Location
- TanStack Query
- Poppins (texto) / tipografia esportiva da logo preservada

## Estrutura
```
app/                    # rotas Expo Router
  _layout.tsx
  index.tsx             # splash/entrada (gate de sessão Clerk)
  (auth)/               # login, signup, verificar-email, recuperar-senha
  (tabs)/               # home, carteira, atividades, conta
assets/images/          # logo e splash-app.png (oficial)
src/
  components/
  features/
  hooks/
  providers/
  services/             # cliente HTTP (Bearer Clerk) + APIs
  theme/
  types/
```

## Configuração
```bash
cp .env.example .env
npm install
```

### `.env`
- `EXPO_PUBLIC_API_URL` – URL da API (ex: `http://10.0.2.2:3001` no emulador Android)
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` – chave publishable do Clerk (Native API habilitada)
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` – chave Maps SDK (restrita por pacote/bundle + SHA-1)

### Clerk (Dashboard)
1. Crie a aplicação em https://dashboard.clerk.com.
2. Habilite **Native API** (Native applications).
3. Habilite Email/Senha e (opcional) Google OAuth.
4. Copie `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`.

### Google Maps
1. Google Cloud Console: ative Maps SDK for Android, Maps SDK for iOS, Places API.
2. Crie chave de app (mobile) restrita por Android (`com.ultradriver.app` + SHA-1) e iOS (`com.ultradriver.app`), limitada às Maps SDKs/Places.
3. Coloque a chave em `.env` e em `app.config.ts` (Android/iOS).
4. A chave de servidor (Routes/Geocoding) fica **somente no backend**.

### Splash
- Coloque a imagem oficial em `assets/images/splash-app.png` (pendência se ausente).
- O splash nativo é configurado em `app.config.ts`; a tela `app/index.tsx` mostra a abertura com a imagem completa em formato vertical e aguarda a sessão do Clerk.

## Execução
```bash
npx expo start            # dev server
npx expo run:android      # development build Android (recomendado p/ maps)
npx expo run:ios          # development build iOS
```
> `react-native-maps`/alguns recursos exigem development build (não Expo Go puro para mapas nativos).

## Verificações
```bash
npm run lint
npm run typecheck
npm test
```

## Observações
- Sem chaves reais, o app entra em modo de demonstração/configuração pendente (mapa mostra aviso e o restante da UI pode ser testado).
- Dados de viagem/carteira de demonstração vêm marcados pelo backend (`isDemo`/prefixo DEMO).
- Nenhuma cobrança real é realizada.


## Prévia local do frontend

Em desenvolvimento, o app inicia com dados simulados e sem chamadas ao Clerk, à API ou ao Google Maps. Execute `npm install` e `npx expo start --clear`. Na tela de login, escolha **Explorar demonstração** ou use dados fictícios. Cadastro, rotas, carteira, atividades e conta funcionam em memória durante a sessão. Os dados são reiniciados ao recarregar o app.

Para testar as integrações reais em desenvolvimento, defina `EXPO_PUBLIC_FRONTEND_PREVIEW=false` no `.env` e configure as credenciais descritas acima. Reinicie o Expo após alterar o arquivo. A prévia fica desativada em builds de produção. Solicitações, preços e saldos da prévia são simulados.


### Link do aplicativo do motorista
Configure `EXPO_PUBLIC_DRIVER_APP_URL` no ambiente do app com o endereço HTTPS oficial de download. O link aparece em Ajuda → Quero ser parceiro. Sem a URL configurada, a tela informa que o download está indisponível.

Os chamados e pedidos de orçamento usam `/support/tickets`. A integração real precisa aceitar `subject`, `campaignDays` e anexos multipart no campo `artwork`. Na prévia, os chamados permanecem locais.
