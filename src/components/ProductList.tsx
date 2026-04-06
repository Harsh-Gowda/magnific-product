import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { PackageOpen, Trash2, Edit3, Loader2, Zap, Layers, ArrowRight } from 'lucide-react';

interface Product {
  id: string;
  model_number: string;
  series_name?: string;
  category: string;
  img_url?: string;
  ip_rating?: number;
  product_variant?: any[];
}

interface ProductListProps {
  onAddClick: () => void;
  onEditClick: (product: any) => void;
}

export default function ProductList({ onEditClick, onAddClick }: ProductListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('product')
        .select('*, product_variant(*, variant_sku(*))')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, model_number: string) => {
    // Note: Manual cascade since I cannot ensure ON DELETE CASCADE on the remote DB
    setDeletingId(id);
    try {
      console.log('Attempting manual cascading delete for product:', id);
      
      // 1. Get all variant IDs for this product
      const { data: variants } = await supabase
        .from('product_variant')
        .select('id')
        .eq('product_id', id);
      
      if (variants && variants.length > 0) {
        const variantIds = variants.map(v => v.id);
        
        // 2. Delete all SKUs for these variants
        const { error: skuError } = await supabase
          .from('variant_sku')
          .delete()
          .in('variant_id', variantIds);
        if (skuError) throw skuError;
        
        // 3. Delete all variants
        const { error: variantError } = await supabase
          .from('product_variant')
          .delete()
          .eq('product_id', id);
        if (variantError) throw variantError;
      }
      
      // 4. Delete the product itself
      const { error: productError } = await supabase
        .from('product')
        .delete()
        .eq('id', id);
      if (productError) throw productError;

      setProducts(prev => prev.filter(p => p.id !== id));
      console.log('Product and its variations deleted successfully');
    } catch (err) {
      console.error('Error deleting product', err);
      alert('Delete failed: ' + (err as any).message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatCategory = (cat: string) => {
    if (!cat) return '';
    return cat.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-xs font-bold uppercase tracking-widest gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        Syncing Product Data...
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 bg-slate-50 rounded border border-slate-200 border-dashed space-y-4">
        <PackageOpen className="w-12 h-12 text-slate-200" />
        <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">No Products Found</h3>
            <p className="text-xs text-slate-400">Start by adding your first product variation.</p>
        </div>
        <button onClick={onAddClick} className="btn-blue text-xs">ADD PRODUCT</button>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {products.map((p) => {
        const variants = p.product_variant || [];
        const uniqueWattages = Array.from(new Set(variants.map(v => v.wattage))).sort((a,b) => a-b);
        const prices = variants.flatMap(v => (v.variant_sku || []).map((s: any) => s.price_inr || 0)).filter(pr => pr > 0);
        
        return (
          <div key={p.id} className="py-5 flex items-center gap-6 hover:bg-slate-50/50 transition-all rounded-md px-4 border border-transparent hover:border-slate-100">
            {/* Minimal Image */}
            <div className="w-16 h-16 shrink-0 rounded bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
               {p.img_url ? (
                  <img src={p.img_url} alt={p.model_number} className="w-full h-full object-cover" />
               ) : variants.find(v => v.img_url)?.img_url ? (
                  <img src={variants.find(v => v.img_url)?.img_url} alt={p.model_number} className="w-full h-full object-cover" />
               ) : (
                  <div className="text-slate-100 text-[8px] font-bold">IMAGE</div>
               )}
            </div>

            {/* Product Meta */}
            <div className="flex-1 min-w-0">
               <div className="flex items-center gap-3">
                  <h3 className="font-bold text-slate-900 truncate">{p.model_number}</h3>
                  {p.series_name && <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 uppercase font-black">{p.series_name}</span>}
                  <span className="text-[9px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold uppercase">{formatCategory(p.category)}</span>
               </div>
               
               <div className="flex items-center gap-4 mt-1 text-[10px] font-bold text-slate-400">
                  <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-500" /> {uniqueWattages.length > 0 ? `${uniqueWattages.join('W, ')}W` : '--'}</span>
                  <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> {variants.length} Variations</span>
               </div>
            </div>

            {/* Basic Price Summary */}
            <div className="hidden md:flex flex-col items-end gap-0.5 min-w-[120px] px-4 border-r border-slate-100">
               <span className="text-[9px] font-bold text-slate-300 uppercase">Pricing</span>
               <div className="text-sm font-bold text-slate-800">
                  {prices.length > 0 ? (
                    (() => {
                      const min = Math.min(...prices);
                      const max = Math.max(...prices);
                      return min === max ? `₹${min.toLocaleString()}` : `₹${min.toLocaleString()}-${max.toLocaleString()}`;
                    })()
                  ) : <span className="opacity-20 italic font-medium">Pending</span>}
               </div>
            </div>

            {/* Basic Actions */}
            <div className="flex items-center gap-2">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onEditClick(p);
                }}
                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                title="Edit"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(p.id, p.model_number);
                }}
                disabled={deletingId === p.id}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                title="Delete"
              >
                {deletingId === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </button>
              <button onClick={() => onEditClick(p)} className="p-2 text-blue-600 hover:translate-x-1 transition-all">
                 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
