import axios from 'axios'

// Configuration de l'API backend
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

// Créer une instance Axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Intercepteur pour ajouter le token JWT automatiquement
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Intercepteur pour gérer les erreurs de réponse
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expiré ou invalide
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Services API

// Authentication
export const authAPI = {
  login: (email, password) => 
    api.post('/auth/login', { email, password }),
  
  register: (userData) => 
    api.post('/auth/register', userData),
  
  me: () => 
    api.get('/auth/me'),
  
  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
  },
}

// Salles
export const sallesAPI = {
  getAll: (params) => 
    api.get('/salles', { params }),
  
  getById: (id) => 
    api.get(`/salles/${id}`),
  
  create: (salleData) => 
    api.post('/salles', salleData),
  
  update: (id, salleData) => 
    api.put(`/salles/${id}`, salleData),
  
  delete: (id) => 
    api.delete(`/salles/${id}`),
  
  checkAvailability: (salleId, dateDebut, dateFin) =>
    api.get(`/salles/${salleId}/availability`, {
      params: { date_debut: dateDebut, date_fin: dateFin }
    }),
}

// Réservations
export const reservationsAPI = {
  getAll: (params) => 
    api.get('/reservations', { params }),
  
  getById: (id) => 
    api.get(`/reservations/${id}`),
  
  getMine: () => 
    api.get('/reservations/me'),
  
  create: (reservationData) => 
    api.post('/reservations', reservationData),
  
  cancel: (id) => 
    api.patch(`/reservations/${id}/cancel`),
  
  calculatePrice: (salleId, dateDebut, dateFin, userEmail) =>
    api.post('/reservations/calculate-price', {
      salle_id: salleId,
      date_debut: dateDebut,
      date_fin: dateFin,
      user_email: userEmail,
    }),
}

export default api
