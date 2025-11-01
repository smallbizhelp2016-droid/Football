import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Music, Calendar, Radio } from "lucide-react";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419]">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center">
              <Radio className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold gradient-text">Ceol Tí Radio Live</h1>
          </div>
          <Button 
            onClick={() => navigate('/admin')}
            variant="ghost"
            className="text-white/70 hover:text-white"
            data-testid="admin-login-btn"
          >
            Admin
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          {/* Logo Animation */}
          <div className="mb-8 flex justify-center">
            <div className="relative float-animation">
              <div className="w-64 h-64 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] opacity-20 blur-3xl absolute inset-0"></div>
              <div className="relative w-64 h-64 rounded-full bg-gradient-to-br from-[#ff6b35]/30 to-[#ffa94d]/30 border-4 border-[#ff6b35] flex items-center justify-center backdrop-blur-sm">
                <Radio className="w-32 h-32 text-[#ff6b35]" strokeWidth={1.5} />
              </div>
            </div>
          </div>

          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold mb-6">
            <span className="gradient-text">Ceol Tí</span>
            <br />
            <span className="text-white">Radio Live</span>
          </h1>
          
          <p className="text-xl sm:text-2xl text-white/70 mb-12 max-w-2xl mx-auto">
            Your go-to place for <span className="text-[#ff6b35] font-semibold">classic hits</span> and <span className="text-[#ffa94d] font-semibold">timeless tunes</span>!
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              onClick={() => navigate('/player')}
              size="lg"
              className="bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] hover:from-[#ff7640] hover:to-[#ffb35d] text-white text-lg px-8 py-6 rounded-full font-semibold shadow-lg shadow-[#ff6b35]/30"
              data-testid="start-listening-btn"
            >
              <Music className="w-6 h-6 mr-2" />
              Start Listening
            </Button>
            
            <Button 
              onClick={() => navigate('/events')}
              size="lg"
              variant="outline"
              className="border-2 border-[#ff6b35] text-[#ff6b35] hover:bg-[#ff6b35] hover:text-white text-lg px-8 py-6 rounded-full font-semibold"
              data-testid="upcoming-events-btn"
            >
              <Calendar className="w-6 h-6 mr-2" />
              Upcoming Events
            </Button>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-[#ff6b35] rounded-full flex justify-center pt-2">
            <div className="w-1 h-3 bg-[#ff6b35] rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-6 bg-gradient-to-b from-transparent to-[#1a1f2e]/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl sm:text-5xl font-bold text-center mb-16">
            <span className="text-white">Listen </span>
            <span className="gradient-text">Live</span>
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass rounded-2xl p-8 card-hover">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center mb-6">
                <Radio className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-white">24/7 Streaming</h3>
              <p className="text-white/70">Non-stop classic hits and DJ sets broadcasting around the clock.</p>
            </div>

            <div className="glass rounded-2xl p-8 card-hover">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center mb-6">
                <Music className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-white">Quality DJ Sets</h3>
              <p className="text-white/70">Curated recorded sets from the best DJs around the world.</p>
            </div>

            <div className="glass rounded-2xl p-8 card-hover">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center mb-6">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-white">Live Events</h3>
              <p className="text-white/70">Join exclusive events and connect with the community.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;