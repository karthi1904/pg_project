const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiClient {
  getToken() {
    try {
      return localStorage.getItem('voltgo_token');
    } catch {
      return null;
    }
  }

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.error || `Request failed (${res.status})`);
      error.status = res.status;
      throw error;
    }
    return data;
  }

  // Auth
  signup(payload) {
    return this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  login(payload) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  me() {
    return this.request('/auth/me');
  }

  // Services
  getServices() {
    return this.request('/services');
  }

  // Electricians
  getNearbyElectricians(lat, lng, radiusKm = 15) {
    const params = new URLSearchParams();
    if (lat != null && lng != null) {
      params.set('lat', String(lat));
      params.set('lng', String(lng));
    }
    params.set('radiusKm', String(radiusKm));
    return this.request(`/electricians/nearby?${params.toString()}`);
  }

  updateElectricianStatus(isOnline, lat, lng) {
    return this.request('/electricians/status', {
      method: 'PATCH',
      body: JSON.stringify({ isOnline, lat, lng }),
    });
  }

  updateElectricianLocation(lat, lng) {
    return this.request('/electricians/location', {
      method: 'PATCH',
      body: JSON.stringify({ lat, lng }),
    });
  }

  // Bookings
  createBooking(payload) {
    return this.request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getBookings() {
    return this.request('/bookings');
  }

  getBooking(id) {
    return this.request(`/bookings/${id}`);
  }

  acceptBooking(id, lat, lng) {
    return this.request(`/bookings/${id}/accept`, {
      method: 'POST',
      body: JSON.stringify({ lat, lng }),
    });
  }

  updateBookingStatus(id, status, finalTotal) {
    return this.request(`/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, finalTotal }),
    });
  }

  verifyBookingOtp(id, otp) {
    return this.request(`/bookings/${id}/verify-otp`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    });
  }
}

export const api = new ApiClient();
