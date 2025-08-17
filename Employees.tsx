import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, UserCheck, Phone, Mail, MapPin, Calendar, Wallet, Building, Award, Shield } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Employee } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const schema = yup.object({
  name: yup.string().required('Employee name is required'),
  email: yup.string().email('Invalid email'),
  phone: yup.string().required('Phone number is required'),
  address: yup.string().required('Address is required'),
  type: yup.string().oneOf(['regular', 'daily']).required('Employee type is required'),
  dailyWage: yup.number().when('type', {
    is: 'daily',
    then: (schema) => schema.positive('Daily wage must be positive').required('Daily wage is required'),
    otherwise: (schema) => schema.transform(() => undefined).nullable(),
  }),
  monthlyWage: yup.number().when('type', {
    is: 'regular',
    then: (schema) => schema.positive('Monthly wage must be positive').required('Monthly wage is required'),
    otherwise: (schema) => schema.transform(() => undefined).nullable(),
  }),
  joinDate: yup.date().required('Join date is required'),
  bankAccountNumber: yup.string(),
  bankIfscCode: yup.string(),
  bankName: yup.string(),
  emergencyContactName: yup.string().required('Emergency contact name is required'),
  emergencyContactPhone: yup.string().required('Emergency contact phone is required'),
  emergencyContactRelation: yup.string().required('Emergency contact relation is required'),
});

type FormData = yup.InferType<typeof schema>;

const Employees: React.FC = () => {
  const { data: employees, loading, add, update, remove } = useFirestore<Employee>('employees');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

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

  const employeeType = watch('type');

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.phone.includes(searchTerm)
  );

  const generateEmployeeId = () => {
    const year = new Date().getFullYear();
    const count = employees.length + 1;
    return `EH${year}${count.toString().padStart(3, '0')}`;
  };

  const openModal = (employee?: Employee) => {
    if (employee) {
      setEditingEmployee(employee);
      setValue('name', employee.name);
      setValue('email', employee.email || '');
      setValue('phone', employee.phone);
      setValue('address', employee.address);
      setValue('type', employee.type);
      setValue('dailyWage', employee.dailyWage || 0);
      setValue('monthlyWage', employee.monthlyWage || 0);
      setValue('joinDate', format(employee.joinDate, 'yyyy-MM-dd') as any);
      setValue('bankAccountNumber', employee.bankDetails?.accountNumber || '');
      setValue('bankIfscCode', employee.bankDetails?.ifscCode || '');
      setValue('bankName', employee.bankDetails?.bankName || '');
      setValue('emergencyContactName', employee.emergencyContact.name);
      setValue('emergencyContactPhone', employee.emergencyContact.phone);
      setValue('emergencyContactRelation', employee.emergencyContact.relation);
    } else {
      setEditingEmployee(null);
      reset();
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEmployee(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      // Clean up the data to remove undefined wage fields
      const cleanedData = { ...data };
      
      if (data.type === 'regular') {
        delete cleanedData.dailyWage;
      } else if (data.type === 'daily') {
        delete cleanedData.monthlyWage;
      }
      
      const employeeData = {
        name: cleanedData.name,
        ...(cleanedData.email && { email: cleanedData.email }),
        phone: cleanedData.phone,
        address: cleanedData.address,
        type: cleanedData.type,
        ...(cleanedData.type === 'daily' && cleanedData.dailyWage && { dailyWage: cleanedData.dailyWage }),
        ...(cleanedData.type === 'regular' && cleanedData.monthlyWage && { monthlyWage: cleanedData.monthlyWage }),
        joinDate: new Date(cleanedData.joinDate),
        ...(cleanedData.bankAccountNumber && cleanedData.bankIfscCode && cleanedData.bankName && {
          bankDetails: {
            accountNumber: cleanedData.bankAccountNumber,
            ifscCode: cleanedData.bankIfscCode,
            bankName: cleanedData.bankName,
          }
        }),
        emergencyContact: {
          name: cleanedData.emergencyContactName,
          phone: cleanedData.emergencyContactPhone,
          relation: cleanedData.emergencyContactRelation,
        },
        isActive: true,
        employeeId: editingEmployee?.employeeId || generateEmployeeId(),
      };
      
      if (editingEmployee) {
        await update(editingEmployee.id, employeeData);
      } else {
        await add(employeeData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving employee:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting employee:', error);
      }
    }
  };

  const toggleEmployeeStatus = async (employee: Employee) => {
    try {
      await update(employee.id, { isActive: !employee.isActive });
    } catch (error) {
      console.error('Error updating employee status:', error);
    }
  };

  const getEmployeeTypeGradient = (type: string) => {
    return type === 'regular' ? 'from-blue-500 to-indigo-600' : 'from-purple-500 to-pink-600';
  };

  if (loading) {
    return (
      <div className="space-y-8 page-transition">
        <div className="text-center">
          <h1 className="text-5xl font-bold gradient-text-secondary mb-4">Employees</h1>
          <p className="text-white/70 text-xl">Loading your workforce...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Employees</h1>
          <p className="dashboard-subtitle text-xl">Manage your workforce and employee details</p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn-gradient-secondary flex items-center space-x-3 hover-lift"
        >
          <Plus className="h-6 w-6" />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 text-white/40 h-6 w-6" />
        <input
          type="text"
          placeholder="Search employees by name, ID, or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-glass pl-16 pr-6 py-4 w-full text-lg"
        />
      </div>

      {/* Employees Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredEmployees.map((employee, index) => (
          <div 
            key={employee.id} 
            className="premium-card hover-lift hover-glow bounce-in interactive"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-4 flex-1">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${getEmployeeTypeGradient(employee.type)} flex items-center justify-center shadow-2xl floating`}>
                  <UserCheck className="h-8 w-8 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-bold text-white mb-1">{employee.name}</h3>
                  <p className="text-white/60 text-sm mb-2">{employee.employeeId}</p>
                  <div className="flex items-center space-x-2">
                    <span className={`status-badge bg-gradient-to-r ${getEmployeeTypeGradient(employee.type)}/20 text-white border-white/20`}>
                      {employee.type === 'regular' ? 'Regular' : 'Daily Worker'}
                    </span>
                    <span className={`status-badge ${employee.isActive ? 'status-success' : 'status-error'}`}>
                      {employee.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2 flex-shrink-0 ml-4">
                <button
                  onClick={() => toggleEmployeeStatus(employee)}
                  className={`p-2 rounded-lg transition-all duration-300 ${
                    employee.isActive 
                      ? 'text-gray-500 hover:text-red-600 hover:bg-red-50' 
                      : 'text-gray-500 hover:text-green-600 hover:bg-green-50'
                  }`}
                  title={employee.isActive ? 'Deactivate' : 'Activate'}
                >
                  <Shield className="h-5 w-5" />
                </button>
                <button
                  onClick={() => openModal(employee)}
                  className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                >
                  <Edit className="h-5 w-5" />
                </button>
                <button
                  onClick={() => handleDelete(employee.id)}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                <Phone className="h-5 w-5 text-blue-400" />
                <span className="text-white/80">{employee.phone}</span>
              </div>
              
              {employee.email && (
                <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                  <Mail className="h-5 w-5 text-green-400" />
                  <span className="text-white/80 truncate">{employee.email}</span>
                </div>
              )}
              
              <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                <Calendar className="h-5 w-5 text-purple-400" />
                <span className="text-white/80">Joined: {format(employee.joinDate, 'MMM dd, yyyy')}</span>
              </div>
              
              <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30">
                <div className="flex items-center space-x-2">
                  <Wallet className="h-5 w-5 text-green-400" />
                  <span className="text-green-200 font-semibold">Wage</span>
                </div>
                <span className="text-xl font-bold text-green-200">
                  {employee.type === 'regular' 
                    ? `₹${employee.monthlyWage?.toLocaleString('en-IN')}/month`
                    : `₹${employee.dailyWage?.toLocaleString('en-IN')}/day`
                  }
                </span>
              </div>
              
              {employee.bankDetails && (
                <div className="flex items-center space-x-3 p-3 rounded-xl bg-white/5">
                  <Building className="h-5 w-5 text-orange-400" />
                  <span className="text-white/80">{employee.bankDetails.bankName}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredEmployees.length === 0 && (
        <div className="text-center py-20">
          <div className="w-32 h-32 mx-auto mb-8 rounded-3xl bg-gradient-to-r from-orange-500 to-red-600 flex items-center justify-center shadow-2xl floating">
            <UserCheck className="h-16 w-16 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-4">No employees found</h3>
          <p className="text-white/70 text-lg mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first employee.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => openModal()}
              className="btn-gradient-secondary"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Your First Employee
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-5xl p-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-3xl font-bold gradient-text-secondary mb-8">
              {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                  <UserCheck className="h-6 w-6 mr-2" />
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Employee Name *
                    </label>
                    <input
                      {...register('name')}
                      type="text"
                      className="input-glass w-full"
                      placeholder="Enter employee name"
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
                      Join Date *
                    </label>
                    <input
                      {...register('joinDate')}
                      type="date"
                      className="input-glass w-full"
                    />
                    {errors.joinDate && (
                      <p className="mt-2 text-red-400 text-sm">{errors.joinDate.message}</p>
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-white font-semibold mb-3">
                    Address *
                  </label>
                  <textarea
                    {...register('address')}
                    rows={3}
                    className="input-glass w-full"
                    placeholder="Enter complete address"
                  />
                  {errors.address && (
                    <p className="mt-2 text-red-400 text-sm">{errors.address.message}</p>
                  )}
                </div>
              </div>

              {/* Employment Details */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                  <Wallet className="h-6 w-6 mr-2" />
                  Employment Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Employee Type *
                    </label>
                    <select
                      {...register('type')}
                      className="input-glass w-full"
                    >
                      <option value="">Select employee type</option>
                      <option value="regular">Regular Employee</option>
                      <option value="daily">Daily Worker</option>
                    </select>
                    {errors.type && (
                      <p className="mt-2 text-red-400 text-sm">{errors.type.message}</p>
                    )}
                  </div>

                  {employeeType === 'regular' && (
                    <div>
                      <label className="block text-white font-semibold mb-3">
                        Monthly Wage (₹) *
                      </label>
                      <input
                        {...register('monthlyWage')}
                        type="number"
                        className="input-glass w-full"
                        placeholder="Enter monthly wage"
                      />
                      {errors.monthlyWage && (
                        <p className="mt-2 text-red-400 text-sm">{errors.monthlyWage.message}</p>
                      )}
                    </div>
                  )}

                  {employeeType === 'daily' && (
                    <div>
                      <label className="block text-white font-semibold mb-3">
                        Daily Wage (₹) *
                      </label>
                      <input
                        {...register('dailyWage')}
                        type="number"
                        className="input-glass w-full"
                        placeholder="Enter daily wage"
                      />
                      {errors.dailyWage && (
                        <p className="mt-2 text-red-400 text-sm">{errors.dailyWage.message}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Details */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                  <Building className="h-6 w-6 mr-2" />
                  Bank Details (Optional)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Account Number
                    </label>
                    <input
                      {...register('bankAccountNumber')}
                      type="text"
                      className="input-glass w-full"
                      placeholder="Account number"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-semibold mb-3">
                      IFSC Code
                    </label>
                    <input
                      {...register('bankIfscCode')}
                      type="text"
                      className="input-glass w-full"
                      placeholder="IFSC code"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Bank Name
                    </label>
                    <input
                      {...register('bankName')}
                      type="text"
                      className="input-glass w-full"
                      placeholder="Bank name"
                    />
                  </div>
                </div>
              </div>

              {/* Emergency Contact */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b border-gray-200 pb-2">
                  <Phone className="h-6 w-6 mr-2" />
                  Emergency Contact *
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Contact Name *
                    </label>
                    <input
                      {...register('emergencyContactName')}
                      type="text"
                      className="input-glass w-full"
                      placeholder="Emergency contact name"
                    />
                    {errors.emergencyContactName && (
                      <p className="mt-2 text-red-400 text-sm">{errors.emergencyContactName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Contact Phone *
                    </label>
                    <input
                      {...register('emergencyContactPhone')}
                      type="tel"
                      className="input-glass w-full"
                      placeholder="Emergency contact phone"
                    />
                    {errors.emergencyContactPhone && (
                      <p className="mt-2 text-red-400 text-sm">{errors.emergencyContactPhone.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-white font-semibold mb-3">
                      Relation *
                    </label>
                    <select
                      {...register('emergencyContactRelation')}
                      className="input-glass w-full"
                    >
                      <option value="">Select relation</option>
                      <option value="spouse">Spouse</option>
                      <option value="parent">Parent</option>
                      <option value="sibling">Sibling</option>
                      <option value="child">Child</option>
                      <option value="friend">Friend</option>
                      <option value="other">Other</option>
                    </select>
                    {errors.emergencyContactRelation && (
                      <p className="mt-2 text-red-400 text-sm">{errors.emergencyContactRelation.message}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex space-x-4 pt-8 border-t border-gray-200">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-6 py-4 rounded-2xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-4 rounded-2xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingEmployee ? 'Update' : 'Add'} Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;