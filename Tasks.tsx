import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, CheckSquare, Calendar, User, MapPin, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { Task, Employee } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';

const schema = yup.object({
  title: yup.string().required('Task title is required'),
  description: yup.string().required('Task description is required'),
  assignedTo: yup.array().of(yup.string()).min(1, 'At least one employee must be assigned'),
  location: yup.string(),
  priority: yup.string().oneOf(['low', 'medium', 'high', 'urgent']).required('Priority is required'),
  status: yup.string().oneOf(['pending', 'in_progress', 'completed', 'cancelled']).required('Status is required'),
  dueDate: yup.date().required('Due date is required'),
  notes: yup.string(),
});

type FormData = yup.InferType<typeof schema>;

const TasksPage: React.FC = () => {
  const { data: tasks, loading, add, update, remove } = useFirestore<Task>('tasks');
  const { data: employees } = useFirestore<Employee>('employees');
  const { currentUser } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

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

  const selectedEmployees = watch('assignedTo') || [];

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || task.status === filterStatus;
    const matchesPriority = !filterPriority || task.priority === filterPriority;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openModal = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setValue('title', task.title);
      setValue('description', task.description);
      setValue('assignedTo', task.assignedTo);
      setValue('location', task.location);
      setValue('priority', task.priority);
      setValue('status', task.status);
      setValue('dueDate', format(task.dueDate, 'yyyy-MM-dd') as any);
      setValue('estimatedHours', task.estimatedHours || 0);
      setValue('actualHours', task.actualHours || 0);
      setEditingTask(null);
      reset();
      setValue('dueDate', format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd') as any);
      setValue('priority', 'medium');
      setValue('status', 'pending');
      setValue('assignedTo', []);
      setValue('location', '');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    reset();
  };

  const onSubmit = async (data: FormData) => {
    try {
      const taskData = {
        ...data,
        dueDate: new Date(data.dueDate),
        location: data.location || 'Farm',
        createdBy: currentUser?.id || 'admin',
        ...(data.status === 'completed' && !editingTask?.completedDate && {
          completedDate: new Date()
        })
      };
      
      if (editingTask) {
        await update(editingTask.id, taskData);
      } else {
        await add(taskData);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving task:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const toggleEmployeeAssignment = (employeeId: string) => {
    const current = selectedEmployees || [];
    const updated = current.includes(employeeId)
      ? current.filter(id => id !== employeeId)
      : [...current, employeeId];
    setValue('assignedTo', updated);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-blue-100 text-blue-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'urgent': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'in_progress': return <AlertTriangle className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'cancelled': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getPriorityGradient = (priority: string) => {
    switch (priority) {
      case 'low': return 'from-blue-500 to-indigo-600';
      case 'medium': return 'from-yellow-500 to-orange-600';
      case 'high': return 'from-orange-500 to-red-600';
      case 'urgent': return 'from-red-500 to-pink-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Task Management</h1>
          <p className="text-gray-600 text-lg">Loading tasks...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Task Management</h1>
          <p className="dashboard-subtitle text-xl">Assign and track farm operation tasks</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-sky-500 to-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Create Task</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            placeholder="Search tasks by title, description, or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-4 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="px-4 py-4 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
        >
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Tasks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTasks.map((task, index) => {
          const assignedEmployees = employees.filter(emp => task.assignedTo.includes(emp.id));
          const isOverdue = new Date() > task.dueDate && task.status !== 'completed';
          
          return (
            <div 
              key={task.id} 
              className={`bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300 ${
                isOverdue ? 'border-red-300 bg-red-50' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${getPriorityGradient(task.priority)} flex items-center justify-center shadow-lg`}>
                    <CheckSquare className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{task.title}</h3>
                    <p className="text-gray-500 text-sm line-clamp-2">{task.description}</p>
                  </div>
                </div>
                <div className="flex space-x-1 flex-shrink-0">
                  <button
                    onClick={() => openModal(task)}
                    className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${getPriorityColor(task.priority)}`}>
                    <span className="font-medium text-sm capitalize">{task.priority}</span>
                  </div>
                  <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${getStatusColor(task.status)}`}>
                    {getStatusIcon(task.status)}
                    <span className="font-medium text-sm capitalize">{task.status.replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <MapPin className="h-4 w-4 text-gray-600" />
                  <span className="text-gray-700">{task.location}</span>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50">
                  <Calendar className="h-4 w-4 text-gray-600" />
                  <span className={`text-sm ${isOverdue ? 'text-red-600 font-bold' : 'text-gray-700'}`}>
                    Due: {format(task.dueDate, 'MMM dd, yyyy')}
                    {isOverdue && ' (Overdue)'}
                  </span>
                </div>

                {assignedEmployees.length > 0 && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <div className="flex items-center space-x-2 mb-2">
                      <User className="h-4 w-4 text-gray-600" />
                      <span className="text-gray-700 font-medium text-sm">Assigned to:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {assignedEmployees.map(employee => (
                        <span key={employee.id} className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {employee.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}


                {task.notes && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-gray-600 text-sm">{task.notes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredTasks.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 flex items-center justify-center shadow-lg">
            <CheckSquare className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No tasks found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm || filterStatus || filterPriority ? 'Try adjusting your search or filters.' : 'Get started by creating your first task.'}
          </p>
          {!searchTerm && !filterStatus && !filterPriority && (
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-sky-500 to-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Create Your First Task</span>
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingTask ? 'Edit Task' : 'Create New Task'}
            </h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Task Title *
                  </label>
                  <input
                    {...register('title')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                    placeholder="Enter task title"
                  />
                  {errors.title && (
                    <p className="mt-2 text-red-600 text-sm">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Location
                  </label>
                  <input
                    {...register('location')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                    placeholder="Enter location (optional)"
                  />
                  {errors.location && (
                    <p className="mt-2 text-red-600 text-sm">{errors.location.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Priority *
                  </label>
                  <select
                    {...register('priority')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  {errors.priority && (
                    <p className="mt-2 text-red-600 text-sm">{errors.priority.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Status *
                  </label>
                  <select
                    {...register('status')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {errors.status && (
                    <p className="mt-2 text-red-600 text-sm">{errors.status.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Due Date *
                  </label>
                  <input
                    {...register('dueDate')}
                    type="date"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                  />
                  {errors.dueDate && (
                    <p className="mt-2 text-red-600 text-sm">{errors.dueDate.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Task Description *
                </label>
                <textarea
                  {...register('description')}
                  rows={4}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                  placeholder="Enter detailed task description"
                />
                {errors.description && (
                  <p className="mt-2 text-red-600 text-sm">{errors.description.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-3">
                  Assign Employees *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-48 overflow-y-auto border border-gray-200 rounded-xl p-4">
                  {employees.filter(emp => emp.isActive).map(employee => (
                    <label key={employee.id} className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-all duration-300">
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => toggleEmployeeAssignment(employee.id)}
                        className="rounded border-gray-300 text-sky-600 focus:ring-sky-500"
                      />
                      <div className="flex-1">
                        <p className="text-gray-900 font-medium">{employee.name}</p>
                        <p className="text-gray-500 text-sm">{employee.employeeId}</p>
                      </div>
                    </label>
                  ))}
                </div>
                {errors.assignedTo && (
                  <p className="mt-2 text-red-600 text-sm">{errors.assignedTo.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Notes
                </label>
                <textarea
                  {...register('notes')}
                  rows={3}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-300"
                  placeholder="Additional notes about the task..."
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
                  className="flex-1 bg-gradient-to-r from-sky-500 to-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingTask ? 'Update' : 'Create'} Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasksPage;