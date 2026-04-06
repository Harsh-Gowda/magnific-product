import React, { useState, useEffect } from 'react'
import { Plus, LayoutGrid, BarChart3, Search, Bell, Package, Database, Info } from 'lucide-react'
import ProductForm from './components/ProductForm'
import ProductList from './components/ProductList'
import { supabase } from './supabaseClient'

function App() {
  const [view, setView] = useState<'list' | 'add'>('list')
  const [productToEdit, setProductToEdit] = useState<any | null>(null)
  const [stats, setStats] = useState({ total: 0, series: 0, variants: 0 })

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    const { count: total } = await supabase.from('product').select('*', { count: 'exact', head: true })
    const { data: variants } = await supabase.from('product_variant').select('id')
    setStats({
      total: total || 0,
      series: 0,
      variants: variants?.length || 0
    })
  }

  const handleEdit = (product: any) => {
    setProductToEdit(product)
    setView('add')
  }

  const handleSuccess = () => {
    setView('list')
    setProductToEdit(null)
    fetchStats()
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* --- STANDARD BLUE HEADER --- */}
      <header className="bg-white-600 text-white shadow-md sticky top-0 z-50 px-6 py-4">
        <nav className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-600" />
            <h1 className="font-bold text-xl tracking-tight leading-none">Magnific Product CRM</h1>
          </div>

          <div className="hidden lg:flex items-center gap-3 bg-blue-700/50 rounded-md px-4 py-1.5 border border-blue-500/30">
            <Search className="w-4 h-4 text-blue-200" />
            <input placeholder="Search products..." className="bg-transparent border-none outline-none text-sm w-48 text-white placeholder:text-white" />
          </div>

          {/* <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold leading-none">Admin User</p>
              <p className="text-[10px] text-blue-200 uppercase mt-0.5 font-semibold">Database Manager</p>
            </div>
            <div className="w-9 h-9 rounded bg-blue-800 flex items-center justify-center font-bold text-sm shadow-inner">
              HG
            </div>
          </div> */}
        </nav>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 space-y-8">

        {/* --- STATS SUMMARY --- */}
        {view === 'list' && (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex items-center gap-5">
              <div className="p-3 bg-blue-50 rounded text-blue-600"><LayoutGrid className="w-6 h-6" /></div>
              <div>
                <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Total Products</h3>
                <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex items-center gap-5">
              <div className="p-3 bg-blue-50 rounded text-blue-600"><BarChart3 className="w-6 h-6" /></div>
              <div>
                <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Total Variations</h3>
                <p className="text-2xl font-bold text-slate-900">{stats.variants}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg border-2 border-dashed border-blue-100 flex items-center justify-between">
              <div>
                <h3 className="text-blue-600 text-[10px] font-bold uppercase tracking-widest">Catalog Actions</h3>
                <p className="text-sm font-medium text-slate-500">Add new product entry</p>
              </div>
              <button
                onClick={() => setView('add')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded text-xs flex items-center gap-2 active:scale-95 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" /> ADD PRODUCT
              </button>
            </div>
          </section>
        )}

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          {view === 'list' ? (
            <div className="space-y-6">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" /> Product Master Catalog
                </h2>
              </div>
              <div className="px-6 pb-8">
                <ProductList onEditClick={handleEdit} onAddClick={() => setView('add')} />
              </div>
            </div>
          ) : (
            <div>
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <button onClick={() => setView('list')} className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-2 uppercase">
                  ← Back to List
                </button>
                <h2 className="text-lg font-bold text-slate-800">
                  {productToEdit ? 'Edit Product Variation' : 'New Product Entry'}
                </h2>
              </div>
              <div className="p-8">
                <ProductForm onSuccess={handleSuccess} productToEdit={productToEdit} />
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="py-8 px-6 bg-white border-t border-slate-200 text-center">
        <p className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
          Magnific Lighting &bull; Product Catalog Management &bull; 2026
        </p>
      </footer>
    </div>
  )
}

export default App
