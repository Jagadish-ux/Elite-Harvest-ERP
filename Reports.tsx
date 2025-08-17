import React, { useState } from 'react';
import { FileText, Download, Calendar, Filter, TrendingUp, Users, Package, IndianRupee, BarChart3, PieChart, Truck } from 'lucide-react';
import Logo from '../components/Logo';
import { useFirestore } from '../hooks/useFirestore';
import { Product, Customer, Employee, Sale, Expense, Yield, Attendance, Dispatch } from '../types';
import { exportToPDF, exportToExcel, ExportData } from '../utils/exportUtils';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const Reports: React.FC = () => {
  const { data: products } = useFirestore<Product>('products');
  const { data: customers } = useFirestore<Customer>('customers');
  const { data: dispatches } = useFirestore<Dispatch>('dispatches');
  const { data: employees } = useFirestore<Employee>('employees');
  const { data: sales } = useFirestore<Sale>('sales');
  const { data: expenses } = useFirestore<Expense>('expenses');
  const { data: yields } = useFirestore<Yield>('yields');
  const { data: attendance } = useFirestore<Attendance>('attendance');

  const [selectedReport, setSelectedReport] = useState<string>('');
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'year' | 'custom'>('month');
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);

  const reportTypes = [
    { 
      id: 'sales', 
      name: 'Sales Report', 
      icon: IndianRupee, 
      description: 'Detailed sales transactions and revenue',
      gradient: 'from-green-500 to-emerald-600'
    },
    { 
      id: 'expenses', 
      name: 'Expense Report', 
      icon: FileText, 
      description: 'All expenses and cost analysis',
      gradient: 'from-red-500 to-pink-600'
    },
    { 
      id: 'yield', 
      name: 'Yield Report', 
      icon: Package, 
      description: 'Harvest yields and production data',
      gradient: 'from-purple-500 to-pink-600'
    },
    { 
      id: 'attendance', 
      name: 'Attendance Report', 
      icon: Users, 
      description: 'Employee attendance and wages',
      gradient: 'from-blue-500 to-indigo-600'
    },
    { 
      id: 'dispatch', 
      name: 'Dispatch Report', 
      icon: Truck, 
      description: 'Product dispatch tracking and delivery status',
      gradient: 'from-cyan-500 to-blue-600'
    },
    { 
      id: 'customers', 
      name: 'Customer Report', 
      icon: Users, 
      description: 'Customer details and outstanding amounts',
      gradient: 'from-cyan-500 to-blue-600'
    },
    { 
      id: 'products', 
      name: 'Product Report', 
      icon: Package, 
      description: 'Product catalog and pricing',
      gradient: 'from-orange-500 to-red-600'
    },
    { 
      id: 'financial', 
      name: 'Financial Summary', 
      icon: TrendingUp, 
      description: 'Overall financial performance',
      gradient: 'from-violet-500 to-purple-600'
    },
  ];

  const getDateRangeFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case 'today':
        return { start: new Date(now.getFullYear(), now.getMonth(), now.getDate()), end: now };
      case 'week':
        return { start: subDays(now, 7), end: now };
      case 'month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'year':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'custom':
        return { start: new Date(startDate), end: new Date(endDate) };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const filterDataByDate = (data: any[], dateField: string = 'createdAt') => {
    const { start, end } = getDateRangeFilter();
    return data.filter(item => {
      const itemDate = item[dateField] instanceof Date ? item[dateField] : new Date(item[dateField]);
      return itemDate >= start && itemDate <= end;
    });
  };

  const generateSalesReport = (): ExportData => {
    const filteredSales = filterDataByDate(sales, 'saleDate');
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalPaid = filteredSales.reduce((sum, sale) => sum + sale.paidAmount, 0);
    const totalOutstanding = totalRevenue - totalPaid;

    return {
      title: 'Sales Report',
      data: filteredSales.map(sale => {
        const customer = customers.find(c => c.id === sale.customerId);
        const product = products.find(p => p.id === sale.productId);
        return {
          invoiceNumber: sale.invoiceNumber,
          date: sale.saleDate,
          customer: customer?.name || 'Unknown',
          product: product?.name || 'Unknown',
          quantity: sale.quantity,
          pricePerUnit: `₹${sale.pricePerUnit.toLocaleString('en-IN')}`,
          totalAmount: `₹${sale.totalAmount.toLocaleString('en-IN')}`,
          paidAmount: `₹${sale.paidAmount.toLocaleString('en-IN')}`,
          paymentStatus: sale.paymentStatus,
        };
      }),
      columns: [
        { key: 'invoiceNumber', label: 'Invoice #' },
        { key: 'date', label: 'Date' },
        { key: 'customer', label: 'Customer' },
        { key: 'product', label: 'Product' },
        { key: 'quantity', label: 'Quantity' },
        { key: 'pricePerUnit', label: 'Price/Unit' },
        { key: 'totalAmount', label: 'Total Amount' },
        { key: 'paidAmount', label: 'Paid Amount' },
        { key: 'paymentStatus', label: 'Status' },
      ],
      summary: [
        { label: 'Total Sales', value: filteredSales.length },
        { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}` },
        { label: 'Total Paid', value: `₹${totalPaid.toLocaleString('en-IN')}` },
        { label: 'Outstanding', value: `₹${totalOutstanding.toLocaleString('en-IN')}` },
      ]
    };
  };

  const generateExpenseReport = (): ExportData => {
    const filteredExpenses = filterDataByDate(expenses, 'date');
    const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const laborExpenses = filteredExpenses.filter(e => e.isLabor).reduce((sum, expense) => sum + expense.amount, 0);
    const otherExpenses = totalExpenses - laborExpenses;

    return {
      title: 'Expense Report',
      data: filteredExpenses.map(expense => ({
        date: expense.date,
        category: expense.category,
        subcategory: expense.subcategory || '-',
        description: expense.description,
        amount: `₹${expense.amount.toLocaleString('en-IN')}`,
        paymentMethod: expense.paymentMethod,
        vendor: expense.vendorName || '-',
        type: expense.isLabor ? 'Labor' : 'Material',
      })),
      columns: [
        { key: 'date', label: 'Date' },
        { key: 'category', label: 'Category' },
        { key: 'subcategory', label: 'Subcategory' },
        { key: 'description', label: 'Description' },
        { key: 'amount', label: 'Amount' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'vendor', label: 'Vendor' },
        { key: 'type', label: 'Type' },
      ],
      summary: [
        { label: 'Total Expenses', value: `₹${totalExpenses.toLocaleString('en-IN')}` },
        { label: 'Labor Expenses', value: `₹${laborExpenses.toLocaleString('en-IN')}` },
        { label: 'Other Expenses', value: `₹${otherExpenses.toLocaleString('en-IN')}` },
        { label: 'Number of Transactions', value: filteredExpenses.length },
      ]
    };
  };

  const generateYieldReport = (): ExportData => {
    const filteredYields = filterDataByDate(yields, 'date');
    const totalQuantity = filteredYields.reduce((sum, yieldItem) => sum + yieldItem.quantity, 0);
    const gradeACount = filteredYields.filter(y => y.grade === 'A').length;
    const gradeBCount = filteredYields.filter(y => y.grade === 'B').length;
    const gradeCCount = filteredYields.filter(y => y.grade === 'C').length;

    return {
      title: 'Yield Report',
      data: filteredYields.map(yieldItem => {
        const product = products.find(p => p.id === yieldItem.productId);
        const harvesters = employees.filter(emp => yieldItem.harvestedBy.includes(emp.id));
        return {
          date: yieldItem.date,
          product: product?.name || 'Unknown',
          quantity: `${yieldItem.quantity} ${product?.unit || 'kg'}`,
          grade: yieldItem.grade,
          location: yieldItem.location,
          harvesters: harvesters.map(h => h.name).join(', '),
          notes: yieldItem.notes || '-',
        };
      }),
      columns: [
        { key: 'date', label: 'Date' },
        { key: 'product', label: 'Product' },
        { key: 'quantity', label: 'Quantity' },
        { key: 'grade', label: 'Grade' },
        { key: 'location', label: 'Location' },
        { key: 'harvesters', label: 'Harvesters' },
        { key: 'notes', label: 'Notes' },
      ],
      summary: [
        { label: 'Total Harvests', value: filteredYields.length },
        { label: 'Total Quantity', value: `${totalQuantity.toLocaleString('en-IN')} kg` },
        { label: 'Grade A', value: gradeACount },
        { label: 'Grade B', value: gradeBCount },
        { label: 'Grade C', value: gradeCCount },
      ]
    };
  };

  const generateAttendanceReport = (): ExportData => {
    const filteredAttendance = filterDataByDate(attendance, 'date');
    const totalWages = filteredAttendance.reduce((sum, record) => sum + record.wageEarned, 0);
    const totalHours = filteredAttendance.reduce((sum, record) => sum + record.hoursWorked, 0);
    const presentDays = filteredAttendance.filter(record => record.status === 'present').length;

    return {
      title: 'Attendance Report',
      data: filteredAttendance.map(record => {
        const employee = employees.find(emp => emp.id === record.employeeId);
        return {
          date: record.date,
          employee: employee?.name || 'Unknown',
          employeeId: employee?.employeeId || '-',
          checkIn: record.checkIn ? format(record.checkIn, 'HH:mm') : '-',
          checkOut: record.checkOut ? format(record.checkOut, 'HH:mm') : '-',
          hoursWorked: record.hoursWorked.toFixed(1),
          status: record.status,
          wageEarned: `₹${record.wageEarned.toLocaleString('en-IN')}`,
        };
      }),
      columns: [
        { key: 'date', label: 'Date' },
        { key: 'employee', label: 'Employee' },
        { key: 'employeeId', label: 'Employee ID' },
        { key: 'checkIn', label: 'Check In' },
        { key: 'checkOut', label: 'Check Out' },
        { key: 'hoursWorked', label: 'Hours' },
        { key: 'status', label: 'Status' },
        { key: 'wageEarned', label: 'Wage Earned' },
      ],
      summary: [
        { label: 'Total Present Days', value: presentDays },
        { label: 'Total Hours Worked', value: `${totalHours.toFixed(1)} hrs` },
        { label: 'Total Wages Paid', value: `₹${totalWages.toLocaleString('en-IN')}` },
        { label: 'Average Hours/Day', value: presentDays > 0 ? `${(totalHours / presentDays).toFixed(1)} hrs` : '0 hrs' },
      ]
    };
  };

  const generateDispatchReport = (): ExportData => {
    const filteredDispatches = filterDataByDate(dispatches, 'dispatchDate');
    const totalDispatched = filteredDispatches.reduce((sum, dispatch) => sum + dispatch.quantity, 0);
    const totalGradeA = filteredDispatches.reduce((sum, dispatch) => sum + ((dispatch as any).gradeA || 0), 0);
    const totalGradeB = filteredDispatches.reduce((sum, dispatch) => sum + ((dispatch as any).gradeB || 0), 0);
    
    const statusCounts = filteredDispatches.reduce((acc, dispatch) => {
      acc[dispatch.status] = (acc[dispatch.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      title: 'Dispatch Report',
      data: filteredDispatches.map(dispatch => {
        const customer = customers.find(c => c.id === dispatch.customerId);
        return {
          dispatchDate: dispatch.dispatchDate,
          customer: customer?.name || 'Unknown',
          totalQuantity: `${dispatch.quantity} kg`,
          gradeA: `${(dispatch as any).gradeA || 0} kg`,
          gradeB: `${(dispatch as any).gradeB || 0} kg`,
          vehicleNumber: dispatch.vehicleNumber || '-',
          driverName: dispatch.driverName || '-',
          status: dispatch.status.charAt(0).toUpperCase() + dispatch.status.slice(1),
          notes: (dispatch as any).notes || '-',
        };
      }),
      columns: [
        { key: 'dispatchDate', label: 'Dispatch Date' },
        { key: 'customer', label: 'Customer' },
        { key: 'totalQuantity', label: 'Total Quantity' },
        { key: 'gradeA', label: 'Grade A' },
        { key: 'gradeB', label: 'Grade B' },
        { key: 'vehicleNumber', label: 'Vehicle Number' },
        { key: 'driverName', label: 'Driver Name' },
        { key: 'status', label: 'Status' },
        { key: 'notes', label: 'Notes' },
      ],
      summary: [
        { label: 'Total Dispatches', value: filteredDispatches.length },
        { label: 'Total Quantity Dispatched', value: `${totalDispatched.toLocaleString('en-IN')} kg` },
        { label: 'Grade A Dispatched', value: `${totalGradeA.toLocaleString('en-IN')} kg` },
        { label: 'Grade B Dispatched', value: `${totalGradeB.toLocaleString('en-IN')} kg` },
        { label: 'Pending Dispatches', value: statusCounts.pending || 0 },
        { label: 'Dispatched', value: statusCounts.dispatched || 0 },
        { label: 'Delivered', value: statusCounts.delivered || 0 },
      ]
    };
  };

  const generateCustomerReport = (): ExportData => {
    const totalOutstanding = customers.reduce((sum, customer) => sum + customer.outstandingAmount, 0);
    const customersWithOutstanding = customers.filter(c => c.outstandingAmount > 0).length;

    return {
      title: 'Customer Report',
      data: customers.map(customer => ({
        name: customer.name,
        email: customer.email || '-',
        phone: customer.phone,
        address: customer.address,
        creditTerms: customer.creditTerms.replace('_', ' ').toUpperCase(),
        outstandingAmount: `₹${customer.outstandingAmount.toLocaleString('en-IN')}`,
        joinDate: customer.createdAt,
      })),
      columns: [
        { key: 'name', label: 'Customer Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'address', label: 'Address' },
        { key: 'creditTerms', label: 'Credit Terms' },
        { key: 'outstandingAmount', label: 'Outstanding' },
        { key: 'joinDate', label: 'Join Date' },
      ],
      summary: [
        { label: 'Total Customers', value: customers.length },
        { label: 'Customers with Outstanding', value: customersWithOutstanding },
        { label: 'Total Outstanding', value: `₹${totalOutstanding.toLocaleString('en-IN')}` },
        { label: 'Average Outstanding', value: customers.length > 0 ? `₹${(totalOutstanding / customers.length).toLocaleString('en-IN')}` : '₹0' },
      ]
    };
  };

  const generateProductReport = (): ExportData => {
    const avgPrice = products.length > 0 ? products.reduce((sum, product) => sum + product.pricePerUnit, 0) / products.length : 0;
    const categories = [...new Set(products.map(p => p.category))];

    return {
      title: 'Product Report',
      data: products.map(product => ({
        name: product.name,
        category: product.category,
        variety: product.variety || '-',
        unit: product.unit,
        pricePerUnit: `₹${product.pricePerUnit.toLocaleString('en-IN')}`,
        description: product.description || '-',
        createdDate: product.createdAt,
      })),
      columns: [
        { key: 'name', label: 'Product Name' },
        { key: 'category', label: 'Category' },
        { key: 'variety', label: 'Variety' },
        { key: 'unit', label: 'Unit' },
        { key: 'pricePerUnit', label: 'Price/Unit' },
        { key: 'description', label: 'Description' },
        { key: 'createdDate', label: 'Added Date' },
      ],
      summary: [
        { label: 'Total Products', value: products.length },
        { label: 'Categories', value: categories.length },
        { label: 'Average Price', value: `₹${avgPrice.toLocaleString('en-IN')}` },
        { label: 'Most Common Category', value: categories[0] || 'N/A' },
      ]
    };
  };

  const generateFinancialSummary = (): ExportData => {
    const { start, end } = getDateRangeFilter();
    const filteredSales = filterDataByDate(sales, 'saleDate');
    const filteredExpenses = filterDataByDate(expenses, 'date');
    
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    const categoryExpenses = filteredExpenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    const data = Object.entries(categoryExpenses).map(([category, amount]) => ({
      category,
      amount: `₹${amount.toLocaleString('en-IN')}`,
      percentage: `${((amount / totalExpenses) * 100).toFixed(1)}%`,
    }));

    return {
      title: 'Financial Summary',
      data,
      columns: [
        { key: 'category', label: 'Expense Category' },
        { key: 'amount', label: 'Amount' },
        { key: 'percentage', label: 'Percentage' },
      ],
      summary: [
        { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}` },
        { label: 'Total Expenses', value: `₹${totalExpenses.toLocaleString('en-IN')}` },
        { label: 'Net Profit', value: `₹${netProfit.toLocaleString('en-IN')}` },
        { label: 'Profit Margin', value: `${profitMargin.toFixed(1)}%` },
      ]
    };
  };

  const generateReport = (): ExportData | null => {
    switch (selectedReport) {
      case 'sales': return generateSalesReport();
      case 'expenses': return generateExpenseReport();
      case 'yield': return generateYieldReport();
      case 'attendance': return generateAttendanceReport();
      case 'dispatch': return generateDispatchReport();
      case 'customers': return generateCustomerReport();
      case 'products': return generateProductReport();
      case 'financial': return generateFinancialSummary();
      default: return null;
    }
  };

  const handleExport = async (format: 'pdf' | 'excel') => {
    if (!selectedReport) return;
    
    setLoading(true);
    try {
      const reportData = generateReport();
      if (!reportData) return;

      if (format === 'pdf') {
        await exportToPDF(reportData);
      } else {
        exportToExcel(reportData);
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 page-transition">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-black dashboard-title mb-4">Reports & Analytics</h1>
        <p className="dashboard-subtitle text-xl">Generate comprehensive reports and export data</p>
      </div>

      {/* Report Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {reportTypes.map((report, index) => (
          <div
            key={report.id}
            onClick={() => setSelectedReport(report.id)}
            className={`premium-card hover-lift hover-glow bounce-in interactive cursor-pointer ${
              selectedReport === report.id
                ? 'ring-2 ring-white/30 bg-gradient-to-r from-white/20 to-white/10'
                : ''
            }`}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-center mb-6">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${report.gradient} flex items-center justify-center shadow-2xl floating`}>
                <report.icon className="h-8 w-8 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-xl font-bold text-white mb-1">{report.name}</h3>
                {selectedReport === report.id && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-green-400 text-sm font-medium">Selected</span>
                  </div>
                )}
              </div>
            </div>
            <p className="text-white/70 leading-relaxed">{report.description}</p>
          </div>
        ))}
      </div>

      {/* Date Range and Export Controls */}
      {selectedReport && (
        <div className="premium-card slide-up">
          <h3 className="text-2xl font-bold text-white mb-8 flex items-center">
            <Filter className="h-6 w-6 mr-3" />
            Report Configuration
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div>
              <label className="block text-white font-semibold mb-3">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="input-glass w-full"
              >
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {dateRange === 'custom' && (
              <>
                <div>
                  <label className="block text-white font-semibold mb-3">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input-glass w-full"
                  />
                </div>

                <div>
                  <label className="block text-white font-semibold mb-3">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="input-glass w-full"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => handleExport('pdf')}
              disabled={loading}
              className="flex-1 btn-gradient-secondary flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-6 w-6" />
              <span>{loading ? 'Generating...' : 'Export as PDF'}</span>
            </button>

            <button
              onClick={() => handleExport('excel')}
              disabled={loading}
              className="flex-1 btn-gradient-success flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <BarChart3 className="h-6 w-6" />
              <span>{loading ? 'Generating...' : 'Export as Excel'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Report Preview */}
      {selectedReport && (
        <div className="premium-card slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold text-white flex items-center">
              <PieChart className="h-6 w-6 mr-3" />
              Report Preview
            </h3>
            <div className="flex items-center space-x-2 text-white/60">
              <Calendar className="h-5 w-5" />
              <span>
                {dateRange === 'custom' 
                  ? `${format(new Date(startDate), 'MMM dd')} - ${format(new Date(endDate), 'MMM dd, yyyy')}`
                  : dateRange.charAt(0).toUpperCase() + dateRange.slice(1)
                }
              </span>
            </div>
          </div>
          
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl">
              <FileText className="h-12 w-12 text-white" />
            </div>
            <h4 className="text-xl font-bold text-white mb-4">Report Ready for Export</h4>
            <div className="bg-white rounded-xl p-8 max-w-4xl mx-auto">
              <div className="text-center mb-6">
                <Logo size="lg" showText={true} showTagline={true} className="justify-center mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{reportTypes.find(r => r.id === selectedReport)?.name}</h2>
                <p className="text-gray-600">
                  {dateRange === 'custom' 
                    ? `${format(new Date(startDate), 'MMM dd')} - ${format(new Date(endDate), 'MMM dd, yyyy')}`
                    : dateRange.charAt(0).toUpperCase() + dateRange.slice(1)
                  }
                </p>
              </div>
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 text-lg">Report preview will appear here</p>
                <p className="text-gray-500 text-sm mt-2">Click export buttons above to generate your report</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;