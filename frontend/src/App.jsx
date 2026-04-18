import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Marketplace from './pages/Marketplace';
import SellerDashboard from './pages/SellerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ProductView from './pages/ProductView';
import { getCurrentUser } from './api';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/market" />} />
            <Route path="/market" element={<Marketplace />} />
            <Route path="/product/:id" element={<ProductView />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/seller" element={<SellerDashboard />} />
            <Route path="/admin" element={
              getCurrentUser()?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/market" />
            } />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
