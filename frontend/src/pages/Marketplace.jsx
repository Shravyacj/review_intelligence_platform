import { useState, useEffect } from 'react';
import { api } from '../api';
import { Link } from 'react-router-dom';

export default function Marketplace() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get('/products/').then(res => setProducts(res.data)).catch(console.error);
  }, []);

  return (
    <div>
      <div className="mb-12 text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500 mb-4 tracking-tight">Discover Amazing Products</h1>
        <p className="text-slate-400 text-lg">Shop the latest trends across multiple trusted sellers.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map(product => (
          <Link to={`/product/${product.id}`} key={product.id} className="glass-panel overflow-hidden group hover:-translate-y-1 hover:shadow-indigo-500/10 transition-all duration-300">
            <div className="h-56 overflow-hidden bg-slate-800">
              {product.image_url ? (
                <img src={product.image_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-500">No Image</div>
              )}
            </div>
            <div className="p-5 flex flex-col h-40">
              <h3 className="text-xl font-bold text-slate-100 mb-1 truncate">{product.title}</h3>
              {product.seller && <p className="text-xs text-indigo-300 font-medium mb-1">Sold by @{product.seller.username}</p>}
              <p className="text-slate-400 text-sm line-clamp-2 mb-auto">{product.description}</p>
              <div className="flex items-center justify-between mt-4">
                <span className="text-2xl font-black text-indigo-400">${product.price.toFixed(2)}</span>
                <span className="text-sm font-medium bg-slate-700/50 group-hover:bg-indigo-500 group-hover:text-white transition-colors px-3 py-1 rounded-md text-slate-300 shadow-sm">View</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      {products.length === 0 && (
        <div className="text-center text-slate-500 mt-20 text-lg">No products available yet.</div>
      )}
    </div>
  );
}
