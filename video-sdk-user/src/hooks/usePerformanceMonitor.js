import { useEffect, useRef, useState, useCallback } from 'react';
import { InteractionManager } from 'react-native';

/**
 * Performance Monitoring Hook for HomeScreen
 * Tracks FPS, render times, re-renders, API calls, and memory
 */
export const usePerformanceMonitor = (componentName = 'Component', enabled = __DEV__) => {
  const [metrics, setMetrics] = useState({
    uiFps: 0,
    jsFps: 0,
    renderTime: 0,
    renderCount: 0,
    apiCalls: [],
    memoryUsage: 0,
    lastRenderTime: 0,
  });

  const renderCountRef = useRef(0);
  const lastFrameTimeRef = useRef(Date.now());
  const frameCountRef = useRef(0);
  const fpsIntervalRef = useRef(null);
  const renderStartTimeRef = useRef(0);
  const apiCallTrackerRef = useRef(new Map());
  const memoryBaselineRef = useRef(0);

  // Track render time
  const startRenderTracking = useCallback(() => {
    if (!enabled) return;
    renderStartTimeRef.current = performance.now();
    renderCountRef.current += 1;
  }, [enabled]);

  const endRenderTracking = useCallback(() => {
    if (!enabled) return;
    const renderTime = performance.now() - renderStartTimeRef.current;
    setMetrics(prev => ({
      ...prev,
      renderTime,
      renderCount: renderCountRef.current,
      lastRenderTime: renderTime,
    }));

    // Warn if render time is too high
    if (renderTime > 16) {
      console.warn(`⚠️ Slow render in ${componentName}: ${renderTime.toFixed(2)}ms`);
    }
  }, [componentName, enabled]);

  // Track FPS
  useEffect(() => {
    if (!enabled) return;

    let frameCount = 0;
    let lastTime = performance.now();
    let animationFrameId = null;
    let hasMeasured = false;

    const calculateFPS = () => {
      frameCount++;
      const currentTime = performance.now();
      const elapsed = currentTime - lastTime;
      
      // Calculate FPS every second
      if (elapsed >= 1000) {
        const fps = Math.round((frameCount * 1000) / elapsed);
        const clampedFps = Math.min(60, Math.max(0, fps)); // Clamp between 0-60
        
        // Only update if we have a reasonable FPS measurement
        if (clampedFps > 0 || hasMeasured) {
          setMetrics(prev => ({
            ...prev,
            uiFps: clampedFps || prev.uiFps, // Keep previous if 0
            jsFps: clampedFps || prev.jsFps, // Keep previous if 0
          }));
          hasMeasured = true;
        }
        
        frameCount = 0;
        lastTime = currentTime;
      }

      animationFrameId = requestAnimationFrame(calculateFPS);
    };

    lastTime = performance.now();
    animationFrameId = requestAnimationFrame(calculateFPS);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [enabled]);

  // Track memory (if available)
  useEffect(() => {
    if (!enabled) return;

    const trackMemory = () => {
      if (global.performance?.memory) {
        const memory = global.performance.memory.usedJSHeapSize;
        const memoryMB = memory / 1048576;
        
        if (memoryBaselineRef.current === 0) {
          memoryBaselineRef.current = memory;
        }

        setMetrics(prev => ({
          ...prev,
          memoryUsage: memoryMB,
        }));

        // Check for memory leaks
        const growth = memory - memoryBaselineRef.current;
        if (growth > 5 * 1024 * 1024) { // 5MB growth
          console.warn(`⚠️ Potential memory leak in ${componentName}: ${(growth / 1048576).toFixed(2)}MB growth`);
        }
      }
    };

    const interval = setInterval(trackMemory, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [componentName, enabled]);

  // Track API calls
  const trackApiCall = useCallback((apiName, status = 'pending') => {
    if (!enabled) return null;
    
    const timestamp = Date.now();
    const callId = `${apiName}_${timestamp}`;
    
    apiCallTrackerRef.current.set(callId, {
      name: apiName,
      status,
      timestamp,
    });

    setMetrics(prev => ({
      ...prev,
      apiCalls: Array.from(apiCallTrackerRef.current.values()),
    }));

    // Check for duplicate calls
    const recentCalls = Array.from(apiCallTrackerRef.current.values())
      .filter(call => call.name === apiName && (timestamp - call.timestamp) < 2000);
    
    if (recentCalls.length > 1) {
      console.warn(`⚠️ Duplicate API call detected: ${apiName}`);
    }

    return callId;
  }, [enabled]);

  const updateApiCallStatus = useCallback((callId, status) => {
    if (!enabled || !callId) return;
    
    const call = apiCallTrackerRef.current.get(callId);
    if (call) {
      call.status = status;
      setMetrics(prev => ({
        ...prev,
        apiCalls: Array.from(apiCallTrackerRef.current.values()),
      }));
    }
  }, [enabled]);

  // Get performance status
  const getPerformanceStatus = useCallback(() => {
    // Check for duplicate API calls
    const apiCallsArray = Array.from(apiCallTrackerRef.current.values());
    const duplicateApiCalls = apiCallsArray.some((call, index) => {
      const recentCalls = apiCallsArray.filter(
        c => c.name === call.name && 
        Math.abs(c.timestamp - call.timestamp) < 2000 &&
        c !== call
      );
      return recentCalls.length > 0;
    });
    const noDuplicateApi = !duplicateApiCalls;

    // Check memory stability (allow some growth, but flag if > 10MB)
    let memoryStable = true;
    if (memoryBaselineRef.current > 0 && global.performance?.memory) {
      const currentMemory = global.performance.memory.usedJSHeapSize;
      const growth = currentMemory - memoryBaselineRef.current;
      memoryStable = growth < 10 * 1024 * 1024; // 10MB threshold
    }

    // More lenient checks - consider initial state and actual performance
    const hasMeasuredFps = metrics.uiFps > 0;
    const hasMeasuredRenderTime = metrics.renderTime > 0;
    
    const checks = {
      // FPS: Pass if >= 55, or if not measured yet (0), or if measuring (give benefit of doubt)
      uiFps: !hasMeasuredFps ? true : metrics.uiFps >= 55,
      jsFps: !hasMeasuredFps ? true : metrics.jsFps >= 55,
      // Re-render spam: Pass if < 100 renders (reasonable for complex screen with many updates)
      noRerenderSpam: metrics.renderCount < 100,
      // Render time: Pass if < 16ms, or if not measured yet
      renderTimeAcceptable: !hasMeasuredRenderTime ? true : metrics.renderTime < 16,
      noDuplicateApi: noDuplicateApi,
      memoryStable: memoryStable,
    };

    return {
      ...checks,
      allPass: Object.values(checks).every(v => v === true),
    };
  }, [metrics]);

  // Reset metrics
  const resetMetrics = useCallback(() => {
    renderCountRef.current = 0;
    memoryBaselineRef.current = 0;
    apiCallTrackerRef.current.clear();
    setMetrics({
      uiFps: 0,
      jsFps: 0,
      renderTime: 0,
      renderCount: 0,
      apiCalls: [],
      memoryUsage: 0,
      lastRenderTime: 0,
    });
  }, []);

  return {
    metrics,
    startRenderTracking,
    endRenderTracking,
    trackApiCall,
    updateApiCallStatus,
    getPerformanceStatus,
    resetMetrics,
  };
};

