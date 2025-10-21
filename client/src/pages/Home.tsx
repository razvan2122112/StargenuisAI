import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptionLimits } from '@/hooks/useSubscriptionLimits';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Camera, Sparkles, Star, Zap } from 'lucide-react';

interface GenerationForm {
  celebrityName: string;
  style: 'iPhone' | 'Professionnel' | 'Ascenseur';
  background: string;
  lighting: 'Naturel' | 'Studio' | 'Nuit';
  quality: 'Standard' | 'HD' | '4K';
  originalImageUrl: string;
}

const STYLES = [
  { value: 'iPhone', label: 'iPhone', description: 'Style selfie classique' },
  { value: 'Professionnel', label: 'Professionnel', description: 'Photo de qualité studio' },
  { value: 'Ascenseur', label: 'Ascenseur', description: 'Vue plongeante unique' },
];

const BACKGROUNDS = [
  'Détecter automatiquement',
  'Stade de football',
  'Concert',
  'Tapis rouge',
];

const LIGHTINGS = [
  { value: 'Naturel', label: 'Naturel' },
  { value: 'Studio', label: 'Studio' },
  { value: 'Nuit', label: 'Nuit' },
];

const QUALITIES = [
  { value: 'Standard', label: 'Standard' },
  { value: 'HD', label: 'HD' },
  { value: '4K', label: '4K' },
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const subscriptionLimits = useSubscriptionLimits();
  const { toast } = useToast();
  
  const [form, setForm] = useState<GenerationForm>({
    celebrityName: '',
    style: 'iPhone',
    background: 'Détecter automatiquement',
    lighting: 'Naturel',
    quality: 'Standard',
    originalImageUrl: '',
  });

  const [step, setStep] = useState(1);

  const generateMutation = useMutation({
    mutationFn: async (data: GenerationForm) => {
      const response = await apiRequest('POST', '/api/generate', data);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: "Selfie généré !",
        description: "Votre selfie avec la célébrité a été créé avec succès.",
      });
      setStep(4);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error.message,
      });
    },
  });

  const { data: generatedImages } = useQuery({
    queryKey: ['/api/generated-images'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/generated-images');
      const data = await response.json();
      return data.images || [];
    },
    enabled: isAuthenticated,
  });

  const handleGenerate = () => {
    if (!subscriptionLimits.canGenerate) {
      toast({
        variant: "destructive",
        title: "Limite atteinte",
        description: subscriptionLimits.reason,
      });
      return;
    }

    generateMutation.mutate(form);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mb-4">
              <Star className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold">StarGenius AI</CardTitle>
            <CardDescription>
              Connectez-vous pour générer des selfies avec vos célébrités préférées
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full" onClick={() => window.location.href = '/login'}>
              Se connecter
            </Button>
            <Button variant="outline" className="w-full" onClick={() => window.location.href = '/register'}>
              S'inscrire
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold gradient-primary bg-clip-text text-transparent mb-4">
            StarGenius AI
          </h1>
          <p className="text-xl text-gray-600 mb-6">
            Générez des selfies ultra-réalistes avec vos célébrités préférées
          </p>
          
          {/* Subscription Status */}
          <div className="inline-flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium">
              {subscriptionLimits.tier === 'free' && 'Gratuit'}
              {subscriptionLimits.tier === 'starter' && 'Starter'}
              {subscriptionLimits.tier === 'pro' && 'Pro'}
              {subscriptionLimits.tier === 'premium' && 'Premium'}
            </span>
            <span className="text-sm text-gray-500">
              ({subscriptionLimits.current}/{subscriptionLimits.limit === -1 ? '∞' : subscriptionLimits.limit} selfies ce mois)
            </span>
          </div>
        </div>

        {/* Generation Steps */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Génération de selfie
            </CardTitle>
            <CardDescription>
              Suivez les étapes pour créer votre selfie avec une célébrité
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Step 1: Upload Photo */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="w-32 h-32 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                    <Camera className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Étape 1: Téléchargez votre photo</h3>
                  <p className="text-gray-600 mb-4">
                    Téléchargez une photo de vous pour créer le selfie
                  </p>
                  <Button onClick={() => setStep(2)}>
                    Continuer (Simulation)
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Celebrity Selection */}
            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Étape 2: Choisissez la célébrité</h3>
                <div className="space-y-2">
                  <Label htmlFor="celebrity">Nom de la célébrité</Label>
                  <Input
                    id="celebrity"
                    placeholder="Ex: Leonardo DiCaprio, Emma Stone, Brad Pitt..."
                    value={form.celebrityName}
                    onChange={(e) => setForm({ ...form, celebrityName: e.target.value })}
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Précédent
                  </Button>
                  <Button 
                    onClick={() => setStep(3)}
                    disabled={!form.celebrityName.trim()}
                  >
                    Continuer
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Options */}
            {step === 3 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Étape 3: Personnalisez votre selfie</h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Style</Label>
                    <Select value={form.style} onValueChange={(value: any) => setForm({ ...form, style: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STYLES.map((style) => (
                          <SelectItem key={style.value} value={style.value}>
                            <div>
                              <div className="font-medium">{style.label}</div>
                              <div className="text-sm text-gray-500">{style.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Arrière-plan</Label>
                    <Select value={form.background} onValueChange={(value) => setForm({ ...form, background: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BACKGROUNDS.map((bg) => (
                          <SelectItem key={bg} value={bg}>
                            {bg}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Éclairage</Label>
                    <Select value={form.lighting} onValueChange={(value: any) => setForm({ ...form, lighting: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LIGHTINGS.map((light) => (
                          <SelectItem key={light.value} value={light.value}>
                            {light.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Qualité</Label>
                    <Select 
                      value={form.quality} 
                      onValueChange={(value: any) => setForm({ ...form, quality: value })}
                      disabled={!subscriptionLimits.allowedQualities.includes(value as any)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUALITIES.map((quality) => (
                          <SelectItem 
                            key={quality.value} 
                            value={quality.value}
                            disabled={!subscriptionLimits.allowedQualities.includes(quality.value as any)}
                          >
                            {quality.label}
                            {!subscriptionLimits.allowedQualities.includes(quality.value as any) && ' (Non disponible)'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Précédent
                  </Button>
                  <Button 
                    onClick={handleGenerate}
                    disabled={!subscriptionLimits.canGenerate || generateMutation.isPending}
                    className="gradient-primary"
                  >
                    {generateMutation.isPending ? (
                      <>
                        <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                        Génération...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Générer le selfie
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Result */}
            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Selfie généré !</h3>
                <div className="text-center">
                  <div className="w-64 h-64 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                    <Camera className="w-16 h-16 text-gray-400" />
                  </div>
                  <p className="text-gray-600 mb-4">
                    Votre selfie avec {form.celebrityName} a été généré avec succès !
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button onClick={() => setStep(1)}>
                      Générer un autre
                    </Button>
                    <Button variant="outline" onClick={() => window.location.href = '/profile'}>
                      Voir mes selfies
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Images */}
        {generatedImages && generatedImages.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Vos selfies récents</CardTitle>
              <CardDescription>
                Découvrez vos dernières créations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {generatedImages.slice(0, 8).map((image: any) => (
                  <div key={image.id} className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                    <Camera className="w-8 h-8 text-gray-400" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}