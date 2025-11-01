import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Radio, Calendar, Clock, MapPin, Tag, ArrowLeft } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API}/events`);
      setEvents(response.data);
    } catch (error) {
      console.error("Error fetching events:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419]" data-testid="events-page">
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

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl sm:text-6xl font-bold mb-4">
            <span className="text-white">Upcoming </span>
            <span className="gradient-text">Events</span>
          </h1>
          <p className="text-xl text-white/70">Don't miss out on our special shows and DJ sets</p>
        </div>

        {events.length === 0 ? (
          <div className="text-center py-20">
            <Calendar className="w-24 h-24 text-white/20 mx-auto mb-4" />
            <p className="text-xl text-white/50">No upcoming events at the moment</p>
            <p className="text-white/40 mt-2">Check back soon for exciting shows!</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <div
                key={event.id}
                className="glass rounded-2xl overflow-hidden card-hover"
                data-testid="event-card"
              >
                {/* Event Image */}
                <div className="relative h-64 bg-gradient-to-br from-[#ff6b35]/20 to-[#ffa94d]/20 flex items-center justify-center">
                  {event.image_url ? (
                    <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                  ) : (
                    <Radio className="w-20 h-20 text-[#ff6b35]" />
                  )}
                  {event.is_popular && (
                    <div className="absolute top-4 left-4 bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] text-white px-4 py-1 rounded-full text-sm font-semibold">
                      Popular
                    </div>
                  )}
                </div>

                {/* Event Details */}
                <div className="p-6 space-y-4">
                  <h3 className="text-2xl font-bold text-white" data-testid="event-title">{event.title}</h3>
                  <p className="text-white/70" data-testid="event-description">{event.description}</p>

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
        )}
      </div>
    </div>
  );
};

export default Events;