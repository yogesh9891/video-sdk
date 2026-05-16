import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { storeReferrerData } from './referrerTracking';

const TRACKING_STORAGE_KEY = 'url_tracking_params';
const SOURCE_PARAM_KEY = 'source';
const UTM_SOURCE_KEY = 'utm_source';
const UTM_MEDIUM_KEY = 'utm_medium';
const UTM_CAMPAIGN_KEY = 'utm_campaign';
const UTM_TERM_KEY = 'utm_term';
const UTM_CONTENT_KEY = 'utm_content';

// Valid source values
const VALID_SOURCES = [
  'Whatsapp',
  'Website Organic',
  'Social Media Organic',
  'Social Media Paid',
  'Website Paid',
  'Test'
];

/**
 * Manual parsing of URL parameters as fallback
 * @param {string} url - The URL to parse
 * @returns {Object} - Parsed parameters object
 */
const manualParseUrlParams = (url) => {
  try {
    const params = {};
    
    // Extract query string
    let queryString = '';
    
    if (url.includes('?')) {
      queryString = url.split('?')[1];
      // Remove fragment if present
      if (queryString.includes('#')) {
        queryString = queryString.split('#')[0];
      }
    } else {
      return {};
    }
    
    // Parse query string manually
    const pairs = queryString.split('&');
    for (const pair of pairs) {
      if (pair) {
        const [key, value = ''] = pair.split('=');
        if (key) {
          params[decodeURIComponent(key)] = decodeURIComponent(value);
        }
      }
    }
    
    return params;
  } catch (error) {
    console.error('❌ Error in manual parsing:', error.message);
    return {};
  }
};

/**
 * Parse URL parameters from a URL string
 * @param {string} url - The URL to parse
 * @returns {Object} - Parsed parameters object
 */
export const parseUrlParams = (url) => {
  if (!url || typeof url !== 'string') {
    console.log('❌ Invalid URL provided:', url);
    return {};
  }

  try {
    console.log('🔄 Original URL:', url);
    
    // Comprehensive URL cleaning
    let cleanedUrl = url
      .trim()
      .replace(/"$/, '') // Remove trailing quotes
      .replace(/^"/, '') // Remove leading quotes
      .replace(/\\/g, '') // Remove backslashes
      .replace(/\s+/g, '') // Remove whitespace
      .replace(/\[/g, '') // Remove square brackets
      .replace(/\]/g, '');

    console.log('🔄 Cleaned URL:', cleanedUrl);

    // Handle different URL formats
    let urlToParse;
    
    if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')) {
      // Standard HTTP URLs
      urlToParse = cleanedUrl;
    } else if (cleanedUrl.includes('://')) {
      // Custom scheme URLs (vedicmeet://, myapp://, etc.)
      const [scheme, rest] = cleanedUrl.split('://');
      const queryIndex = rest.indexOf('?');
      
      if (queryIndex !== -1) {
        // Has query parameters
        const query = rest.substring(queryIndex + 1);
        console.log('🔄 Query:', query);
        urlToParse = `http://dummy.com?${query}`;
      } else {
        // No query parameters, just path
        return {};
      }
    } else if (cleanedUrl.includes('?')) {
      // URLs without scheme but with query params
      const queryPart = cleanedUrl.split('?')[1];
      urlToParse = `http://dummy.com?${queryPart}`;
    } else {
      // No query parameters
      return {};
    }

    const urlObj = new URL(urlToParse);
    const params = {};

    console.log('🔄 URL Object:', urlObj);
    // Parse all query parameters
    urlObj.searchParams.forEach((value, key) => {
      params[key] = value;
      console.log(`📝 Found param: ${key}=${value}`);
    });

    console.log('🔄 All extracted params:', params);
    return params;

  } catch (error) {
    console.error('❌ Error parsing URL:', error.message);
    console.error('❌ Problematic URL:', url);
    
    // Try manual parsing as last resort
    return manualParseUrlParams(url);
  }
};

/**
 * Normalize source parameter - just trim and return as-is
 * @param {string} source - Source value from URL
 * @returns {string|null} - Trimmed source or null
 */
export const normalizeSource = (source) => {
  if (!source) return null;
  return source.trim();
};

/**
 * Determine source from URL parameters
 * Priority: source > utm_source > utm_medium
 * @param {Object} params - URL parameters
 * @returns {string|null} - Determined source or null
 */
export const determineSource = (params) => {
  // Priority 1: Direct source parameter
  console.log('🔄 Source parameter:', params[SOURCE_PARAM_KEY], params);
  if (params[SOURCE_PARAM_KEY]) {
    return normalizeSource(params[SOURCE_PARAM_KEY]);
  }

  // Priority 2: UTM source parameter - return as-is
  if (params[UTM_SOURCE_KEY]) {
    return normalizeSource(params[UTM_SOURCE_KEY]);
  }

  // Priority 3: UTM medium parameter - return as-is
  if (params[UTM_MEDIUM_KEY]) {
    return normalizeSource(params[UTM_MEDIUM_KEY]);
  }

  return null;
};

/**
 * Extract and store tracking parameters from URL
 * @param {string} url - The URL to extract parameters from
 * @returns {Promise<Object>} - Tracking parameters object
 */
export const extractAndStoreTrackingParams = async (url) => {
  try {
    const params = parseUrlParams(url);
    
    // Get source from params (checks source, utm_source, utm_medium) - store as-is
    const source = determineSource(params) || null;
    
    const trackingParams = {
      source: source,
      utm_source: params[UTM_SOURCE_KEY] || null,
      utm_medium: params[UTM_MEDIUM_KEY] || null,
      utm_campaign: params[UTM_CAMPAIGN_KEY] || null,
      utm_term: params[UTM_TERM_KEY] || null,
      utm_content: params[UTM_CONTENT_KEY] || null,
      original_url: url,
      timestamp: new Date().toISOString(),
      ...params // Include all other parameters
    };

    if(trackingParams.click_id) {
      await AsyncStorage.setItem('referrer_click_id', `${trackingParams.click_id}`);
      await storeReferrerData(trackingParams);

    }
    // Store in AsyncStorage
    await AsyncStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(trackingParams));
    

    console.log('Tracking parameters stored:', trackingParams);
    return trackingParams;
  } catch (error) {
    console.error('Error extracting tracking params:', error);
    return null;
  }
};

/**
 * Get stored tracking parameters
 * @returns {Promise<Object|null>} - Stored tracking parameters or null
 */
export const getStoredTrackingParams = async () => {
  try {
    const stored = await AsyncStorage.getItem(TRACKING_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return null;
  } catch (error) {
    console.error('Error getting stored tracking params:', error);
    return null;
  }
};

/**
 * Clear stored tracking parameters
 * @returns {Promise<void>}
 */
export const clearStoredTrackingParams = async () => {
  try {
    await AsyncStorage.removeItem(TRACKING_STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing tracking params:', error);
  }
};

/**
 * Get initial URL when app launches
 * @returns {Promise<string|null>} - Initial URL or null
 */
export const getInitialUrl = async () => {
  try {
    const url = await Linking.getInitialURL();
    return url;
  } catch (error) {
    console.error('Error getting initial URL:', error);
    return null;
  }
};

/**
 * Initialize URL tracking - should be called on app launch
 * @returns {Promise<Object|null>} - Tracking parameters or null
 */
export const initializeUrlTracking = async () => {
  try {
    // Get initial URL
    const initialUrl = await getInitialUrl();
    
    if (initialUrl) {
      const params = await extractAndStoreTrackingParams(initialUrl);
      
      // Also store referrer data if it's a deep link with tracking params
      if (params && (params.source || params.utm_source || params.click_id)) {
        await storeReferrerData({
          ...params,
          source_type: 'deep_link'
        });
      }
      
      return params;
    }

    // Check if we already have stored params
    const storedParams = await getStoredTrackingParams();
    return storedParams;
  } catch (error) {
    console.error('Error initializing URL tracking:', error);
    return null;
  }
};

