import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, Truck, MapPin, User, Calendar, Package, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Dispatch, Yield, Customer, Product } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const schema = yup.object({
  yieldId: yup.string().required('Yield is required'),
  gradeA: yup.number().min(0, 'Grade A quantity must be 0 or positive').required('Grade A quantity is required'),
  gradeB: yup.number().min(0, 'Grade B quantity must be 0 or positive'),
  dispatchDate: yup.date().required('Dispatch date is required'),
  vehicleNumber: yup.string(),
  driverName: yup.string(),
  status: yup.string().oneOf(['pending', 'dispatched', 'delivered']).required('Status is required'),
  notes: yup.string(),
});

type FormData = yup.InferType<typeof schema>;

const DispatchPage: React.FC = () => {
  const { data: dispatches, loading, add, update, remove } = useFirestore<Dispatch>('dispatches');
  const { data: yields } = useFirestore<Yield>('yields');
  const { data: customers } = useFirestore<Customer>('customers');
  const { data: products } = useFirestore<Product>('products');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDispatch, setEditingDispatch] = useState<Dispatch | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYield, setSelectedYield] = useState<Yield | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const gradeA = watch('gradeA') || 0;
  const gradeB = watch('gradeB') || 0;
  const totalQuantity = Number(gradeA) + Number(gradeB);

  // Watch for yield selection to auto-populate data
  const watchedYieldId = watch('yieldId');
  
  React.useEffect(() => {
    if (watchedYieldId && yields.length > 0) {
      const yieldRecord = yields.find(y => y.id === watchedYieldId);
      if (yieldRecord) {
        setSelectedYield(yieldRecord);
        
        // Auto-populate quantities from actual yield data
        const yieldGradeA = (yieldRecord as any).gradeA || 0;
        const yieldGradeB = (yieldRecord as any).gradeB || 0;
        // Don't include rejected quantities in dispatch
        
        setValue('gradeA', yieldGradeA);
        setValue('gradeB', yieldGradeB);
      }
    }
  }, [watchedYieldId, yields, setValue]);

  const filteredDispatches = dispatches.filter(dispatch => {
    const customer = customers.find(c => c.id === dispatch.customerId);
    const yieldRecord = yields.find(y => y.id === dispatch.yieldId);
    const product = products.find(p => p.id === yieldRecord?.productId);
    return customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           dispatch.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           dispatch.driverName?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const openModal = (dispatch?: Dispatch) => {
    if (dispatch) {
      setEditingDispatch(dispatch);
      setValue('yieldId', dispatch.yieldId);
      setValue('gradeA', (dispatch as any).gradeA || 0);
      setValue('gradeB', (dispatch as any).gradeB || 0);
      setValue('dispatchDate', format(dispatch.dispatchDate, 'yyyy-MM-dd') as any);
      setValue('vehicleNumber', dispatch.vehicleNumber || '');
      setValue('driverName', dispatch.driverName || '');
      setValue('status', dispatch.status);
      setValue('notes', (dispatch as any).notes || '');
    } else {
      setEditingDispatch(null);
      reset();
      setValue('dispatchDate', format(new Date(), 'yyyy-MM-dd') as any);
      setValue('status', 'pending');
      setValue('gradeA', 0);
      setValue('gradeB', 0);
    }
    setSelectedYield(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingDispatch(null);
    setSelectedYield(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      const dispatchData = {
        ...data,
        quantity: totalQuantity,
        dispatchDate: new Date(data.dispatchDate),
      };
      
      if (editingDispatch) {
        await update(editingDispatch.id, dispatchData);
      } else {
        await add(dispatchData);
      }
      closeModal();
    } catch (error) {
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this dispatch record?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting dispatch:', error);
      }
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'dispatched': return 'bg-blue-100 text-blue-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'dispatched': return <Truck className="h-4 w-4" />;
      case 'delivered': return <CheckCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Dispatch Management</h1>
          <p className="text-gray-600 text-lg">Loading dispatch data...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Dispatch Management</h1>
          <p className="dashboard-subtitle text-xl">Manage product dispatch with grade-wise tracking</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Create Dispatch</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <input
          type="text"
          placeholder="Search by customer, vehicle, or driver..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
        />
      </div>

      {/* Dispatch Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDispatches.map((dispatch, index) => {
          const customer = customers.find(c => c.id === dispatch.customerId);
          const yieldRecord = yields.find(y => y.id === dispatch.yieldId);
          const product = products.find(p => p.id === yieldRecord?.productId);
          
          return (
            <div 
              key={dispatch.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                    <Truck className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                      {product?.name || 'Unknown Product'}
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {customer?.name || 'Unknown Customer'} • {format(dispatch.dispatchDate, 'MMM dd, yyyy')}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2 flex-shrink-0 ml-4">
                  <button
                    onClick={() => openModal(dispatch)}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(dispatch.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50">
                  <div className="flex items-center space-x-2">
                    <Package className="h-4 w-4 text-blue-600" />
                    <span className="text-blue-700 font-medium">{product?.name || 'Product'}</span>
                  </div>
                  <span className="text-lg font-bold text-blue-700">
                    {dispatch.quantity} {product?.unit || 'kg'}
                  </span>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <User className="h-4 w-4 text-gray-600" />
                  <span className="text-gray-700">{customer?.name || 'Unknown Customer'}</span>
                </div>

                {/* Grade breakdown */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-green-50 text-center col-span-1">
                    <p className="text-green-600 text-xs font-medium">Grade A</p>
                    <p className="text-green-700 font-bold">{(dispatch as any).gradeA || 0} {product?.unit || 'kg'}</p>
                  </div>
                  {((dispatch as any).gradeB || 0) > 0 ? (
                    <div className="p-2 rounded-lg bg-yellow-50 text-center col-span-1">
                      <p className="text-yellow-600 text-xs font-medium">Grade B</p>
                      <p className="text-yellow-700 font-bold">{(dispatch as any).gradeB || 0} {product?.unit || 'kg'}</p>
                    </div>
                  ) : (
                    <div className="p-2 rounded-lg bg-gray-50 text-center col-span-1">
                      <p className="text-gray-500 text-xs font-medium">Grade B</p>
                      <p className="text-gray-600 font-bold">0 {product?.unit || 'kg'}</p>
                    </div>
                  )}
                  <div className="p-2 rounded-lg bg-blue-50 text-center col-span-1">
                    <p className="text-blue-600 text-xs font-medium">Total</p>
                    <p className="text-blue-700 font-bold">{dispatch.quantity} {product?.unit || 'kg'}</p>
                  </div>
                </div>
                
                <div className={`flex items-center justify-between p-3 rounded-lg ${getStatusColor(dispatch.status)}`}>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(dispatch.status)}
                    <span className="font-medium">Status</span>
                  </div>
                  <span className="font-bold capitalize">{dispatch.status}</span>
                </div>
                
                {dispatch.vehicleNumber && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                    <Truck className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700">{dispatch.vehicleNumber}</span>
                  </div>
                )}
                
                {dispatch.driverName && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                    <User className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700">{dispatch.driverName}</span>
                  </div>
                )}

                {(dispatch as any).notes && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-gray-600 text-sm">{(dispatch as any).notes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredDispatches.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <Truck className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No dispatch records found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating your first dispatch.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Create Your First Dispatch</span>
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingDispatch ? 'Edit Dispatch' : 'Create New Dispatch'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Yield Record *
                  </label>
                  <select
                    {...register('yieldId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  >
                    <option value="">Select yield record</option>
                    {yields.map(yieldRecord => {
                      const product = products.find(p => p.id === yieldRecord.productId);
                      return (
                        <option key={yieldRecord.id} value={yieldRecord.id}>
                          {product?.name} - {yieldRecord.quantity} {product?.unit || 'kg'} - Grade {yieldRecord.grade} - {format(yieldRecord.date, 'MMM dd, yyyy')}
                        </option>
                      );
                    })}
                  </select>
                  {errors.yieldId && (
                    <p className="mt-2 text-red-600 text-sm">{errors.yieldId.message}</p>
                  )}
                </div>


                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Customer *
                  </label>
                  <select
                    {...register('customerId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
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
                    Dispatch Date *
                  </label>
                  <input
                    {...register('dispatchDate')}
                    type="date"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  />
                  {errors.dispatchDate && (
                    <p className="mt-2 text-red-600 text-sm">{errors.dispatchDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Status *
                  </label>
                  <select
                    {...register('status')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  >
                    <option value="pending">Pending</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="delivered">Delivered</option>
                  </select>
                  {errors.status && (
                    <p className="mt-2 text-red-600 text-sm">{errors.status.message}</p>
                  )}
                </div>
              </div>

              {/* Grade Quantities */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Dispatch Quantities by Grade
                  {selectedYield && (
                    <span className="text-sm font-normal text-blue-600 ml-2">
                      (Estimated from yield: {selectedYield.quantity} kg total)
                    </span>
                  )}
                </h3>
                
                {selectedYield && (
                  <div className="mb-4 p-4 rounded-xl bg-green-50 border border-green-200">
                    <h4 className="font-semibold text-green-800 mb-2">Selected Yield Information:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-green-600">Product:</span>
                        <span className="font-bold text-green-800 ml-1">
                          {products.find(p => p.id === selectedYield.productId)?.name || 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="text-green-600">Grade A:</span>
                        <span className="font-bold text-green-800 ml-1">
                          {((selectedYield as any).gradeA || 0)} {products.find(p => p.id === selectedYield.productId)?.unit || 'kg'}
                        </span>
                      </div>
                      <div>
                        <span className="text-green-600">Grade B:</span>
                        <span className="font-bold text-green-800 ml-1">
                          {((selectedYield as any).gradeB || 0)} {products.find(p => p.id === selectedYield.productId)?.unit || 'kg'}
                        </span>
                      </div>
                      <div>
                        <span className="text-green-600">Total Available:</span>
                        <span className="font-bold text-green-800 ml-1">
                          {(((selectedYield as any).gradeA || 0) + ((selectedYield as any).gradeB || 0))} {products.find(p => p.id === selectedYield.productId)?.unit || 'kg'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Grade A ({selectedYield ? products.find(p => p.id === selectedYield.productId)?.unit || 'kg' : 'kg'}) * 
                      {selectedYield && ` (Max: ${(selectedYield as any).gradeA || 0} ${products.find(p => p.id === selectedYield.productId)?.unit || 'kg'})`}
                    </label>
                    <input
                      {...register('gradeA')}
                      type="number"
                      step="0.01"
                      max={selectedYield ? ((selectedYield as any).gradeA || 0) : undefined}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                      placeholder="0"
                    />
                    {errors.gradeA && (
                      <p className="mt-2 text-red-600 text-sm">{errors.gradeA.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Grade B ({selectedYield ? products.find(p => p.id === selectedYield.productId)?.unit || 'kg' : 'kg'}) * 
                      {selectedYield && ` (Max: ${(selectedYield as any).gradeB || 0} ${products.find(p => p.id === selectedYield.productId)?.unit || 'kg'}) (Optional)`}
                    </label>
                    <input
                      {...register('gradeB')}
                      type="number"
                      step="0.01"
                      max={selectedYield ? ((selectedYield as any).gradeB || 0) : undefined}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-300"
                      placeholder="0 (optional)"
                    />
                    {errors.gradeB && (
                      <p className="mt-2 text-red-600 text-sm">{errors.gradeB.message}</p>
                    )}
                  </div>
                </div>

                {/* Total Calculation Display */}
                <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-blue-700 font-semibold">Total Dispatch Quantity:</span>
                      <span className="text-2xl font-bold text-blue-700">
                        {totalQuantity.toFixed(2)} {selectedYield ? products.find(p => p.id === selectedYield.productId)?.unit || 'kg' : 'kg'}
                      </span>
                    </div>
                    <div className="text-center md:text-right">
                      <div className="text-sm text-blue-600 space-y-1">
                        <div>Grade A: {Number(gradeA).toFixed(2)} {selectedYield ? products.find(p => p.id === selectedYield.productId)?.unit || 'kg' : 'kg'}</div>
                        <div>Grade B: {Number(gradeB).toFixed(2)} {selectedYield ? products.find(p => p.id === selectedYield.productId)?.unit || 'kg' : 'kg'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Vehicle Number
                  </label>
                  <input
                    {...register('vehicleNumber')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                    placeholder="Enter vehicle number"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Driver Name
                  </label>
                  <input
                    {...register('driverName')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                    placeholder="Enter driver name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Notes
                </label>
                <textarea
                  {...register('notes')}
                  rows={3}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  placeholder="Additional notes about the dispatch..."
                />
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
                  className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingDispatch ? 'Update' : 'Create'} Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DispatchPage;