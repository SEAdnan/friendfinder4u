// /frontend/src/utils/api.ts
import axios from "axios";

// Base API URL (make sure backend is mounted under /api in server.js)
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL,
  withCredentials: true,
});

// Request interceptor to attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Helper to transform photo filenames into full URLs
export const transformProfilePhotos = (profileData: any) => {
  if (!profileData) return profileData;
  
  const uploadsBaseUrl = 
    import.meta.env.VITE_UPLOADS_URL || "http://localhost:5000/uploads";
  
  // Handle both the photos array and profilePicture
  const transformedData = { ...profileData };
  
  if (Array.isArray(transformedData.photos)) {
    transformedData.photos = transformedData.photos.map(
      (file: string) => file.startsWith('http') ? file : `${uploadsBaseUrl}/${file}`
    );
  }
  
  if (transformedData.profilePicture && !transformedData.profilePicture.startsWith('http')) {
    transformedData.profilePicture = `${uploadsBaseUrl}/${transformedData.profilePicture}`;
  }
  
  return transformedData;
};

export { api };