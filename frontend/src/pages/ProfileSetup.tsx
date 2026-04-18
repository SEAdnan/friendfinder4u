import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Camera, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/utils/api";
import { hobbies } from "@/utils/constants";

const ProfileSetup = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [hobbyScores, setHobbyScores] = useState<{[key: string]: number}>({});
  const [profileData, setProfileData] = useState({
    description: "",
    major: "",
    semester: "",
    height: ""
  });
  const { toast } = useToast();

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setProfileData({
      ...profileData,
      [e.target.id]: e.target.value
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('photo', file);

    try {
      const response = await api.post('/user/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setPhotos([...photos, response.data.photo]);
      toast({
        title: "Photo uploaded!",
        description: "Your photo has been uploaded successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.response?.data?.message || "Failed to upload photo",
        variant: "destructive"
      });
    }
  };

  const updateHobbyScore = (hobby: string, score: number) => {
    setHobbyScores({ ...hobbyScores, [hobby]: score });
  };

  const getScoreLabel = (score: number) => {
    const labels = ["Don't like", "Don't care", "Mildly interested", "Interested", "Very interested", "Favourite!"];
    return labels[score] || "Not rated";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.put('/user/profile', {
        ...profileData,
        height: parseInt(profileData.height),
        hobbies: hobbyScores
      });

      toast({
        title: "Profile completed!",
        description: "Your profile has been set up successfully.",
      });

      // SIMPLE REDIRECT FIX - Go directly to main app page
      window.location.href = '/discover';
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to save profile",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-background p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Complete Your Profile</h1>
          <p className="text-muted-foreground">Let's make your profile stand out!</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Photo Upload */}
            <Card>
              <CardHeader>
                <CardTitle>Profile Photos</CardTitle>
                <CardDescription>Add up to 6 photos to showcase yourself</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  {photos.map((photo, index) => (
                    <div key={index} className="aspect-square bg-muted rounded-lg overflow-hidden">
                      <img 
                        src={`http://localhost:5000/uploads/${photo}`}   
                        alt={`Photo ${index + 1}`} 
                        className="w-full h-full object-cover rounded-lg"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}  
                      />
                    </div>
                  ))}
                  {photos.length < 6 && (
                    <label htmlFor="photo-upload" className="cursor-pointer">
                      <div className="aspect-square h-auto flex flex-col items-center justify-center gap-2 border-2 border-dashed border-muted-foreground/30 rounded-lg hover:border-primary transition-colors">
                        <Camera className="h-6 w-6 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Add Photo</span>
                      </div>
                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>About You</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description" 
                    placeholder="Tell others about yourself..."
                    className="min-h-[100px]"
                    value={profileData.description}
                    onChange={handleProfileChange}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="major">Major</Label>
                    <Input 
                      id="major" 
                      placeholder="Computer Science" 
                      value={profileData.major}
                      onChange={handleProfileChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="semester">Semester</Label>
                    <Input 
                      id="semester" 
                      placeholder="3rd Year" 
                      value={profileData.semester}
                      onChange={handleProfileChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input 
                    id="height" 
                    type="number" 
                    placeholder="175" 
                    value={profileData.height}
                    onChange={handleProfileChange}
                    min="100"
                    max="250"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            {/* Hobbies & Interests */}
            <Card>
              <CardHeader>
                <CardTitle>Hobbies & Interests</CardTitle>
                <CardDescription>Rate your interest level in each activity (0-5)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {hobbies.map((hobby) => (
                  <div key={hobby} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-base">{hobby}</Label>
                      <Badge variant="outline">
                        {hobbyScores[hobby] !== undefined ? hobbyScores[hobby] : 0}/5
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <Slider
                        value={[hobbyScores[hobby] || 0]}
                        onValueChange={(value) => updateHobbyScore(hobby, value[0])}
                        max={5}
                        step={1}
                        className="w-full"
                      />
                      <p className="text-sm text-muted-foreground">
                        {getScoreLabel(hobbyScores[hobby] || 0)}
                      </p>
                    </div>
                  </div>
                ))}
                
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Interest Score: {Object.values(hobbyScores).reduce((sum, score) => sum + score, 0)}/50
                  </p>
                </div>
              </CardContent>
            </Card>

            <Button 
              type="submit" 
              className="w-full gradient-love border-0 love-shadow"
              disabled={isLoading || photos.length === 0}
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Complete Profile
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetup;