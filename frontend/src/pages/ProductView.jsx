import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api, getCurrentUser } from '../api';
import { MessageSquare, Star } from 'lucide-react';

export default function ProductView() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState(5);
  const user = getCurrentUser();

  useEffect(() => {
    api.get(`/products/${id}`).then(res => setProduct(res.data)).catch(console.error);
    fetchReviews();
  }, [id]);

  const fetchReviews = () => {
    api.get(`/reviews/${id}`).then(res => setReviews(res.data)).catch(console.error);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    try {
      await api.post(`/reviews/${id}`, { text: reviewText, rating });
      setReviewText('');
      setRating(5);
      fetchReviews();
    } catch (err) {
      alert(err.response?.data?.detail || "Error posting review");
    }
  };

  if (!product) return <div className="text-center mt-20 text-slate-500 animate-pulse">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="glass-panel overflow-hidden flex flex-col md:flex-row mb-10">
        <div className="md:w-1/2 h-80 md:h-[500px] bg-slate-800">
          {product.image_url && <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />}
        </div>
        <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
          <h1 className="text-4xl font-extrabold text-slate-100 mb-2 leading-tight">{product.title}</h1>
          {product.seller && <p className="text-sm text-indigo-300 font-bold tracking-wide uppercase mb-6">Sold by @{product.seller.username}</p>}
          <p className="text-slate-400 text-lg mb-8 leading-relaxed">{product.description}</p>
          <div className="text-4xl font-black text-emerald-400 mb-8">${product.price.toFixed(2)}</div>
          <button className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/20 transition-all active:scale-95 text-lg">
            Add to Cart
          </button>
        </div>
      </div>

      <div className="glass-panel p-8">
        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-700/50">
          <MessageSquare className="w-6 h-6 text-indigo-400" />
          <h2 className="text-2xl font-bold">Customer Reviews</h2>
        </div>

        {user?.role === 'customer' ? (
          <form onSubmit={handleReviewSubmit} className="mb-10 bg-slate-900/50 p-6 rounded-xl border border-slate-700/50">
            <h3 className="font-semibold mb-4 text-slate-300">Write a Review</h3>
            <textarea value={reviewText} onChange={e=>setReviewText(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-4 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-slate-200 resize-none h-24 mb-4" 
              placeholder="What did you think about this product?" required />
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">Rating:</span>
                <select value={rating} onChange={e=>setRating(Number(e.target.value))} className="bg-slate-800 border border-slate-700 rounded-md px-2 py-1 outline-none text-slate-200">
                  {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
              <button type="submit" className="bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 px-6 rounded-lg transition-colors">Post Review</button>
            </div>
          </form>
        ) : (
           <div className="mb-10 p-4 bg-slate-800/50 rounded-lg border border-slate-700 text-slate-400 text-sm">
             You must be logged in as a customer to leave a review.
           </div>
        )}

        <div className="space-y-6">
          {reviews.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No reviews yet. Be the first!</p>
          ) : (
            reviews.map(rev => (
              <div key={rev.id} className="bg-slate-900/40 p-5 rounded-xl border border-slate-700/30">
                <div className="flex items-center justify-between mb-2">
                   <div className="flex items-center gap-1 text-yellow-400">
                     {[...Array(5)].map((_,i) => <Star key={i} className={`w-4 h-4 ${i < rev.rating ? 'fill-current' : 'text-slate-700'}`} />)}
                   </div>
                   <span className="text-xs text-slate-500">{new Date(rev.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{rev.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
