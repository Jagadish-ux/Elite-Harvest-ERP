import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, Users, Phone, Mail, MapPin, CreditCard, AlertCircle, Star } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Customer } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import LoadingSkeleton from '../components/LoadingSkeleton';

const schema = yup.object({
  name: yup.string().required('Customer name is required'),
  email: yup.string().email('Invalid email'),
  phone: yup.string().required('Phone number is required'),
  address: yup.string().required('Address is required'),
  creditTerms: yup.string().oneOf(['cash', 'credit_7', 'credit_10', 'credit_15', 'credit_30']).required('Credit terms are required'),
});

type FormData = yup.InferType<typeof schema>;

const Customers: React.FC = () => {
  const { data: customers, loading, add, update, remove } = useFirestore<Customer>('customers');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone.includes(searchTerm) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openModal = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setValue('name', customer.name);
      setValue('email', customer.email || '');
      setValue('phone', customer.phone);
      setValue('address', customer.address);
      setValue('creditTerms', customer.creditTerms);
    } else {
      setEditingCustomer(null);
      reset();
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCustomer(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      const customerData = {
        ...data,
        outstandingAmount: editingCustomer?.outstandingAmount || 0,
      };
      
      if (editingCustomer) {
        await update(editingCustomer.id, customerData);
      } else {
        await add(customerData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving customer:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this customer?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting customer:', error);
      }
    }
  };

  const getCreditTermsLabel = (terms: string) => {
    switch (terms) {
      case 'cash': return 'Cash';
      case 'credit_7': return '7 Days Credit';
      case 'credit_10': return '10 Days Credit';
      case 'credit_15': return '15 Days Credit';
      case 'credit_30': return '30 Days Credit';
      default: return terms;
    }
  };

  const getCreditTermsGradient = (terms: string) => {
    switch (terms) {
      case 'cash': return 'from-green-500 to-emerald-600';
      case 'credit_7': return 'from-blue-500 to-indigo-600';
      case 'credit_10': return 'from-purple-500 to-pink-600';
      case 'credit_15': return 'from-orange-500 to-red-600';
      case 'credit_30': return 'from-red-500 to-pink-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 page-transition">
        <div className="text-center">
          <h1 className="text-5xl font-bold gradient-text-primary mb-4">Customers</h1>
          <p className="text-white/70 text-xl">Loading your customer relationships...</p>
        </div>
        <LoadingSkeleton type="card" count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-8 page-transition">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-5xl font-black dashboard-title mb-4">Customers</h1>
          <p className="dashboard-subtitle text-xl">Manage your customer relationships and credit terms</p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn-gradient-primary flex items-center space-x-3 hover-lift"
        >
          <Plus className="h-6 w-6" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 text-white/40 h-6 w-6" />
        <input
          type="text"
          placeholder="Search customers by name, phone, or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-glass pl-16 pr-6 py-4 w-full text-lg"
        />
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCustomers.map((customer, index) => (
          <div 
            key={customer.id} 
            className="premium-card hover-lift hover-glow bounce-in interactive"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-4 flex-1">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-600 flex items-center justify-center shadow-2xl floating">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-bold text-white mb-2">{customer.name}</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`status-badge bg-gradient-to-r ${getCreditTermsGradient(customer.creditTerms)}/20 text-white border-white/20`}>
                      {getCreditTermsLabel(customer.creditTerms)}
                    </span>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-white/60 text-sm">VIP</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2 flex-shrink-0 ml-4">
                <button
                  onClick={() => openModal(customer)}
                  className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                >
                  <Edit className="h-5 w-5" />
                </button>
                <button
                  onClick={() => handleDelete(customer.id)}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                <Phone className="h-5 w-5 text-blue-400" />
                <span className="text-white/80">{customer.phone}</span>
              </div>
              
              {customer.email && (
                <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                  <Mail className="h-5 w-5 text-green-400" />
                  <span className="text-white/80 truncate">{customer.email}</span>
                </div>
              )}
              
              <div className="flex items-start space-x-3 p-3 rounded-xl bg-white/5">
                <MapPin className="h-5 w-5 text-purple-400 mt-0.5" />
                <span className="text-white/80 text-sm leading-relaxed">{customer.address}</span>
              </div>
              
              {customer.outstandingAmount > 0 && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-red-500/20 to-pink-500/20 border border-red-500/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-400" />
                      <span className="text-red-200 font-semibold">Outstanding</span>
                    </div>
                    <span className="text-xl font-bold text-red-200">
                      ₹{customer.outstandingAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredCustomers.length === 0 && (
        <div className="text-center py-20">
          <div className="w-32 h-32 mx-auto mb-8 rounded-3xl bg-gradient-to-r from-purple-500 to-pink-600 flex items-center justify-center shadow-2xl floating">
            <Users className="h-16 w-16 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-4">No customers found</h3>
          <p className="text-white/70 text-lg mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first customer.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => openModal()}
              className="btn-gradient-primary"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Your First Customer
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl p-8">
            <h2 className="text-3xl font-bold gradient-text-primary mb-8">
              {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-white font-semibold mb-3">
                    Customer Name *
                  </label>
                  <input
                    {...register('name')}
                    type="text"
                    className="input-glass w-full"
                    placeholder="Enter customer name"
                  />
                  {errors.name && (
                    <p className="mt-2 text-red-400 text-sm">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-white font-semibold mb-3">
                    Phone Number *
                  </label>
                  <input
                    {...register('phone')}
                    type="tel"
                    className="input-glass w-full"
                    placeholder="Enter phone number"
                  />
                  {errors.phone && (
                    <p className="mt-2 text-red-400 text-sm">{errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-white font-semibold mb-3">
                    Email Address
                  </label>
                  <input
                    {...register('email')}
                    type="email"
                    className="input-glass w-full"
                    placeholder="Enter email address"
                  />
                  {errors.email && (
                    <p className="mt-2 text-red-400 text-sm">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-white font-semibold mb-3">
                    Credit Terms *
                  </label>
                  <select
                    {...register('creditTerms')}
                    className="input-glass w-full"
                  >
                    <option value="">Select credit terms</option>
                    <option value="cash">Cash Payment</option>
                    <option value="credit_7">7 Days Credit</option>
                    <option value="credit_10">10 Days Credit</option>
                    <option value="credit_15">15 Days Credit</option>
                    <option value="credit_30">30 Days Credit</option>
                  </select>
                  {errors.creditTerms && (
                    <p className="mt-2 text-red-400 text-sm">{errors.creditTerms.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-white font-semibold mb-3">
                  Address *
                </label>
                <textarea
                  {...register('address')}
                  rows={4}
                  className="input-glass w-full"
                  placeholder="Enter complete address"
                />
                {errors.address && (
                  <p className="mt-2 text-red-400 text-sm">{errors.address.message}</p>
                )}
              </div>

              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-6 py-4 rounded-2xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-4 rounded-2xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingCustomer ? 'Update' : 'Add'} Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;