import { collection, addDoc, query, where, orderBy, limit, getDocs, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { SystemNotification } from '../types/audit';

export class NotificationService {
  private static instance: NotificationService;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async createNotification(
    type: SystemNotification['type'],
    title: string,
    message: string,
    userId?: string,
    actionUrl?: string,
    actionText?: string,
    expiresAt?: Date
  ): Promise<void> {
    try {
      const notificationData = {
        type,
        title,
        message,
        userId: userId || null,
        actionUrl,
        actionText,
        read: false,
        createdAt: Timestamp.now(),
        ...(expiresAt && { expiresAt: Timestamp.fromDate(expiresAt) }),
      };

      await addDoc(collection(db, 'notifications'), notificationData);
    } catch (error) {
      console.error('Failed to create notification:', error);
    }
  }

  async getUserNotifications(userId: string, limitCount: number = 20): Promise<SystemNotification[]> {
    try {
      // Try the optimized query first (requires composite index)
      try {
        const q = query(
          collection(db, 'notifications'),
          where('userId', 'in', [userId, null]), // User-specific or system-wide
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
        
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          expiresAt: doc.data().expiresAt?.toDate(),
        })) as SystemNotification[];
      } catch (indexError) {
        // Fallback: Use simpler query without composite index
        console.warn('Composite index not available, using fallback query:', indexError);
        
        // Get user-specific notifications
        const userQuery = query(
          collection(db, 'notifications'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(Math.floor(limitCount / 2))
        );
        
        // Get system-wide notifications
        const systemQuery = query(
          collection(db, 'notifications'),
          where('userId', '==', null),
          orderBy('createdAt', 'desc'),
          limit(Math.floor(limitCount / 2))
        );
        
        const [userSnapshot, systemSnapshot] = await Promise.all([
          getDocs(userQuery),
          getDocs(systemQuery)
        ]);
        
        const userNotifications = userSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          expiresAt: doc.data().expiresAt?.toDate(),
        })) as SystemNotification[];
        
        const systemNotifications = systemSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          expiresAt: doc.data().expiresAt?.toDate(),
        })) as SystemNotification[];
        
        // Combine and sort by createdAt
        const allNotifications = [...userNotifications, ...systemNotifications];
        return allNotifications
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(0, limitCount);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      return [];
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        readAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }

  async createLowStockAlert(itemName: string, currentStock: number, unit: string): Promise<void> {
    await this.createNotification(
      'warning',
      'Low Stock Alert',
      `${itemName} is running low: ${currentStock} ${unit} remaining`,
      null, // System-wide notification
      '/inventory',
      'View Inventory'
    );
  }

  async createOverduePaymentAlert(customerName: string, amount: number, daysOverdue: number): Promise<void> {
    await this.createNotification(
      'error',
      'Overdue Payment',
      `${customerName} has overdue payment of ₹${amount.toLocaleString('en-IN')} (${daysOverdue} days overdue)`,
      null,
      '/sales',
      'View Sales'
    );
  }

  async createAIInsightAlert(title: string, description: string, priority: string): Promise<void> {
    await this.createNotification(
      priority === 'critical' ? 'error' : priority === 'high' ? 'warning' : 'info',
      `AI Insight: ${title}`,
      description,
      null,
      '/dashboard',
      'View Dashboard'
    );
  }
}