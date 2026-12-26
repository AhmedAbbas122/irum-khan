import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import { buildBranchWhatsAppUrl } from '../data/salonBranches';
import { LUXURY_EASE, LiveAmbientBackground } from '../components/MotionPrimitives';

export function ProductsPage() {
  const { data, navigate } = useSalon();
  const products = useMemo(
    () => (data?.products || []).filter((p) => p.active !== false),
    [data?.products],
  );
  const [selectedBrand, setSelectedBrand] = useState('All');

  const brands = useMemo(() => {
    return ['All', ...Array.from(new Set(products.map((p) => p.brand)))];
  }, [products]);

  const filtered = useMemo(() => {
    if (selectedBrand === 'All') return products;
    return products.filter((p) => p.brand === selectedBrand);
  }, [products, selectedBrand]);

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-4"
        >
          <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
            Salon Shop
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal headline-balance">
            Products
          </h1>
          <p className="text-base text-[#E8D5C4]/85 max-w-xl">
            Ask our team about product stock and order directly on WhatsApp.
          </p>
        </motion.div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
        {products.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#171513]/10 p-10 text-center max-w-xl mx-auto space-y-4">
            <ShoppingBag className="w-8 h-8 text-[#9B322C] mx-auto" />
            <h2 className="font-serif-editorial text-3xl text-[#171513]">
              Ask Us About In-Salon Products
            </h2>
            <p className="text-sm text-[#171513]/75 leading-relaxed">
              Our product list is not published online yet. Message us on WhatsApp to check what is in stock at our G-10 or F-6 branch.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={buildBranchWhatsAppUrl(
                  'g10',
                  'Hi, I would like to ask about salon products available at G-10.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#25D366] text-[#0D0C0B] text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp G-10</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#171513]/20 text-xs uppercase tracking-[0.14em]"
              >
                View Services
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {brands.length > 2 && (
              <div className="flex flex-wrap gap-2">
                {brands.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => setSelectedBrand(brand)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs tracking-[0.14em] uppercase border transition-colors ${
                      selectedBrand === brand
                        ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                        : 'bg-white text-[#171513]/80 border-[#171513]/15 hover:border-[#171513]'
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((product) => {
                const priceText =
                  product.priceDisplay ||
                  (typeof product.priceAmount === 'number' &&
                  product.priceAmount > 0
                    ? `PKR ${product.priceAmount.toLocaleString('en-PK')}`
                    : 'Price on enquiry');
                const orderUrl = buildBranchWhatsAppUrl(
                  'g10',
                  `Hi, I would like to order ${product.brand} ${product.name}.`,
                );
                return (
                  <article
                    key={product.docId || product.id}
                    className="rounded-3xl bg-white border border-[#171513]/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-[#E8D5C4]/40 overflow-hidden">
                        {product.imageUrl ? (
                          <SafeImage
                            src={product.imageUrl}
                            alt={`${product.brand} ${product.name}`}
                            fallbackTitle={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#171513]/35">
                            <ShoppingBag className="w-10 h-10" />
                          </div>
                        )}
                      </div>
                      <div className="p-6 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em]">
                          <span className="text-[#9B322C]">{product.brand}</span>
                          <span
                            className={
                              product.inStock
                                ? 'text-emerald-700'
                                : 'text-[#A99586]'
                            }
                          >
                            {product.inStock ? 'In stock' : 'Out of stock'}
                          </span>
                        </div>
                        <h2 className="font-serif-editorial text-2xl text-[#171513]">
                          {product.name}
                        </h2>
                        {product.description && (
                          <p className="text-sm text-[#171513]/75 leading-relaxed">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-4 border-t border-[#171513]/10 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#171513] tabular-nums">
                        {priceText}
                      </span>
                      <a
                        href={orderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#25D366] text-[#0D0C0B] text-xs font-semibold hover:bg-[#1ebe5a] transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Order on WhatsApp</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
