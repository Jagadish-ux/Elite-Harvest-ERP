# Elite Harvest ERP

A comprehensive farm management system built with React, TypeScript, Tailwind CSS, and Firebase.

## Features

### 🔐 Authentication & User Management
- Secure email/password authentication
- Admin and employee roles
- Password reset functionality
- Demo mode for testing

### 📊 Dashboard & Analytics
- Real-time KPIs and metrics
- Revenue vs expenses tracking
- Yield analytics by product
- Task status overview
- Low stock alerts
- Pending payment notifications

### 🌾 Core Modules
- **Products**: Manage farm products with categories, varieties, and pricing
- **Customers**: Customer management with credit terms and payment tracking
- **Employees**: Employee records with attendance and wage management
- **Yield Tracking**: Record harvests by grade and location
- **Dispatch & Sales**: Manage product dispatch and sales workflows
- **Expenses**: Track all farm expenses with receipt management
- **Inventory**: Stock management with alerts and supplier info
- **Tasks**: Assign and track farm tasks by priority and status

### 📈 Reporting & Export
- Comprehensive reporting system
- PDF and Excel export capabilities
- Branded reports with company information
- Real-time data synchronization

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Firebase (Firestore, Authentication, Storage)
- **Charts**: Recharts
- **Forms**: React Hook Form with Yup validation
- **Icons**: Lucide React
- **Build Tool**: Vite

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Firebase project (for production)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd elite-harvest-erp
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. For demo mode (default):
```bash
# The .env file is already configured for demo mode
# No additional setup required
```

5. For production setup:
   - Create a Firebase project
   - Enable Authentication and Firestore
   - Update the .env file with your Firebase config
   - Set VITE_DEMO_MODE=false

### Development

Start the development server:
```bash
npm run dev
```

For demo mode with Firebase emulators:
```bash
# Install Firebase CLI if not already installed
npm install -g firebase-tools

# Start emulators (in a separate terminal)
firebase emulators:start

# Start the development server
npm run dev
```

### Demo Credentials

When in demo mode, use these credentials:
- **Email**: admin@eliteharvest.com
- **Password**: demo123

Or click "Click to fill demo credentials" on the login page.

### Building for Production

```bash
npm run build
```

### Deployment

#### Firebase Hosting (Recommended)

1. Install Firebase CLI:
```bash
npm install -g firebase-tools
```

2. Login to Firebase:
```bash
firebase login
```

3. Initialize Firebase in your project:
```bash
firebase init hosting
```

4. Build and deploy:
```bash
npm run build
firebase deploy
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Auth/           # Authentication components
│   └── Layout/         # Layout components
├── contexts/           # React contexts
├── hooks/              # Custom hooks
├── pages/              # Page components
├── types/              # TypeScript type definitions
├── config/             # Configuration files
└── utils/              # Utility functions
```

## Features Overview

### Dashboard
- Real-time KPIs (Revenue, Profit, Yield, Employees)
- Interactive charts for revenue vs expenses
- Yield tracking by product
- Task status visualization
- Alert system for low stock and pending payments

### Product Management
- Add/edit/delete products
- Categorization and variety tracking
- Price management per unit
- Search and filter functionality

### Customer Management
- Customer profiles with contact information
- Credit terms management (Cash, 7/10/15/30 days)
- Outstanding amount tracking
- Payment history

### Employee Management
- Employee profiles with personal details
- Auto-generated employee IDs
- Bank and emergency contact details
- Regular vs daily worker classification
- Wage management

### Attendance System
- Check-in/check-out functionality
- Hours worked calculation
- Wage calculation based on attendance
- Attendance reports and analytics

### Yield Tracking
- Record harvests by product and grade
- Location-based tracking
- Harvester assignment
- Quality grading (A, B, C)

### Sales & Dispatch
- Link yields to dispatch records
- Customer assignment for sales
- Payment status tracking
- Invoice generation
- Automated payment calculations

### Expense Management
- Categorized expense tracking
- Receipt upload and management
- Labor cost integration with attendance
- Vendor management

### Inventory Management
- Stock level monitoring
- Min/max stock alerts
- Supplier information
- Stock movement tracking

### Task Management
- Task creation and assignment
- Priority levels (Low, Medium, High, Urgent)
- Status tracking (Pending, In Progress, Completed)
- Due date management
- Time tracking

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.

---

**Elite Harvest ERP** - Empowering modern farming with technology.