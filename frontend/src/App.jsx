import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useKeycloak } from '@react-keycloak/web';
import { discoveryApi, chargerApi, spaceApi, bookingApi, userApi, messageApi } from './api/client';

// Simple icon components
const Icons = {
  Zap: () => <span className="text-lg">⚡</span>,
  Map: () => <span className="text-lg">📍</span>,
  Land: () => <span className="text-lg">🏗️</span>,
  Station: () => <span className="text-lg">🔌</span>,
  Search: () => <span className="text-lg">🔍</span>,
  Plus: () => <span className="text-lg">+</span>,
  User: () => <span className="text-lg">👤</span>,
  List: () => <span className="text-lg">☰</span>,
  Grid: () => <span className="text-lg">⊞</span>,
  Location: () => <span className="text-lg">📍</span>,
  Crosshair: () => <span className="text-lg">⊕</span>,
  Booking: () => <span className="text-lg">📅</span>,
  Inquiry: () => <span className="text-lg">💬</span>,
  Messages: () => <span className="text-lg">💬</span>,
  Heart: () => <span className="text-lg">❤️</span>,
  Settings: () => <span className="text-lg">⚙️</span>,
  Logout: () => <span className="text-lg">🚪</span>,
  Back: () => <span className="text-lg">←</span>,
  Wallet: () => <span className="text-lg">💰</span>,
};

// Helper function to format charger data from API
const formatChargerFromApi = (charger) => ({
  id: charger.id,
  name: charger.title,
  type: charger.chargerType === 'HOME' ? 'AC' : 'DC Fast',
  power: `${charger.powerKw}kW`,
  price: charger.isFree ? 'Free' : `₹${charger.pricePerUnit || 0}/${charger.priceUnit || 'hr'}`,
  distance: charger.distanceKm ? `${charger.distanceKm.toFixed(1)} km` : (charger.distance ? `${charger.distance.toFixed(1)} km` : 'N/A'),
  available: charger.status === 'ACTIVE',
  rating: 4.5,
  lat: charger.latitude,
  lng: charger.longitude,
  raw: charger
});

// Helper function to format space data from API
const formatSpaceFromApi = (space) => ({
  id: space.id,
  title: space.title,
  area: `${space.areaSqft} sq ft`,
  type: space.listingType === 'RENT' ? 'Rent' : space.listingType === 'PARTNERSHIP' ? 'Partnership' : 'Sale',
  price: space.priceUnit === 'revenue_share' ? 'Revenue Share' : `₹${space.price?.toLocaleString()}/${space.priceUnit?.replace('per_', '')}`,
  power: space.hasPowerConnection ? 'Available' : 'Not Available',
  location: space.city,
  distance: space.distanceKm ? `${space.distanceKm.toFixed(1)} km` : (space.distance ? `${space.distance.toFixed(1)} km` : 'N/A'),
  raw: space
});

// Helper function to format booking data from API
const formatBookingFromApi = (booking) => ({
  id: booking.id,
  chargerName: booking.chargerTitle || booking.spaceTitle || 'Unknown',
  date: new Date(booking.startTime).toLocaleDateString(),
  time: new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  status: booking.status === 'CONFIRMED' ? 'Upcoming' : booking.status === 'COMPLETED' ? 'Completed' : booking.status,
  amount: `₹${booking.totalAmount?.toFixed(0) || 0}`,
  duration: calculateDuration(booking.startTime, booking.endTime),
  raw: booking
});

const calculateDuration = (start, end) => {
  if (!start || !end) return 'N/A';
  const diff = new Date(end) - new Date(start);
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hours > 0) return `${hours} hr ${mins > 0 ? mins + ' min' : ''}`;
  return `${mins} min`;
};

export default function WayRestPortal() {
  const { keycloak, initialized } = useKeycloak();

  const [activeTab, setActiveTab] = useState('find');
  const [viewMode, setViewMode] = useState('list');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addType, setAddType] = useState(null);

  // Profile dropdown state
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [profileView, setProfileView] = useState(null);
  const profileMenuRef = useRef(null);

  // API Data states
  const [chargers, setChargers] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [myListings, setMyListings] = useState({ chargers: [], spaces: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  // Booking modal state
  const [showBookingModal, setShowBookingModal] = useState(false);

  // Edit modal state
  const [editingCharger, setEditingCharger] = useState(null);
  const [editingSpace, setEditingSpace] = useState(null);
  const [selectedBookingItem, setSelectedBookingItem] = useState(null);
  const [bookingType, setBookingType] = useState(null); // 'charger' or 'space'

  // View Details modal state
  const [viewingCharger, setViewingCharger] = useState(null);
  const [viewingSpace, setViewingSpace] = useState(null);

  // Booked IDs state - track which chargers/spaces user has already booked
  const [bookedChargerIds, setBookedChargerIds] = useState(new Set());
  const [bookedSpaceIds, setBookedSpaceIds] = useState(new Set());

  // Location states
  const [chargerLocation, setChargerLocation] = useState('');
  const [chargerLocationDetected, setChargerLocationDetected] = useState(false);
  const [spaceLocation, setSpaceLocation] = useState('');
  const [spaceLocationDetected, setSpaceLocationDetected] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [userCoords, setUserCoords] = useState(null);

  // Messaging states
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingReceivedCount, setPendingReceivedCount] = useState(0);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatRecipient, setChatRecipient] = useState(null);
  const [chatListing, setChatListing] = useState(null);

  // Fetch user profile when authenticated
  useEffect(() => {
    if (keycloak.authenticated) {
      userApi.getMe()
        .then(setUser)
        .catch(err => {
          console.log('User not registered yet, creating profile...');
          // Auto-create user profile on first login
          userApi.createOrUpdate({
            name: keycloak.tokenParsed?.name || keycloak.tokenParsed?.preferred_username,
            email: keycloak.tokenParsed?.email,
            role: 'EV_DRIVER'
          }).then(setUser).catch(console.error);
        });
    }
  }, [keycloak.authenticated]);

  // Fetch user's active bookings to track already-booked chargers/spaces
  // Wait for user to be set first (ensures user exists in DB)
  useEffect(() => {
    if (keycloak.authenticated && user) {
      bookingApi.getMy()
        .then(data => {
          const bookings = data.content || data || [];
          // Extract charger/space IDs from active bookings (PENDING or CONFIRMED)
          const chargerIds = new Set();
          const spaceIds = new Set();
          bookings.forEach(booking => {
            if (booking.status === 'PENDING' || booking.status === 'CONFIRMED') {
              if (booking.chargerId) {
                chargerIds.add(booking.chargerId);
              }
              if (booking.spaceId) {
                spaceIds.add(booking.spaceId);
              }
            }
          });
          setBookedChargerIds(chargerIds);
          setBookedSpaceIds(spaceIds);
        })
        .catch(console.error);
    }
  }, [keycloak.authenticated, user]);

  // Fetch bookings when authenticated
  useEffect(() => {
    if (keycloak.authenticated && profileView === 'bookings') {
      setLoading(true);
      bookingApi.getMy()
        .then(data => {
          setBookings((data.content || data || []).map(formatBookingFromApi));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [keycloak.authenticated, profileView]);

  // Fetch conversations when viewing messages
  useEffect(() => {
    if (keycloak.authenticated && profileView === 'messages') {
      setMessagesLoading(true);
      messageApi.getConversations()
        .then(data => {
          setConversations(data || []);
        })
        .catch(console.error)
        .finally(() => setMessagesLoading(false));
    }
  }, [keycloak.authenticated, profileView]);

  // Fetch unread count periodically when authenticated
  // Wait for user to be set first (ensures user exists in DB)
  useEffect(() => {
    if (!keycloak.authenticated || !user) return;

    const fetchUnreadCount = () => {
      messageApi.getUnreadCount()
        .then(data => setUnreadCount(data?.count || 0))
        .catch(console.error);
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [keycloak.authenticated, user]);

  // Fetch pending received bookings count periodically
  // Wait for user to be set first (ensures user exists in DB)
  useEffect(() => {
    if (!keycloak.authenticated || !user) return;

    const fetchPendingReceived = () => {
      bookingApi.getReceived()
        .then(data => {
          const bookings = data.content || data || [];
          const pendingCount = bookings.filter(b => b.status === 'PENDING').length;
          setPendingReceivedCount(pendingCount);
        })
        .catch(console.error);
    };

    fetchPendingReceived();
    const interval = setInterval(fetchPendingReceived, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [keycloak.authenticated, user]);

  // Fetch my listings
  // Wait for user to be set first (ensures user exists in DB)
  useEffect(() => {
    if (keycloak.authenticated && user && activeTab === 'my-listings') {
      setLoading(true);
      Promise.all([chargerApi.getMy(), spaceApi.getMy()])
        .then(([chargersData, spacesData]) => {
          setMyListings({
            chargers: (chargersData.content || chargersData || []).map(formatChargerFromApi),
            spaces: (spacesData.content || spacesData || []).map(formatSpaceFromApi)
          });
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [keycloak.authenticated, user, activeTab]);

  // Auto-load all chargers when switching to Find Chargers tab (no location filter initially)
  useEffect(() => {
    if (activeTab === 'find' && chargers.length === 0) {
      setLoading(true);
      // Load all chargers without location filter (backend returns all active chargers)
      const params = { page: 0, size: 50 };
      discoveryApi.chargers(params)
        .then(data => {
          setChargers((data.content || data || []).map(formatChargerFromApi));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  // Auto-load all spaces when switching to Find Spaces tab (no location filter initially)
  useEffect(() => {
    if (activeTab === 'spaces' && spaces.length === 0) {
      setLoading(true);
      // Load all spaces without location filter
      const params = { page: 0, size: 50 };
      discoveryApi.spaces(params)
        .then(data => {
          setSpaces((data.content || data || []).map(formatSpaceFromApi));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Detect user location using browser geolocation
  const detectLocation = (type) => {
    setDetectingLocation(true);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserCoords(coords);

          // Reverse geocode (simplified - just show coords for now)
          const locationStr = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;

          if (type === 'charger') {
            setChargerLocation('Bangalore'); // Default city
            setChargerLocationDetected(true);
            // Fetch chargers near location
            searchChargers(coords);
          } else {
            setSpaceLocation('Bangalore');
            setSpaceLocationDetected(true);
            // Fetch spaces near location
            searchSpaces(coords);
          }
          setDetectingLocation(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          // Fallback to Bangalore center
          const defaultCoords = { lat: 12.9716, lng: 77.5946 };
          setUserCoords(defaultCoords);
          if (type === 'charger') {
            setChargerLocation('Bangalore (Default)');
            setChargerLocationDetected(true);
            searchChargers(defaultCoords);
          } else {
            setSpaceLocation('Bangalore (Default)');
            setSpaceLocationDetected(true);
            searchSpaces(defaultCoords);
          }
          setDetectingLocation(false);
        },
        { timeout: 10000 }
      );
    } else {
      // Fallback if geolocation not supported
      const defaultCoords = { lat: 12.9716, lng: 77.5946 };
      setUserCoords(defaultCoords);
      if (type === 'charger') {
        setChargerLocation('Bangalore (Default)');
        setChargerLocationDetected(true);
        searchChargers(defaultCoords);
      } else {
        setSpaceLocation('Bangalore (Default)');
        setSpaceLocationDetected(true);
        searchSpaces(defaultCoords);
      }
      setDetectingLocation(false);
    }
  };

  // Search chargers API call
  const searchChargers = useCallback(async (coords) => {
    setLoading(true);
    try {
      const params = {
        lat: coords?.lat || 12.9716,
        lng: coords?.lng || 77.5946,
        radius: 50,
        page: 0,
        size: 20
      };
      const data = await discoveryApi.chargers(params);
      setChargers((data.content || data || []).map(formatChargerFromApi));
    } catch (err) {
      console.error('Error fetching chargers:', err);
      setError('Failed to load chargers');
    } finally {
      setLoading(false);
    }
  }, []);

  // Search spaces API call
  const searchSpaces = useCallback(async (coords) => {
    setLoading(true);
    try {
      const params = {
        lat: coords?.lat || 12.9716,
        lng: coords?.lng || 77.5946,
        radius: 50,
        page: 0,
        size: 20
      };
      const data = await discoveryApi.spaces(params);
      setSpaces((data.content || data || []).map(formatSpaceFromApi));
    } catch (err) {
      console.error('Error fetching spaces:', err);
      setError('Failed to load spaces');
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle search button click
  const handleChargerSearch = () => {
    if (chargerLocation) {
      searchChargers(userCoords);
    }
  };

  const handleSpaceSearch = () => {
    if (spaceLocation) {
      searchSpaces(userCoords);
    }
  };

  // Login/Logout handlers
  const handleLogin = () => keycloak.login();
  const handleLogout = () => keycloak.logout();
  const handleRegister = () => keycloak.register();

  // Booking handlers
  const handleBookCharger = (charger) => {
    if (!keycloak.authenticated) {
      handleLogin();
      return;
    }
    setSelectedBookingItem(charger);
    setBookingType('charger');
    setShowBookingModal(true);
  };

  const handleBookSpace = (space) => {
    if (!keycloak.authenticated) {
      handleLogin();
      return;
    }
    setSelectedBookingItem(space);
    setBookingType('space');
    setShowBookingModal(true);
  };

  const handleBookingSuccess = () => {
    // Update booked IDs to reflect the new booking
    if (bookingType === 'charger' && selectedBookingItem?.id) {
      setBookedChargerIds(prev => new Set([...prev, selectedBookingItem.id]));
    } else if (bookingType === 'space' && selectedBookingItem?.id) {
      setBookedSpaceIds(prev => new Set([...prev, selectedBookingItem.id]));
    }
    setShowBookingModal(false);
    setSelectedBookingItem(null);
    setBookingType(null);
    alert('Booking created successfully! Check "My Bookings" for details.');
  };

  // Handle enquire/message button click
  const handleEnquire = (item, type) => {
    if (!keycloak.authenticated) {
      keycloak.login();
      return;
    }

    // Get owner info from the raw item data
    const ownerId = item.raw?.ownerId;
    if (!ownerId) {
      alert('Cannot start conversation: owner information not available');
      return;
    }

    // Set up chat with recipient and listing info
    setChatRecipient({ id: ownerId, name: item.raw?.ownerName || 'Owner' });
    setChatListing({
      id: item.id,
      title: item.name || item.title,
      type: type === 'charger' ? 'CHARGER' : 'SPACE'
    });
    setSelectedConversation(null); // New conversation
    setShowChatModal(true);
  };

  // Handle profile menu item click
  const handleProfileMenuClick = (view) => {
    if (view === 'logout') {
      handleLogout();
      return;
    }
    setProfileView(view);
    setShowProfileMenu(false);
  };

  // Callback for form submissions
  const onChargerCreated = () => {
    setShowAddModal(false);
    setAddType(null);
    if (activeTab === 'my-listings') {
      chargerApi.getMy().then(data => {
        setMyListings(prev => ({
          ...prev,
          chargers: (data.content || data || []).map(formatChargerFromApi)
        }));
      });
    }
  };

  const onSpaceCreated = () => {
    setShowAddModal(false);
    setAddType(null);
    if (activeTab === 'my-listings') {
      spaceApi.getMy().then(data => {
        setMyListings(prev => ({
          ...prev,
          spaces: (data.content || data || []).map(formatSpaceFromApi)
        }));
      });
    }
  };

  // Back from profile view
  const handleBackFromProfile = () => {
    setProfileView(null);
  };

  // Tab configuration
  const tabs = [
    { id: 'find', label: 'Find Chargers', icon: <Icons.Zap /> },
    { id: 'spaces', label: 'Find Spaces', icon: <Icons.Land /> },
    { id: 'my-listings', label: 'My Listings', icon: <Icons.Station /> },
  ];

  // Profile menu items
  const profileMenuItems = [
    { id: 'bookings', label: 'My Bookings', icon: <Icons.Booking />, description: 'View your charging history' },
    { id: 'messages', label: 'Messages', icon: <Icons.Messages />, description: 'Chat with owners & customers' },
    { id: 'favourites', label: 'My Favourites', icon: <Icons.Heart />, description: 'Saved chargers & spaces' },
    { id: 'earnings', label: 'Received Bookings', icon: <Icons.Wallet />, description: 'Bookings on your listings' },
    { id: 'divider', type: 'divider' },
    { id: 'settings', label: 'Settings', icon: <Icons.Settings /> },
    { id: 'logout', label: 'Logout', icon: <Icons.Logout />, danger: true },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setProfileView(null); setActiveTab('find'); }}>
            <span className="text-2xl">⚡</span>
            <span className="text-xl font-bold text-gray-800">WayRest</span>
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            {keycloak.authenticated ? (
              <>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-full hover:bg-green-700 transition font-medium"
                >
                  <Icons.Plus /> List
                </button>

                {/* Profile Dropdown */}
                <div className="relative" ref={profileMenuRef}>
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition ${showProfileMenu ? 'bg-green-100 ring-2 ring-green-500' : 'bg-gray-200 hover:bg-gray-300'
                      }`}
                  >
                    <Icons.User />
                    {/* Notification dot */}
                    {(unreadCount > 0 || pendingReceivedCount > 0) && (
                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
                    )}
                  </button>

                  {/* Dropdown Menu */}
                  {showProfileMenu && (
                    <div className="absolute right-0 top-12 w-64 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50 animate-fadeIn">
                      {/* User Info Header */}
                      <div className="px-4 py-3 bg-gradient-to-r from-green-50 to-green-100 border-b border-gray-100">
                        <p className="font-semibold text-gray-800">
                          {user?.name || keycloak.tokenParsed?.name || keycloak.tokenParsed?.preferred_username || 'User'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {user?.email || keycloak.tokenParsed?.email || ''}
                        </p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-2">
                        {profileMenuItems.map((item) => {
                          if (item.type === 'divider') {
                            return <div key={item.id} className="border-t border-gray-100 my-2" />;
                          }
                          return (
                            <button
                              key={item.id}
                              onClick={() => handleProfileMenuClick(item.id)}
                              className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-gray-50 transition text-left ${item.danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700'
                                }`}
                            >
                              <span className="w-6">{item.icon}</span>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium">{item.label}</p>
                                  {item.id === 'messages' && unreadCount > 0 && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium bg-green-600 text-white rounded-full">
                                      {unreadCount}
                                    </span>
                                  )}
                                  {item.id === 'earnings' && pendingReceivedCount > 0 && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium bg-orange-500 text-white rounded-full">
                                      {pendingReceivedCount}
                                    </span>
                                  )}
                                </div>
                                {item.description && (
                                  <p className="text-xs text-gray-400">{item.description}</p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLogin}
                  className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition"
                >
                  Login
                </button>
                <button
                  onClick={handleRegister}
                  className="px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Navigation Tabs - Hidden when in profile view */}
      {!profileView && (
        <nav className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition border-b-2 ${activeTab === tab.id
                    ? 'border-green-600 text-green-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>
          </div>
        </nav>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">

        {/* ==================== PROFILE VIEWS ==================== */}
        {profileView === 'bookings' && (
          <ProfileViewWrapper title="My Bookings" onBack={handleBackFromProfile}>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading bookings...</div>
            ) : bookings.length > 0 ? (
              <div className="grid gap-4">
                {bookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancel={(id) => setBookings(prev => prev.map(b =>
                      b.id === id ? { ...b, status: 'CANCELLED' } : b
                    ))}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="📅"
                title="No bookings yet"
                description="Your charging bookings will appear here"
              />
            )}
          </ProfileViewWrapper>
        )}

        {profileView === 'messages' && (
          <ProfileViewWrapper title="Messages" onBack={handleBackFromProfile}>
            {messagesLoading ? (
              <div className="text-center py-8 text-gray-500">Loading conversations...</div>
            ) : conversations.length > 0 ? (
              <div className="grid gap-3">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setSelectedConversation(conv);
                      setShowChatModal(true);
                    }}
                    className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition cursor-pointer border border-gray-100"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-xl">
                        👤
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-800 truncate">{conv.otherParticipantName}</h3>
                          {conv.unreadCount > 0 && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-green-600 text-white rounded-full">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate">
                          {conv.listingType === 'CHARGER' ? '⚡' : '🏗️'} {conv.listingTitle}
                        </p>
                        {conv.lastMessage && (
                          <p className="text-sm text-gray-400 truncate mt-1">{conv.lastMessage}</p>
                        )}
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        {conv.lastMessageAt && new Date(conv.lastMessageAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="💬"
                title="No messages yet"
                description="Start a conversation by clicking 'Enquire' on any listing"
              />
            )}
          </ProfileViewWrapper>
        )}

        {profileView === 'favourites' && (
          <ProfileViewWrapper title="My Favourites" onBack={handleBackFromProfile}>
            <div className="bg-white rounded-xl p-8 text-center">
              <p className="text-5xl mb-4">❤️</p>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Favourites Coming Soon</h3>
              <p className="text-gray-500">Save your favourite chargers and spaces for quick access.</p>
            </div>
          </ProfileViewWrapper>
        )}

        {profileView === 'settings' && (
          <ProfileViewWrapper title="Settings" onBack={handleBackFromProfile}>
            <div className="bg-white rounded-xl p-8 text-center">
              <p className="text-5xl mb-4">⚙️</p>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Settings Coming Soon</h3>
              <p className="text-gray-500">Account preferences and notifications will be available here.</p>
            </div>
          </ProfileViewWrapper>
        )}

        {profileView === 'earnings' && (
          <ReceivedBookingsView onBack={handleBackFromProfile} />
        )}

        {/* ==================== FIND CHARGERS TAB ==================== */}
        {!profileView && activeTab === 'find' && (
          <div>
            {/* Location Search Bar with Google Places Autocomplete */}
            <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-3 text-gray-400"><Icons.Location /></span>
                  <input
                    id="charger-location-input"
                    type="text"
                    value={chargerLocation}
                    onChange={(e) => { setChargerLocation(e.target.value); setChargerLocationDetected(false); }}
                    placeholder="Search by city or area (e.g., Koramangala, Bangalore)..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => detectLocation('charger')}
                  disabled={detectingLocation}
                  className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition"
                >
                  <Icons.Crosshair />
                  {detectingLocation ? 'Detecting...' : 'Use My Location'}
                </button>
                <button
                  onClick={handleChargerSearch}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition"
                >
                  Search Nearby
                </button>
              </div>
              {chargerLocationDetected && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                  ✓ Location detected: {chargerLocation}
                </p>
              )}
            </div>

            {/* Filters Row */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-2">
                <FilterPill label="All Types" active />
                <FilterPill label="DC Fast" />
                <FilterPill label="AC" />
                <FilterPill label="Free Only" />
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-500">
                  {loading ? 'Loading...' : `${chargers.length} chargers available`}
                </span>
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow' : ''}`}
                  >
                    <Icons.List />
                  </button>
                  <button
                    onClick={() => setViewMode('map')}
                    className={`p-2 rounded ${viewMode === 'map' ? 'bg-white shadow' : ''}`}
                  >
                    <Icons.Map />
                  </button>
                </div>
              </div>
            </div>

            {/* Map + List View */}
            <div className="flex gap-6">
              {/* List */}
              <div className={`${viewMode === 'map' ? 'w-1/2' : 'w-full'}`}>
                {loading ? (
                  <div className="text-center py-8 text-gray-500">Loading chargers...</div>
                ) : chargers.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center">
                    <p className="text-5xl mb-4">⚡</p>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">No Chargers Listed Yet</h3>
                    <p className="text-gray-500 mb-6">Be the first to list your charger in your area!</p>
                    {keycloak.authenticated && (
                      <button
                        onClick={() => { setAddType('charger'); setShowAddModal(true); }}
                        className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                      >
                        List Your Charger
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {chargers.map((charger) => (
                      <ChargerCard
                        key={charger.id}
                        charger={charger}
                        onBook={handleBookCharger}
                        onViewDetails={(c) => setViewingCharger(c)}
                        onEnquire={(c) => handleEnquire(c, 'charger')}
                        currentUserId={user?.id}
                        bookedChargerIds={bookedChargerIds}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Google Map */}
              {viewMode === 'map' && (
                <div className="w-1/2 sticky top-32">
                  <GoogleMapView
                    markers={chargers.map(c => ({
                      id: c.id,
                      lat: parseFloat(c.lat) || 12.9716,
                      lng: parseFloat(c.lng) || 77.5946,
                      title: c.name,
                      type: 'charger',
                      available: c.available
                    }))}
                    center={userCoords || { lat: 12.9716, lng: 77.5946 }}
                    onMarkerClick={(marker) => {
                      const charger = chargers.find(c => c.id === marker.id);
                      if (charger) handleBookCharger(charger);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== FIND SPACES TAB ==================== */}
        {!profileView && activeTab === 'spaces' && (
          <div>
            {/* Location Search Bar */}
            <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-3 text-gray-400"><Icons.Location /></span>
                  <input
                    id="space-location-input"
                    type="text"
                    value={spaceLocation}
                    onChange={(e) => { setSpaceLocation(e.target.value); setSpaceLocationDetected(false); }}
                    placeholder="Search by city or area (e.g., Whitefield, Bangalore)..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => detectLocation('space')}
                  disabled={detectingLocation}
                  className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition"
                >
                  <Icons.Crosshair />
                  {detectingLocation ? 'Detecting...' : 'Use My Location'}
                </button>
                <button
                  onClick={handleSpaceSearch}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition"
                >
                  Search Nearby
                </button>
              </div>
              {spaceLocationDetected && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                  ✓ Location detected: {spaceLocation}
                </p>
              )}
            </div>

            {/* Filters */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-2">
                <FilterPill label="All" active />
                <FilterPill label="For Rent" />
                <FilterPill label="Partnership" />
                <FilterPill label="Power Ready" />
              </div>
              <span className="text-sm text-gray-500">
                {loading ? 'Loading...' : `${spaces.length} spaces available`}
              </span>
            </div>

            {/* Space Cards */}
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading spaces...</div>
            ) : spaces.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center">
                <p className="text-5xl mb-4">🏗️</p>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">No Spaces Listed Yet</h3>
                <p className="text-gray-500 mb-6">Be the first to list your space for EV charging setup!</p>
                {keycloak.authenticated && (
                  <button
                    onClick={() => { setAddType('space'); setShowAddModal(true); }}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                  >
                    List Your Space
                  </button>
                )}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {spaces.map((space) => (
                  <SpaceCard key={space.id} space={space} onBook={handleBookSpace} onViewDetails={(s) => setViewingSpace(s)} onEnquire={(s) => handleEnquire(s, 'space')} currentUserId={user?.id} bookedSpaceIds={bookedSpaceIds} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== MY LISTINGS TAB ==================== */}
        {!profileView && activeTab === 'my-listings' && (
          <div>
            {!keycloak.authenticated ? (
              <div className="bg-white rounded-xl p-12 text-center">
                <p className="text-4xl mb-4">🔐</p>
                <h3 className="text-lg font-medium text-gray-800 mb-2">Login Required</h3>
                <p className="text-gray-500 mb-6">Please login to view and manage your listings</p>
                <button
                  onClick={handleLogin}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Login to Continue
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold">Your Listings</h2>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    <Icons.Plus /> Add New
                  </button>
                </div>

                {loading ? (
                  <div className="text-center py-8 text-gray-500">Loading your listings...</div>
                ) : myListings.chargers.length === 0 && myListings.spaces.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center border-2 border-dashed border-gray-200">
                    <p className="text-4xl mb-4">📋</p>
                    <h3 className="text-lg font-medium text-gray-800 mb-2">No listings yet</h3>
                    <p className="text-gray-500 mb-6">Start by adding a charging point or listing your space</p>
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      <span className="flex items-center gap-2"><Icons.Plus /> Create Your First Listing</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* My Chargers */}
                    {myListings.chargers.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-3">My Chargers</h3>
                        <div className="grid gap-4">
                          {myListings.chargers.map((charger) => (
                            <ChargerCard
                              key={charger.id}
                              charger={charger}
                              isOwner={true}
                              onEdit={(c) => setEditingCharger(c.raw || c)}
                              onDelete={(id) => setMyListings(prev => ({
                                ...prev,
                                chargers: prev.chargers.filter(c => c.id !== id)
                              }))}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* My Spaces */}
                    {myListings.spaces.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-3">My Spaces</h3>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {myListings.spaces.map((space) => (
                            <SpaceCard
                              key={space.id}
                              space={space}
                              isOwner={true}
                              onEdit={(s) => setEditingSpace(s.raw || s)}
                              onDelete={(id) => setMyListings(prev => ({
                                ...prev,
                                spaces: prev.spaces.filter(s => s.id !== id)
                              }))}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <Modal onClose={() => { setShowAddModal(false); setAddType(null); }}>
          {!keycloak.authenticated ? (
            <div className="text-center py-8">
              <p className="text-4xl mb-4">🔐</p>
              <h3 className="text-lg font-medium text-gray-800 mb-2">Login Required</h3>
              <p className="text-gray-500 mb-6">Please login to create listings</p>
              <button
                onClick={() => { setShowAddModal(false); handleLogin(); }}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Login to Continue
              </button>
            </div>
          ) : !addType ? (
            <div>
              <h2 className="text-xl font-semibold mb-6">What do you want to list?</h2>
              <div className="grid grid-cols-2 gap-4">
                <OptionCard
                  icon="🔌"
                  title="Charging Point"
                  description="List your home charger or station for others to use"
                  onClick={() => setAddType('charger')}
                />
                <OptionCard
                  icon="🏗️"
                  title="Space"
                  description="Rent out land or partner for EV station setup"
                  onClick={() => setAddType('space')}
                />
              </div>
            </div>
          ) : addType === 'charger' ? (
            <AddChargerForm
              onBack={() => setAddType(null)}
              onClose={() => { setShowAddModal(false); setAddType(null); }}
              onSuccess={onChargerCreated}
            />
          ) : (
            <AddSpaceForm
              onBack={() => setAddType(null)}
              onClose={() => { setShowAddModal(false); setAddType(null); }}
              onSuccess={onSpaceCreated}
            />
          )}
        </Modal>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedBookingItem && (
        <BookingModal
          item={selectedBookingItem}
          type={bookingType}
          onClose={() => {
            setShowBookingModal(false);
            setSelectedBookingItem(null);
            setBookingType(null);
          }}
          onSuccess={handleBookingSuccess}
        />
      )}

      {/* Edit Charger Modal */}
      {editingCharger && (
        <Modal onClose={() => setEditingCharger(null)}>
          <EditChargerForm
            charger={editingCharger}
            onClose={() => setEditingCharger(null)}
            onSuccess={() => {
              setEditingCharger(null);
              // Refresh listings
              chargerApi.getMy().then(data => {
                setMyListings(prev => ({
                  ...prev,
                  chargers: (data.content || data || []).map(formatChargerFromApi)
                }));
              });
            }}
          />
        </Modal>
      )}

      {/* Edit Space Modal */}
      {editingSpace && (
        <Modal onClose={() => setEditingSpace(null)}>
          <EditSpaceForm
            space={editingSpace}
            onClose={() => setEditingSpace(null)}
            onSuccess={() => {
              setEditingSpace(null);
              // Refresh listings
              spaceApi.getMy().then(data => {
                setMyListings(prev => ({
                  ...prev,
                  spaces: (data.content || data || []).map(formatSpaceFromApi)
                }));
              });
            }}
          />
        </Modal>
      )}

      {/* Charger Details Modal */}
      {viewingCharger && (
        <Modal onClose={() => setViewingCharger(null)}>
          <ChargerDetailsModal
            charger={viewingCharger}
            onClose={() => setViewingCharger(null)}
            onBook={(c) => {
              setViewingCharger(null);
              handleBookCharger(c);
            }}
            currentUserId={user?.id}
            bookedChargerIds={bookedChargerIds}
          />
        </Modal>
      )}

      {/* Space Details Modal */}
      {viewingSpace && (
        <Modal onClose={() => setViewingSpace(null)}>
          <SpaceDetailsModal
            space={viewingSpace}
            onClose={() => setViewingSpace(null)}
            onBook={(s) => {
              setViewingSpace(null);
              handleBookSpace(s);
            }}
            currentUserId={user?.id}
            bookedSpaceIds={bookedSpaceIds}
          />
        </Modal>
      )}

      {/* Chat Modal */}
      {showChatModal && (
        <ChatModal
          conversation={selectedConversation}
          recipient={chatRecipient}
          listing={chatListing}
          onClose={() => {
            setShowChatModal(false);
            setSelectedConversation(null);
            setChatRecipient(null);
            setChatListing(null);
            // Refresh conversations if we're on the messages view
            if (profileView === 'messages') {
              messageApi.getConversations()
                .then(data => setConversations(data || []))
                .catch(console.error);
            }
          }}
          onMessageSent={() => {
            // Refresh unread count
            messageApi.getUnreadCount()
              .then(data => setUnreadCount(data?.count || 0))
              .catch(console.error);
          }}
        />
      )}

      {/* Add CSS Animation */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}

// ==================== NEW COMPONENTS ====================

function ProfileViewWrapper({ title, onBack, children }) {
  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 font-medium"
      >
        <Icons.Back /> Back
      </button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{title}</h2>
      {children}
    </div>
  );
}

function ReceivedBookingsView({ onBack }) {
  const [receivedBookings, setReceivedBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchBookings = () => {
    setLoading(true);
    bookingApi.getReceived()
      .then(data => {
        setReceivedBookings(data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleConfirm = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      await bookingApi.confirm(bookingId);
      fetchBookings(); // Refresh list after action
    } catch (err) {
      alert('Failed to confirm booking: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (bookingId) => {
    if (!confirm('Are you sure you want to reject this booking?')) return;
    setActionLoading(bookingId);
    try {
      await bookingApi.reject(bookingId);
      fetchBookings(); // Refresh list after action
    } catch (err) {
      alert('Failed to reject booking: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleOwnerCancel = async (bookingId) => {
    if (!confirm('Are you sure you want to cancel this confirmed booking?')) return;
    setActionLoading(bookingId);
    try {
      await bookingApi.ownerCancel(bookingId);
      fetchBookings(); // Refresh list after action
    } catch (err) {
      alert('Failed to cancel booking: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const formatBooking = (booking) => ({
    id: booking.id,
    itemName: booking.chargerTitle || booking.spaceTitle || 'Unknown',
    type: booking.bookingType,
    customerName: 'Customer', // We could add user info to the response
    date: new Date(booking.startTime).toLocaleDateString(),
    time: new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: booking.status,
    amount: `₹${booking.totalAmount?.toFixed(0) || 0}`
  });

  return (
    <ProfileViewWrapper title="Received Bookings" onBack={onBack}>
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading received bookings...</div>
      ) : receivedBookings.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center">
          <p className="text-5xl mb-4">📥</p>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">No Bookings Yet</h3>
          <p className="text-gray-500">Bookings on your chargers and spaces will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {receivedBookings.map((booking) => {
            const formatted = formatBooking(booking);
            const isPending = formatted.status === 'PENDING';
            const isLoading = actionLoading === formatted.id;
            return (
              <div key={formatted.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${
                      formatted.type === 'CHARGER' ? 'bg-yellow-100' : 'bg-blue-100'
                    }`}>
                      {formatted.type === 'CHARGER' ? '⚡' : '🏗️'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">{formatted.itemName}</h3>
                      <p className="text-sm text-gray-500">{formatted.date} at {formatted.time}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm px-2 py-1 rounded-full ${
                      formatted.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                      formatted.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      formatted.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {formatted.status}
                    </span>
                    <p className="text-lg font-semibold text-green-600 mt-1">{formatted.amount}</p>
                  </div>
                </div>
                {/* Action buttons for PENDING bookings */}
                {isPending && (
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => handleConfirm(formatted.id)}
                      disabled={isLoading}
                      className="flex-1 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition disabled:opacity-50"
                    >
                      {isLoading ? 'Processing...' : 'Confirm'}
                    </button>
                    <button
                      onClick={() => handleReject(formatted.id)}
                      disabled={isLoading}
                      className="flex-1 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
                    >
                      {isLoading ? 'Processing...' : 'Reject'}
                    </button>
                  </div>
                )}
                {/* Cancel button for CONFIRMED bookings */}
                {formatted.status === 'CONFIRMED' && (
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => handleOwnerCancel(formatted.id)}
                      disabled={isLoading}
                      className="flex-1 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
                    >
                      {isLoading ? 'Processing...' : 'Cancel Booking'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ProfileViewWrapper>
  );
}

function BookingCard({ booking, onCancel }) {
  const [cancelling, setCancelling] = useState(false);
  const isUpcoming = booking.status === 'Upcoming';
  const isPending = booking.status === 'PENDING';
  const isConfirmed = booking.status === 'CONFIRMED' || isUpcoming;

  // Check if booking was created within last 5 minutes (for cancellation)
  const createdAt = booking.raw?.createdAt ? new Date(booking.raw.createdAt) : null;
  const now = new Date();
  const minutesSinceCreation = createdAt ? (now - createdAt) / (1000 * 60) : Infinity;
  const withinCancellationWindow = minutesSinceCreation <= 5;

  // Can cancel if: PENDING (anytime) OR CONFIRMED (within 5 mins of booking)
  const canCancel = isPending || (isConfirmed && withinCancellationWindow);

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(true);
    try {
      await bookingApi.cancel(booking.id);
      if (onCancel) onCancel(booking.id);
    } catch (err) {
      alert('Failed to cancel booking: ' + err.message);
    } finally {
      setCancelling(false);
    }
  };

  const getStatusStyle = () => {
    if (isUpcoming) return 'bg-green-100 text-green-700';
    if (isPending) return 'bg-yellow-100 text-yellow-700';
    if (booking.status === 'CANCELLED') return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-600';
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${canCancel ? 'bg-green-100' : 'bg-gray-100'}`}>
            ⚡
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">{booking.chargerName}</h3>
            <p className="text-sm text-gray-500">{booking.date} • {booking.time} • {booking.duration}</p>
          </div>
        </div>
        <div className="text-right">
          <span className={`text-sm px-2 py-1 rounded-full ${getStatusStyle()}`}>
            {booking.status}
          </span>
          <p className="text-lg font-semibold text-gray-800 mt-1">{booking.amount}</p>
        </div>
      </div>
      {canCancel && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          {isConfirmed && withinCancellationWindow && (
            <p className="text-xs text-orange-600 mb-2">
              ⏱️ Free cancellation available for {Math.ceil(5 - minutesSinceCreation)} more minute(s)
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="flex-1 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Booking'}
            </button>
            <button className="flex-1 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition">
              Get Directions
            </button>
          </div>
        </div>
      )}
      {isConfirmed && !withinCancellationWindow && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-2">
            Cancellation window expired. Contact support for assistance.
          </p>
          <button className="w-full py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition">
            Get Directions
          </button>
        </div>
      )}
    </div>
  );
}

function InquiryCard({ inquiry }) {
  const isPending = inquiry.status === 'Pending';
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-lg">
            🏗️
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">{inquiry.spaceName}</h3>
            <p className="text-sm text-gray-500">Sent on {inquiry.date}</p>
          </div>
        </div>
        <span className={`text-sm px-2 py-1 rounded-full ${isPending
          ? 'bg-yellow-100 text-yellow-700'
          : 'bg-green-100 text-green-700'
          }`}>
          {inquiry.status}
        </span>
      </div>
      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">"{inquiry.message}"</p>
    </div>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="bg-white rounded-xl p-12 text-center">
      <p className="text-5xl mb-4">{icon}</p>
      <h3 className="text-xl font-semibold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-500">{description}</p>
    </div>
  );
}

// ==================== EXISTING COMPONENTS ====================

function FilterPill({ label, active }) {
  return (
    <button
      className={`px-4 py-2 rounded-full text-sm font-medium transition ${active
        ? 'bg-green-600 text-white'
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }`}
    >
      {label}
    </button>
  );
}

function ChargerCard({ charger, onBook, onEdit, onDelete, onViewDetails, onEnquire, isOwner = false, currentUserId, bookedChargerIds = new Set() }) {
  const [deleting, setDeleting] = useState(false);

  // Check if current user owns this charger
  const isMyListing = currentUserId && charger.raw?.ownerId === currentUserId;
  // Check if current user has already booked this charger
  const isAlreadyBooked = bookedChargerIds.has(charger.id);
  // Check if this charger has a confirmed booking by anyone (unavailable for new bookings)
  const hasConfirmedBooking = charger.raw?.hasConfirmedBooking === true;

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this charger?')) return;
    setDeleting(true);
    try {
      await chargerApi.delete(charger.id);
      if (onDelete) onDelete(charger.id);
    } catch (err) {
      alert('Failed to delete charger: ' + err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition cursor-pointer border border-gray-100">
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${charger.available ? 'bg-green-100' : 'bg-gray-100'
          }`}>
          ⚡
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-gray-800">{charger.name}</h3>
            {isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                Your Listing
              </span>
            )}
            {isAlreadyBooked && !isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                Already Booked
              </span>
            )}
            {hasConfirmedBooking && !isMyListing && !isAlreadyBooked && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                Booked
              </span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full ${charger.available && !hasConfirmedBooking
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
              }`}>
              {charger.available && !hasConfirmedBooking ? 'Available' : 'Busy'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
            <span>{charger.type}</span>
            <span>•</span>
            <span>{charger.power}</span>
            <span>•</span>
            <span className="flex items-center gap-1">📍 {charger.raw?.city || 'Unknown'} ({charger.distance})</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold text-green-600">{charger.price}</p>
          <p className="text-sm text-gray-400">⭐ {charger.rating}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
        {isOwner ? (
          <>
            <button
              onClick={() => onEdit && onEdit(charger)}
              className="flex-1 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onViewDetails && onViewDetails(charger)}
              className="flex-1 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition"
            >
              View Details
            </button>
            {!isMyListing && onEnquire && (
              <button
                onClick={() => onEnquire(charger)}
                className="flex-1 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
              >
                💬 Enquire
              </button>
            )}
            {charger.available && onBook && !isMyListing && !isAlreadyBooked && !hasConfirmedBooking && (
              <button
                onClick={() => onBook(charger)}
                className="flex-1 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition"
              >
                Book Now
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SpaceCard({ space, onBook, onEdit, onDelete, onViewDetails, onEnquire, isOwner = false, currentUserId, bookedSpaceIds = new Set() }) {
  const [deleting, setDeleting] = useState(false);

  // Check if current user owns this space
  const isMyListing = currentUserId && space.raw?.ownerId === currentUserId;
  // Check if current user has already booked this space
  const isAlreadyBooked = bookedSpaceIds.has(space.id);
  // Check if this space has a confirmed booking by anyone (unavailable for new bookings)
  const hasConfirmedBooking = space.raw?.hasConfirmedBooking === true;

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this space?')) return;
    setDeleting(true);
    try {
      await spaceApi.delete(space.id);
      if (onDelete) onDelete(space.id);
    } catch (err) {
      alert('Failed to delete space: ' + err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer border border-gray-100">
      <div className="h-32 bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center text-4xl">
        🏗️
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-gray-800">{space.title}</h3>
          {isMyListing && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              Your Listing
            </span>
          )}
          {isAlreadyBooked && !isMyListing && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
              Already Booked
            </span>
          )}
          {hasConfirmedBooking && !isMyListing && !isAlreadyBooked && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
              Booked
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
          📍 {space.raw?.city || space.location || 'Unknown'} ({space.distance}) • {space.area}
        </p>
        <div className="flex items-center justify-between mt-3">
          <span className={`text-sm px-2 py-1 rounded ${space.type === 'Rent' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
            }`}>
            {space.type}
          </span>
          <span className="font-semibold text-green-600">{space.price}</span>
        </div>
        <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
          <span>⚡ {space.power}</span>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 mt-4">
          {isOwner ? (
            <>
              <button
                onClick={() => onEdit && onEdit(space)}
                className="flex-1 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onViewDetails && onViewDetails(space)}
                className="flex-1 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                View Details
              </button>
              {!isMyListing && onEnquire && (
                <button
                  onClick={() => onEnquire(space)}
                  className="flex-1 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                >
                  💬 Enquire
                </button>
              )}
              {onBook && !isMyListing && !isAlreadyBooked && !hasConfirmedBooking && (
                <button
                  onClick={() => onBook(space)}
                  className="flex-1 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition"
                >
                  Book Now
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="float-right text-gray-400 hover:text-gray-600 text-xl">
          ✕
        </button>
        <div className="clear-both">
          {children}
        </div>
      </div>
    </div>
  );
}

function OptionCard({ icon, title, description, onClick }) {
  return (
    <button
      onClick={onClick}
      className="p-6 border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition text-left"
    >
      <span className="text-3xl">{icon}</span>
      <h3 className="font-semibold mt-3">{title}</h3>
      <p className="text-sm text-gray-500 mt-1">{description}</p>
    </button>
  );
}

function AddChargerForm({ onBack, onClose, onSuccess }) {
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    chargerType: 'HOME',
    connectorType: 'TYPE_2',
    powerKw: 7.4,
    pricePerUnit: 0,
    priceUnit: 'kWh',
    isFree: false,
    address: '',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: ''
  });

  const detectLocation = () => {
    setDetectingLoc(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setFormData(prev => ({ ...prev, address: 'Location detected' }));
          setDetectingLoc(false);
        },
        () => {
          setDetectingLoc(false);
        }
      );
    } else {
      setDetectingLoc(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const data = {
        ...formData,
        latitude: coords.lat,
        longitude: coords.lng
      };
      await chargerApi.create(data);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create charger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        ← Back
      </button>
      <h2 className="text-xl font-semibold mb-6">List Charging Point</h2>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
      )}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Station Name</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            placeholder="e.g., Home Charger - HSR"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            rows="2"
            placeholder="Describe your charging point..."
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Charger Type</label>
            <select
              value={formData.chargerType}
              onChange={(e) => setFormData(prev => ({ ...prev, chargerType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="HOME">Home</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Connector Type</label>
            <select
              value={formData.connectorType}
              onChange={(e) => setFormData(prev => ({ ...prev, connectorType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="TYPE_2">Type 2</option>
              <option value="CCS2">CCS2</option>
              <option value="CHADEMO">CHAdeMO</option>
              <option value="WALL_SOCKET">Wall Socket</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Power Output (kW)</label>
            <select
              value={formData.powerKw}
              onChange={(e) => setFormData(prev => ({ ...prev, powerKw: parseFloat(e.target.value) }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="3.3">3.3 kW</option>
              <option value="7.4">7.4 kW</option>
              <option value="22">22 kW</option>
              <option value="50">50 kW</option>
              <option value="60">60+ kW</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price per kWh (₹)</label>
            <input
              type="number"
              value={formData.pricePerUnit}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                pricePerUnit: parseFloat(e.target.value) || 0,
                isFree: parseFloat(e.target.value) === 0
              }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="0 for free"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Enter address"
            />
            <button
              onClick={detectLocation}
              disabled={detectingLoc}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
            >
              {detectingLoc ? '...' : '📍'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <input
              type="text"
              value={formData.pincode}
              onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="560001"
            />
          </div>
        </div>
        <button
          onClick={handleSubmit}
          disabled={submitting || !formData.title || !formData.address}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400"
        >
          {submitting ? 'Submitting...' : 'Submit for Review'}
        </button>
      </div>
    </div>
  );
}

function AddSpaceForm({ onBack, onClose, onSuccess }) {
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    spaceType: 'COMMERCIAL_PLOT',
    listingType: 'RENT',
    areaSqft: 500,
    price: 0,
    priceUnit: 'per_month',
    hasPowerConnection: true,
    address: '',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: ''
  });

  const detectLocation = () => {
    setDetectingLoc(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setFormData(prev => ({ ...prev, address: 'Location detected' }));
          setDetectingLoc(false);
        },
        () => {
          setDetectingLoc(false);
        }
      );
    } else {
      setDetectingLoc(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const data = {
        ...formData,
        latitude: coords.lat,
        longitude: coords.lng
      };
      await spaceApi.create(data);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create space listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        ← Back
      </button>
      <h2 className="text-xl font-semibold mb-6">List Your Space</h2>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
      )}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Space Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            placeholder="e.g., Commercial Plot - MG Road"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Space Type</label>
            <select
              value={formData.spaceType}
              onChange={(e) => setFormData(prev => ({ ...prev, spaceType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="COMMERCIAL_PLOT">Commercial Plot</option>
              <option value="APARTMENT_PARKING">Apartment Parking</option>
              <option value="PETROL_PUMP">Petrol Pump</option>
              <option value="SHOPPING_MALL">Shopping Mall</option>
              <option value="OFFICE_COMPLEX">Office Complex</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Listing Type</label>
            <select
              value={formData.listingType}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                listingType: e.target.value,
                priceUnit: e.target.value === 'PARTNERSHIP' ? 'revenue_share' : 'per_month'
              }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="RENT">For Rent</option>
              <option value="PARTNERSHIP">Partnership / Revenue Share</option>
              <option value="SALE">For Sale</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Area (sq ft)</label>
            <input
              type="number"
              value={formData.areaSqft}
              onChange={(e) => setFormData(prev => ({ ...prev, areaSqft: parseInt(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {formData.listingType === 'PARTNERSHIP' ? 'Revenue Share %' : 'Price (₹)'}
            </label>
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder={formData.listingType === 'PARTNERSHIP' ? '20' : '25000'}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Enter address"
            />
            <button
              onClick={detectLocation}
              disabled={detectingLoc}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
            >
              {detectingLoc ? '...' : '📍'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <input
              type="text"
              value={formData.pincode}
              onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="560001"
            />
          </div>
        </div>
        <div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.hasPowerConnection}
              onChange={(e) => setFormData(prev => ({ ...prev, hasPowerConnection: e.target.checked }))}
              className="rounded text-green-600"
            />
            <span className="text-sm font-medium text-gray-700">Power Connection Available</span>
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            rows="2"
            placeholder="Any additional details..."
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={submitting || !formData.title || !formData.address}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400"
        >
          {submitting ? 'Submitting...' : 'Submit for Review'}
        </button>
      </div>
    </div>
  );
}

function BookingModal({ item, type, onClose, onSuccess }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Default to tomorrow at 10 AM
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const [formData, setFormData] = useState({
    startDate: tomorrow.toISOString().split('T')[0],
    startTime: '10:00',
    endDate: tomorrow.toISOString().split('T')[0],
    endTime: '12:00',
    notes: ''
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const startDateTime = `${formData.startDate}T${formData.startTime}:00`;
      const endDateTime = `${formData.endDate}T${formData.endTime}:00`;

      const data = {
        bookingType: type === 'charger' ? 'CHARGER' : 'SPACE',
        chargerId: type === 'charger' ? item.id : null,
        spaceId: type === 'space' ? item.id : null,
        startTime: startDateTime,
        endTime: endDateTime,
        notes: formData.notes
      };

      await bookingApi.create(data);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold mb-4">
        Book {type === 'charger' ? 'Charger' : 'Space'}
      </h2>

      {/* Item Summary */}
      <div className="bg-gray-50 rounded-lg p-4 mb-4">
        <h3 className="font-semibold text-gray-800">
          {type === 'charger' ? item.name : item.title}
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          {type === 'charger' ? `${item.type} - ${item.power}` : `${item.area} - ${item.type}`}
        </p>
        <p className="text-green-600 font-semibold mt-2">{item.price}</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
            <input
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
              min={formData.startDate}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
            <input
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            rows="2"
            placeholder="Any special requirements..."
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400"
        >
          {submitting ? 'Booking...' : 'Confirm Booking'}
        </button>
      </div>
    </Modal>
  );
}

function EditChargerForm({ charger, onClose, onSuccess }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    title: charger.title || '',
    description: charger.description || '',
    chargerType: charger.chargerType || 'HOME',
    connectorType: charger.connectorType || 'TYPE_2',
    powerKw: charger.powerKw || 7.4,
    pricePerUnit: charger.pricePerUnit || 0,
    priceUnit: charger.priceUnit || 'kWh',
    isFree: charger.isFree || false,
    address: charger.address || '',
    city: charger.city || 'Bangalore',
    state: charger.state || 'Karnataka',
    pincode: charger.pincode || '',
    latitude: charger.latitude,
    longitude: charger.longitude
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await chargerApi.update(charger.id, formData);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to update charger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Edit Charger</h2>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
      )}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Station Name</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            rows="2"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Charger Type</label>
            <select
              value={formData.chargerType}
              onChange={(e) => setFormData(prev => ({ ...prev, chargerType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="HOME">Home</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Connector Type</label>
            <select
              value={formData.connectorType}
              onChange={(e) => setFormData(prev => ({ ...prev, connectorType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="TYPE_2">Type 2</option>
              <option value="CCS2">CCS2</option>
              <option value="CHADEMO">CHAdeMO</option>
              <option value="WALL_SOCKET">Wall Socket</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Power Output (kW)</label>
            <select
              value={formData.powerKw}
              onChange={(e) => setFormData(prev => ({ ...prev, powerKw: parseFloat(e.target.value) }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="3.3">3.3 kW</option>
              <option value="7.4">7.4 kW</option>
              <option value="22">22 kW</option>
              <option value="50">50 kW</option>
              <option value="60">60+ kW</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price per kWh</label>
            <input
              type="number"
              value={formData.pricePerUnit}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                pricePerUnit: parseFloat(e.target.value) || 0,
                isFree: parseFloat(e.target.value) === 0
              }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <input
              type="text"
              value={formData.pincode}
              onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !formData.title}
            className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400"
          >
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditSpaceForm({ space, onClose, onSuccess }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    title: space.title || '',
    description: space.description || '',
    spaceType: space.spaceType || 'COMMERCIAL_PLOT',
    listingType: space.listingType || 'RENT',
    areaSqft: space.areaSqft || 500,
    price: space.price || 0,
    priceUnit: space.priceUnit || 'per_month',
    hasPowerConnection: space.hasPowerConnection !== false,
    address: space.address || '',
    city: space.city || 'Bangalore',
    state: space.state || 'Karnataka',
    pincode: space.pincode || '',
    latitude: space.latitude,
    longitude: space.longitude
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await spaceApi.update(space.id, formData);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to update space');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Edit Space</h2>
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
      )}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Space Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Space Type</label>
            <select
              value={formData.spaceType}
              onChange={(e) => setFormData(prev => ({ ...prev, spaceType: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="COMMERCIAL_PLOT">Commercial Plot</option>
              <option value="APARTMENT_PARKING">Apartment Parking</option>
              <option value="PETROL_PUMP">Petrol Pump</option>
              <option value="SHOPPING_MALL">Shopping Mall</option>
              <option value="OFFICE_COMPLEX">Office Complex</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Listing Type</label>
            <select
              value={formData.listingType}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                listingType: e.target.value,
                priceUnit: e.target.value === 'PARTNERSHIP' ? 'revenue_share' : 'per_month'
              }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="RENT">For Rent</option>
              <option value="PARTNERSHIP">Partnership / Revenue Share</option>
              <option value="SALE">For Sale</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Area (sq ft)</label>
            <input
              type="number"
              value={formData.areaSqft}
              onChange={(e) => setFormData(prev => ({ ...prev, areaSqft: parseInt(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {formData.listingType === 'PARTNERSHIP' ? 'Revenue Share %' : 'Price'}
            </label>
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <input
              type="text"
              value={formData.pincode}
              onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value }))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>
        <div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.hasPowerConnection}
              onChange={(e) => setFormData(prev => ({ ...prev, hasPowerConnection: e.target.checked }))}
              className="rounded text-green-600"
            />
            <span className="text-sm font-medium text-gray-700">Power Connection Available</span>
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            rows="2"
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !formData.title}
            className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400"
          >
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Charger Details Modal
function ChargerDetailsModal({ charger, onClose, onBook, currentUserId, bookedChargerIds = new Set() }) {
  const raw = charger.raw || charger;
  const isMyListing = currentUserId && raw.ownerId === currentUserId;
  const isAlreadyBooked = bookedChargerIds.has(charger.id);
  const hasConfirmedBooking = raw.hasConfirmedBooking === true;

  return (
    <div className="max-w-lg">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-xl bg-green-100 flex items-center justify-center text-3xl">
          ⚡
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-gray-800">{raw.title || charger.name}</h2>
            {isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Your Listing</span>
            )}
            {isAlreadyBooked && !isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">Already Booked</span>
            )}
            {hasConfirmedBooking && !isMyListing && !isAlreadyBooked && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">Booked</span>
            )}
          </div>
          <p className="text-sm text-gray-500">{raw.city}, {raw.state}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Charger Type</p>
            <p className="font-semibold text-gray-800">{raw.chargerType || charger.type}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Connector</p>
            <p className="font-semibold text-gray-800">{raw.connectorType || 'Type 2'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Power Output</p>
            <p className="font-semibold text-gray-800">{raw.powerKw || charger.power} kW</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Price</p>
            <p className="font-semibold text-green-600">
              {raw.isFree ? 'Free' : `₹${raw.pricePerUnit}/${raw.priceUnit || 'kWh'}`}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">Address</p>
          <p className="font-medium text-gray-800">{raw.address}</p>
          <p className="text-sm text-gray-600">{raw.city}, {raw.state} - {raw.pincode}</p>
        </div>

        {raw.description && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 mb-1">Description</p>
            <p className="text-gray-700">{raw.description}</p>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition"
          >
            Close
          </button>
          {raw.status !== 'INACTIVE' && onBook && !isMyListing && !isAlreadyBooked && !hasConfirmedBooking && (
            <button
              onClick={() => onBook(charger)}
              className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
            >
              Book Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Space Details Modal
function SpaceDetailsModal({ space, onClose, onBook, currentUserId, bookedSpaceIds = new Set() }) {
  const raw = space.raw || space;
  const isMyListing = currentUserId && raw.ownerId === currentUserId;
  const isAlreadyBooked = bookedSpaceIds.has(space.id);
  const hasConfirmedBooking = raw.hasConfirmedBooking === true;

  return (
    <div className="max-w-lg">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-xl bg-purple-100 flex items-center justify-center text-3xl">
          🏗️
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-gray-800">{raw.title || space.title}</h2>
            {isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Your Listing</span>
            )}
            {isAlreadyBooked && !isMyListing && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">Already Booked</span>
            )}
            {hasConfirmedBooking && !isMyListing && !isAlreadyBooked && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">Booked</span>
            )}
          </div>
          <p className="text-sm text-gray-500">{raw.city}, {raw.state}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Space Type</p>
            <p className="font-semibold text-gray-800">{raw.spaceType?.replace('_', ' ') || 'Commercial'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Listing Type</p>
            <p className="font-semibold text-gray-800">{raw.listingType || space.type}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Area</p>
            <p className="font-semibold text-gray-800">{raw.areaSqft} sq ft</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Price</p>
            <p className="font-semibold text-green-600">
              {raw.priceUnit === 'revenue_share' ? 'Revenue Share' : `₹${raw.price?.toLocaleString()}/${raw.priceUnit?.replace('per_', '') || 'month'}`}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-1">Address</p>
          <p className="font-medium text-gray-800">{raw.address}</p>
          <p className="text-sm text-gray-600">{raw.city}, {raw.state} - {raw.pincode}</p>
        </div>

        <div className="flex gap-4">
          <div className={`flex-1 rounded-lg p-3 ${raw.hasPowerConnection ? 'bg-green-50' : 'bg-gray-50'}`}>
            <p className="text-xs text-gray-500">Power Connection</p>
            <p className={`font-semibold ${raw.hasPowerConnection ? 'text-green-600' : 'text-gray-600'}`}>
              {raw.hasPowerConnection ? '✓ Available' : '✗ Not Available'}
            </p>
          </div>
        </div>

        {raw.description && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 mb-1">Description</p>
            <p className="text-gray-700">{raw.description}</p>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition"
          >
            Close
          </button>
          {onBook && !isMyListing && !isAlreadyBooked && !hasConfirmedBooking && (
            <button
              onClick={() => onBook(space)}
              className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
            >
              Book / Inquire
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Chat Modal Component
function ChatModal({ conversation, recipient, listing, onClose, onMessageSent }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load messages when conversation is selected
  useEffect(() => {
    if (conversation?.id) {
      setLoading(true);
      messageApi.getMessages(conversation.id)
        .then(data => {
          setMessages(data || []);
          // Mark as read
          messageApi.markAsRead(conversation.id).catch(console.error);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      setMessages([]);
      setLoading(false);
    }
  }, [conversation?.id]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Poll for new messages every 5 seconds
  useEffect(() => {
    if (!conversation?.id) return;

    const pollMessages = () => {
      messageApi.getMessages(conversation.id)
        .then(data => {
          setMessages(data || []);
          messageApi.markAsRead(conversation.id).catch(console.error);
        })
        .catch(console.error);
    };

    const interval = setInterval(pollMessages, 5000);
    return () => clearInterval(interval);
  }, [conversation?.id]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      const messageData = conversation?.id
        ? { conversationId: conversation.id, content: newMessage.trim() }
        : {
            recipientId: recipient?.id,
            listingId: listing?.id,
            listingType: listing?.type,
            content: newMessage.trim()
          };

      const sentMessage = await messageApi.sendMessage(messageData);
      setMessages(prev => [...prev, sentMessage]);
      setNewMessage('');
      if (onMessageSent) onMessageSent(sentMessage);
    } catch (err) {
      alert('Failed to send message: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const displayName = conversation?.otherParticipantName || recipient?.name || 'Unknown';
  const displayListing = conversation?.listingTitle || listing?.title || '';
  const listingType = conversation?.listingType || listing?.type;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              👤
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">{displayName}</h3>
              <p className="text-sm text-gray-500">
                {listingType === 'CHARGER' ? '⚡' : '🏗️'} {displayListing}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
            ✕
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="text-center text-gray-500 py-8">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p className="text-3xl mb-2">💬</p>
              <p>Start the conversation!</p>
              <p className="text-sm mt-1">Send a message to enquire about this listing.</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.isOwnMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                    msg.isOwnMessage
                      ? 'bg-green-600 text-white rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-bl-md'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className={`text-xs mt-1 ${msg.isOwnMessage ? 'text-green-200' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              className="flex-1 px-4 py-2 border border-gray-200 rounded-xl resize-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              rows={2}
            />
            <button
              onClick={handleSend}
              disabled={sending || !newMessage.trim()}
              className="px-6 py-2 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? '...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Google Maps Component
function GoogleMapView({ markers = [], center, onMarkerClick, height = "500px" }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    // Wait for Google Maps to load
    if (!window.google || !window.google.maps) {
      const checkGoogle = setInterval(() => {
        if (window.google && window.google.maps) {
          clearInterval(checkGoogle);
          initMap();
        }
      }, 100);
      return () => clearInterval(checkGoogle);
    } else {
      initMap();
    }

    function initMap() {
      if (!mapRef.current || mapInstanceRef.current) return;

      const map = new window.google.maps.Map(mapRef.current, {
        center: center || { lat: 12.9716, lng: 77.5946 },
        zoom: 12,
        styles: [
          { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] }
        ],
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true
      });

      mapInstanceRef.current = map;
      updateMarkers();
    }
  }, []);

  useEffect(() => {
    updateMarkers();
  }, [markers]);

  useEffect(() => {
    if (mapInstanceRef.current && center) {
      mapInstanceRef.current.setCenter(center);
    }
  }, [center]);

  function updateMarkers() {
    if (!mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];

    // Add new markers
    markers.forEach(marker => {
      if (!marker.lat || !marker.lng) return;

      const icon = {
        path: window.google.maps.SymbolPath.CIRCLE,
        fillColor: marker.available !== false ? '#22c55e' : '#ef4444',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
        scale: 10
      };

      const mapMarker = new window.google.maps.Marker({
        position: { lat: parseFloat(marker.lat), lng: parseFloat(marker.lng) },
        map: mapInstanceRef.current,
        title: marker.title,
        icon: icon
      });

      // Add info window
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; min-width: 150px;">
            <h3 style="margin: 0 0 4px; font-weight: 600;">${marker.title || 'Charger'}</h3>
            <p style="margin: 0; color: #666; font-size: 12px;">Click to book</p>
          </div>
        `
      });

      mapMarker.addListener('mouseover', () => infoWindow.open(mapInstanceRef.current, mapMarker));
      mapMarker.addListener('mouseout', () => infoWindow.close());
      mapMarker.addListener('click', () => {
        if (onMarkerClick) onMarkerClick(marker);
      });

      markersRef.current.push(mapMarker);
    });

    // Fit bounds if markers exist
    if (markers.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      markers.forEach(m => {
        if (m.lat && m.lng) bounds.extend({ lat: parseFloat(m.lat), lng: parseFloat(m.lng) });
      });
      mapInstanceRef.current.fitBounds(bounds);
      // Don't zoom in too much
      if (mapInstanceRef.current.getZoom() > 15) {
        mapInstanceRef.current.setZoom(15);
      }
    }
  }

  return (
    <div
      ref={mapRef}
      style={{ height, width: '100%', borderRadius: '12px' }}
      className="shadow-lg"
    />
  );
}
