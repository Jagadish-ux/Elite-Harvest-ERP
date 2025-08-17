# 🚀 Elite Harvest ERP - Deployment Guide

## 🌐 Deployment Options

### Option 1: Firebase Hosting (Recommended)

#### Prerequisites:
- Firebase project set up
- Firebase CLI installed: `npm install -g firebase-tools`

#### Steps:

1. **Login to Firebase**:
   ```bash
   firebase login
   ```

2. **Initialize Firebase Hosting**:
   ```bash
   firebase init hosting
   ```
   - Select your Firebase project
   - Set public directory: `dist`
   - Configure as single-page app: `Yes`
   - Don't overwrite index.html: `No`

3. **Build the Project**:
   ```bash
   npm run build
   ```

4. **Deploy**:
   ```bash
   firebase deploy --only hosting
   ```

5. **Your app will be live at**:
   ```
   https://your-project-id.web.app
   ```

### Option 2: Netlify

1. **Build the project**:
   ```bash
   npm run build
   ```

2. **Deploy to Netlify**:
   - Drag and drop the `dist` folder to Netlify
   - Or connect your GitHub repository for automatic deployments

3. **Configure Environment Variables**:
   - Go to Site Settings → Environment Variables
   - Add all your Firebase config variables

### Option 3: Vercel

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Deploy**:
   ```bash
   vercel
   ```

3. **Configure Environment Variables**:
   - Add Firebase config in Vercel dashboard

## 🔧 Environment Configuration

### Development (.env.local):
```env
VITE_FIREBASE_API_KEY=your_dev_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-dev-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-dev-project
VITE_FIREBASE_STORAGE_BUCKET=your-dev-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef123456
VITE_DEMO_MODE=true
```

### Production (.env.production):
```env
VITE_FIREBASE_API_KEY=your_prod_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-prod-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-prod-project
VITE_FIREBASE_STORAGE_BUCKET=your-prod-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=987654321
VITE_FIREBASE_APP_ID=1:987654321:web:fedcba654321
VITE_DEMO_MODE=false
```

## 🔒 Production Security Checklist

### Firebase Security:

1. **Update Firestore Rules**:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       
       match /{document=**} {
         allow read, write: if request.auth != null && 
           get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
         allow read: if request.auth != null;
       }
     }
   }
   ```

2. **Enable Email Verification**:
   - Go to Authentication → Settings
   - Enable email verification
   - Customize email templates

3. **Set up Password Policy**:
   - Go to Authentication → Settings
   - Configure password requirements
   - Enable account enumeration protection

4. **Configure Authorized Domains**:
   - Go to Authentication → Settings
   - Add your production domain
   - Remove localhost for production

### Application Security:

1. **Environment Variables**:
   - Never commit `.env` files
   - Use platform-specific environment variable settings
   - Rotate API keys regularly

2. **HTTPS Only**:
   - Ensure all traffic uses HTTPS
   - Configure HSTS headers
   - Use secure cookies

3. **Content Security Policy**:
   ```html
   <meta http-equiv="Content-Security-Policy" 
         content="default-src 'self'; 
                  script-src 'self' 'unsafe-inline' https://apis.google.com; 
                  style-src 'self' 'unsafe-inline'; 
                  img-src 'self' data: https:;">
   ```

## 📊 Monitoring & Analytics

### Firebase Analytics:
1. Enable Google Analytics in Firebase
2. Add analytics tracking to key user actions
3. Set up conversion goals

### Performance Monitoring:
1. Enable Firebase Performance Monitoring
2. Monitor page load times
3. Track API response times

### Error Tracking:
1. Set up Firebase Crashlytics
2. Implement error boundaries in React
3. Log critical errors to Firebase

## 🔄 CI/CD Pipeline

### GitHub Actions Example:

```yaml
name: Deploy to Firebase Hosting

on:
  push:
    branches: [ main ]

jobs:
  build_and_deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        env:
          VITE_FIREBASE_API_KEY: ${{ secrets.FIREBASE_API_KEY }}
          VITE_FIREBASE_AUTH_DOMAIN: ${{ secrets.FIREBASE_AUTH_DOMAIN }}
          VITE_FIREBASE_PROJECT_ID: ${{ secrets.FIREBASE_PROJECT_ID }}
          VITE_FIREBASE_STORAGE_BUCKET: ${{ secrets.FIREBASE_STORAGE_BUCKET }}
          VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ secrets.FIREBASE_MESSAGING_SENDER_ID }}
          VITE_FIREBASE_APP_ID: ${{ secrets.FIREBASE_APP_ID }}
          VITE_DEMO_MODE: false
          
      - name: Deploy to Firebase
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: ${{ secrets.GITHUB_TOKEN }}
          firebaseServiceAccount: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          channelId: live
          projectId: your-project-id
```

## 🎯 Performance Optimization

### Build Optimization:
1. **Code Splitting**: Vite automatically splits code
2. **Tree Shaking**: Remove unused code
3. **Asset Optimization**: Compress images and assets
4. **Bundle Analysis**: Use `npm run build -- --analyze`

### Runtime Optimization:
1. **Lazy Loading**: Implement route-based code splitting
2. **Caching**: Configure proper cache headers
3. **CDN**: Use Firebase Hosting's global CDN
4. **Compression**: Enable gzip/brotli compression

## 🔧 Maintenance

### Regular Tasks:
1. **Update Dependencies**: Monthly security updates
2. **Monitor Performance**: Weekly performance reviews
3. **Backup Data**: Automated Firestore exports
4. **Security Audits**: Quarterly security reviews

### Monitoring Dashboards:
1. **Firebase Console**: Real-time usage metrics
2. **Google Analytics**: User behavior tracking
3. **Performance Monitoring**: Page load times
4. **Error Tracking**: Application errors and crashes

## 📞 Support & Documentation

### Resources:
- **Firebase Documentation**: https://firebase.google.com/docs
- **Vite Documentation**: https://vitejs.dev/guide/
- **React Documentation**: https://react.dev/
- **Tailwind CSS**: https://tailwindcss.com/docs

### Getting Help:
- **Firebase Support**: Firebase Console → Support
- **Community Forums**: Stack Overflow, Reddit
- **GitHub Issues**: For code-specific problems