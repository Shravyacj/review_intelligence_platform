import { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import { ShieldAlert, Activity, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({ title: '', description: '', price: '', image_url: '' });
  const [warningCount, setWarningCount] = useState(0);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = () => {
    api.get('/auth/me').then(me => {
       const wc = me.data.warning_count || 0;
       setWarningCount(wc);
       api.get(`/products/seller/${me.data.id}`).then(res => setProducts(res.data));
       
       // If seller is warned, explicitly query their analytics to reveal trends/recommendations
       if (wc > 0) {
          api.get(`/admin/analytics/${me.data.id}`)
            .then(res => setAnalytics(res.data))
            .catch(err => console.error("Could not fetch seller analytics:", err));
       }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/products/', { ...formData, price: Number(formData.price) });
      setFormData({ title: '', description: '', price: '', image_url: '' });
      loadProducts();
    } catch (err) {
      alert("Error adding product");
    }
  };

  const graphData = useMemo(() => {
    if (!analytics?.analysis) return [];
    
    const counts = {};
    analytics.analysis.forEach(r => {
      if (r.aspects && r.aspects.length > 0) {
        r.aspects.forEach(a => {
           const feature = a.aspect;
           const sent = a.sentiment || r.overall_sentiment;
           if (!counts[feature]) counts[feature] = { feature: feature, positive: 0, negative: 0, neutral: 0 };
           if (['positive', 'negative', 'neutral'].includes(sent)) {
              counts[feature][sent]++;
           }
        });
      } else {
         const feature = "general";
         const sent = r.overall_sentiment;
         if (!counts[feature]) counts[feature] = { feature: feature, positive: 0, negative: 0, neutral: 0 };
         if (['positive', 'negative', 'neutral'].includes(sent)) {
            counts[feature][sent]++;
         }
      }
    });

    return Object.values(counts);
  }, [analytics]);

  const trends = analytics?.trends?.emerging_issues || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8 fade-in duration-500">
      
      {warningCount > 0 && (
        <div className="bg-red-500/10 border-l-4 border-red-500 rounded-r-xl flex items-start gap-4 shadow-lg shadow-red-500/5 p-6 animate-in fade-in slide-in-from-top-4">
          <ShieldAlert className="w-8 h-8 text-red-400 shrink-0 mt-1"/>
          <div className="w-full">
            <h3 className="text-red-400 font-bold text-xl mb-2">Automatic Penalty Notice</h3>
            <p className="text-sm text-red-300 leading-relaxed max-w-3xl">
              <strong>AUTOMATICALLY TRIGGERED:</strong> Your account has accumulated <strong className="text-white text-base mx-1 bg-red-500/20 px-2 py-0.5 rounded">{warningCount}</strong> warning(s) because algorithmically detected negative defects have exceeded the 50% severity threshold limit. 
              Please review the algorithmic breakdown of your sentiment trajectory below. You must resolve these qualitative defects to maintain selling privileges.
            </p>
            
            {analytics && (
              <div className="mt-8 border-t border-red-500/20 pt-6">

                {/* Sentiment Percentiles */}
                {analytics.percentages && (
                <div className="mb-6 bg-slate-900/50 p-4 border border-slate-700/50 rounded-lg flex items-center justify-between">
                   <div className="text-emerald-400 font-bold">Positive Base: {analytics.percentages.positive}%</div>
                   <div className="text-red-400 font-bold">Negative Base: {analytics.percentages.negative}%</div>
                   <div className="text-purple-400 font-bold">Sarcastic Tone: {analytics.percentages.sarcastic}%</div>
                </div>
                )}
                
                {/* Actionable Recommendations */}
                <h4 className="text-amber-400 font-bold flex items-center gap-2 mb-4 text-sm uppercase tracking-wide">
                   <AlertTriangle className="w-4 h-4" /> Trend Analysis & Hardware/Software Recommendations
                </h4>
                {trends.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6 mb-6">
                    {trends.map((t, i) => (
                      <div key={i} className="bg-slate-900/60 p-5 rounded-xl border border-red-500/30">
                        <div className="flex justify-between items-center mb-3 border-b border-slate-700/50 pb-2">
                           <span className="font-bold text-slate-200 capitalize text-lg flex items-center gap-2"><Activity className="w-4 h-4 text-blue-400"/> {t.aspect} Sentiment Collapse</span>
                           <span className="text-[10px] bg-red-500/20 text-red-300 px-3 py-1 rounded-full uppercase tracking-widest font-bold">{t.severity}</span>
                        </div>
                        
                        <div className="mb-4">
                           <h5 className="text-xs uppercase tracking-widest text-slate-500 font-bold mb-2">Trend Analysis</h5>
                           <p className="text-sm text-slate-300 leading-relaxed">{t.trend_finding || t.recommendation}</p>
                           {t.timeline_alert && (
                             <div className="mt-2 text-[10px] text-amber-300 bg-amber-500/10 px-2 py-1 rounded inline-block">🕒 {t.timeline_alert}</div>
                           )}
                        </div>

                        {t.real_world_fixes && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-700/30">
                           <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
                              <h6 className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold mb-1 flex items-center gap-1">🔧 Hardware Recommendation</h6>
                              <p className="text-xs text-slate-300">{t.real_world_fixes.hardware}</p>
                           </div>
                           <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
                              <h6 className="text-[10px] uppercase tracking-widest text-blue-400 font-bold mb-1 flex items-center gap-1">💻 Software Recommendation</h6>
                              <p className="text-xs text-slate-300">{t.real_world_fixes.software}</p>
                           </div>
                        </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-400 mb-6 bg-emerald-500/10 p-3 rounded border border-emerald-500/20 font-medium">No active severe feature alerts detected in recent batch. Continue monitoring.</p>
                )}

                {/* Trend Analysis Graph */}
                <h4 className="text-blue-400 font-bold flex items-center gap-2 mb-4 text-sm uppercase tracking-wide">
                   <Activity className="w-4 h-4" /> Feature Sentiment Breakdown
                </h4>
                <div className="h-64 w-full bg-slate-900/60 rounded-xl border border-red-500/20 p-4 mb-6">
                  {graphData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={graphData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                        <XAxis dataKey="feature" stroke="#94a3b8" fontSize={11} tickMargin={8} style={{textTransform: 'capitalize'}} />
                        <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }} />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                        <Bar dataKey="positive" fill="#34d399" name="Positive Reviews" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="negative" fill="#f87171" name="Negative Anomalies" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm p-4">
                       <p className="mb-2">Waiting for sufficient review density to generate trajectory graph.</p>
                       <div className="w-full max-w-lg mt-2">
                           <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center mb-2">Latest Comments:</div>
                           {(analytics?.analysis || []).slice(-2).reverse().map((r, i) => (
                              <div key={i} className="bg-slate-800/50 p-2 rounded-md border border-slate-700/50 text-xs italic mb-2 text-slate-400 line-clamp-2">
                                "{r.review_text}"
                              </div>
                           ))}
                       </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
        <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">Seller Hub</h1>
        <div className="text-sm text-slate-400">Total Listings: <span className="text-slate-100 font-bold">{products.length}</span></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 sticky top-24 border-t-4 border-t-emerald-500">
            <h2 className="text-xl font-bold mb-6 text-slate-100">List New Product</h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1 block">Title</label>
                <input type="text" placeholder="Product Title" required value={formData.title} onChange={e=>setFormData({...formData, title: e.target.value})} className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all shadow-inner" />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1 block">Description</label>
                <textarea placeholder="Describe features objectively" required value={formData.description} onChange={e=>setFormData({...formData, description: e.target.value})} className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all shadow-inner resize-none h-24" />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1 block">Price ($)</label>
                <input type="number" step="0.01" placeholder="0.00" required value={formData.price} onChange={e=>setFormData({...formData, price: e.target.value})} className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all shadow-inner" />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1 block">Photo URL</label>
                <input type="url" placeholder="https://..." value={formData.image_url} onChange={e=>setFormData({...formData, image_url: e.target.value})} className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all shadow-inner" />
              </div>
              <button type="submit" className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold py-3.5 mt-2 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all">Publish Listing</button>
            </form>
          </div>
        </div>
        
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold mb-6 text-slate-200">Your Active Products</h2>
          <div className="space-y-4">
            {products.map(p => (
               <div key={p.id} className="glass-panel p-5 flex flex-col md:flex-row gap-6 items-center hover:shadow-emerald-500/5 transition-shadow">
                  <div className="w-full md:w-32 h-32 bg-slate-900 rounded-lg shrink-0 overflow-hidden relative border border-slate-700/50">
                    {p.image_url ? (
                        <img src={p.image_url} alt={p.title} className="absolute inset-0 w-full h-full object-cover hover:scale-110 transition-transform duration-700"/>
                    ) : (
                        <div className="flex items-center justify-center h-full text-xs text-slate-500">No Image</div>
                    )}
                  </div>
                  <div className="flex-1 w-full text-center md:text-left">
                    <h3 className="text-xl font-bold text-slate-100 mb-1">{p.title}</h3>
                    <div className="text-emerald-400 font-black mb-2 text-lg drop-shadow-sm">${p.price.toFixed(2)}</div>
                    <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">{p.description}</p>
                  </div>
               </div>
            ))}
            {products.length === 0 && <div className="text-slate-500 py-16 text-center bg-slate-800/30 border border-slate-700/50 border-dashed rounded-xl shadow-inner font-medium">You have not listed any products yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
