import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { PackageOpen, Sparkles, Trash2, Edit3, Loader2 } from 'lucide-react';

interface Product {
  id: string;
  model_number: string; // Changed from name
  img_url: string;      // Changed from image_url
  price: number;
  specifications: {     // New Specifications object
    size?: string;
    colour?: string;
    ip_rating?: string;
    cutout_size?: string;
    [key: string]: any;
  };
}

interface ProductListProps {
  onAddClick: () => void;
  onEditClick: (product: Product) => void;
}

export default function ProductList({ onAddClick, onEditClick }: ProductListProps) {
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
        .from('lighting_products')
        .select('*')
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
    if (!window.confirm(`Are you sure you want to delete "${model_number}"?`)) return;
    
    setDeletingId(id);
    try {
      const { error } = await supabase
        .from('lighting_products')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setProducts(products.filter(p => p.id !== id));
    } catch (err) {
      console.error('Error deleting product', err);
      alert('Failed to delete product.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground animate-pulse">
        <Sparkles className="w-6 h-6 mr-3 text-primary animate-spin" />
        Fetching products...
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col h-[60vh] items-center justify-center text-center border-2 border-dashed border-border/60 rounded-2xl bg-card/10 backdrop-blur-sm animate-in fade-in duration-500">
        <div className="bg-primary/10 p-5 rounded-full mb-4">
          <PackageOpen className="w-10 h-10 text-primary" />
        </div>
        <h3 className="text-xl font-semibold mb-2">No Products Found</h3>
        <p className="text-muted-foreground mb-6 max-w-sm">
          Your product catalog is currently empty. Get started by uploading your first lighting product.
        </p>
        <button 
          onClick={onAddClick}
          className="bg-primary text-primary-foreground font-medium px-6 py-2.5 rounded-lg shadow-md hover:bg-primary/90 transition-colors"
        >
          Add Product
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-card/30 backdrop-blur-xl border border-border/50 rounded-xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col">
        {products.map((p, index) => (
          <div 
            key={p.id} 
            className={`flex items-center gap-4 p-4 hover:bg-card/60 transition-colors group ${
              index !== products.length - 1 ? 'border-b border-border/40' : ''
            }`}
          >
            {/* Checkbox Placeholder */}
            <div className="pl-2">
              <input 
                type="checkbox" 
                className="w-4 h-4 rounded border-border/50 text-primary focus:ring-primary bg-background cursor-pointer"
              />
            </div>

            {/* Thumbnail Image */}
            <div className="w-14 h-14 shrink-0 rounded-lg bg-background border border-border/40 flex items-center justify-center overflow-hidden shadow-sm relative">
              {p.img_url ? (
                <img src={p.img_url} alt={p.model_number} className="w-full h-full object-cover" />
              ) : (
                <div className="text-muted-foreground/30 text-[10px] font-medium tracking-wider">NO IMG</div>
              )}
            </div>

            {/* Product Details (Model & Specs) */}
            <div className="flex-1 min-w-0 pr-4">
              <h3 className="font-semibold text-foreground text-[15px] truncate cursor-pointer hover:text-primary transition-colors">
                {p.model_number}
              </h3>
              <p className="text-sm text-muted-foreground truncate mt-0.5">
                {p.specifications?.size ? `Size: ${p.specifications.size}` : 'Lighting Fixture'} 
                {p.specifications?.ip_rating ? ` • ${p.specifications.ip_rating}` : ''}
                {p.specifications?.colour ? ` • ${p.specifications.colour}` : ''}
              </p>
            </div>

            {/* Price */}
            <div className="font-medium text-[15px] text-foreground w-28 text-right whitespace-nowrap">
              {p.price ? `₹${p.price.toLocaleString()}` : '-'}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end w-20 gap-1 pr-2 opacity-50 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => onEditClick(p)}
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-colors"
                title="Edit Product"
              >
                <Edit3 className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
              <button 
                onClick={() => handleDelete(p.id, p.model_number)}
                disabled={deletingId === p.id}
                className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors disabled:opacity-50"
                title="Delete Product"
              >
                {deletingId === p.id ? (
                  <Loader2 className="w-[18px] h-[18px] animate-spin" strokeWidth={1.5} />
                ) : (
                  <Trash2 className="w-[18px] h-[18px]" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
