# 🔥 Firebase Database Setup Guide

## Step 1: Create Firebase Project

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/
   - Click "Create a project" or "Add project"

2. **Project Configuration**
   - Project name: `elite-harvest-erp`
   - Enable Google Analytics (optional)
   - Choose your country/region

## Step 2: Enable Required Services

### 🔐 Authentication Setup
1. Go to **Authentication** → **Sign-in method**
2. Enable **Email/Password** provider
3. **Disable** email verification for demo purposes
4. Save changes

### 🗄️ Firestore Database Setup
1. Go to **Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** (for development)
4. Select your preferred location
5. Click **Done**

### 📁 Storage Setup (Optional)
1. Go to **Storage**
2. Click **Get started**
3. Choose **Start in test mode**
4. Select same location as Firestore
5. Click **Done**

## Step 3: Get Configuration Keys

1. Go to **Project Settings** (gear icon)
2. Scroll down to **Your apps**
3. Click **Web app** icon (`</>`)
4. Register app name: `elite-harvest-erp`
5. **Copy the configuration object**

## Step 4: Configure Environment Variables

Create `.env` file in your project root:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Demo Mode (set to 'false' for production)
VITE_DEMO_MODE=false
```

## Step 5: Firestore Security Rules

Go to **Firestore Database** → **Rules** and replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Authenticated users can access all farm data
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Step 6: Storage Security Rules (if using Storage)

Go to **Storage** → **Rules** and replace with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Step 7: Test the Setup

1. **Start your development server**:
   ```bash
   npm run dev
   ```

2. **Create a test account**:
   - Go to the registration page
   - Create an admin account
   - Verify login works

3. **Load demo data**:
   - After login, click "Load Demo Data" banner
   - Verify all modules populate with sample data

## 🚀 Production Deployment

### For Production Use:

1. **Update Security Rules** (more restrictive):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Role-based access control
    match /{document=**} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin'];
      allow read: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'employee'];
    }
  }
}
```

2. **Set Environment Variables**:
   ```env
   VITE_DEMO_MODE=false
   ```

3. **Enable Email Verification**:
   - Go to Authentication → Templates
   - Customize email verification template
   - Enable in sign-in method settings

## 📊 Database Collections Structure

Your ERP will automatically create these collections:

- **users** - User accounts and roles
- **products** - Farm products catalog
- **customers** - Customer information
- **employees** - Employee records
- **attendance** - Daily attendance tracking
- **yields** - Harvest records
- **sales** - Sales transactions
- **expenses** - Expense tracking
- **inventory** - Stock management
- **tasks** - Task assignments

## 🔧 Troubleshooting

### Common Issues:

1. **"Permission denied" errors**:
   - Check Firestore security rules
   - Ensure user is authenticated
   - Verify user role permissions

2. **Configuration errors**:
   - Double-check `.env` file values
   - Ensure no extra spaces in keys
   - Restart development server after changes

3. **Demo data not loading**:
   - Check browser console for errors
   - Verify Firestore rules allow writes
   - Ensure authentication is working

### Support:
- Firebase Documentation: https://firebase.google.com/docs
- Firestore Guide: https://firebase.google.com/docs/firestore
- Authentication Guide: https://firebase.google.com/docs/auth