# 📚 Elite Harvest ERP - API Documentation

## Overview

Elite Harvest ERP uses Firebase Firestore as its primary database with custom React hooks and services for data management. This document outlines the API structure, data models, and usage patterns.

## Core Hooks

### `useFirestore<T>(collectionName: string)`

The primary hook for interacting with Firestore collections.

#### Parameters
- `collectionName`: The name of the Firestore collection

#### Returns
```typescript
{
  data: T[];              // Array of documents
  loading: boolean;       // Loading state
  error: string | null;   // Error message if any
  currentPage: number;    // Current page (pagination)
  totalPages: number;     // Total pages available
  setCurrentPage: (page: number) => void; // Page navigation
  add: (item: Omit<T, 'id'>) => Promise<string>; // Add new document
  update: (id: string, updates: Partial<T>) => Promise<void>; // Update document
  remove: (id: string) => Promise<void>; // Delete document
  getById: (id: string) => Promise<T | null>; // Get single document
  queryData: (constraints: QueryConstraint[]) => Promise<T[]>; // Custom queries
}
```

#### Usage Example
```typescript
const { data: products, loading, add, update, remove } = useFirestore<Product>('products');

// Add a new product
const newProduct = await add({
  name: 'Tomatoes',
  category: 'Vegetables',
  unit: 'kg',
  pricePerUnit: 80
});

// Update a product
await update(productId, { pricePerUnit: 85 });

// Delete a product
await remove(productId);
```

#### Features
- **Real-time updates**: Uses Firestore's `onSnapshot` for live data
- **Automatic pagination**: Limits results to 50 items per page
- **Data validation**: Validates data before saving
- **Audit logging**: Automatically logs all CRUD operations
- **Type safety**: Full TypeScript support

## Services

### `AuditService`

Handles audit logging for all user actions.

#### Methods

##### `logAction(userId, userEmail, userName, action, collection, documentId?, changes?)`
Logs a user action to the audit trail.

```typescript
await auditService.logAction(
  'user123',
  'admin@farm.com',
  'John Admin',
  'create',
  'products',
  'product456',
  { name: 'Tomatoes', category: 'Vegetables' }
);
```

##### `getRecentLogs(limit?)`
Retrieves recent audit logs.

```typescript
const logs = await auditService.getRecentLogs(100);
```

### `DataQualityService`

Validates data integrity and detects anomalies.

#### Methods

##### `detectAnomalies(sales, expenses, yields, attendance, inventory)`
Scans data for potential issues.

```typescript
const anomalies = dataQualityService.detectAnomalies(
  sales, expenses, yields, attendance, inventory
);
```

##### `validateSaleData(sale)`, `validateYieldData(yield)`, `validateExpenseData(expense)`
Validates specific data types before saving.

```typescript
const errors = dataQualityService.validateSaleData({
  totalAmount: -100 // This would return an error
});
```

### `NotificationService`

Manages system notifications and alerts.

#### Methods

##### `createNotification(type, title, message, userId?, actionUrl?, actionText?, expiresAt?)`
Creates a new notification.

```typescript
await notificationService.createNotification(
  'warning',
  'Low Stock Alert',
  'Tomato seeds are running low',
  null, // System-wide notification
  '/inventory',
  'View Inventory'
);
```

##### `getUserNotifications(userId, limit?)`
Gets notifications for a specific user.

```typescript
const notifications = await notificationService.getUserNotifications('user123', 20);
```

### `AIService`

Provides AI-powered insights and predictions.

#### Methods

##### `generateYieldForecast(products, yields, timeframe?)`
Predicts future yields based on historical data.

```typescript
const forecasts = aiService.generateYieldForecast(products, yields, 90);
```

##### `generateCropPlan(products, yields, sales, expenses, totalArea?)`
Creates optimal crop planning recommendations.

```typescript
const plan = aiService.generateCropPlan(products, yields, sales, expenses, 100);
```

##### `generateMarketAnalysis(products, sales)`
Analyzes market trends and price predictions.

```typescript
const analysis = aiService.generateMarketAnalysis(products, sales);
```

##### `generateInsights(products, yields, sales, expenses, attendance)`
Generates comprehensive AI insights.

```typescript
const insights = aiService.generateInsights(products, yields, sales, expenses, attendance);
```

## Data Models

### Core Entities

#### Product
```typescript
interface Product {
  id: string;
  name: string;
  category: string;
  variety?: string;
  unit: string;
  pricePerUnit: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Sale
```typescript
interface Sale {
  id: string;
  dispatchId: string;
  customerId: string;
  productId: string;
  quantity: number;
  gradeA?: number;
  gradeB?: number;
  priceGradeA?: number;
  priceGradeB?: number;
  pricePerUnit: number;
  totalAmount: number;
  saleDate: Date;
  paymentStatus: 'pending' | 'partial' | 'paid';
  paidAmount: number;
  dueDate?: Date;
  paymentMethod?: 'cash' | 'bank_transfer' | 'cheque';
  invoiceNumber: string;
  createdAt: Date;
}
```

#### Yield
```typescript
interface Yield {
  id: string;
  productId: string;
  date: Date;
  quantity: number;
  grade: 'A' | 'B' | 'C';
  location: string;
  harvestedBy: string[];
  notes?: string;
  gradeA?: number;
  gradeB?: number;
  rejected?: number;
  rejectionReasons?: string[];
  createdAt: Date;
}
```

### Audit & Quality

#### AuditLog
```typescript
interface AuditLog {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  action: 'create' | 'update' | 'delete' | 'login' | 'logout';
  collection: string;
  documentId?: string;
  changes?: any;
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    timestamp: Date;
  };
  createdAt: Date;
}
```

#### DataAnomaly
```typescript
interface DataAnomaly {
  id: string;
  type: 'negative_stock' | 'high_expense' | 'unusual_yield' | 'impossible_time' | 'duplicate_entry';
  severity: 'low' | 'medium' | 'high' | 'critical';
  collection: string;
  documentId: string;
  description: string;
  suggestedAction: string;
  detectedAt: Date;
  resolved: boolean;
  resolvedAt?: Date;
  resolvedBy?: string;
}
```

## Error Handling

### Client-Side Validation
All forms use `yup` schemas for validation:

```typescript
const schema = yup.object({
  name: yup.string().required('Product name is required'),
  pricePerUnit: yup.number().positive('Price must be positive').required('Price is required'),
});
```

### Server-Side Validation
Data quality service validates data before saving:

```typescript
const errors = dataQualityService.validateSaleData(saleData);
if (errors.length > 0) {
  throw new Error(`Validation failed: ${errors.join(', ')}`);
}
```

### Error Boundaries
React Error Boundaries catch and handle component errors gracefully.

## Authentication & Authorization

### Role-Based Access Control
```typescript
// Component-level access control
<AccessControl roles={['admin']}>
  <button onClick={deleteItem}>Delete</button>
</AccessControl>

// Hook-based role checking
const { currentUser } = useAuth();
const canEdit = currentUser?.role === 'admin';
```

### Firestore Security Rules
- Admins: Full read/write access to all collections
- Employees: Read access + limited write access to specific collections
- Users: Can only access their own user document

## Performance Optimization

### Pagination
```typescript
// Automatic pagination in useFirestore
const { data, currentPage, totalPages, setCurrentPage } = useFirestore('sales');

// Navigate pages
setCurrentPage(2);
```

### Query Optimization
```typescript
// Use indexes for complex queries
const salesThisMonth = await queryData([
  where('saleDate', '>=', startOfMonth),
  where('saleDate', '<=', endOfMonth),
  orderBy('saleDate', 'desc')
]);
```

## Best Practices

### 1. Data Validation
- Always validate on both client and server
- Use TypeScript for compile-time type checking
- Implement data quality monitoring

### 2. Error Handling
- Use try-catch blocks for async operations
- Provide meaningful error messages to users
- Log errors for debugging

### 3. Security
- Follow principle of least privilege
- Validate user permissions before operations
- Audit all sensitive actions

### 4. Performance
- Use pagination for large datasets
- Implement proper Firestore indexes
- Optimize component re-renders

## Testing

### Unit Testing
```typescript
// Example test for data validation
describe('DataQualityService', () => {
  it('should detect negative stock', () => {
    const anomalies = dataQualityService.detectAnomalies([], [], [], [], [
      { id: '1', currentStock: -5, name: 'Test Item' }
    ]);
    expect(anomalies).toHaveLength(1);
    expect(anomalies[0].type).toBe('negative_stock');
  });
});
```

### Integration Testing
- Test Firestore rules with Firebase emulator
- Verify role-based access control
- Test data validation flows

## Deployment

### Environment Variables
```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Application Settings
VITE_DEMO_MODE=false
```

### Build Process
```bash
# Install dependencies
npm install

# Build for production
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

## Monitoring & Maintenance

### Health Checks
- Monitor Firestore usage and quotas
- Track authentication metrics
- Review audit logs regularly

### Data Quality
- Run data quality checks daily
- Monitor for anomalies and inconsistencies
- Maintain data validation rules

### Performance
- Monitor page load times
- Track Firestore read/write operations
- Optimize queries based on usage patterns