import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { Table, MenuItem, Order } from '../types.ts';
import { 
  Check, 
  ShoppingBag, 
  Plus, 
  Minus, 
  ChevronRight, 
  Sparkles, 
  Layers, 
  FileText, 
  CreditCard,
  CheckCircle2,
  Trash
} from 'lucide-react';

export const StaffPanel: React.FC = () => {
  const { getAuthHeader } = useAuth();
  const [tablesList, setTablesList] = useState<Table[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [loading, setLoading] = useState(true);

  // New order builder state
  const [cart, setCart] = useState<{ menuItemId: number; quantity: number; notes: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'starters' | 'mains' | 'desserts' | 'drinks'>('all');

  const loadStaffData = async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeader();
      
      // Fetch Tables
      const tablesRes = await fetch('/api/tables', { headers });
      if (tablesRes.ok) {
        const tablesData = await tablesRes.json();
        setTablesList(tablesData);
        
        // Keep selected table updated
        if (selectedTable) {
          const updatedSelected = tablesData.find((t: Table) => t.id === selectedTable.id);
          if (updatedSelected) {
            setSelectedTable(updatedSelected);
          }
        }
      }

      // Fetch Menu
      const menuRes = await fetch('/api/menu', { headers });
      if (menuRes.ok) {
        const menuData = await menuRes.json();
        setMenu(menuData);
      }

      // Fetch Orders to display details of occupied tables
      const ordersRes = await fetch('/api/orders', { headers });
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrdersList(ordersData);
      }
    } catch (error) {
      console.error('Error fetching staff data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaffData();
  }, []);

  // Filter menu items by selected category
  const filteredMenu = menu.filter(item => {
    if (selectedCategory === 'all') return item.inStock;
    return item.category === selectedCategory && item.inStock;
  });

  // Get active order for selected table
  const getActiveOrderForTable = () => {
    if (!selectedTable) return null;
    return ordersList.find(o => o.tableId === selectedTable.id && o.status !== 'paid') || null;
  };

  // Add item to cart
  const addToCart = (itemId: number) => {
    const existing = cart.find(i => i.menuItemId === itemId);
    if (existing) {
      setCart(cart.map(i => i.menuItemId === itemId ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { menuItemId: itemId, quantity: 1, notes: '' }]);
    }
  };

  // Update item quantity in cart
  const updateQuantity = (itemId: number, change: number) => {
    const existing = cart.find(i => i.menuItemId === itemId);
    if (!existing) return;

    const newQty = existing.quantity + change;
    if (newQty <= 0) {
      setCart(cart.filter(i => i.menuItemId !== itemId));
    } else {
      setCart(cart.map(i => i.menuItemId === itemId ? { ...i, quantity: newQty } : i));
    }
  };

  // Update kitchen notes for item in cart
  const updateNotes = (itemId: number, notes: string) => {
    setCart(cart.map(i => i.menuItemId === itemId ? { ...i, notes } : i));
  };

  // Calculate cart total amount
  const getCartTotal = () => {
    return cart.reduce((total, item) => {
      const menuItem = menu.find(m => m.id === item.menuItemId);
      return total + (menuItem ? menuItem.price * item.quantity : 0);
    }, 0);
  };

  // Clear current cart builder
  const clearCart = () => {
    setCart([]);
  };

  // Submit/Place order
  const handlePlaceOrder = async () => {
    if (!selectedTable || cart.length === 0) return;
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tableId: selectedTable.id,
          items: cart,
        }),
      });

      if (res.ok) {
        clearCart();
        await loadStaffData();
      }
    } catch (error) {
      console.error('Failed to place order:', error);
    }
  };

  // Transition Table/Order Statuses
  const handleUpdateOrderStatus = async (orderId: number, status: 'pending' | 'preparing' | 'ready' | 'served' | 'paid') => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        await loadStaffData();
      }
    } catch (error) {
      console.error('Failed to update order status:', error);
    }
  };

  // Clean / Clear table manually back to available
  const handleCleanTable = async (tableId: number) => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`/api/tables/${tableId}/status`, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'available' }),
      });

      if (res.ok) {
        await loadStaffData();
      }
    } catch (error) {
      console.error('Failed to clean table:', error);
    }
  };

  // Set table to billing state
  const handleSetBilling = async (tableId: number) => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`/api/tables/${tableId}/status`, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'billing' }),
      });

      if (res.ok) {
        await loadStaffData();
      }
    } catch (error) {
      console.error('Failed to update table to billing:', error);
    }
  };

  const getTableStatusColor = (status: Table['status']) => {
    switch (status) {
      case 'available': return 'bg-emerald-50 border-emerald-200 hover:border-emerald-300 text-emerald-800';
      case 'occupied': return 'bg-amber-50 border-amber-200 hover:border-amber-300 text-amber-800';
      case 'billing': return 'bg-blue-50 border-blue-200 hover:border-blue-300 text-blue-800';
      case 'needs_cleaning': return 'bg-gray-100 border-gray-200 hover:border-gray-300 text-gray-700';
    }
  };

  const activeOrder = getActiveOrderForTable();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="staff_panel">
      
      {/* 1. Floor Layout Grid (Left 2 Columns) */}
      <div className="lg:col-span-2 space-y-6">
        <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <h3 className="font-bold text-lg text-gray-900">Floor Map & Seating</h3>
            <p className="text-xs text-gray-400">Select a dining table to log orders, check out, or clean.</p>
          </div>
          <button onClick={loadStaffData} className="text-xs bg-gray-50 hover:bg-gray-100 border border-gray-100 px-3 py-1.5 rounded-xl font-semibold text-gray-600 cursor-pointer">
            Refresh Map
          </button>
        </div>

        {loading && tablesList.length === 0 ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {tablesList.map((table) => {
              const isSelected = selectedTable?.id === table.id;
              const tOrder = ordersList.find(o => o.tableId === table.id && o.status !== 'paid');
              
              return (
                <button
                  key={table.id}
                  onClick={() => { setSelectedTable(table); clearCart(); }}
                  className={`p-6 rounded-2xl border-2 text-left flex flex-col justify-between h-40 transition-all cursor-pointer relative shadow-sm ${getTableStatusColor(table.status)} ${
                    isSelected ? 'ring-4 ring-emerald-500/20 border-emerald-400' : ''
                  }`}
                >
                  <div className="flex justify-between items-start w-full">
                    <span className="font-bold text-lg">Table {table.number}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/80 px-2 py-0.5 rounded-full">
                      {table.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs opacity-80">{table.capacity} Seats Available</p>
                    {tOrder && (
                      <p className="text-xs font-bold truncate flex items-center space-x-1">
                        <span>• Order #{tOrder.id}</span>
                        <span className="text-[9px] uppercase px-1.5 py-0.2 bg-black/5 rounded font-semibold text-gray-700">
                          {tOrder.status}
                        </span>
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Interactive Table Control (Right Column) */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between h-[calc(100vh-12rem)] min-h-[500px]">
        {selectedTable ? (
          <div className="flex flex-col h-full justify-between space-y-4" id="table_actions">
            
            {/* Table Header Details */}
            <div className="border-b border-gray-100 pb-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-xl text-gray-900">Table {selectedTable.number} Details</h3>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold uppercase">
                  {selectedTable.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">Capacity: {selectedTable.capacity} pax</p>
            </div>

            {/* Content Body depending on state */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              
              {/* Case A: NEEDS CLEANING */}
              {selectedTable.status === 'needs_cleaning' && (
                <div className="text-center py-10 space-y-4 flex flex-col items-center">
                  <div className="w-16 h-16 bg-gray-50 border border-gray-100 flex items-center justify-center rounded-full text-gray-500">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">Needs Cleaning & Clearing</h4>
                    <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">This table has just concluded dining. Please clear the plates and sanitize.</p>
                  </div>
                  <button
                    onClick={() => handleCleanTable(selectedTable.id)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all cursor-pointer shadow-sm w-full"
                  >
                    Mark as Clean & Available
                  </button>
                </div>
              )}

              {/* Case B: AVAILABLE (Show order builder) */}
              {selectedTable.status === 'available' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-gray-800 flex items-center space-x-2">
                    <ShoppingBag className="h-4 w-4 text-emerald-600" />
                    <span>Build New Table Order</span>
                  </h4>

                  {/* Cart Contents */}
                  {cart.length > 0 ? (
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {cart.map((cartItem) => {
                        const mItem = menu.find(m => m.id === cartItem.menuItemId);
                        if (!mItem) return null;
                        
                        return (
                          <div key={cartItem.menuItemId} className="p-3 bg-gray-50 rounded-xl space-y-2 border border-gray-100">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="text-xs font-bold text-gray-900">{mItem.name}</p>
                                <p className="text-[10px] text-gray-400">${(mItem.price / 100).toFixed(2)} each</p>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button onClick={() => updateQuantity(cartItem.menuItemId, -1)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="text-xs font-bold">{cartItem.quantity}</span>
                                <button onClick={() => updateQuantity(cartItem.menuItemId, 1)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              placeholder="Add special requests, notes..."
                              value={cartItem.notes}
                              onChange={(e) => updateNotes(cartItem.menuItemId, e.target.value)}
                              className="w-full bg-white border border-gray-100 rounded-lg px-2.5 py-1 text-[10px]"
                            />
                          </div>
                        );
                      })}
                      <div className="flex justify-between items-center border-t border-dashed border-gray-200 pt-3 text-sm font-bold text-gray-900">
                        <span>Total order total:</span>
                        <span>${(getCartTotal() / 100).toFixed(2)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-gray-50 border border-dashed border-gray-200 rounded-2xl">
                      <p className="text-xs text-gray-400">Cart is empty. Select catalog items below to construct order.</p>
                    </div>
                  )}

                  {/* Menu Catalog Selections */}
                  <div className="space-y-3">
                    {/* Category tabs */}
                    <div className="flex space-x-1.5 overflow-x-auto pb-1">
                      {['all', 'starters', 'mains', 'desserts', 'drinks'].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat as any)}
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg border cursor-pointer transition-all ${
                            selectedCategory === cat
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-gray-50 text-gray-500 border-gray-100 hover:bg-gray-100'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Catalog item list */}
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {filteredMenu.map((item) => (
                        <div key={item.id} className="flex justify-between items-center p-2.5 hover:bg-gray-50 rounded-xl border border-gray-100 transition-all">
                          <div>
                            <p className="text-xs font-bold text-gray-800">{item.name}</p>
                            <p className="text-[10px] text-gray-400">${(item.price / 100).toFixed(2)}</p>
                          </div>
                          <button
                            onClick={() => addToCart(item.id)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-1.5 rounded-lg transition-all cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action row */}
                  {cart.length > 0 && (
                    <button
                      onClick={handlePlaceOrder}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm transition-all cursor-pointer flex justify-center items-center space-x-2"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>Submit order to Kitchen</span>
                    </button>
                  )}
                </div>
              )}

              {/* Case C: OCCUPIED or BILLING (Show current order details & Billing receipt) */}
              {(selectedTable.status === 'occupied' || selectedTable.status === 'billing') && activeOrder && (
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
                    <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                      <span className="text-xs font-bold text-gray-800">Active Order #{activeOrder.id}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {activeOrder.status}
                      </span>
                    </div>

                    <div className="space-y-2.5 max-h-56 overflow-y-auto">
                      {activeOrder.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-xs">
                          <div className="max-w-[70%]">
                            <p className="font-semibold text-gray-900">{item.name} <span className="text-gray-400">x{item.quantity}</span></p>
                            {item.notes && <p className="text-[10px] text-amber-600 italic">Notes: {item.notes}</p>}
                          </div>
                          <span className="font-medium text-gray-700">${((item.price * item.quantity) / 100).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-dashed border-gray-200 pt-2 space-y-1 text-xs">
                      <div className="flex justify-between text-gray-400">
                        <span>Subtotal</span>
                        <span>${(activeOrder.totalAmount / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-gray-400">
                        <span>VAT (10%)</span>
                        <span>${((activeOrder.totalAmount * 0.1) / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-sm text-gray-900 pt-1 border-t border-gray-100">
                        <span>Total Due</span>
                        <span>${((activeOrder.totalAmount * 1.1) / 100).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Billing Receipt Viewer */}
                  {selectedTable.status === 'billing' && (
                    <div className="p-4 bg-yellow-50/50 border border-yellow-100 rounded-xl space-y-2">
                      <h5 className="text-xs font-bold text-yellow-800 flex items-center space-x-1.5">
                        <FileText className="h-4 w-4" />
                        <span>Print Preview / Invoice</span>
                      </h5>
                      <p className="text-[11px] text-yellow-700">The customer has requested the bill. Print the receipt below or collect payment.</p>
                      <button
                        onClick={() => window.print()}
                        className="w-full bg-white hover:bg-gray-100 border border-yellow-200 text-yellow-800 font-semibold py-2 rounded-xl text-xs flex justify-center items-center space-x-1"
                      >
                        <span>Print Bill Receipt</span>
                      </button>
                    </div>
                  )}

                  {/* Actions depending on exact status */}
                  {selectedTable.status === 'occupied' ? (
                    <button
                      onClick={() => handleSetBilling(selectedTable.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-sm transition-all cursor-pointer shadow-sm flex justify-center items-center space-x-2"
                    >
                      <FileText className="h-4 w-4" />
                      <span>Generate Customer Bill</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateOrderStatus(activeOrder.id, 'paid')}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm transition-all cursor-pointer shadow-sm flex justify-center items-center space-x-2"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Simulate Payment & Clean</span>
                    </button>
                  )}
                </div>
              )}

            </div>

            {/* Back to layout trigger */}
            <div className="border-t border-gray-100 pt-4">
              <button
                onClick={() => setSelectedTable(null)}
                className="w-full bg-gray-50 hover:bg-gray-100 text-gray-600 font-semibold py-2 rounded-xl text-xs cursor-pointer"
              >
                Close Details
              </button>
            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-20 space-y-4 my-auto">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 flex items-center justify-center rounded-full">
              <Sparkles className="h-8 w-8" />
            </div>
            <div>
              <h4 className="font-bold text-gray-800">Select a Table</h4>
              <p className="text-xs text-gray-400 mt-1 max-w-xs">Click on any dining table in the floor map to manage orders, print invoices, or process customer checkout.</p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
