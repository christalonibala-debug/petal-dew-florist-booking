'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import CustomSelect from '@/components/CustomSelect';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    product_name: '',
    category_id: '',
    price: '',
    description: '',
    image_url: '',
    is_available: true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase
        .from('products')
        .select('*, categories(category_name)')
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('category_name'),
    ]);
    setProducts(prods || []);
    setCategories(cats || []);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase
        .from('products')
        .select('*, categories(category_name)')
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('category_name'),
    ]).then(([{ data: prods }, { data: cats }]) => {
      if (!active) return;
      setProducts(prods || []);
      setCategories(cats || []);
      if (cats?.[0]) {
        setForm((prev) =>
          prev.category_id ? prev : { ...prev, category_id: cats[0].category_id }
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const uploadImage = async (file) => {
    const fileExt = file.name.split('.').pop();
    const safeBaseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${Date.now()}-${safeBaseName || 'bouquet'}.${fileExt}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(fileName, file);

    if (error) throw error;

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const resetForm = () => {
    setEditingId(null);
    setImageFile(null);
    setForm({
      product_name: '',
      category_id: categories?.[0]?.category_id || '',
      price: '',
      description: '',
      image_url: '',
      is_available: true,
    });
  };

  const startEdit = (product) => {
    setEditingId(product.product_id);
    setImageFile(null);
    setForm({
      product_name: product.product_name,
      category_id: product.category_id || categories?.[0]?.category_id || '',
      price: String(Math.round(Number(product.price))),
      description: product.description || '',
      image_url: product.image_url || '',
      is_available: product.is_available,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalImageUrl = form.image_url;
      if (imageFile) {
        finalImageUrl = await uploadImage(imageFile);
      }

      const payload = {
        product_name: form.product_name,
        category_id: form.category_id,
        price: Number(String(form.price).replace(/\./g, '')),
        description: form.description,
        image_url: finalImageUrl,
        is_available: form.is_available,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('product_id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
      }

      resetForm();
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStockStatus = async (productId, nextValue) => {
    const isAvailable = nextValue === 'available';
    await supabase
      .from('products')
      .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
      .eq('product_id', productId);
    loadData();
  };

  const deleteProduct = async (productId) => {
    if (!confirm('Delete this bouquet from catalog?')) return;
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('product_id', productId);
    if (error) alert('Cannot delete: ' + error.message);
    else {
      if (editingId === productId) resetForm();
      loadData();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold">Product Management</h1>
        <p className="text-xs text-taupe">
          {editingId
            ? 'Editing bouquet details — update fields below or cancel'
            : 'Add new bouquets or update catalog availability'}
        </p>
      </div>

      {/* Create / Edit Bouquet Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-ivory p-6 rounded-3xl border border-petal-border space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Bouquet Name"
            value={form.product_name}
            onChange={(e) => setForm({ ...form, product_name: e.target.value })}
            className="px-4 py-3 rounded-xl bg-cream border border-blush-border text-sm"
          />
          <CustomSelect
            value={form.category_id}
            onChange={(val) => setForm({ ...form, category_id: val })}
            placeholder="Select Category"
            buttonClassName="!rounded-xl !bg-cream !py-3 !text-sm !font-normal"
            options={categories.map((c) => ({
              value: c.category_id,
              label: c.category_name,
            }))}
          />
          <input
            type="number"
            required
            placeholder="Price (IDR, e.g. 380000)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="px-4 py-3 rounded-xl bg-cream border border-blush-border text-sm"
          />
          <CustomSelect
            value={form.is_available ? 'available' : 'sold_out'}
            onChange={(val) =>
              setForm({ ...form, is_available: val === 'available' })
            }
            buttonClassName="!rounded-xl !bg-cream !py-3 !text-sm !font-normal"
            options={[
              { value: 'available', label: 'Stock: Available (In Stock)' },
              { value: 'sold_out', label: 'Stock: Sold Out (Unavailable)' },
            ]}
          />
        </div>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          className="w-full px-4 py-2.5 rounded-xl bg-cream border border-blush-border text-xs"
        />

        <textarea
          rows="2"
          required
          placeholder="Bouquet Description..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-4 py-3 rounded-xl bg-cream border border-blush-border text-sm"
        />
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-full bg-petal text-white text-sm font-semibold hover:bg-petal-dark transition"
          >
            {saving
              ? 'Saving Bouquet...'
              : editingId
              ? 'Save Changes'
              : '+ Add Bouquet to Catalog'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-3 rounded-full border border-blush-border bg-cream text-taupe text-sm font-semibold hover:text-cocoa transition"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Product Table */}
      <div className="bg-ivory rounded-3xl border border-petal-border overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-blush-border text-xs uppercase text-taupe">
            <tr>
              <th className="p-4">Bouquet</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blush-border">
            {products.map((p) => (
              <tr key={p.product_id}>
                <td className="p-4 flex items-center gap-3">
                  <img
                    src={p.image_url || 'https://placehold.co/80x80'}
                    alt={p.product_name}
                    className="w-12 h-12 rounded-xl object-cover bg-cream"
                  />
                  <span className="font-semibold">{p.product_name}</span>
                </td>
                <td className="p-4 text-xs text-taupe">
                  {p.categories?.category_name}
                </td>
                <td className="p-4 font-semibold">
                  Rp {Number(p.price).toLocaleString('id-ID')}
                </td>
                <td className="p-4">
                  <CustomSelect
                    value={p.is_available ? 'available' : 'sold_out'}
                    onChange={(val) => updateStockStatus(p.product_id, val)}
                    className="w-32"
                    buttonClassName={`!py-1.5 !px-3 ${
                      p.is_available
                        ? '!bg-sage-soft !text-sage !border-sage/30'
                        : '!bg-alabaster !text-taupe'
                    }`}
                    options={[
                      { value: 'available', label: 'Available' },
                      { value: 'sold_out', label: 'Sold Out' },
                    ]}
                  />
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEdit(p)}
                      className="px-3 py-1 rounded-full bg-babyblue-soft text-babyblue-text text-xs font-semibold hover:opacity-80 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteProduct(p.product_id)}
                      className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}