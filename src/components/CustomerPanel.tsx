import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { MenuItem, Table } from '../types.ts';
import { ShoppingBag, Plus, Minus, Send, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';

export const CustomerPanel: React.FC = () => {
  const { getAuthHeader } = useAuth();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [tablesList, setTablesList] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'all' | 'starters' | 'mains' | 'desserts' | 'drinks'>('all');

  // Customer order state
  const [cart, setCart] = useState<{ menuItemId: number; quantity: number }[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [orderCompleteMessage, setOrderCompleteMessage] = useState<string | null>(null);

  const loadCustomerData = async () => {
    try {
      const headers = await getAuthHeader();
      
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
        // Show only available tables for client selection
        setTablesList(tablesData.filter((t: Table) => t.status === 'available'));
      }
    } catch (error) {
      console.error('Error loading customer catalog:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerData();
  }, []);

  const addToCart = (id: number) => {
    const existing = cart.find(item => item.menuItemId === id);
    if (existing) {
      setCart(cart.map(item => item.menuItemId === id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { menuItemId: id, quantity: 1 }]);
    }
  };

  const removeFromCart = (id: number) => {
    const existing = cart.find(item => item.menuItemId === id);
    if (!existing) return;
    if (existing.quantity === 1) {
      setCart(cart.filter(item => item.menuItemId !== id));
    } else {
      setCart(cart.map(item => item.menuItemId === id ? { ...item, quantity: item.quantity - 1 } : item));
    }
  };

  const getCartQuantity = (id: number) => {
    return cart.find(item => item.menuItemId === id)?.quantity || 0;
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => {
      const dish = menu.find(d => d.id === item.menuItemId);
      return sum + (dish ? dish.price * item.quantity : 0);
    }, 0);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !selectedTableId) return;

    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tableId: parseInt(selectedTableId),
          items: cart,
        }),
      });

      if (res.ok) {
        setCart([]);
        setSelectedTableId('');
        setOrderCompleteMessage('Order submitted successfully! The kitchen has started preparing your meal.');
        setTimeout(() => setOrderCompleteMessage(null), 8000);
        await loadCustomerData();
      }
    } catch (error) {
      console.error('Error submitting customer order:', error);
    }
  };

  const categories = ['all', 'starters', 'mains', 'desserts', 'drinks'];

  const filteredMenu = menu.filter(item => {
    if (!item.inStock) return false;
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="customer_panel">
      
      {/* 1. Menu Grid Column (Left 2 Columns) */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Visual Welcome Hero */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 rounded-2xl shadow-sm flex justify-between items-center relative overflow-hidden">
          <div className="space-y-2 z-10">
            <span className="bg-white/10 text-white text-xs font-bold px-2.5 py-1 rounded-full uppercase">Contactless Ordering</span>
            <h3 className="font-bold text-2xl">Bistroflow Digital Menu</h3>
            <p className="text-sm text-emerald-50">Select your dishes, specify your table number, and enjoy smart dining.</p>
          </div>
          <div className="opacity-10 absolute right-4 bottom-0 top-0 flex items-center justify-center">
            <ShoppingBag className="h-40 w-40" />
          </div>
        </div>

        {/* Category Toggles */}
        <div className="flex space-x-2 overflow-x-auto pb-1 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat as any)}
              className={`text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-gray-50 text-gray-500 border-gray-100 hover:bg-gray-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {orderCompleteMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-start space-x-3">
            <CheckCircle className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Meal Order Sent!</p>
              <p className="text-xs text-emerald-600 mt-1">{orderCompleteMessage}</p>
            </div>
          </div>
        )}

        {/* Dishes List */}
        {loading && menu.length === 0 ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMenu.map((item) => {
              const qty = getCartQuantity(item.id);
              
              return (
                <div 
                  key={item.id} 
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                >
                  <div className="relative">
                    {item.image && (
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        referrerPolicy="no-referrer" 
                        className="w-full h-44 object-cover" 
                      />
                    )}
                    <span className="absolute top-3 right-3 bg-white/95 backdrop-blur shadow text-gray-900 font-extrabold text-xs px-2.5 py-1 rounded-xl">
                      ${(item.price / 100).toFixed(2)}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h4 className="font-bold text-gray-900 text-lg leading-snug">{item.name}</h4>
                      {item.description && (
                        <p className="text-xs text-gray-500 mt-1.5 leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-50 text-gray-400 px-2.5 py-1 rounded-full">
                        {item.category}
                      </span>

                      <div className="flex items-center space-x-3">
                        {qty > 0 ? (
                          <div className="flex items-center space-x-2.5 bg-emerald-50 border border-emerald-200 p-1 rounded-xl">
                            <button 
                              onClick={() => removeFromCart(item.id)} 
                              className="bg-white text-emerald-700 hover:bg-emerald-100 p-1.5 rounded-lg shadow-sm cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-xs font-bold text-emerald-800 px-1">{qty}</span>
                            <button 
                              onClick={() => addToCart(item.id)} 
                              className="bg-white text-emerald-700 hover:bg-emerald-100 p-1.5 rounded-lg shadow-sm cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(item.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-sm transition-all flex items-center space-x-1.5 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Self Service Shopping Cart Column (Right Column) */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between h-[calc(100vh-12rem)] min-h-[500px]">
        <div className="flex flex-col h-full justify-between space-y-4">
          
          <div className="border-b border-gray-100 pb-4">
            <h3 className="font-bold text-lg text-gray-900 flex items-center space-x-2">
              <ShoppingBag className="h-5 w-5 text-emerald-600" />
              <span>Checkout Order Cart</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">Review your selections and submit your food ticket.</p>
          </div>

          {/* Cart Contents */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {cart.length > 0 ? (
              <div className="space-y-3">
                {cart.map((cartItem) => {
                  const mItem = menu.find(m => m.id === cartItem.menuItemId);
                  if (!mItem) return null;
                  
                  return (
                    <div key={cartItem.menuItemId} className="flex justify-between items-center p-3 bg-gray-50 border border-gray-100 rounded-xl">
                      <div>
                        <p className="text-xs font-bold text-gray-900">{mItem.name}</p>
                        <p className="text-[10px] text-gray-400">${(mItem.price / 100).toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button onClick={() => removeFromCart(cartItem.menuItemId)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold">{cartItem.quantity}</span>
                        <button onClick={() => addToCart(cartItem.menuItemId)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16 flex flex-col items-center justify-center space-y-3 my-auto">
                <ShoppingBag className="h-10 w-10 text-gray-300" />
                <p className="text-xs text-gray-400 max-w-xs">Your order cart is currently empty. Explore our chef-curated menu and add some dishes!</p>
              </div>
            )}
          </div>

          {/* Submit form with Table Selection */}
          {cart.length > 0 && (
            <form onSubmit={handlePlaceOrder} className="border-t border-gray-100 pt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5 flex items-center space-x-1">
                  <AlertCircle className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Select Your Table Number</span>
                </label>
                <select
                  required
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:bg-white transition-all font-medium"
                >
                  <option value="">-- Which table are you seated at? --</option>
                  {tablesList.map((table) => (
                    <option key={table.id} value={table.id}>
                      Table {table.number} ({table.capacity} Seats)
                    </option>
                  ))}
                </select>
                {tablesList.length === 0 && (
                  <p className="text-[10px] text-amber-600 font-bold mt-1">Note: All dining tables are currently occupied or being cleaned. Wait for a table to open up or ask a staff member.</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-bold text-gray-900">
                  <span>Cart Total Amount:</span>
                  <span>${(getCartTotal() / 100).toFixed(2)}</span>
                </div>
                
                <button
                  type="submit"
                  disabled={!selectedTableId}
                  className={`w-full font-bold py-3 rounded-xl text-sm transition-all cursor-pointer shadow-sm flex justify-center items-center space-x-2 ${
                    selectedTableId 
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-100'
                  }`}
                >
                  <Send className="h-4 w-4" />
                  <span>Place Dining Order</span>
                </button>
              </div>
            </form>
          )}

        </div>
      </div>

    </div>
  );
};
