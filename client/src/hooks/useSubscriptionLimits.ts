import { useAuth } from '@/contexts/AuthContext';
import { TIER_CONFIG } from '@shared/schema';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export function useSubscriptionLimits() {
  const { user } = useAuth();
  
  const { data: imagesCount = 0 } = useQuery({
    queryKey: ['/api/generated-images'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/generated-images');
      const data = await response.json();
      return data.images?.length || 0;
    },
    enabled: !!user,
  });

  if (!user) {
    return {
      canGenerate: false,
      reason: 'Vous devez être connecté',
      limit: 0,
      current: 0,
      tier: 'free' as const,
      allowedQualities: ['Standard'] as const,
    };
  }

  const tier = (user.subscriptionTier || 'free') as keyof typeof TIER_CONFIG;
  const config = TIER_CONFIG[tier];
  const canGenerate = config.limit === -1 || imagesCount < config.limit;

  return {
    canGenerate,
    reason: canGenerate ? '' : `Limite de ${config.limit} selfies/mois atteinte`,
    limit: config.limit,
    current: imagesCount,
    tier,
    allowedQualities: config.qualities,
  };
}