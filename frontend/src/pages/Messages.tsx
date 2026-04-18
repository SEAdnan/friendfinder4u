import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Send, Heart } from "lucide-react";
import { useSocket } from "@/context/SocketContext";
import { api } from "@/utils/api";
import { useAuth } from "@/context/AuthContext";
import { format } from "date-fns";

interface Match {
  _id: string;
  users: any[];
  lastMessage?: {
    _id: string;
    content: string;
    createdAt: string;
  };
  matchedAt: string;
}

interface Message {
  _id: string;
  matchId: string; // <- added
  content: string;
  sender: {
    _id: string;
    name: string;
  };
  createdAt: string;
  read: boolean;
}

const Messages = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { socket } = useSocket();
  const { user } = useAuth();

  // Fetch matches on mount
  useEffect(() => {
    fetchMatches();
  }, []);

  // Listen for message notifications
  useEffect(() => {
    if (!socket) return;

    const handleNotification = (data: { matchId: string; message: string; sender: string }) => {
      console.log("New message notification:", data);
      if (selectedMatch && data.matchId === selectedMatch._id) {
        // Handled by 'new-message'
      } else {
        fetchMatches();
      }
    };

    socket.on("message-notification", handleNotification);
    return () => {
      socket.off("message-notification", handleNotification);
    };
  }, [socket, selectedMatch]);

  // Join match room & listen for new messages
  useEffect(() => {
    if (!socket || !selectedMatch) return;

    socket.emit("join-match", selectedMatch._id);

    const handleNewMessage = (message: Message) => {
      if (selectedMatch && message.matchId === selectedMatch._id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on("new-message", handleNewMessage);

    return () => {
      socket.emit("leave-match", selectedMatch._id);
      socket.off("new-message", handleNewMessage);
    };
  }, [selectedMatch, socket]);

  const fetchMatches = async () => {
    try {
      const response = await api.get("/messages/matches");
      setMatches(response.data);
      setIsLoading(false);
    } catch (error: any) {
      console.error("Failed to fetch matches:", error);
      setIsLoading(false);
    }
  };

  const fetchMessages = async (matchId: string) => {
    try {
      const response = await api.get(`/messages/matches/${matchId}/messages`);
      setMessages(response.data);

      let match = matches.find((m) => m._id === matchId);

      if (!match) {
        const matchResponse = await api.get(`/matches/${matchId}`);
        match = matchResponse.data;
      }

      if (match) setSelectedMatch(match);
    } catch (error: any) {
      console.error("Failed to fetch messages:", error);
    }
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedMatch || !socket) return;

    socket.emit("send-message", {
      matchId: selectedMatch._id,
      content: newMessage.trim(),
    });

    setNewMessage("");
  };

  const getOtherUser = (match: Match) => {
    return match.users.find((u: any) => u._id !== user?.id);
  };

  // Chat screen
  if (selectedMatch) {
    const otherUser = getOtherUser(selectedMatch);

    return (
      <div className="h-screen flex flex-col bg-background">
        {/* Header */}
        <div className="border-b bg-card p-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setSelectedMatch(null)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar>
            <AvatarImage src={otherUser?.photos?.[0] ? `/uploads/${otherUser.photos[0]}` : undefined} />
            <AvatarFallback>{otherUser?.name?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold">{otherUser?.name}</h2>
            <p className="text-sm text-muted-foreground">Online</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message._id}
              className={`flex ${message.sender._id === user?.id ? "justify-end" : "justify-start"} mb-3`}
            >
              <div
                className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                  message.sender._id === user?.id ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                <p className="break-words">{message.content}</p>
                <div
                  className={`flex items-center justify-end mt-1 ${
                    message.sender._id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground"
                  }`}
                >
                  <span className="text-xs">{format(new Date(message.createdAt), "h:mm a")}</span>
                  {message.sender._id === user?.id && <span className="ml-1 text-xs">{message.read ? "✓✓" : "✓"}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="border-t p-4 flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1"
          />
          <Button onClick={handleSendMessage} disabled={!newMessage.trim()} size="icon" className="bg-primary hover:bg-primary/90">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  // Match list screen
  return (
    <div className="min-h-screen gradient-background p-4 pb-20">
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">Messages</h1>
          <p className="text-muted-foreground">Your matches and conversations</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : matches.length === 0 ? (
          <div className="text-center py-12">
            <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No matches yet</h2>
            <p className="text-muted-foreground">Start swiping to find your perfect match!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((match) => {
              const otherUser = getOtherUser(match);
              return (
                <Card key={match._id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => fetchMessages(match._id)}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={otherUser?.photos?.[0] ? `/uploads/${otherUser.photos[0]}` : undefined} />
                        <AvatarFallback>{otherUser?.name?.[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold truncate">{otherUser?.name}</h3>
                          <span className="text-xs text-muted-foreground">{new Date(match.matchedAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {match.lastMessage?.content || "Start a conversation"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
