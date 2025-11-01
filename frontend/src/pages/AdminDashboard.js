import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Radio, Upload, Trash2, Play, ArrowLeft, Calendar, Clock, X, HardDrive, FileAudio } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(null);

  const [djSets, setDjSets] = useState([]);
  const [events, setEvents] = useState([]);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [editingDJSet, setEditingDJSet] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedulingSet, setSchedulingSet] = useState(null);
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const [storageStats, setStorageStats] = useState(null);

  // DJ Set Form
  const [djSetForm, setDjSetForm] = useState({
    title: "",
    dj_name: "",
    description: "",
    genre: "",
    duration: "",
    artwork_url: "",
    audio_data: "",
    audio_url: ""
  });

  // Event Form
  const [eventForm, setEventForm] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    location: "",
    price: "",
    image_url: "",
    is_popular: false
  });
  const [editingEvent, setEditingEvent] = useState(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('admin_token');
    if (savedToken) {
      setToken(savedToken);
      setIsAuthenticated(true);
      fetchData(savedToken);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/auth/login`, { username, password });
      const { token: newToken } = response.data;
      setToken(newToken);
      setIsAuthenticated(true);
      localStorage.setItem('admin_token', newToken);
      toast.success("Login successful!");
      fetchData(newToken);
    } catch (error) {
      toast.error("Invalid credentials");
    }
  };

  const handleLogout = () => {
    setToken(null);
    setIsAuthenticated(false);
    localStorage.removeItem('admin_token');
    toast.success("Logged out");
  };

  const fetchData = async (authToken) => {
    try {
      const [setsRes, eventsRes, nowPlayingRes, schedulesRes, storageRes] = await Promise.all([
        axios.get(`${API}/dj-sets`),
        axios.get(`${API}/events`),
        axios.get(`${API}/now-playing`),
        axios.get(`${API}/schedules`),
        axios.get(`${API}/storage-stats`, {
          headers: { Authorization: `Bearer ${authToken}` }
        })
      ]);
      setDjSets(setsRes.data);
      setEvents(eventsRes.data);
      setNowPlaying(nowPlayingRes.data);
      setSchedules(schedulesRes.data);
      setStorageStats(storageRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleFileUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      if (type === 'audio') {
        toast.info("Uploading audio file...");
        const response = await axios.post(`${API}/upload-audio`, formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        // Use /api/ prefix for proper ingress routing
        const fullUrl = `${BACKEND_URL}/api${response.data.audio_url}`;
        setDjSetForm({ ...djSetForm, audio_url: fullUrl, audio_data: "" });
        toast.success("Audio file uploaded successfully!");
      } else if (type === 'artwork') {
        toast.info("Uploading artwork...");
        const response = await axios.post(`${API}/upload-artwork`, formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        const fullUrl = `${BACKEND_URL}/api${response.data.artwork_url}`;
        setDjSetForm({ ...djSetForm, artwork_url: fullUrl });
        toast.success("Artwork uploaded successfully!");
      } else if (type === 'event-image') {
        toast.info("Uploading event image...");
        const response = await axios.post(`${API}/upload-artwork`, formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        const fullUrl = `${BACKEND_URL}/api${response.data.artwork_url}`;
        setEventForm({ ...eventForm, image_url: fullUrl });
        toast.success("Event image uploaded successfully!");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file. Please try again.");
    }
  };

  const handleCreateDJSet = async (e) => {
    e.preventDefault();
    
    if (!djSetForm.audio_url && !djSetForm.audio_data) {
      toast.error("Please upload an audio file or provide an audio URL");
      return;
    }
    
    try {
      if (editingDJSet) {
        // Update existing DJ set
        await axios.put(`${API}/dj-sets/${editingDJSet.id}`, djSetForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("DJ Set updated!");
        setEditingDJSet(null);
      } else {
        // Create new DJ set
        await axios.post(`${API}/dj-sets`, djSetForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("DJ Set created!");
      }
      setDjSetForm({ title: "", dj_name: "", description: "", genre: "", duration: "", artwork_url: "", audio_data: "", audio_url: "" });
      fetchData(token);
    } catch (error) {
      toast.error(editingDJSet ? "Failed to update DJ set" : "Failed to create DJ set");
    }
  };

  const handleEditDJSet = (set) => {
    setEditingDJSet(set);
    setDjSetForm({
      title: set.title,
      dj_name: set.dj_name,
      description: set.description,
      genre: set.genre,
      duration: set.duration,
      artwork_url: set.artwork_url || "",
      audio_data: set.audio_data || "",
      audio_url: set.audio_url || ""
    });
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingDJSet(null);
    setDjSetForm({ title: "", dj_name: "", description: "", genre: "", duration: "", artwork_url: "", audio_data: "", audio_url: "" });
  };

  const handleSetNowPlaying = async (djSetId) => {
    try {
      await axios.post(`${API}/now-playing?dj_set_id=${djSetId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Now playing updated!");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to set now playing");
    }
  };

  const handleStopPlaying = async () => {
    try {
      await axios.delete(`${API}/now-playing`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Stream stopped");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to stop stream");
    }
  };

  const handleScheduleClick = (set) => {
    setSchedulingSet(set);
    setShowScheduleModal(true);
    // Set default to current time + 1 hour in UK timezone
    const now = new Date();
    now.setHours(now.getHours() + 1);
    const localDateTime = now.toISOString().slice(0, 16);
    setScheduleDateTime(localDateTime);
  };

  const handleCreateSchedule = async () => {
    if (!scheduleDateTime) {
      toast.error("Please select date and time");
      return;
    }

    try {
      // Convert to ISO format with timezone
      const scheduledDate = new Date(scheduleDateTime);
      const isoString = scheduledDate.toISOString();

      await axios.post(`${API}/schedules`, {
        dj_set_id: schedulingSet.id,
        scheduled_datetime: isoString
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(`Scheduled ${schedulingSet.dj_name} for ${scheduledDate.toLocaleString('en-GB', { timeZone: 'Europe/London' })}`);
      setShowScheduleModal(false);
      setSchedulingSet(null);
      setScheduleDateTime("");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to create schedule");
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    try {
      await axios.delete(`${API}/schedules/${scheduleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Schedule deleted");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to delete schedule");
    }
  };

  const handleDeleteAudioFile = async (setId, setTitle) => {
    if (!window.confirm(`Delete audio file for "${setTitle}"?\n\nThis will free up disk space but the DJ set entry will remain (you can re-upload audio later).`)) {
      return;
    }

    try {
      await axios.delete(`${API}/dj-sets/${setId}/audio`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Audio file deleted, DJ set entry preserved");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to delete audio file");
    }
  };

  const getFileSize = (audioUrl) => {
    if (!audioUrl || !storageStats) return null;
    const filename = audioUrl.split('/').pop();
    const fileInfo = storageStats.audio_files?.find(f => f.filename === filename);
    return fileInfo ? fileInfo.size_mb : null;
  };

  const handleDeleteDJSet = async (djSetId) => {
    try {
      await axios.delete(`${API}/dj-sets/${djSetId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("DJ Set deleted");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to delete DJ set");
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      if (editingEvent) {
        // Update existing event
        await axios.put(`${API}/events/${editingEvent.id}`, eventForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Event updated!");
        setEditingEvent(null);
      } else {
        // Create new event
        await axios.post(`${API}/events`, eventForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Event created!");
      }
      setEventForm({ title: "", description: "", date: "", time: "", location: "", price: "", image_url: "", is_popular: false });
      fetchData(token);
    } catch (error) {
      toast.error(editingEvent ? "Failed to update event" : "Failed to create event");
    }
  };

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description,
      date: event.date,
      time: event.time,
      location: event.location,
      price: event.price,
      image_url: event.image_url || "",
      is_popular: event.is_popular
    });
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEventEdit = () => {
    setEditingEvent(null);
    setEventForm({ title: "", description: "", date: "", time: "", location: "", price: "", image_url: "", is_popular: false });
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await axios.delete(`${API}/events/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Event deleted");
      fetchData(token);
    } catch (error) {
      toast.error("Failed to delete event");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419] flex items-center justify-center p-6" data-testid="admin-login-page">
        <Card className="w-full max-w-md bg-white/5 border-white/10 backdrop-blur-lg">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center">
                <Radio className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl text-white">Admin Login</CardTitle>
            </div>
            <CardDescription className="text-white/60">Login to manage Ceol Tí Radio Live</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="username" className="text-white/80">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-white/5 border-white/10 text-white"
                  required
                  data-testid="admin-username-input"
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-white/80">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10 text-white"
                  required
                  data-testid="admin-password-input"
                />
              </div>
              <Button type="submit" className="w-full bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] hover:from-[#ff7640] hover:to-[#ffb35d]" data-testid="admin-login-submit">
                Login
              </Button>
              <Button type="button" onClick={() => navigate('/')} variant="ghost" className="w-full text-white/70 hover:text-white">
                Back to Home
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419]" data-testid="admin-dashboard">
      {/* Header */}
      <div className="glass border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button onClick={() => navigate('/')} variant="ghost" size="icon" className="text-white/70 hover:text-white">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ffa94d] flex items-center justify-center">
                <Radio className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold gradient-text">Admin Dashboard</h1>
            </div>
          </div>
          <Button onClick={handleLogout} variant="outline" className="border-[#ff6b35] text-[#ff6b35] hover:bg-[#ff6b35] hover:text-white" data-testid="admin-logout-btn">
            Logout
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="dj-sets" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white/5 border border-white/10">
            <TabsTrigger value="dj-sets" className="data-[state=active]:bg-[#ff6b35]" data-testid="dj-sets-tab">DJ Sets</TabsTrigger>
            <TabsTrigger value="events" className="data-[state=active]:bg-[#ff6b35]" data-testid="events-tab">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="dj-sets" className="space-y-6 mt-6">
            {/* Create/Edit DJ Set */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white">
                  {editingDJSet ? "Edit DJ Set" : "Upload DJ Set"}
                </CardTitle>
                {editingDJSet && (
                  <CardDescription className="text-white/60">
                    Editing: {editingDJSet.title}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateDJSet} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-white/80">DJ Name</Label>
                      <Input value={djSetForm.dj_name} onChange={(e) => setDjSetForm({...djSetForm, dj_name: e.target.value})} className="bg-white/5 border-white/10 text-white" required data-testid="djset-dj-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Title</Label>
                      <Input value={djSetForm.title} onChange={(e) => setDjSetForm({...djSetForm, title: e.target.value})} className="bg-white/5 border-white/10 text-white" required data-testid="djset-title-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Genre</Label>
                      <Input value={djSetForm.genre} onChange={(e) => setDjSetForm({...djSetForm, genre: e.target.value})} className="bg-white/5 border-white/10 text-white" required data-testid="djset-genre-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Duration</Label>
                      <Input value={djSetForm.duration} onChange={(e) => setDjSetForm({...djSetForm, duration: e.target.value})} placeholder="e.g. 1:30:00" className="bg-white/5 border-white/10 text-white" required data-testid="djset-duration-input" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-white/80">Description</Label>
                    <Textarea value={djSetForm.description} onChange={(e) => setDjSetForm({...djSetForm, description: e.target.value})} className="bg-white/5 border-white/10 text-white" rows={3} required data-testid="djset-description-input" />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-white/80">Artwork Image</Label>
                      <Input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'artwork')} className="bg-white/5 border-white/10 text-white" data-testid="djset-artwork-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Audio File</Label>
                      <Input type="file" accept="audio/*" onChange={(e) => handleFileUpload(e, 'audio')} className="bg-white/5 border-white/10 text-white" data-testid="djset-audio-input" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-white/80">Or Audio URL (Direct link to MP3/audio file)</Label>
                    <Input 
                      value={djSetForm.audio_url} 
                      onChange={(e) => setDjSetForm({...djSetForm, audio_url: e.target.value})} 
                      placeholder="https://example.com/your-audio-file.mp3" 
                      className="bg-white/5 border-white/10 text-white" 
                      data-testid="djset-audio-url-input" 
                    />
                    <p className="text-xs text-white/40 mt-1">Use this if file upload is too large. Paste a direct URL to your MP3 file.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] hover:from-[#ff7640] hover:to-[#ffb35d]" data-testid="create-djset-btn">
                      <Upload className="w-4 h-4 mr-2" />
                      {editingDJSet ? "Update DJ Set" : "Upload DJ Set"}
                    </Button>
                    {editingDJSet && (
                      <Button type="button" onClick={handleCancelEdit} variant="outline" className="border-white/20 text-white/70 hover:bg-white/10" data-testid="cancel-edit-btn">
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Scheduled Sets */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-lg mb-6">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-400" />
                  Scheduled Broadcasts ({schedules.filter(s => !s.is_played).length})
                </CardTitle>
                <CardDescription className="text-white/60">Upcoming automated DJ sets</CardDescription>
              </CardHeader>
              <CardContent>
                {schedules.filter(s => !s.is_played).length === 0 ? (
                  <p className="text-white/50 text-center py-4">No scheduled broadcasts</p>
                ) : (
                  <div className="space-y-2">
                    {schedules.filter(s => !s.is_played).map((schedule) => {
                      const scheduledDate = new Date(schedule.scheduled_datetime);
                      return (
                        <div key={schedule.id} className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg" data-testid="schedule-item">
                          <div className="flex-1">
                            <h4 className="text-white font-semibold">{schedule.dj_set_dj_name}</h4>
                            <p className="text-white/60 text-sm">{schedule.dj_set_title}</p>
                            <p className="text-blue-400 text-xs mt-1">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {scheduledDate.toLocaleString('en-GB', { 
                                timeZone: 'Europe/London',
                                dateStyle: 'full',
                                timeStyle: 'short'
                              })} (UK Time)
                            </p>
                          </div>
                          <Button 
                            size="sm" 
                            variant="destructive" 
                            onClick={() => handleDeleteSchedule(schedule.id)}
                            data-testid="delete-schedule-btn"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Storage Stats */}
            {storageStats && (
              <Card className="bg-white/5 border-white/10 backdrop-blur-lg mb-6">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <HardDrive className="w-5 h-5 text-green-400" />
                    Disk Space Usage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-4 bg-white/5 rounded-lg">
                      <FileAudio className="w-6 h-6 text-[#ff6b35] mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{storageStats.audio_total_mb} MB</p>
                      <p className="text-xs text-white/60">Audio Files</p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg">
                      <Upload className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{storageStats.artwork_total_mb} MB</p>
                      <p className="text-xs text-white/60">Artwork</p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg">
                      <HardDrive className="w-6 h-6 text-green-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{storageStats.total_mb} MB</p>
                      <p className="text-xs text-white/60">Total Storage</p>
                    </div>
                  </div>
                  <p className="text-xs text-white/40 text-center mt-4">
                    💡 Tip: Delete audio files from old DJ sets to free up space
                  </p>
                </CardContent>
              </Card>
            )}

            {/* DJ Sets List */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white">Manage DJ Sets ({djSets.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {djSets.map((set) => {
                    const isPlaying = nowPlaying?.dj_set_id === set.id;
                    return (
                      <div 
                        key={set.id} 
                        className={`flex items-center justify-between p-4 rounded-lg transition-all ${
                          isPlaying 
                            ? 'bg-gradient-to-r from-[#ff6b35]/20 to-[#ffa94d]/20 border-2 border-[#ff6b35]' 
                            : 'bg-white/5 border-2 border-transparent'
                        }`}
                        data-testid="djset-item"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-white font-semibold">{set.title}</h4>
                            {isPlaying && (
                              <span className="px-2 py-1 bg-[#ff6b35] text-white text-xs rounded-full font-semibold animate-pulse">
                                ON AIR
                              </span>
                            )}
                          </div>
                          <p className="text-white/60 text-sm">{set.dj_name} • {set.genre} • {set.duration}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <p className="text-white/40 text-xs">
                              {set.audio_url && set.audio_url.includes('/api/uploads/') ? '📁 Uploaded' : set.audio_url ? '🔗 External URL' : set.audio_data ? '📁 Uploaded' : '❌ No audio'}
                            </p>
                            {getFileSize(set.audio_url) && (
                              <span className="text-green-400 text-xs font-semibold">
                                💾 {getFileSize(set.audio_url)} MB
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => handleEditDJSet(set)} 
                            variant="outline"
                            className="border-[#ff6b35]/50 text-[#ff6b35] hover:bg-[#ff6b35] hover:text-white"
                            data-testid="edit-djset-btn"
                          >
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            onClick={() => handleScheduleClick(set)}
                            variant="outline"
                            className="border-blue-500/50 text-blue-400 hover:bg-blue-500 hover:text-white"
                            data-testid="schedule-djset-btn"
                          >
                            <Calendar className="w-4 h-4 mr-1" />
                            Schedule
                          </Button>
                          {isPlaying ? (
                            <Button 
                              size="sm" 
                              onClick={handleStopPlaying}
                              className="bg-red-600 hover:bg-red-700"
                              data-testid="stop-playing-btn"
                            >
                              Stop
                            </Button>
                          ) : (
                            <Button 
                              size="sm" 
                              onClick={() => handleSetNowPlaying(set.id)} 
                              className="bg-[#ff6b35] hover:bg-[#ff7640]"
                              data-testid="set-now-playing-btn"
                            >
                              <Play className="w-4 h-4 mr-1" />
                              Play Now
                            </Button>
                          )}
                          {set.audio_url && set.audio_url.includes('/api/uploads/') && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleDeleteAudioFile(set.id, set.title)}
                              className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500 hover:text-white"
                              data-testid="delete-audio-btn"
                              title="Delete audio file only (keeps DJ set entry)"
                            >
                              <FileAudio className="w-4 h-4" />
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="destructive" 
                            onClick={() => handleDeleteDJSet(set.id)} 
                            data-testid="delete-djset-btn"
                            title="Delete entire DJ set"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  {djSets.length === 0 && (
                    <p className="text-white/50 text-center py-8">No DJ sets uploaded yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events" className="space-y-6 mt-6">
            {/* Create/Edit Event */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white">
                  {editingEvent ? "Edit Event" : "Create Event"}
                </CardTitle>
                {editingEvent && (
                  <CardDescription className="text-white/60">
                    Editing: {editingEvent.title}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateEvent} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-white/80">Event Title</Label>
                      <Input value={eventForm.title} onChange={(e) => setEventForm({...eventForm, title: e.target.value})} className="bg-white/5 border-white/10 text-white" required data-testid="event-title-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Location</Label>
                      <Input value={eventForm.location} onChange={(e) => setEventForm({...eventForm, location: e.target.value})} className="bg-white/5 border-white/10 text-white" required data-testid="event-location-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Date</Label>
                      <Input value={eventForm.date} onChange={(e) => setEventForm({...eventForm, date: e.target.value})} placeholder="e.g. 29th December" className="bg-white/5 border-white/10 text-white" required data-testid="event-date-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Time</Label>
                      <Input value={eventForm.time} onChange={(e) => setEventForm({...eventForm, time: e.target.value})} placeholder="e.g. 7:00 PM - 2:00 AM" className="bg-white/5 border-white/10 text-white" required data-testid="event-time-input" />
                    </div>
                    <div>
                      <Label className="text-white/80">Price</Label>
                      <Input value={eventForm.price} onChange={(e) => setEventForm({...eventForm, price: e.target.value})} placeholder="e.g. €10 - €15" className="bg-white/5 border-white/10 text-white" required data-testid="event-price-input" />
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="checkbox" id="is_popular" checked={eventForm.is_popular} onChange={(e) => setEventForm({...eventForm, is_popular: e.target.checked})} className="w-4 h-4" data-testid="event-popular-checkbox" />
                      <Label htmlFor="is_popular" className="text-white/80">Mark as Popular</Label>
                    </div>
                  </div>
                  <div>
                    <Label className="text-white/80">Description</Label>
                    <Textarea value={eventForm.description} onChange={(e) => setEventForm({...eventForm, description: e.target.value})} className="bg-white/5 border-white/10 text-white" rows={3} required data-testid="event-description-input" />
                  </div>
                  <div>
                    <Label className="text-white/80">Event Image</Label>
                    <Input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'event-image')} className="bg-white/5 border-white/10 text-white" data-testid="event-image-input" />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] hover:from-[#ff7640] hover:to-[#ffb35d]" data-testid="create-event-btn">
                      <Upload className="w-4 h-4 mr-2" />
                      {editingEvent ? "Update Event" : "Create Event"}
                    </Button>
                    {editingEvent && (
                      <Button type="button" onClick={handleCancelEventEdit} variant="outline" className="border-white/20 text-white/70 hover:bg-white/10" data-testid="cancel-event-edit-btn">
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Events List */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-lg">
              <CardHeader>
                <CardTitle className="text-white">Manage Events ({events.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {events.map((event) => (
                    <div key={event.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg" data-testid="event-item">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-white font-semibold">{event.title}</h4>
                          {event.is_popular && (
                            <span className="px-2 py-1 bg-gradient-to-r from-[#ff6b35] to-[#ffa94d] text-white text-xs rounded-full font-semibold">
                              Popular
                            </span>
                          )}
                        </div>
                        <p className="text-white/60 text-sm">{event.date} • {event.time} • {event.location}</p>
                        <p className="text-[#ff6b35] text-xs mt-1">{event.price}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => handleEditEvent(event)}
                          variant="outline"
                          className="border-[#ff6b35]/50 text-[#ff6b35] hover:bg-[#ff6b35] hover:text-white"
                          data-testid="edit-event-btn"
                        >
                          Edit
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          onClick={() => handleDeleteEvent(event.id)} 
                          data-testid="delete-event-btn"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {events.length === 0 && (
                    <p className="text-white/50 text-center py-8">No events created yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Schedule Modal */}
        <Dialog open={showScheduleModal} onOpenChange={setShowScheduleModal}>
          <DialogContent className="bg-[#1a1f2e] border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-400" />
                Schedule DJ Set
              </DialogTitle>
              <DialogDescription className="text-white/60">
                {schedulingSet && `${schedulingSet.dj_name} - ${schedulingSet.title}`}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-white/80 mb-2 block">Select Date & Time (UK London Time)</Label>
                <Input 
                  type="datetime-local"
                  value={scheduleDateTime}
                  onChange={(e) => setScheduleDateTime(e.target.value)}
                  className="bg-white/5 border-white/10 text-white"
                  data-testid="schedule-datetime-input"
                />
                <p className="text-xs text-white/40 mt-2">
                  <Clock className="w-3 h-3 inline mr-1" />
                  All times are in UK (London) timezone
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreateSchedule}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                  data-testid="confirm-schedule-btn"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Confirm Schedule
                </Button>
                <Button 
                  onClick={() => setShowScheduleModal(false)}
                  variant="outline"
                  className="border-white/20 text-white/70 hover:bg-white/10"
                  data-testid="cancel-schedule-btn"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminDashboard;