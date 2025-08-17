import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, Sprout, MapPin, User, Calendar, Package, Clock } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Yield, Product, Employee } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const schema = yup.object({
  productId: yup.string().required('Product is required'),
  date: yup.string().required('Date is required'),
  time: yup.string().required('Time is required'),
  location: yup.string(),
  gradeA: yup.number().min(0, 'Grade A quantity must be 0 or positive').required('Grade A quantity is required'),
  gradeB: yup.number().min(0, 'Grade B quantity must be 0 or positive').required('Grade B quantity is required'),
  rejected: yup.number().min(0, 'Rejected quantity must be 0 or positive').required('Rejected quantity is required'),
  rejectionReasons: yup.array().of(yup.string()),
  notes: yup.string(),
});

type FormData = yup.InferType<typeof schema>;

const YieldPage: React.FC = () => {
  const { data: yields, loading, add, update, remove } = useFirestore<Yield>('yields');
  const { data: products } = useFirestore<Product>('products');
  const { data: employees } = useFirestore<Employee>('employees');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingYield, setEditingYield] = useState<Yield | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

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

  // Use getValues instead of watch to prevent infinite re-renders
  const [formValues, setFormValues] = React.useState({
    gradeA: 0,
    gradeB: 0,
    rejected: 0,
    rejectionReasons: [] as string[]
  });

  const totalQuantity = formValues.gradeA + formValues.gradeB + formValues.rejected;

  const rejectionReasonOptions = [
    'Overripe',
    'Underripe', 
    'Pest damage',
    'Disease spots',
    'Size too small',
    'Deformed shape',
    'Mechanical damage',
    'Color defects'
  ];

  const filteredYields = yields.filter(yieldItem => {
    const product = products.find(p => p.id === yieldItem.productId);
    return product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           yieldItem.location.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const openModal = (yieldItem?: Yield) => {
    if (yieldItem) {
      setEditingYield(yieldItem);
      setValue('productId', yieldItem.productId);
      setValue('date', format(yieldItem.date, 'yyyy-MM-dd'));
      setValue('time', format(yieldItem.date, 'HH:mm'));
      setValue('location', yieldItem.location);
      
      // Properly populate existing yield data
      const existingGradeA = (yieldItem as any).gradeA || 0;
      const existingGradeB = (yieldItem as any).gradeB || 0;
      const existingRejected = (yieldItem as any).rejected || 0;
      const existingReasons = (yieldItem as any).rejectionReasons || [];
      
      setValue('gradeA', existingGradeA);
      setValue('gradeB', existingGradeB);
      setValue('rejected', existingRejected);
      setValue('rejectionReasons', existingReasons);
      setValue('notes', yieldItem.notes || '');
      
      // Update form state
      setFormValues({
        gradeA: existingGradeA,
        gradeB: existingGradeB,
        rejected: existingRejected,
        rejectionReasons: existingReasons
      });
    } else {
      setEditingYield(null);
      reset();
      setValue('date', format(new Date(), 'yyyy-MM-dd'));
      setValue('time', format(new Date(), 'HH:mm'));
      setValue('gradeA', 0);
      setValue('gradeB', 0);
      setValue('rejected', 0);
      setFormValues({ gradeA: 0, gradeB: 0, rejected: 0, rejectionReasons: [] });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingYield(null);
    setFormValues({ gradeA: 0, gradeB: 0, rejected: 0, rejectionReasons: [] });
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      // Combine date and time
      const [hours, minutes] = data.time.split(':').map(Number);
      const yieldDate = new Date(data.date);
      yieldDate.setHours(hours, minutes, 0, 0);
      
      const yieldData = {
        productId: data.productId,
        date: yieldDate,
        quantity: totalQuantity,
        grade: (data.gradeA > data.gradeB && data.gradeA > data.rejected) ? 'A' : 
               (data.gradeB > data.rejected) ? 'B' : 'C' as 'A' | 'B' | 'C',
        location: data.location || 'Farm',
        harvestedBy: [],
        notes: data.notes,
        // Store grade breakdown for dispatch tracking
        gradeA: data.gradeA,
        gradeB: data.gradeB,
        rejected: data.rejected,
        rejectionReasons: data.rejectionReasons || [],
      };
      
      if (editingYield) {
        await update(editingYield.id, yieldData);
      } else {
        await add(yieldData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving yield:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this yield record?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting yield:', error);
      }
    }
  };

  const toggleRejectionReason = (reason: string) => {
    const current = formValues.rejectionReasons || [];
    const updated = current.includes(reason)
      ? current.filter(r => r !== reason)
      : [...current, reason];
    setValue('rejectionReasons', updated);
    setFormValues(prev => ({ ...prev, rejectionReasons: updated }));
  };

  const handleQuantityChange = (field: 'gradeA' | 'gradeB' | 'rejected', value: number) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Yield Management</h1>
          <p className="text-gray-600 text-lg">Loading harvest data...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Yield Management</h1>
          <p className="dashboard-subtitle text-xl">Track harvest yields and quality grades</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Record Yield</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <input
          type="text"
          placeholder="Search by product or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
        />
      </div>

      {/* Yield Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredYields.map((yieldItem, index) => {
          const product = products.find(p => p.id === yieldItem.productId);
          
          return (
            <div 
              key={yieldItem.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 flex items-center justify-center shadow-lg">
                    <Sprout className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{product?.name || 'Unknown Product'}</h3>
                    <p className="text-gray-500 text-sm">
                      {format(yieldItem.date, 'MMM dd, yyyy')} • Grade {yieldItem.grade}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-1 flex-shrink-0">
                  <button
                    onClick={() => openModal(yieldItem)}
                    className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(yieldItem.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                {/* Total Quantity Display */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center p-3 rounded-lg bg-green-50">
                    <p className="text-green-600 text-xs font-medium">Grade A</p>
                    <p className="text-green-700 font-bold">{((yieldItem as any).gradeA || 0)} {product?.unit || 'kg'}</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-yellow-50">
                    <p className="text-yellow-600 text-xs font-medium">Grade B</p>
                    <p className="text-yellow-700 font-bold">{((yieldItem as any).gradeB || 0)} {product?.unit || 'kg'}</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-red-50">
                    <p className="text-red-600 text-xs font-medium">Rejected</p>
                    <p className="text-red-700 font-bold">{((yieldItem as any).rejected || 0)} {product?.unit || 'kg'}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <MapPin className="h-4 w-4 text-gray-600" />
                  <span className="text-gray-700">{yieldItem.location}</span>
                </div>
                
                {((yieldItem as any).harvesterName || yieldItem.harvestedBy?.[0]) && (
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                    <User className="h-4 w-4 text-gray-600" />
                    <span className="text-gray-700">
                      {(yieldItem as any).harvesterName || yieldItem.harvestedBy?.[0]}
                    </span>
                  </div>
                )}
                
                {yieldItem.notes && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-gray-600 text-sm">{yieldItem.notes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredYields.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 flex items-center justify-center shadow-lg">
            <Sprout className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No yield records found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by recording your first harvest.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Record Your First Yield</span>
            </button>
          )}
        </div>
      )}

      {/* Modal - Fixed alignment and layout */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-8 py-6 rounded-t-2xl">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingYield ? 'Edit Yield Record' : 'Record New Yield'}
              </h2>
            </div>
            
            <div className="p-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                {/* Basic Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    <Calendar className="h-5 w-5 mr-2" />
                    Basic Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Date *
                      </label>
                      <input
                        {...register('date')}
                        type="date"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                      />
                      {errors.date && (
                        <p className="mt-2 text-red-600 text-sm">{errors.date.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Time *
                      </label>
                      <input
                        {...register('time')}
                        type="time"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                      />
                      {errors.time && (
                        <p className="mt-2 text-red-600 text-sm">{errors.time.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Location
                      </label>
                      <input
                        {...register('location')}
                        type="text"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                        placeholder="Enter location (optional)"
                      />
                      {errors.location && (
                        <p className="mt-2 text-red-600 text-sm">{errors.location.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Product Selection */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    <Package className="h-5 w-5 mr-2" />
                    Product Information
                  </h3>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Product *
                    </label>
                    <select
                      {...register('productId')}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                    >
                      <option value="">Select a product...</option>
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
                </div>

                {/* Grade Quantities */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    <Sprout className="h-5 w-5 mr-2" />
                    Harvest Quantities by Grade
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Grade A (kg) *
                      </label>
                      <input
                        {...register('gradeA')}
                        type="number"
                        step="0.01"
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          handleQuantityChange('gradeA', value);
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
                        Grade B (kg) *
                      </label>
                      <input
                        {...register('gradeB')}
                        type="number"
                        step="0.01"
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          handleQuantityChange('gradeB', value);
                        }}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-300"
                        placeholder="0"
                      />
                      {errors.gradeB && (
                        <p className="mt-2 text-red-600 text-sm">{errors.gradeB.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
                        Rejected (kg) *
                      </label>
                      <input
                        {...register('rejected')}
                        type="number"
                        step="0.01"
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          handleQuantityChange('rejected', value);
                        }}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all duration-300"
                        placeholder="0"
                      />
                      {errors.rejected && (
                        <p className="mt-2 text-red-600 text-sm">{errors.rejected.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Total Calculation Display */}
                  <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-700 font-semibold">Total Harvest Quantity:</span>
                      <span className="text-2xl font-bold text-emerald-700">
                        {totalQuantity.toFixed(2)} kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Harvester Information */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    <User className="h-5 w-5 mr-2" />
                    Harvester Information
                  </h3>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">
                      Harvester Name *
                    </label>
                    <input
                      {...register('harvesterName')}
                      type="text"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                      placeholder="Enter harvester name"
                    />
                    {errors.harvesterName && (
                      <p className="mt-2 text-red-600 text-sm">{errors.harvesterName.message}</p>
                    )}
                  </div>
                </div>

                {/* Rejection Reasons */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    Rejection Reasons
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {rejectionReasonOptions.map(reason => (
                      <label key={reason} className="flex items-center space-x-2 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-all duration-300 border border-gray-200">
                        <input
                          type="checkbox"
                          checked={formValues.rejectionReasons.includes(reason)}
                          onChange={() => toggleRejectionReason(reason)}
                          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-gray-700 text-sm font-medium">{reason}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                    Additional Notes
                  </h3>
                  <textarea
                    {...register('notes')}
                    rows={4}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
                    placeholder="Additional notes about the harvest..."
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                  >
                    {editingYield ? 'Update' : 'Record'} Yield
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default YieldPage;