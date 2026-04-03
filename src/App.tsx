import { useState } from 'react';
import { Lightbulb, Plus, List, X } from 'lucide-react';
import ProductForm from './components/ProductForm';
import ProductList from './components/ProductList';

export default function App() {
  const [activeTab, setActiveTab] = useState<'list' | 'form'>('list');
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  const handleSwitchToList = () => {
    setEditingProduct(null);
    setActiveTab('list');
    setListRefreshKey(prev => prev + 1); // Force a refresh of the ProductList
  };

  const handleSwitchToForm = () => {
    setEditingProduct(null);
    setActiveTab('form');
  };

  const handleEditClick = (product: any) => {
    setEditingProduct(product);
  };

  return (
    <div className="dark flex h-screen w-full bg-background text-foreground overflow-hidden relative">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 backdrop-blur-xl flex flex-col items-center py-8 gap-8 transition-colors z-10">
        <div className="flex items-center gap-3 font-semibold text-xl tracking-tight text-primary">
          <div className="p-2 bg-primary/10 rounded-xl shadow-[0_0_15px_rgba(var(--primary),0.3)]">
            <Lightbulb className="w-6 h-6 text-primary" />
          </div>
          Magnific CRM
        </div>
        
        <nav className="flex-1 w-full px-4 flex flex-col gap-2 relative">
          <button
            onClick={handleSwitchToList}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all 
              ${activeTab === 'list' 
                ? 'bg-primary/10 text-primary shadow-sm border border-primary/20' 
                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
          >
            <List className="w-5 h-5" />
            Product Library
          </button>
          
          <button
            onClick={handleSwitchToForm}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all 
              ${activeTab === 'form' 
                ? 'bg-primary/10 text-primary shadow-sm border border-primary/20' 
                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
          >
            <Plus className="w-5 h-5" />
            Upload Product
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-background to-secondary/20 p-8 z-0">
        <div className="max-w-6xl mx-auto h-full flex flex-col">
          <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">
              {activeTab === 'list' ? 'Lighting Products Catalog' : 'Upload New Product'}
            </h1>
            <p className="text-muted-foreground mt-1">
              {activeTab === 'list' 
                ? 'Manage and view all your magnificent lighting assets.' 
                : 'Add a new product to your library by filling out the details.'}
            </p>
          </header>
          
          <div className="flex-1 relative">
            {activeTab === 'list' ? (
              <ProductList 
                key={listRefreshKey}
                onAddClick={handleSwitchToForm} 
                onEditClick={handleEditClick} 
              />
            ) : (
              <ProductForm 
                productToEdit={null} 
                onSuccess={handleSwitchToList} 
              />
            )}
          </div>
        </div>
      </main>

      {/* Edit Form Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-card rounded-3xl shadow-2xl border border-border mt-8 animate-in zoom-in-95 duration-300 overflow-hidden">
            {/* Modal Header & Close Button */}
            <div className="sticky top-0 z-20 flex justify-between items-center px-8 py-5 border-b border-border/50 bg-card/80 backdrop-blur-lg">
               <h2 className="text-2xl font-bold tracking-tight">Edit Product</h2>
               <button 
                 onClick={() => setEditingProduct(null)} 
                 className="p-2 bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground rounded-full transition-colors"
                 title="Close Window"
               >
                 <X className="w-6 h-6" />
               </button>
            </div>
            
            {/* The actual Product Form (using negative margins or ignoring it since it has padding) */}
            <div className="mb-8">
              <ProductForm 
                productToEdit={editingProduct} 
                onSuccess={handleSwitchToList} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
