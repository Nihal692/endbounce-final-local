// src/services/ticketService.js
import api from '../utils/api';

export const createTicket = async (data) => {
  return api.post('/tickets/create', data);
};

export const getTickets = () => api.get('/tickets'); // ✅ corrected

export const getTicketById = (ticketId) =>
  api.get(`/tickets/${ticketId}/messages`);

export const updateTicketStatus = async (ticketId, status) => {
  return api.patch(`/tickets/${ticketId}/status`, { status });
};

export const replyToTicket = async (ticketId, formData) => {
  return api.post(`/tickets/${ticketId}/reply`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};
