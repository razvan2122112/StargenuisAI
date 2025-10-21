import { Express, Request, Response } from 'express';
import { passport } from './auth';
import { storage } from './storage';
import { generateCelebritySelfiePng, downloadImageAsBlob } from './openai';
import { objectStorage } from './objectStorage';
import { objectAcl } from './objectAcl';
import { TIER_CONFIG } from '@shared/schema';
import Stripe from 'stripe';
import { z } from 'zod';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

// Validation schemas
const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const generateImageSchema = z.object({
  celebrityName: z.string().min(1),
  style: z.enum(['iPhone', 'Professionnel', 'Ascenseur']),
  background: z.string(),
  lighting: z.enum(['Naturel', 'Studio', 'Nuit']),
  quality: z.enum(['Standard', 'HD', '4K']),
  originalImageUrl: z.string().url(),
});

const createSubscriptionSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
  priceId: z.string(),
  tier: z.enum(['starter', 'pro', 'premium']),
});

// Middleware to check authentication
function requireAuth(req: Request, res: Response, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Non authentifié' });
}

// Middleware to check subscription limits
async function checkSubscriptionLimits(req: Request, res: Response, next: any) {
  if (!req.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }

  const user = req.user as any;
  const tier = user.subscriptionTier || 'free';
  const config = TIER_CONFIG[tier as keyof typeof TIER_CONFIG];
  
  if (config.limit === -1) {
    // Unlimited
    return next();
  }

  const count = await storage.getGeneratedImagesCountThisMonth(user.id);
  if (count >= config.limit) {
    return res.status(403).json({ 
      error: 'Limite de génération atteinte',
      limit: config.limit,
      current: count,
      tier
    });
  }

  next();
}

export async function registerRoutes(app: Express) {
  // Auth routes
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { username, email, password } = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'Un utilisateur avec cet email existe déjà' });
      }

      // Hash password
      const { hashPassword } = await import('./auth');
      const hashedPassword = await hashPassword(password);

      // Create user
      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Données invalides', details: error.errors });
      }
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Erreur lors de l\'inscription' });
    }
  });

  app.post('/api/auth/login', passport.authenticate('local'), (req: Request, res: Response) => {
    const { password: _, ...userWithoutPassword } = req.user as any;
    res.json({ user: userWithoutPassword });
  });

  app.get('/api/auth/user', requireAuth, (req: Request, res: Response) => {
    const { password: _, ...userWithoutPassword } = req.user as any;
    res.json({ user: userWithoutPassword });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur lors de la déconnexion' });
      }
      res.json({ message: 'Déconnexion réussie' });
    });
  });

  // Image generation routes
  app.post('/api/generate', requireAuth, checkSubscriptionLimits, async (req: Request, res: Response) => {
    try {
      const { celebrityName, style, background, lighting, quality, originalImageUrl } = generateImageSchema.parse(req.body);
      const user = req.user as any;

      // Check if quality is allowed for user's tier
      const tier = user.subscriptionTier || 'free';
      const config = TIER_CONFIG[tier as keyof typeof TIER_CONFIG];
      if (!config.qualities.includes(quality)) {
        return res.status(403).json({ 
          error: 'Qualité non disponible pour votre abonnement',
          allowedQualities: config.qualities,
          tier
        });
      }

      // Generate image with OpenAI
      const result = await generateCelebritySelfiePng({
        celebrityName,
        style,
        background,
        lighting,
        quality,
      });

      if (!result.url) {
        throw new Error('Échec de la génération d\'image');
      }

      // Download and store the generated image
      const imageBuffer = await downloadImageAsBlob(result.url);
      const imagePath = `generated/${user.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.png`;
      const imageUrl = await objectStorage.uploadFile(imageBuffer, imagePath, 'image/png');

      // Store original image URL (assuming it's already uploaded)
      const originalPath = `original/${user.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`;
      const originalImageUrl = await objectStorage.uploadFile(Buffer.from(''), originalPath, 'image/jpeg');

      // Save to database
      const generatedImage = await storage.createGeneratedImage({
        userId: user.id,
        celebrityName,
        originalImageUrl,
        generatedImageUrl: imageUrl,
        prompt: `Selfie with ${celebrityName} - ${style} style, ${background} background, ${lighting} lighting`,
        style,
        background,
        lighting,
        quality,
      });

      res.json({ 
        image: generatedImage,
        url: imageUrl 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Données invalides', details: error.errors });
      }
      console.error('Generation error:', error);
      res.status(500).json({ error: 'Erreur lors de la génération' });
    }
  });

  app.get('/api/generated-images', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const images = await storage.getGeneratedImagesByUserId(user.id);
      res.json({ images });
    } catch (error) {
      console.error('Get images error:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des images' });
    }
  });

  app.delete('/api/generated-images/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const { id } = req.params;
      
      const deletedImage = await storage.deleteGeneratedImage(id, user.id);
      if (!deletedImage) {
        return res.status(404).json({ error: 'Image non trouvée' });
      }

      res.json({ message: 'Image supprimée' });
    } catch (error) {
      console.error('Delete image error:', error);
      res.status(500).json({ error: 'Erreur lors de la suppression' });
    }
  });

  // Stripe routes
  app.post('/api/stripe/create-subscription', requireAuth, async (req: Request, res: Response) => {
    try {
      const { userId, email, priceId, tier } = createSubscriptionSchema.parse(req.body);
      const user = req.user as any;

      if (user.id !== userId) {
        return res.status(403).json({ error: 'Non autorisé' });
      }

      // Create or get Stripe customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email,
          metadata: { userId },
        });
        customerId = customer.id;
        await storage.updateUser(userId, { stripeCustomerId: customerId });
      }

      // Create subscription
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
      });

      // Save subscription to database
      await storage.createSubscription({
        userId,
        stripeSubscriptionId: subscription.id,
        stripePriceId: priceId,
        status: subscription.status,
        tier,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      });

      res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Données invalides', details: error.errors });
      }
      console.error('Create subscription error:', error);
      res.status(500).json({ error: 'Erreur lors de la création de l\'abonnement' });
    }
  });

  app.post('/api/stripe/cancel-subscription', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const subscription = await storage.getSubscriptionByUserId(user.id);
      
      if (!subscription) {
        return res.status(404).json({ error: 'Aucun abonnement trouvé' });
      }

      await stripe.subscriptions.update(subscription.stripeSubscriptionId!, {
        cancel_at_period_end: true,
      });

      await storage.updateSubscription(subscription.id, {
        cancelAtPeriodEnd: true,
      });

      res.json({ message: 'Abonnement annulé à la fin de la période' });
    } catch (error) {
      console.error('Cancel subscription error:', error);
      res.status(500).json({ error: 'Erreur lors de l\'annulation' });
    }
  });

  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret!);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return res.status(400).send('Webhook Error');
    }

    try {
      switch (event.type) {
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
          const subscription = event.data.object as Stripe.Subscription;
          await storage.updateSubscriptionByUserId(subscription.metadata.userId, {
            status: subscription.status,
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          });
          break;
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ error: 'Webhook handler failed' });
    }
  });

  // Object storage routes
  app.get('/public-objects/*', async (req: Request, res: Response) => {
    const path = req.params[0];
    if (objectAcl.isPublic(path)) {
      const url = objectStorage.getPublicUrl(path);
      res.redirect(url);
    } else {
      res.status(403).json({ error: 'Accès refusé' });
    }
  });

  app.get('/objects/*', requireAuth, async (req: Request, res: Response) => {
    const path = req.params[0];
    const user = req.user as any;
    
    if (await objectAcl.canAccess(user.id, path)) {
      const url = objectStorage.getPublicUrl(path);
      res.redirect(url);
    } else {
      res.status(403).json({ error: 'Accès refusé' });
    }
  });

  app.post('/api/objects/upload', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const { filename, contentType } = req.body;
      
      const path = `private/${user.id}/${Date.now()}-${filename}`;
      const url = objectStorage.getPublicUrl(path);
      
      res.json({ uploadUrl: url, path });
    } catch (error) {
      console.error('Upload URL error:', error);
      res.status(500).json({ error: 'Erreur lors de la génération de l\'URL d\'upload' });
    }
  });

  return app;
}