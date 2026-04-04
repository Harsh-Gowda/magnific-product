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
    model_number: '', // Changed from name
    size: '',
    ip_rating: '',
    price: '',
    colour: '',
    cutout_size: ''
  });

  const [extraSpecs, setExtraSpecs] = useState<SpecField[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Handle Image Paste from Clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  useEffect(() => {
    if (productToEdit) {
      setFormData({
        model_number: productToEdit.model_number || '', // Changed from name
        size: productToEdit.specifications?.size || '', // Pull from specifications
        ip_rating: productToEdit.specifications?.ip_rating || '', // Pull from specifications
        price: productToEdit.price ? productToEdit.price.toString() : '',
        colour: productToEdit.specifications?.colour || '', // Pull from specifications
        cutout_size: productToEdit.specifications?.cutout_size || '' // Pull from specifications
      });
      if (productToEdit.img_url) {
        setImagePreview(productToEdit.img_url); // Changed from image_url
      }
      if (productToEdit.specifications) {
        // Exclude the known keys that we already mapped to formData
        const knownKeys = ['size', 'colour', 'ip_rating', 'cutout_size'];
        const parsedSpecs = Object.entries(productToEdit.specifications)
          .filter(([key]) => !knownKeys.includes(key))
          .map(([key, value]) => ({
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
      if (!formData.model_number) throw new Error("Model number is required.");

      let img_url = productToEdit?.img_url || null; // Changed from image_url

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

        img_url = publicUrl;
      }

      // Build specifications JSONB object
      const specifications = {
        size: formData.size,
        colour: formData.colour,
        ip_rating: formData.ip_rating,
        cutout_size: formData.cutout_size,
        ...extraSpecs.reduce((acc, curr) => {
          if (curr.key.trim() && curr.value.trim()) {
            acc[curr.key.trim()] = curr.value.trim();
          }
          return acc;
        }, {} as Record<string, string>)
      };

      const payload = {
        model_number: formData.model_number,
        price: formData.price ? parseFloat(formData.price) : null,
        img_url: img_url, // Changed from image_url
        specifications: specifications // Changed from extra_specs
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // If the key pressed is Enter
    if (e.key === 'Enter') {
      // Get the target and check if it's a button (we want standard click/enter behavior on buttons)
      const target = e.target as HTMLElement;
      if (target.tagName.toLowerCase() === 'button') return;

      // Prevent default form submission
      e.preventDefault();
      
      // Get all focusable elements within the form
      const form = e.currentTarget;
      const elements = Array.from(form.querySelectorAll('input, select, textarea')) as HTMLElement[];
      const index = elements.indexOf(target);
      
      // If there's a next element, focus it
      if (index > -1 && index < elements.length - 1) {
        elements[index + 1].focus();
      }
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
      <form 
        onSubmit={handleSubmit} 
        onKeyDown={handleKeyDown}
        className="flex flex-col gap-8"
      >

        {error && <div className="bg-destructive/20 text-destructive border border-destructive/50 px-4 py-3 rounded-lg text-sm">{error}</div>}

        {/* TOP SECTION: Basic Details & Image Upload */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* Basic Details (Left) */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold border-b border-border/50 pb-3">Basic Information</h3>
            <div className="space-y-4">
              <div className="space-y-1.5 focus-within:text-primary transition-colors">
                <label className="text-sm font-medium opacity-80 pl-1">Model Number *</label>
                <input 
                  required 
                  name="model_number" 
                  value={formData.model_number} 
                  onChange={handleTextChange} 
                  placeholder="e.g. MLXT-132" 
                  className="w-full bg-background/50 border border-border/60 rounded-xl px-5 py-3 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all shadow-sm" 
                />
              </div>

              <div className="space-y-1.5 focus-within:text-primary transition-colors">
                <label className="text-sm font-medium opacity-80 pl-1">Price (₹)</label>
                <input 
                  name="price" 
                  type="number" 
                  step="0.01" 
                  value={formData.price} 
                  onChange={handleTextChange} 
                  placeholder="e.g. 1999" 
                  className="w-full bg-background/50 border border-border/60 rounded-xl px-5 py-3 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all shadow-sm" 
                />
              </div>
            </div>
          </div>

          {/* Image Upload (Right) */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="text-xl font-semibold">Product Image</h3>
              <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60 bg-muted/30 px-2 py-0.5 rounded">Paste (Ctrl+V) Supported</span>
            </div>
            
            <div className="w-full border-2 border-dashed border-border/60 hover:border-primary/50 transition-all rounded-2xl overflow-hidden relative group bg-background/30 flex flex-col items-center justify-center min-h-[190px] shadow-sm">
              {imagePreview ? (
                <div className="w-full h-full relative">
                  <img src={imagePreview} alt="Preview" className="w-full h-48 object-contain bg-black/5" />
                  <div className="absolute inset-0 bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all">
                    <p className="text-sm font-semibold mb-2">Click or Paste to change</p>
                    <UploadCloud className="w-6 h-6 text-primary animate-bounce" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground group-hover:text-primary transition-all">
                  <div className="p-4 bg-muted/40 rounded-full mb-4 group-hover:scale-110 group-hover:bg-primary/10 transition-all duration-500">
                    <ImagePlus className="w-10 h-10 opacity-70 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <p className="font-semibold text-sm">Upload or Paste Image</p>
                  <p className="text-xs opacity-60 mt-1">Supports JPG, PNG, WEBP</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: Core Specs & Extra Details */}
        <div className="mt-4 space-y-8">
          <div className="space-y-6 bg-card/60 rounded-2xl p-6 border border-border/40 shadow-sm">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <div className="w-1.5 h-6 bg-primary rounded-full"></div>
              Technical Specifications
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Size</label>
                <input name="size" value={formData.size} onChange={handleTextChange} placeholder="e.g. 100mm" className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Colour</label>
                <input name="colour" value={formData.colour} onChange={handleTextChange} placeholder="e.g. 3000K" className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cutout</label>
                <input name="cutout_size" value={formData.cutout_size} onChange={handleTextChange} placeholder="e.g. 85mm" className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">IP Rating</label>
                <input name="ip_rating" value={formData.ip_rating} onChange={handleTextChange} placeholder="e.g. IP65" className="w-full bg-background border border-border/60 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all" />
              </div>
            </div>
          </div>

          {/* Dynamic Extra Specifications */}
          <div className="space-y-6 bg-card/60 rounded-2xl p-6 border border-border/40 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                Extra Details
              </h3>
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
                        className="w-full bg-background border border-border/60 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                      />
                    </div>
                    <div className="flex-[2] space-y-1">
                      <input
                        value={spec.value}
                        onChange={(e) => handleSpecChange(index, 'value', e.target.value)}
                        placeholder="Value (e.g. Polycarbonate)"
                        className="w-full bg-background border border-border/60 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSpec(index)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-border/50 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-10 py-3.5 rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed group"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5 group-hover:-translate-y-0.5 transition-transform" />}
            {loading ? 'Saving...' : productToEdit ? 'Update Changes' : 'Publish Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
