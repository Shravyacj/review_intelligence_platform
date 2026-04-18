import { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import { ShieldAlert, Trash2, Upload, FileSpreadsheet, Download, Filter, MessageSquareWarning, UserX, Activity, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('live'); 
  const [sellers, setSellers] = useState([]);
  
  // Specific Seller Analytics State
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [sellerAnalytics, setSellerAnalytics] = useState(null);

  // Offline Batch State
  const [file, setFile] = useState(null);
  const [pastedText, setPastedText] = useState("");
  const [customFeatures, setCustomFeatures] = useState("");
  const [offlineResult, setOfflineResult] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/admin/analytics');
      setAnalytics(res.data);
      const sRes = await api.get('/admin/sellers');
      setSellers(sRes.data);
      if (selectedSeller) {
         const sellerRefetch = await api.get(`/admin/analytics/${selectedSeller.id}`);
         setSellerAnalytics(sellerRefetch.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
       setLoading(false);
    }
  };

  const handleSelectSeller = async (s) => {
    if (selectedSeller?.id === s.id) {
       setSelectedSeller(null);
       setSellerAnalytics(null);
       return;
    }
    setSelectedSeller(s);
    try {
      const res = await api.get(`/admin/analytics/${s.id}`);
      setSellerAnalytics(res.data);
    } catch(e) {
      console.error("Failed to load seller analytics");
    }
  };

  const handleDeleteSeller = async (e, s_id) => {
    e.stopPropagation();
    if(window.confirm(`Are you sure you want to permanently delete seller ID ${s_id}?`)) {
      try {
        await api.delete(`/admin/sellers/${s_id}`);
        if(selectedSeller?.id === s_id) setSelectedSeller(null);
        fetchData();
      } catch(err) {
         alert("Failed to delete.");
      }
    }
  };
  
  const handleWarnSeller = async (e, s_id) => {
    e.stopPropagation();
    try {
      await api.post(`/admin/sellers/${s_id}/warn`);
      alert("Official Warning Dispatched.");
      fetchData();
    } catch(err) {
       alert("Failed to warn.");
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file && !pastedText) return;
    setBatchLoading(true);
    const fd = new FormData();
    
    if (file) {
      fd.append('file', file);
    } else {
      const blob = new Blob([pastedText], { type: 'text/plain' });
      const filename = pastedText.trim().startsWith('{') || pastedText.trim().startsWith('[') ? 'pasted.json' : 'pasted.csv';
      fd.append('file', blob, filename);
    }
    
    if (customFeatures.trim()) {
      fd.append('custom_features', customFeatures.trim());
    }
    
    try {
      const res = await api.post('/admin/analyze-batch', fd);
      setOfflineResult(res.data);
    } catch(err) {
      alert("Error parsing: " + (err.response?.data?.detail || err.message));
    } finally {
      setBatchLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if(!offlineResult) return;
    const blob = new Blob([JSON.stringify(offlineResult, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Hackathon_Analysis_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentData = selectedSeller ? sellerAnalytics : analytics;
  
  const graphData = useMemo(() => {
    if (!currentData?.analysis) return [];
    
    const counts = {};
    currentData.analysis.forEach(r => {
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
  }, [currentData]);

  const productComparisonData = useMemo(() => {
    if (!offlineResult?.analysis) return [];
    const counts = {};
    offlineResult.analysis.forEach(r => {
      if (r.aspects && r.aspects.length > 0) {
        r.aspects.forEach(a => {
           const feature = a.aspect;
           const sent = a.sentiment || r.overall_sentiment;
           if (!counts[feature]) counts[feature] = { category: feature, positive: 0, negative: 0, neutral: 0 };
           if (['positive', 'negative', 'neutral'].includes(sent)) {
              counts[feature][sent]++;
           }
        });
      } else {
         const cat = r.product_category || "General";
         if(!counts[cat]) counts[cat] = { category: cat, positive: 0, negative: 0, neutral: 0 };
         const sent = r.overall_sentiment;
         if (['positive', 'negative', 'neutral'].includes(sent)) {
            counts[cat][sent]++;
         }
      }
    });
    return Object.values(counts);
  }, [offlineResult]);

  if (loading) return <div className="mt-32 text-center animate-pulse text-indigo-400 font-bold text-xl">Loading Intelligence Engine...</div>;

  const trends = currentData?.trends?.emerging_issues || [];

  return (
    <div className="max-w-7xl mx-auto space-y-8 fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-700/50 pb-6">
        <div>
           <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400 mb-2">Platform Control Center</h1>
           <p className="text-slate-400 text-sm">Monitor live feeds, enforce seller policies, and compute algorithmic offline batches.</p>
           <div className="flex gap-4 mt-6">
             <button onClick={() => setTab('live')} className={`px-5 py-2.5 rounded-lg font-bold transition-all ${tab === 'live' ? 'bg-indigo-500 shadow-lg shadow-indigo-500/20 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 shadow-sm'}`}>Live Administration</button>
             <button onClick={() => setTab('batch')} className={`px-5 py-2.5 rounded-lg font-bold transition-all ${tab === 'batch' ? 'bg-orange-500 shadow-lg shadow-orange-500/20 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 shadow-sm'}`}>Offline Batch Tester</button>
           </div>
        </div>
        {tab === 'live' && <button onClick={fetchData} className="px-5 py-2.5 border border-slate-600 bg-slate-800/80 hover:bg-slate-700 rounded-lg text-sm font-bold text-slate-200 shadow-md active:scale-95 transition-all outline-none">Refresh Hub Data</button>}
      </div>

      {tab === 'live' ? (
        <div className="space-y-6">
           
           {/* Sentiment Percentages Distribution */}
           {currentData?.percentages && (
           <div className="flex gap-4 p-4 border border-slate-700/50 bg-slate-900/50 rounded-xl justify-between animate-in fade-in shrink-0">
              <div className="flex-1 flex flex-col items-center">
                  <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Total Positive</span>
                  <span className="text-3xl font-black text-emerald-400">{currentData.percentages.positive}%</span>
              </div>
              <div className="w-px bg-slate-700/50"></div>
              <div className="flex-1 flex flex-col items-center">
                  <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Total Negative</span>
                  <span className="text-3xl font-black text-red-400">{currentData.percentages.negative}%</span>
              </div>
              <div className="w-px bg-slate-700/50"></div>
              <div className="flex-1 flex flex-col items-center">
                  <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Human Review (Sarcastic)</span>
                  <span className="text-3xl font-black text-purple-400">{currentData.percentages.sarcastic}%</span>
              </div>
           </div>
           )}

           {/* Top Layer: Global/Targeted Metrics & Chart */}
           <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Sellers Action Panel */}
              <div className="glass-panel p-6 flex flex-col h-full border-t-4 border-t-rose-500">
                <h2 className="text-xl font-bold mb-4 text-slate-100 flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-rose-400"/> Enforcement Actions</h2>
                <p className="text-xs text-slate-400 mb-4 bg-slate-900/50 p-2 rounded">Click any seller to isolate their specific metric signatures and live comments.</p>
                <div className="space-y-2 overflow-y-auto pr-2 flex-grow max-h-[350px]">
                  {sellers.map(s => (
                    <div key={s.id} onClick={() => handleSelectSeller(s)} className={`cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all ${selectedSeller?.id === s.id ? 'bg-blue-500/20 border-blue-400/50 shadow-inner' : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'}`}>
                       <div>
                          <div className="font-bold text-slate-200 tracking-wider text-sm flex items-center gap-2">@{s.username}</div>
                          {s.warnings > 0 ? (
                            <span className="text-[10px] text-red-300 font-bold bg-red-500/20 px-2 py-0.5 rounded mt-1 inline-block uppercase tracking-wider">Violations: {s.warnings}</span>
                          ) : (
                            <span className="text-[10px] text-emerald-300 font-bold bg-emerald-500/20 px-2 py-0.5 rounded mt-1 inline-block uppercase tracking-wider">Status: Clear</span>
                          )}
                       </div>
                       <div className="flex gap-1.5 shrink-0">
                          <button onClick={(e)=>handleWarnSeller(e, s.id)} className="bg-amber-500/10 text-amber-400 hover:bg-amber-500/30 border border-amber-500/20 p-2 rounded-lg transition-all" title="Warn"><MessageSquareWarning className="w-4 h-4"/></button>
                          <button onClick={(e)=>handleDeleteSeller(e, s.id)} className="bg-red-500/10 text-red-400 hover:bg-red-500/30 border border-red-500/20 p-2 rounded-lg transition-all" title="Delete"><UserX className="w-4 h-4"/></button>
                       </div>
                    </div>
                  ))}
                  {sellers.length === 0 && <p className="text-slate-500 text-sm">No sellers active.</p>}
                </div>
              </div>

              {/* Graphical Analysis */}
              <div className="glass-panel p-6 border-t-4 border-t-blue-500 drop-shadow-lg xl:col-span-2">
                 <div className="flex items-start justify-between mb-6">
                    <div>
                       <h2 className="text-xl font-bold flex items-center gap-2 text-blue-100">
                          <Activity className="w-5 h-5 text-blue-400"/> 
                          {selectedSeller ? `Metrics for @${selectedSeller.username}` : `Global System Trends`}
                       </h2>
                       <p className="text-sm text-slate-400 mt-1">
                          Analyzing <strong className="text-indigo-300">{currentData?.total_reviews || 0}</strong> verified reviews. Graphing aspect sentiments.
                       </p>
                    </div>
                    {selectedSeller && (
                       <button onClick={() => {setSelectedSeller(null); setSellerAnalytics(null)}} className="bg-slate-700/50 hover:bg-slate-600 text-xs px-3 py-1.5 rounded-full text-slate-300 font-bold transition-all shadow-sm">
                          Clear Filter
                       </button>
                    )}
                 </div>

                 {/* Trend Graph */}
                 <div className="h-64 w-full bg-slate-900/40 rounded-xl border border-slate-700/50 p-4 shadow-inner mb-6">
                    {graphData.length > 0 ? (
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={graphData}>
                           <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                           <XAxis dataKey="feature" stroke="#94a3b8" fontSize={11} tickMargin={8} style={{textTransform: 'capitalize'}} />
                           <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                           <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '10px' }}
                              itemStyle={{ fontWeight: 'bold' }}
                           />
                           <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }}/>
                           <Bar dataKey="positive" fill="#34d399" name="Positive" radius={[4, 4, 0, 0]} />
                           <Bar dataKey="negative" fill="#f87171" name="Negative" radius={[4, 4, 0, 0]} />
                           <Bar dataKey="neutral" fill="#94a3b8" name="Neutral" radius={[4, 4, 0, 0]} />
                         </BarChart>
                       </ResponsiveContainer>
                    ) : (
                       <div className="h-full flex flex-col items-center justify-center text-slate-400 p-4">
                          <p className="font-medium text-sm mb-3">No sentiment variations or graph data available yet.</p>
                          <div className="w-full max-w-lg mt-2 space-y-2">
                             <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center">Recent Raw Comments:</div>
                             {(currentData?.analysis || []).slice(-2).reverse().map((r, i) => (
                               <div key={i} className="bg-slate-800/80 p-2 rounded-md border border-slate-700/50 text-xs italic">
                                 "{r.review_text}"
                               </div>
                             ))}
                             {(currentData?.analysis || []).length === 0 && <div className="text-xs text-center border-dashed border border-slate-700 rounded py-2 opacity-50">No customer comments exist.</div>}
                          </div>
                       </div>
                    )}
                 </div>

                 {/* Algorithmic Warnings */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {trends.length === 0 ? (
                       <div className="col-span-1 md:col-span-2 text-slate-300 bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 text-sm font-medium shadow-inner flex flex-col gap-3">
                         <div className="text-emerald-400 font-bold">✅ All systems nominal. No underlying critical anomaly variations detected.</div>
                         <div className="mt-2 text-xs font-bold uppercase text-slate-400">Baseline Comments Monitoring:</div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
                           {(currentData?.analysis || []).slice(-4).reverse().map((r, i) => (
                              <div key={i} className="bg-slate-900 border border-slate-700/50 p-2.5 rounded-lg text-xs italic text-slate-400 line-clamp-2">
                                "{r.review_text}"
                              </div>
                           ))}
                         </div>
                       </div>
                    ) : (
                       trends.map((t, i) => (
                         <div key={i} className="bg-amber-500/10 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-md">
                            <div className="flex justify-between items-start mb-1">
                              <h3 className="font-bold text-amber-300 capitalize text-sm">{t.aspect} Critical Spike</h3>
                              <span className="text-[10px] font-bold bg-amber-500/20 text-amber-200 px-2 py-0.5 rounded-sm uppercase">{t.severity}</span>
                            </div>
                            <p className="text-xs text-slate-300 font-medium mt-2 leading-relaxed">{t.trend_finding || t.recommendation}</p>
                         </div>
                       ))
                    )}
                 </div>
            </div>

           </div>
            {/* Live Intelligence Layer (Sarcasm + Bots) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {/* Sarcasm Bin */}
                <div className="glass-panel p-6 border-t-4 border-t-purple-500 flex flex-col">
                   <h4 className="font-bold text-purple-400 mb-4 flex items-center gap-2"><MessageSquareWarning className="w-5 h-5"/> Live Human Review Bin</h4>
                   <p className="text-xs text-slate-400 mb-4">Reviews globally detected as sarcastic or highly ambiguous.</p>
                   {!currentData?.sarcasm_bin || currentData.sarcasm_bin.held_for_human_review_count === 0 ? (
                      <div className="text-slate-500 text-sm text-center py-4 border border-dashed border-slate-700 rounded mt-auto mb-auto bg-slate-800/30">No problematic reviews flagged currently.</div>
                   ) : (
                      <div className="max-h-[180px] overflow-y-auto space-y-2 pr-2">
                         {currentData.sarcasm_bin.flagged_reviews.map((r, i) => (
                            <div key={i} className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50 text-sm flex flex-col gap-1 shadow-inner">
                               <div className="flex justify-between items-center">
                                 <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded ${r.flag === 'Sarcastic' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/20' : 'bg-amber-500/20 text-amber-300 border border-amber-500/20'}`}>{r.flag}</span>
                                 <span className="text-xs text-slate-500 font-mono">Conf: {r.confidence}</span>
                               </div>
                               <p className="text-slate-300 mt-1 italic leading-relaxed">"{r.text}"</p>
                            </div>
                         ))}
                      </div>
                   )}
                </div>

                {/* Agentic Bot Bin */}
                <div className="glass-panel p-6 border-t-4 border-t-red-500 flex flex-col">
                   <h4 className="font-bold text-red-500 mb-4 flex items-center gap-2"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg> Live AI Bot Detection</h4>
                   <p className="text-xs text-slate-400 mb-4">Reviews globally flagged by structural agentic AI as non-human.</p>
                   {!currentData?.bot_bin || currentData.bot_bin.total_bots_flagged === 0 ? (
                      <div className="text-slate-500 text-sm text-center py-4 border border-dashed border-slate-700 rounded mt-auto mb-auto bg-slate-800/30">No bot activity globally.</div>
                   ) : (
                      <div className="max-h-[180px] overflow-y-auto space-y-2 pr-2">
                         {currentData.bot_bin.flagged_bots.map((r, i) => (
                            <div key={i} className="bg-slate-900/50 p-3 rounded-lg border border-red-500/50 text-sm flex flex-col gap-1 shadow-inner">
                               <div className="flex justify-between items-center">
                                 <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/20">AGENT BOT</span>
                                 <span className="text-xs text-red-500 font-mono">Score: {r.bot_score}/100</span>
                               </div>
                               <p className="text-slate-300 mt-1 italic leading-relaxed">"{r.text}"</p>
                               <div className="flex flex-col gap-1 mt-2 border-t border-slate-800 pt-2 text-[10px] text-slate-500">
                                  {r.reasons?.map((reason, idx) => <span key={idx}>- {reason}</span>)}
                               </div>
                            </div>
                         ))}
                      </div>
                   )}
                </div>
            </div>

           {/* Live Feed Layer */}
           <div className="glass-panel p-6 border-t-4 border-t-indigo-500">
              <h2 className="text-xl font-bold mb-6 text-slate-100 flex items-center gap-2">
                 <Clock className="w-5 h-5 text-indigo-400"/> Live Review Stream {selectedSeller ? `(@${selectedSeller.username})` : ''}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {(currentData?.analysis || []).slice(-12).reverse().map((r, i) => (
                    <div key={r.review_id || i} className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 flex flex-col justify-between shadow-sm hover:border-indigo-500/40 transition-colors">
                       <p className="text-slate-300 text-sm font-medium italic leading-relaxed line-clamp-3 mb-4">"{r.review_text}"</p>
                       <div className="flex justify-between items-end mt-auto pt-3 border-t border-slate-700/50">
                          <span className="text-xs text-slate-500 font-mono tracking-tighter">{new Date(r.timestamp).toLocaleDateString()}</span>
                          <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest leading-none shadow-sm ${
                             r.overall_sentiment === 'sarcastic' ? 'bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/20' :
                             (r.overall_sentiment === 'negative' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 
                             (r.overall_sentiment === 'positive' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-slate-700 text-slate-300 border border-slate-600'))
                          }`}>
                            {r.overall_sentiment}
                          </span>
                       </div>
                    </div>
                 ))}
                 {(currentData?.analysis || []).length === 0 && (
                    <div className="col-span-full py-12 text-center text-slate-500 border border-dashed border-slate-700 rounded-xl">No live reviews available yet.</div>
                 )}
              </div>
           </div>

        </div>
      ) : (
        <div className="space-y-6">
          <div className="glass-panel p-8">
             <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><FileSpreadsheet className="text-indigo-400"/> Hackathon Batch Ingestion</h2>
             <form onSubmit={handleFileUpload} className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <input type="file" accept=".csv,.json,.txt" onChange={(e) => {setFile(e.target.files[0]); setPastedText("");}} className="w-full text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30 cursor-pointer" />
                </div>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-slate-700/50"></div>
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-slate-800/80 px-3 text-xs text-slate-400 font-bold tracking-wider uppercase">OR PASTE RAW DATA</span>
                  </div>
                </div>
                <textarea 
                   placeholder="Paste JSON array or CSV text here directly..."
                   className="w-full h-32 bg-slate-900 border border-slate-700 rounded-lg p-4 text-sm text-slate-300 font-mono focus:border-indigo-500 outline-none shadow-inner resize-y"
                   value={pastedText}
                   onChange={(e) => {setPastedText(e.target.value); setFile(null);}}
                />
                
                <div className="flex flex-col gap-2 mt-2">
                   <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Custom Target Features (Optional)</label>
                   <input 
                      type="text" 
                      placeholder="e.g. battery, screen, performance (leave blank for defaults: quality, price, etc.)" 
                      value={customFeatures}
                      onChange={(e) => setCustomFeatures(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm text-slate-300 focus:border-indigo-500 outline-none"
                   />
                </div>

                <button type="submit" disabled={(!file && !pastedText) || batchLoading} className="w-full sm:w-auto self-end min-w-[200px] bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2">
                   {batchLoading ? 'Executing Engine Pipeline...' : <><Upload className="w-4 h-4"/> Pre-Analyze Batch</>}
                </button>
             </form>
          </div>

          {offlineResult && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="flex justify-between items-center bg-slate-800/80 p-4 rounded-xl border border-slate-700 shadow-xl">
                 <h3 className="font-bold text-slate-200 truncate">Analysis Complete: {offlineResult.metadata.filename}</h3>
                 <button onClick={handleDownloadReport} className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 text-sm transition-all shadow-lg shadow-blue-500/20 active:scale-95 shrink-0"><Download className="w-4 h-4"/> Download JSON Output</button>
               </div>

               {/* Sentiment Percentages Distribution */}
               {offlineResult.percentages && (
               <div className="flex gap-4 p-4 border border-slate-700/50 bg-slate-900/50 rounded-xl justify-between animate-in fade-in">
                  <div className="flex-1 flex flex-col items-center">
                      <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Post-Analysis Positive</span>
                      <span className="text-2xl font-black text-emerald-400">{offlineResult.percentages.positive}%</span>
                  </div>
                  <div className="w-px bg-slate-700/50"></div>
                  <div className="flex-1 flex flex-col items-center">
                      <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Post-Analysis Negative</span>
                      <span className="text-2xl font-black text-red-400">{offlineResult.percentages.negative}%</span>
                  </div>
                  <div className="w-px bg-slate-700/50"></div>
                  <div className="flex-1 flex flex-col items-center">
                      <span className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Sarcastic Tone</span>
                      <span className="text-2xl font-black text-purple-400">{offlineResult.percentages.sarcastic}%</span>
                  </div>
               </div>
               )}



               {/* REQ 8 & 10: Final Output Summary Box */}
               <div className="glass-panel p-6 border-l-4 border-l-indigo-500 bg-indigo-500/5 shadow-lg w-full animate-in fade-in duration-500">
                  <h4 className="font-bold text-indigo-300 mb-3 flex items-center gap-2 text-lg">💡 Actionable Insights Summary</h4>
                  <ul className="space-y-2 text-slate-300 font-medium text-sm list-disc pl-5">
                     {offlineResult.trends.emerging_issues.map((t, i) => (
                        <li key={`trend-${i}`}><span>{t.trend_finding || t.recommendation}</span> <span className="text-amber-400 italic font-bold">({t.timeline_alert})</span></li>
                     ))}
                     {offlineResult.trends.multi_product_insights?.map((t, i) => (
                        <li key={`prod-${i}`} className="text-blue-300">{t}</li>
                     ))}
                     {offlineResult.trends.emerging_issues.length === 0 && offlineResult.trends.multi_product_insights?.length === 0 && (
                        <li className="text-emerald-400">Quality is highly rated across all tracked features. No severe recursive issues detected.</li>
                     )}
                  </ul>
               </div>

               {productComparisonData.length > 0 && (
                 <div className="glass-panel p-6 border-t-4 border-t-emerald-400 w-full animate-in fade-in duration-700">
                    <h4 className="font-bold text-emerald-400 mb-4 flex items-center gap-2">Multi-Product Comparison Graph</h4>
                    <div className="h-64 w-full bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={productComparisonData}>
                           <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                           <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} tickMargin={8} />
                           <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                           <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }} />
                           <Legend />
                           <Bar dataKey="positive" fill="#34d399" name="Positive" radius={[4, 4, 0, 0]} />
                           <Bar dataKey="negative" fill="#f87171" name="Negative" radius={[4, 4, 0, 0]} />
                         </BarChart>
                       </ResponsiveContainer>
                    </div>
                 </div>
               )}

               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 {/* Ingestion Stats */}
                 <div className="glass-panel p-6 border-t-4 border-t-blue-500">
                    <h4 className="font-bold text-blue-400 mb-4 flex items-center gap-2"><Filter className="w-5 h-5"/> Layer 1: Ingestion</h4>
                    <div className="space-y-3 text-sm">
                       <div className="flex justify-between"><span className="text-slate-400">Total Rows</span><span className="font-bold">{offlineResult.ingestion.original_count}</span></div>
                       <div className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mt-2 border-b border-slate-700/50 pb-1">Deduplication Engine Active</div>
                       <div className="flex justify-between pl-2"><span className="text-slate-400">- Exact Dupes Purged</span><span className="font-bold text-amber-400">{offlineResult.ingestion.exact_duplicates_removed}</span></div>
                       <div className="flex justify-between pl-2"><span className="text-slate-400">- Near Dupes Purged</span><span className="font-bold text-amber-400">{offlineResult.ingestion.near_duplicates_removed}</span></div>
                       <div className="flex justify-between"><span className="text-slate-400">Spam Bots Purged</span><span className="font-bold text-red-400">{offlineResult.ingestion.spam_removed}</span></div>
                       <div className="h-px bg-slate-700 my-2"></div>
                       <div className="flex justify-between font-bold"><span className="text-blue-300">Cleaned & Parsed</span><span className="text-blue-300">{offlineResult.ingestion.processed_count}</span></div>
                    </div>
                 </div>

                 {/* Sarcasm Bin */}
                 <div className="glass-panel p-6 border-t-4 border-t-purple-500 md:col-span-2 flex flex-col">
                    <h4 className="font-bold text-purple-400 mb-4 flex items-center gap-2"><MessageSquareWarning className="w-5 h-5"/> Layer 2: Human Review Bin</h4>
                    <p className="text-xs text-slate-400 mb-4">Reviews detected as sarcastic or highly ambiguous have been safely segregated from aggregate trends for manual grading.</p>
                    {offlineResult.sarcasm_bin.held_for_human_review_count === 0 ? (
                       <div className="text-slate-500 text-sm text-center py-4 border border-dashed border-slate-700 rounded mt-auto mb-auto bg-slate-800/30">No problematic reviews flagged.</div>
                    ) : (
                       <div className="max-h-[180px] overflow-y-auto space-y-2 pr-2">
                          {offlineResult.sarcasm_bin.flagged_reviews.map((r, i) => (
                             <div key={i} className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50 text-sm flex flex-col gap-1 shadow-inner">
                                <div className="flex justify-between items-center">
                                  <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded ${r.flag === 'Sarcastic' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/20' : 'bg-amber-500/20 text-amber-300 border border-amber-500/20'}`}>{r.flag}</span>
                                  <span className="text-xs text-slate-500 font-mono">Conf: {r.confidence}</span>
                                </div>
                                <p className="text-slate-300 mt-1 italic leading-relaxed">"{r.text}"</p>
                             </div>
                          ))}
                       </div>
                    )}
                   </div>
                </div>

                {/* Agentic Bot Bin */}
                <div className="glass-panel p-6 border-t-4 border-t-red-500">
                    <h4 className="font-bold text-red-500 mb-4 flex items-center gap-2"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg> AI Bot Detection Bin</h4>
                    <p className="text-xs text-slate-400 mb-4">Reviews flagged by structural agentic AI as non-human (Spam/Bots).</p>
                    {offlineResult.bot_bin?.total_bots_flagged === 0 ? (
                       <div className="text-slate-500 text-sm text-center py-4 border border-dashed border-slate-700 rounded mt-auto mb-auto bg-slate-800/30">No bot activity detected.</div>
                    ) : (
                       <div className="max-h-[180px] overflow-y-auto space-y-2 pr-2">
                          {offlineResult.bot_bin?.flagged_bots.map((r, i) => (
                             <div key={i} className="bg-slate-900/50 p-3 rounded-lg border border-red-500/50 text-sm flex flex-col gap-1 shadow-inner">
                                <div className="flex justify-between items-center">
                                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/20">AGENT BOT</span>
                                  <span className="text-xs text-red-500 font-mono">Score: {r.bot_score}/100</span>
                                </div>
                                <p className="text-slate-300 mt-1 italic leading-relaxed">"{r.text}"</p>
                                <div className="flex flex-col gap-1 mt-2 border-t border-slate-800 pt-2 text-[10px] text-slate-500">
                                   {r.reasons?.map((reason, idx) => <span key={idx}>- {reason}</span>)}
                                </div>
                             </div>
                          ))}
                       </div>
                    )}
                 </div>
               
               {/* Trend Analyzer Layer 3 */}
               <div className="glass-panel p-6 border-t-4 border-t-orange-400">
                  <h4 className="font-bold text-orange-400 mb-6 flex items-center gap-2"><ShieldAlert className="w-5 h-5"/> Layer 3: Trend & Anomaly Detection</h4>
                  {offlineResult.trends.emerging_issues.length === 0 ? (
                    <div className="text-slate-500 py-6 text-center border border-dashed border-slate-700 rounded-xl bg-slate-800/30 text-sm font-medium">Analysis yielded no severe critical trends mapping to product attributes.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {offlineResult.trends.emerging_issues.map((t, i) => (
                          <div key={i} className="bg-slate-900 p-5 rounded-xl border border-slate-700 shadow-md">
                             <div className="flex justify-between items-start mb-2">
                               <h5 className="font-bold text-slate-200 capitalize text-lg">{t.aspect} Analysis</h5>
                               <span className={`text-[10px] font-bold px-2 py-1 rounded-sm uppercase tracking-wider ${t.scope === 'systemic' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : (t.scope === 'isolated' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' : 'bg-amber-500/20 text-amber-400 border border-amber-500/20')}`}>{t.scope}</span>
                             </div>
                             <p className="text-sm text-slate-400 mb-4 leading-relaxed">{t.trend_finding || t.recommendation}</p>
                             {t.timeline_alert && (
                                <div className="text-[11px] font-medium tracking-wide bg-slate-800 border border-slate-700 text-amber-300/90 px-3 py-2 rounded-lg shadow-inner">
                                   🕒 {t.timeline_alert}
                                </div>
                             )}
                          </div>
                       ))}
                    </div>
                  )}
               </div>
               
               {/* Detailed Valid Reviews View */}
               <div className="glass-panel p-6 border-t-4 border-t-emerald-500">
                  <h4 className="font-bold text-emerald-400 mb-4 flex items-center gap-2">Granular Feature Extraction</h4>
                  <p className="text-xs text-slate-400 mb-4">Showing truncated processed reviews highlighting the precise feature sentiment mapping and confidence levels.</p>
                  <div className="overflow-x-auto rounded-xl border border-slate-700/50 shadow-inner">
                     <table className="w-full text-sm text-left">
                        <thead className="bg-slate-800/80 text-slate-300 border-b border-slate-700/50">
                           <tr>
                             <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Review Snippet</th>
                             <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Language</th>
                             <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Overall Sentiment</th>
                             <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Extracted Features (Conf)</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50 bg-slate-900/50">
                           {offlineResult.analysis.slice(0, 15).map((r, i) => (
                              <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                                <td className="px-4 py-4 w-1/3 text-slate-300 truncate max-w-xs">{r.review_text}</td>
                                <td className="px-4 py-4 capitalize text-slate-400 text-xs">{r.language}</td>
                                <td className="px-4 py-4">
                                   <div className="flex flex-col w-min">
                                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black tracking-widest ${r.overall_sentiment === 'sarcastic' ? 'bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/10' : (r.overall_sentiment === 'negative' ? 'bg-red-500/10 text-red-400 border border-red-500/10' : (r.overall_sentiment === 'positive' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' : 'bg-slate-700 text-slate-300 border border-slate-600'))}`}>{r.overall_sentiment}</span>
                                      <span className="text-[10px] text-slate-500 mt-1 font-mono tracking-tighter">C:{r.overall_confidence}</span>
                                   </div>
                                </td>
                                <td className="px-4 py-4">
                                   <div className="flex flex-wrap gap-2">
                                      {r.aspects.map((a, j) => (
                                         <div key={j} className="text-xs font-medium bg-slate-800 border border-slate-700 pl-2 pr-1 py-1 rounded flex gap-2 items-center shadow-sm">
                                            <span className="capitalize">{a.aspect}</span>
                                            <span className={`px-1 rounded-sm text-[10px] ${a.sentiment === 'negative' ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>{a.confidence}</span>
                                         </div>
                                      ))}
                                      {r.aspects.length === 0 && <span className="text-slate-500 text-xs italic bg-slate-800 px-2 py-1 rounded border border-slate-700/50">N/A</span>}
                                   </div>
                                </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>

            </div>
          )}
        </div>
      )}
    </div>
  );
}
