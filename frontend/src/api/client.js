import keycloak from '../keycloak';

const API_BASE = 'http://localhost:8081/api/v1';

export const apiClient = {
  async get(endpoint) {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (keycloak.authenticated && keycloak.token) {
      headers['Authorization'] = `Bearer ${keycloak.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.errors
        ? Object.entries(errorData.errors).map(([k, v]) => `${k}: ${v}`).join(', ')
        : errorData.message || `API Error: ${response.status}`;
      throw new Error(errorMsg);
    }

    return response.json();
  },

  async post(endpoint, data) {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (keycloak.authenticated && keycloak.token) {
      headers['Authorization'] = `Bearer ${keycloak.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers,
      body: data ? JSON.stringify(data) : undefined
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.errors
        ? Object.entries(errorData.errors).map(([k, v]) => `${k}: ${v}`).join(', ')
        : errorData.message || `API Error: ${response.status}`;
      throw new Error(errorMsg);
    }

    // Handle 204 No Content responses
    if (response.status === 204) {
      return null;
    }

    return response.json();
  },

  async put(endpoint, data) {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (keycloak.authenticated && keycloak.token) {
      headers['Authorization'] = `Bearer ${keycloak.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.errors
        ? Object.entries(errorData.errors).map(([k, v]) => `${k}: ${v}`).join(', ')
        : errorData.message || `API Error: ${response.status}`;
      throw new Error(errorMsg);
    }

    return response.json();
  },

  async delete(endpoint) {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (keycloak.authenticated && keycloak.token) {
      headers['Authorization'] = `Bearer ${keycloak.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE',
      headers
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.errors
        ? Object.entries(errorData.errors).map(([k, v]) => `${k}: ${v}`).join(', ')
        : errorData.message || `API Error: ${response.status}`;
      throw new Error(errorMsg);
    }

    return response.status === 204 ? null : response.json();
  }
};

// Specific API functions
export const chargerApi = {
  search: (params) => apiClient.get(`/chargers/search?${new URLSearchParams(params)}`),
  getById: (id) => apiClient.get(`/chargers/${id}`),
  getMy: () => apiClient.get('/chargers/my'),
  create: (data) => apiClient.post('/chargers', data),
  update: (id, data) => apiClient.put(`/chargers/${id}`, data),
  delete: (id) => apiClient.delete(`/chargers/${id}`)
};

export const spaceApi = {
  search: (params) => apiClient.get(`/spaces/search?${new URLSearchParams(params)}`),
  getById: (id) => apiClient.get(`/spaces/${id}`),
  getMy: () => apiClient.get('/spaces/my'),
  create: (data) => apiClient.post('/spaces', data),
  update: (id, data) => apiClient.put(`/spaces/${id}`, data),
  delete: (id) => apiClient.delete(`/spaces/${id}`)
};

export const bookingApi = {
  getMy: () => apiClient.get('/bookings/my'),
  getReceived: () => apiClient.get('/bookings/received'),
  getById: (id) => apiClient.get(`/bookings/${id}`),
  create: (data) => apiClient.post('/bookings', data),
  cancel: (id) => apiClient.post(`/bookings/${id}/cancel`),
  confirm: (id) => apiClient.post(`/bookings/${id}/confirm`),
  reject: (id) => apiClient.post(`/bookings/${id}/reject`),
  ownerCancel: (id) => apiClient.post(`/bookings/${id}/owner-cancel`)
};

export const userApi = {
  getMe: () => apiClient.get('/users/me'),
  createOrUpdate: (data) => apiClient.post('/users', data),
  getMyListings: () => apiClient.get('/users/me/listings'),
  delete: () => apiClient.delete('/users/me')
};

export const paymentApi = {
  initiate: (bookingId) => apiClient.post(`/payments/initiate/${bookingId}`)
};

export const discoveryApi = {
  chargers: (params) => apiClient.get(`/discover/chargers?${new URLSearchParams(params)}`),
  spaces: (params) => apiClient.get(`/discover/spaces?${new URLSearchParams(params)}`)
};

export const messageApi = {
  getConversations: () => apiClient.get('/messages/conversations'),
  getMessages: (conversationId) => apiClient.get(`/messages/conversations/${conversationId}`),
  sendMessage: (data) => apiClient.post('/messages', data),
  markAsRead: (conversationId) => apiClient.put(`/messages/conversations/${conversationId}/read`, {}),
  getUnreadCount: () => apiClient.get('/messages/unread-count'),
  checkConversation: (recipientId, listingId, listingType) =>
    apiClient.get(`/messages/check?recipientId=${recipientId}&listingId=${listingId}&listingType=${listingType}`)
};
