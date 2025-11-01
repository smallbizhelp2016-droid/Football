import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { Radio, Pause, Play, Volume2, Send, ArrowLeft, Calendar, Clock, MapPin, Tag } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Player = () => {
  const navigate = useNavigate();
  const [nowPlaying, setNowPlaying] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([70]);
  const [chatMessages, setChatMessages] = useState([]);
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [showUsernameInput, setShowUsernameInput] = useState(true);
  const [events, setEvents] = useState([]);
  const audioRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchNowPlaying();
    fetchChatMessages();
    fetchEvents();
    const interval = setInterval(() => {
      fetchChatMessages();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume[0] / 100;
    }
  }, [volume]);

  const fetchNowPlaying = async () => {
    try {
      const response = await axios.get(`${API}/now-playing`);
      setNowPlaying(response.data);
    } catch (error) {
      console.error("Error fetching now playing:", error);
    }
  };

  const fetchChatMessages = async () => {
    try {
      const response = await axios.get(`${API}/chat`);
      setChatMessages(response.data);
    } catch (error) {
      console.error("Error fetching chat:", error);
    }
  };

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API}/events`);
      setEvents(response.data);
    } catch (error) {
      console.error("Error fetching events:", error);
    }
  };

  const togglePlay = () => {
    if (!nowPlaying?.audio_data && !nowPlaying?.audio_url) {
      toast.error("No audio available");
      return;
    }

    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      audioRef.current?.play();
      setIsPlaying(true);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      toast.error("Please enter a username");
      return;
    }
    if (!message.trim()) return;

    try {
      await axios.post(`${API}/chat`, { username, message });
      setMessage("");
      fetchChatMessages();
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  const handleUsernameSubmit = () => {
    if (username.trim()) {
      setShowUsernameInput(false);
      toast.success(`Welcome, ${username}!`);
    }
  };

  // Waveform bars
  const WaveformBars = ({ isAnimating }) => (
    <div className="flex items-center justify-center gap-1 h-32">
      {[...Array(40)].map((_, i) => (
        <div
          key={i}
          className={`w-2 bg-gradient-to-t from-[#ff6b35] to-[#ffa94d] rounded-full ${
            isAnimating ? 'waveform-bar' : 'h-[20%]'
          }`}
          style={{
            animationDelay: `${i * 0.05}s`,
            animationDuration: `${0.6 + Math.random() * 0.4}s`,
          }}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419]" data-testid="player-page">
      {/* Header */}
      <div className="glass border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate('/')}
              variant="ghost"
              size="icon"
              className="text-white/70 hover:text-white"
              data-testid="back-home-btn"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center">
                <Radio className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold gradient-text">Ceol Tí Radio Live</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-center mb-8 text-white">
          Tune in now and enjoy non-stop classic hits 24/7
        </h2>

        <div className="grid lg:grid-cols-[1fr,400px] gap-8">
          {/* Player Section */}
          <div className="glass rounded-3xl p-8 space-y-6" data-testid="player-section">
            {/* Album Art */}
            <div className="relative w-full aspect-square max-w-md mx-auto rounded-2xl overflow-hidden bg-gradient-to-br from-[#ff6b35]/20 to-[#ffa94d]/20 flex items-center justify-center">
              {nowPlaying?.artwork_url ? (
                <img src={nowPlaying.artwork_url} alt="Album Art" className="w-full h-full object-cover" />
              ) : (
                <Radio className="w-32 h-32 text-[#ff6b35]" />
              )}
            </div>

            {/* Now Playing Info */}
            <div className="text-center space-y-2">
              <h3 className="text-3xl font-bold text-white" data-testid="now-playing-dj">
                {nowPlaying?.dj_name || "DJ Name"}
              </h3>
              <p className="text-xl text-[#ff6b35] font-semibold" data-testid="now-playing-status">
                Live Stream - {nowPlaying?.status || "ON AIR"}
              </p>
              <p className="text-lg text-white/70" data-testid="now-playing-title">
                {nowPlaying?.title || "Now Playing"}
              </p>
              <p className="text-white/50">{nowPlaying?.description || "Broadcasting the best classics"}</p>
            </div>

            {/* Waveform */}
            <WaveformBars isAnimating={isPlaying} />

            {/* Play Button */}
            <Button
              onClick={togglePlay}
              size="lg"
              className="w-full bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] hover:from-[#ff7640] hover:to-[#ffb35d] text-white text-xl py-8 rounded-full font-bold shadow-lg shadow-[#ff6b35]/30"
              data-testid="play-pause-btn"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-8 h-8 mr-3" fill="white" />
                  Pause Stream
                </>
              ) : (
                <>
                  <Play className="w-8 h-8 mr-3" fill="white" />
                  Play Stream
                </>
              )}
            </Button>

            {/* Volume Control */}
            <div className="flex items-center gap-4">
              <Volume2 className="w-6 h-6 text-white/70" />
              <Slider
                value={volume}
                onValueChange={setVolume}
                max={100}
                step={1}
                className="flex-1"
                data-testid="volume-slider"
              />
              <span className="text-white/70 w-12 text-right">{volume[0]}%</span>
            </div>

            {/* Hidden Audio Element */}
            {(nowPlaying?.audio_data || nowPlaying?.audio_url) && (
              <audio
                ref={audioRef}
                src={nowPlaying.audio_url || nowPlaying.audio_data}
                loop
                onEnded={() => setIsPlaying(false)}
              />
            )}
          </div>

          {/* Chat Section */}
          <div className="glass rounded-3xl p-6 flex flex-col" data-testid="chat-section">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/10">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center">
                <Radio className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Live Chat</h3>
                <p className="text-sm text-white/50">{chatMessages.length} messages</p>
              </div>
            </div>

            {/* Chat Messages */}
            <ScrollArea className="flex-1 pr-4 mb-4" style={{ height: "400px" }}>
              <div className="space-y-3">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className="bg-white/5 rounded-lg p-3" data-testid="chat-message">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-[#ff6b35] font-semibold text-sm">{msg.username}</span>
                      <span className="text-white/40 text-xs">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-white/90 text-sm">{msg.message}</p>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </ScrollArea>

            {/* Chat Input */}
            {showUsernameInput ? (
              <div className="space-y-2">
                <Input
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleUsernameSubmit()}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/40"
                  data-testid="username-input"
                />
                <Button
                  onClick={handleUsernameSubmit}
                  className="w-full bg-[#ff6b35] hover:bg-[#ff7640]"
                  data-testid="set-username-btn"
                >
                  Join Chat
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  placeholder="Type your message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40"
                  data-testid="message-input"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="bg-[#ff6b35] hover:bg-[#ff7640]"
                  data-testid="send-message-btn"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </form>
            )}

            <p className="text-xs text-white/40 mt-2 text-center">
              Chatting as <span className="text-[#ff6b35]">{username || "Guest"}</span>
            </p>
          </div>
        </div>

        {/* Upcoming Events Section */}
        {events.length > 0 && (
          <div className="mt-12" data-testid="events-section">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-2 flex items-center justify-center gap-2">
                <Calendar className="w-8 h-8 text-[#ff6b35]" />
                Upcoming Events
              </h2>
              <p className="text-white/60">Don't miss out on our special shows and DJ sets</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.slice(0, 6).map((event) => (
                <div
                  key={event.id}
                  className="glass rounded-2xl overflow-hidden card-hover"
                  data-testid="event-card-player"
                >
                  {/* Event Image */}
                  <div className="relative h-48 bg-gradient-to-br from-[#ff6b35]/20 to-[#ffa94d]/20 flex items-center justify-center">
                    {event.image_url ? (
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                    ) : (
                      <Radio className="w-16 h-16 text-[#ff6b35]" />
                    )}
                    {event.is_popular && (
                      <div className="absolute top-3 left-3 bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] text-white px-3 py-1 rounded-full text-xs font-semibold">
                        Popular
                      </div>
                    )}
                  </div>

                  {/* Event Details */}
                  <div className="p-5 space-y-3">
                    <h3 className="text-xl font-bold text-white">{event.title}</h3>
                    <p className="text-white/70 text-sm line-clamp-2">{event.description}</p>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-white/60">
                        <Calendar className="w-4 h-4 text-[#ff6b35]" />
                        <span>{event.date}</span>
                      </div>
                      <div className="flex items-center gap-2 text-white/60">
                        <Clock className="w-4 h-4 text-[#ff6b35]" />
                        <span>{event.time}</span>
                      </div>
                      <div className="flex items-center gap-2 text-white/60">
                        <MapPin className="w-4 h-4 text-[#ff6b35]" />
                        <span>{event.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#ff6b35] font-semibold">
                        <Tag className="w-4 h-4" />
                        <span>{event.price}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {events.length > 6 && (
              <div className="text-center mt-8">
                <Button
                  onClick={() => navigate('/events')}
                  variant="outline"
                  className="border-2 border-[#ff6b35] text-[#ff6b35] hover:bg-[#ff6b35] hover:text-white px-6 py-3 rounded-full font-semibold"
                  data-testid="view-all-events-btn"
                >
                  View All Events
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Player;