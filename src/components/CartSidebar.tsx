import { useCart, calculateDiscountedPrice } from '@/contexts/CartContext';
import { Button } from './ui/button';
import { Minus, Plus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface CartSidebarProps {
  onClose: () => void;
}

const CartSidebar = ({ onClose }: CartSidebarProps) => {
  const { items, removeItem, updateQuantity, total } = useCart();
  const navigate = useNavigate();

  const handleCheckout = () => {
    onClose();
    navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <p className="text-muted-foreground mb-4">Your cart is empty</p>
        <Button onClick={onClose}>Continue Shopping</Button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto">
        <h2 className="text-2xl font-bold mb-6">Shopping Cart</h2>
        <div className="space-y-4">
          {items.map((item) => {
            const discountedPrice = calculateDiscountedPrice(item.price, item.discount_percentage);
            const itemTotal = discountedPrice * item.quantity;
            const hasDiscount = item.discount_percentage && item.discount_percentage > 0;
            
            return (
            <div key={`${item.id}-${item.size}-${item.color}`} className="flex gap-4 border-b border-border pb-4">
              <img src={item.image} alt={item.name} className="w-20 h-20 object-cover" />
              <div className="flex-1">
                <h3 className="font-medium">{item.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {item.size && `Size: ${item.size}`}
                  {item.size && item.color && ' • '}
                  {item.color && `Color: ${item.color}`}
                </p>
                {hasDiscount ? (
                  <div className="flex items-center gap-2 mt-1">
                    <p className="font-semibold text-primary">GHS {discountedPrice.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground line-through">GHS {item.price.toFixed(2)}</p>
                    <span className="text-xs bg-destructive text-destructive-foreground px-1.5 py-0.5 rounded font-bold">
                      -{item.discount_percentage}%
                    </span>
                  </div>
                ) : (
                  <p className="font-semibold mt-1">GHS {item.price.toFixed(2)}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 ml-auto"
                    onClick={() => removeItem(item.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )})}
        </div>
      </div>

      <div className="border-t border-border pt-4 mt-4">
        <div className="flex justify-between mb-4">
          <span className="font-semibold">Total:</span>
          <span className="font-bold text-xl">GHS {total.toFixed(2)}</span>
        </div>
        <Button className="w-full" size="lg" onClick={handleCheckout}>
          Checkout
        </Button>
      </div>
    </div>
  );
};

export default CartSidebar;
