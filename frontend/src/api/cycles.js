import api from './axios.js'

export const getCycles = () => api.get('/api/cycles')
export const logCycle = (data) => api.post('/api/cycles', data)
export const updateCycle = (id, data) => api.patch(`/api/cycles/${id}`, data)
export const deleteCycle = (id) => api.delete(`/api/cycles/${id}`)
export const getPredictions = () => api.get('/api/cycles/predictions')
export const logSymptom = (cycleId, data) => api.post(`/api/cycles/${cycleId}/symptoms`, data)