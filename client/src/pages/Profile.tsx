import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptionLimits } from '@/hooks/useSubscriptionLimits';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/components/ui/use-toast';
import { Star, Camera, Trash2, Crown, Zap, Settings, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const { user, logout } = useAuth();
  const subscriptionLimits = useSubscriptionLimits();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: generatedImages, isLoading } = useQuery({
    queryKey: ['/api/generated-images'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/generated-images');
      const data = await response.json();
      return data.images || [];
    },
  });

  const deleteImageMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await apiRequest('DELETE', `/api/generated-images/${imageId}`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/generated-images'] });
      toast({
        title: "Image supprimée",
        description: "L'image a été supprimée avec succès",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error.message,
      });
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/stripe/cancel-subscription');
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      toast({
        title: "Abonnement annulé",
        description: "Votre abonnement sera annulé à la fin de la période de facturation",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: error.message,
      });
    },
  });

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Déconnexion réussie",
        description: "À bientôt sur StarGenius AI !",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Erreur lors de la déconnexion",
      });
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'premium':
        return <Crown className="w-5 h-5 text-yellow-500" />;
      case 'pro':
        return <Star className="w-5 h-5 text-blue-500" />;
      case 'starter':
        return <Zap className="w-5 h-5 text-green-500" />;
      default:
        return <Settings className="w-5 h-5 text-gray-500" />;
    }
  };

  const getTierName = (tier: string) => {
    switch (tier) {
      case 'premium':
        return 'Premium';
      case 'pro':
        return 'Pro';
      case 'starter':
        return 'Starter';
      default:
        return 'Gratuit';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold gradient-primary bg-clip-text text-transparent">
              Mon Profil
            </h1>
            <p className="text-xl text-gray-600">
              Gérez votre compte et vos selfies
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/">
              <Button variant="outline">
                <Camera className="w-4 h-4 mr-2" />
                Générer
              </Button>
            </Link>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-1">
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Informations du compte
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Nom d'utilisateur</label>
                  <p className="text-lg font-semibold">{user?.username}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="text-lg">{user?.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Membre depuis</label>
                  <p className="text-lg">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {getTierIcon(subscriptionLimits.tier)}
                  Abonnement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Plan actuel</label>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    {getTierName(subscriptionLimits.tier)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Selfies ce mois</label>
                  <p className="text-lg">
                    {subscriptionLimits.current} / {subscriptionLimits.limit === -1 ? '∞' : subscriptionLimits.limit}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Qualités disponibles</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {subscriptionLimits.allowedQualities.map((quality) => (
                      <span 
                        key={quality}
                        className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full"
                      >
                        {quality}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="pt-4 space-y-2">
                  <Link to="/pricing" className="block">
                    <Button className="w-full">
                      Changer d'abonnement
                    </Button>
                  </Link>
                  
                  {subscriptionLimits.tier !== 'free' && (
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => cancelSubscriptionMutation.mutate()}
                      disabled={cancelSubscriptionMutation.isPending}
                    >
                      {cancelSubscriptionMutation.isPending ? "Annulation..." : "Annuler l'abonnement"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Generated Images */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="w-5 h-5" />
                  Mes selfies générés
                </CardTitle>
                <CardDescription>
                  {generatedImages?.length || 0} selfies générés au total
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="aspect-square bg-gray-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : generatedImages && generatedImages.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {generatedImages.map((image: any) => (
                      <div key={image.id} className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
                        <div className="w-full h-full flex items-center justify-center">
                          <Camera className="w-8 h-8 text-gray-400" />
                        </div>
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            onClick={() => deleteImageMutation.mutate(image.id)}
                            disabled={deleteImageMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="absolute bottom-2 left-2 right-2">
                          <div className="bg-black bg-opacity-50 text-white text-xs p-2 rounded">
                            <p className="font-medium">{image.celebrityName}</p>
                            <p className="text-gray-300">{image.style} • {image.quality}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Camera className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">
                      Aucun selfie généré
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Commencez à générer vos premiers selfies avec des célébrités
                    </p>
                    <Link to="/">
                      <Button className="gradient-primary">
                        <Camera className="w-4 h-4 mr-2" />
                        Générer mon premier selfie
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}