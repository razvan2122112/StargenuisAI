import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { CheckCircle, Star, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SubscriptionSuccess() {
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    toast({
      title: "Abonnement activé !",
      description: "Votre abonnement a été activé avec succès. Profitez de tous vos selfies !",
    });
  }, [toast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <CardTitle className="text-2xl font-bold text-green-600">
            Abonnement activé !
          </CardTitle>
          <CardDescription>
            Félicitations ! Votre abonnement StarGenius AI est maintenant actif
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <p className="text-gray-600">
              Bienvenue dans la communauté StarGenius AI, <strong>{user?.username}</strong> !
            </p>
            <p className="text-sm text-gray-500">
              Vous pouvez maintenant générer des selfies illimités avec vos célébrités préférées.
            </p>
          </div>

          <div className="bg-purple-50 rounded-lg p-4 space-y-2">
            <h3 className="font-semibold text-purple-800">Ce qui vous attend :</h3>
            <ul className="text-sm text-purple-700 space-y-1">
              <li>• Génération de selfies ultra-réalistes</li>
              <li>• Accès à toutes les célébrités</li>
              <li>• Qualités HD et 4K</li>
              <li>• Support prioritaire</li>
            </ul>
          </div>

          <div className="space-y-3">
            <Link to="/" className="block">
              <Button className="w-full gradient-primary">
                <Camera className="w-4 h-4 mr-2" />
                Générer mon premier selfie
              </Button>
            </Link>
            
            <Link to="/profile" className="block">
              <Button variant="outline" className="w-full">
                <Star className="w-4 h-4 mr-2" />
                Voir mon profil
              </Button>
            </Link>
          </div>

          <div className="text-xs text-gray-500">
            Vous recevrez un email de confirmation avec tous les détails de votre abonnement.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}