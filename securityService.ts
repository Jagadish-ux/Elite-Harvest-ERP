import { collection, addDoc, query, where, orderBy, limit, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface SecurityEvent {
  id?: string;
  type: 'failed_login' | 'unauthorized_access' | 'data_breach' | 'suspicious_activity' | 'rate_limit_exceeded';
  userId?: string;
  userEmail?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details?: any;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

export class SecurityService {
  private static instance: SecurityService;
  private static requests = new Map<string, { count: number; resetTime: number }>();

  public static getInstance(): SecurityService {
    if (!SecurityService.instance) {
      SecurityService.instance = new SecurityService();
    }
    return SecurityService.instance;
  }

  // Rate limiting
  static checkRateLimit(
    identifier: string, 
    maxRequests: number = 100, 
    windowMs: number = 60000
  ): boolean {
    const now = Date.now();
    const userRequests = this.requests.get(identifier);

    if (!userRequests || now > userRequests.resetTime) {
      this.requests.set(identifier, { count: 1, resetTime: now + windowMs });
      return true;
    }

    if (userRequests.count >= maxRequests) {
      return false;
    }

    userRequests.count++;
    return true;
  }

  static async enforceRateLimit(userId: string, operation: string): Promise<void> {
    const identifier = `${userId}:${operation}`;
    
    if (!this.checkRateLimit(identifier)) {
      await this.logSecurityEvent({
        type: 'rate_limit_exceeded',
        userId,
        severity: 'medium',
        details: { operation },
        timestamp: new Date()
      });
      throw new Error('Rate limit exceeded. Please try again later.');
    }
  }

  // Input sanitization
  static sanitizeInput(input: string): string {
    if (typeof input !== 'string') return '';
    
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .replace(/[<>]/g, '')
      .trim()
      .substring(0, 1000);
  }

  // XSS protection
  static escapeHtml(unsafe: string): string {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Security event logging
  static async logSecurityEvent(event: Omit<SecurityEvent, 'id'>): Promise<void> {
    try {
      const securityEventData = {
        ...event,
        ipAddress: await this.getClientIP(),
        userAgent: navigator.userAgent,
        createdAt: Timestamp.now(),
      };

      await addDoc(collection(db, 'security_events'), securityEventData);

      // Send alert for critical events
      if (event.severity === 'critical') {
        await this.sendSecurityAlert(event);
      }
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  // Get client IP (simplified - in production use proper service)
  private static async getClientIP(): Promise<string> {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch {
      return 'unknown';
    }
  }

  // Send security alert
  private static async sendSecurityAlert(event: SecurityEvent): Promise<void> {
    console.warn('SECURITY ALERT:', event);
    
    // In production, this would send alerts to:
    // - Security team email
    // - Slack/Teams notification
    // - Security monitoring dashboard
    // - SMS for critical events
  }

  // Validate session
  static validateSession(user: any): boolean {
    if (!user) return false;
    
    // Check session expiry
    const sessionStart = user.metadata?.lastSignInTime;
    if (sessionStart) {
      const sessionAge = Date.now() - new Date(sessionStart).getTime();
      const maxSessionAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (sessionAge > maxSessionAge) {
        return false;
      }
    }
    
    return true;
  }

  // Detect suspicious activity
  static async detectSuspiciousActivity(
    userId: string,
    action: string,
    metadata: any
  ): Promise<void> {
    const recentEvents = await this.getRecentSecurityEvents(userId, 10);
    
    // Check for rapid successive actions
    const recentSameActions = recentEvents.filter(
      event => event.details?.action === action &&
      Date.now() - event.timestamp.getTime() < 60000 // Last minute
    );

    if (recentSameActions.length > 10) {
      await this.logSecurityEvent({
        type: 'suspicious_activity',
        userId,
        severity: 'high',
        details: { action, rapidActions: recentSameActions.length },
        timestamp: new Date()
      });
    }

    // Check for unusual access patterns
    const currentHour = new Date().getHours();
    if (currentHour < 6 || currentHour > 22) {
      await this.logSecurityEvent({
        type: 'suspicious_activity',
        userId,
        severity: 'medium',
        details: { action, outsideBusinessHours: true, hour: currentHour },
        timestamp: new Date()
      });
    }
  }

  // Get recent security events
  private static async getRecentSecurityEvents(
    userId: string,
    limitCount: number = 50
  ): Promise<SecurityEvent[]> {
    try {
      const q = query(
        collection(db, 'security_events'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().createdAt?.toDate() || new Date(),
      })) as SecurityEvent[];
    } catch (error) {
      console.error('Failed to fetch security events:', error);
      return [];
    }
  }

  // Password strength validation
  static validatePasswordStrength(password: string): {
    isStrong: boolean;
    score: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= 8) {
      score += 2;
    } else {
      feedback.push('Password should be at least 8 characters long');
    }

    // Uppercase check
    if (/[A-Z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include at least one uppercase letter');
    }

    // Lowercase check
    if (/[a-z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include at least one lowercase letter');
    }

    // Number check
    if (/\d/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include at least one number');
    }

    // Special character check
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Include at least one special character');
    }

    // Common password check
    const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'letmein'];
    if (commonPasswords.some(common => password.toLowerCase().includes(common))) {
      score -= 2;
      feedback.push('Avoid common passwords');
    }

    return {
      isStrong: score >= 4,
      score: Math.max(0, Math.min(5, score)),
      feedback
    };
  }

  // Data encryption for sensitive fields
  static async encryptSensitiveData(data: string): Promise<string> {
    try {
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(data);
      
      const key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
      
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encryptedBuffer = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        dataBuffer
      );

      const encryptedArray = new Uint8Array(encryptedBuffer);
      const combinedArray = new Uint8Array(iv.length + encryptedArray.length);
      combinedArray.set(iv);
      combinedArray.set(encryptedArray, iv.length);

      return btoa(String.fromCharCode(...combinedArray));
    } catch (error) {
      console.error('Encryption failed:', error);
      return data; // Fallback to unencrypted
    }
  }

  // Data decryption
  static async decryptSensitiveData(encryptedData: string, key: CryptoKey): Promise<string> {
    try {
      const combinedArray = new Uint8Array(
        atob(encryptedData).split('').map(char => char.charCodeAt(0))
      );
      
      const iv = combinedArray.slice(0, 12);
      const encryptedArray = combinedArray.slice(12);

      const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encryptedArray
      );

      const decoder = new TextDecoder();
      return decoder.decode(decryptedBuffer);
    } catch (error) {
      console.error('Decryption failed:', error);
      return encryptedData; // Fallback
    }
  }

  // CSRF token generation
  static generateCSRFToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  // Validate CSRF token
  static validateCSRFToken(token: string, expectedToken: string): boolean {
    return token === expectedToken;
  }
}