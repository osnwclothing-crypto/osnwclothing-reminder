import type { Tables } from '@/integrations/supabase/types';
import { Button } from './ui/button';

type Product = Tables<'products'>;

interface ProductCardProps {
  product: Product;
  onClick: () => void;
}

const ProductCard = ({ product, onClick }: ProductCardProps) => {
  const hasDiscount = product.discount_percentage && product.discount_percentage > 0;
  const salePrice = hasDiscount ? product.price * (1 - product.discount_percentage! / 100) : product.price;

  return (
    <div className="group cursor-pointer" onClick={onClick}>
      <div className="aspect-square bg-secondary overflow-hidden mb-4 relative">
        {hasDiscount && (
          <div className="absolute top-2 right-2 bg-destructive text-destructive-foreground px-2 py-1 text-xs font-bold rounded z-10">
            -{product.discount_percentage}%
          </div>
        )}
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 luxury-transition"
        />
      </div>
      <h3 className="font-medium mb-1">{product.name}</h3>
      <p className="text-sm text-muted-foreground mb-2">{product.description ?? ''}</p>
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          {hasDiscount ? (
            <>
              <p className="font-semibold text-primary">GHS {salePrice.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground line-through">GHS {product.price.toFixed(2)}</p>
            </>
          ) : (
            <p className="font-semibold">GHS {product.price.toFixed(2)}</p>
          )}
        </div>
        <Button size="sm" variant="outline">View Details</Button>
      </div>
    </div>
  );
};

export default ProductCard;
