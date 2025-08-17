import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, IndianRupee, User, Calendar, Package, CheckCircle, Clock, AlertCircle, Download, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFirestore } from '../hooks/useFirestore';
import { Sale, Customer, Product, Dispatch, Yield } from '../types';
import { generateInvoice, InvoiceData } from '../utils/invoiceGenerator';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';
import AccessControl from '../components/AccessControl';
import Pagination from '../components/Pagination';

const schema = yup.object({
  dispatchId: yup.string().required('Dispatch is required'),
  customerId: yup.string().required('Customer is required'),
  productId: yup.string().required('Product is required'),
  gradeA: yup.number().min(0, 'Grade A quantity must be 0 or positive').required('Grade A quantity is required'),
  gradeB: yup.number().min(0, 'Grade B quantity must be 0 or positive'),
  priceGradeA: yup.number().positive('Grade A price must be positive').required('Grade A price is required'),
  priceGradeB: yup.number().when('gradeB', {
    is: (val: number) => val > 0,
    then: (schema) => schema.positive('Grade B price must be positive').required('Grade B price is required when Grade B quantity > 0'),
    otherwise: (schema) => schema.min(0, 'Grade B price must be 0 or positive'),
  }),
  saleDate: yup.date().required('Sale date is required'),
  paymentStatus: yup.string().oneOf(['pending', 'partial', 'paid']).required('Payment status is required'),
  paidAmount: yup.number().min(0, 'Paid amount must be 0 or positive').required('Paid amount is required'),
  paymentMethod: yup.string().oneOf(['cash', 'bank_transfer', 'cheque']),
  invoiceNumber: yup.string().required('Invoice number is required'),
});

type FormData = yup.InferType<typeof schema>;

const SalesPage: React.FC = () => {
  const { data: sales, loading, add, update, remove } = useFirestore<Sale>('sales');
  const { data: customers } = useFirestore<Customer>('customers');
  const { data: products } = useFirestore<Product>('products');
  const { data: dispatches } = useFirestore<Dispatch>('dispatches');
  const { data: yields } = useFirestore<Yield>('yields');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDispatch, setSelectedDispatch] = useState<Dispatch | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
    getValues
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  // Use state instead of watch to prevent infinite re-renders
  const [formValues, setFormValues] = React.useState({
    gradeA: 0,
    gradeB: 0,
    priceGradeA: 0,
    priceGradeB: 0
  });

  // Watch for dispatch selection to auto-populate data
  const watchedDispatchId = watch('dispatchId');
  
  React.useEffect(() => {
    if (watchedDispatchId && dispatches.length > 0) {
      const dispatch = dispatches.find(d => d.id === watchedDispatchId);
      if (dispatch) {
        setSelectedDispatch(dispatch);
        
        // Auto-populate customer and product from dispatch
        setValue('customerId', dispatch.customerId);
        
        // Find the yield record to get product info
        const yieldRecord = yields.find(y => y.id === dispatch.yieldId);
        if (yieldRecord) {
          setValue('productId', yieldRecord.productId);
        }
        
        // Auto-populate quantities from dispatch
        const dispatchGradeA = (dispatch as any).gradeA || 0;
        const dispatchGradeB = (dispatch as any).gradeB || 0;
        
        setValue('gradeA', dispatchGradeA);
        setValue('gradeB', dispatchGradeB);
        
        setFormValues(prev => ({
          ...prev,
          gradeA: dispatchGradeA,
          gradeB: dispatchGradeB
        }));
      }
    }
  }, [watchedDispatchId, dispatches, yields, setValue]);
  const totalQuantity = formValues.gradeA + formValues.gradeB;
  const totalAmount = (formValues.gradeA * formValues.priceGradeA) + (formValues.gradeB * formValues.priceGradeB);

  const filteredSales = sales.filter(sale => {
    const customer = customers.find(c => c.id === sale.customerId);
    const product = products.find(p => p.id === sale.productId);
    return customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           sale.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());
  });
  
  // Pagination
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSales = filteredSales.slice(startIndex, startIndex + itemsPerPage);

  const generateInvoiceNumber = () => {
    const year = new Date().getFullYear();
    const count = sales.length + 1;
    return `INV-${year}-${count.toString().padStart(3, '0')}`;
  };

  const openModal = (sale?: Sale) => {
    if (sale) {
      setEditingSale(sale);
      setValue('dispatchId', sale.dispatchId);
      setValue('customerId', sale.customerId);
      setValue('productId', sale.productId);
      setValue('gradeA', (sale as any).gradeA || 0);
      setValue('gradeB', (sale as any).gradeB || 0);
      setValue('priceGradeA', (sale as any).priceGradeA || sale.pricePerUnit);
      setValue('priceGradeB', (sale as any).priceGradeB || sale.pricePerUnit);
      setValue('saleDate', format(sale.saleDate, 'yyyy-MM-dd') as any);
      setValue('paymentStatus', sale.paymentStatus);
      setValue('paidAmount', sale.paidAmount);
      setValue('paymentMethod', sale.paymentMethod || 'cash');
      setValue('invoiceNumber', sale.invoiceNumber);
    } else {
      setEditingSale(null);
      reset();
      setValue('saleDate', format(new Date(), 'yyyy-MM-dd') as any);
      setValue('paymentStatus', 'pending');
      setValue('paidAmount', 0);
      setValue('paymentMethod', 'cash');
      setValue('invoiceNumber', generateInvoiceNumber());
      setValue('gradeA', 0);
      setValue('gradeB', 0);
      setValue('priceGradeA', 0);
      setValue('priceGradeB', 0);
      setFormValues({ gradeA: 0, gradeB: 0, priceGradeA: 0, priceGradeB: 0 });
    }
    setSelectedDispatch(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSale(null);
    setFormValues({ gradeA: 0, gradeB: 0, priceGradeA: 0, priceGradeB: 0 });
    setSelectedDispatch(null);
    reset();
  };

  const handleValueChange = (field: keyof typeof formValues, value: number) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
  };

  const onSubmit = async (data: FormData) => {
    try {
      const saleData = {
        ...data,
        quantity: totalQuantity,
        pricePerUnit: totalQuantity > 0 ? totalAmount / totalQuantity : 0, // Average price for backward compatibility
        totalAmount,
        saleDate: new Date(data.saleDate),
        dueDate: data.paymentStatus !== 'paid' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : undefined,
      };
      
      if (editingSale) {
        await update(editingSale.id, saleData);
      } else {
        await add(saleData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving sale:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this sale record?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting sale:', error);
      }
    }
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
      
      const invoiceData: InvoiceData = {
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
  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-red-100 text-red-800';
      case 'partial': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'partial': return <AlertCircle className="h-4 w-4" />;
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Sales Management</h1>
          <p className="text-gray-600 text-lg">Loading sales data...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Sales Management</h1>
          <p className="dashboard-subtitle text-xl">Track sales transactions and revenue</p>
        </div>
        <AccessControl roles={['admin']}>
          <button
            onClick={() => openModal()}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Record Sale</span>
          </button>
        </AccessControl>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <input
          type="text"
          placeholder="Search by customer, product, or invoice..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
        />
      </div>

      {/* Sales Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedSales.map((sale, index) => {
          const customer = customers.find(c => c.id === sale.customerId);
          const product = products.find(p => p.id === sale.productId);
          
          return (
            <div 
              key={sale.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                    <IndianRupee className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                      {sale.invoiceNumber}
                    </h3>
                    <p className="text-gray-500 text-sm">{format(sale.saleDate, 'MMM dd, yyyy')}</p>
                  </div>
                </div>
                <div className="flex space-x-2 flex-shrink-0 ml-4">
                  <button
                    onClick={() => handleGenerateInvoice(sale)}
                    className="p-2 rounded-lg text-gray-500 hover:text-green-600 hover:bg-green-50 transition-all duration-300"
                    title="Generate Invoice"
                  >
                    <FileText className="h-4 w-4" />
                  </button>
                  <AccessControl roles={['admin']}>
                    <button
                      onClick={() => openModal(sale)}
                      className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(sale.id)}
                      className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </AccessControl>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50">
                  <div className="flex items-center space-x-2">
                    <IndianRupee className="h-4 w-4 text-green-600" />
                    <span className="text-green-700 font-medium">Total Amount</span>
                  </div>
                  <span className="text-lg font-bold text-green-700">
                    ₹{sale.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                
                <div className={`flex items-center justify-between p-3 rounded-lg ${getPaymentStatusColor(sale.paymentStatus)}`}>
                  <div className="flex items-center space-x-2">
                    {getPaymentStatusIcon(sale.paymentStatus)}
                    <span className="font-medium">Payment</span>
                  </div>
                  <span className="font-bold capitalize">{sale.paymentStatus}</span>
                </div>
                
                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <User className="h-4 w-4 text-gray-600" />
                  <span className="text-gray-700">{customer?.name || 'Unknown Customer'}</span>
                </div>
                
                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <Package className="h-4 w-4 text-gray-600" />
                  <span className="text-gray-700">{product?.name || 'Unknown Product'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-gray-600">Quantity</p>
                    <p className="font-bold text-gray-900">{sale.quantity || 0} {product?.unit || 'kg'}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-gray-600">Price/Unit</p>
                    <p className="font-bold text-gray-900">₹{sale.pricePerUnit.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {/* Grade breakdown */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-green-50 text-center">
                    <p className="text-green-600 text-xs font-medium">Grade A</p>
                    <p className="text-green-700 font-bold">{((sale as any).gradeA || 0)} kg</p>
                  </div>
                  {((sale as any).gradeB || 0) > 0 ? (
                    <div className="p-2 rounded-lg bg-yellow-50 text-center">
                      <p className="text-yellow-600 text-xs font-medium">Grade B</p>
                      <p className="text-yellow-700 font-bold">{((sale as any).gradeB || 0)} kg</p>
                    </div>
                  ) : (
                    <div className="p-2 rounded-lg bg-gray-50 text-center">
                      <p className="text-gray-500 text-xs font-medium">Grade B</p>
                      <p className="text-gray-600 font-bold">0 kg</p>
                    </div>
                  )}
                  <div className="p-2 rounded-lg bg-blue-50 text-center">
                    <p className="text-blue-600 text-xs font-medium">Total</p>
                    <p className="text-blue-700 font-bold">{sale.quantity || 0} kg</p>
                  </div>
                </div>

                {/* Pricing breakdown */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-gray-600">Grade A Price</p>
                    <p className="font-bold text-gray-900">₹{(((sale as any).priceGradeA || sale.pricePerUnit) || 0).toLocaleString('en-IN')}/kg</p>
                  </div>
                  {((sale as any).gradeB || 0) > 0 && (
                    <div className="p-2 rounded-lg bg-gray-50">
                      <p className="text-gray-600">Grade B Price</p>
                      <p className="font-bold text-gray-900">₹{(((sale as any).priceGradeB || sale.pricePerUnit) || 0).toLocaleString('en-IN')}/kg</p>
                    </div>
                  )}
                </div>

                {sale.paidAmount < sale.totalAmount && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-red-700 font-semibold text-sm">Outstanding</p>
                        <p className="text-red-600 font-bold">₹{(sale.totalAmount - sale.paidAmount).toLocaleString('en-IN')}</p>
                      </div>
                      <button
                        onClick={() => handleGenerateInvoice(sale)}
                        className="flex items-center space-x-1 px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all duration-300 text-xs"
                      >
                        <Download className="h-3 w-3" />
                        <span>Invoice</span>
                      </button>
                    </div>
                  </div>
                )}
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

      {filteredSales.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <IndianRupee className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No sales records found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by recording your first sale.'}
          </p>
          {!searchTerm && (
            <AccessControl roles={['admin']}>
              <button
                onClick={() => openModal()}
                className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
              >
                <Plus className="h-5 w-5" />
                <span>Record Your First Sale</span>
              </button>
            </AccessControl>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingSale ? 'Edit Sale' : 'Record New Sale'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Invoice Number *
                  </label>
                  <input
                    {...register('invoiceNumber')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="INV-2024-001"
                  />
                  {errors.invoiceNumber && (
                    <p className="mt-2 text-red-600 text-sm">{errors.invoiceNumber.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Sale Date *
                  </label>
                  <input
                    {...register('saleDate')}
                    type="date"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                  />
                  {errors.saleDate && (
                    <p className="mt-2 text-red-600 text-sm">{errors.saleDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Dispatch Record *
                  </label>
                  <select
                    {...register('dispatchId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                  >
                    <option value="">Select dispatch record</option>
                    {dispatches.map(dispatch => {
                      const customer = customers.find(c => c.id === dispatch.customerId);
                      const yieldRecord = yields.find(y => y.id === dispatch.yieldId);
                      const product = products.find(p => p.id === yieldRecord?.productId);
                      
                      return (
                        <option key={dispatch.id} value={dispatch.id}>
                          {customer?.name || 'Unknown Customer'} - {product?.name || 'Unknown Product'} - {dispatch.quantity} kg - {format(dispatch.dispatchDate, 'MMM dd, yyyy')} - {dispatch.status}
                        </option>
                      );
                    })}
                  </select>
                  {errors.dispatchId && (
                    <p className="mt-2 text-red-600 text-sm">{errors.dispatchId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Customer * {selectedDispatch && '(Auto-filled from dispatch)'}
                  </label>
                  <select
                    {...register('customerId')}
                    disabled={!!selectedDispatch}
                    className={`w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300 ${selectedDispatch ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <option value="">Select customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                  {errors.customerId && (
                    <p className="mt-2 text-red-600 text-sm">{errors.customerId.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Product * {selectedDispatch && '(Auto-filled from dispatch)'}
                  </label>
                  <select
                    {...register('productId')}
                    disabled={!!selectedDispatch}
                    className={`w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300 ${selectedDispatch ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <option value="">Select product</option>
                    {products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} ({product.unit})
                      </option>
                    ))}
                  </select>
                  {errors.productId && (
                    <p className="mt-2 text-red-600 text-sm">{errors.productId.message}</p>
                  )}
                </div>

                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Grade A Price (₹/kg) *
                      </label>
                      <input
                        {...register('priceGradeA')}
                        type="number"
                        step="0.01"
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          handleValueChange('priceGradeA', value);
                        }}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                        placeholder="Enter Grade A price"
                      />
                      {errors.priceGradeA && (
                        <p className="mt-2 text-red-600 text-sm">{errors.priceGradeA.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Grade B Price (₹/kg)
                        {formValues.gradeB > 0 ? ' *' : ''}
                      </label>
                      <input
                        {...register('priceGradeB')}
                        type="number"
                        step="0.01"
                        disabled={formValues.gradeB === 0}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          handleValueChange('priceGradeB', value);
                        }}
                        className={`w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-300 ${formValues.gradeB === 0 ? 'opacity-60 cursor-not-allowed' : ''}`}
                        placeholder="Enter Grade B price (optional)"
                      />
                      {errors.priceGradeB && (
                        <p className="mt-2 text-red-600 text-sm">{errors.priceGradeB.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Grade Quantities and Pricing */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Sale Quantities and Pricing by Grade
                  {selectedDispatch && (
                    <span className="text-sm font-normal text-blue-600 ml-2">
                      (Quantities auto-filled from dispatch)
                    </span>
                  )}
                </h3>
                
                {selectedDispatch && (
                  <div className="mb-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <h4 className="font-semibold text-blue-800 mb-2">Dispatch Information:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-blue-600">Grade A Available:</span>
                        <span className="font-bold text-blue-800 ml-1">{((selectedDispatch as any).gradeA || 0)} kg</span>
                      </div>
                      <div>
                        <span className="text-blue-600">Grade B Available:</span>
                        <span className="font-bold text-blue-800 ml-1">{((selectedDispatch as any).gradeB || 0)} kg</span>
                      </div>
                      <div>
                        <span className="text-blue-600">Total Dispatched:</span>
                        <span className="font-bold text-blue-800 ml-1">{selectedDispatch.quantity} kg</span>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Grade A (kg) * {selectedDispatch && '(Max: ' + ((selectedDispatch as any).gradeA || 0) + ' kg)'}
                    </label>
                    <input
                      {...register('gradeA')}
                      type="number"
                      step="0.01"
                      max={selectedDispatch ? ((selectedDispatch as any).gradeA || 0) : undefined}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        const maxValue = selectedDispatch ? ((selectedDispatch as any).gradeA || 0) : Infinity;
                        const finalValue = Math.min(value, maxValue);
                        handleValueChange('gradeA', finalValue);
                        if (value > maxValue) {
                          e.target.value = finalValue.toString();
                        }
                      }}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                      placeholder="0"
                    />
                    {errors.gradeA && (
                      <p className="mt-2 text-red-600 text-sm">{errors.gradeA.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Grade B (kg) {selectedDispatch && '(Max: ' + ((selectedDispatch as any).gradeB || 0) + ' kg)'}
                    </label>
                    <input
                      {...register('gradeB')}
                      type="number"
                      step="0.01"
                      max={selectedDispatch ? ((selectedDispatch as any).gradeB || 0) : undefined}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        const maxValue = selectedDispatch ? ((selectedDispatch as any).gradeB || 0) : Infinity;
                        const finalValue = Math.min(value, maxValue);
                        handleValueChange('gradeB', finalValue);
                        if (value > maxValue) {
                          e.target.value = finalValue.toString();
                        }
                      }}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                      placeholder="0 (optional)"
                    />
                    {errors.gradeB && (
                      <p className="mt-2 text-red-600 text-sm">{errors.gradeB.message}</p>
                    )}
                  </div>
                </div>

                {/* Total Calculation Display */}
                <div className="mt-6 space-y-4">
                  <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                    <div className="flex items-center justify-between">
                      <span className="text-green-700 font-semibold">Total Sale Quantity:</span>
                      <span className="text-2xl font-bold text-green-700">
                        {totalQuantity.toFixed(2)} kg
                      </span>
                    </div>
                  </div>
                  
                  {/* Pricing breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="text-center">
                        <p className="text-blue-700 font-semibold">Grade A Revenue</p>
                        <p className="text-xl font-bold text-blue-700">
                          ₹{(formValues.gradeA * formValues.priceGradeA).toLocaleString('en-IN')}
                        </p>
                        <p className="text-sm text-blue-600">{formValues.gradeA} kg × ₹{formValues.priceGradeA}/kg</p>
                      </div>
                    </div>
                    
                    {formValues.gradeB > 0 && (
                      <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-200">
                        <div className="text-center">
                          <p className="text-yellow-700 font-semibold">Grade B Revenue</p>
                          <p className="text-xl font-bold text-yellow-700">
                            ₹{(formValues.gradeB * formValues.priceGradeB).toLocaleString('en-IN')}
                          </p>
                          <p className="text-sm text-yellow-600">{formValues.gradeB} kg × ₹{formValues.priceGradeB}/kg</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Payment Status *
                  </label>
                  <select
                    {...register('paymentStatus')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                  >
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                  </select>
                  {errors.paymentStatus && (
                    <p className="mt-2 text-red-600 text-sm">{errors.paymentStatus.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Paid Amount (₹) *
                  </label>
                  <input
                    {...register('paidAmount')}
                    type="number"
                    step="0.01"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="Enter paid amount"
                  />
                  {errors.paidAmount && (
                    <p className="mt-2 text-red-600 text-sm">{errors.paidAmount.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Payment Method
                  </label>
                  <select
                    {...register('paymentMethod')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
              </div>

              {/* Total Amount Display */}
              <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                <div className="flex items-center justify-between">
                  <span className="text-green-700 font-semibold">Total Sale Amount:</span>
                  <span className="text-2xl font-bold text-green-700">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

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
                  className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingSale ? 'Update' : 'Record'} Sale
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesPage;