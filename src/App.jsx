import React, { useState, useRef, useEffect } from 'react';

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
  Heart: () => <span className="text-lg">❤️</span>,
  Settings: () => <span className="text-lg">⚙️</span>,
  Logout: () => <span className="text-lg">🚪</span>,
  Back: () => <span className="text-lg">←</span>,
  Wallet: () => <span className="text-lg">💰</span>,
};

// Mock data
const mockChargers = [
  { id: 1, name: 'Bolt Station - Koramangala', type: 'DC Fast', power: '50kW', price: '₹18/kWh', distance: '1.2 km', available: true, rating: 4.5, lat: 12.9352, lng: 77.6245 },
  { id: 2, name: 'Tata Power Hub - Indiranagar', type: 'AC', power: '22kW', price: '₹12/kWh', distance: '2.5 km', available: true, rating: 4.2, lat: 12.9784, lng: 77.6408 },
  { id: 3, name: 'Home Charger - HSR Layout', type: 'AC', power: '7.4kW', price: '₹8/kWh', distance: '3.1 km', available: false, rating: 4.8, lat: 12.9116, lng: 77.6741 },
  { id: 4, name: 'Statiq Point - Whitefield', type: 'DC Fast', power: '60kW', price: '₹20/kWh', distance: '5.2 km', available: true, rating: 4.0, lat: 12.9698, lng: 77.7500 },
];

const mockSpaces = [
  { id: 1, title: 'Commercial Plot - MG Road', area: '500 sq ft', type: 'Rent', price: '₹25,000/mo', power: 'Available', location: 'Bangalore', distance: '2.1 km' },
  { id: 2, title: 'Parking Space - Koramangala', area: '200 sq ft', type: 'Partnership', price: 'Revenue Share', power: '3-Phase', location: 'Bangalore', distance: '1.5 km' },
  { id: 3, title: 'Petrol Pump Adjacent - Whitefield', area: '1000 sq ft', type: 'Rent', price: '₹50,000/mo', power: 'HT Available', location: 'Bangalore', distance: '5.8 km' },
];

// Mock bookings data
const mockBookings = [
  { id: 1, chargerName: 'Bolt Station - Koramangala', date: '2024-01-08', time: '2:30 PM', status: 'Completed', amount: '₹245', duration: '45 min' },
  { id: 2, chargerName: 'Tata Power Hub - Indiranagar', date: '2024-01-05', time: '10:00 AM', status: 'Completed', amount: '₹180', duration: '30 min' },
  { id: 3, chargerName: 'Statiq Point - Whitefield', date: '2024-01-10', time: '4:00 PM', status: 'Upcoming', amount: '₹300', duration: '1 hr' },
];

// Mock inquiries data
const mockInquiries = [
  { id: 1, spaceName: 'Commercial Plot - MG Road', date: '2024-01-07', status: 'Pending', message: 'Interested in partnership model. Please share terms.' },
  { id: 2, spaceName: 'Parking Space - Koramangala', date: '2024-01-03', status: 'Replied', message: 'Looking to setup 2 DC fast chargers. Is the space suitable?' },
];

// Mock favourites
const mockFavourites = {
  chargers: [mockChargers[0], mockChargers[1]],
  spaces: [mockSpaces[0]],
};

// Mock earnings data
const mockEarnings = {
  totalEarnings: '₹12,450',
  thisMonth: '₹3,200',
  pendingPayout: '₹1,850',
  chargerIncome: [
    { id: 1, stationName: 'Home Charger - HSR Layout', date: '2024-01-09', sessions: 3, amount: '₹540', status: 'Credited' },
    { id: 2, stationName: 'Home Charger - HSR Layout', date: '2024-01-07', sessions: 5, amount: '₹890', status: 'Credited' },
    { id: 3, stationName: 'Home Charger - HSR Layout', date: '2024-01-10', sessions: 2, amount: '₹320', status: 'Pending' },
  ],
  spaceIncome: [
    { id: 1, spaceName: 'Parking Lot - Koramangala', tenant: 'Tata Power', month: 'January 2024', amount: '₹25,000', status: 'Received' },
    { id: 2, spaceName: 'Parking Lot - Koramangala', tenant: 'Tata Power', month: 'December 2023', amount: '₹25,000', status: 'Received' },
  ],
  spaceExpenses: [
    { id: 1, spaceName: 'Commercial Plot - MG Road', owner: 'ABC Properties', month: 'January 2024', amount: '₹30,000', status: 'Paid' },
  ],
};

export default function WayRestPortal() {
  const [activeTab, setActiveTab] = useState('find');
  const [viewMode, setViewMode] = useState('list');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addType, setAddType] = useState(null);

  // Profile dropdown state
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [profileView, setProfileView] = useState(null); // 'bookings', 'inquiries', 'favourites', 'settings'
  const profileMenuRef = useRef(null);

  // Location states
  const [chargerLocation, setChargerLocation] = useState('');
  const [chargerLocationDetected, setChargerLocationDetected] = useState(false);
  const [spaceLocation, setSpaceLocation] = useState('');
  const [spaceLocationDetected, setSpaceLocationDetected] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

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

  // Simulate location detection
  const detectLocation = (type) => {
    setDetectingLocation(true);
    setTimeout(() => {
      if (type === 'charger') {
        setChargerLocation('Koramangala, Bangalore');
        setChargerLocationDetected(true);
      } else {
        setSpaceLocation('Koramangala, Bangalore');
        setSpaceLocationDetected(true);
      }
      setDetectingLocation(false);
    }, 1000);
  };

  // Handle profile menu item click
  const handleProfileMenuClick = (view) => {
    setProfileView(view);
    setShowProfileMenu(false);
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
    { id: 'inquiries', label: 'My Inquiries', icon: <Icons.Inquiry />, description: 'Space inquiries you sent' },
    { id: 'favourites', label: 'My Favourites', icon: <Icons.Heart />, description: 'Saved chargers & spaces' },
    { id: 'earnings', label: 'My Earnings', icon: <Icons.Wallet />, description: 'Income & payouts' },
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
                className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition ${showProfileMenu ? 'bg-green-100 ring-2 ring-green-500' : 'bg-gray-200 hover:bg-gray-300'
                  }`}
              >
                <Icons.User />
              </button>

              {/* Dropdown Menu */}
              {showProfileMenu && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50 animate-fadeIn">
                  {/* User Info Header */}
                  <div className="px-4 py-3 bg-gradient-to-r from-green-50 to-green-100 border-b border-gray-100">
                    <p className="font-semibold text-gray-800">John Doe</p>
                    <p className="text-sm text-gray-500">john@example.com</p>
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
                          <div>
                            <p className="font-medium">{item.label}</p>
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
            {mockBookings.length > 0 ? (
              <div className="grid gap-4">
                {mockBookings.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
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

        {profileView === 'inquiries' && (
          <ProfileViewWrapper title="My Inquiries" onBack={handleBackFromProfile}>
            {mockInquiries.length > 0 ? (
              <div className="grid gap-4">
                {mockInquiries.map((inquiry) => (
                  <InquiryCard key={inquiry.id} inquiry={inquiry} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="💬"
                title="No inquiries yet"
                description="Your space inquiries will appear here"
              />
            )}
          </ProfileViewWrapper>
        )}

        {profileView === 'favourites' && (
          <ProfileViewWrapper title="My Favourites" onBack={handleBackFromProfile}>
            <div className="space-y-6">
              {/* Favourite Chargers */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Saved Chargers</h3>
                {mockFavourites.chargers.length > 0 ? (
                  <div className="grid gap-4">
                    {mockFavourites.chargers.map((charger) => (
                      <ChargerCard key={charger.id} charger={charger} />
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No saved chargers</p>
                )}
              </div>

              {/* Favourite Spaces */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Saved Spaces</h3>
                {mockFavourites.spaces.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {mockFavourites.spaces.map((space) => (
                      <SpaceCard key={space.id} space={space} />
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No saved spaces</p>
                )}
              </div>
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
          <ProfileViewWrapper title="My Earnings" onBack={handleBackFromProfile}>
            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white">
                <p className="text-sm opacity-80">Total Earnings</p>
                <p className="text-2xl font-bold mt-1">{mockEarnings.totalEarnings}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-100">
                <p className="text-sm text-gray-500">This Month</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{mockEarnings.thisMonth}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-100">
                <p className="text-sm text-gray-500">Pending Payout</p>
                <p className="text-2xl font-bold text-orange-500 mt-1">{mockEarnings.pendingPayout}</p>
              </div>
            </div>

            {/* Charger Income */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                ⚡ Charging Station Income
              </h3>
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                {mockEarnings.chargerIncome.map((item, idx) => (
                  <div key={item.id} className={`p-4 flex items-center justify-between ${idx !== 0 ? 'border-t border-gray-100' : ''}`}>
                    <div>
                      <p className="font-medium text-gray-800">{item.stationName}</p>
                      <p className="text-sm text-gray-500">{item.date} • {item.sessions} sessions</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">+{item.amount}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${item.status === 'Credited' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Space Rental Income */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                🏗️ Space Rental Income
              </h3>
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                {mockEarnings.spaceIncome.map((item, idx) => (
                  <div key={item.id} className={`p-4 flex items-center justify-between ${idx !== 0 ? 'border-t border-gray-100' : ''}`}>
                    <div>
                      <p className="font-medium text-gray-800">{item.spaceName}</p>
                      <p className="text-sm text-gray-500">Tenant: {item.tenant} • {item.month}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">+{item.amount}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Space Rental Expenses */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                📤 Space Rental Expenses
              </h3>
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                {mockEarnings.spaceExpenses.map((item, idx) => (
                  <div key={item.id} className={`p-4 flex items-center justify-between ${idx !== 0 ? 'border-t border-gray-100' : ''}`}>
                    <div>
                      <p className="font-medium text-gray-800">{item.spaceName}</p>
                      <p className="text-sm text-gray-500">Owner: {item.owner} • {item.month}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-red-500">-{item.amount}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ProfileViewWrapper>
        )}

        {/* ==================== FIND CHARGERS TAB ==================== */}
        {!profileView && activeTab === 'find' && (
          <div>
            {/* Location Search Bar */}
            <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-3 text-gray-400"><Icons.Location /></span>
                  <input
                    type="text"
                    value={chargerLocation}
                    onChange={(e) => { setChargerLocation(e.target.value); setChargerLocationDetected(false); }}
                    placeholder="Enter location to find chargers..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => detectLocation('charger')}
                  disabled={detectingLocation}
                  className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition"
                >
                  <Icons.Crosshair />
                  {detectingLocation ? 'Detecting...' : 'Detect Location'}
                </button>
                <button className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition">
                  Search
                </button>
              </div>
              {chargerLocationDetected && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                  ✓ Location detected: {chargerLocation}
                </p>
              )}
            </div>

            {/* Results Section - Only show if location is set */}
            {chargerLocation ? (
              <>
                {/* Filters Row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-2">
                    <FilterPill label="All Types" active />
                    <FilterPill label="DC Fast" />
                    <FilterPill label="AC" />
                    <FilterPill label="Available Now" />
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">{mockChargers.length} chargers found</span>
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
                    <div className="grid gap-4">
                      {mockChargers.map((charger) => (
                        <ChargerCard key={charger.id} charger={charger} />
                      ))}
                    </div>
                  </div>

                  {/* Map */}
                  {viewMode === 'map' && (
                    <div className="w-1/2 bg-green-50 rounded-xl h-[500px] flex items-center justify-center sticky top-32 border-2 border-green-100">
                      <div className="text-center text-gray-500">
                        <p className="text-5xl mb-3">🗺️</p>
                        <p className="font-medium">Map View</p>
                        <p className="text-sm text-gray-400 mt-1">Showing chargers near {chargerLocation}</p>
                        <div className="mt-4 flex flex-wrap gap-2 justify-center px-4">
                          {mockChargers.map((c) => (
                            <span key={c.id} className="text-xs bg-white px-2 py-1 rounded shadow">
                              {c.available ? '🟢' : '🔴'} {c.name.split(' - ')[1]}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Empty State - No Location */
              <div className="bg-white rounded-xl p-16 text-center">
                <p className="text-5xl mb-4">📍</p>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">Find EV Chargers Near You</h3>
                <p className="text-gray-500 mb-6">Enter your location or detect automatically to see available charging stations</p>
                <button
                  onClick={() => detectLocation('charger')}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                >
                  <span className="flex items-center gap-2"><Icons.Crosshair /> Detect My Location</span>
                </button>
              </div>
            )}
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
                    type="text"
                    value={spaceLocation}
                    onChange={(e) => { setSpaceLocation(e.target.value); setSpaceLocationDetected(false); }}
                    placeholder="Enter location to find spaces for EV setup..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => detectLocation('space')}
                  disabled={detectingLocation}
                  className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition"
                >
                  <Icons.Crosshair />
                  {detectingLocation ? 'Detecting...' : 'Detect Location'}
                </button>
                <button className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition">
                  Search
                </button>
              </div>
              {spaceLocationDetected && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                  ✓ Location detected: {spaceLocation}
                </p>
              )}
            </div>

            {/* Results Section - Only show if location is set */}
            {spaceLocation ? (
              <>
                {/* Filters */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-2">
                    <FilterPill label="All" active />
                    <FilterPill label="For Rent" />
                    <FilterPill label="Partnership" />
                    <FilterPill label="Power Ready" />
                  </div>
                  <span className="text-sm text-gray-500">{mockSpaces.length} spaces found</span>
                </div>

                {/* Space Cards */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mockSpaces.map((space) => (
                    <SpaceCard key={space.id} space={space} />
                  ))}
                </div>
              </>
            ) : (
              /* Empty State - No Location */
              <div className="bg-white rounded-xl p-16 text-center">
                <p className="text-5xl mb-4">🏗️</p>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">Find Spaces for EV Charging Setup</h3>
                <p className="text-gray-500 mb-6">Discover available land, parking spots, or commercial spaces for setting up EV charging stations</p>
                <button
                  onClick={() => detectLocation('space')}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                >
                  <span className="flex items-center gap-2"><Icons.Crosshair /> Detect My Location</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== MY LISTINGS TAB ==================== */}
        {!profileView && activeTab === 'my-listings' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Your Listings</h2>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                <Icons.Plus /> Add New
              </button>
            </div>

            {/* Empty State */}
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
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <Modal onClose={() => { setShowAddModal(false); setAddType(null); }}>
          {!addType ? (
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
            <AddChargerForm onBack={() => setAddType(null)} onClose={() => { setShowAddModal(false); setAddType(null); }} />
          ) : (
            <AddSpaceForm onBack={() => setAddType(null)} onClose={() => { setShowAddModal(false); setAddType(null); }} />
          )}
        </Modal>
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

function BookingCard({ booking }) {
  const isUpcoming = booking.status === 'Upcoming';
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${isUpcoming ? 'bg-green-100' : 'bg-gray-100'
            }`}>
            ⚡
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">{booking.chargerName}</h3>
            <p className="text-sm text-gray-500">{booking.date} • {booking.time} • {booking.duration}</p>
          </div>
        </div>
        <div className="text-right">
          <span className={`text-sm px-2 py-1 rounded-full ${isUpcoming
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-600'
            }`}>
            {booking.status}
          </span>
          <p className="text-lg font-semibold text-gray-800 mt-1">{booking.amount}</p>
        </div>
      </div>
      {isUpcoming && (
        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
          <button className="flex-1 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition">
            Cancel
          </button>
          <button className="flex-1 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition">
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

function ChargerCard({ charger }) {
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
            <span className={`text-xs px-2 py-0.5 rounded-full ${charger.available
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
              }`}>
              {charger.available ? 'Available' : 'Busy'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
            <span>{charger.type}</span>
            <span>•</span>
            <span>{charger.power}</span>
            <span>•</span>
            <span className="flex items-center gap-1">📍 {charger.distance}</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold text-green-600">{charger.price}</p>
          <p className="text-sm text-gray-400">⭐ {charger.rating}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
        <button className="flex-1 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition">
          View Details
        </button>
        <button className="flex-1 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition">
          Get Directions
        </button>
      </div>
    </div>
  );
}

function SpaceCard({ space }) {
  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer border border-gray-100">
      <div className="h-32 bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center text-4xl">
        🏗️
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-800">{space.title}</h3>
        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
          📍 {space.distance} away • {space.area}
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

        {/* Quick Action */}
        <button className="w-full mt-4 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition">
          Contact Owner
        </button>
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

function AddChargerForm({ onBack, onClose }) {
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [location, setLocation] = useState('');

  const detectLocation = () => {
    setDetectingLoc(true);
    setTimeout(() => {
      setLocation('HSR Layout, Bangalore');
      setDetectingLoc(false);
    }, 1000);
  };

  return (
    <div>
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        ← Back
      </button>
      <h2 className="text-xl font-semibold mb-6">List Charging Point</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Station Name</label>
          <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="e.g., Home Charger - HSR" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Charger Type</label>
            <select className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
              <option>AC</option>
              <option>DC Fast</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Power Output</label>
            <select className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
              <option>3.3 kW</option>
              <option>7.4 kW</option>
              <option>22 kW</option>
              <option>50 kW</option>
              <option>60+ kW</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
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
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Price per kWh (₹)</label>
          <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="e.g., 15" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Availability</label>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded text-green-600" /> Mon-Fri
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded text-green-600" /> Weekends
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="rounded text-green-600" /> 24/7
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
          <input type="tel" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="+91 " />
        </div>
        <button
          onClick={onClose}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
        >
          Submit for Review
        </button>
      </div>
    </div>
  );
}

function AddSpaceForm({ onBack, onClose }) {
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [location, setLocation] = useState('');

  const detectLocation = () => {
    setDetectingLoc(true);
    setTimeout(() => {
      setLocation('MG Road, Bangalore');
      setDetectingLoc(false);
    }, 1000);
  };

  return (
    <div>
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        ← Back
      </button>
      <h2 className="text-xl font-semibold mb-6">List Your Space</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Space Title</label>
          <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="e.g., Commercial Plot - MG Road" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Area (sq ft)</label>
            <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Listing Type</label>
            <select className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
              <option>For Rent</option>
              <option>Partnership / Revenue Share</option>
              <option>For Sale</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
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
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Expected Price / Terms</label>
          <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="₹25,000/month or 20% Revenue Share" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Power Availability</label>
          <select className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
            <option>Single Phase</option>
            <option>3-Phase Available</option>
            <option>HT Connection Available</option>
            <option>No Power (Need Setup)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
          <textarea className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" rows="2" placeholder="Any additional details..."></textarea>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
          <input type="tel" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="+91 " />
        </div>
        <button
          onClick={onClose}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
        >
          Submit for Review
        </button>
      </div>
    </div>
  );
}
