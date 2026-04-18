import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface LandingProps {
  isLogin?: boolean;
}

const Landing = ({ isLogin = true }: LandingProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    age: ""
  });
  const { login, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleToggleMode = () => {
    if (isLogin) {
      navigate('/signup');
    } else {
      navigate('/login');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        // Login logic
        if (!formData.email || !formData.password) {
          throw new Error("Email and password are required");
        }
        await login(formData.email, formData.password);
        // The AuthContext will handle the redirect based on profile completion
      } else {
        // Registration logic
        if (!formData.name || !formData.email || !formData.password || !formData.age) {
          throw new Error("All fields are required");
        }
        if (parseInt(formData.age) < 18) {
          throw new Error("You must be at least 18 years old");
        }
        if (formData.password.length < 6) {
          throw new Error("Password must be at least 6 characters");
        }
        
        await register(formData.name, formData.email, formData.password, parseInt(formData.age));
        toast({
          title: "Account created!",
          description: "Your account has been created successfully.",
        });
        // The AuthContext will redirect to profile-setup after registration
      }
    } catch (error: any) {
      console.error('Auth Error:', error);
      
      // Show specific error messages from backend or generic message
      const errorMessage = error.response?.data?.message || error.message || "Something went wrong";
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* App Logo & Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Heart className="h-10 w-10 text-white mr-2" />
            <h1 className="text-4xl font-bold text-white">FriendFinder4U</h1>
          </div>
          <p className="text-white/80 text-lg">Find your perfect match</p>
        </div>

        {/* Login/Signup Card */}
        <Card className="backdrop-blur-sm bg-white/95 border-0 shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {isLogin ? "Welcome Back" : "Join FriendFinder4U"}
            </CardTitle>
            <CardDescription>
              {isLogin ? "Sign in to continue your journey" : "Create your account to get started"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input 
                      id="name" 
                      placeholder="Enter your name" 
                      value={formData.name}
                      onChange={handleChange}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="age">Age</Label>
                    <Input 
                      id="age" 
                      type="number" 
                      placeholder="Enter your age" 
                      value={formData.age}
                      onChange={handleChange}
                      min="18"
                      max="100"
                      required
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="Enter your email" 
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="Enter your password" 
                  value={formData.password}
                  onChange={handleChange}
                  minLength={6}
                  required
                  disabled={isLoading}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-love border-0 love-shadow hover:opacity-90 transition-opacity"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : isLogin ? "Sign In" : "Create Account"}
              </Button>

              <div className="text-center">
                <Button 
                  type="button"
                  variant="link" 
                  onClick={handleToggleMode}
                  className="text-muted-foreground hover:text-primary"
                  disabled={isLoading}
                >
                  {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Landing;