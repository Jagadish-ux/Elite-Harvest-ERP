import { useState, useEffect } from 'react';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from '../config/firebase';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { AuditService } from '../services/auditService';
import { DataQualityService } from '../services/dataQualityService';

// Helper function to ensure numeric values are properly parsed
const parseNumber = (value: any): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

export const useFirestore = <T>(collectionName: string) => {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 50; // Items per page
  
  const { currentUser } = useAuth();
  const auditService = AuditService.getInstance();
  const dataQualityService = DataQualityService.getInstance();

  useEffect(() => {
    const q = query(
      collection(db, collectionName),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          // Convert Firestore timestamps to Date objects
          createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
          updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt,
          date: doc.data().date?.toDate?.() || doc.data().date,
          dueDate: doc.data().dueDate?.toDate?.() || doc.data().dueDate,
          checkIn: doc.data().checkIn?.toDate?.() || doc.data().checkIn,
          checkOut: doc.data().checkOut?.toDate?.() || doc.data().checkOut,
          joinDate: doc.data().joinDate?.toDate?.() || doc.data().joinDate,
          saleDate: doc.data().saleDate?.toDate?.() || doc.data().saleDate,
          dispatchDate: doc.data().dispatchDate?.toDate?.() || doc.data().dispatchDate,
          completedDate: doc.data().completedDate?.toDate?.() || doc.data().completedDate,
          lastRestocked: doc.data().lastRestocked?.toDate?.() || doc.data().lastRestocked,
          // Parse numeric fields to ensure they are numbers
          gradeA: parseNumber(doc.data().gradeA),
          gradeB: parseNumber(doc.data().gradeB),
          rejected: parseNumber(doc.data().rejected),
          quantity: parseNumber(doc.data().quantity),
          pricePerUnit: parseNumber(doc.data().pricePerUnit),
          priceGradeA: parseNumber(doc.data().priceGradeA),
          priceGradeB: parseNumber(doc.data().priceGradeB),
          totalAmount: parseNumber(doc.data().totalAmount),
          paidAmount: parseNumber(doc.data().paidAmount),
          hoursWorked: parseNumber(doc.data().hoursWorked),
          wageEarned: parseNumber(doc.data().wageEarned),
          currentStock: parseNumber(doc.data().currentStock),
          minStockLevel: parseNumber(doc.data().minStockLevel),
          maxStockLevel: parseNumber(doc.data().maxStockLevel),
          estimatedHours: parseNumber(doc.data().estimatedHours),
          actualHours: parseNumber(doc.data().actualHours),
          outstandingAmount: parseNumber(doc.data().outstandingAmount),
          dailyWage: parseNumber(doc.data().dailyWage),
          monthlyWage: parseNumber(doc.data().monthlyWage),
        })) as T[];
        
        setData(items);
        setLoading(false);
        setError(null);
        
        // Calculate total pages (simplified - in production, use count queries)
        setTotalPages(Math.ceil(items.length / pageSize));
      },
      (err) => {
        setError(err.message);
        setLoading(false);
        toast.error(`Error loading ${collectionName}: ${err.message}`);
      }
    );

    return unsubscribe;
  }, [collectionName]);

  const add = async (item: Omit<T, 'id'>) => {
    try {
      // Data quality validation
      let validationErrors: string[] = [];
      
      if (collectionName === 'sales') {
        validationErrors = dataQualityService.validateSaleData(item as any);
      } else if (collectionName === 'yields') {
        validationErrors = dataQualityService.validateYieldData(item as any);
      } else if (collectionName === 'expenses') {
        validationErrors = dataQualityService.validateExpenseData(item as any);
      }
      
      if (validationErrors.length > 0) {
        toast.error(`Data validation failed: ${validationErrors.join(', ')}`);
        throw new Error(`Validation failed: ${validationErrors.join(', ')}`);
      }
      
      const docData = {
        ...item,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
      
      const docRef = await addDoc(collection(db, collectionName), docData);
      toast.success(`${collectionName.slice(0, -1)} added successfully!`);
      
      // Audit logging
      if (currentUser) {
        await auditService.logAction(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          'create',
          collectionName,
          docRef.id,
          item
        );
      }
      
      return docRef.id;
    } catch (err: any) {
      toast.error(`Error adding ${collectionName.slice(0, -1)}: ${err.message}`);
      throw err;
    }
  };

  const update = async (id: string, updates: Partial<T>) => {
    try {
      // Data quality validation for updates
      let validationErrors: string[] = [];
      
      if (collectionName === 'sales') {
        validationErrors = dataQualityService.validateSaleData(updates as any);
      } else if (collectionName === 'yields') {
        validationErrors = dataQualityService.validateYieldData(updates as any);
      } else if (collectionName === 'expenses') {
        validationErrors = dataQualityService.validateExpenseData(updates as any);
      }
      
      if (validationErrors.length > 0) {
        toast.error(`Data validation failed: ${validationErrors.join(', ')}`);
        throw new Error(`Validation failed: ${validationErrors.join(', ')}`);
      }
      
      const updateData = {
        ...updates,
        updatedAt: Timestamp.now(),
      };
      
      await updateDoc(doc(db, collectionName, id), updateData);
      toast.success(`${collectionName.slice(0, -1)} updated successfully!`);
      
      // Audit logging
      if (currentUser) {
        await auditService.logAction(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          'update',
          collectionName,
          id,
          updates
        );
      }
    } catch (err: any) {
      toast.error(`Error updating ${collectionName.slice(0, -1)}: ${err.message}`);
      throw err;
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
      toast.success(`${collectionName.slice(0, -1)} deleted successfully!`);
      
      // Audit logging
      if (currentUser) {
        await auditService.logAction(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          'delete',
          collectionName,
          id
        );
      }
    } catch (err: any) {
      toast.error(`Error deleting ${collectionName.slice(0, -1)}: ${err.message}`);
      throw err;
    }
  };

  const getById = async (id: string) => {
    try {
      const docSnap = await getDoc(doc(db, collectionName, id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() || data.createdAt,
          updatedAt: data.updatedAt?.toDate?.() || data.updatedAt,
          // Parse numeric fields for single document retrieval
          gradeA: parseNumber(data.gradeA),
          gradeB: parseNumber(data.gradeB),
          rejected: parseNumber(data.rejected),
          quantity: parseNumber(data.quantity),
          pricePerUnit: parseNumber(data.pricePerUnit),
          priceGradeA: parseNumber(data.priceGradeA),
          priceGradeB: parseNumber(data.priceGradeB),
          totalAmount: parseNumber(data.totalAmount),
          paidAmount: parseNumber(data.paidAmount),
          hoursWorked: parseNumber(data.hoursWorked),
          wageEarned: parseNumber(data.wageEarned),
          currentStock: parseNumber(data.currentStock),
          minStockLevel: parseNumber(data.minStockLevel),
          maxStockLevel: parseNumber(doc.data().maxStockLevel || 0),
          estimatedHours: parseNumber(data.estimatedHours),
          actualHours: parseNumber(data.actualHours),
          outstandingAmount: parseNumber(data.outstandingAmount),
          dailyWage: parseNumber(data.dailyWage),
          monthlyWage: parseNumber(data.monthlyWage),
        } as T;
      }
      return null;
    } catch (err: any) {
      toast.error(`Error fetching ${collectionName.slice(0, -1)}: ${err.message}`);
      throw err;
    }
  };

  const queryData = async (constraints: QueryConstraint[]) => {
    try {
      const q = query(collection(db, collectionName), ...constraints);
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
        updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt,
        // Parse numeric fields for query results
        gradeA: parseNumber(doc.data().gradeA),
        gradeB: parseNumber(doc.data().gradeB),
        rejected: parseNumber(doc.data().rejected),
        quantity: parseNumber(doc.data().quantity),
        pricePerUnit: parseNumber(doc.data().pricePerUnit),
        priceGradeA: parseNumber(doc.data().priceGradeA),
        priceGradeB: parseNumber(doc.data().priceGradeB),
        totalAmount: parseNumber(doc.data().totalAmount),
        paidAmount: parseNumber(doc.data().paidAmount),
        hoursWorked: parseNumber(doc.data().hoursWorked),
        wageEarned: parseNumber(doc.data().wageEarned),
        currentStock: parseNumber(doc.data().currentStock),
        minStockLevel: parseNumber(doc.data().minStockLevel),
        maxStockLevel: parseNumber(doc.data().maxStockLevel),
        estimatedHours: parseNumber(doc.data().estimatedHours),
        actualHours: parseNumber(doc.data().actualHours),
        outstandingAmount: parseNumber(doc.data().outstandingAmount),
        dailyWage: parseNumber(doc.data().dailyWage),
        monthlyWage: parseNumber(doc.data().monthlyWage),
      })) as T[];
    } catch (err: any) {
      toast.error(`Error querying ${collectionName}: ${err.message}`);
      throw err;
    }
  };

  return {
    data,
    loading,
    error,
    currentPage,
    totalPages,
    setCurrentPage,
    add,
    update,
    remove,
    getById,
    queryData,
  };
};