import { DataAnomaly } from '../types/audit';
import { Sale, Expense, Yield, Attendance, InventoryItem } from '../types';

export class DataQualityService {
  private static instance: DataQualityService;

  public static getInstance(): DataQualityService {
    if (!DataQualityService.instance) {
      DataQualityService.instance = new DataQualityService();
    }
    return DataQualityService.instance;
  }

  detectAnomalies(
    sales: Sale[],
    expenses: Expense[],
    yields: Yield[],
    attendance: Attendance[],
    inventory: InventoryItem[]
  ): DataAnomaly[] {
    const anomalies: DataAnomaly[] = [];

    // Check for negative stock
    inventory.forEach(item => {
      if (item.currentStock < 0) {
        anomalies.push({
          id: `negative_stock_${item.id}`,
          type: 'negative_stock',
          severity: 'critical',
          collection: 'inventory',
          documentId: item.id,
          description: `${item.name} has negative stock: ${item.currentStock} ${item.unit}`,
          suggestedAction: 'Adjust stock levels or investigate data entry errors',
          detectedAt: new Date(),
          resolved: false,
        });
      }
    });

    // Check for unusually high expenses
    const avgExpense = expenses.length > 0 
      ? expenses.reduce((sum, exp) => sum + exp.amount, 0) / expenses.length 
      : 0;
    
    expenses.forEach(expense => {
      if (expense.amount > avgExpense * 5 && expense.amount > 50000) {
        anomalies.push({
          id: `high_expense_${expense.id}`,
          type: 'high_expense',
          severity: 'medium',
          collection: 'expenses',
          documentId: expense.id,
          description: `Unusually high expense: ₹${expense.amount.toLocaleString('en-IN')} for ${expense.category}`,
          suggestedAction: 'Verify expense amount and category',
          detectedAt: new Date(),
          resolved: false,
        });
      }
    });

    // Check for impossible attendance times
    attendance.forEach(record => {
      if (record.checkIn && record.checkOut && record.checkOut < record.checkIn) {
        anomalies.push({
          id: `impossible_time_${record.id}`,
          type: 'impossible_time',
          severity: 'high',
          collection: 'attendance',
          documentId: record.id,
          description: `Check-out time is before check-in time for attendance record`,
          suggestedAction: 'Correct the check-in or check-out times',
          detectedAt: new Date(),
          resolved: false,
        });
      }
    });

    // Check for unusual yield quantities
    const avgYield = yields.length > 0 
      ? yields.reduce((sum, y) => sum + y.quantity, 0) / yields.length 
      : 0;
    
    yields.forEach(yieldRecord => {
      if (yieldRecord.quantity > avgYield * 10 && yieldRecord.quantity > 1000) {
        anomalies.push({
          id: `unusual_yield_${yieldRecord.id}`,
          type: 'unusual_yield',
          severity: 'medium',
          collection: 'yields',
          documentId: yieldRecord.id,
          description: `Unusually high yield: ${yieldRecord.quantity} kg`,
          suggestedAction: 'Verify yield quantity and measurement unit',
          detectedAt: new Date(),
          resolved: false,
        });
      }
    });

    return anomalies.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  }

  validateSaleData(sale: Partial<Sale>): string[] {
    const errors: string[] = [];

    if (sale.totalAmount && sale.totalAmount < 0) {
      errors.push('Total amount cannot be negative');
    }

    if (sale.paidAmount && sale.totalAmount && sale.paidAmount > sale.totalAmount) {
      errors.push('Paid amount cannot exceed total amount');
    }

    if (sale.quantity && sale.quantity <= 0) {
      errors.push('Quantity must be positive');
    }

    if (sale.pricePerUnit && sale.pricePerUnit < 0) {
      errors.push('Price per unit cannot be negative');
    }

    return errors;
  }

  validateYieldData(yieldData: Partial<Yield>): string[] {
    const errors: string[] = [];

    if (yieldData.quantity && yieldData.quantity <= 0) {
      errors.push('Yield quantity must be positive');
    }

    const gradeA = (yieldData as any).gradeA || 0;
    const gradeB = (yieldData as any).gradeB || 0;
    const rejected = (yieldData as any).rejected || 0;
    const total = gradeA + gradeB + rejected;

    if (yieldData.quantity && Math.abs(total - yieldData.quantity) > 0.1) {
      errors.push('Grade breakdown does not match total quantity');
    }

    return errors;
  }

  validateExpenseData(expense: Partial<Expense>): string[] {
    const errors: string[] = [];

    if (expense.amount && expense.amount <= 0) {
      errors.push('Expense amount must be positive');
    }

    if (expense.isLabor && !expense.employeeId) {
      errors.push('Employee must be selected for labor expenses');
    }

    if (expense.productId === '') {
      // Convert empty string to undefined for consistency
      expense.productId = undefined;
    }
    return errors;
  }
}