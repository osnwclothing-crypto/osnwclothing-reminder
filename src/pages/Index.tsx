import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ProductCard from '@/components/ProductCard';
import ProductModal from '@/components/ProductModal';
import LimitedDropsSection from '@/components/LimitedDropsSection';
import { toast } from 'sonner';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import Autoplay from 'embla-carousel-autoplay';

type Product = Tables<'products'>;

const Index = () => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [email, setEmail] = useState('');
  const [timeLeft, setTimeLeft] = useState({ days: 3, hours: 12, minutes: 45, seconds: 30 });

  const { data: products, isLoading, isError, error } = useQuery<Product[], Error>({
    queryKey: ['products'],
    queryFn: async () => {
      // Load latest products (no featured-only filter) so storefront shows items
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        let { days, hours, minutes, seconds } = prev;
        if (seconds > 0) {
          seconds--;
        } else if (minutes > 0) {
          minutes--;
          seconds = 59;
        } else if (hours > 0) {
          hours--;
          minutes = 59;
          seconds = 59;
        } else if (days > 0) {
          days--;
          hours = 23;
          minutes = 59;
          seconds = 59;
        }
        return { days, hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleNewsletterSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { error } = await supabase
        .from('newsletter_subscribers')
        .insert({ email });

      if (error) {
        if (error.code === '23505') {
          toast.error('This email is already subscribed!');
        } else {
          toast.error('Failed to subscribe. Please try again.');
        }
        return;
      }

      toast.success('Thanks for subscribing!');
      setEmail('');
      // Send welcome email via Edge Function
      try {
        await (await import('@/integrations/supabase/client')).supabase.functions.invoke('send-newsletter-welcome', { body: { email } });
      } catch (e) {
        console.warn('Failed to send welcome email', e);
      }
    } catch (err) {
      toast.error('An error occurred. Please try again.');
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-primary text-primary-foreground py-32 px-4 overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse" 
               style={{ top: '-10%', left: '-10%', animationDuration: '4s' }} />
          <div className="absolute w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse" 
               style={{ bottom: '-10%', right: '-10%', animationDuration: '6s', animationDelay: '1s' }} />
          <div className="absolute w-64 h-64 bg-white/3 rounded-full blur-2xl animate-pulse" 
               style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', animationDuration: '5s', animationDelay: '2s' }} />
        </div>
        
        <div className="container mx-auto text-center relative z-10">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight animate-fade-in">
            OSNW Clothing
          </h1>
          <p className="text-xl md:text-2xl mb-8 opacity-90 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            Timeless style. Modern edge
          </p>
          <Button size="lg" variant="secondary" asChild className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <a href="/shop">Shop Now</a>
          </Button>
        </div>
      </section>

      {/* Countdown Timer */}
      <section className="bg-primary text-primary-foreground py-8">
        <div className="container mx-auto text-center">
          <p className="text-sm mb-2 opacity-80">DROPPING SOON</p>
          <div className="flex justify-center gap-4 md:gap-8">
            {[
              { label: 'DAYS', value: timeLeft.days },
              { label: 'HOURS', value: timeLeft.hours },
              { label: 'MINUTES', value: timeLeft.minutes },
              { label: 'SECONDS', value: timeLeft.seconds },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <div className="text-3xl md:text-5xl font-bold">{String(item.value).padStart(2, '0')}</div>
                <div className="text-xs md:text-sm opacity-70">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">Featured Products</h2>
          {isLoading ? (
            <div className="text-center">Loading products...</div>
          ) : isError ? (
            <div className="text-center text-destructive">Failed to load products: {error?.message ?? 'Unknown error'}</div>
          ) : (
            <>
              <Carousel
                opts={{
                  align: "start",
                  loop: true,
                }}
                plugins={[
                  Autoplay({
                    delay: 3000,
                  }),
                ]}
                className="w-full max-w-6xl mx-auto"
              >
                <CarouselContent>
                  {products?.map((product) => (
                    <CarouselItem key={product.id} className="md:basis-1/2 lg:basis-1/3">
                      <ProductCard
                        product={product}
                        onClick={() => setSelectedProduct(product)}
                      />
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious />
                <CarouselNext />
              </Carousel>
              <div className="flex justify-center mt-12">
                <Button size="lg" asChild>
                  <a href="/shop">See All Products</a>
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Limited Drops Section */}
      <section className="py-20 px-4 bg-muted">
        <div className="container mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">Limited Collection</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {[1, 2].map((item) => (
              <div key={item} className="relative aspect-square bg-secondary overflow-hidden rounded-lg">
                <div className="absolute inset-0 backdrop-blur-md bg-background/50 flex items-center justify-center">
                  <div className="text-center">
                    <h3 className="text-2xl font-bold mb-2">Coming Soon</h3>
                    <p className="text-muted-foreground">Stay tuned</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Limited Drops Section */}
      <LimitedDropsSection />

      {/* Newsletter */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Stay Updated</h2>
          <p className="text-muted-foreground mb-8">
            Subscribe to our newsletter for exclusive offers and new arrivals
          </p>
          <form onSubmit={handleNewsletterSignup} className="flex gap-2">
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </div>
      </section>

      <ProductModal
        product={selectedProduct}
        open={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};

export default Index;
