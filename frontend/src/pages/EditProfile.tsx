import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Camera, Save, ArrowLeft, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/utils/api";
import { useAuth } from "@/context/AuthContext";
import { hobbies } from "@/utils/constants";

const EditProfile = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    age: 0,
    description: "",
    major: "",
    semester: "",
    height: 0,
    photos: [] as string[],
    hobbies: {} as Record<string, number>
  });
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/auth/me');
      const userData = response.data;

      // 🔥 Convert filenames to full URLs
      const photos = userData.photos?.map((photo: string) =>
        photo.startsWith('http') ? photo : `http://localhost:5000/uploads/${photo}`
      ) || [];

      setProfile({
        name: userData.name,
        age: userData.age,
        description: userData.description || "",
        major: userData.major || "",
        semester: userData.semester || "",
        height: userData.height || 0,
        photos,
        hobbies: userData.hobbies || {}
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to load profile",
        variant: "destructive"
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setProfile({
      ...profile,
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

      // 🔥 Push full URL
      setProfile({
        ...profile,
        photos: [...profile.photos, `http://localhost:5000/uploads/${response.data.photo}`]
      });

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

  const handleDeletePhoto = async (filename: string) => {
    try {
      // 🔥 Send only filename to backend
      const onlyFilename = filename.split('/').pop();
      await api.delete(`/user/photos/${onlyFilename}`);

      setProfile({
        ...profile,
        photos: profile.photos.filter(photo => photo !== filename)
      });
      toast({
        title: "Photo deleted!",
        description: "Your photo has been deleted successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error.response?.data?.message || "Failed to delete photo",
        variant: "destructive"
      });
    }
  };

  const updateHobbyScore = (hobby: string, score: number) => {
    setProfile(prev => ({
      ...prev,
      hobbies: { ...prev.hobbies, [hobby]: score }
    }));
  };

  const getScoreLabel = (score: number) => {
    const labels = ["Don't like", "Don't care", "Mildly interested", "Interested", "Very interested", "Favourite!"];
    return labels[score] || "Not rated";
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await api.put('/user/profile', {
        description: profile.description,
        major: profile.major,
        semester: profile.semester,
        height: profile.height,
        hobbies: profile.hobbies
      });

      toast({
        title: "Profile Updated!",
        description: "Your changes have been saved successfully.",
      });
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
    <div className="min-h-screen gradient-background p-4 pb-20">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit Profile</h1>
            <p className="text-muted-foreground">Update your information</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Profile Photo Section */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Photos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={profile.photos[0] ? `http://localhost:5000/uploads/${profile.photos[0]}` : undefined} />
                  <AvatarFallback>{profile.name[0]}</AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <label htmlFor="photo-upload" className="cursor-pointer">
                    <Button variant="outline" className="flex items-center gap-2">
                      <Camera className="h-4 w-4" />
                      Change Photo
                    </Button>
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-sm text-muted-foreground">
                    JPG, PNG up to 10MB
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-4 gap-4 mt-6">
                {profile.photos.map((photo, index) => (
                  <div key={index} className="relative aspect-square bg-muted rounded-lg overflow-hidden group">
                    <img 
                      src={`http://localhost:5000/uploads/${photo}`} 
                      alt={`Photo ${index + 1}`} 
                      className="w-full h-full object-cover" 
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDeletePhoto(photo)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                {profile.photos.length < 6 && (
                  <label htmlFor="photo-upload-add" className="cursor-pointer">
                    <div className="aspect-square h-auto flex flex-col items-center justify-center gap-2 border-2 border-dashed border-muted-foreground/30 rounded-lg hover:border-primary transition-colors">
                      <Camera className="h-6 w-6 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Add</span>
                    </div>
                    <input
                      id="photo-upload-add"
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

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input 
                    id="name" 
                    value={profile.name}
                    onChange={handleChange}
                    disabled
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input 
                    id="age" 
                    type="number"
                    value={profile.age}
                    onChange={handleChange}
                    disabled
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">About Me</Label>
                <Textarea 
                  id="description"
                  value={profile.description}
                  onChange={handleChange}
                  className="min-h-[100px]"
                  placeholder="Tell others about yourself..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="major">Major</Label>
                  <Input 
                    id="major"
                    value={profile.major}
                    onChange={handleChange}
                    placeholder="Computer Science"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="semester">Semester</Label>
                  <Input 
                    id="semester"
                    value={profile.semester}
                    onChange={handleChange}
                    placeholder="3rd Year"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input 
                  id="height"
                  type="number"
                  value={profile.height}
                  onChange={handleChange}
                  min="100"
                  max="250"
                />
              </div>
            </CardContent>
          </Card>

          {/* Hobbies & Interests */}
          <Card>
            <CardHeader>
              <CardTitle>Hobbies & Interests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {hobbies.map((hobby) => (
                <div key={hobby} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-base">{hobby}</Label>
                    <Badge variant="outline">
                      {profile.hobbies[hobby] || 0}/5
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    <Slider
                      value={[profile.hobbies[hobby] || 0]}
                      onValueChange={(value) => updateHobbyScore(hobby, value[0])}
                      max={5}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-sm text-muted-foreground">
                      {getScoreLabel(profile.hobbies[hobby] || 0)}
                    </p>
                  </div>
                </div>
              ))}
              
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Interest Score: {Object.values(profile.hobbies).reduce((sum, score) => sum + score, 0)}/50
                </p>
              </div>
            </CardContent>
          </Card>

          <Button 
            onClick={handleSave} 
            className="w-full gradient-love border-0 love-shadow"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
