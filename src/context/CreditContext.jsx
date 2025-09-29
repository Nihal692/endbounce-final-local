import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { getCredits } from '../services/authService';

const CreditContext = createContext();

export const CreditProvider = ({ children }) => {
  const { user } = useAuth();
  const [credits, setCredits] = useState({
    total: 0,
    used: 0,
    remaining: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchCredits = async () => {
    if (!user?.id) return;
    
     if (user.role === 'superadmin') {
    setCredits({
      total: 0,
      used: 0,
      remaining: 0
    });
    setIsLoading(false);
    return;
  }

    try {
      setIsLoading(true);
      const data = await getCredits(user.id);
      setCredits({
        total: data.total_credits,
        used: data.used_credits,
        remaining: data.total_credits - data.used_credits
      });
    } catch (error) {
      console.error('Failed to fetch credits:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchCredits();
      // Set up polling every 30 seconds
      const interval = setInterval(fetchCredits, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.id]);

  return (
    <CreditContext.Provider value={{ credits, fetchCredits, isLoading }}>
      {children}
    </CreditContext.Provider>
  );
};

export const useCredit = () => useContext(CreditContext);