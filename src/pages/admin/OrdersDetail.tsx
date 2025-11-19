import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type OrderItem = {
  id?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
  size?: string | null;
  color?: string | null;
  line_total?: number;
};

type OrderRecord = Tables<'orders'> & {
  items: OrderItem[];
};

const OrdersDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetchOrder = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('orders').select('*').eq('id', id).maybeSingle();
      if (error || !data) {
        toast.error('Failed to load order');
        navigate('/admin/orders');
        return;
      }
      const parsedItems: OrderItem[] = Array.isArray(data.items)
        ? (data.items as OrderItem[])
        : typeof data.items === 'string'
          ? (JSON.parse(data.items) as OrderItem[])
          : [];
      setOrder({ ...(data as Tables<'orders'>), items: parsedItems });
      setLoading(false);
    };
    fetchOrder();
  }, [id, navigate]);

  const updateStatus = async (status: string) => {
    if (!id) return;
    const { error } = await supabase.from('orders').update({ fulfillment_status: status }).eq('id', id);
    if (error) toast.error('Failed to update');
    else {
      toast.success('Updated');
      setOrder((current) => (current ? { ...current, fulfillment_status: status } : current));
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!order) return <div className="p-8">Order not found</div>;

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="container mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Order {order.paystack_reference}</h1>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => navigate('/admin/orders')}>Back</Button>
            <Button onClick={() => updateStatus('processing')}>Mark Processing</Button>
            <Button onClick={() => updateStatus('shipped')}>Mark Shipped</Button>
            <Button variant="destructive" onClick={() => updateStatus('cancelled')}>Cancel</Button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-4 border rounded">
            <h2 className="font-semibold mb-2">Customer</h2>
            <p>{order.customer_name}</p>
            <p className="text-sm text-muted-foreground">{order.customer_email}</p>
            <p className="text-sm">Phone: {order.customer_phone}</p>
            <p className="text-sm">Address: {order.address_line1} {order.address_line2}</p>
            <p className="text-sm">City: {order.city}, Region: {order.region}</p>
          </div>

          <div className="p-4 border rounded">
            <h2 className="font-semibold mb-2">Order Summary</h2>
            <p>Total: GHS {order.total_amount}</p>
            <p>Payment status: {order.payment_status}</p>
            <p>Fulfillment status: {order.fulfillment_status ?? 'N/A'}</p>
            <p>Created: {new Date(order.created_at ?? '').toLocaleString()}</p>
            {order.discount_code && <p>Discount: {order.discount_code} ({order.discount_amount ?? ''})</p>}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="font-semibold mb-2">Items</h3>
          <div className="space-y-3">
            {order.items.map((it, i) => (
              <div key={i} className="p-3 border rounded flex items-center gap-4">
                <img src={it.image} alt={it.name} className="w-20 h-20 object-cover" />
                <div className="flex-1">
                  <div className="font-medium">{it.name}</div>
                  <div className="text-sm">Qty: {it.quantity} — GHS {it.price}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrdersDetail;
