import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AiUsageContext = createContext();

export const AiUsageProvider = ({ children }) => {
  const [aiQuota, setAiQuota] = useState({ aiUsageCount: 0, aiUsageLimit: 20 });

  const fetchAiUsage = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/billing/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAiQuota(res.data);
    } catch (err) {
      console.error("Failed to fetch AI usage:", err);
    }
  };

  useEffect(() => {
    fetchAiUsage();
  }, []);

  // Expose the state and a function to manually update it
  return (
    <AiUsageContext.Provider value={{ aiQuota, setAiQuota, fetchAiUsage }}>
      {children}
    </AiUsageContext.Provider>
  );
};

export const useAiUsage = () => useContext(AiUsageContext); 