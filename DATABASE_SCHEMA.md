# 📊 Elite Harvest ERP - Database Schema

## Collections Overview

### 👤 users
```typescript
{
  id: string;           // Auto-generated document ID
  email: string;        // User email (unique)
  name: string;         // Full name
  role: 'admin' | 'employee';  // User role
  phone?: string;       // Phone number (optional)
  createdAt: Timestamp; // Account creation date
  updatedAt: Timestamp; // Last update
}
```

### 📦 products
```typescript
{
  id: string;           // Auto-generated document ID
  name: string;         // Product name
  category: string;     // Category (Vegetables, Fruits, etc.)
  variety?: string;     // Product variety (optional)
  unit: string;         // Unit of measurement (kg, g, piece, etc.)
  pricePerUnit: number; // Price per unit
  description?: string; // Product description (optional)
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 👥 customers
```typescript
{
  id: string;           // Auto-generated document ID
  name: string;         // Customer name
  email?: string;       // Email (optional)
  phone: string;        // Phone number
  address: string;      // Full address
  creditTerms: 'cash' | 'credit_7' | 'credit_10' | 'credit_15' | 'credit_30';
  outstandingAmount: number; // Outstanding payment amount
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 👷 employees
```typescript
{
  id: string;           // Auto-generated document ID
  employeeId: string;   // Unique employee ID (EH2024001)
  name: string;         // Employee name
  email?: string;       // Email (optional)
  phone: string;        // Phone number
  address: string;      // Full address
  type: 'regular' | 'daily'; // Employment type
  bankDetails?: {       // Bank details (optional)
    accountNumber: string;
    ifscCode: string;
    bankName: string;
  };
  emergencyContact: {   // Emergency contact (required)
    name: string;
    phone: string;
    relation: string;
  };
  dailyWage?: number;   // Daily wage (for daily workers)
  monthlyWage?: number; // Monthly wage (for regular employees)
  joinDate: Timestamp;  // Join date
  isActive: boolean;    // Active status
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### ⏰ attendance
```typescript
{
  id: string;           // Auto-generated document ID
  employeeId: string;   // Reference to employee
  date: Timestamp;      // Attendance date (start of day)
  checkIn?: Timestamp;  // Check-in time (optional)
  checkOut?: Timestamp; // Check-out time (optional)
  hoursWorked: number;  // Total hours worked
  wageEarned: number;   // Wage earned for the day
  status: 'present' | 'absent' | 'half_day'; // Attendance status
  notes?: string;       // Additional notes (optional)
  createdAt: Timestamp;
}
```

### 🌾 yields
```typescript
{
  id: string;           // Auto-generated document ID
  productId: string;    // Reference to product
  date: Timestamp;      // Harvest date
  quantity: number;     // Quantity harvested
  grade: 'A' | 'B' | 'C'; // Quality grade
  location: string;     // Harvest location
  harvestedBy: string[]; // Array of employee IDs
  notes?: string;       // Additional notes (optional)
  createdAt: Timestamp;
}
```

### 🚚 dispatches (Future Implementation)
```typescript
{
  id: string;           // Auto-generated document ID
  yieldId: string;      // Reference to yield
  customerId: string;   // Reference to customer
  quantity: number;     // Quantity dispatched
  dispatchDate: Timestamp; // Dispatch date
  vehicleNumber?: string; // Vehicle number (optional)
  driverName?: string;  // Driver name (optional)
  status: 'pending' | 'dispatched' | 'delivered'; // Dispatch status
  createdAt: Timestamp;
}
```

### 💰 sales
```typescript
{
  id: string;           // Auto-generated document ID
  dispatchId: string;   // Reference to dispatch
  customerId: string;   // Reference to customer
  productId: string;    // Reference to product
  quantity: number;     // Quantity sold
  pricePerUnit: number; // Price per unit
  totalAmount: number;  // Total sale amount
  saleDate: Timestamp;  // Sale date
  paymentStatus: 'pending' | 'partial' | 'paid'; // Payment status
  paidAmount: number;   // Amount paid
  dueDate?: Timestamp;  // Payment due date (optional)
  paymentMethod?: 'cash' | 'bank_transfer' | 'cheque'; // Payment method
  invoiceNumber: string; // Unique invoice number
  createdAt: Timestamp;
}
```

### 💸 expenses
```typescript
{
  id: string;           // Auto-generated document ID
  category: string;     // Expense category
  subcategory?: string; // Subcategory (optional)
  amount: number;       // Expense amount
  description: string;  // Expense description
  date: Timestamp;      // Expense date
  receiptUrl?: string;  // Receipt image URL (optional)
  paymentMethod: 'cash' | 'bank_transfer' | 'cheque'; // Payment method
  vendorName?: string;  // Vendor name (optional)
  isLabor: boolean;     // Is this a labor expense?
  employeeId?: string;  // Employee ID (for labor expenses)
  createdAt: Timestamp;
}
```

### 📦 inventory
```typescript
{
  id: string;           // Auto-generated document ID
  name: string;         // Item name
  category: string;     // Item category
  currentStock: number; // Current stock level
  unit: string;         // Unit of measurement
  minStockLevel: number; // Minimum stock alert level
  maxStockLevel: number; // Maximum stock level
  pricePerUnit: number; // Price per unit
  supplierInfo?: {      // Supplier information (optional)
    name: string;
    contact: string;
  };
  lastRestocked?: Timestamp; // Last restock date (optional)
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### ✅ tasks
```typescript
{
  id: string;           // Auto-generated document ID
  title: string;        // Task title
  description: string;  // Task description
  assignedTo: string[]; // Array of employee IDs
  location: string;     // Task location
  priority: 'low' | 'medium' | 'high' | 'urgent'; // Task priority
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'; // Task status
  dueDate: Timestamp;   // Due date
  completedDate?: Timestamp; // Completion date (optional)
  estimatedHours?: number; // Estimated hours (optional)
  actualHours?: number; // Actual hours taken (optional)
  notes?: string;       // Additional notes (optional)
  createdBy: string;    // User ID who created the task
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## 🔗 Relationships

### Primary Relationships:
- **employees** ↔ **attendance** (one-to-many)
- **products** ↔ **yields** (one-to-many)
- **customers** ↔ **sales** (one-to-many)
- **employees** ↔ **tasks** (many-to-many via assignedTo array)
- **yields** ↔ **dispatches** (one-to-one)
- **dispatches** ↔ **sales** (one-to-one)

### Data Flow:
1. **Harvest Flow**: products → yields → dispatches → sales
2. **Employee Flow**: employees → attendance → wages
3. **Financial Flow**: sales (income) + expenses = profit/loss
4. **Task Flow**: tasks → employees → completion tracking

## 🔒 Security Rules

### Development Rules (Current):
```javascript
// Allow authenticated users full access
match /{document=**} {
  allow read, write: if request.auth != null;
}
```

### Production Rules (Recommended):
```javascript
// Role-based access control
match /{document=**} {
  allow read, write: if request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
  allow read: if request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'employee'];
}
```

## 📈 Indexes (Auto-created by Firestore)

Firestore automatically creates indexes for:
- Single field queries
- Simple compound queries

### Manual Indexes (if needed):
- **attendance**: `employeeId` + `date` (descending)
- **sales**: `customerId` + `saleDate` (descending)
- **yields**: `productId` + `date` (descending)
- **tasks**: `assignedTo` (array) + `status` + `dueDate`

## 🚀 Performance Optimization

### Best Practices:
1. **Pagination**: Use `limit()` and `startAfter()` for large datasets
2. **Caching**: Firestore automatically caches data locally
3. **Offline Support**: Built-in offline capabilities
4. **Real-time Updates**: Use `onSnapshot()` for live data
5. **Batch Operations**: Use batch writes for multiple operations

### Query Optimization:
- Use compound indexes for complex queries
- Limit result sets with `limit()`
- Use `where()` clauses to filter data
- Avoid deep collection nesting