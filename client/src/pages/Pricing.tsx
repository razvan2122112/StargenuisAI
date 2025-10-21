import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Star, Check, Zap, Crown, Sparkles } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const STRIPE_PUBLIC_KEY = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = STRIPE_PUBLIC_KEY ? loadStripe(STRIPE_PUBLIC_KEY) : null;

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "0.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_STARTER,
    icon: Zap,
    features: [
      "20 selfies par mois",
      "Qualité HD",
      "Toutes les célébrités",
      "Support par email"
    ],
    popular: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "4.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_PRO,
    icon: Star,
    features: [
      "100 selfies par mois",
      "Qualité HD & 4K",
      "Toutes les célébrités",
      "Support prioritaire",
      "Téléchargement rapide"
    ],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: "9.99€",
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID_PREMIUM,
    icon: Crown,
    features: [
      "Selfies illimités",
      "Qualité HD & 4K",
      "Toutes les célébrités",
      "Support VIP",
      "Téléchargement instantané",
      "Accès anticipé aux nouvelles fonctionnalités"
    ],
    popular: false,
  }
];

function CheckoutForm({ priceId, tier }: { priceId: string; tier: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    
    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/subscription-success`,
        },
        redirect: "if_required",
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Erreur de paiement",
          description: error.message,
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur est survenue lors du paiement",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          Finaliser l'abonnement
        </CardTitle>
        <CardDescription>
          Complétez votre paiement pour activer votre abonnement {tier}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <PaymentElement />
          <Button 
            type="submit" 
            className="w-full gradient-primary" 
            disabled={!stripe || isProcessing}
          >
            {isProcessing ? "Traitement..." : "Confirmer le paiement"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);

  const createSubscriptionMutation = useMutation({
    mutationFn: async ({ priceId, tier }: { priceId: string; tier: string }) => {
      const response = await apiRequest("POST", "/api/stripe/create-subscription", {
        userId: user?.id,
        email: user?.email,
        priceId,
        tier
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      setClientSecret(data.clientSecret);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error.message,
      });
    },
  });

  const handleSelectPlan = async (plan: any) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Connexion requise",
        description: "Vous devez être connecté pour souscrire à un abonnement",
      });
      return;
    }

    setSelectedPlan(plan);
    createSubscriptionMutation.mutate({ priceId: plan.priceId, tier: plan.id });
  };

  if (clientSecret && selectedPlan && stripePromise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold gradient-primary bg-clip-text text-transparent mb-4">
              Abonnements StarGenius AI
            </h1>
            <p className="text-xl text-gray-600">
              Choisissez l'abonnement qui vous convient
            </p>
          </div>
          
          <Elements stripe={stripePromise} options={{ clientSecret }} key={clientSecret}>
            <CheckoutForm priceId={selectedPlan.priceId} tier={selectedPlan.id} />
          </Elements>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold gradient-primary bg-clip-text text-transparent mb-4">
            Abonnements StarGenius AI
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Choisissez l'abonnement qui vous convient pour débloquer tout le potentiel de l'IA
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <Card 
                key={plan.id} 
                className={`relative ${plan.popular ? 'ring-2 ring-purple-500 shadow-lg scale-105' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-purple-500 to-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                      Populaire
                    </span>
                  </div>
                )}
                
                <CardHeader className="text-center">
                  <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mb-4">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                  <div className="text-4xl font-bold gradient-primary bg-clip-text text-transparent">
                    {plan.price}
                    <span className="text-lg font-normal text-gray-500">/mois</span>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Button 
                    className={`w-full ${plan.popular ? 'gradient-primary' : ''}`}
                    variant={plan.popular ? 'default' : 'outline'}
                    onClick={() => handleSelectPlan(plan)}
                    disabled={createSubscriptionMutation.isPending}
                  >
                    {createSubscriptionMutation.isPending ? "Traitement..." : "Souscrire"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            Tous les abonnements incluent une garantie de remboursement de 30 jours
          </p>
          <div className="flex justify-center gap-8 text-sm text-gray-500">
            <span>✓ Paiement sécurisé</span>
            <span>✓ Annulation à tout moment</span>
            <span>✓ Support 24/7</span>
          </div>
        </div>
      </div>
    </div>
  );
}