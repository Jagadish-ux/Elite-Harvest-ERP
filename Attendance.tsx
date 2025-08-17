import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, UserCheck, Calendar, Clock, User, CheckCircle, AlertCircle } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Attendance, Employee } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const schema = yup.object({
  employeeId: yup.string().required('Employee is required'),
  date: yup.string().required('Date is required'),
  checkInTime: yup.string().required('Check-in time is required'),
  checkOutTime: yup.string().required('Check-out time is required'),
  shifts: yup.number().min(0.5, 'Minimum 0.5 shifts').max(3, 'Maximum 3 shifts').required('Shifts are required'),
  status: yup.string().oneOf(['present', 'absent', 'half_day']).required('Status is required'),
  notes: yup.string(),
});

type FormData = yup.InferType<typeof schema>;

const AttendancePage: React.FC = () => {
  const { data: attendance, loading, add, update, remove } = useFirestore<Attendance>('attendance');
  const { data: employees } = useFirestore<Employee>('employees');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);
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

  const shifts = watch('shifts') || 1;
  const checkInTime = watch('checkInTime');
  const checkOutTime = watch('checkOutTime');

  const calculateHoursWorked = () => {
    if (!checkInTime || !checkOutTime) return 0;
    
    const [checkInHours, checkInMinutes] = checkInTime.split(':').map(Number);
    const [checkOutHours, checkOutMinutes] = checkOutTime.split(':').map(Number);
    
    const checkInDate = new Date();
    checkInDate.setHours(checkInHours, checkInMinutes, 0, 0);
    
    const checkOutDate = new Date();
    checkOutDate.setHours(checkOutHours, checkOutMinutes, 0, 0);
    
    // Handle overnight shifts
    if (checkOutDate < checkInDate) {
      checkOutDate.setDate(checkOutDate.getDate() + 1);
    }
    
    return (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60);
  };

  const filteredAttendance = attendance.filter(record => {
    const employee = employees.find(emp => emp.id === record.employeeId);
    return employee?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           employee?.employeeId.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const openModal = (attendanceRecord?: Attendance) => {
    if (attendanceRecord) {
      setEditingAttendance(attendanceRecord);
      setValue('employeeId', attendanceRecord.employeeId);
      setValue('date', format(attendanceRecord.date, 'yyyy-MM-dd'));
      setValue('checkInTime', attendanceRecord.checkIn ? format(attendanceRecord.checkIn, 'HH:mm') : '');
      setValue('checkOutTime', attendanceRecord.checkOut ? format(attendanceRecord.checkOut, 'HH:mm') : '');
      setValue('shifts', attendanceRecord.hoursWorked / 8); // Assuming 8 hours per shift
      setValue('status', attendanceRecord.status);
      setValue('notes', attendanceRecord.notes || '');
    } else {
      setEditingAttendance(null);
      reset();
      setValue('date', format(new Date(), 'yyyy-MM-dd'));
      setValue('checkInTime', '08:00');
      setValue('checkOutTime', '17:00');
      setValue('shifts', 1);
      setValue('status', 'present');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAttendance(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      const employee = employees.find(emp => emp.id === data.employeeId);
      if (!employee) return;

      const attendanceDate = new Date(data.date);
      
      const [checkInHours, checkInMinutes] = data.checkInTime.split(':').map(Number);
      const checkInDateTime = new Date(attendanceDate);
      checkInDateTime.setHours(checkInHours, checkInMinutes, 0, 0);
      
      const [checkOutHours, checkOutMinutes] = data.checkOutTime.split(':').map(Number);
      const checkOutDateTime = new Date(attendanceDate);
      checkOutDateTime.setHours(checkOutHours, checkOutMinutes, 0, 0);
      
      if (checkOutDateTime < checkInDateTime) {
        checkOutDateTime.setDate(checkOutDateTime.getDate() + 1);
      }

      const hoursWorked = data.shifts * 8; // 8 hours per shift
      
      // Calculate wage based on shifts
      let wageEarned = 0;
      if (employee.type === 'daily') {
        wageEarned = (employee.dailyWage || 0) * data.shifts;
      } else {
        const dailyWage = (employee.monthlyWage || 0) / 30;
        wageEarned = dailyWage * data.shifts;
      }

      const attendanceData = {
        employeeId: data.employeeId,
        date: new Date(attendanceDate.getFullYear(), attendanceDate.getMonth(), attendanceDate.getDate()),
        checkIn: data.status === 'present' ? checkInDateTime : undefined,
        checkOut: data.status === 'present' ? checkOutDateTime : undefined,
        hoursWorked: data.status === 'present' ? hoursWorked : 0,
        wageEarned: data.status === 'present' ? wageEarned : 0,
        status: data.status,
        notes: data.notes,
        shifts: data.status === 'present' ? data.shifts : 0,
      };
      
      if (editingAttendance) {
        await update(editingAttendance.id, attendanceData);
      } else {
        await add(attendanceData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving attendance:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this attendance record?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting attendance:', error);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-green-100 text-green-800';
      case 'absent': return 'bg-red-100 text-red-800';
      case 'half_day': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present': return <CheckCircle className="h-4 w-4" />;
      case 'absent': return <AlertCircle className="h-4 w-4" />;
      case 'half_day': return <Clock className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Attendance Management</h1>
          <p className="text-gray-600 text-lg">Loading attendance data...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Attendance Management</h1>
          <p className="dashboard-subtitle text-xl">Track employee attendance and shift-based wages</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Mark Attendance</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <input
          type="text"
          placeholder="Search by employee name or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
        />
      </div>

      {/* Attendance Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAttendance.map((record, index) => {
          const employee = employees.find(emp => emp.id === record.employeeId);
          
          return (
            <div 
              key={record.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                    <UserCheck className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                      {employee?.name || 'Unknown Employee'}
                    </h3>
                    <p className="text-gray-500 text-sm">{employee?.employeeId}</p>
                    <p className="text-gray-500 text-sm">{format(record.date, 'MMM dd, yyyy')}</p>
                  </div>
                </div>
                <div className="flex space-x-2 flex-shrink-0 ml-4">
                  <button
                    onClick={() => openModal(record)}
                    className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(record.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className={`flex items-center justify-between p-3 rounded-lg ${getStatusColor(record.status)}`}>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(record.status)}
                    <span className="font-medium">Status</span>
                  </div>
                  <span className="font-bold capitalize">{record.status.replace('_', ' ')}</span>
                </div>
                
                {record.status === 'present' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-lg bg-gray-50">
                        <p className="text-gray-600 text-sm">Check In</p>
                        <p className="font-bold text-gray-900">
                          {record.checkIn ? format(record.checkIn, 'HH:mm') : '-'}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50">
                        <p className="text-gray-600 text-sm">Check Out</p>
                        <p className="font-bold text-gray-900">
                          {record.checkOut ? format(record.checkOut, 'HH:mm') : '-'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50">
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <span className="text-blue-700 font-medium">Shifts Worked</span>
                      </div>
                      <span className="text-lg font-bold text-blue-700">
                        {(record.hoursWorked / 8).toFixed(1)}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 rounded-lg bg-green-50">
                      <div className="flex items-center space-x-2">
                        <UserCheck className="h-4 w-4 text-green-600" />
                        <span className="text-green-700 font-medium">Wage Earned</span>
                      </div>
                      <span className="text-lg font-bold text-green-700">
                        ₹{record.wageEarned.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </>
                )}
                
                {record.notes && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-gray-600 text-sm">{record.notes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredAttendance.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <UserCheck className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No attendance records found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm ? 'Try adjusting your search terms.' : 'Get started by marking attendance for employees.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Mark First Attendance</span>
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingAttendance ? 'Edit Attendance' : 'Mark Attendance'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Employee *
                  </label>
                  <select
                    {...register('employeeId')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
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

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Date *
                  </label>
                  <input
                    {...register('date')}
                    type="date"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  />
                  {errors.date && (
                    <p className="mt-2 text-red-600 text-sm">{errors.date.message}</p>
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
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="half_day">Half Day</option>
                  </select>
                  {errors.status && (
                    <p className="mt-2 text-red-600 text-sm">{errors.status.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Shifts *
                  </label>
                  <select
                    {...register('shifts')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  >
                    <option value={0.5}>0.5 Shifts (Half Day)</option>
                    <option value={1}>1 Shift (Full Day)</option>
                    <option value={1.5}>1.5 Shifts (Overtime)</option>
                    <option value={2}>2 Shifts (Double)</option>
                    <option value={2.5}>2.5 Shifts</option>
                    <option value={3}>3 Shifts (Maximum)</option>
                  </select>
                  {errors.shifts && (
                    <p className="mt-2 text-red-600 text-sm">{errors.shifts.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Check-in Time *
                  </label>
                  <input
                    {...register('checkInTime')}
                    type="time"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  />
                  {errors.checkInTime && (
                    <p className="mt-2 text-red-600 text-sm">{errors.checkInTime.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Check-out Time *
                  </label>
                  <input
                    {...register('checkOutTime')}
                    type="time"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                  />
                  {errors.checkOutTime && (
                    <p className="mt-2 text-red-600 text-sm">{errors.checkOutTime.message}</p>
                  )}
                </div>
              </div>

              {/* Hours and Wage Calculation Display */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                <div>
                  <p className="text-blue-700 font-semibold">Total Hours</p>
                  <p className="text-2xl font-bold text-blue-700">{(shifts * 8).toFixed(1)} hrs</p>
                </div>
                <div>
                  <p className="text-blue-700 font-semibold">Calculated Hours</p>
                  <p className="text-lg font-bold text-blue-700">{calculateHoursWorked().toFixed(1)} hrs</p>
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
                  placeholder="Additional notes about attendance..."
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
                  {editingAttendance ? 'Update' : 'Mark'} Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;