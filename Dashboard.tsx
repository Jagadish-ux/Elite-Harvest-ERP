import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  IndianRupee,
  AlertTriangle,
  CheckCircle,
  Clock,
  Sprout,
  Truck,
  Calendar,
  BarChart3,
  PieChart,
  Download,
  Brain
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { useFirestore } from '../hooks/useFirestore';
import { DashboardKPI, Sale, Expense, Yield, Employee, Customer, Task, InventoryItem, Attendance, Dispatch, Product } from '../types';
import { getOverduePayments } from '../utils/invoiceGenerator';
import { format, subDays, isAfter, isBefore, differenceInDays } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';
import Logo from '../components/Logo';
import toast from 'react-hot-toast';
import { generateInvoice } from '../utils/invoiceGenerator';
import DataQualityAlerts from '../components/DataQualityAlerts';
import { DataQualityService } from '../services/dataQualityService';
import { NotificationService } from '../services/notificationService';

const Dashboard: React.FC = () => {
  const { data: sales, loading: salesLoading } = useFirestore<Sale>('sales');
  const { data: expenses, loading: expensesLoading } = useFirestore<Expense>('expenses');
  const { data: yields, loading: yieldsLoading } = useFirestore<Yield>('yields');
  const { data: employees, loading: employeesLoading } = useFirestore<Employee>('employees');
  const { data: customers, loading: customersLoading } = useFirestore<Customer>('customers');
  const { data: tasks, loading: tasksLoading } = useFirestore<Task>('tasks');
  const { data: inventory, loading: inventoryLoading } = useFirestore<InventoryItem>('inventory');
  const { data: attendance, loading: attendanceLoading } = useFirestore<Attendance>('attendance');
  const { data: dispatches, loading: dispatchesLoading } = useFirestore<Dispatch>('dispatches');
  const { data: products } = useFirestore<Product>('products');

  const dataQualityService = DataQualityService.getInstance();
  const notificationService = NotificationService.getInstance();

  const [kpis, setKpis] = useState<DashboardKPI>({
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    totalYield: 0,
    pendingPayments: 0,
    activeEmployees: 0,
    completedTasks: 0,
    lowStockItems: 0,
  });

  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [yieldData, setYieldData] = useState<any[]>([]);
  const [taskStatusData, setTaskStatusData] = useState<any[]>([]);
  const [productivityData, setProductivityData] = useState<any[]>([]);
  const [qualityTrendData, setQualityTrendData] = useState<any[]>([]);
  const [duePendingPayments, setDuePendingPayments] = useState<any[]>([]);

  const [overduePayments, setOverduePayments] = useState<Array<{
    sale: Sale;
    customer: Customer;
    daysOverdue: number;
    overdueAmount: number;
  }>>([]);
  
  const isLoading = salesLoading || expensesLoading || yieldsLoading || employeesLoading || 
                   customersLoading || tasksLoading || inventoryLoading || attendanceLoading || dispatchesLoading;

  const filterDataByTimeframe = (data: any[], dateField: string = 'createdAt') => {
    const cutoffDate = subDays(new Date(), 30); // Last 30 days
    return data.filter(item => {
      const itemDate = new Date(item[dateField]);
      return isAfter(itemDate, cutoffDate);
    });
  };

  const handleGenerateInvoice = async (sale: Sale) => {
    const loadingToast = toast.loading('Generating invoice...');
    
    try {
      const customer = customers.find(c => c.id === sale.customerId);
      const product = products.find(p => p.id === sale.productId);
      
      if (!customer || !product) {
        toast.error('Unable to generate invoice: Missing customer or product data', { id: loadingToast });
        return;
      }
      
      const invoiceData = {
        sale,
        customer,
        product
      };
      
      const success = await generateInvoice(invoiceData);
      if (success) {
        toast.success('Invoice generated successfully!', { id: loadingToast });
      }
    } catch (error) {
      console.error('Error generating invoice:', error);
      toast.error('Failed to generate invoice. Please try again.', { id: loadingToast });
    }
  };

  useEffect(() => {
    if (!isLoading) {
      // Check for data quality issues and create notifications
      const anomalies = dataQualityService.detectAnomalies(sales, expenses, yields, attendance, inventory);
      
      // Create notifications for critical anomalies
      anomalies.filter(a => a.severity === 'critical').forEach(async (anomaly) => {
        await notificationService.createNotification(
          'error',
          'Critical Data Issue',
          anomaly.description,
          undefined, // System-wide
          '/dashboard',
          'View Dashboard'
        );
      });
      
      const timeframeSales = filterDataByTimeframe(sales, 'saleDate');
      const timeframeExpenses = filterDataByTimeframe(expenses, 'date');
      const timeframeYields = filterDataByTimeframe(yields, 'date');

      // Essential KPIs only
      const totalRevenue = timeframeSales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
      const totalExpenses = timeframeExpenses.reduce((sum, expense) => sum + expense.amount, 0);
      const netProfit = totalRevenue - totalExpenses;
      const totalYield = timeframeYields.reduce((sum, yieldItem) => sum + (yieldItem.quantity || 0), 0);
      const pendingPayments = sales
        .filter(sale => sale.paymentStatus !== 'paid')
        .reduce((sum, sale) => sum + ((sale.totalAmount || 0) - (sale.paidAmount || 0)), 0);
      const activeEmployees = employees.filter(emp => emp.isActive).length;
      const completedTasks = tasks.filter(task => task.status === 'completed').length;
      const lowStockItems = inventory.filter(item => item.currentStock <= item.minStockLevel).length;

      setKpis({
        totalRevenue,
        totalExpenses,
        netProfit,
        totalYield,
        pendingPayments,
        activeEmployees,
        completedTasks,
        lowStockItems,
      });

      // Calculate overdue payments
      const overdue = getOverduePayments(sales, customers);
      setOverduePayments(overdue);
      
      // Create notifications for overdue payments
      overdue.slice(0, 5).forEach(async (payment) => {
        await notificationService.createOverduePaymentAlert(
          payment.customer.name,
          payment.overdueAmount,
          payment.daysOverdue
        );
      });
      
      // Calculate due and pending payments for customers
      const duePayments = sales
        .filter(sale => sale.paymentStatus !== 'paid')
        .map(sale => {
          const customer = customers.find(c => c.id === sale.customerId);
          return {
            sale,
            customer,
            dueAmount: (sale.totalAmount || 0) - (sale.paidAmount || 0)
          };
        })
        .filter(item => item.customer)
        .slice(0, 5); // Show top 5
      
      setDuePendingPayments(duePayments);
      
      // Generate charts data
      generateChartsData(timeframeSales, timeframeExpenses, timeframeYields);
    }
  }, [sales, expenses, yields, employees, customers, tasks, inventory, attendance, dispatches, products, isLoading]);

  const generateChartsData = (timeframeSales: Sale[], timeframeExpenses: Expense[], timeframeYields: Yield[]) => {
    // Revenue vs Expenses over time
    const periods = 6; // Last 6 months
    const monthlyData = [];
    
    for (let i = periods - 1; i >= 0; i--) {
      const periodStart = subDays(new Date(), (i + 1) * 30);
      const periodEnd = subDays(new Date(), i * 30);
      
      const periodSales = timeframeSales.filter(sale => {
        const saleDate = new Date(sale.saleDate);
        return saleDate >= periodStart && saleDate <= periodEnd;
      });
      
      const periodExpenses = timeframeExpenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= periodStart && expenseDate <= periodEnd;
      });
      
      const periodRevenue = periodSales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
      const periodExpenseTotal = periodExpenses.reduce((sum, expense) => sum + expense.amount, 0);
      
      monthlyData.push({
        period: format(periodStart, 'MMM'),
        revenue: periodRevenue,
        expenses: periodExpenseTotal,
        profit: periodRevenue - periodExpenseTotal
      });
    }
    setRevenueData(monthlyData);

    // Yield by product
    const productYields = products.map(product => {
      const productYieldRecords = timeframeYields.filter(y => y.productId === product.id);
      const totalQuantity = productYieldRecords.reduce((sum, y) => sum + (y.quantity || 0), 0);
      const gradeA = productYieldRecords.reduce((sum, y) => sum + ((y as any).gradeA || 0), 0);
      const gradeB = productYieldRecords.reduce((sum, y) => sum + ((y as any).gradeB || 0), 0);
      
      return {
        product: product.name,
        quantity: totalQuantity,
        gradeA,
        gradeB,
        quality: gradeA > gradeB ? 'High' : 'Medium'
      };
    }).filter(item => item.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);
    
    setYieldData(productYields);

    // Task status
    const taskCounts = {
      completed: tasks.filter(t => t.status === 'completed').length,
      in_progress: tasks.filter(t => t.status === 'in_progress').length,
      pending: tasks.filter(t => t.status === 'pending').length,
      cancelled: tasks.filter(t => t.status === 'cancelled').length,
    };

    const taskStatusArray = [
      { name: 'Completed', value: taskCounts.completed, color: '#10B981' },
      { name: 'In Progress', value: taskCounts.in_progress, color: '#F59E0B' },
      { name: 'Pending', value: taskCounts.pending, color: '#EF4444' },
      { name: 'Cancelled', value: taskCounts.cancelled, color: '#6B7280' },
    ].filter(item => item.value > 0);

    setTaskStatusData(taskStatusArray);

    // Quality trends
    const qualityTrends = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayYields = timeframeYields.filter(y => {
        const yieldDate = new Date(y.date);
        return format(yieldDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
      });

      const gradeACount = dayYields.filter(y => y.grade === 'A').length;
      const gradeBCount = dayYields.filter(y => y.grade === 'B').length;
      const gradeCCount = dayYields.filter(y => y.grade === 'C').length;
      const total = gradeACount + gradeBCount + gradeCCount;

      qualityTrends.push({
        date: format(date, 'MMM dd'),
        gradeA: total > 0 ? (gradeACount / total) * 100 : 0,
        gradeB: total > 0 ? (gradeBCount / total) * 100 : 0,
        gradeC: total > 0 ? (gradeCCount / total) * 100 : 0,
      });
    }
    setQualityTrendData(qualityTrends);
  };

  const KPICard: React.FC<{
    title: string;
    value: string | number;
    change?: number;
    icon: React.ReactNode;
    gradient: string;
    delay?: number;
    subtitle?: string;
    trend?: 'up' | 'down' | 'neutral';
    interactive?: boolean;
    onClick?: () => void;
  }> = ({ title, value, change, icon, gradient, delay = 0, subtitle, trend, interactive = false, onClick }) => (
    <div 
      className={`premium-card-compact hover-lift hover-glow bounce-in ${interactive ? 'cursor-pointer' : ''}`}
      style={{ animationDelay: `${delay}s` }}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <p className="text-white/70 text-xs font-medium mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">
            {typeof value === 'number' && title.includes('₹') ? `₹${value.toLocaleString('en-IN')}` : 
             typeof value === 'number' && title.includes('%') ? `${value.toFixed(1)}%` :
             typeof value === 'number' ? value.toLocaleString('en-IN') : value}
          </p>
          {subtitle && (
            <p className="text-white/60 text-xs mt-1">{subtitle}</p>
          )}
          {change !== undefined && (
            <div className={`flex items-center mt-2 ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change >= 0 ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
              <span className="text-xs font-semibold">{Math.abs(change).toFixed(1)}%</span>
              <span className="text-white/60 text-xs ml-2">vs prev period</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-r ${gradient} shadow-2xl floating`}>
          {icon}
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-8 fade-in">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold gradient-text-primary mb-4">Farm Dashboard</h1>
          <p className="text-white/70 text-lg">Loading your farm insights...</p>
        </div>
        <LoadingSkeleton type="card" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <LoadingSkeleton type="chart" />
          <LoadingSkeleton type="chart" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 page-transition">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-6">
          <Logo size="xl" showText={true} showTagline={true} className="mr-6" />
        </div>
        <p className="dashboard-subtitle text-xl mb-6">Real-time insights into your farm operations</p>
      </div>

      {/* Essential KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total Revenue"
          value={kpis.totalRevenue}
          icon={<IndianRupee className="h-8 w-8 text-white" />}
          gradient="from-emerald-500 to-green-600"
          delay={0}
        />
        <KPICard
          title="Net Profit"
          value={kpis.netProfit}
          icon={<TrendingUp className="h-8 w-8 text-white" />}
          gradient="from-sky-500 to-blue-600"
          delay={0.1}
        />
        <KPICard
          title="Total Yield"
          value={`${kpis.totalYield.toLocaleString('en-IN')} kg`}
          icon={<Sprout className="h-8 w-8 text-white" />}
          gradient="from-teal-500 to-cyan-600"
          delay={0.2}
        />
        <KPICard
          title="Active Employees"
          value={kpis.activeEmployees}
          icon={<Users className="h-8 w-8 text-white" />}
          gradient="from-purple-500 to-pink-600"
          delay={0.3}
        />
      </div>

      {/* Due Payments Section */}
      {duePendingPayments.length > 0 && (
        <div className="premium-card hover-lift slide-up">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Customers with Due Payments</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-yellow-500 to-orange-600">
              <Clock className="h-5 w-5 text-white" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-white/10 text-left">
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm rounded-tl-lg">Customer</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Invoice</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Due Amount</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Status</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody>
                {duePendingPayments.map((payment, index) => (
                  <tr key={index} className={`${index % 2 === 0 ? 'bg-white/5' : ''} hover:bg-white/10 transition-colors duration-150`}>
                    <td className="px-4 py-3 text-white/90">{payment.customer?.name}</td>
                    <td className="px-4 py-3 text-white/90">{payment.sale.invoiceNumber}</td>
                    <td className="px-4 py-3 text-white/90">₹{payment.dueAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        payment.sale.paymentStatus === 'pending' ? 'bg-red-500/20 text-red-300' : 
                        'bg-yellow-500/20 text-yellow-300'
                      }`}>
                        {payment.sale.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button 
                        onClick={() => handleGenerateInvoice(payment.sale)}
                        className="flex items-center space-x-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 text-xs"
                      >
                        <Download className="h-3 w-3" />
                        <span>Invoice</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Overdue Payments Section */}
      {overduePayments.length > 0 && (
        <div className="premium-card hover-lift slide-up">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Overdue Payments</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600">
              <AlertTriangle className="h-5 w-5 text-white" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-white/10 text-left">
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm rounded-tl-lg">Customer</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Invoice</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Amount</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm">Days Overdue</th>
                  <th className="px-4 py-3 text-white/80 font-semibold text-sm rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody>
                {overduePayments.slice(0, 5).map((overdue, index) => (
                  <tr key={index} className={`${index % 2 === 0 ? 'bg-white/5' : ''} hover:bg-white/10 transition-colors duration-150`}>
                    <td className="px-4 py-3 text-white/90">{overdue.customer.name}</td>
                    <td className="px-4 py-3 text-white/90">{overdue.sale.invoiceNumber}</td>
                    <td className="px-4 py-3 text-white/90">₹{overdue.overdueAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        overdue.daysOverdue > 30 ? 'bg-red-500/20 text-red-300' : 
                        overdue.daysOverdue > 15 ? 'bg-orange-500/20 text-orange-300' : 
                        'bg-yellow-500/20 text-yellow-300'
                      }`}>
                        {overdue.daysOverdue} days
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button 
                        onClick={() => handleGenerateInvoice(overdue.sale)}
                        className="flex items-center space-x-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 text-xs"
                      >
                        <Download className="h-3 w-3" />
                        <span>Invoice</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {overduePayments.length > 5 && (
            <div className="mt-4 text-center">
              <p className="text-white/60 text-sm">
                + {overduePayments.length - 5} more overdue payments
              </p>
            </div>
          )}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Data Quality Alerts */}
        <DataQualityAlerts />
        
        {/* Revenue vs Expenses Chart */}
        <div className="premium-card hover-lift slide-up">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Financial Performance</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
          {revenueData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="period" 
                  stroke="#6b7280" 
                  fontSize={12}
                  fontWeight={500}
                />
                <YAxis 
                  stroke="#6b7280" 
                  fontSize={12}
                  fontWeight={500}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '16px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: '#1f2937'
                  }}
                  formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, '']} 
                />
                <Area type="monotone" dataKey="revenue" stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                <Area type="monotone" dataKey="expenses" stackId="2" stroke="#EF4444" fill="#EF4444" fillOpacity={0.6} />
                <Line type="monotone" dataKey="profit" stroke="#8B5CF6" strokeWidth={3} dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-white/60">
              <div className="text-center">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No financial data available yet</p>
                <p className="text-sm mt-2">Start recording sales and expenses to see trends</p>
              </div>
            </div>
          )}
        </div>

        {/* Task Status */}
        <div className="premium-card hover-lift slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Task Status</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
          </div>
          {taskStatusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <RechartsPieChart>
                  <Pie
                    data={taskStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={30}
                    outerRadius={60}
                    dataKey="value"
                    stroke="none"
                  >
                    {taskStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {taskStatusData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-2`} style={{ backgroundColor: item.color }} />
                      <span className="text-white/80 font-medium text-sm">{item.name}</span>
                    </div>
                    <span className="text-white font-bold text-sm">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-white/60">
              <div className="text-center">
                <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No tasks created yet</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quality Trends */}
        <div className="premium-card hover-lift slide-up">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Quality Trends</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600">
              <Sprout className="h-5 w-5 text-white" />
            </div>
          </div>
          {qualityTrendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={qualityTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={10} />
                <YAxis stroke="#6b7280" fontSize={10} />
                <Tooltip />
                <Area type="monotone" dataKey="gradeA" stackId="1" stroke="#10B981" fill="#10B981" />
                <Area type="monotone" dataKey="gradeB" stackId="1" stroke="#F59E0B" fill="#F59E0B" />
                <Area type="monotone" dataKey="gradeC" stackId="1" stroke="#EF4444" fill="#EF4444" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-white/60">
              <div className="text-center">
                <Sprout className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No quality data yet</p>
              </div>
            </div>
          )}
        </div>

        {/* Yield by Product */}
        <div className="premium-card hover-lift slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Top Products</h3>
            <div className="p-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600">
              <Package className="h-5 w-5 text-white" />
            </div>
          </div>
          {yieldData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={yieldData.slice(0, 4)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="product" stroke="#6b7280" fontSize={10} />
                <YAxis stroke="#6b7280" fontSize={10} />
                <Tooltip />
                <Bar dataKey="quantity" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#A855F7" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-white/60">
              <div className="text-center">
                <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No yield data yet</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Alerts Section */}
      <div className="premium-card slide-up" style={{ animationDelay: '0.6s' }}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">Farm Alerts & Insights</h3>
          <div className="p-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600">
            <AlertTriangle className="h-5 w-5 text-white" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpis.lowStockItems > 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-red-500/20 to-rose-500/20 border border-red-500/30">
              <div className="flex items-center mb-2">
                <AlertTriangle className="h-5 w-5 text-red-400 mr-2" />
                <span className="text-red-200 font-medium">Low Stock Alert</span>
              </div>
              <p className="text-red-300/80 text-sm">{kpis.lowStockItems} items need restocking</p>
            </div>
          )}
          
          {kpis.pendingPayments > 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30">
              <div className="flex items-center mb-2">
                <Clock className="h-5 w-5 text-yellow-400 mr-2" />
                <span className="text-yellow-200 font-medium">Payment Due</span>
              </div>
              <p className="text-yellow-300/80 text-sm">₹{kpis.pendingPayments.toLocaleString('en-IN')} outstanding</p>
            </div>
          )}
          
          {overduePayments.length > 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-red-500/20 to-pink-500/20 border border-red-500/30">
              <div className="flex items-center mb-2">
                <AlertTriangle className="h-5 w-5 text-red-400 mr-2" />
                <span className="text-red-200 font-medium">Overdue Payments</span>
              </div>
              <div className="space-y-1">
                {overduePayments.slice(0, 3).map((overdue, index) => (
                  <div key={index} className="text-red-300/80 text-xs">
                    {overdue.customer.name}: ₹{overdue.overdueAmount.toLocaleString('en-IN')} ({overdue.daysOverdue} days overdue)
                  </div>
                ))}
                {overduePayments.length > 3 && (
                  <div className="text-red-300/60 text-xs">
                    +{overduePayments.length - 3} more overdue payments
                  </div>
                )}
              </div>
            </div>
          )}
          
          {kpis.lowStockItems === 0 && kpis.pendingPayments === 0 && overduePayments.length === 0 && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/20 to-green-500/20 border border-emerald-500/30">
              <div className="flex items-center mb-2">
                <CheckCircle className="h-5 w-5 text-emerald-400 mr-2" />
                <span className="text-emerald-200 font-medium">All Systems Good</span>
              </div>
              <p className="text-emerald-300/80 text-sm">Farm operations running smoothly</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;