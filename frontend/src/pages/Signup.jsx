import { useState } from 'react';
import { api } from '../api';
import { useNavigate, Link } from 'react-router-dom';

export default function Signup() {
  const [formData, setFormData] = useState({ username: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/signup', formData);
      localStorage.setItem('token', res.data.access_token);
      
      if (formData.role === 'admin') navigate('/admin');
      else if (formData.role === 'seller') navigate('/seller');
      else navigate('/market');
      
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.detail || 'Signup failed');
    }
  };

  return (
    <div className="flex justify-center items-center mt-20">
      <div className="glass-panel p-8 w-full max-w-md">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent mb-6 text-center">Create Account</h2>
        {error && <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-slate-400 mb-1 block">Username</label>
            <input type="text" value={formData.username} onChange={e=>setFormData({...formData, username: e.target.value})} 
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" required/>
          </div>
          <div>
            <label className="text-sm text-slate-400 mb-1 block">Password</label>
            <input type="password" value={formData.password} onChange={e=>setFormData({...formData, password: e.target.value})} 
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" required/>
          </div>
          <div>
            <label className="text-sm text-slate-400 mb-1 block">I am a...</label>
            <select value={formData.role} onChange={e=>setFormData({...formData, role: e.target.value})}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-slate-200">
              <option value="customer">Customer (Buy & Review)</option>
              <option value="seller">Seller (List Products)</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          
          <button type="submit" className="mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg shadow-emerald-500/20 transition-all active:scale-95">
            Sign Up
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account? <Link to="/login" className="text-emerald-400 hover:text-emerald-300">Log in</Link>
        </p>
      </div>
    </div>
  );
}
