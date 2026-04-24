import axios from 'axios'

const aiApi = axios.create({
  baseURL: import.meta.env.VITE_AI_URL,
  withCredentials: true,
})

aiApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const sendMessage = (message, conversationId) =>
  aiApi.post('/api/chat', { message, conversation_id: conversationId })

export const clearConversation = (conversationId) =>
  aiApi.delete(`/api/chat/${conversationId}`)