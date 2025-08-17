# 🔒 Enhanced Firestore Security Rules

## Production Security Rules

Replace your current Firestore rules with these enhanced, role-based rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper function to check if user is admin
    function isAdmin() {
      return request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return request.auth != null && request.auth.uid == userId;
    }
    
    // Users collection - users can only read/write their own document
    match /users/{userId} {
      allow read, write: if isOwner(userId);
      allow read: if isAdmin(); // Admins can read all user documents
    }
    
    // Admin-only collections (full CRUD)
    match /products/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /customers/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /employees/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /inventory/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /sales/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /expenses/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /dispatches/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    // Employee-writable collections (with restrictions)
    match /attendance/{document} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() && 
        request.auth.uid == resource.data.employeeId; // Employees can only mark their own attendance
      allow update, delete: if isAdmin();
    }
    
    match /yields/{document} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated(); // All authenticated users can record yields
      allow update, delete: if isAdmin();
    }
    
    match /tasks/{document} {
      allow read: if isAuthenticated();
      allow create: if isAdmin();
      allow update: if isAdmin() || 
        (isAuthenticated() && request.auth.uid in resource.data.assignedTo); // Assigned employees can update status
      allow delete: if isAdmin();
    }
    
    // Audit logs - admin read-only, system write-only
    match /audit_logs/{document} {
      allow read: if isAdmin();
      allow write: if false; // Only server-side functions should write audit logs
    }
    
    // Notifications - users can read their own, admins can read all
    match /notifications/{document} {
      allow read: if isAuthenticated() && 
        (resource.data.userId == request.auth.uid || resource.data.userId == null || isAdmin());
      allow write: if isAdmin();
    }
    
    // Data quality alerts - admin only
    match /data_anomalies/{document} {
      allow read, write: if isAdmin();
    }
    
    // Stock movements - read for all, write for admin only
    match /stock_movements/{document} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
  }
}
```

## Storage Security Rules

For Firebase Storage (if using file uploads):

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Receipts and documents
    match /receipts/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // User profile images
    match /profiles/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Company assets (logos, etc.)
    match /assets/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

## Key Security Features

### 1. Role-Based Access Control (RBAC)
- **Admin users**: Full read/write access to all collections
- **Employee users**: Read access to most data, limited write access to specific collections
- **Attendance**: Employees can only mark their own attendance
- **Tasks**: Assigned employees can update task status
- **Yields**: All authenticated users can record yields (field workers)

### 2. Data Protection
- Users can only access their own user document
- Audit logs are read-only for admins, write-protected from client
- Notifications follow user-specific access patterns

### 3. Validation Rules
- Implement field validation in rules (e.g., required fields, data types)
- Prevent unauthorized data modification
- Ensure data integrity at the database level

## Implementation Steps

1. **Update Firestore Rules**:
   - Go to Firebase Console → Firestore Database → Rules
   - Replace existing rules with the enhanced rules above
   - Test thoroughly in development environment

2. **Update Storage Rules** (if using):
   - Go to Firebase Console → Storage → Rules
   - Replace with the storage rules above

3. **Test Access Control**:
   - Create test accounts with different roles
   - Verify that employees cannot access admin-only functions
   - Ensure proper error handling for unauthorized actions

4. **Monitor Security**:
   - Enable Firebase Security Rules monitoring
   - Set up alerts for rule violations
   - Regularly review audit logs for suspicious activity

## Additional Security Recommendations

1. **Enable Firebase App Check** for additional protection against abuse
2. **Set up Firebase Security Rules monitoring** for real-time alerts
3. **Implement rate limiting** for sensitive operations
4. **Regular security audits** of rules and access patterns
5. **Enable Firebase Authentication monitoring** for suspicious login attempts