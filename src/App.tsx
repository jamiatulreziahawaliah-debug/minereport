/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Truck, 
  ClipboardCheck, 
  Wrench, 
  Package, 
  Fuel, 
  CircleDot, 
  Users, 
  LogOut, 
  Menu, 
  X,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Camera,
  BarChart3,
  TrendingUp,
  Settings,
  ChevronRight,
  MessageSquare,
  Wifi,
  WifiOff,
  Trash2,
  HardHat
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  setDoc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  serverTimestamp,
  orderBy,
  limit,
  where
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { 
  UserRole, 
  UserProfile, 
  Unit, 
  P2HRecord, 
  ProductionRecord, 
  MaintenanceRecord, 
  InventoryItem, 
  FuelRecord, 
  TyreRecord,
  Report
} from './types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { format } from 'date-fns';

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-yellow-500 text-slate-950 shadow-lg shadow-yellow-500/20' 
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ label, value, icon: Icon, color, trend }: { label: string, value: string | number, icon: any, color: string, trend?: string }) => (
  <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>
        <Icon size={24} />
      </div>
      {trend && (
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${trend.startsWith('+') ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>
          {trend}
        </span>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium mb-1">{label}</h3>
    <p className="text-2xl font-bold text-slate-900">{value}</p>
  </div>
);

// --- Error Boundary ---

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-rose-500/20 p-8 rounded-3xl text-center shadow-xl">
            <div className="w-16 h-16 bg-rose-500/10 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Terjadi Kesalahan</h2>
            <p className="text-slate-600 mb-6">Aplikasi mengalami kendala teknis. Silakan muat ulang halaman.</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-rose-600 text-white font-bold py-3 rounded-xl hover:bg-rose-700 transition-colors"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Data States
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isP2HModalOpen, setIsP2HModalOpen] = useState(false);
  const [isProdModalOpen, setIsProdModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isFuelModalOpen, setIsFuelModalOpen] = useState(false);
  const [isMaintModalOpen, setIsMaintModalOpen] = useState(false);
  const [isTyreModalOpen, setIsTyreModalOpen] = useState(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);

  // Data States
  const [units, setUnits] = useState<Unit[]>([]);
  const [p2hLogs, setP2hLogs] = useState<P2HRecord[]>([]);
  const [productionLogs, setProductionLogs] = useState<ProductionRecord[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelRecord[]>([]);
  const [tyres, setTyres] = useState<TyreRecord[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Form States
  const [newUnit, setNewUnit] = useState<Partial<Unit>>({ status: 'ready', currentHM: 0, nextServiceHM: 250 });
  const [newP2H, setNewP2H] = useState<Partial<P2HRecord>>({ status: 'safe', items: {} });
  const [newProd, setNewProd] = useState<Partial<ProductionRecord>>({ ritase: 1, material: 'Overburden' });
  const [newReport, setNewReport] = useState<Partial<Report>>({ category: 'operational', status: 'unread' });
  const [newFuel, setNewFuel] = useState<Partial<FuelRecord>>({ amount: 0, hm: 0 });
  const [newMaint, setNewMaint] = useState<Partial<MaintenanceRecord>>({ type: 'breakdown', status: 'in_progress' });
  const [newTyre, setNewTyre] = useState<Partial<TyreRecord>>({ status: 'active', condition: 100 });
  const [newInventory, setNewInventory] = useState<Partial<InventoryItem>>({ stock: 0, minStock: 5, unit: 'pcs' });
  const [editingTyreId, setEditingTyreId] = useState<string | null>(null);
  const [editingInventoryId, setEditingInventoryId] = useState<string | null>(null);

  const handleAddUnit = async () => {
    if (!newUnit.code || !newUnit.type) return;
    await addDoc(collection(db, 'units'), {
      ...newUnit,
      updatedAt: new Date().toISOString()
    });
    setIsUnitModalOpen(false);
    setNewUnit({ status: 'ready', currentHM: 0, nextServiceHM: 250 });
  };

  const handleAddP2H = async () => {
    if (!newP2H.unitId || !newP2H.hmStart) return;
    await addDoc(collection(db, 'p2h'), {
      ...newP2H,
      operatorId: user?.displayName || user?.email,
      date: new Date().toISOString()
    });
    // Update unit status if unsafe
    if (newP2H.status === 'unsafe') {
      await updateDoc(doc(db, 'units', newP2H.unitId), { status: 'breakdown' });
    }
    setIsP2HModalOpen(false);
    setNewP2H({ status: 'safe', items: {}, gps: undefined, imageUrl: undefined });
  };

  const handleAddProd = async () => {
    if (!newProd.unitId || !newProd.ritase) return;
    await addDoc(collection(db, 'production'), {
      ...newProd,
      operatorId: user?.displayName || user?.email,
      timestamp: new Date().toISOString()
    });
    setIsProdModalOpen(false);
    setNewProd({ ritase: 1, material: 'Overburden', gps: undefined, imageUrl: undefined });
  };

  const handleAddReport = async () => {
    if (!newReport.title || !newReport.content) return;
    await addDoc(collection(db, 'reports'), {
      ...newReport,
      senderId: user?.uid,
      senderName: user?.displayName || user?.email,
      status: 'unread',
      timestamp: new Date().toISOString()
    });
    setIsReportModalOpen(false);
    setNewReport({ category: 'operational', status: 'unread', gps: undefined, imageUrl: undefined });
  };

  const handleAddFuel = async () => {
    if (!newFuel.unitId || !newFuel.amount) return;
    await addDoc(collection(db, 'fuel'), {
      ...newFuel,
      recordedBy: user?.displayName || user?.email,
      timestamp: new Date().toISOString()
    });
    setIsFuelModalOpen(false);
    setNewFuel({ amount: 0, hm: 0 });
  };

  const handleAddMaint = async () => {
    if (!newMaint.unitId || !newMaint.description) return;
    await addDoc(collection(db, 'maintenance'), {
      ...newMaint,
      mechanicId: user?.displayName || user?.email,
      startDate: new Date().toISOString()
    });
    setIsMaintModalOpen(false);
    setNewMaint({ type: 'breakdown', status: 'in_progress', gps: undefined, imageUrl: undefined });
  };

  const handleAddTyre = async () => {
    if (!newTyre.serialNumber || !newTyre.brand) return;
    if (editingTyreId) {
      await updateDoc(doc(db, 'tyres', editingTyreId), {
        ...newTyre,
        updatedAt: new Date().toISOString()
      });
    } else {
      await addDoc(collection(db, 'tyres'), {
        ...newTyre,
        createdAt: new Date().toISOString()
      });
    }
    setIsTyreModalOpen(false);
    setNewTyre({ status: 'active', condition: 100 });
    setEditingTyreId(null);
  };

  const handleAddInventory = async () => {
    if (!newInventory.name || !newInventory.partNumber) return;
    if (editingInventoryId) {
      await updateDoc(doc(db, 'inventory', editingInventoryId), {
        ...newInventory,
        updatedAt: new Date().toISOString()
      });
    } else {
      await addDoc(collection(db, 'inventory'), {
        ...newInventory,
        createdAt: new Date().toISOString()
      });
    }
    setIsInventoryModalOpen(false);
    setNewInventory({ stock: 0, minStock: 5, unit: 'pcs' });
    setEditingInventoryId(null);
  };

  const handleUpdateReportStatus = async (reportId: string, status: 'read' | 'resolved') => {
    await updateDoc(doc(db, 'reports', reportId), { status });
  };

  const handleUpdateMaintStatus = async (maintId: string, unitId: string, status: 'in_progress' | 'completed') => {
    await updateDoc(doc(db, 'maintenance', maintId), { 
      status,
      endDate: status === 'completed' ? new Date().toISOString() : null
    });
    
    // Jika selesai, kembalikan status unit ke ready
    if (status === 'completed') {
      await updateDoc(doc(db, 'units', unitId), { status: 'ready' });
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: UserRole) => {
    await updateDoc(doc(db, 'users', userId), { role: newRole });
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus user ini? Data profil akan dihapus permanen.')) {
      await deleteDoc(doc(db, 'users', userId));
    }
  };

  const seedData = async () => {
    if (units.length > 0) return;
    const initialUnits = [
      { code: 'DT-01', type: 'Dump Truck', model: 'Hino 700', status: 'ready', currentHM: 1200, lastServiceHM: 1000, nextServiceHM: 1250 },
      { code: 'DT-02', type: 'Dump Truck', model: 'Hino 700', status: 'ready', currentHM: 850, lastServiceHM: 750, nextServiceHM: 1000 },
      { code: 'EX-01', type: 'Excavator', model: 'Komatsu PC200', status: 'breakdown', currentHM: 2400, lastServiceHM: 2250, nextServiceHM: 2500 },
      { code: 'DZ-01', type: 'Dozer', model: 'CAT D8R', status: 'ready', currentHM: 4500, lastServiceHM: 4250, nextServiceHM: 4500 },
    ];
    for (const u of initialUnits) {
      await addDoc(collection(db, 'units'), { ...u, updatedAt: new Date().toISOString() });
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data() as UserProfile;
          // Auto-upgrade bootstrap email to super_admin if not already
          if (firebaseUser.email === "jamiatulreziahawaliah@gmail.com" && data.role !== 'super_admin') {
            await updateDoc(doc(db, 'users', firebaseUser.uid), { role: 'super_admin' });
            setProfile({ ...data, role: 'super_admin' });
          } else {
            setProfile(data);
          }
        } else {
          // Create default profile for new user
          const isBootstrap = firebaseUser.email === "jamiatulreziahawaliah@gmail.com";
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'User',
            role: isBootstrap ? 'super_admin' : 'operator',
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Real-time Data Listeners
  useEffect(() => {
    if (!user) return;

    const unsubUnits = onSnapshot(collection(db, 'units'), (snap) => {
      setUnits(snap.docs.map(d => ({ id: d.id, ...d.data() } as Unit)));
    });

    const unsubP2H = onSnapshot(query(collection(db, 'p2h'), orderBy('date', 'desc'), limit(50)), (snap) => {
      setP2hLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as P2HRecord)));
    });

    const unsubProd = onSnapshot(query(collection(db, 'production'), orderBy('timestamp', 'desc'), limit(50)), (snap) => {
      setProductionLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as ProductionRecord)));
    });

    const unsubMaint = onSnapshot(collection(db, 'maintenance'), (snap) => {
      setMaintenanceLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as MaintenanceRecord)));
    });

    const unsubInv = onSnapshot(collection(db, 'inventory'), (snap) => {
      setInventory(snap.docs.map(d => ({ id: d.id, ...d.data() } as InventoryItem)));
    });

    const unsubFuel = onSnapshot(query(collection(db, 'fuel'), orderBy('timestamp', 'desc'), limit(50)), (snap) => {
      setFuelLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as FuelRecord)));
    });

    const unsubTyres = onSnapshot(collection(db, 'tyres'), (snap) => {
      setTyres(snap.docs.map(d => ({ id: d.id, ...d.data() } as TyreRecord)));
    });

    const unsubReports = onSnapshot(query(collection(db, 'reports'), orderBy('timestamp', 'desc'), limit(100)), (snap) => {
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() } as Report)));
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setAllUsers(snap.docs.map(d => ({ ...d.data() } as UserProfile)));
    });

    return () => {
      unsubUnits();
      unsubP2H();
      unsubProd();
      unsubMaint();
      unsubInv();
      unsubFuel();
      unsubTyres();
      unsubReports();
      unsubUsers();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = () => signOut(auth);

  const getLocation = async () => {
    return new Promise<{ lat: number; lng: number } | null>((resolve) => {
      if (!navigator.geolocation) {
        alert('Geolocation tidak didukung oleh browser Anda');
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Gagal mendapatkan lokasi. Pastikan izin lokasi diaktifkan.');
          resolve(null);
        }
      );
    });
  };

  const handleCaptureImage = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        callback(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-600 font-medium">Memuat GaPeRo...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-2xl text-center"
        >
          <div className="w-20 h-20 bg-yellow-500/10 text-yellow-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <HardHat size={40} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">GaPeRo</h1>
          <p className="text-slate-600 mb-8">Sistem Terpadu Operasional Tambang. Silakan masuk untuk melanjutkan.</p>
          <button
            onClick={handleLogin}
            className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-800 transition-colors shadow-lg"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Masuk dengan Google
          </button>
        </motion.div>
      </div>
    );
  }

  const renderDashboard = () => {
    const readyUnits = units.filter(u => u.status === 'ready').length;
    const breakdownUnits = units.filter(u => u.status === 'breakdown').length;
    const pa = units.length > 0 ? ((readyUnits / units.length) * 100).toFixed(1) : 0;

    const today = new Date().toISOString().split('T')[0];
    const totalRitaseToday = productionLogs
      .filter(log => log.timestamp.startsWith(today))
      .reduce((sum, log) => sum + (log.ritase || 0), 0);

    // Calculate weekly chart data
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const dayName = days[d.getDay()];
      const ritase = productionLogs
        .filter(log => log.timestamp.startsWith(dateStr))
        .reduce((sum, log) => sum + (log.ritase || 0), 0);
      return { name: dayName, ritase };
    });

    const chartData = last7Days;

    return (
      <div className="space-y-8">
        <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Halo, {profile?.displayName}! 👋</h2>
            <p className="text-slate-600">Selamat datang di Dashboard GaPeRo. Berikut adalah ringkasan operasional hari ini.</p>
          </div>
          <div className="px-6 py-3 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl">
            <p className="text-yellow-700 text-xs uppercase font-bold text-center">Akses Anda</p>
            <p className="text-slate-900 font-bold text-center capitalize">{profile?.role.replace('_', ' ')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard label="Unit Ready" value={readyUnits} icon={Truck} color="bg-emerald-500" />
          <StatCard label="Unit Breakdown" value={breakdownUnits} icon={AlertTriangle} color="bg-rose-500" />
          <StatCard label="Physical Availability" value={`${pa}%`} icon={BarChart3} color="bg-blue-500" />
          <StatCard label="Total Ritase (Hari Ini)" value={totalRitaseToday} icon={TrendingUp} color="bg-amber-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Produksi Mingguan</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" axisLine={false} tickLine={false} />
                  <YAxis stroke="#64748b" axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px' }}
                    itemStyle={{ color: '#0f172a' }}
                  />
                  <Bar dataKey="ritase" fill="#eab308" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm relative">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Status Unit</h3>
            <div className="h-80 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Ready', value: readyUnits },
                      { name: 'Breakdown', value: breakdownUnits },
                      { name: 'Service', value: units.filter(u => u.status === 'service').length },
                      { name: 'Standby', value: units.filter(u => u.status === 'standby').length },
                    ]}
                    innerRadius={80}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#f43f5e" />
                    <Cell fill="#3b82f6" />
                    <Cell fill="#f59e0b" />
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px' }}
                    itemStyle={{ color: '#0f172a' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <span className="text-slate-500 text-sm">Total Unit</span>
                <span className="text-3xl font-bold text-slate-900">{units.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderUnits = () => {
    const filteredUnits = units.filter(u => {
      const searchLower = globalSearchQuery.toLowerCase();
      return u.code.toLowerCase().includes(searchLower) || 
             u.type.toLowerCase().includes(searchLower) ||
             u.model.toLowerCase().includes(searchLower) ||
             u.status.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Daftar Unit</h2>
          <button 
            onClick={() => setIsUnitModalOpen(true)}
            className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
          >
            <Plus size={20} /> Tambah Unit
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUnits.map(unit => (
            <div key={unit.id} className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-yellow-500/30 transition-all shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{unit.code}</h3>
                  <p className="text-slate-500 text-sm">{unit.type} - {unit.model}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                  unit.status === 'ready' ? 'bg-emerald-100 text-emerald-700' :
                  unit.status === 'breakdown' ? 'bg-rose-100 text-rose-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {unit.status}
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Current HM:</span>
                  <span className="text-slate-900 font-medium">{unit.currentHM}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Next Service:</span>
                  <span className="text-slate-900 font-medium">{unit.nextServiceHM} HM</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-2 border border-slate-200">
                  <div 
                    className="bg-yellow-500 h-full" 
                    style={{ width: `${Math.min(100, (unit.currentHM / unit.nextServiceHM) * 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
          {filteredUnits.length === 0 && (
            <div className="col-span-full py-20 text-center text-slate-400 italic">Unit tidak ditemukan...</div>
          )}
        </div>

      {/* Unit Modal */}
      <AnimatePresence>
        {isUnitModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Tambah Unit Baru</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Kode Unit</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    onChange={e => setNewUnit({...newUnit, code: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Tipe Unit</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    onChange={e => setNewUnit({...newUnit, type: e.target.value})}
                  >
                    <option value="">Pilih Tipe</option>
                    <option value="Dump Truck">Dump Truck</option>
                    <option value="Excavator">Excavator</option>
                    <option value="Dozer">Dozer</option>
                    <option value="Grader">Grader</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <button onClick={() => setIsUnitModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors">Batal</button>
                  <button onClick={handleAddUnit} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderProduction = () => {
    const filteredProduction = productionLogs.filter(log => {
      const unitCode = units.find(u => u.id === log.unitId)?.code || log.unitId;
      const searchLower = globalSearchQuery.toLowerCase();
      return unitCode.toLowerCase().includes(searchLower) || 
             log.material.toLowerCase().includes(searchLower) ||
             log.operatorId.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Laporan Produksi</h2>
          <button 
            onClick={() => setIsProdModalOpen(true)}
            className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
          >
            <Plus size={20} /> Input Ritase
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="w-full text-left min-w-[500px]">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase">
                  <th className="px-6 py-4 font-medium">Unit</th>
                  <th className="px-6 py-4 font-medium">Operator</th>
                  <th className="px-6 py-4 font-medium">Material</th>
                  <th className="px-6 py-4 font-medium">Ritase</th>
                  <th className="px-6 py-4 font-medium">Lokasi</th>
                  <th className="px-6 py-4 font-medium">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredProduction.map(log => (
                  <tr key={log.id} className="text-slate-900 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold">{units.find(u => u.id === log.unitId)?.code || log.unitId}</td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{log.operatorId}</td>
                    <td className="px-6 py-4 text-slate-600">{log.material}</td>
                    <td className="px-6 py-4 text-emerald-600 font-bold">{log.ritase} Rit</td>
                    <td className="px-6 py-4">
                      {log.gps ? (
                        <a 
                          href={`https://www.google.com/maps?q=${log.gps.lat},${log.gps.lng}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-emerald-600 hover:text-emerald-500 transition-colors"
                        >
                          <MapPin size={16} />
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{format(new Date(log.timestamp), 'HH:mm')}</td>
                  </tr>
                ))}
                {filteredProduction.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400 italic">Data tidak ditemukan...</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Ringkasan Hari Ini</h3>
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 rounded-2xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">Total Overburden</p>
                <p className="text-2xl font-bold text-emerald-600">
                  {productionLogs
                    .filter(log => log.material === 'Overburden')
                    .reduce((sum, log) => sum + log.ritase, 0)
                    .toLocaleString()} Rit
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Estimasi: {(productionLogs.filter(log => log.material === 'Overburden').reduce((sum, log) => sum + log.ritase, 0) * 22).toLocaleString()} BCM</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-2xl">
                <p className="text-slate-500 text-xs uppercase font-bold mb-1">Total Coal</p>
                <p className="text-2xl font-bold text-blue-600">
                  {productionLogs
                    .filter(log => log.material === 'Coal')
                    .reduce((sum, log) => sum + log.ritase, 0)
                    .toLocaleString()} Rit
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Estimasi: {(productionLogs.filter(log => log.material === 'Coal').reduce((sum, log) => sum + log.ritase, 0) * 25).toLocaleString()} MT</p>
              </div>
            </div>
          </div>
        </div>

        {/* Production Modal */}
        <AnimatePresence>
          {isProdModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
              >
                <h3 className="text-2xl font-bold text-slate-900 mb-6">Input Ritase Baru</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Ketik Kode Unit</label>
                    <input 
                      list="unit-list"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      placeholder="Contoh: DT-01"
                      onChange={e => {
                        const selectedUnit = units.find(u => u.code === e.target.value);
                        setNewProd({...newProd, unitId: selectedUnit ? selectedUnit.id : e.target.value});
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Material</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      onChange={e => setNewProd({...newProd, material: e.target.value})}
                    >
                      <option value="Overburden">Overburden</option>
                      <option value="Coal">Coal</option>
                      <option value="Top Soil">Top Soil</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Jumlah Ritase</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      value={newProd.ritase}
                      onChange={e => setNewProd({...newProd, ritase: parseInt(e.target.value)})}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={async () => {
                        const loc = await getLocation();
                        if (loc) setNewProd({...newProd, gps: loc});
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium transition-colors ${newProd.gps ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      <MapPin size={14} /> {newProd.gps ? 'Lokasi Tersemat' : 'Ambil GPS'}
                    </button>
                    <label className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer transition-colors ${newProd.imageUrl ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
                      <Camera size={14} /> {newProd.imageUrl ? 'Foto Diambil' : 'Ambil Foto'}
                      <input 
                        type="file" 
                        accept="image/*" 
                        capture="environment" 
                        className="hidden" 
                        onChange={(e) => handleCaptureImage(e, (base64) => setNewProd({...newProd, imageUrl: base64}))}
                      />
                    </label>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={() => setIsProdModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                    <button onClick={handleAddProd} className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20">Simpan</button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderP2H = () => {
    const filteredP2H = p2hLogs.filter(log => {
      const unitCode = units.find(u => u.id === log.unitId)?.code || log.unitId;
      const searchLower = globalSearchQuery.toLowerCase();
      return unitCode.toLowerCase().includes(searchLower) || 
             log.operatorId.toLowerCase().includes(searchLower) ||
             log.status.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Inspeksi P2H</h2>
          <button 
            onClick={() => setIsP2HModalOpen(true)}
            className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
          >
            <Plus size={20} /> Input P2H Baru
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-sm uppercase">
                <th className="px-6 py-4 font-medium">Unit</th>
                <th className="px-6 py-4 font-medium">Operator</th>
                <th className="px-6 py-4 font-medium">Tanggal</th>
                <th className="px-6 py-4 font-medium">HM Start</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Lampiran</th>
                <th className="px-6 py-4 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredP2H.map(log => (
                <tr key={log.id} className="text-slate-900 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold">{units.find(u => u.id === log.unitId)?.code || log.unitId}</td>
                  <td className="px-6 py-4 text-slate-600">{log.operatorId}</td>
                  <td className="px-6 py-4 text-slate-500 text-sm">{format(new Date(log.date), 'dd MMM yyyy HH:mm')}</td>
                  <td className="px-6 py-4">{log.hmStart}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      log.status === 'safe' ? 'bg-emerald-100 text-emerald-600' :
                      log.status === 'warning' ? 'bg-amber-100 text-amber-600' :
                      'bg-rose-100 text-rose-600'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {log.gps && (
                        <a 
                          href={`https://www.google.com/maps?q=${log.gps.lat},${log.gps.lng}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-emerald-600 hover:text-emerald-500 transition-colors"
                          title="Lihat Lokasi"
                        >
                          <MapPin size={16} />
                        </a>
                      )}
                      {log.imageUrl && (
                        <button 
                          onClick={() => {
                            const win = window.open();
                            win?.document.write(`<img src="${log.imageUrl}" style="max-width: 100%;" />`);
                          }}
                          className="text-blue-600 hover:text-blue-500 transition-colors"
                          title="Lihat Foto"
                        >
                          <Camera size={16} />
                        </button>
                      )}
                      {!log.gps && !log.imageUrl && <span className="text-slate-400">-</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-slate-400 hover:text-slate-900 transition-colors">
                      <ChevronRight size={20} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredP2H.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400 italic">Data tidak ditemukan...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* P2H Modal */}
        <AnimatePresence>
          {isP2HModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
              >
                <h3 className="text-2xl font-bold text-slate-900 mb-6">Input P2H Baru</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Ketik Kode Unit</label>
                    <input 
                      list="unit-list"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      placeholder="Contoh: DT-01"
                      onChange={e => {
                        const selectedUnit = units.find(u => u.code === e.target.value);
                        setNewP2H({...newP2H, unitId: selectedUnit ? selectedUnit.id : e.target.value});
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">HM Start</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      onChange={e => setNewP2H({...newP2H, hmStart: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Status Unit</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      onChange={e => setNewP2H({...newP2H, status: e.target.value as any})}
                    >
                      <option value="safe">Safe to Operate</option>
                      <option value="warning">Warning (Needs Attention)</option>
                      <option value="unsafe">Unsafe (Breakdown)</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={async () => {
                        const loc = await getLocation();
                        if (loc) setNewP2H({...newP2H, gps: loc});
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium transition-colors ${newP2H.gps ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      <MapPin size={14} /> {newP2H.gps ? 'Lokasi Tersemat' : 'Ambil GPS'}
                    </button>
                    <label className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer transition-colors ${newP2H.imageUrl ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
                      <Camera size={14} /> {newP2H.imageUrl ? 'Foto Diambil' : 'Ambil Foto'}
                      <input 
                        type="file" 
                        accept="image/*" 
                        capture="environment" 
                        className="hidden" 
                        onChange={(e) => handleCaptureImage(e, (base64) => setNewP2H({...newP2H, imageUrl: base64}))}
                      />
                    </label>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={() => setIsP2HModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                    <button onClick={handleAddP2H} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderInventory = () => {
    const filteredInventory = inventory.filter(item => {
      const searchLower = globalSearchQuery.toLowerCase();
      return item.name.toLowerCase().includes(searchLower) || 
             item.partNumber.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Inventaris Gudang</h2>
          {(profile?.role === 'admin' || profile?.role === 'super_admin' || profile?.role === 'mechanic') && (
            <button 
              onClick={() => {
                setEditingInventoryId(null);
                setNewInventory({ stock: 0, minStock: 5, unit: 'pcs' });
                setIsInventoryModalOpen(true);
              }}
              className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
            >
              <Plus size={20} /> Tambah Barang
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredInventory.map(item => (
            <div key={item.id} className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                  <Package size={24} />
                </div>
                <div className="flex gap-2">
                  {item.stock <= item.minStock && (
                    <span className="bg-rose-100 text-rose-600 text-[10px] font-bold px-2 py-1 rounded-full uppercase">Low Stock</span>
                  )}
                  {(profile?.role === 'admin' || profile?.role === 'super_admin' || profile?.role === 'mechanic') && (
                    <button 
                      onClick={() => {
                        setEditingInventoryId(item.id);
                        setNewInventory(item);
                        setIsInventoryModalOpen(true);
                      }}
                      className="p-1.5 bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                    >
                      <Settings size={14} />
                    </button>
                  )}
                </div>
              </div>
              <h3 className="text-slate-900 font-bold mb-1">{item.name}</h3>
              <p className="text-slate-500 text-xs mb-4">{item.partNumber}</p>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-slate-500 text-xs">Stok Saat Ini</p>
                  <p className="text-xl font-bold text-slate-900">{item.stock} <span className="text-sm font-normal text-slate-500">{item.unit}</span></p>
                </div>
              </div>
            </div>
          ))}
          {filteredInventory.length === 0 && (
            <div className="col-span-full py-20 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <Package className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500">Barang tidak ditemukan.</p>
            </div>
          )}
        </div>

      {/* Inventory Modal */}
      <AnimatePresence>
        {isInventoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">{editingInventoryId ? 'Update Barang' : 'Tambah Barang Baru'}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Nama Barang</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="Contoh: Filter Oli CAT 320"
                    value={newInventory.name || ''}
                    onChange={e => setNewInventory({...newInventory, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Part Number</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="P/N: 1R-0749"
                    value={newInventory.partNumber || ''}
                    onChange={e => setNewInventory({...newInventory, partNumber: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Jumlah Stok</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      value={newInventory.stock || 0}
                      onChange={e => setNewInventory({...newInventory, stock: parseInt(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Min. Stok (Alert)</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      value={newInventory.minStock || 0}
                      onChange={e => setNewInventory({...newInventory, minStock: parseInt(e.target.value)})}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Satuan</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newInventory.unit || 'pcs'}
                    onChange={e => setNewInventory({...newInventory, unit: e.target.value})}
                  >
                    <option value="pcs">Pcs</option>
                    <option value="set">Set</option>
                    <option value="liter">Liter</option>
                    <option value="pail">Pail</option>
                    <option value="drum">Drum</option>
                  </select>
                </div>
                <div className="flex gap-4 mt-8">
                  <button onClick={() => setIsInventoryModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                  <button onClick={handleAddInventory} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderMaintenance = () => {
    const filteredMaintenance = maintenanceLogs.filter(log => {
      const unitCode = units.find(u => u.id === log.unitId)?.code || log.unitId;
      const searchLower = globalSearchQuery.toLowerCase();
      return unitCode.toLowerCase().includes(searchLower) || 
             log.description.toLowerCase().includes(searchLower) ||
             log.mechanicId.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Maintenance & Workshop</h2>
          {(profile?.role === 'mechanic' || profile?.role === 'admin' || profile?.role === 'super_admin') && (
            <button 
              onClick={() => setIsMaintModalOpen(true)}
              className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
            >
              <Plus size={20} /> Perintah Kerja Baru
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {filteredMaintenance.map(log => (
              <div key={log.id} className="bg-white border border-slate-200 p-6 rounded-2xl flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${log.type === 'breakdown' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
                    <Wrench size={24} />
                  </div>
                  <div>
                    <h4 className="text-slate-900 font-bold">{units.find(u => u.id === log.unitId)?.code || log.unitId} - {log.type}</h4>
                    <p className="text-slate-500 text-sm">{log.description}</p>
                    <div className="flex gap-2 mt-2">
                      {log.gps && (
                        <a 
                          href={`https://www.google.com/maps?q=${log.gps.lat},${log.gps.lng}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1"
                        >
                          <MapPin size={10} /> Lokasi
                        </a>
                      )}
                      {log.imageUrl && (
                        <button 
                          onClick={() => {
                            const win = window.open();
                            win?.document.write(`<img src="${log.imageUrl}" style="max-width: 100%;" />`);
                          }}
                          className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1"
                        >
                          <Camera size={10} /> Foto
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    log.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                    log.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {log.status.replace('_', ' ')}
                  </span>
                  {(profile?.role === 'mechanic' || profile?.role === 'admin' || profile?.role === 'super_admin') && log.status !== 'completed' && (
                    <button 
                      onClick={() => handleUpdateMaintStatus(log.id, log.unitId, 'completed')}
                      className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors"
                      title="Tandai Selesai"
                    >
                      <CheckCircle2 size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {filteredMaintenance.length === 0 && (
              <div className="py-20 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                <Wrench className="mx-auto text-slate-300 mb-4" size={48} />
                <p className="text-slate-500">Data tidak ditemukan.</p>
              </div>
            )}
          </div>
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Backlog & Servis</h3>
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-slate-500 text-xs uppercase font-bold mb-1">Unit Perlu Servis</p>
              <p className="text-2xl font-bold text-slate-900">3 Unit</p>
            </div>
            <div className="p-4 bg-yellow-50 rounded-2xl border border-yellow-200">
              <p className="text-yellow-700 text-xs uppercase font-bold mb-1">Backlog Pending</p>
              <p className="text-2xl font-bold text-slate-900">12 Item</p>
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance Modal */}
      <AnimatePresence>
        {isMaintModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Perintah Kerja Baru</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Ketik Kode Unit</label>
                  <input 
                    list="unit-list"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="Contoh: EX-01"
                    onChange={e => {
                      const selectedUnit = units.find(u => u.code === e.target.value);
                      setNewMaint({...newMaint, unitId: selectedUnit ? selectedUnit.id : e.target.value});
                    }}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Tipe Pekerjaan</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    onChange={e => setNewMaint({...newMaint, type: e.target.value as any})}
                  >
                    <option value="breakdown">Breakdown</option>
                    <option value="preventive">Preventive Maintenance</option>
                    <option value="schedule">Schedule Service</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Deskripsi Kerusakan</label>
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 h-24 resize-none focus:outline-none focus:border-yellow-500"
                    placeholder="Jelaskan detail kerusakan..."
                    onChange={e => setNewMaint({...newMaint, description: e.target.value})}
                  ></textarea>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={async () => {
                      const loc = await getLocation();
                      if (loc) setNewMaint({...newMaint, gps: loc});
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium transition-colors ${newMaint.gps ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    <MapPin size={14} /> {newMaint.gps ? 'Lokasi Tersemat' : 'Ambil GPS'}
                  </button>
                  <label className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer transition-colors ${newMaint.imageUrl ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
                    <Camera size={14} /> {newMaint.imageUrl ? 'Foto Diambil' : 'Ambil Foto'}
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment" 
                      className="hidden" 
                      onChange={(e) => handleCaptureImage(e, (base64) => setNewMaint({...newMaint, imageUrl: base64}))}
                    />
                  </label>
                </div>
                <div className="flex gap-4 mt-8">
                  <button onClick={() => setIsMaintModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                  <button onClick={handleAddMaint} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderUsers = () => {
    const filteredUsers = allUsers.filter(u => {
      const searchLower = (globalSearchQuery || userSearchQuery).toLowerCase();
      return u.displayName.toLowerCase().includes(searchLower) ||
             u.email.toLowerCase().includes(searchLower) ||
             u.role.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h2 className="text-2xl font-bold text-slate-900">Manajemen Karyawan</h2>
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="Cari nama atau email..."
                className="bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500 w-full md:w-64"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 text-slate-600 text-sm bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
              <Users size={16} />
              <span>Total: {allUsers.length} Karyawan</span>
            </div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden overflow-x-auto shadow-sm">
          <table className="w-full text-left min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-sm uppercase">
                <th className="px-6 py-4 font-medium">Nama</th>
                <th className="px-6 py-4 font-medium">Email</th>
                <th className="px-6 py-4 font-medium">Jabatan / Role</th>
                <th className="px-6 py-4 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredUsers.map(u => (
                <tr key={u.uid} className="text-slate-900 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold">{u.displayName}</td>
                  <td className="px-6 py-4 text-slate-500">{u.email}</td>
                  <td className="px-6 py-4">
                    {(profile?.role === 'admin' || profile?.role === 'super_admin') && u.uid !== user?.uid ? (
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUserRole(u.uid, e.target.value as UserRole)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1 text-xs text-slate-900 focus:outline-none focus:border-yellow-500"
                      >
                        <option value="operator">Operator</option>
                        <option value="mechanic">Mekanik</option>
                        <option value="logistic">Logistik</option>
                        <option value="boss">Boss</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    ) : (
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        u.role === 'admin' || u.role === 'super_admin' ? 'bg-rose-100 text-rose-600' :
                        u.role === 'operator' ? 'bg-emerald-100 text-emerald-600' :
                        u.role === 'mechanic' ? 'bg-blue-100 text-blue-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {u.role.replace('_', ' ')}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {(profile?.role === 'admin' || profile?.role === 'super_admin') && u.uid !== user?.uid ? (
                      <button
                        onClick={() => handleDeleteUser(u.uid)}
                        className="flex items-center gap-2 text-rose-600 hover:text-rose-500 transition-colors text-sm font-bold"
                      >
                        <Trash2 size={16} />
                        Hapus
                      </button>
                    ) : (
                      <span className="flex items-center gap-2 text-emerald-600 text-sm">
                        <div className="w-2 h-2 bg-emerald-600 rounded-full"></div>
                        Terdaftar
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-400 italic">
                    Karyawan tidak ditemukan...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };
  const renderFuel = () => {
    const filteredFuel = fuelLogs.filter(log => {
      const unitCode = units.find(u => u.id === log.unitId)?.code || log.unitId;
      const searchLower = globalSearchQuery.toLowerCase();
      return unitCode.toLowerCase().includes(searchLower) || 
             log.recordedBy.toLowerCase().includes(searchLower);
    });

    const avgFuelRatio = fuelLogs.length > 0 
      ? (fuelLogs.reduce((sum, log) => sum + (log.amount / (log.hm || 1)), 0) / fuelLogs.length).toFixed(2)
      : "0.00";

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Manajemen BBM</h2>
          <button 
            onClick={() => setIsFuelModalOpen(true)}
            className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
          >
            <Plus size={20} /> Catat Pengisian
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="w-full text-left min-w-[500px]">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase">
                  <th className="px-6 py-4 font-medium">Unit</th>
                  <th className="px-6 py-4 font-medium">Jumlah</th>
                  <th className="px-6 py-4 font-medium">HM</th>
                  <th className="px-6 py-4 font-medium">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredFuel.map(log => (
                  <tr key={log.id} className="text-slate-900 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold">{units.find(u => u.id === log.unitId)?.code || log.unitId}</td>
                    <td className="px-6 py-4 text-emerald-600 font-bold">{log.amount} L</td>
                    <td className="px-6 py-4 text-slate-600">{log.hm} HM</td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{format(new Date(log.timestamp), 'dd MMM HH:mm')}</td>
                  </tr>
                ))}
                {filteredFuel.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-slate-400 italic">Data tidak ditemukan...</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Analisis Fuel Ratio</h3>
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-slate-500 text-xs uppercase font-bold mb-1">Rata-rata Fuel Ratio</p>
              <p className="text-2xl font-bold text-slate-900">{avgFuelRatio} L/HM</p>
            </div>
            {fuelLogs.length > 0 ? (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-emerald-600 text-xs uppercase font-bold mb-1">Status Efisiensi</p>
                <p className="text-sm text-slate-600">Konsumsi BBM terpantau stabil berdasarkan data aktual.</p>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-slate-400 text-xs uppercase font-bold mb-1">Status Efisiensi</p>
                <p className="text-sm text-slate-400 italic">Belum ada data pengisian.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fuel Modal */}
      <AnimatePresence>
        {isFuelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Catat Pengisian BBM</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Ketik Kode Unit</label>
                  <input 
                    list="unit-list"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="Contoh: DT-01"
                    onChange={e => {
                      const selectedUnit = units.find(u => u.code === e.target.value);
                      setNewFuel({...newFuel, unitId: selectedUnit ? selectedUnit.id : e.target.value});
                    }}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Jumlah Liter</label>
                  <input 
                    type="number" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="0"
                    onChange={e => setNewFuel({...newFuel, amount: parseFloat(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">HM Saat Ini</label>
                  <input 
                    type="number" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="0"
                    onChange={e => setNewFuel({...newFuel, hm: parseFloat(e.target.value)})}
                  />
                </div>
                <div className="flex gap-4">
                  <button onClick={() => setIsFuelModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                  <button onClick={handleAddFuel} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderReports = () => {
    const filteredReports = reports.filter(r => {
      const searchLower = globalSearchQuery.toLowerCase();
      return r.title.toLowerCase().includes(searchLower) || 
             r.content.toLowerCase().includes(searchLower) ||
             r.senderName.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Laporan Karyawan</h2>
          <button 
            onClick={() => setIsReportModalOpen(true)}
            className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
          >
            <Plus size={20} /> Buat Laporan
          </button>
        </div>
        
        <div className="grid grid-cols-1 gap-6">
          {filteredReports.map(report => (
            <div key={report.id} className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${
                    report.category === 'incident' ? 'bg-rose-50 text-rose-600' :
                    report.category === 'safety' ? 'bg-amber-50 text-amber-600' :
                    'bg-blue-50 text-blue-600'
                  }`}>
                    <MessageSquare size={24} />
                  </div>
                  <div>
                    <h3 className="text-slate-900 font-bold text-lg">{report.title}</h3>
                    <p className="text-slate-500 text-sm">Oleh: {report.senderName} • {format(new Date(report.timestamp), 'dd MMM yyyy HH:mm')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    report.status === 'unread' ? 'bg-rose-50 text-rose-600' :
                    report.status === 'read' ? 'bg-blue-50 text-blue-600' :
                    'bg-emerald-50 text-emerald-600'
                  }`}>
                    {report.status}
                  </span>
                  {(profile?.role === 'admin' || profile?.role === 'super_admin' || profile?.role === 'boss') && report.status !== 'resolved' && (
                    <button 
                      onClick={() => handleUpdateReportStatus(report.id, report.status === 'unread' ? 'read' : 'resolved')}
                      className="p-2 bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                    >
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-slate-700 whitespace-pre-wrap">{report.content}</p>
              {report.imageUrl && (
                <div className="mt-4 rounded-xl overflow-hidden border border-slate-200">
                  <img src={report.imageUrl} alt="Lampiran" className="w-full h-48 object-cover" referrerPolicy="no-referrer" />
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                <span className="text-[10px] font-bold uppercase px-2 py-1 bg-slate-50 text-slate-500 rounded">
                  Kategori: {report.category}
                </span>
                {report.gps && (
                  <a 
                    href={`https://www.google.com/maps?q=${report.gps.lat},${report.gps.lng}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold uppercase px-2 py-1 bg-emerald-50 text-emerald-600 rounded flex items-center gap-1 hover:bg-emerald-100 transition-colors"
                  >
                    <MapPin size={10} /> Lihat Lokasi
                  </a>
                )}
              </div>
            </div>
          ))}
          {filteredReports.length === 0 && (
            <div className="py-20 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <MessageSquare className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500">Laporan tidak ditemukan.</p>
            </div>
          )}
        </div>

      {/* Report Modal */}
      <AnimatePresence>
        {isReportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Buat Laporan Baru</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Judul Laporan</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    placeholder="Contoh: Insiden di Pit A"
                    value={newReport.title || ''}
                    onChange={e => setNewReport({...newReport, title: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Kategori</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newReport.category}
                    onChange={e => setNewReport({...newReport, category: e.target.value as any})}
                  >
                    <option value="incident">Insiden</option>
                    <option value="safety">Safety</option>
                    <option value="operational">Operasional</option>
                    <option value="other">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Isi Laporan</label>
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 h-32 resize-none focus:outline-none focus:border-yellow-500"
                    placeholder="Jelaskan detail laporan Anda..."
                    value={newReport.content || ''}
                    onChange={e => setNewReport({...newReport, content: e.target.value})}
                  ></textarea>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={async () => {
                      const loc = await getLocation();
                      if (loc) setNewReport({...newReport, gps: loc});
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium transition-colors ${newReport.gps ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    <MapPin size={14} /> {newReport.gps ? 'Lokasi Tersemat' : 'Ambil GPS'}
                  </button>
                  <label className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer transition-colors ${newReport.imageUrl ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
                    <Camera size={14} /> {newReport.imageUrl ? 'Foto Diambil' : 'Ambil Foto'}
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment" 
                      className="hidden" 
                      onChange={(e) => handleCaptureImage(e, (base64) => setNewReport({...newReport, imageUrl: base64}))}
                    />
                  </label>
                </div>
                <div className="flex gap-4 mt-8">
                  <button onClick={() => setIsReportModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                  <button onClick={handleAddReport} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Kirim Laporan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderTyre = () => {
    const filteredTyres = tyres.filter(t => {
      const searchLower = globalSearchQuery.toLowerCase();
      return t.serialNumber.toLowerCase().includes(searchLower) || 
             t.brand.toLowerCase().includes(searchLower);
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-900">Tyre Management</h2>
          {(profile?.role === 'mechanic' || profile?.role === 'admin' || profile?.role === 'super_admin') && (
            <button 
              onClick={() => {
                setEditingTyreId(null);
                setNewTyre({ status: 'active', condition: 100 });
                setIsTyreModalOpen(true);
              }}
              className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-yellow-600 transition-colors font-bold shadow-lg shadow-yellow-500/20"
            >
              <Plus size={20} /> Registrasi Ban
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTyres.map(tyre => (
            <div key={tyre.id} className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                  <CircleDot size={24} />
                </div>
                <div className="flex gap-2">
                  {(profile?.role === 'mechanic' || profile?.role === 'admin' || profile?.role === 'super_admin') && (
                    <button 
                      onClick={() => {
                        setEditingTyreId(tyre.id);
                        setNewTyre(tyre);
                        setIsTyreModalOpen(true);
                      }}
                      className="p-1.5 bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                    >
                      <Settings size={14} />
                    </button>
                  )}
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                    tyre.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {tyre.status}
                  </span>
                </div>
              </div>
              <h3 className="text-slate-900 font-bold mb-1">{tyre.serialNumber}</h3>
              <p className="text-slate-500 text-xs mb-4">{tyre.brand} - Posisi: {tyre.position || 'Gudang'}</p>
              {tyre.unitId && (
                <div className="flex items-center gap-2 mb-4 text-xs text-emerald-600">
                  <Truck size={14} />
                  <span>Terpasang di: {units.find(u => u.id === tyre.unitId)?.code || 'Unit'}</span>
                </div>
              )}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Kondisi (Tread Depth)</span>
                  <span className="text-slate-900 font-medium">{tyre.condition}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200">
                  <div 
                    className={`h-full ${tyre.condition < 30 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                    style={{ width: `${tyre.condition}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
          {filteredTyres.length === 0 && (
            <div className="col-span-full py-20 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <CircleDot className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500">Ban tidak ditemukan.</p>
            </div>
          )}
        </div>

      {/* Tyre Modal */}
      <AnimatePresence>
        {isTyreModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">{editingTyreId ? 'Update / Rotasi Ban' : 'Registrasi Ban Baru'}</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Serial Number</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      value={newTyre.serialNumber || ''}
                      onChange={e => setNewTyre({...newTyre, serialNumber: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-sm mb-1">Merk</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                      value={newTyre.brand || ''}
                      onChange={e => setNewTyre({...newTyre, brand: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Unit (Kosongkan jika di Gudang)</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newTyre.unitId || ''}
                    onChange={e => setNewTyre({...newTyre, unitId: e.target.value || undefined})}
                  >
                    <option value="">-- Di Gudang --</option>
                    {units.map(u => (
                      <option key={u.id} value={u.id}>{u.code} - {u.model}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Posisi Pasang</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newTyre.position || ''}
                    onChange={e => setNewTyre({...newTyre, position: e.target.value})}
                  >
                    <option value="">-- Pilih Posisi --</option>
                    <option value="Front Left">Front Left</option>
                    <option value="Front Right">Front Right</option>
                    <option value="Rear Left Outer">Rear Left Outer</option>
                    <option value="Rear Left Inner">Rear Left Inner</option>
                    <option value="Rear Right Outer">Rear Right Outer</option>
                    <option value="Rear Right Inner">Rear Right Inner</option>
                    <option value="Spare">Spare / Gudang</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Kondisi (%)</label>
                  <input 
                    type="number" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newTyre.condition || 0}
                    onChange={e => setNewTyre({...newTyre, condition: parseInt(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-sm mb-1">Status</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 focus:outline-none focus:border-yellow-500"
                    value={newTyre.status || 'active'}
                    onChange={e => setNewTyre({...newTyre, status: e.target.value as any})}
                  >
                    <option value="active">Aktif</option>
                    <option value="retread">Vulkanisir (Retread)</option>
                    <option value="scrap">Afkir (Scrap)</option>
                  </select>
                </div>
                <div className="flex gap-4 mt-8">
                  <button onClick={() => setIsTyreModalOpen(false)} className="flex-1 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors font-medium">Batal</button>
                  <button onClick={handleAddTyre} className="flex-1 py-3 rounded-xl bg-yellow-500 text-slate-950 font-bold hover:bg-yellow-600 transition-colors shadow-lg shadow-yellow-500/20">Simpan</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'admin', 'boss'] },
    { id: 'units', label: 'Unit Master', icon: Truck, roles: ['super_admin', 'admin', 'mechanic', 'operator'] },
    { id: 'p2h', label: 'P2H Digital', icon: ClipboardCheck, roles: ['super_admin', 'admin', 'operator', 'mechanic'] },
    { id: 'production', label: 'Produksi', icon: TrendingUp, roles: ['super_admin', 'admin', 'operator'] },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench, roles: ['super_admin', 'admin', 'mechanic', 'operator', 'boss'] },
    { id: 'inventory', label: 'Gudang', icon: Package, roles: ['super_admin', 'admin', 'logistic'] },
    { id: 'fuel', label: 'BBM', icon: Fuel, roles: ['super_admin', 'admin', 'logistic', 'operator'] },
    { id: 'tyre', label: 'Tyre Mgmt', icon: CircleDot, roles: ['super_admin', 'admin', 'mechanic'] },
    { id: 'reports', label: 'Laporan', icon: MessageSquare, roles: ['super_admin', 'admin', 'boss', 'operator', 'mechanic', 'logistic'] },
    { id: 'users', label: 'Karyawan', icon: Users, roles: ['super_admin', 'admin'] },
  ];

  const filteredTabs = tabs.filter(tab => profile && tab.roles.includes(profile.role));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className="fixed lg:static z-50 w-72 h-screen bg-white border-r border-slate-200 p-6 flex flex-col shadow-sm"
          >
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-yellow-500">
                  <HardHat size={24} className="fill-yellow-500" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">GaPeRo</h1>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-500">
                <X size={24} />
              </button>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto pr-2 custom-scrollbar">
              {filteredTabs.map(tab => (
                <SidebarItem
                  key={tab.id}
                  icon={tab.icon}
                  label={tab.label}
                  active={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                />
              ))}
            </nav>

            <div className="mt-auto pt-6 border-t border-slate-200">
              <div className="flex items-center gap-3 mb-6 px-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" />
                  ) : (
                    <Users size={20} className="text-slate-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{user.displayName}</p>
                  <p className="text-xs text-slate-500 capitalize">{profile?.role.replace('_', ' ')}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut size={20} />
                <span className="font-medium">Keluar</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto bg-slate-50">
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200 px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="text-slate-500 hover:text-slate-900">
                <Menu size={24} />
              </button>
            )}
            <h2 className="text-lg font-bold text-slate-900 capitalize">{activeTab.replace('_', ' ')}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span>{isOnline ? 'Online' : 'Offline Mode (Caching)'}</span>
            </div>
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Cari data..."
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                className="bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-yellow-500 transition-colors w-64 text-slate-900"
              />
            </div>
            <button className="p-2 text-slate-500 hover:text-slate-900 transition-colors relative">
              <Settings size={20} />
            </button>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && renderDashboard()}
              {activeTab === 'units' && renderUnits()}
              {activeTab === 'p2h' && renderP2H()}
              {activeTab === 'production' && renderProduction()}
              {activeTab === 'inventory' && renderInventory()}
              {activeTab === 'maintenance' && renderMaintenance()}
              {activeTab === 'fuel' && renderFuel()}
              {activeTab === 'tyre' && renderTyre()}
              {activeTab === 'reports' && renderReports()}
              {activeTab === 'users' && renderUsers()}
              {/* Other tabs would be implemented similarly */}
              {['settings', 'inventory', 'maintenance', 'tyre', 'reports'].includes(activeTab) && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
                    <Clock size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Segera Hadir</h3>
                  <p className="text-slate-500 max-w-md">Modul {activeTab} sedang dalam pengembangan untuk versi lengkap GaPeRo.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <datalist id="unit-list">
        {units.map(u => (
          <option key={u.id} value={u.code} />
        ))}
      </datalist>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
}
