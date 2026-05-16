/**
 * API Wrapper - Unified API call handler
 * 
 * Replaces duplicate error handling pattern across all controller files.
 * Provides consistent error handling and response format.
 * 
 * Usage:
 * import { api } from './api-wrapper';
 * 
 * export const login = async (data) => api.post('/auth/send-otp', data);
 * export const consultantList = async () => api.get('/user/cons/get-list');
 */

import axiosInstance from "../axios";

/**
 * Unified API call wrapper with consistent error handling
 * @param {string} method - HTTP method ('get', 'post', 'put', 'delete', 'patch')
 * @param {string} endpoint - API endpoint
 * @param {object|null} data - Request data (body for POST/PUT, params for GET)
 * @param {object} options - Additional axios options
 * @returns {Promise<object>} Response object with {success, message, data}
 */
export const apiCall = async (method, endpoint, data = null, options = {}) => {
    try {
        let response;
        
        // Handle different HTTP methods
        switch (method.toLowerCase()) {
            case 'get':
                response = await axiosInstance.get(endpoint, {
                    params: data,
                    ...options
                });
                break;
            case 'post':
                response = await axiosInstance.post(endpoint, data, options);
                break;
            case 'put':
                response = await axiosInstance.put(endpoint, data, options);
                break;
            case 'patch':
                response = await axiosInstance.patch(endpoint, data, options);
                break;
            case 'delete':
                response = await axiosInstance.delete(endpoint, {
                    params: data,
                    ...options
                });
                break;
            default:
                throw new Error(`Unsupported HTTP method: ${method}`);
        }
        
        return response;
    } catch (error) {
        // Log error for debugging (optional, can be disabled via options)
        if (options.logError !== false) {
            console.log(`API Error [${method.toUpperCase()} ${endpoint}]:`, error);
        }
        
        // Return consistent error format matching existing pattern
        return {
            success: false,
            message: error?.response?.data?.message || error?.message || 'Request failed',
            data: error?.response?.data?.data || {}
        };
    }
};

/**
 * Convenience methods for common HTTP methods
 * Provides cleaner API: api.get(), api.post(), etc.
 */
export const api = {
    get: (endpoint, params = null, options = {}) => 
        apiCall('get', endpoint, params, options),
    
    post: (endpoint, data = null, options = {}) => 
        apiCall('post', endpoint, data, options),
    
    put: (endpoint, data = null, options = {}) => 
        apiCall('put', endpoint, data, options),
    
    patch: (endpoint, data = null, options = {}) => 
        apiCall('patch', endpoint, data, options),
    
    delete: (endpoint, params = null, options = {}) => 
        apiCall('delete', endpoint, params, options),
};

