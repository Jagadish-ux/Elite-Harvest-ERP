import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PerformanceMonitor } from '../../hooks/usePerformanceMonitoring';
import Dashboard from '../../pages/Dashboard';
import Products from '../../pages/Products';

// Mock dependencies
vi.mock('../../hooks/useFirestore', () => ({
  useFirestore: () => ({
    data: [],
    loading: false,
    error: null,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn()
  })
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { id: 'test', name: 'Test', role: 'admin' },
    loading: false
  })
}));

describe('Performance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear performance metrics
    PerformanceMonitor.getMetrics().length = 0;
  });

  describe('Component Rendering Performance', () => {
    it('should render Dashboard within performance budget', () => {
      const startTime = performance.now();
      
      render(<Dashboard />);
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within 100ms
      expect(renderTime).toBeLessThan(100);
    });

    it('should render Products page efficiently', () => {
      const startTime = performance.now();
      
      render(<Products />);
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within 100ms
      expect(renderTime).toBeLessThan(100);
    });

    it('should handle large datasets efficiently', () => {
      // Create large dataset
      const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
        id: `item-${i}`,
        name: `Product ${i}`,
        category: 'Test',
        unit: 'kg',
        pricePerUnit: 100,
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      // Mock useFirestore to return large dataset
      vi.doMock('../../hooks/useFirestore', () => ({
        useFirestore: () => ({
          data: largeDataset,
          loading: false,
          error: null
        })
      }));

      const startTime = performance.now();
      render(<Products />);
      const endTime = performance.now();

      // Should still render efficiently with large dataset
      expect(endTime - startTime).toBeLessThan(500);
    });
  });

  describe('Performance Monitoring', () => {
    it('should track timing correctly', () => {
      const timingId = PerformanceMonitor.startTiming('test_operation');
      
      // Simulate some work
      const start = Date.now();
      while (Date.now() - start < 10) {
        // Busy wait for 10ms
      }
      
      const duration = PerformanceMonitor.endTiming(timingId);
      
      expect(duration).toBeGreaterThan(5);
      expect(duration).toBeLessThan(50);
    });

    it('should store and retrieve metrics', () => {
      const timingId = PerformanceMonitor.startTiming('test_metric');
      PerformanceMonitor.endTiming(timingId);
      
      const metrics = PerformanceMonitor.getMetrics('test_metric');
      expect(metrics.length).toBe(1);
      expect(metrics[0].name).toBe('test_metric');
    });

    it('should calculate average times correctly', () => {
      // Add multiple measurements
      for (let i = 0; i < 5; i++) {
        const timingId = PerformanceMonitor.startTiming('avg_test');
        // Simulate work
        const start = Date.now();
        while (Date.now() - start < 5) {}
        PerformanceMonitor.endTiming(timingId);
      }
      
      const avgTime = PerformanceMonitor.getAverageTime('avg_test');
      expect(avgTime).toBeGreaterThan(0);
      expect(avgTime).toBeLessThan(50);
    });

    it('should limit stored metrics', () => {
      // Add more than the limit
      for (let i = 0; i < 1100; i++) {
        const timingId = PerformanceMonitor.startTiming(`test_${i}`);
        PerformanceMonitor.endTiming(timingId);
      }
      
      const allMetrics = PerformanceMonitor.getMetrics();
      expect(allMetrics.length).toBeLessThanOrEqual(1000);
    });
  });

  describe('Memory Management', () => {
    it('should clean up performance entries', () => {
      const timingId = PerformanceMonitor.startTiming('cleanup_test');
      PerformanceMonitor.endTiming(timingId);
      
      // Performance entries should be cleaned up
      const marks = performance.getEntriesByType('mark');
      const measures = performance.getEntriesByType('measure');
      
      // Should not contain our test entries
      expect(marks.find(m => m.name.includes('cleanup_test'))).toBeUndefined();
      expect(measures.find(m => m.name.includes('cleanup_test'))).toBeUndefined();
    });
  });

  describe('Web Vitals Monitoring', () => {
    it('should initialize web vitals monitoring', () => {
      // Mock PerformanceObserver
      const mockObserver = vi.fn();
      global.PerformanceObserver = vi.fn().mockImplementation(() => ({
        observe: mockObserver,
        disconnect: vi.fn()
      }));

      PerformanceMonitor.initWebVitalsMonitoring();
      
      expect(global.PerformanceObserver).toHaveBeenCalledTimes(3); // LCP, FID, CLS
    });
  });

  describe('Resource Optimization', () => {
    it('should handle bundle analysis', () => {
      // Create mock script elements
      const script1 = document.createElement('script');
      script1.src = '/assets/index.js';
      script1.async = true;
      document.head.appendChild(script1);

      const script2 = document.createElement('script');
      script2.src = '/assets/vendor.js';
      script2.defer = true;
      document.head.appendChild(script2);

      // Mock function to analyze bundle
      const analyzeBundleSize = () => {
        const scripts = document.querySelectorAll('script[src]');
        return {
          scriptCount: scripts.length,
          scripts: Array.from(scripts).map(script => ({
            src: script.getAttribute('src'),
            async: script.hasAttribute('async'),
            defer: script.hasAttribute('defer')
          }))
        };
      };

      const analysis = analyzeBundleSize();
      
      expect(analysis.scriptCount).toBeGreaterThanOrEqual(2);
      expect(analysis.scripts.some(s => s.async)).toBe(true);
      expect(analysis.scripts.some(s => s.defer)).toBe(true);

      // Cleanup
      script1.remove();
      script2.remove();
    });
  });

  describe('Memory Usage Monitoring', () => {
    it('should monitor memory usage when available', () => {
      // Mock performance.memory
      const mockMemory = {
        usedJSHeapSize: 50000000,  // 50MB
        totalJSHeapSize: 100000000, // 100MB
        jsHeapSizeLimit: 2000000000 // 2GB
      };

      Object.defineProperty(performance, 'memory', {
        value: mockMemory,
        configurable: true
      });

      const monitorMemoryUsage = () => {
        if ('memory' in performance) {
          const memory = (performance as any).memory;
          return {
            usedJSHeapSize: memory.usedJSHeapSize,
            totalJSHeapSize: memory.totalJSHeapSize,
            jsHeapSizeLimit: memory.jsHeapSizeLimit,
            usagePercentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
          };
        }
        return null;
      };

      const memoryInfo = monitorMemoryUsage();
      
      expect(memoryInfo).not.toBeNull();
      expect(memoryInfo?.usagePercentage).toBe(2.5); // 50MB / 2GB * 100
    });

    it('should handle missing memory API', () => {
      // Remove memory property
      const originalMemory = (performance as any).memory;
      delete (performance as any).memory;

      const monitorMemoryUsage = () => {
        if ('memory' in performance) {
          const memory = (performance as any).memory;
          return {
            usedJSHeapSize: memory.usedJSHeapSize,
            usagePercentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
          };
        }
        return null;
      };

      const memoryInfo = monitorMemoryUsage();
      expect(memoryInfo).toBeNull();

      // Restore
      (performance as any).memory = originalMemory;
    });
  });

  describe('Performance Budget Validation', () => {
    it('should validate performance budget', () => {
      // Add some test metrics
      PerformanceMonitor.getMetrics().push(
        { name: 'LCP', value: 2000, timestamp: Date.now() },
        { name: 'FID', value: 80, timestamp: Date.now() },
        { name: 'CLS', value: 0.05, timestamp: Date.now() }
      );

      const checkPerformanceBudget = () => {
        const budget = {
          maxLCP: 2500,
          maxFID: 100,
          maxCLS: 0.1
        };

        const violations: string[] = [];
        const lcpMetrics = PerformanceMonitor.getMetrics('LCP');
        const fidMetrics = PerformanceMonitor.getMetrics('FID');
        const clsMetrics = PerformanceMonitor.getMetrics('CLS');

        if (lcpMetrics.length > 0) {
          const avgLCP = lcpMetrics.reduce((sum, m) => sum + m.value, 0) / lcpMetrics.length;
          if (avgLCP > budget.maxLCP) {
            violations.push(`LCP exceeds budget: ${avgLCP}ms > ${budget.maxLCP}ms`);
          }
        }

        return { passed: violations.length === 0, violations };
      };

      const result = checkPerformanceBudget();
      expect(result.passed).toBe(true);
      expect(result.violations).toHaveLength(0);
    });
  });
});