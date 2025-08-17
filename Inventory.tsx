import React, { useState } from 'react';
import { Plus, Edit, Trash2, Search, Package2, AlertTriangle, TrendingUp, TrendingDown, Building, Phone } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { InventoryItem, StockMovement } from '../types';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { format } from 'date-fns';
import LoadingSkeleton from '../components/LoadingSkeleton';

const inventorySchema = yup.object({
  name: yup.string().required('Item name is required'),
  category: yup.string().required('Category is required'),
  currentStock: yup.number().min(0, 'Stock must be 0 or positive').required('Current stock is required'),
  unit: yup.string().required('Unit is required'),
  minStockLevel: yup.number().min(0, 'Minimum stock must be 0 or positive').required('Minimum stock level is required'),
  pricePerUnit: yup.number().min(0, 'Price must be 0 or positive').required('Price per unit is required'),
  supplierName: yup.string(),
  supplierContact: yup.string(),
});

const movementSchema = yup.object({
  inventoryItemId: yup.string().required('Item is required'),
  type: yup.string().oneOf(['in', 'out']).required('Movement type is required'),
  quantity: yup.number().positive('Quantity must be positive').required('Quantity is required'),
  reason: yup.string().required('Reason is required'),
  reference: yup.string(),
});

type InventoryFormData = yup.InferType<typeof inventorySchema>;
type MovementFormData = yup.InferType<typeof movementSchema>;

const InventoryPage: React.FC = () => {
  const { data: inventory, loading, add, update, remove } = useFirestore<InventoryItem>('inventory');
  const { data: movements, add: addMovement } = useFirestore<StockMovement>('stock_movements');
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const {
    register: registerInventory,
    handleSubmit: handleInventorySubmit,
    formState: { errors: inventoryErrors },
    reset: resetInventory,
    setValue: setInventoryValue
  } = useForm<InventoryFormData>({
    resolver: yupResolver(inventorySchema),
  });

  const {
    register: registerMovement,
    handleSubmit: handleMovementSubmit,
    formState: { errors: movementErrors },
    reset: resetMovement,
    watch: watchMovement
  } = useForm<MovementFormData>({
    resolver: yupResolver(movementSchema),
  });

  const categories = ['Seeds', 'Fertilizers', 'Pesticides', 'Tools', 'Equipment', 'Packaging', 'Other'];

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const lowStockItems = inventory.filter(item => item.currentStock <= item.minStockLevel);

  const openInventoryModal = (item?: InventoryItem) => {
    if (item) {
      setEditingItem(item);
      setInventoryValue('name', item.name);
      setInventoryValue('category', item.category);
      setInventoryValue('currentStock', item.currentStock);
      setInventoryValue('unit', item.unit);
      setInventoryValue('minStockLevel', item.minStockLevel);
      setInventoryValue('pricePerUnit', item.pricePerUnit);
      setInventoryValue('supplierName', item.supplierInfo?.name || '');
      setInventoryValue('supplierContact', item.supplierInfo?.contact || '');
    } else {
      setEditingItem(null);
      resetInventory();
    }
    setIsInventoryModalOpen(true);
  };

  const closeInventoryModal = () => {
    setIsInventoryModalOpen(false);
    setEditingItem(null);
    resetInventory();
  };

  const openMovementModal = () => {
    resetMovement();
    setIsMovementModalOpen(true);
  };

  const closeMovementModal = () => {
    setIsMovementModalOpen(false);
    resetMovement();
  };

  const onInventorySubmit = async (data: InventoryFormData) => {
    try {
      const itemData = {
        name: data.name,
        category: data.category,
        currentStock: data.currentStock,
        unit: data.unit,
        minStockLevel: data.minStockLevel,
        pricePerUnit: data.pricePerUnit,
        ...(data.supplierName && data.supplierContact && {
          supplierInfo: {
            name: data.supplierName,
            contact: data.supplierContact,
          }
        }),
        lastRestocked: editingItem?.lastRestocked || new Date(),
      };
      
      if (editingItem) {
        await update(editingItem.id, itemData);
      } else {
        await add(itemData);
      }
      closeInventoryModal();
    } catch (error) {
      console.error('Error saving inventory item:', error);
    }
  };

  const onMovementSubmit = async (data: MovementFormData) => {
    try {
      const item = inventory.find(i => i.id === data.inventoryItemId);
      if (!item) return;

      // Create movement record
      const movementData = {
        ...data,
        date: new Date(),
      };
      await addMovement(movementData);

      // Update inventory stock
      const newStock = data.type === 'in' 
        ? item.currentStock + data.quantity
        : item.currentStock - data.quantity;

      if (newStock < 0) {
        alert('Insufficient stock for this operation');
        return;
      }

      const updateData = {
        currentStock: newStock,
        ...(data.type === 'in' && { lastRestocked: new Date() })
      };

      await update(data.inventoryItemId, updateData);
      closeMovementModal();
    } catch (error) {
      console.error('Error recording stock movement:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this inventory item?')) {
      try {
        await remove(id);
      } catch (error) {
        console.error('Error deleting inventory item:', error);
      }
    }
  };

  const getStockStatus = (item: InventoryItem) => {
    if (item.currentStock <= item.minStockLevel) {
      return { status: 'low', color: 'bg-red-100 text-red-800', icon: AlertTriangle };
    } else {
      return { status: 'normal', color: 'bg-green-100 text-green-800', icon: TrendingUp };
    }
  };

  const getCategoryGradient = (category: string) => {
    const gradients = {
      'Seeds': 'from-green-500 to-emerald-600',
      'Fertilizers': 'from-yellow-500 to-orange-600',
      'Pesticides': 'from-red-500 to-pink-600',
      'Tools': 'from-blue-500 to-indigo-600',
      'Equipment': 'from-purple-500 to-pink-600',
      'Packaging': 'from-cyan-500 to-blue-600',
      'Other': 'from-gray-500 to-gray-600'
    };
    return gradients[category as keyof typeof gradients] || 'from-gray-500 to-gray-600';
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Inventory Management</h1>
          <p className="text-gray-600 text-lg">Loading inventory data...</p>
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
          <h1 className="text-5xl font-black dashboard-title mb-4">Inventory Management</h1>
          <p className="dashboard-subtitle text-xl">Track stock levels and manage inventory</p>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={openMovementModal}
            className="bg-gradient-to-r from-purple-500 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
          >
            <TrendingUp className="h-5 w-5" />
            <span>Stock Movement</span>
          </button>
          <button
            onClick={() => openInventoryModal()}
            className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <div className="flex items-center space-x-3 mb-4">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <h3 className="text-lg font-bold text-red-800">Low Stock Alert</h3>
          </div>
          <p className="text-red-700 mb-4">
            {lowStockItems.length} item(s) are running low on stock and need restocking.
          </p>
          <div className="flex flex-wrap gap-2">
            {lowStockItems.map(item => (
              <span key={item.id} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                {item.name} ({item.currentStock} {item.unit})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            placeholder="Search inventory items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-4 w-full bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-4 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
        >
          <option value="">All Categories</option>
          {categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      {/* Inventory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredInventory.map((item, index) => {
          const stockStatus = getStockStatus(item);
          
          return (
            <div 
              key={item.id} 
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 flex-1">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${getCategoryGradient(item.category)} flex items-center justify-center shadow-lg`}>
                    <Package2 className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{item.name}</h3>
                    <p className="text-gray-500 text-sm">{item.category}</p>
                  </div>
                </div>
                <div className="flex space-x-1 flex-shrink-0">
                  <button
                    onClick={() => openInventoryModal(item)}
                    className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-teal-50">
                  <div className="flex items-center space-x-2">
                    <Package2 className="h-4 w-4 text-teal-600" />
                    <span className="text-teal-700 font-medium">Current Stock</span>
                  </div>
                  <span className="text-lg font-bold text-teal-700">
                    {item.currentStock} {item.unit}
                  </span>
                </div>
                
                <div className={`flex items-center justify-between p-3 rounded-lg ${stockStatus.color}`}>
                  <div className="flex items-center space-x-2">
                    <stockStatus.icon className="h-4 w-4" />
                    <span className="font-medium">Status</span>
                  </div>
                  <span className="font-bold capitalize">{stockStatus.status} Stock</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-gray-600">Min Level</p>
                    <p className="font-bold text-gray-900">{item.minStockLevel} {item.unit}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50">
                    <p className="text-gray-600">Price/Unit</p>
                    <p className="font-bold text-gray-900">₹{item.pricePerUnit.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {item.supplierInfo && (
                  <div className="p-3 rounded-lg bg-gray-50">
                    <div className="flex items-center space-x-2 mb-1">
                      <Building className="h-4 w-4 text-gray-600" />
                      <span className="text-gray-700 font-medium text-sm">{item.supplierInfo.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-600" />
                      <span className="text-gray-600 text-sm">{item.supplierInfo.contact}</span>
                    </div>
                  </div>
                )}

                {item.lastRestocked && (
                  <div className="text-center text-gray-500 text-xs">
                    Last restocked: {format(item.lastRestocked, 'MMM dd, yyyy')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredInventory.length === 0 && (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-r from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg">
            <Package2 className="h-12 w-12 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">No inventory items found</h3>
          <p className="text-gray-600 mb-8">
            {searchTerm || filterCategory ? 'Try adjusting your search or filter.' : 'Get started by adding your first inventory item.'}
          </p>
          {!searchTerm && !filterCategory && (
            <button
              onClick={() => openInventoryModal()}
              className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 flex items-center space-x-2 mx-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Add Your First Item</span>
            </button>
          )}
        </div>
      )}

      {/* Inventory Item Modal */}
      {isInventoryModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingItem ? 'Edit Inventory Item' : 'Add New Inventory Item'}
            </h2>
            
            <form onSubmit={handleInventorySubmit(onInventorySubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Item Name *
                  </label>
                  <input
                    {...registerInventory('name')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter item name"
                  />
                  {inventoryErrors.name && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Category *
                  </label>
                  <select
                    {...registerInventory('category')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                  >
                    <option value="">Select category</option>
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  {inventoryErrors.category && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Current Stock *
                  </label>
                  <input
                    {...registerInventory('currentStock')}
                    type="number"
                    step="0.01"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter current stock"
                  />
                  {inventoryErrors.currentStock && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.currentStock.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Unit *
                  </label>
                  <select
                    {...registerInventory('unit')}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                  >
                    <option value="">Select unit</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="g">Gram (g)</option>
                    <option value="liter">Liter</option>
                    <option value="piece">Piece</option>
                    <option value="bag">Bag</option>
                    <option value="bottle">Bottle</option>
                    <option value="packet">Packet</option>
                  </select>
                  {inventoryErrors.unit && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.unit.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Minimum Stock Level *
                  </label>
                  <input
                    {...registerInventory('minStockLevel')}
                    type="number"
                    step="0.01"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter minimum stock level"
                  />
                  {inventoryErrors.minStockLevel && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.minStockLevel.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Price per Unit (₹) *
                  </label>
                  <input
                    {...registerInventory('pricePerUnit')}
                    type="number"
                    step="0.01"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter price per unit"
                  />
                  {inventoryErrors.pricePerUnit && (
                    <p className="mt-2 text-red-600 text-sm">{inventoryErrors.pricePerUnit.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Supplier Name
                  </label>
                  <input
                    {...registerInventory('supplierName')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter supplier name"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Supplier Contact
                  </label>
                  <input
                    {...registerInventory('supplierContact')}
                    type="text"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all duration-300"
                    placeholder="Enter supplier contact"
                  />
                </div>
              </div>

              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={closeInventoryModal}
                  className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  {editingItem ? 'Update' : 'Add'} Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Movement Modal */}
      {isMovementModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Record Stock Movement</h2>
            
            <form onSubmit={handleMovementSubmit(onMovementSubmit)} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Inventory Item *
                </label>
                <select
                  {...registerMovement('inventoryItemId')}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                >
                  <option value="">Select item</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Current: {item.currentStock} {item.unit})
                    </option>
                  ))}
                </select>
                {movementErrors.inventoryItemId && (
                  <p className="mt-2 text-red-600 text-sm">{movementErrors.inventoryItemId.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Movement Type *
                </label>
                <select
                  {...registerMovement('type')}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                >
                  <option value="">Select type</option>
                  <option value="in">Stock In (Add)</option>
                  <option value="out">Stock Out (Remove)</option>
                </select>
                {movementErrors.type && (
                  <p className="mt-2 text-red-600 text-sm">{movementErrors.type.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Quantity *
                </label>
                <input
                  {...registerMovement('quantity')}
                  type="number"
                  step="0.01"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                  placeholder="Enter quantity"
                />
                {movementErrors.quantity && (
                  <p className="mt-2 text-red-600 text-sm">{movementErrors.quantity.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Reason *
                </label>
                <select
                  {...registerMovement('reason')}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                >
                  <option value="">Select reason</option>
                  <option value="Purchase">Purchase</option>
                  <option value="Usage">Usage</option>
                  <option value="Damage">Damage</option>
                  <option value="Expired">Expired</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Adjustment">Adjustment</option>
                  <option value="Return">Return</option>
                </select>
                {movementErrors.reason && (
                  <p className="mt-2 text-red-600 text-sm">{movementErrors.reason.message}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Reference
                </label>
                <input
                  {...registerMovement('reference')}
                  type="text"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                  placeholder="Invoice number, batch number, etc."
                />
              </div>

              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={closeMovementModal}
                  className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  Record Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;