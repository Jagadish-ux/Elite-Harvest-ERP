import { collection, addDoc, query, orderBy, limit, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { AuditLog } from '../types/audit';

export class AuditService {
  private static instance: AuditService;

  public static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  async logAction(
    userId: string,
    userEmail: string,
    userName: string,
    action: AuditLog['action'],
    collectionName: string,
    documentId?: string,
    changes?: any
  ): Promise<void> {
    try {
      const auditData = {
        userId,
        userEmail,
        userName,
        action,
        collection: collectionName,
        documentId,
        changes,
        metadata: {
          userAgent: navigator.userAgent,
          timestamp: new Date(),
        },
        createdAt: Timestamp.now(),
      };

      await addDoc(collection(db, 'audit_logs'), auditData);
    } catch (error) {
      console.error('Failed to log audit action:', error);
      // Don't throw error to avoid breaking the main operation
    }
  }

  async getRecentLogs(limitCount: number = 50): Promise<AuditLog[]> {
    try {
      const q = query(
        collection(db, 'audit_logs'),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        metadata: {
          ...doc.data().metadata,
          timestamp: doc.data().metadata?.timestamp?.toDate() || new Date(),
        }
      })) as AuditLog[];
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      return [];
    }
  }
}