import React, { createContext, useContext, useState, useEffect } from 'react';
import { useFirestore } from '../hooks/useFirestore';
import { generateDemoData } from '../utils/demoData';
import { Product, Customer, Employee, InventoryItem, Task, Expense, Yield, Sale, Attendance, Dispatch } from '../types';
import toast from 'react-hot-toast';

interface DemoDataContextType {
  isSeeded: boolean;
  isSeeding: boolean;
  seedDemoData: () => Promise<void>;
}

const DemoDataContext = createContext<DemoDataContextType | undefined>(undefined);

export const useDemoData = () => {
  const context = useContext(DemoDataContext);
  if (context === undefined) {
    throw new Error('useDemoData must be used within a DemoDataProvider');
  }
  return context;
};

export const DemoDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSeeded, setIsSeeded] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const { add: addProduct, data: products } = useFirestore<Product>('products');
  const { add: addCustomer } = useFirestore<Customer>('customers');
  const { add: addEmployee } = useFirestore<Employee>('employees');
  const { add: addInventory } = useFirestore<InventoryItem>('inventory');
  const { add: addTask } = useFirestore<Task>('tasks');
  const { add: addExpense } = useFirestore<Expense>('expenses');
  const { add: addYield } = useFirestore<Yield>('yields');
  const { add: addSale } = useFirestore<Sale>('sales');
  const { add: addAttendance } = useFirestore<Attendance>('attendance');
  const { add: addDispatch } = useFirestore<Dispatch>('dispatches');

  // Check if demo data is already seeded
  useEffect(() => {
    const checkSeeded = () => {
      // Consider seeded if we have products (basic check)
      setIsSeeded(products.length > 0);
    };

    checkSeeded();
  }, [products]);

  const seedDemoData = async () => {
    if (isSeeding || isSeeded) return;

    setIsSeeding(true);
    const loadingToast = toast.loading('Setting up demo data...');

    try {
      const success = await generateDemoData(
        addProduct,
        addCustomer,
        addEmployee,
        addInventory,
        addTask,
        addExpense,
        addYield,
        addSale,
        addAttendance,
        addDispatch
      );

      if (success) {
        setIsSeeded(true);
        toast.success('Demo data loaded successfully!', { id: loadingToast });
      } else {
        toast.error('Failed to load demo data', { id: loadingToast });
      }
    } catch (error) {
      console.error('Error seeding demo data:', error);
      toast.error('Error loading demo data', { id: loadingToast });
    } finally {
      setIsSeeding(false);
    }
  };

  const value = {
    isSeeded,
    isSeeding,
    seedDemoData,
  };

  return (
    <DemoDataContext.Provider value={value}>
      {children}
    </DemoDataContext.Provider>
  );
};