import { NavLink } from "react-router-dom";
import { 
  User, 
  Heart, 
  MessageCircle, 
  Settings 
} from "lucide-react";

const BottomNavigation = () => {
  const navItems = [
    {
      to: "/edit-profile",
      icon: User,
      label: "Profile"
    },
    {
      to: "/discover", 
      icon: Heart,
      label: "Discover"
    },
    {
      to: "/messages",
      icon: MessageCircle, 
      label: "Messages"
    },
    {
      to: "/settings",
      icon: Settings,
      label: "Settings"
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="max-w-md mx-auto px-4 py-2">
        <div className="flex justify-around">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
                  isActive 
                    ? 'text-primary bg-primary/10' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`
              }
            >
              <item.icon className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BottomNavigation;