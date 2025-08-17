import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, Receipt, Calendar, User, Building, CreditCard, Package, Filter, BarChart3 } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Expense, Employee, Product } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';
import Pagination from '../components/Pagination';

const schema = yup.object({
  category: yup.string().required('Category is required'),
  subcategory: yup.string(),
  productId: yup.string(),
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
  description: yup.string().required('Description is required'),
  date: yup.date().required('Date is required'),
  paymentMethod: yup.string().oneOf(['cash', 'bank_transfer', 'cheque']).required('Payment method is required'),
  vendorName: yup.string(),
  isLabor: yup.boolean().required(),
  employeeId: yup.string().when('isLabor', {
    is: true,
    then: (schema) => schema.required('Employee is required for labor expenses'),
    otherwise: (schema) => schema.notRequired(),
  }),
});

type FormData = yup.InferType<typeof schema>;

const ExpensesPage: React.FC = () => {
  const { data: expenses, loading, add, update, remove } = useFirestore<Expense>('expenses');
  const { data: employees } = useFirestore<Employee>('employees');
  const { data: products } = useFirestore<Product>('products');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const isLabor = watch('isLabor');

  const expenseCategories = [
    'Seeds & Planting',
    'Fertilizers',
    'Pesticides',
    'Equipment',
    'Labor',
    'Transportation',
    'Utilities',
    'Maintenance',
    'Insurance',
    'Other'
  ];

  const filteredExpenses = expenses.filter(expense => {
    const product = products.find(p => p.id === expense.productId);
    const matchesSearch = expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         expense.vendorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProduct = !filterProduct || 
                          (filterProduct === 'none' && !expense.productId) ||
                          expense.productId === filterProduct;
    const matchesCategory = !filterCategory || expense.category === filterCategory;
    return matchesSearch && matchesProduct && matchesCategory;
  });
  // Pagination
  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedExpenses = filteredExpenses.slice(startIndex, startIndex + itemsPerPage);

  // Calculate summaries
  const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const productSpecificExpenses = filteredExpenses.filter(e => e.productId);
  const generalExpenses = filteredExpenses.filter(e => !e.productId);
  const productSpecificTotal = productSpecificExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const generalTotal = generalExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  const openModal = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense);
      setValue('category', expense.category);
      setValue('subcategory', expense.subcategory || '');
      setValue('productId', expense.productId || '');
      setValue('amount', expense.amount);
      setValue('description', expense.description);
      setValue('date', format(expense.date, 'yyyy-MM-dd') as any);
      setValue('paymentMethod', expense.paymentMethod);
      setValue('vendorName', expense.vendorName || '');
      setValue('isLabor', expense.isLabor);
      setValue('employeeId', expense.employeeId || '');
    } else {
      setEditingExpense(null);
      reset();
      setValue('date', format(new Date(), 'yyyy-MM-dd') as any);
      setValue('paymentMethod', 'cash');
      setValue('isLabor', false);
      setValue('productId', '');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      const expenseData = {
        ...data,
        productId: data.productId || undefined,
        date: new Date(data.date),
      };
      
      if (editingExpense) {
        await update(editingExpense.id, expenseData);
      } else {
        await add(expenseData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving expense:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this expense record?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting expense:', error);
      }
    }
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      'Seeds & Planting': 'from-green-500 to-emerald-600',
      'Fertilizers': 'from-yellow-500 to-orange-600',
      'Pesticides': 'from-red-500 to-pink-600',
      'Equipment': 'from-blue-500 to-indigo-600',
      'Labor': 'from-purple-500 to-pink-600',
      'Transportation': 'from-cyan-500 to-blue-600',
      'Utilities': 'from-orange-500 to-red-600',
      'Maintenance': 'from-gray-500 to-gray-600',
      'Insurance': 'from-indigo-500 to-purple-600',
      'Other': 'from-teal-500 to-cyan-600'
    };
    return colors[category as keyof typeof colors] || 'from-gray-500 to-gray-600';
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash': return '💵';
      case 'bank_transfer': return '🏦';
      case 'cheque': return '📝';
      default: return '💳';
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Expense Management</h1>
          <p className="text-gray-600 text-lg">Loading expense data...</p>
        </div>
        <LoadingSkeleton type="card" count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-5xl font-black dashboard-title mb-4">Expense Management</h1>
          <p className="dashboard-subtitle text-xl">Track and manage all farm expenses</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-red-500 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-red-500 to-pink-600 flex items-center justify-center">
                <Receipt className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Total Expenses</h3>
                <p className="text-gray-600 text-sm">{filteredExpenses.length} records</p>
              </div>
            </div>
          </div>
          <p className="text-3xl font-bold text-red-600">₹{totalExpenses.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
                <Package className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Product-Specific</h3>
                <p className="text-gray-600 text-sm">{productSpecificExpenses.length} records</p>
              </div>
            </div>
          </div>
          <p className="text-3xl font-bold text-blue-600">₹{productSpecificTotal.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-gray-500 to-gray-600 flex items-center justify-center">
                <Building className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">General Business</h3>
                <p className="text-gray-600 text-sm">{generalExpenses.length} records</p>
              </div>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-600">₹{generalTotal.toLocaleString('en-IN')}</p>
        </div>
      </div>
      {/* Search and Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            placeholder="Search by category, description, vendor, or product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
          />
        </div>
        
        <select
          value={filterProduct}
          onChange={(e) => setFilterProduct(e.target.value)}
          className="px-4 py-4 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
        >
          <option value="">All Products</option>
          <option value="none">General Business</option>
          {products.map(product => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>
        
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-4 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
        >
          <option value="">All Categories</option>
          {expenseCategories.map(category => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* Active Filters Display */}
      {(filterProduct || filterCategory || searchTerm) && (
        <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
          <Filter className="h-5 w-5 text-gray-600" />
          <span className="text-gray-700 font-medium">Active filters:</span>
          <div className="flex flex-wrap gap-2">
            {searchTerm && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                Search: "{searchTerm}"
              </span>
            )}
            {filterProduct && (
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                Product: {filterProduct === 'none' ? 'General Business' : products.find(p => p.id === filterProduct)?.name}
              </span>
            )}
            {filterCategory && (
              <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                Category: {filterCategory}
              </span>
            )}
          </div>
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterProduct('');
              setFilterCategory('');
              setCurrentPage(1);
            }}
            className="text-gray-500 hover:text-gray-700 text-sm underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Old search - remove this section */}
      <div className="relative max-w-2xl" style={{ display: 'none' }}>
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <input
          type="text"
          placeholder="Search by category, description, or vendor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
        />
      </div>

      {/* Expense Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedExpenses.map((expense, index) => {
          const employee = employees.find(emp => emp.id === expense.employeeId);
          const product = products.find(p => p.id === expense.productId);
          
          return (
            <div 
              key={expense.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${getCategoryColor(expense.category)} flex items-center justify-center shadow-lg`}>
                    <Receipt className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{expense.category}</h3>
                    <p className="text-gray-500 text-sm">{format(expense.date, 'MMM dd, yyyy')}</p>
                    {product && (
                      <div className="flex items-center space-x-1 mt-1">
                        <Package className="h-3 w-3 text-blue-500" />
                        <span className="text-blue-600 text-xs font-medium">{product.name}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2 flex-shrink-0 ml-4">
                  <button
                    onClick={() => openModal(expense)}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(expense.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50">
                  <div className="flex items-center space-x-2">
                    <Receipt className="h-4 w-4 text-red-600" />
                    <span className="text-red-700 font-medium">Amount</span>
                  </div>
                  <span className="text-lg font-bold text-red-700">
                    ₹{expense.amount.toLocaleString('en-IN')}
                  </span>
                </div>
                
                <div className="p-3 rounded-lg bg-gray-50">
                  <p className="text-gray-700 text-sm leading-relaxed">{expense.description}</p>
                </div>

                {product && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
                    <Package className="h-4 w-4 text-blue-600" />
                    <span className="text-blue-700 font-medium">Product: {product.name}</span>
                  </div>
                )}

                {!product && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50 border border-gray-200">
                    <Building className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700 font-medium">General Business Expense</span>
                  </div>
                )}
                {expense.subcategory && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                    <span className="text-gray-600 text-sm">Subcategory:</span>
                    <span className="text-gray-700 font-medium text-sm">{expense.subcategory}</span>
                  </div>
                )}
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <CreditCard className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700 text-sm">Payment</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-lg">{getPaymentMethodIcon(expense.paymentMethod)}</span>
                    <span className="text-gray-700 font-medium text-sm capitalize">
                      {expense.paymentMethod.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {expense.vendorName && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                    <Building className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700">{expense.vendorName}</span>
                  </div>
                )}

                {expense.isLabor && employee && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-purple-50 border border-purple-200">
                    <User className="h-4 w-4 text-purple-600" />
                    <span className="text-purple-700 font-medium">Labor: {employee.name}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    expense.isLabor 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {expense.isLabor ? 'Labor Expense' : 'Material Expense'}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    product 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {product ? 'Product-Linked' : 'General'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          className="mt-8"
        />
      )}
      {filteredExpenses.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-red-500 to-pink-600 flex items-center justify-center shadow-lg">
            <Receipt className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No expense records found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm || filterProduct || filterCategory ? 'Try adjusting your search or filters.' : 'Get started by adding your first expense.'}
          </p>
          {!searchTerm && !filterProduct && !filterCategory && (
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-red-500 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Add Your First Expense</span>
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingExpense ? 'Edit Expense' : 'Add New Expense'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Product (Optional)
                  </label>
                  <select
                    {...register('productId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                  >
                    <option value="">None (General Business)</option>
                    {products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-gray-500 text-xs">
                    Link this expense to a specific product or leave as general business cost
                  </p>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Category *
                  </label>
                  <select
                    {...register('category')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                  >
                    <option value="">Select category</option>
                    {expenseCategories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-2 text-red-600 text-sm">{errors.category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Subcategory
                  </label>
                  <input
                    {...register('subcategory')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                    placeholder="Enter subcategory"
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Amount (₹) *
                      </label>
                      <input
                        {...register('amount')}
                        type="number"
                        step="0.01"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                        placeholder="Enter amount"
                      />
                      {errors.amount && (
                        <p className="mt-2 text-red-600 text-sm">{errors.amount.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Date *
                      </label>
                      <input
                        {...register('date')}
                        type="date"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                      />
                      {errors.date && (
                        <p className="mt-2 text-red-600 text-sm">{errors.date.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Payment Method *
                      </label>
                      <select
                        {...register('paymentMethod')}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                      >
                        <option value="cash">Cash</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="cheque">Cheque</option>
                      </select>
                      {errors.paymentMethod && (
                        <p className="mt-2 text-red-600 text-sm">{errors.paymentMethod.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Vendor Name
                      </label>
                      <input
                        {...register('vendorName')}
                        type="text"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                        placeholder="Enter vendor name"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Description *
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                  placeholder="Enter expense description"
                />
                {errors.description && (
                  <p className="mt-2 text-red-600 text-sm">{errors.description.message}</p>
                )}
              </div>

              <div className="flex items-center space-x-3">
                <input
                  {...register('isLabor')}
                  type="checkbox"
                  className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                />
                <label className="text-gray-700 font-semibold">
                  This is a labor expense
                </label>
              </div>

              {isLabor && (
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Employee *
                  </label>
                  <select
                    {...register('employeeId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                  >
                    <option value="">Select employee</option>
                    {employees.filter(emp => emp.isActive).map(employee => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name} ({employee.employeeId})
                      </option>
                    ))}
                  </select>
                  {errors.employeeId && (
                    <p className="mt-2 text-red-600 text-sm">{errors.employeeId.message}</p>
                  )}
                </div>
              )}

              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingExpense ? 'Update' : 'Add'} Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;