'use client';
import { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Eye,
  X,
  Sparkles,
  CalendarHeart,
  Truck,
  CheckCircle2,
  MapPin,
  Clock,
  AtSign,
  Phone,
  Droplets,
  HeartHandshake,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';
import CustomSelect from '@/components/CustomSelect';

export default function CatalogPage() {
  const { addToCart } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedBouquet, setSelectedBouquet] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const [{ data: prodData }, { data: catData }] = await Promise.all([
        supabase
          .from('products')
          .select('*, categories(category_name)')
          .order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('category_name'),
      ]);
      setProducts(prodData || []);
      setCategories(catData || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = products
    .filter((p) => {
      const matchesCat =
        selectedCategory === 'all' || p.category_id === selectedCategory;
      const matchesSearch =
        p.product_name.toLowerCase().includes(search.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
      return 0;
    });

  return (
    <div className="flex flex-col min-h-screen">
      <main className="max-w-7xl w-full mx-auto px-6 py-10 space-y-16 flex-1">
        {/* Pastel Hero Banner with Studio Highlights */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-petal-blush via-ivory to-babyblue-soft border border-petal-border p-8 md:p-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 animate-fade-up">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] text-xs font-medium text-petal border border-petal-border shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-sage" />
                Fresh Hand-Tied Blooms • Scheduled Delivery
              </span>
              <h1 className="font-serif text-4xl md:text-5xl font-bold text-cocoa leading-tight">
                Blush Petals &amp; Sky Ribbons for{' '}
                <span className="italic text-petal">Every Story.</span>
              </h1>
              <p className="text-taupe text-sm md:text-base leading-relaxed">
                Curated fresh bouquets in soft pastel palettes. Choose your
                arrangement, include a custom greeting card, and reserve your
                delivery date seamlessly.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#catalog"
                  className="px-6 py-3 rounded-full bg-petal text-white text-sm font-medium shadow-sm hover:bg-petal-dark hover:-translate-y-0.5 transition"
                >
                  Explore Signature Blooms
                </a>
                <a
                  href="#how-it-works"
                  className="px-6 py-3 rounded-full bg-[#FFFDF9] text-cocoa text-sm font-medium border border-blush-border hover:border-petal hover:-translate-y-0.5 transition"
                >
                  How Booking Works
                </a>
              </div>
            </div>

            {/* Right-Side Studio Promise Card */}
            <div
              style={{ animationDelay: '120ms' }}
              className="lg:col-span-5 bg-[#FFFDF9]/95 rounded-3xl border border-petal-border p-6 space-y-4 shadow-sm animate-fade-up bouquet-card-hover"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-petal">
                Petal &amp; Dew Studio Promise
              </p>
              <div className="space-y-3 text-xs text-taupe">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-petal shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-cocoa">Morning-Cut Stems:</strong> Hand-selected fresh flowers arranged on the day of your delivery.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <HeartHandshake className="w-4 h-4 text-petal shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-cocoa">Complimentary Message Card:</strong> Personalized printed note tucked inside every ribbon tie.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <Droplets className="w-4 h-4 text-petal shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-cocoa">Hydration Wrap:</strong> Kept fresh with hidden water tubes during courier transit.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filter, Sort & Search Bar */}
        <section id="catalog" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl font-bold text-cocoa">
                Signature Arrangements
              </h2>
              <p className="text-xs text-taupe mt-1">
                Select a bouquet to view details or reserve for your special date
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-taupe absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search bouquets..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-ivory border border-blush-border text-sm focus:outline-none focus:border-petal transition"
                />
              </div>

              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                className="w-full sm:w-48"
                buttonClassName="py-2.5"
                options={[
                  { value: 'newest', label: 'Sort: Featured' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                ]}
              />
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-full text-xs font-medium transition ${
                selectedCategory === 'all'
                  ? 'bg-petal text-white shadow-xs'
                  : 'bg-ivory text-taupe border border-blush-border hover:border-petal hover:-translate-y-0.5'
              }`}
            >
              All Blooms
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category_id}
                onClick={() => setSelectedCategory(cat.category_id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition ${
                  selectedCategory === cat.category_id
                    ? 'bg-petal text-white shadow-xs'
                    : 'bg-ivory text-taupe border border-blush-border hover:border-petal hover:-translate-y-0.5'
                }`}
              >
                {cat.category_name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          {loading ? (
            <p className="text-sm text-taupe py-12 text-center">
              Arranging fresh flowers...
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-taupe py-12 text-center">
              No bouquets match your filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filtered.map((product, index) => (
                <div
                  key={product.product_id}
                  style={{ animationDelay: `${Math.min(index * 70, 350)}ms` }}
                  className="group bg-ivory rounded-3xl border border-petal-border overflow-hidden flex flex-col bouquet-card-hover animate-fade-up"
                >
                  <div
                    onClick={() => setSelectedBouquet(product)}
                    className="relative h-64 bg-alabaster overflow-hidden cursor-pointer"
                  >
                    <img
                      src={
                        product.image_url ||
                        'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80'
                      }
                      alt={product.product_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#FFFDF9] text-[11px] font-medium text-cocoa shadow-2xs">
                      {product.categories?.category_name || 'Bouquet'}
                    </span>
                    <span
                      className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
                        product.is_available
                          ? 'bg-sage-soft text-sage'
                          : 'bg-cocoa text-cream'
                      }`}
                    >
                      {product.is_available ? 'In Stock' : 'Sold Out'}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-cocoa">
                        {product.product_name}
                      </h3>
                      <p className="text-xs text-taupe mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-blush-border space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-base text-petal">
                          Rp {Number(product.price).toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedBouquet(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-blush-border bg-[#FFFDF9] text-cocoa text-xs font-medium hover:border-petal hover:text-petal transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Details
                        </button>

                        <button
                          disabled={!product.is_available}
                          onClick={() => addToCart(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-petal text-white text-xs font-medium hover:bg-petal-dark disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {product.is_available ? 'Add to Bag' : 'Unavailable'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* How It Works Section (Placed Cleanly Below Catalog) */}
        <section
          id="how-it-works"
          className="bg-ivory rounded-3xl border border-petal-border p-8 md:p-10 space-y-6"
        >
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-petal">
              Simple 3-Step Reservation
            </span>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-cocoa">
              How Petal &amp; Dew Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFDF9] rounded-2xl border border-blush-border p-5 flex items-start gap-4 bouquet-card-hover">
              <div className="w-10 h-10 rounded-full bg-petal-blush text-petal flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-cocoa">
                  1. Choose Your Bouquet
                </h3>
                <p className="text-xs text-taupe mt-1 leading-relaxed">
                  Pick from our daily fresh hand-tied arrangements for any milestone.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFDF9] rounded-2xl border border-blush-border p-5 flex items-start gap-4 bouquet-card-hover">
              <div className="w-10 h-10 rounded-full bg-babyblue-soft text-babyblue-text flex items-center justify-center shrink-0">
                <CalendarHeart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-cocoa">
                  2. Schedule &amp; Personalize
                </h3>
                <p className="text-xs text-taupe mt-1 leading-relaxed">
                  Set your preferred delivery date, upload payment proof, and add a card note.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFDF9] rounded-2xl border border-blush-border p-5 flex items-start gap-4 bouquet-card-hover">
              <div className="w-10 h-10 rounded-full bg-sage-soft text-sage flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-cocoa">
                  3. Track in Real-Time
                </h3>
                <p className="text-xs text-taupe mt-1 leading-relaxed">
                  Follow every stage from studio preparation until your blooms arrive.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Studio Footer */}
      <footer className="mt-16 bg-ivory border-t border-blush-border">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h3 className="font-serif text-xl font-bold text-cocoa">
              Petal <span className="text-petal">&amp;</span> Dew Botanical Studio
            </h3>
            <p className="text-xs text-taupe leading-relaxed max-w-sm">
              Handcrafted pastel floral arrangements made fresh every morning for
              birthdays, graduations, anniversaries, and heartfelt surprises.
            </p>
          </div>

          <div className="space-y-2 text-xs text-taupe">
            <p className="font-semibold text-cocoa uppercase tracking-wider">
              Studio &amp; Hours
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-petal" />
              Jl. Senopati No. 48, Kebayoran Baru, Jakarta Selatan
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-petal" />
              Mon – Sun: 08:00 – 20:00 WIB
            </p>
          </div>

          <div className="space-y-2 text-xs text-taupe">
            <p className="font-semibold text-cocoa uppercase tracking-wider">
              Customer Concierge
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-petal" />
              WhatsApp: +62 812-8890-4421
            </p>
            <p className="flex items-center gap-2">
              <AtSign className="w-3.5 h-3.5 text-petal" />
              @petalanddew.studio
            </p>
          </div>
        </div>
        <div className="border-t border-blush-border py-4 text-center text-[11px] text-taupe">
          © 2026 Petal &amp; Dew Botanical Studio. All rights reserved.
        </div>
      </footer>

      {/* Solid Opaque Bouquet Details Modal (No Bleed-Through) */}
      {selectedBouquet && (
        <div
          onClick={() => setSelectedBouquet(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-3xl border border-petal-border max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 animate-modal-pop"
          >
            <div className="h-72 md:h-full bg-[#F7F1EE]">
              <img
                src={
                  selectedBouquet.image_url ||
                  'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80'
                }
                alt={selectedBouquet.product_name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-[#FFFDF9] p-6 md:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-petal-blush text-petal text-xs font-semibold">
                    {selectedBouquet.categories?.category_name || 'Bouquet'}
                  </span>
                  <button
                    onClick={() => setSelectedBouquet(null)}
                    className="p-1.5 rounded-full bg-[#F7F1EE] text-taupe hover:text-cocoa"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-serif text-2xl font-bold text-cocoa">
                  {selectedBouquet.product_name}
                </h3>

                <p className="font-bold text-lg text-petal">
                  Rp {Number(selectedBouquet.price).toLocaleString('id-ID')}
                </p>

                <p className="text-xs text-taupe leading-relaxed">
                  {selectedBouquet.description}
                </p>

                <div className="pt-2 space-y-1.5 border-t border-blush-border text-xs text-taupe">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sage shrink-0" />
                    Fresh morning-cut stems &amp; water tube hydration
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sage shrink-0" />
                    Includes signature satin ribbon &amp; greeting card
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sage shrink-0" />
                    Same-day &amp; scheduled courier delivery
                  </p>
                </div>

                <div className="pt-1">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      selectedBouquet.is_available
                        ? 'bg-sage-soft text-sage'
                        : 'bg-alabaster text-taupe'
                    }`}
                  >
                    {selectedBouquet.is_available
                      ? 'Status: Available for Booking'
                      : 'Status: Sold Out'}
                  </span>
                </div>
              </div>

              <button
                disabled={!selectedBouquet.is_available}
                onClick={() => {
                  addToCart(selectedBouquet);
                  setSelectedBouquet(null);
                }}
                className="w-full py-3 rounded-full bg-petal text-white text-sm font-semibold hover:bg-petal-dark disabled:opacity-40 transition"
              >
                {selectedBouquet.is_available
                  ? '+ Add to Bag & Book'
                  : 'Currently Sold Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}