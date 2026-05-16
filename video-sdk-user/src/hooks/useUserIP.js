import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_URL } from '../utils/constant';

const useUserIP = () => {
  const [ipAddress, setIpAddress] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchIPAddress = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Try multiple IP services for better reliability
      const ipServices = [
        'https://api.ipify.org?format=json',
        'https://ipapi.co/json/',
        'https://api.ip.sb/geoip',
        'https://ipinfo.io/json',
        `${API_URL}/ip-address`
      ];

      for (const service of ipServices) {
        try {
          const response = await axios.get(service, { timeout: 5000 });
          
          // Extract IP from different response formats
          let ip = null;
          if (response.data.ip) {
            ip = response.data.ip;
          } else if (response.data.query) {
            ip = response.data.query;
          } else if (response.data.ipAddress) {
            ip = response.data.ipAddress;
          }

          if (ip) {
            setIpAddress(ip);
            setIsLoading(false);
            return ip;
          }
        } catch (serviceError) {
          console.log(`IP service ${service} failed:`, serviceError.message);
          continue;
        }
      }

      // If all services fail, throw an error
      throw new Error('Unable to fetch IP address from any service');
      
    } catch (err) {
      console.error('Error fetching IP address:', err);
      setError(err.message);
      setIsLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    fetchIPAddress();
  }, [fetchIPAddress]);

  const refreshIP = useCallback(() => {
    return fetchIPAddress();
  }, [fetchIPAddress]);

  return {
    ipAddress,
    isLoading,
    error,
    refreshIP
  };
};

export default useUserIP;
