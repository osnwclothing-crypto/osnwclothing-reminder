import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { functionsUrl } from "@/integrations/supabase/client";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Truck,
} from "lucide-react";

interface OrderItem {
  id: string;
  name: string;
  image?: string | null;
  quantity: number;
  size?: string | null;
  color?: string | null;
  unit_price?: number;
  line_total?: number;
  price?: number;
  discount_percentage?: number | null;
}

interface OrderDetails {
  id: string;
  payment_reference: string;
  payment_status: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  region: string;
  country: string;
  postal_code: string;
  delivery_notes: string;
  items: OrderItem[];
  total_amount: number;
  discount_code: string | null;
  discount_amount: number | null;
  created_at: string;
}

const formatCurrency = (value: number): string => `GHS ${value.toFixed(2)}`;

const OrderConfirmation = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference");

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) {
      setErrorState("Missing reference. Please use the confirmation link in your email.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchOrder = async () => {
      setLoading(true);
      setErrorState(null);
      try {
        const response = await fetch(
          `${functionsUrl}/get-order-by-reference?reference=${encodeURIComponent(reference)}`,
          { signal: controller.signal }
        );
        const payload = await response.json().catch(() => null);

        if (!response.ok || !payload?.success || !payload?.order) {
          throw new Error(payload?.error ?? "Unable to find this order.");
        }

        const parsedItems: OrderItem[] = (() => {
          if (Array.isArray(payload.order.items)) return payload.order.items as OrderItem[];
          if (typeof payload.order.items === "string") {
            try {
              const parsed = JSON.parse(payload.order.items);
              return Array.isArray(parsed) ? (parsed as OrderItem[]) : [];
            } catch {
              return [];
            }
          }
          return [];
        })();

        setOrder({ ...payload.order, items: parsedItems });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Failed to load order:", error);
        setErrorState(error instanceof Error ? error.message : "Unable to load order details.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();

    return () => controller.abort();
  }, [reference]);

  const discountSummary = useMemo(() => {
    if (!order?.discount_code) return null;
    return {
      code: order.discount_code,
      amount: Number(order.discount_amount ?? 0),
    };
  }, [order]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Fetching your order details…</p>
        </div>
      </div>
    );
  }

  if (errorState || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-lg w-full">
          <CardHeader className="text-center space-y-2">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <CardTitle>We couldn’t find that order</CardTitle>
            <p className="text-sm text-muted-foreground">
              {errorState ?? "Please check the reference in your confirmation email and try again."}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button variant="outline" onClick={() => navigate("/shop")}>
              Back to Shop
            </Button>
            <Button onClick={() => navigate("/")}>Return Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold">Order Confirmed</h1>
          <p className="text-muted-foreground">
            Thank you for shopping with OSNW Clothing, {order.customer_name}.
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Order #{order.id}</CardTitle>
              <p className="text-sm text-muted-foreground">Reference: {order.payment_reference}</p>
            </div>
            <Badge
              variant={
                order.payment_status === "success" || order.payment_status === "paid"
                  ? "default"
                  : "secondary"
              }
              className="capitalize"
            >
              {order.payment_status || "pending"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Package className="h-4 w-4" />
              <span>Placed on {new Date(order.created_at).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Truck className="h-4 w-4" />
              <span>Preparing for dispatch</span>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.length === 0 && (
                <p className="text-sm text-muted-foreground">No items were recorded for this order.</p>
              )}
              {order.items.map((item, index) => {
                const unitPrice =
                  item.unit_price ??
                  item.price ??
                  (item.line_total && item.quantity ? item.line_total / item.quantity : 0);
                const lineTotal = item.line_total ?? unitPrice * (item.quantity ?? 0);

                return (
                  <div
                    key={`${item.id}-${index}`}
                    className="flex gap-3 border-b pb-4 last:border-none last:pb-0"
                  >
                    {item.image && (
                      <img src={item.image} alt={item.name} className="h-20 w-20 rounded object-cover" />
                    )}
                    <div className="flex-1 space-y-1 text-sm">
                      <p className="font-medium">{item.name}</p>
                      {(item.size || item.color) && (
                        <p className="text-muted-foreground">
                          {item.size && `Size: ${item.size}`}
                          {item.size && item.color ? " • " : ""}
                          {item.color && `Color: ${item.color}`}
                        </p>
                      )}
                      <p className="text-muted-foreground">
                        Qty {item.quantity} @ {formatCurrency(unitPrice)}
                      </p>
                      <p className="font-semibold">{formatCurrency(lineTotal)}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="font-medium">Shipping Address</p>
                <p className="text-muted-foreground">
                  {[order.address_line1, order.address_line2].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-medium">City</p>
                  <p className="text-muted-foreground">{order.city}</p>
                </div>
                <div>
                  <p className="font-medium">Region</p>
                  <p className="text-muted-foreground">{order.region}</p>
                </div>
                <div>
                  <p className="font-medium">Country</p>
                  <p className="text-muted-foreground">{order.country}</p>
                </div>
                <div>
                  <p className="font-medium">Postal Code</p>
                  <p className="text-muted-foreground">{order.postal_code || "—"}</p>
                </div>
              </div>
              {order.delivery_notes && (
                <div>
                  <p className="font-medium">Delivery Notes</p>
                  <p className="text-muted-foreground">{order.delivery_notes}</p>
                </div>
              )}
              <Separator />
              <div>
                <p className="font-medium">Contact</p>
                <p className="text-muted-foreground">
                  {order.customer_email} • {order.customer_phone}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Items Total</span>
              <span>{formatCurrency(order.total_amount)}</span>
            </div>
            {discountSummary ? (
              <>
                <div className="flex justify-between text-green-600">
                  <span>Discount ({discountSummary.code})</span>
                  <span>-{formatCurrency(discountSummary.amount)}</span>
                </div>
                <p className="text-xs text-green-600">
                  You saved {formatCurrency(discountSummary.amount)} on this order.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">No discount applied to this order.</p>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Button variant="outline" onClick={() => navigate("/shop")}>
            Continue Shopping
          </Button>
          <Button onClick={() => navigate("/")}>Return Home</Button>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
