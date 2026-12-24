import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { Order } from '../types.ts';
import { ChefHat, Clock, Check, Play, Truck, HelpCircle } from 'lucide-react';

export const KitchenPanel: React.FC = () => {
  const { getAuthHeader } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActiveOrders = async () => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/orders', { headers });
      if (res.ok) {
        const data = await res.json();
        // Kitchen cares about pending, preparing, and ready orders
        const activeOnly = data.filter((order: Order) => 
          order.status === 'pending' || order.status === 'preparing' || order.status === 'ready'
        );
        setOrders(activeOnly);
      }
    } catch (error) {
      console.error('Error fetching kitchen orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveOrders();
    // Auto refresh kitchen queue every 15 seconds to simulate real-time updates!
    const interval = setInterval(fetchActiveOrders, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (orderId: number, newStatus: 'preparing' | 'ready' | 'served') => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        await fetchActiveOrders();
      }
    } catch (error) {
      console.error('Failed to update kitchen order status:', error);
    }
  };

  const formatTime = (timeStr: string) => {
    const date = new Date(timeStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getElapsedTime = (timeStr: string) => {
    const diff = Date.now() - new Date(timeStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    return `${mins}m ago`;
  };

  return (
    <div className="space-y-6" id="kitchen_panel">
      
      {/* Header Panel */}
      <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-900">Kitchen Display System (KDS)</h3>
            <p className="text-xs text-gray-400">Incoming active cooking tickets. Auto-refreshes periodically.</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1.5 text-xs font-semibold text-gray-500 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
            <span>{orders.length} Active Tickets</span>
          </span>
          <button 
            onClick={fetchActiveOrders} 
            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold transition-all cursor-pointer shadow-sm"
          >
            Refresh Queue
          </button>
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => {
            let statusColor = 'bg-gray-100 border-gray-200';
            let actionButton: React.ReactNode = null;

            if (order.status === 'pending') {
              statusColor = 'bg-red-50/50 border-red-100';
              actionButton = (
                <button
                  onClick={() => handleUpdateStatus(order.id, 'preparing')}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold text-sm flex justify-center items-center space-x-2 transition-all cursor-pointer shadow-sm"
                >
                  <Play className="h-4 w-4" fill="white" />
                  <span>Start Preparing</span>
                </button>
              );
            } else if (order.status === 'preparing') {
              statusColor = 'bg-amber-50/50 border-amber-100';
              actionButton = (
                <button
                  onClick={() => handleUpdateStatus(order.id, 'ready')}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl font-bold text-sm flex justify-center items-center space-x-2 transition-all cursor-pointer shadow-sm"
                >
                  <Check className="h-4 w-4" />
                  <span>Mark as Ready / Serve</span>
                </button>
              );
            } else if (order.status === 'ready') {
              statusColor = 'bg-emerald-50/50 border-emerald-100';
              actionButton = (
                <button
                  onClick={() => handleUpdateStatus(order.id, 'served')}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-sm flex justify-center items-center space-x-2 transition-all cursor-pointer shadow-sm"
                >
                  <Truck className="h-4 w-4" />
                  <span>Mark as Served</span>
                </button>
              );
            }

            return (
              <div 
                key={order.id} 
                className={`bg-white rounded-2xl border-2 shadow-sm flex flex-col justify-between overflow-hidden transition-all duration-300 hover:shadow-md ${statusColor}`}
              >
                {/* Card Header */}
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white">
                  <div>
                    <h4 className="font-bold text-gray-900 text-base">Table {order.tableNumber || 'Self'}</h4>
                    <p className="text-[10px] text-gray-400">Order #{order.id}</p>
                  </div>
                  
                  <div className="text-right space-y-1">
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                      order.status === 'pending' ? 'bg-red-100 text-red-800' :
                      order.status === 'preparing' ? 'bg-amber-100 text-amber-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {order.status}
                    </span>
                    <p className="text-[10px] text-gray-400 flex items-center justify-end space-x-1">
                      <Clock className="h-3 w-3 text-gray-400" />
                      <span>{getElapsedTime(order.createdAt)}</span>
                    </p>
                  </div>
                </div>

                {/* Items List */}
                <div className="p-4 flex-1 space-y-3 bg-white/70">
                  {order.items.map((item) => (
                    <div key={item.id} className="border-b border-gray-50 pb-2.5 last:border-0 last:pb-0">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-gray-900">
                          {item.quantity}x <span className="font-bold text-gray-800">{item.name}</span>
                        </span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{item.category}</span>
                      </div>
                      {item.notes && (
                        <div className="mt-1.5 p-1.5 bg-yellow-50 rounded-lg text-[11px] text-yellow-800 font-bold border border-yellow-100">
                          Prep Instruction: {item.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 bg-gray-50 border-t border-gray-100">
                  {actionButton}
                </div>
              </div>
            );
          })}

          {orders.length === 0 && (
            <div className="col-span-full bg-white border border-gray-100 p-12 rounded-2xl shadow-sm text-center flex flex-col items-center justify-center space-y-3">
              <Check className="h-10 w-10 text-emerald-500 bg-emerald-50 p-2 rounded-full" />
              <div>
                <h4 className="font-bold text-gray-800">All caught up!</h4>
                <p className="text-sm text-gray-400 mt-1">There are no pending, preparing, or ready food orders in the queue right now.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
