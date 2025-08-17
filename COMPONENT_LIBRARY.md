# 🧩 Elite Harvest ERP - Component Library

## Overview

This document provides comprehensive documentation for all reusable components in the Elite Harvest ERP system.

## Core Components

### `Logo`

A flexible logo component with multiple variants and sizes.

#### Props
```typescript
interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  variant?: 'default' | 'white' | 'dark';
  className?: string;
}
```

#### Usage
```tsx
// Basic logo
<Logo />

// Large logo with text and tagline
<Logo size="xl" showText={true} showTagline={true} />

// White variant for dark backgrounds
<Logo variant="white" showText={true} />
```

#### Variants
- **default**: Standard logo with white background
- **white**: Transparent background for dark themes
- **dark**: Dark background variant

### `AccessControl`

Conditionally renders content based on user roles.

#### Props
```typescript
interface AccessControlProps {
  roles: ('admin' | 'employee')[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}
```

#### Usage
```tsx
// Admin-only content
<AccessControl roles={['admin']}>
  <button onClick={deleteItem}>Delete</button>
</AccessControl>

// Multiple roles with fallback
<AccessControl 
  roles={['admin', 'employee']} 
  fallback={<p>Access denied</p>}
>
  <SensitiveComponent />
</AccessControl>
```

### `Pagination`

Handles pagination for large datasets.

#### Props
```typescript
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}
```

#### Usage
```tsx
<Pagination
  currentPage={currentPage}
  totalPages={totalPages}
  onPageChange={setCurrentPage}
  className="mt-8"
/>
```

#### Features
- Smart page number display (shows ellipsis for large page counts)
- Keyboard navigation support
- Responsive design

### `LoadingSkeleton`

Provides loading placeholders for different content types.

#### Props
```typescript
interface LoadingSkeletonProps {
  type?: 'card' | 'table' | 'chart' | 'list';
  count?: number;
  className?: string;
}
```

#### Usage
```tsx
// Card grid skeleton
<LoadingSkeleton type="card" count={6} />

// Table skeleton
<LoadingSkeleton type="table" />

// Chart skeleton
<LoadingSkeleton type="chart" />
```

### `ErrorBoundary`

Catches and handles React component errors gracefully.

#### Usage
```tsx
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

#### Features
- Displays user-friendly error messages
- Provides recovery options (reload, go home)
- Shows technical details in development mode
- Maintains branding consistency

## Layout Components

### `Layout`

Main application layout with sidebar and header.

#### Features
- Responsive sidebar with mobile overlay
- Sticky header with notifications
- Footer with attribution
- Floating action button integration

### `Header`

Application header with navigation and user controls.

#### Features
- Mobile menu toggle
- Global search (placeholder)
- Notification center with unread count
- User profile with role indication
- Demo mode indicator

### `Sidebar`

Navigation sidebar with role-based menu items.

#### Features
- Responsive design (overlay on mobile)
- Active route highlighting
- Role-based navigation items
- AI Assistant integration
- Gradient icons for visual appeal

## Form Components

### Form Validation

All forms use `react-hook-form` with `yup` validation:

```typescript
const schema = yup.object({
  name: yup.string().required('Name is required'),
  email: yup.string().email('Invalid email'),
  amount: yup.number().positive('Must be positive').required('Required'),
});

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: yupResolver(schema)
});
```

### Input Styling

Consistent input styling across the application:

```css
.input-glass {
  @apply bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300;
}
```

## Data Components

### `DataQualityAlerts`

Displays data quality issues and anomalies.

#### Features
- Real-time anomaly detection
- Severity-based color coding
- Expandable alert list
- Refresh functionality
- Suggested actions for each issue

### `NotificationCenter`

Centralized notification management.

#### Features
- Real-time notification updates
- Mark as read functionality
- Type-based icons and colors
- Action buttons for notifications
- Responsive slide-out panel

## AI Components

### `AIAssistant`

Comprehensive AI assistant interface.

#### Features
- Multiple analysis tabs (Insights, Forecast, Planning, Market)
- Confidence scoring with visual indicators
- Expandable/collapsible interface
- Real-time data analysis
- Explainable AI recommendations

### `AIInsightsWidget`

Dashboard widget for quick AI insights.

#### Features
- Top 3 priority insights
- Confidence visualization
- Quick access to full AI assistant
- Priority-based color coding

## Utility Components

### `Attribution`

Consistent branding and attribution across the app.

#### Variants
- **footer**: Standard footer attribution
- **compact**: Minimal version for tight spaces
- **detailed**: Full attribution with features

## Styling System

### CSS Classes

#### Premium Cards
```css
.premium-card {
  @apply bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300;
}
```

#### Gradient Buttons
```css
.btn-gradient-primary {
  @apply bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300;
}
```

#### Status Badges
```css
.status-badge {
  @apply px-3 py-1 rounded-full text-xs font-semibold;
}

.status-success {
  @apply bg-green-100 text-green-800;
}
```

### Animations

#### Entrance Animations
- `bounce-in`: Bouncy entrance effect
- `slide-up`: Slide up from bottom
- `fade-in`: Simple fade in
- `floating`: Continuous floating animation

#### Hover Effects
- `hover-lift`: Subtle lift on hover
- `hover-glow`: Glow effect on hover
- `interactive`: Combined hover effects

## Accessibility Features

### Keyboard Navigation
- All interactive elements are keyboard accessible
- Proper focus management
- Skip links for main content

### Screen Reader Support
- Semantic HTML structure
- ARIA labels and descriptions
- Proper heading hierarchy

### Color Contrast
- WCAG AA compliant color combinations
- High contrast mode support
- Color-blind friendly palettes

### Responsive Design
- Mobile-first approach
- Flexible grid layouts
- Touch-friendly interface elements

## Best Practices

### Component Structure
```tsx
interface ComponentProps {
  // Required props first
  title: string;
  data: DataType[];
  
  // Optional props with defaults
  variant?: 'default' | 'compact';
  className?: string;
  onAction?: () => void;
}

const Component: React.FC<ComponentProps> = ({ 
  title, 
  data, 
  variant = 'default',
  className = '',
  onAction 
}) => {
  // Component logic
  return (
    <div className={`base-classes ${className}`}>
      {/* Component content */}
    </div>
  );
};
```

### State Management
- Use local state for component-specific data
- Use context for global application state
- Use custom hooks for data fetching

### Error Handling
- Wrap components in error boundaries
- Provide fallback UI for error states
- Log errors for debugging

### Performance
- Use React.memo for expensive components
- Implement proper dependency arrays in useEffect
- Avoid unnecessary re-renders

## Testing Guidelines

### Component Testing
```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import Component from './Component';

describe('Component', () => {
  it('renders correctly', () => {
    render(<Component title="Test" data={[]} />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
  
  it('handles user interactions', () => {
    const onAction = jest.fn();
    render(<Component title="Test" data={[]} onAction={onAction} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(onAction).toHaveBeenCalled();
  });
});
```

### Accessibility Testing
- Test with screen readers
- Verify keyboard navigation
- Check color contrast ratios
- Validate ARIA attributes

## Contributing

### Adding New Components
1. Create component in appropriate directory
2. Add TypeScript interfaces for props
3. Implement accessibility features
4. Add to this documentation
5. Write unit tests
6. Update Storybook (if applicable)

### Modifying Existing Components
1. Maintain backward compatibility
2. Update documentation
3. Add migration notes if needed
4. Test across all usage contexts
5. Update related components if necessary