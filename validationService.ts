export class ValidationService {
  // Input sanitization
  static sanitizeInput(input: string): string {
    if (typeof input !== 'string') return '';
    
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .replace(/[<>]/g, '')
      .trim()
      .substring(0, 1000); // Limit length
  }
  
  // Email validation
  static validateEmail(email: string): boolean {
    if (typeof email !== 'string') return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  }
  
  // Phone validation
  static validatePhone(phone: string): boolean {
    if (typeof phone !== 'string') return false;
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,15}$/;
    return phoneRegex.test(phone);
  }
  
  // Amount validation
  static validateAmount(amount: number): boolean {
    return typeof amount === 'number' && 
           amount >= 0 && 
           amount <= 100000000 && // 10 crore max
           !isNaN(amount) &&
           isFinite(amount);
  }
  
  // Quantity validation
  static validateQuantity(quantity: number): boolean {
    return typeof quantity === 'number' && 
           quantity > 0 && 
           quantity <= 1000000 && // 10 lakh max
           !isNaN(quantity) &&
           isFinite(quantity);
  }
  
  // String length validation
  static validateStringLength(str: string, maxLength: number): boolean {
    return typeof str === 'string' && str.length <= maxLength && str.length > 0;
  }
  
  // Date validation
  static validateDate(date: Date): boolean {
    return date instanceof Date && !isNaN(date.getTime());
  }
  
  // Credit terms validation
  static validateCreditTerms(terms: string): boolean {
    const validTerms = ['cash', 'credit_7', 'credit_10', 'credit_15', 'credit_30'];
    return validTerms.includes(terms);
  }
  
  // Employee type validation
  static validateEmployeeType(type: string): boolean {
    return ['regular', 'daily'].includes(type);
  }
  
  // Payment method validation
  static validatePaymentMethod(method: string): boolean {
    return ['cash', 'bank_transfer', 'cheque'].includes(method);
  }
  
  // Payment status validation
  static validatePaymentStatus(status: string): boolean {
    return ['pending', 'partial', 'paid'].includes(status);
  }
  
  // Task priority validation
  static validateTaskPriority(priority: string): boolean {
    return ['low', 'medium', 'high', 'urgent'].includes(priority);
  }
  
  // Task status validation
  static validateTaskStatus(status: string): boolean {
    return ['pending', 'in_progress', 'completed', 'cancelled'].includes(status);
  }
  
  // Grade validation
  static validateGrade(grade: string): boolean {
    return ['A', 'B', 'C'].includes(grade);
  }
  
  // Dispatch status validation
  static validateDispatchStatus(status: string): boolean {
    return ['pending', 'dispatched', 'delivered'].includes(status);
  }
  
  // Attendance status validation
  static validateAttendanceStatus(status: string): boolean {
    return ['present', 'absent', 'half_day'].includes(status);
  }
  
  // Comprehensive product validation
  static validateProduct(product: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!this.validateStringLength(product.name, 100)) {
      errors.push('Product name must be 1-100 characters');
    }
    
    if (!this.validateStringLength(product.category, 50)) {
      errors.push('Category must be 1-50 characters');
    }
    
    if (!this.validateStringLength(product.unit, 20)) {
      errors.push('Unit must be 1-20 characters');
    }
    
    if (!this.validateAmount(product.pricePerUnit)) {
      errors.push('Price per unit must be a valid positive number');
    }
    
    return { isValid: errors.length === 0, errors };
  }
  
  // Comprehensive sale validation
  static validateSale(sale: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!this.validateStringLength(sale.invoiceNumber, 50)) {
      errors.push('Invoice number must be 1-50 characters');
    }
    
    if (!this.validateQuantity(sale.quantity)) {
      errors.push('Quantity must be a positive number');
    }
    
    if (!this.validateAmount(sale.pricePerUnit)) {
      errors.push('Price per unit must be a valid positive number');
    }
    
    if (!this.validateAmount(sale.totalAmount)) {
      errors.push('Total amount must be a valid positive number');
    }
    
    if (!this.validateAmount(sale.paidAmount)) {
      errors.push('Paid amount must be a valid positive number');
    }
    
    if (sale.paidAmount > sale.totalAmount) {
      errors.push('Paid amount cannot exceed total amount');
    }
    
    if (!this.validatePaymentStatus(sale.paymentStatus)) {
      errors.push('Invalid payment status');
    }
    
    if (sale.paymentMethod && !this.validatePaymentMethod(sale.paymentMethod)) {
      errors.push('Invalid payment method');
    }
    
    if (!this.validateDate(new Date(sale.saleDate))) {
      errors.push('Invalid sale date');
    }
    
    return { isValid: errors.length === 0, errors };
  }
  
  // Comprehensive expense validation
  static validateExpense(expense: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!this.validateStringLength(expense.category, 50)) {
      errors.push('Category must be 1-50 characters');
    }
    
    if (!this.validateStringLength(expense.description, 500)) {
      errors.push('Description must be 1-500 characters');
    }
    
    if (!this.validateAmount(expense.amount)) {
      errors.push('Amount must be a valid positive number');
    }
    
    if (!this.validatePaymentMethod(expense.paymentMethod)) {
      errors.push('Invalid payment method');
    }
    
    if (!this.validateDate(new Date(expense.date))) {
      errors.push('Invalid expense date');
    }
    
    if (typeof expense.isLabor !== 'boolean') {
      errors.push('Labor flag must be boolean');
    }
    
    if (expense.isLabor && !expense.employeeId) {
      errors.push('Employee must be selected for labor expenses');
    }
    
    return { isValid: errors.length === 0, errors };
  }
}