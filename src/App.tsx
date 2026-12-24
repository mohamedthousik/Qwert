import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { StaffPanel } from './components/StaffPanel.tsx';
import { KitchenPanel } from './components/KitchenPanel.tsx';
import { CustomerPanel } from './components/CustomerPanel.tsx';
import { ChefHat, ShieldCheck, UtensilsCrossed, LogOut, Lock, UserCheck, Coffee, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const MainApp: React.FC = () => {
  const { firebaseUser, dbUser, activeRole, setActiveRole, loading, signIn, logOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
        <p className="text-sm text-gray-500 font-medium">Starting Bistroflow systems...</p>
      </div>
    );
  }

  // Cover Screen (Login Page)
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 flex flex-col justify-center items-center p-6" id="login_screen">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-md w-full bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl text-center space-y-6"
        >
          <div className="flex flex-col items-center space-y-3">
            <div className="bg-emerald-500/10 text-emerald-400 p-5 rounded-2xl border border-emerald-500/20 shadow-inner">
              <UtensilsCrossed className="h-10 w-10" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">Bistroflow RMS</h2>
              <p className="text-xs text-slate-400 font-medium mt-1 uppercase tracking-wider">Café & Restaurant Management</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed max-w-xs mx-auto">
            A secure full-stack platform managing food orders, dining tables, kitchen workflow queues, and real-time sales reports.
          </p>

          <button
            onClick={signIn}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 px-6 rounded-2xl shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer flex justify-center items-center space-x-3 text-sm"
          >
            <img 
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
              alt="Google Logo" 
              className="w-5 h-5 bg-white p-0.5 rounded-full" 
            />
            <span>Secure Access with Google</span>
          </button>

          <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-500 font-mono">
            <span>DATABASE: CLOUD SQL</span>
            <span>AUTH: FIREBASE</span>
          </div>
        </motion.div>
      </div>
    );
  }

  // Authenticated Dashboard Layout
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col" id="app_layout">
      {/* Top Main Navigation Bar */}
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo Title */}
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-600 text-white p-2 rounded-xl">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-base text-gray-900 tracking-tight leading-none">Bistroflow</h1>
              <p className="text-[10px] font-bold text-emerald-600 uppercase mt-0.5">Café & Restaurant</p>
            </div>
          </div>

          {/* SIMULATED ROLE SELECTOR (FLEXIBLE EVALUATOR WORKFLOW) */}
          <div className="hidden md:flex items-center space-x-1.5 bg-gray-100 p-1 rounded-xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase px-2">Simulate Role:</span>
            <button
              onClick={() => setActiveRole('customer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                activeRole === 'customer'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Customer</span>
            </button>
            <button
              onClick={() => setActiveRole('staff')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                activeRole === 'staff'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Staff / Waiter</span>
            </button>
            <button
              onClick={() => setActiveRole('chef')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                activeRole === 'chef'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Kitchen / Chef</span>
            </button>
            <button
              onClick={() => setActiveRole('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                activeRole === 'admin'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Manager / Admin</span>
            </button>
          </div>

          {/* User Section & Logout */}
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-xs font-bold text-gray-900 truncate max-w-xs">{firebaseUser.displayName || 'Staff'}</p>
              <p className="text-[10px] text-gray-400 truncate max-w-xs">{firebaseUser.email}</p>
            </div>
            <button
              onClick={logOut}
              className="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 border border-gray-100 rounded-xl transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>

        </div>

        {/* Mobile Simulated Role Selector */}
        <div className="md:hidden border-t border-gray-100 p-2 flex items-center justify-around bg-gray-50">
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as any)}
            className="bg-white border border-gray-200 text-xs font-bold px-3 py-1.5 rounded-xl text-emerald-700 cursor-pointer"
          >
            <option value="customer">Simulate Customer</option>
            <option value="staff">Simulate Staff / Waiter</option>
            <option value="chef">Simulate Kitchen / Chef</option>
            <option value="admin">Simulate Manager / Admin</option>
          </select>
        </div>
      </header>

      {/* Main Container Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeRole}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            {activeRole === 'admin' && <AdminPanel />}
            {activeRole === 'staff' && <StaffPanel />}
            {activeRole === 'chef' && <KitchenPanel />}
            {activeRole === 'customer' && <CustomerPanel />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Humble Footer */}
      <footer className="bg-white border-t border-gray-100 py-4 text-center">
        <p className="text-[11px] text-gray-400 font-medium">
          Bistroflow RMS • Connected to Cloud SQL • Designed using React, Node.js, and Drizzle
        </p>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
