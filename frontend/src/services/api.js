const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

function getToken() {
  return localStorage.getItem('token');
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        data?.error?.message ||
        data?.message ||
        `Request failed (${response.status})`;

      throw new Error(message);
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'Cannot connect to the server. Please try again.',
        { cause: error }
      );
    }

    throw error;
  }
}

export const api = {
  // Authentication
  register: (userData) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  login: (credentials) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: () =>
    apiRequest('/auth/logout', {
      method: 'POST',
    }),

  // Services
  getServices: () =>
    apiRequest('/services'),

  getService: (serviceId) =>
    apiRequest(`/services/${serviceId}`),

  createService: (serviceData) =>
    apiRequest('/admin/services', {
      method: 'POST',
      body: JSON.stringify(serviceData),
    }),

  updateService: (id, serviceData) =>
    apiRequest(`/admin/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(serviceData),
    }),

  // Availability
  getAvailability: (serviceId, date) =>
    apiRequest(
      `/availability?serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`
    ),

  // Customer appointments
  createAppointment: (appointmentData) =>
    apiRequest('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointmentData),
    }),

  getMyAppointments: () =>
    apiRequest('/appointments/me'),

  cancelAppointment: (id) =>
    apiRequest(`/appointments/${id}/cancel`, {
      method: 'PATCH',
    }),

  // Employee
  getEmployeeAppointments: () =>
    apiRequest('/employee/appointments'),

  updateAppointmentStatus: (id, status) =>
    apiRequest(`/employee/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Admin
  getUsers: () =>
    apiRequest('/admin/users'),

  updateUser: (id, userData) =>
    apiRequest(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(userData),
    }),

  createEmployee: (employeeData) =>
    apiRequest('/admin/employees', {
      method: 'POST',
      body: JSON.stringify(employeeData),
    }),

  getAllAppointments: (filters = {}) => {
    const query = new URLSearchParams(filters).toString();

    return apiRequest(
      `/admin/appointments${query ? `?${query}` : ''}`
    );
  },

  updateAdminAppointment: (id, appointmentData) =>
    apiRequest(`/admin/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(appointmentData),
    }),
};