import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, X, Settings, MapPin, GraduationCap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/utils/api";
import { useAuth } from "@/context/AuthContext";

interface Profile {
  _id: string;
  name: string;
  age: number;
  description: string;
  major: string;
  semester: string;
  height: number;
  photos: string[];
  hobbies: Record<string, number>;
  interestScore: number;
}

const Discover = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchPotentialMatches();
  }, []);

  const fetchPotentialMatches = async () => {
    try {
      const response = await api.get('/user/matches/potential');
      setProfiles(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to load profiles",
        variant: "destructive"
      });
    }
  };

  const currentProfile = profiles[currentIndex];

  const handleSwipe = async (direction: 'left' | 'right') => {
    if (isAnimating || !currentProfile) return;
    
    setIsAnimating(true);
    
    try {
      if (direction === 'right') {
        const response = await api.post(`/user/like/${currentProfile._id}`);
        
        if (response.data.isMatch) {
          toast({
            title: `🎉 It's a Match!`,
            description: `You and ${currentProfile.name} liked each other!`,
          });
        } else {
          toast({
            title: "❤️ Like sent!",
            description: `You liked ${currentProfile.name}`,
          });
        }
      } else {
        await api.post(`/user/dislike/${currentProfile._id}`);
        toast({
          title: "Passed",
          description: `You passed on ${currentProfile.name}`,
        });
      }

      // Move to next profile after a short delay
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
        setIsAnimating(false);
      }, 300);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Action failed",
        variant: "destructive"
      });
      setIsAnimating(false);
    }
  };

  if (!currentProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">No more profiles</h2>
          <p className="text-muted-foreground">Check back later for new matches!</p>
          <Button 
            onClick={fetchPotentialMatches} 
            className="mt-4 gradient-love border-0 love-shadow"
          >
            Refresh Profiles
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-background p-4 pb-20">
      {/* Header */}
      <div className="max-w-md mx-auto mb-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Discover</h1>
          <Button variant="ghost" size="icon">
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Profile Card */}
      <div className="max-w-md mx-auto">
        <Card className={`swipe-card overflow-hidden shadow-2xl ${isAnimating ? (Math.random() > 0.5 ? 'swipe-right' : 'swipe-left') : ''}`}>
          <CardContent className="p-0">
            {/* Photo */}
            <div className="aspect-[3/4] bg-muted relative overflow-hidden">
              <img 
                src={currentProfile.photos[0] ? `http://localhost:5000/uploads/${currentProfile.photos[0]}` : undefined}
                alt={currentProfile.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              
              {/* Name & Age Overlay */}
              <div className="absolute bottom-4 left-4 text-white">
                <h2 className="text-3xl font-bold">{currentProfile.name}, {currentProfile.age}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <MapPin className="h-4 w-4" />
                  <span>2 km away</span>
                </div>
              </div>
            </div>

            {/* Profile Details */}
            <div className="p-6 space-y-4">
              <p className="text-foreground leading-relaxed">{currentProfile.description}</p>
              
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>{currentProfile.major} • {currentProfile.semester}</span>
                </div>
                
                <div className="text-muted-foreground">
                  <span>Height: {currentProfile.height} cm</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {Object.entries(currentProfile.hobbies)
                    .filter(([_, score]) => score >= 3)
                    .slice(0, 5)
                    .map(([hobby]) => (
                    <Badge key={hobby} variant="secondary">
                      {hobby}
                    </Badge>
                  ))}
                </div>

                <div className="text-sm text-muted-foreground">
                  Interest Score: {currentProfile.interestScore}/50
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-center gap-6 mt-6">
          <Button
            size="lg"
            variant="outline"
            className="h-14 w-14 rounded-full border-2 border-pass text-pass hover:bg-pass hover:text-pass-foreground pass-shadow"
            onClick={() => handleSwipe('left')}
            disabled={isAnimating}
          >
            <X className="h-6 w-6" />
          </Button>
          
          <Button
            size="lg"
            className="h-14 w-14 rounded-full bg-love hover:bg-love/90 love-shadow"
            onClick={() => handleSwipe('right')}
            disabled={isAnimating}
          >
            <Heart className="h-6 w-6" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Discover;