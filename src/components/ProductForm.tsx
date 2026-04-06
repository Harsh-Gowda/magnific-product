import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, Loader2, ImagePlus, Info, Layers, Plus, Trash2, ChevronDown, ChevronUp, Palette, Tag, UploadCloud, Ruler, Zap
} from 'lucide-react';
import { supabase } from '../supabaseClient';

interface ProductFormProps {
  onSuccess: () => void;
  productToEdit: any | null;
}

interface Finish {
  id: string;
  name: string;
}

interface SKU {
  id: string;
  price_inr: number;
  light_colour: string;
}

interface Wattage {
  id: string;
  wattage: number;
  shape: 'RD' | 'SQ';
  dim_diameter_mm: number;
  dim_length_mm: number;
  dim_width_mm: number;
  dim_height_mm: number;
  cutout_diam_mm: number;
  cutout_length_mm: number;
  cutout_width_mm: number;
  lumen_min: number;
  lumen_max: number;
  voltage_range: string;
  skus: SKU[];
  isExpanded?: boolean;
}

interface FinishGroup {
  id: string;
  finish_id: string;
  imageFile: File | null;
  imagePreview: string;
  wattages: Wattage[];
}

export default function ProductForm({ onSuccess, productToEdit }: ProductFormProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [finishes, setFinishes] = useState<Finish[]>([]);

  const [productData, setProductData] = useState({
    model_number: '',
    series_name: '',
    category: 'spot_lights',
    led_brand: 'osram' as any,
    ip_rating: 20,
    cri_min: 80,
    cri_max: 90,
    beam_angle: 36,
    warranty_years: 2,
    has_anti_glare: false,
    has_dali: false,
    has_triac_dimming: false,
    has_cct_remote: false,
    has_bluetooth: false,
    ies_available: false,
    is_tiltable: false,
    is_shadow_less: false,
    notes: '',
  });

  const [finishGroups, setFinishGroups] = useState<FinishGroup[]>([
    {
      id: crypto.randomUUID(),
      finish_id: '',
      imageFile: null,
      imagePreview: '',
      wattages: [
        {
          id: crypto.randomUUID(),
          wattage: 7.0, shape: 'RD',
          dim_diameter_mm: 0, dim_length_mm: 0, dim_width_mm: 0, dim_height_mm: 0,
          cutout_diam_mm: 0, cutout_length_mm: 0, cutout_width_mm: 0,
          lumen_min: 0, lumen_max: 0,
          voltage_range: 'AC 85-265V',
          isExpanded: true,
          skus: [{ id: crypto.randomUUID(), price_inr: 0, light_colour: 'warm_white_3k' }]
        }
      ]
    }
  ]);

  useEffect(() => {
    fetchFinishes();
  }, []);

  // --- EDIT MODE: POPULATE STATE ---
  useEffect(() => {
    if (productToEdit) {
      setProductData({
        model_number: productToEdit.model_number || '',
        series_name: productToEdit.series_name || '',
        category: productToEdit.category || 'spot_lights',
        led_brand: productToEdit.led_brand || 'osram',
        ip_rating: productToEdit.ip_rating || 20,
        cri_min: productToEdit.cri_min || 80,
        cri_max: productToEdit.cri_max || 90,
        beam_angle: productToEdit.beam_angle || 36,
        warranty_years: productToEdit.warranty_years || 2,
        has_anti_glare: productToEdit.has_anti_glare || false,
        has_dali: productToEdit.has_dali || false,
        has_triac_dimming: productToEdit.has_triac_dimming || false,
        has_cct_remote: productToEdit.has_cct_remote || false,
        has_bluetooth: productToEdit.has_bluetooth || false,
        ies_available: productToEdit.ies_available || false,
        is_tiltable: productToEdit.is_tiltable || false,
        is_shadow_less: productToEdit.is_shadow_less || false,
        notes: productToEdit.notes || '',
      });

      const dbVariants = productToEdit.product_variant || [];
      if (dbVariants.length > 0) {
        const finishMap: Record<string, FinishGroup> = {};

        dbVariants.forEach((v: any) => {
          const vSkus = v.variant_sku || [];
          vSkus.forEach((sku: any) => {
            const fId = sku.finish_id;
            if (!finishMap[fId]) {
              finishMap[fId] = {
                id: crypto.randomUUID(),
                finish_id: fId,
                imageFile: null,
                imagePreview: v.img_url || '',
                wattages: []
              };
            }

            let existingW = finishMap[fId].wattages.find(w => w.wattage === v.wattage && w.shape === v.shape);
            if (!existingW) {
              existingW = {
                id: crypto.randomUUID(),
                wattage: v.wattage,
                shape: v.shape,
                dim_diameter_mm: v.dim_diameter_mm || 0,
                dim_length_mm: v.dim_length_mm || 0,
                dim_width_mm: v.dim_width_mm || 0,
                dim_height_mm: v.dim_height_mm || 0,
                cutout_diam_mm: v.cutout_diam_mm || 0,
                cutout_length_mm: v.cutout_length_mm || 0,
                cutout_width_mm: v.cutout_width_mm || 0,
                lumen_min: v.lumen_min || 0,
                lumen_max: v.lumen_max || 0,
                voltage_range: v.voltage_range || 'AC 85-265V',
                isExpanded: false,
                skus: []
              };
              finishMap[fId].wattages.push(existingW);
            }

            if (!existingW.skus.find(s => s.light_colour === sku.light_colour)) {
              existingW.skus.push({
                id: crypto.randomUUID(),
                light_colour: sku.light_colour,
                price_inr: sku.price_inr
              });
            }
          });
        });

        const reconstructed = Object.values(finishMap);
        if (reconstructed.length > 0) {
            setFinishGroups(reconstructed);
        }
      }
    }
  }, [productToEdit]);

  const fetchFinishes = async () => {
    const { data } = await supabase.from('finish').select('id, name').order('name');
    if (data) {
      setFinishes(data);
      if (!productToEdit) {
        setFinishGroups(prev => prev.map(g => g.finish_id ? g : { ...g, finish_id: data[0]?.id || '' }));
      }
    }
  };

  const addFinishGroup = () => {
    setFinishGroups([...finishGroups, {
      id: crypto.randomUUID(),
      finish_id: finishes[0]?.id || '',
      imageFile: null,
      imagePreview: '',
      wattages: [{
        id: crypto.randomUUID(),
        wattage: 0, shape: 'RD',
        dim_diameter_mm: 0, dim_length_mm: 0, dim_width_mm: 0, dim_height_mm: 0,
        cutout_diam_mm: 0, cutout_length_mm: 0, cutout_width_mm: 0,
        lumen_min: 0, lumen_max: 0,
        voltage_range: 'AC 85-265V',
        isExpanded: true,
        skus: [{ id: crypto.randomUUID(), price_inr: 0, light_colour: 'warm_white_3k' }]
      }]
    }]);
  };

  const removeFinishGroup = (id: string) => {
    if (finishGroups.length <= 1) return;
    setFinishGroups(finishGroups.filter(g => g.id !== id));
  };

  const updateFinishGroup = (id: string, fields: Partial<FinishGroup>) => {
    setFinishGroups(finishGroups.map(g => g.id === id ? { ...g, ...fields } : g));
  };

  const addWattage = (gId: string) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: [...g.wattages, {
        id: crypto.randomUUID(),
        wattage: 0, shape: 'RD',
        dim_diameter_mm: 0, dim_length_mm: 0, dim_width_mm: 0, dim_height_mm: 0,
        cutout_diam_mm: 0, cutout_length_mm: 0, cutout_width_mm: 0,
        lumen_min: 0, lumen_max: 0,
        voltage_range: 'AC 85-265V',
        isExpanded: true,
        skus: [{ id: crypto.randomUUID(), price_inr: 0, light_colour: 'warm_white_3k' }]
      }]
    } : g));
  };

  const removeWattage = (gId: string, wId: string) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: g.wattages.length > 1 ? g.wattages.filter(w => w.id !== wId) : g.wattages
    } : g));
  };

  const updateWattage = (gId: string, wId: string, fields: Partial<Wattage>) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: g.wattages.map(w => w.id === wId ? { ...w, ...fields } : w)
    } : g));
  };

  const addSku = (gId: string, wId: string) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: g.wattages.map(w => w.id === wId ? {
        ...w,
        skus: [...w.skus, { id: crypto.randomUUID(), price_inr: 0, light_colour: 'warm_white_3k' }]
      } : w)
    } : g));
  };

  const removeSku = (gId: string, wId: string, sId: string) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: g.wattages.map(w => w.id === wId ? {
        ...w,
        skus: w.skus.length > 1 ? w.skus.filter(s => s.id !== sId) : w.skus
      } : w)
    } : g));
  };

  const updateSku = (gId: string, wId: string, sId: string, fields: Partial<SKU>) => {
    setFinishGroups(finishGroups.map(g => g.id === gId ? {
      ...g,
      wattages: g.wattages.map(w => w.id === wId ? {
        ...w,
        skus: w.skus.map(s => s.id === sId ? { ...s, ...fields } : s)
      } : w)
    } : g));
  };

  const handleProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { name, value, type } = e.target;
      setProductData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
  };

  const handleToggle = (name: string) => {
    setProductData(prev => ({ ...prev, [name]: !(prev as any)[name] }));
  };

  const handleImageFileChange = (gId: string, file: File) => {
    updateFinishGroup(gId, {
      imageFile: file,
      imagePreview: URL.createObjectURL(file)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!productData.model_number) throw new Error("Model number is required.");
      
      let productId = '';
      
      // 1. Update/Add Product row
      if (productToEdit) {
        productId = productToEdit.id;
        const { error: upError } = await supabase
          .from('product')
          .update({ ...productData })
          .eq('id', productId);
        if (upError) throw upError;

        // --- MANUAL CASCADE CLEANUP ---
        // Get existing variants to remove their SKUs first (to satisfy FK constraints)
        const { data: oldVars } = await supabase
          .from('product_variant')
          .select('id')
          .eq('product_id', productId);
        
        if (oldVars && oldVars.length > 0) {
          const oldIds = oldVars.map(v => v.id);
          const { error: skuDelErr } = await supabase.from('variant_sku').delete().in('variant_id', oldIds);
          if (skuDelErr) throw skuDelErr;
        }

        const { error: varDelErr } = await supabase.from('product_variant').delete().eq('product_id', productId);
        if (varDelErr) throw varDelErr;
      } else {
        const { data: product, error: pError } = await supabase
          .from('product')
          .insert([{ ...productData }])
          .select().single();
        if (pError) throw pError;
        productId = product.id;
      }

      // --- CONSOLIDATION LOGIC: Group variants by (wattage, shape) ---
      const consolidatedVariants: Record<string, { w: Wattage, img_url: string }> = {};
      
      for (const group of finishGroups) {
        let current_group_img = group.imagePreview;

        if (group.imageFile) {
          const fileExt = group.imageFile.name.split('.').pop();
          const fileName = `${productId}/${group.finish_id}_${Date.now()}.${fileExt}`;
          const { error: uploadErr } = await supabase.storage.from('product-images').upload(fileName, group.imageFile);
          if (uploadErr) throw uploadErr;
          const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(fileName);
          current_group_img = publicUrl;
        }

        for (const w of group.wattages) {
          const key = `${w.wattage}_${w.shape}`;
          // If multiple groups have the same wattage, the LAST one's image wins 
          // (or we could just take the first one).
          if (!consolidatedVariants[key]) {
            consolidatedVariants[key] = { w, img_url: current_group_img };
          }
        }
      }

      // 2. Insert Unique Variants and Build ID Map
      const variantIdMap: Record<string, string> = {};
      const uniqueVariations = Object.values(consolidatedVariants);

      for (const item of uniqueVariations) {
        const w = item.w;
        const { data: variant, error: vError } = await supabase
          .from('product_variant')
          .insert([{ 
            product_id: productId,
            wattage: w.wattage, shape: w.shape,
            dim_diameter_mm: w.dim_diameter_mm, dim_length_mm: w.dim_length_mm, 
            dim_width_mm: w.dim_width_mm, dim_height_mm: w.dim_height_mm,
            cutout_diam_mm: w.cutout_diam_mm, cutout_length_mm: w.cutout_length_mm, 
            cutout_width_mm: w.cutout_width_mm, voltage_range: w.voltage_range,
            lumen_min: w.lumen_min, lumen_max: w.lumen_max,
            img_url: item.img_url
          }])
          .select().single();
        if (vError) throw vError;
        
        const key = `${w.wattage}_${w.shape}`;
        variantIdMap[key] = variant.id;
      }

      // 3. Insert SKUs linked to the correct variant IDs
      for (const group of finishGroups) {
        for (const w of group.wattages) {
          const key = `${w.wattage}_${w.shape}`;
          const dbVariantId = variantIdMap[key];
          
          if (!dbVariantId) continue;

          const skusToInsert = w.skus.map(s => ({ 
            variant_id: dbVariantId, 
            finish_id: group.finish_id,
            light_colour: s.light_colour,
            price_inr: s.price_inr
          }));
          
          const { error: sError } = await supabase.from('variant_sku').insert(skusToInsert);
          if (sError) throw sError;
        }
      }

      setSuccess(true);
      setTimeout(() => onSuccess(), 1500);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <CheckCircle2 className="w-16 h-16 text-green-500" />
        <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-800">{productToEdit ? 'Product Updated' : 'Product Added'}</h2>
            <p className="text-slate-500 text-sm">Product variations have been synchronized with the database.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      <form onSubmit={handleSubmit} className="space-y-10">
        {error && <div className="bg-red-50 text-red-700 border border-red-200 px-4 py-3 rounded text-sm flex items-center gap-2">
          <Info className="w-4 h-4" /> {error}
        </div>}

        <div className="space-y-6">
           <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs">Standard Product Details</h3>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Model Number *</label>
                <input required name="model_number" value={productData.model_number} onChange={handleProductChange} placeholder="e.g. SL-629" className="standard-input w-full" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Series Name</label>
                <input name="series_name" value={productData.series_name} onChange={handleProductChange} placeholder="CLASSY" className="standard-input w-full" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Category</label>
                <select name="category" value={productData.category} onChange={handleProductChange} className="standard-input w-full">
                  <option value="spot_lights">Spot Lights</option>
                  <option value="dot_lights">Dot Lights</option>
                  <option value="laser_lights">Laser Lights</option>
                  <option value="cob_general">COB General</option>
                  <option value="surface_lights">Surface Lights</option>
                </select>
              </div>
           </div>

           <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">LED Brand</label>
                <select name="led_brand" value={productData.led_brand} onChange={handleProductChange} className="standard-input w-full">
                  <option value="osram">Osram</option><option value="bridgelux">Bridgelux</option><option value="cree">Cree</option><option value="epistar">Epistar</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">IP Rating</label>
                <input type="number" name="ip_rating" value={productData.ip_rating} onChange={handleProductChange} className="standard-input w-full" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Beam Angle (Deg)</label>
                <input type="number" name="beam_angle" value={productData.beam_angle} onChange={handleProductChange} className="standard-input w-full" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">CRI Min</label>
                <input type="number" name="cri_min" value={productData.cri_min} onChange={handleProductChange} className="standard-input w-full" />
              </div>
           </div>
        </div>

        <div className="space-y-8">
           <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs">Body Variations & Wattages</h3>
              <button type="button" onClick={addFinishGroup} className="text-blue-600 hover:text-blue-800 text-xs font-bold flex items-center gap-1 uppercase">
                <Plus className="w-4 h-4" /> Add Body Finish Group
              </button>
           </div>

           <div className="space-y-8">
             {finishGroups.map((group, gIndex) => (
               <div key={group.id} className="border border-slate-200 rounded-md p-6 space-y-6 bg-slate-50/30">
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] bg-slate-800 text-white px-2 py-0.5 rounded font-bold uppercase">Variation Set #{gIndex+1}</span>
                    <button onClick={() => removeFinishGroup(group.id)} className="text-red-500 hover:text-red-700 p-1"><Trash2 className="w-5 h-5" /></button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                    <div className="space-y-4">
                       <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-slate-500 uppercase">Body Color</label>
                          <select value={group.finish_id} onChange={(e) => updateFinishGroup(group.id, { finish_id: e.target.value })} className="standard-input w-full">
                             {finishes.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                          </select>
                       </div>
                       <div className="p-3 bg-blue-50 border border-blue-100 rounded text-[10px] text-blue-700 font-medium">
                          The image selected here will apply to all wattage options in this group.
                       </div>
                    </div>

                    <div className="relative h-40 bg-white border border-slate-200 rounded flex flex-col items-center justify-center overflow-hidden">
                       {group.imagePreview ? <img src={group.imagePreview} className="w-full h-full object-contain p-4" /> : (
                         <div className="text-center space-y-1">
                             <ImagePlus className="w-8 h-8 text-slate-300 mx-auto" />
                             <p className="text-[10px] font-bold text-slate-400 uppercase">Upload Finish Image</p>
                         </div>
                       )}
                       <input type="file" onChange={(e) => e.target.files?.[0] && handleImageFileChange(group.id, e.target.files[0])} className="absolute inset-0 opacity-0 cursor-pointer" title="Upload" />
                    </div>
                 </div>

                 <div className="space-y-6 pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                       <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Wattage Matrix</h4>
                       <button type="button" onClick={() => addWattage(group.id)} className="text-blue-600 hover:text-blue-800 text-[10px] font-bold flex items-center gap-1 uppercase">
                         <Plus className="w-3.5 h-3.5" /> Add Wattage
                       </button>
                    </div>

                    <div className="space-y-4">
                       {group.wattages.map((w) => (
                         <div key={w.id} className="bg-white border border-slate-200 rounded p-5 space-y-6 shadow-sm">
                            <div className="flex flex-wrap items-end gap-6 border-b border-slate-50 pb-4">
                               <div className="space-y-1.5"><label className="text-[10px] font-bold text-slate-400 uppercase">Power (W)</label>
                               <input type="number" step="0.1" value={w.wattage} onChange={(e) => updateWattage(group.id, w.id, { wattage: parseFloat(e.target.value) })} className="standard-input w-24 font-bold" /></div>
                               <div className="space-y-1.5"><label className="text-[10px] font-bold text-slate-400 uppercase">Shape</label>
                               <select value={w.shape} onChange={(e) => updateWattage(group.id, w.id, { shape: e.target.value as any })} className="standard-input w-32">
                                 <option value="RD">Round</option><option value="SQ">Square</option>
                               </select></div>
                               <div className="space-y-1.5"><label className="text-[10px] font-bold text-slate-400 uppercase">Voltage Range</label>
                               <input value={w.voltage_range} onChange={(e) => updateWattage(group.id, w.id, { voltage_range: e.target.value })} className="standard-input w-48" /></div>
                               <button type="button" onClick={() => removeWattage(group.id, w.id)} className="text-red-400 hover:text-red-600 ml-auto pb-2"><Trash2 className="w-4 h-4" /></button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                               <div className="space-y-3">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dimensions (mm)</label>
                                  <div className="grid grid-cols-3 gap-3">
                                     {w.shape === 'RD' ? (
                                        <>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Outer Dia</label><input type="number" value={w.dim_diameter_mm} onChange={(e) => updateWattage(group.id, w.id, { dim_diameter_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Height</label><input type="number" value={w.dim_height_mm} onChange={(e) => updateWattage(group.id, w.id, { dim_height_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Cutout Dia</label><input type="number" value={w.cutout_diam_mm} onChange={(e) => updateWattage(group.id, w.id, { cutout_diam_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                        </>
                                     ) : (
                                        <>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Length</label><input type="number" value={w.dim_length_mm} onChange={(e) => updateWattage(group.id, w.id, { dim_length_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Width</label><input type="number" value={w.dim_width_mm} onChange={(e) => updateWattage(group.id, w.id, { dim_width_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                          <div className="space-y-1"><label className="text-[8px] font-bold text-slate-500 uppercase">Height</label><input type="number" value={w.dim_height_mm} onChange={(e) => updateWattage(group.id, w.id, { dim_height_mm: parseFloat(e.target.value) })} className="w-full standard-input text-xs" /></div>
                                        </>
                                     )}
                                  </div>
                               </div>

                               <div className="space-y-4">
                                  <div className="flex items-center justify-between"><label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Color Variation & Price</label>
                                  <button type="button" onClick={() => addSku(group.id, w.id)} className="text-[9px] font-bold text-blue-600 hover:underline uppercase">+ Add Light Color</button></div>
                                  <div className="space-y-2">
                                     {w.skus.map((s) => (
                                       <div key={s.id} className="flex gap-3 items-center bg-slate-50 px-3 py-2 rounded border border-slate-100">
                                          <select value={s.light_colour} onChange={(e) => updateSku(group.id, w.id, s.id, { light_colour: e.target.value })} className="flex-1 bg-transparent text-xs font-bold outline-none border-none p-0 cursor-pointer">
                                             <option value="warm_white_3k">3000K Warm</option><option value="neutral_white_4k">4000K Neutral</option><option value="cool_white_6k">6000K Cool</option><option value="cct_adjustable">CCT Adjustable</option>
                                          </select>
                                          <div className="w-24 flex items-center gap-1"><span className="text-[10px] font-bold opacity-40">₹</span><input type="number" value={s.price_inr} onChange={(e) => updateSku(group.id, w.id, s.id, { price_inr: parseFloat(e.target.value) })} className="w-full bg-transparent text-xs font-bold outline-none border-b border-slate-200 focus:border-blue-500" /></div>
                                          <button type="button" onClick={() => removeSku(group.id, w.id, s.id)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                                       </div>
                                     ))}
                                  </div>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>
               </div>
             ))}
           </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-8">
           {[
             { label: 'Anti Glare', key: 'has_anti_glare' }, { label: 'DALI Option', key: 'has_dali' }, 
             { label: 'Triac Dim', key: 'has_triac_dimming' }, { label: 'Tiltable', key: 'is_tiltable' },
             { label: 'CCT Remote', key: 'has_cct_remote' }, { label: 'Bluetooth', key: 'has_bluetooth' }
           ].map(f => (
             <label key={f.key} className="flex items-center gap-3 p-3 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={(productData as any)[f.key]} onChange={() => handleToggle(f.key)} className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" />
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">{f.label}</span>
             </label>
           ))}
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end">
          <button type="submit" disabled={loading} className="btn-blue px-10 py-3 uppercase tracking-widest text-xs">
             {loading ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : (productToEdit ? 'UPDATE PRODUCT' : 'SAVE PRODUCT & VARIATIONS')}
          </button>
        </div>
      </form>
    </div>
  );
}
