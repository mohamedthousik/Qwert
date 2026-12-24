import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { MenuItem, Table, DashboardStats } from '../types.ts';
import { Plus, Trash2, Edit2, Check, X, Sliders, DollarSign, Users, AlertCircle, RefreshCw } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';

export const AdminPanel: React.FC = () => {
  const { getAuthHeader } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [tablesList, setTablesList] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Menu Item form state
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemPrice, setItemPrice] = useState(''); // in dollars
  const [itemCategory, setItemCategory] = useState<'starters' | 'mains' | 'desserts' | 'drinks'>('mains');
  const [itemImage, setItemImage] = useState('');
  const [itemInStock, setItemInStock] = useState(true);

  // Table form state
  const [tableNumber, setTableNumber] = useState('');
  const [tableCapacity, setTableCapacity] = useState('4');
  const [tableMessage, setTableMessage] = useState('');

  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'tables'>('dashboard');

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeader();
      
      // Fetch Stats
      const statsRes = await fetch('/api/stats', { headers });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      // Fetch Menu
      const menuRes = await fetch('/api/menu', { headers });
      if (menuRes.ok) {
        const menuData = await menuRes.json();
        setMenu(menuData);
      }

      // Fetch Tables
      const tablesRes = await fetch('/api/tables', { headers });
      if (tablesRes.ok) {
        const tablesData = await tablesRes.json();
        setTablesList(tablesData);
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [activeTab]);

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName || !itemPrice) return;

    try {
      const headers = await getAuthHeader();
      const priceInCents = Math.round(parseFloat(itemPrice) * 100);
      
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: itemName,
          description: itemDescription,
          price: priceInCents,
          category: itemCategory,
          image: itemImage || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
          inStock: itemInStock,
        }),
      });

      if (res.ok) {
        setIsAddingItem(false);
        resetMenuForm();
        fetchAdminData();
      }
    } catch (error) {
      console.error('Failed to add menu item:', error);
    }
  };

  const handleUpdateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !itemName || !itemPrice) return;

    try {
      const headers = await getAuthHeader();
      const priceInCents = Math.round(parseFloat(itemPrice) * 100);

      const res = await fetch(`/api/menu/${editingItem.id}`, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: itemName,
          description: itemDescription,
          price: priceInCents,
          category: itemCategory,
          image: itemImage,
          inStock: itemInStock,
        }),
      });

      if (res.ok) {
        setEditingItem(null);
        resetMenuForm();
        fetchAdminData();
      }
    } catch (error) {
      console.error('Failed to update menu item:', error);
    }
  };

  const handleDeleteMenuItem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`/api/menu/${id}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        fetchAdminData();
      } else {
        alert('Could not delete menu item. It might be linked to active orders.');
      }
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber) return;

    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          number: parseInt(tableNumber),
          capacity: parseInt(tableCapacity),
        }),
      });

      if (res.ok) {
        setTableNumber('');
        setTableMessage('Table added successfully!');
        setTimeout(() => setTableMessage(''), 3000);
        fetchAdminData();
      } else {
        const err = await res.json();
        setTableMessage(err.error || 'Failed to add table.');
      }
    } catch (error) {
      setTableMessage('Error creating table.');
    }
  };

  const startEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemDescription(item.description || '');
    setItemPrice((item.price / 100).toString());
    setItemCategory(item.category);
    setItemImage(item.image || '');
    setItemInStock(item.inStock);
    setIsAddingItem(false);
  };

  const resetMenuForm = () => {
    setItemName('');
    setItemDescription('');
    setItemPrice('');
    setItemCategory('mains');
    setItemImage('');
    setItemInStock(true);
  };

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="space-y-6" id="admin_panel">
      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`py-4 px-6 font-medium text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'dashboard'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          id="tab_dashboard"
        >
          Overview Dashboard
        </button>
        <button
          onClick={() => setActiveTab('menu')}
          className={`py-4 px-6 font-medium text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'menu'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          id="tab_menu"
        >
          Menu Management
        </button>
        <button
          onClick={() => setActiveTab('tables')}
          className={`py-4 px-6 font-medium text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'tables'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          id="tab_tables"
        >
          Add dining tables
        </button>
      </div>

      {loading && !stats ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <>
          {/* OVERVIEW DASHBOARD TAB */}
          {activeTab === 'dashboard' && stats && (
            <div className="space-y-6" id="overview_tab">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center space-x-4">
                  <div className="bg-emerald-50 p-4 rounded-xl text-emerald-600">
                    <DollarSign className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900">${stats.totalRevenue}</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center space-x-4">
                  <div className="bg-blue-50 p-4 rounded-xl text-blue-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Active Occupancy</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.occupancyRate}%</p>
                    <p className="text-xs text-gray-400 mt-1">{stats.occupiedTables} of {stats.totalTables} Tables Occupied</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center space-x-4">
                  <div className="bg-yellow-50 p-4 rounded-xl text-yellow-600">
                    <Sliders className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Dishes</p>
                    <p className="text-2xl font-bold text-gray-900">{menu.length}</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center space-x-4">
                  <div className="bg-red-50 p-4 rounded-xl text-red-600">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Low Stock / Out</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {menu.filter(item => !item.inStock).length} Items
                    </p>
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Sales Chart */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-semibold text-gray-800">Sales Trend (Last 7 Days)</h3>
                    <button onClick={fetchAdminData} className="p-1 hover:bg-gray-100 rounded text-gray-500">
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats.dailyRevenueData}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                        <Tooltip formatter={(value) => [`$${value}`, 'Revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Category Pie Chart */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
                  <h3 className="font-semibold text-gray-800 mb-4">Revenue by Category</h3>
                  <div className="h-56 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {stats.categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`$${value}`, 'Sales']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs mt-4">
                    {stats.categoryData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center space-x-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                        <span className="text-gray-500 font-medium">{entry.name}: <span className="text-gray-900">${entry.value}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Popular Items & Low Inventory */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Popular Dishes */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <h3 className="font-semibold text-gray-800 mb-4">Top 5 Best Selling Dishes</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-500">
                      <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
                        <tr>
                          <th className="px-4 py-3">Dish Name</th>
                          <th className="px-4 py-3 text-right">Orders Placed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.popularItems.map((item, idx) => (
                          <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">{item.name}</td>
                            <td className="px-4 py-3 text-right font-semibold text-gray-700">{item.orders} times</td>
                          </tr>
                        ))}
                        {stats.popularItems.length === 0 && (
                          <tr>
                            <td colSpan={2} className="px-4 py-4 text-center text-gray-400">No data available yet</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <h3 className="font-semibold text-gray-800 mb-4">Out of Stock & Alerts</h3>
                  <div className="space-y-4">
                    {menu.filter(item => !item.inStock).map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 text-red-700 rounded-xl">
                        <div className="flex items-center space-x-3">
                          <AlertCircle className="h-5 w-5" />
                          <div>
                            <p className="font-semibold text-sm">{item.name}</p>
                            <p className="text-xs text-red-500">{item.category}</p>
                          </div>
                        </div>
                        <span className="text-xs font-bold uppercase bg-red-100 px-2 py-1 rounded">Out of Stock</span>
                      </div>
                    ))}
                    {menu.filter(item => !item.inStock).length === 0 && (
                      <div className="text-center py-8 text-gray-400 flex flex-col items-center justify-center space-y-2">
                        <Check className="h-8 w-8 text-emerald-500 bg-emerald-50 p-1 rounded-full" />
                        <p className="text-sm font-medium">All menu items are fully in stock!</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MENU MANAGEMENT TAB */}
          {activeTab === 'menu' && (
            <div className="space-y-6" id="menu_tab">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-xl text-gray-800">Restaurant Menu Catalog</h3>
                {!isAddingItem && !editingItem && (
                  <button
                    onClick={() => { resetMenuForm(); setIsAddingItem(true); }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center space-x-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Dish</span>
                  </button>
                )}
              </div>

              {/* Form container for adding/editing */}
              {(isAddingItem || editingItem) && (
                <form 
                  onSubmit={editingItem ? handleUpdateMenuItem : handleAddMenuItem}
                  className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-4 shadow-inner"
                  id="menu_item_form"
                >
                  <h4 className="font-bold text-gray-800">
                    {editingItem ? `Edit Dish: ${editingItem.name}` : 'Add New Menu Item'}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Dish Name</label>
                      <input
                        type="text"
                        required
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        placeholder="e.g., Spicy Ribs"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Price (USD)</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={itemPrice}
                        onChange={(e) => setItemPrice(e.target.value)}
                        placeholder="e.g., 14.99"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Category</label>
                      <select
                        value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value as any)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                      >
                        <option value="starters">Starters</option>
                        <option value="mains">Mains</option>
                        <option value="desserts">Desserts</option>
                        <option value="drinks">Drinks</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Description</label>
                      <textarea
                        value={itemDescription}
                        onChange={(e) => setItemDescription(e.target.value)}
                        placeholder="Enter description, ingredients, allergy advice..."
                        rows={2}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Image URL (Optional)</label>
                      <input
                        type="text"
                        value={itemImage}
                        onChange={(e) => setItemImage(e.target.value)}
                        placeholder="https://..."
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2 text-sm font-medium text-gray-700">
                      <input
                        type="checkbox"
                        checked={itemInStock}
                        onChange={(e) => setItemInStock(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span>Item is In Stock & Available</span>
                    </label>
                  </div>

                  <div className="flex justify-end space-x-3 pt-2">
                    <button
                      type="button"
                      onClick={() => { setIsAddingItem(false); setEditingItem(null); resetMenuForm(); }}
                      className="bg-white hover:bg-gray-100 border border-gray-200 px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                    >
                      {editingItem ? 'Save Changes' : 'Create Item'}
                    </button>
                  </div>
                </form>
              )}

              {/* Menu Items Table */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-500">
                    <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
                      <tr>
                        <th className="px-6 py-4">Dish</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4">Price</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {menu.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 flex items-center space-x-4">
                            {item.image && (
                              <img src={item.image} alt={item.name} referrerPolicy="no-referrer" className="w-12 h-12 object-cover rounded-xl" />
                            )}
                            <div>
                              <p className="font-bold text-gray-900">{item.name}</p>
                              {item.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{item.description}</p>}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-600 uppercase">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-semibold text-gray-900">${(item.price / 100).toFixed(2)}</td>
                          <td className="px-6 py-4">
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                              item.inStock 
                                ? 'bg-emerald-50 text-emerald-700' 
                                : 'bg-red-50 text-red-700'
                            }`}>
                              {item.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => startEditItem(item)}
                              className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-all cursor-pointer inline-flex items-center"
                              title="Edit item"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteMenuItem(item.id)}
                              className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-all cursor-pointer inline-flex items-center"
                              title="Delete item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TABLES CONFIG TAB */}
          {activeTab === 'tables' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="tables_tab">
              {/* Form column */}
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
                <form onSubmit={handleAddTable} className="space-y-4">
                  <h3 className="font-bold text-lg text-gray-800 mb-2">Create Physical Table</h3>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Table Number</label>
                    <input
                      type="number"
                      required
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="e.g., 7"
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Capacity (Seats)</label>
                    <select
                      value={tableCapacity}
                      onChange={(e) => setTableCapacity(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
                    >
                      <option value="2">2 Seats</option>
                      <option value="4">4 Seats</option>
                      <option value="6">6 Seats</option>
                      <option value="8">8 Seats</option>
                      <option value="12">12 Seats (VIP)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-all cursor-pointer"
                  >
                    Add to Floor Map
                  </button>
                  
                  {tableMessage && (
                    <p className={`text-xs text-center font-semibold p-2.5 rounded-xl ${
                      tableMessage.includes('success') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {tableMessage}
                    </p>
                  )}
                </form>
              </div>

              {/* Layout view column */}
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm lg:col-span-2">
                <h3 className="font-bold text-lg text-gray-800 mb-4">Current Floor Map Configuration</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {tablesList.map((table) => (
                    <div 
                      key={table.id}
                      className="p-4 rounded-xl border border-gray-100 flex flex-col items-center justify-center space-y-2 text-center shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
                        T{table.number}
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Capacity: <span className="font-bold text-gray-700">{table.capacity} pax</span></p>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mt-1 block">
                          {table.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
