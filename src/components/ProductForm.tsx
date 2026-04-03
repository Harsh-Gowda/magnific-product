import React, { useState, useEffect } from 'react';
import { UploadCloud, CheckCircle2, Loader2, ImagePlus, PlusCircle, Trash2 } from 'lucide-react';
import { supabase } from '../supabaseClient';

interface ProductFormProps {
  onSuccess: () => void;
  productToEdit: any | null;
}

interface SpecField {
  key: string;
  value: string;
}

export default function ProductForm({ onSuccess, productToEdit }: ProductFormProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    size: '',
    ip_rating: '',
    price: '',
    colour: '',
    cutout_size: ''
  });
  
  const [extraSpecs, setExtraSpecs] = useState<SpecField[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    if (productToEdit) {
      setFormData({
        name: productToEdit.name || '',
        size: productToEdit.size || '',
        ip_rating: productToEdit.ip_rating || '',
        price: productToEdit.price ? productToEdit.price.toString() : '',
        colour: productToEdit.colour || '',
        cutout_size: productToEdit.cutout_size || ''
      });
      if (productToEdit.image_url) {
        setImagePreview(productToEdit.image_url);
      }
      if (productToEdit.extra_specs) {
        const parsedSpecs = Object.entries(productToEdit.extra_specs).map(([key, value]) => ({
          key,
          value: String(value)
        }));
        setExtraSpecs(parsedSpecs);
      }
    }
  }, [productToEdit]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleAddSpec = () => {
    setExtraSpecs([...extraSpecs, { key: '', value: '' }]);
  };

  const handleRemoveSpec = (index: number) => {
    const newSpecs = [...extraSpecs];
    newSpecs.splice(index, 1);
    setExtraSpecs(newSpecs);
  };

  const handleSpecChange = (index: number, field: 'key' | 'value', value: string) => {
    const newSpecs = [...extraSpecs];
    newSpecs[index][field] = value;
    setExtraSpecs(newSpecs);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (!formData.name) throw new Error("Product name is required.");
      
      let image_url = productToEdit?.image_url || null;
      
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${fileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(filePath, imageFile);
          
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);
          
        image_url = publicUrl;
      }
      
      // Transform spec array to jsonb object
      const formattedExtraSpecs = extraSpecs.reduce((acc, curr) => {
        if (curr.key.trim() && curr.value.trim()) {
          acc[curr.key.trim()] = curr.value.trim();
        }
        return acc;
      }, {} as Record<string, string>);
      
      const payload = {
        ...formData,
        price: formData.price ? parseFloat(formData.price) : null,
        extra_specs: formattedExtraSpecs,
        image_url
      };

      if (productToEdit) {
        const { error: updateError } = await supabase
          .from('lighting_products')
          .update(payload)
          .eq('id', productToEdit.id);
          
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('lighting_products')
          .insert([payload]);
          
        if (insertError) throw insertError;
      }
      
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
      
    } catch (err: any) {
      setError(err.message || "An error occurred while saving.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 animate-in fade-in zoom-in duration-500">
        <div className="rounded-full bg-emerald-500/20 p-6 flex items-center justify-center">
          <CheckCircle2 className="w-16 h-16 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold">Successfully Saved!</h2>
        <p className="text-muted-foreground">Redirecting to catalog...</p>
      </div>
    );
  }

  return (
    <div className="bg-card/40 backdrop-blur-3xl border border-border/50 rounded-2xl shadow-xl overflow-hidden p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        
        {error && <div className="bg-destructive/20 text-destructive border border-destructive/50 px-4 py-3 rounded-lg text-sm">{error}</div>}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium border-b border-border/50 pb-2 mb-4">Basic Details</h3>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground/80">Product Name *</label>
              <input required name="name" value={formData.name} onChange={handleTextChange} placeholder="e.g. Neo LED Downlight" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground/80">Price (₹)</label>
                <input name="price" type="number" step="0.01" value={formData.price} onChange={handleTextChange} placeholder="e.g. 1999" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground/80">Colour</label>
                <input name="colour" value={formData.colour} onChange={handleTextChange} placeholder="e.g. Warm White (3000K)" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium border-b border-border/50 pb-2 mb-4">Core Specs & Dimensions</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground/80">Size (Dimensions)</label>
                <input name="size" value={formData.size} onChange={handleTextChange} placeholder="e.g. 100mm x 100mm" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground/80">Cutout Size</label>
                <input name="cutout_size" value={formData.cutout_size} onChange={handleTextChange} placeholder="e.g. 85mm" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <label className="text-sm font-medium text-foreground/80">IP Rating</label>
                <input name="ip_rating" value={formData.ip_rating} onChange={handleTextChange} placeholder="e.g. IP65" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all" />
              </div>
            </div>
          </div>
        </div>
        
        {/* Dynamic Extra Specifications */}
        <div className="border-t border-border/50 pt-4">
           <div className="flex items-center gap-4 mb-4">
              <h3 className="text-lg font-medium">Extra Specifications</h3>
              <button 
                type="button" 
                onClick={handleAddSpec}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 rounded-md hover:bg-primary/20 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add Field
              </button>
           </div>
           
           <div className="space-y-3">
             {extraSpecs.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No extra specifications added.</p>
             ) : (
               extraSpecs.map((spec, index) => (
                 <div key={index} className="flex gap-3 items-start animate-in fade-in pb-1">
                   <div className="flex-1 space-y-1">
                     <input 
                       value={spec.key} 
                       onChange={(e) => handleSpecChange(index, 'key', e.target.value)} 
                       placeholder="Label (e.g. Material)" 
                       className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" 
                     />
                   </div>
                   <div className="flex-[2] space-y-1">
                     <input 
                       value={spec.value} 
                       onChange={(e) => handleSpecChange(index, 'value', e.target.value)} 
                       placeholder="Value (e.g. Die-cast Aluminum)" 
                       className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" 
                     />
                   </div>
                   <button 
                     type="button" 
                     onClick={() => handleRemoveSpec(index)}
                     className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors shrink-0"
                   >
                     <Trash2 className="w-4 h-4" />
                   </button>
                 </div>
               ))
             )}
           </div>
        </div>

        {/* Image Upload Area */}
        <div className="mt-2 border-t border-border/50 pt-4">
          <label className="text-sm font-medium text-foreground/80 mb-3 block">Product Image</label>
          <div className="w-full border-2 border-dashed border-border/60 hover:border-primary/50 transition-colors rounded-xl overflow-hidden relative group bg-background/50 flex flex-col items-center justify-center min-h-[160px]">
            {imagePreview ? (
              <div className="w-full h-full relative">
                 <img src={imagePreview} alt="Preview" className="w-full h-48 object-contain bg-black/20" />
                 <div className="absolute inset-0 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <p className="text-sm font-medium">Click to change image</p>
                 </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground group-hover:text-primary transition-colors">
                <ImagePlus className="w-10 h-10 mb-3 opacity-60" />
                <p className="font-medium text-sm">Drag & drop or click to upload</p>
                <p className="text-xs opacity-70 mt-1">Supports JPG, PNG, WEBP</p>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          </div>
        </div>

        <div className="pt-4 border-t border-border/50 flex justify-end">
          <button 
            type="submit" 
            disabled={loading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-8 py-3 rounded-lg shadow-lg flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
            {loading ? 'Saving...' : productToEdit ? 'Update Product' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
