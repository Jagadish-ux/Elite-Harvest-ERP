import { useEffect, useRef } from 'react';

interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
}

export class PerformanceMonitor {
  private static metrics: PerformanceMetric[] = [];
  private static observers: PerformanceObserver[] = [];

  static startTiming(name: string): string {
    const id = `${name}_${Date.now()}_${Math.random()}`;
    performance.mark(`${id}_start`);
    return id;
  }

  static endTiming(id: string): number {
    performance.mark(`${id}_end`);
    performance.measure(id, `${id}_start`, `${id}_end`);
    
    const measure = performance.getEntriesByName(id)[0] as PerformanceMeasure;
    const duration = measure.duration;

    // Store metric
    this.metrics.push({
      name: id.split('_')[0],
      value: duration,
      timestamp: Date.now()
    });

    // Keep only last 1000 measurements
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }

    // Clean up performance entries
    performance.clearMarks(`${id}_start`);
    performance.clearMarks(`${id}_end`);
    performance.clearMeasures(id);

    return duration;
  }

  static getMetrics(name?: string): PerformanceMetric[] {
    if (name) {
      return this.metrics.filter(m => m.name === name);
    }
    return this.metrics;
  }

  static getAverageTime(name: string): number {
    const nameMetrics = this.metrics.filter(m => m.name === name);
    if (nameMetrics.length === 0) return 0;
    
    const sum = nameMetrics.reduce((acc, metric) => acc + metric.value, 0);
    return sum / nameMetrics.length;
  }

  static initWebVitalsMonitoring(): void {
    // LCP monitoring
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.metrics.push({
        name: 'LCP',
        value: lastEntry.startTime,
        timestamp: Date.now()
      });
    });
    lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
    this.observers.push(lcpObserver);

    // FID monitoring
    const fidObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        this.metrics.push({
          name: 'FID',
          value: (entry as any).processingStart - entry.startTime,
          timestamp: Date.now()
        });
      });
    });
    fidObserver.observe({ entryTypes: ['first-input'] });
    this.observers.push(fidObserver);

    // CLS monitoring
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      });
      
      this.metrics.push({
        name: 'CLS',
        value: clsValue,
        timestamp: Date.now()
      });
    });
    clsObserver.observe({ entryTypes: ['layout-shift'] });
    this.observers.push(clsObserver);
  }

  static cleanup(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}

// Hook for component performance monitoring
export const usePerformanceMonitoring = (componentName: string) => {
  const renderStartTime = useRef<string | null>(null);
  const mountTime = useRef<number>(0);

  useEffect(() => {
    // Track component mount time
    mountTime.current = Date.now();
    renderStartTime.current = PerformanceMonitor.startTiming(`${componentName}_render`);

    return () => {
      // Track component unmount
      if (renderStartTime.current) {
        PerformanceMonitor.endTiming(renderStartTime.current);
      }
    };
  }, [componentName]);

  const trackUserAction = (actionName: string) => {
    const timingId = PerformanceMonitor.startTiming(`${componentName}_${actionName}`);
    
    return () => {
      PerformanceMonitor.endTiming(timingId);
    };
  };

  const getComponentMetrics = () => {
    return PerformanceMonitor.getMetrics(componentName);
  };

  return {
    trackUserAction,
    getComponentMetrics,
    mountTime: mountTime.current
  };
};

// Hook for monitoring database operations
export const useDatabasePerformance = () => {
  const trackQuery = (operation: string, collection: string) => {
    const timingId = PerformanceMonitor.startTiming(`db_${operation}_${collection}`);
    
    return () => {
      const duration = PerformanceMonitor.endTiming(timingId);
      
      // Log slow queries
      if (duration > 1000) {
        console.warn(`Slow database operation: ${operation} on ${collection} took ${duration}ms`);
      }
      
      return duration;
    };
  };

  const getDatabaseMetrics = () => {
    return PerformanceMonitor.getMetrics().filter(m => m.name.startsWith('db_'));
  };

  return {
    trackQuery,
    getDatabaseMetrics
  };
};

// Hook for monitoring user interactions
export const useUserInteractionMonitoring = () => {
  const trackClick = (elementName: string) => {
    const timingId = PerformanceMonitor.startTiming(`click_${elementName}`);
    
    return () => {
      PerformanceMonitor.endTiming(timingId);
    };
  };

  const trackFormSubmission = (formName: string) => {
    const timingId = PerformanceMonitor.startTiming(`form_${formName}`);
    
    return () => {
      PerformanceMonitor.endTiming(timingId);
    };
  };

  const trackNavigation = (fromPage: string, toPage: string) => {
    const timingId = PerformanceMonitor.startTiming(`nav_${fromPage}_to_${toPage}`);
    
    return () => {
      PerformanceMonitor.endTiming(timingId);
    };
  };

  return {
    trackClick,
    trackFormSubmission,
    trackNavigation
  };
};

// Initialize performance monitoring
export const initializePerformanceMonitoring = () => {
  // Initialize Web Vitals monitoring
  PerformanceMonitor.initWebVitalsMonitoring();

  // Track page load performance
  window.addEventListener('load', () => {
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    PerformanceMonitor.metrics.push(
      {
        name: 'page_load',
        value: navigationEntry.loadEventEnd - navigationEntry.loadEventStart,
        timestamp: Date.now()
      },
      {
        name: 'dom_content_loaded',
        value: navigationEntry.domContentLoadedEventEnd - navigationEntry.domContentLoadedEventStart,
        timestamp: Date.now()
      }
    );
  });

  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    PerformanceMonitor.cleanup();
  });
};