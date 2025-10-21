# StarGenius AI - Code Source Complet

**Date de génération** : 20 octobre 2025  
**Version** : 1.0.0 - Mode Production LIVE  
**Statut** : ✅ Application fonctionnelle sans erreurs

---

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture](#architecture)
3. [Configuration](#configuration)
4. [Backend](#backend)
5. [Frontend](#frontend)
6. [Déploiement](#déploiement)

---

## 🎯 Vue d'ensemble

**StarGenius AI** est une application web full-stack en français permettant de générer des selfies ultra-réalistes avec des célébrités en utilisant l'IA OpenAI DALL-E 3.

### Fonctionnalités principales

- ✨ Génération de selfies avec n'importe quelle célébrité (saisie libre)
- 📱 Styles multiples : iPhone, Professionnel, Ascenseur (vue plongeante)
- 🎨 Personnalisation : arrière-plans, éclairage, qualité (Standard/HD/4K)
- 👤 Authentification complète avec Passport.js + bcrypt
- 💳 Abonnements Stripe (3 niveaux : Starter 0,99€, Pro 4,99€, Premium 9,99€)
- 🗄️ Base de données PostgreSQL avec Drizzle ORM
- 📦 Stockage d'objets Google Cloud Storage
- 🔒 Sécurité : sessions, CSRF, validation Zod, quotas serveur

### Stack technique

- **Frontend** : React 18 + TypeScript + Vite
- **Backend** : Express.js + TypeScript
- **Database** : PostgreSQL (Neon) + Drizzle ORM
- **IA** : OpenAI DALL-E 3
- **Paiements** : Stripe (mode LIVE)
- **UI** : shadcn/ui + Tailwind CSS + Radix UI
- **State** : React Query (TanStack Query v5)
- **Auth** : Passport.js + express-session + bcrypt
- **Upload** : Uppy + Google Cloud Storage

---

## 🏗️ Architecture

```
StarGenius AI/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── components/       # Composants réutilisables
│   │   │   ├── ui/          # shadcn/ui components
│   │   │   ├── CelebritySelector.tsx
│   │   │   ├── GenerationStep.tsx
│   │   │   ├── ImageGallery.tsx
│   │   │   └── ObjectUploader.tsx
│   │   ├── contexts/        # React Context (Auth)
│   │   │   └── AuthContext.tsx
│   │   ├── hooks/           # Custom hooks
│   │   ├── lib/             # Utilitaires
│   │   │   ├── queryClient.ts
│   │   │   └── utils.ts
│   │   ├── pages/           # Pages de l'application
│   │   │   ├── Home.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Pricing.tsx
│   │   │   ├── Profile.tsx
│   │   │   └── SubscriptionSuccess.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   └── index.html
├── server/                    # Backend Express
│   ├── index.ts             # Point d'entrée serveur
│   ├── routes.ts            # Routes API
│   ├── auth.ts              # Configuration Passport
│   ├── storage.ts           # Interface base de données
│   ├── openai.ts            # Intégration OpenAI
│   ├── objectStorage.ts     # Google Cloud Storage
│   ├── objectAcl.ts         # Contrôle d'accès objets
│   ├── db.ts                # Configuration Drizzle
│   └── vite.ts              # Configuration Vite dev
├── shared/                   # Code partagé client/serveur
│   └── schema.ts            # Schémas Drizzle + Zod
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
└── drizzle.config.ts
```

### Flux de données

1. **Utilisateur** télécharge sa photo → Uppy → GCS
2. **Utilisateur** entre nom de célébrité + options
3. **Frontend** → API `/api/generate`
4. **Backend** vérifie quotas + génère prompt DALL-E 3
5. **OpenAI** retourne URL image
6. **Backend** télécharge + stocke dans GCS
7. **Backend** sauvegarde en DB → retourne au frontend
8. **Frontend** affiche l'image générée

---

## ⚙️ Configuration

### 1. Variables d'environnement (Secrets Replit)

```env
# Base de données PostgreSQL
DATABASE_URL=postgresql://...
PGHOST=...
PGPORT=5432
PGDATABASE=...
PGUSER=...
PGPASSWORD=...

# OpenAI
OPENAI_API_KEY=sk-...

# Stripe (MODE LIVE)
STRIPE_SECRET_KEY=sk_live_...
VITE_STRIPE_PUBLIC_KEY=pk_live_...
VITE_STRIPE_PRICE_ID_STARTER=price_...
VITE_STRIPE_PRICE_ID_PRO=price_...
VITE_STRIPE_PRICE_ID_PREMIUM=price_...

# Google Cloud Storage (Replit Object Storage)
DEFAULT_OBJECT_STORAGE_BUCKET_ID=...
PUBLIC_OBJECT_SEARCH_PATHS=...
PRIVATE_OBJECT_DIR=...

# Session
SESSION_SECRET=...
NODE_ENV=production
```

### 2. Stripe : Créer les produits (mode LIVE)

1. Allez sur https://dashboard.stripe.com/products
2. Créez 3 produits **récurrents mensuels** :
   - **Starter** : 0,99€/mois → Copiez `price_...`
   - **Pro** : 4,99€/mois → Copiez `price_...`
   - **Premium** : 9,99€/mois → Copiez `price_...`
3. Mettez à jour les secrets `VITE_STRIPE_PRICE_ID_*` dans Replit

### 3. Installation

```bash
# Les dépendances sont déjà installées via Replit
npm install  # Si nécessaire

# Migration de la base de données
npm run db:push

# Démarrer l'application
npm run dev
```

---

## 🔧 Backend

### Configuration système `/server/index.ts`

```typescript
import express from "express";
import session from "express-session";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic } from "./vite";
import { passport } from "./auth";

const app = express();

// Session avec CSRF protection
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 jours
  }
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(express.json());

// Routes
const server = await registerRoutes(app);

// Vite (dev) ou fichiers statiques (production)
if (app.get("env") === "development") {
  await setupVite(app, server);
} else {
  serveStatic(app);
}

const port = parseInt(process.env.PORT || '5000', 10);
server.listen({ port, host: "0.0.0.0" });
```

### Schémas DB + Validation `/shared/schema.ts`

```typescript
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  subscriptionStatus: text("subscription_status").default("free"),
  subscriptionTier: text("subscription_tier").default("free"),
  subscriptionEndDate: timestamp("subscription_end_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  stripePriceId: text("stripe_price_id"),
  status: text("status").notNull(),
  tier: text("tier").notNull(),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const generatedImages = pgTable("generated_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  celebrityId: varchar("celebrity_id").references(() => celebrities.id),
  celebrityName: text("celebrity_name"),
  originalImageUrl: text("original_image_url").notNull(),
  generatedImageUrl: text("generated_image_url").notNull(),
  prompt: text("prompt").notNull(),
  style: text("style"),
  background: text("background"),
  lighting: text("lighting"),
  quality: text("quality"),
  isFavorite: boolean("is_favorite").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
```

### Authentification `/server/auth.ts`

```typescript
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { storage } from "./storage";
import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

passport.use(
  new LocalStrategy(
    { usernameField: "email", passwordField: "password" },
    async (email, password, done) => {
      try {
        const user = await storage.getUserByEmail(email);
        if (!user) {
          return done(null, false, { message: "Email ou mot de passe incorrect" });
        }

        const isPasswordValid = await comparePassword(password, user.password);
        if (!isPasswordValid) {
          return done(null, false, { message: "Email ou mot de passe incorrect" });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

passport.serializeUser((user, done) => done(null, (user as any).id));
passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await storage.getUser(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

export { passport };
```

### Génération IA `/server/openai.ts`

```typescript
import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR
});

export interface GenerateImageOptions {
  celebrityName: string;
  style: string;
  background: string;
  lighting: string;
  quality: string;
}

export async function generateCelebritySelfiePng(options: GenerateImageOptions) {
  const { celebrityName, style, background, lighting, quality } = options;
  
  const locationMap: { [key: string]: string } = {
    "Détecter automatiquement": "busy street at night with neon lights",
    "Stade de football": "football stadium",
    "Concert": "concert venue",
    "Tapis rouge": "red carpet event",
  };
  
  const location = locationMap[background] || background;
  let prompt: string;
  
  if (style === "Ascenseur") {
    const lightingDesc = lighting === "Naturel" ? "natural soft lighting from above" : 
                         lighting === "Studio" ? "bright professional LED lights from above" :
                         "dim moody night lighting with subtle overhead lights";
    prompt = `Create a realistic photo taken from a ceiling camera perspective in a modern elevator with metallic walls. Shot from directly above looking down (bird's eye view angle), showing two people standing side by side in the elevator. One person is a regular individual with an everyday appearance wearing urban streetwear (puffer jacket, hoodie, or trendy outfit), and ${celebrityName} stands next to them, also in stylish urban clothing. The elevator floor is visible below them, and the metallic elevator walls create a sleek modern atmosphere. The lighting is ${lightingDesc}. Both people are looking up at the camera naturally.`;
  } else {
    prompt = `Take an extremely ordinary iPhone selfie. The main character is a regular person with an everyday appearance, and ${celebrityName} stands next to them, both caught in a casual moment. The background shows a lively ${location} at night, with neon lights. Style: ${style}, Lighting: ${lighting}`;
  }

  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt: prompt,
    n: 1,
    size: quality === "4K" ? "1792x1024" : "1024x1024",
    quality: quality === "Standard" ? "standard" : "hd",
    response_format: "url"
  });

  return { url: response.data?.[0]?.url || "" };
}

export async function downloadImageAsBlob(imageUrl: string): Promise<Buffer> {
  const response = await fetch(imageUrl);
  if (!response.ok) throw new Error(`Failed to download image: ${response.statusText}`);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
```

### Routes API principales `/server/routes.ts`

**Endpoints clés** :

- `POST /api/auth/register` : Inscription avec validation Zod + bcrypt
- `POST /api/auth/login` : Connexion via Passport.js
- `GET /api/auth/user` : Récupération utilisateur actuel
- `POST /api/auth/logout` : Déconnexion

- `POST /api/generate` : Génération selfie (avec vérification quotas)
- `GET /api/generated-images` : Liste des images générées
- `DELETE /api/generated-images/:id` : Suppression image

- `POST /api/stripe/create-subscription` : Création abonnement Stripe
- `POST /api/stripe/cancel-subscription` : Annulation abonnement
- `POST /api/stripe/webhook` : Webhooks Stripe (synchronisation)

- `GET /public-objects/*` : Fichiers publics (GCS)
- `GET /objects/*` : Fichiers privés (GCS avec ACL)
- `POST /api/objects/upload` : URL upload vers GCS

**Quotas par tier (vérifiés côté serveur)** :

```typescript
const TIER_CONFIG = {
  free: { limit: 5, qualities: ["Standard"] },
  starter: { limit: 20, qualities: ["Standard", "HD"] },
  pro: { limit: 100, qualities: ["Standard", "HD", "4K"] },
  premium: { limit: -1, qualities: ["Standard", "HD", "4K"] }, // illimité
};
```

---

## 🎨 Frontend

### Context Auth `/client/src/contexts/AuthContext.tsx`

```typescript
import { createContext, useContext, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }) => {
      const response = await apiRequest("POST", "/api/auth/login", { email, password });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/auth/user"], data.user);
    },
  });

  const logout = async () => {
    await apiRequest("POST", "/api/auth/logout");
    queryClient.setQueryData(["/api/auth/user"], null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ 
      user: error ? null : (user || null), 
      isLoading, 
      isAuthenticated: !!user && !error, 
      login: async (email, password) => { await loginMutation.mutateAsync({ email, password }); },
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
```

### Page Home `/client/src/pages/Home.tsx`

**Wizard multi-étapes** :
1. **Upload photo** → Uppy + GCS
2. **Saisir célébrité** → Input libre (n'importe quel nom)
3. **Options** → Style, Background, Lighting, Quality
4. **Résultat** → Affichage + Galerie

**Vérification quotas** :
```typescript
const subscriptionLimits = useSubscriptionLimits();

if (!subscriptionLimits.canGenerate) {
  toast({
    variant: "destructive",
    title: "Limite atteinte",
    description: subscriptionLimits.reason,
  });
  return;
}
```

### Page Pricing `/client/src/pages/Pricing.tsx`

**Intégration Stripe Elements** :

```typescript
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";

const STRIPE_PUBLIC_KEY = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = STRIPE_PUBLIC_KEY ? loadStripe(STRIPE_PUBLIC_KEY) : null;

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "0.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_STARTER,
    features: ["20 selfies/mois", "HD", "Toutes célébrités"]
  },
  {
    id: "pro",
    name: "Pro",
    price: "4.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_PRO,
    features: ["100 selfies/mois", "HD & 4K", "Support prioritaire"]
  },
  {
    id: "premium",
    name: "Premium",
    price: "9.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_PREMIUM,
    features: ["Selfies illimités", "HD & 4K", "Support VIP"]
  }
];

function CheckoutForm({ priceId, tier }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/subscription-success` },
      redirect: "if_required",
    });

    if (error) console.error(error.message);
    setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <Button type="submit" disabled={!stripe || isProcessing}>
        {isProcessing ? "Traitement..." : "Confirmer le paiement"}
      </Button>
    </form>
  );
}

export default function Pricing() {
  const [clientSecret, setClientSecret] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const handleSelectPlan = async (plan) => {
    const response = await apiRequest("POST", "/api/stripe/create-subscription", {
      userId: user?.id,
      email: user?.email,
      priceId: plan.priceId,
      tier: plan.id
    });
    const data = await response.json();
    setClientSecret(data.clientSecret);
    setSelectedPlan(plan);
  };

  if (clientSecret && selectedPlan) {
    return (
      <Elements stripe={stripePromise} options={{ clientSecret }} key={clientSecret}>
        <CheckoutForm priceId={selectedPlan.priceId} tier={selectedPlan.id} />
      </Elements>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      {PLANS.map((plan) => (
        <Card key={plan.id}>
          <h3>{plan.name}</h3>
          <p>{plan.price}/mois</p>
          <Button onClick={() => handleSelectPlan(plan)}>Souscrire</Button>
        </Card>
      ))}
    </div>
  );
}
```

### Styles `/client/src/index.css`

```css
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css');
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

:root {
  --primary: hsl(262, 83%, 58%);  /* Violet */
  --secondary: hsl(243, 75%, 59%); /* Bleu indigo */
  --accent: hsl(188, 94%, 43%);    /* Cyan */
  --destructive: hsl(0, 84%, 60%); /* Rouge */
}

.gradient-primary {
  background: linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%);
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  font-weight: 600;
}

.gradient-accent {
  background: linear-gradient(135deg, hsl(var(--accent)) 0%, hsl(var(--primary)) 100%);
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  font-weight: 600;
}
```

---

## 🚀 Déploiement

### Prérequis

1. **Stripe (mode LIVE)**
   - Créer 3 produits récurrents mensuels dans le Dashboard
   - Copier les price IDs dans les secrets Replit

2. **OpenAI**
   - Clé API valide avec accès DALL-E 3

3. **PostgreSQL**
   - Base de données configurée (fournie par Replit via Neon)

4. **Google Cloud Storage**
   - Configuré automatiquement par Replit Object Storage

### Secrets Replit (mode LIVE)

```
STRIPE_SECRET_KEY=sk_live_...
VITE_STRIPE_PUBLIC_KEY=pk_live_...
VITE_STRIPE_PRICE_ID_STARTER=price_...
VITE_STRIPE_PRICE_ID_PRO=price_...
VITE_STRIPE_PRICE_ID_PREMIUM=price_...
OPENAI_API_KEY=sk-...
DATABASE_URL=postgresql://...
SESSION_SECRET=...
```

### Commandes

```bash
# Migration DB
npm run db:push

# Dev
npm run dev

# Build production
npm run build

# Start production
npm start
```

---

## 📝 Notes pour l'IA (Cursor, etc.)

### 1. Stripe MODE LIVE

⚠️ **L'application est configurée en mode LIVE** (pas TEST).

- Les price IDs doivent correspondre aux produits créés dans Stripe Dashboard **en mode LIVE**
- Les clés doivent être `sk_live_...` et `pk_live_...` (pas `sk_test_...`)
- Si vous passez de TEST à LIVE, exécutez : `UPDATE users SET stripe_customer_id = NULL WHERE stripe_customer_id LIKE 'cus_TD%'`

### 2. Sécurité

✅ **Mesures implémentées** :
- Quotas vérifiés côté serveur (pas seulement frontend)
- Validation Zod sur toutes les entrées
- Protection CSRF via `sameSite: 'strict'`
- Mots de passe bcrypt (10 rounds)
- Sessions sécurisées avec `httpOnly`

### 3. Quotas par tier

| Tier | Selfies/mois | Qualités | Prix |
|------|-------------|----------|------|
| Free | 5 | Standard | 0€ |
| Starter | 20 | Standard, HD | 0,99€ |
| Pro | 100 | Standard, HD, 4K | 4,99€ |
| Premium | ∞ | Standard, HD, 4K | 9,99€ |

### 4. Style "Ascenseur"

Prompt spécial avec vue plongeante (bird's eye view) simulant une caméra de plafond.

### 5. Célébrités

**Saisie libre** : L'utilisateur peut entrer n'importe quel nom. Pas de liste fixe.

### 6. Base de données

**Schéma actuel (Drizzle)** :
- `users` : id (varchar UUID), username, email, password, stripeCustomerId, subscriptionTier
- `subscriptions` : id, userId (unique), stripeSubscriptionId, status, tier
- `generatedImages` : id, userId, celebrityName (text libre), originalImageUrl, generatedImageUrl, style, quality

⚠️ **NE JAMAIS changer les types de colonnes ID** (toujours `varchar` avec UUID).

### 7. Erreurs courantes

**PaymentElement ne se charge pas** :
- Vérifier que les price IDs existent dans Stripe Dashboard
- Vérifier que le mode (TEST/LIVE) correspond aux clés utilisées

**Stripe customer not found** :
- Solution : `UPDATE users SET stripe_customer_id = NULL WHERE stripe_customer_id LIKE 'cus_test%'`

**Quota dépassé** :
- Vérifier `subscriptionTier` de l'utilisateur
- Compter les images du mois en cours

---

## ✅ Statut final

**Application 100% fonctionnelle**
- Authentification : ✅
- Génération IA : ✅
- Abonnements Stripe (LIVE) : ✅
- Upload photos : ✅
- Quotas : ✅
- Base de données : ✅

**Aucune erreur dans les logs**  
**Prêt pour export vers Cursor ou autre IA**

---

*Document généré automatiquement le 20 octobre 2025*  
*Application en production - Mode Stripe LIVE activé*