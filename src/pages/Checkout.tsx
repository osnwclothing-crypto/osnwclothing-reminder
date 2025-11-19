import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  useCart,
  calculateDiscountedPrice,
  CartItem,
} from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

const GHANA_REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
];

type DiscountRecord = Tables<"discounts">;

interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
  deliveryNotes: string;
}

type FormErrors = Partial<Record<keyof CheckoutFormData, string>>;

interface OrderItemPreview extends CartItem {
  unitPrice: number;
  lineTotal: number;
}

const normalizePhoneNumber = (value: string): string => {
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("233") && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.startsWith("0") && digits.length === 10) {
    return `+233${digits.slice(1)}`;
  }
  if (value.startsWith("+233") && digits.length === 12) {
    return `+233${digits.slice(3)}`;
  }
  return value.trim();
};

const isValidPhoneNumber = (value: string): boolean => /^\+233\d{9}$/.test(value);
const isValidEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const formatCurrency = (value: number): string => `GHS ${value.toFixed(2)}`;

const validateCheckoutForm = (
  data: CheckoutFormData
): { errors: FormErrors; normalizedPhone: string } => {
  const errors: FormErrors = {};
  const normalizedPhone = normalizePhoneNumber(data.phone);

  if (!data.fullName.trim()) errors.fullName = "Full name is required.";
  if (!data.email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(data.email.trim())) errors.email = "Enter a valid email.";

  if (!normalizedPhone) errors.phone = "Phone number is required.";
  else if (!isValidPhoneNumber(normalizedPhone))
    errors.phone = "Enter a valid Ghana number e.g. +233241234567.";

  if (!data.addressLine1.trim()) errors.addressLine1 = "Address Line 1 is required.";
  if (!data.city.trim()) errors.city = "City is required.";
  if (!data.region.trim()) errors.region = "Region is required.";
  if (!data.country.trim()) errors.country = "Country is required.";

  return { errors, normalizedPhone };
};

const Checkout = () => {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [discountCode, setDiscountCode] = useState("");
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountRecord | null>(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);

  const [formData, setFormData] = useState<CheckoutFormData>({
    fullName: "",
    email: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    country: "Ghana",
    postalCode: "",
    deliveryNotes: "",
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  useEffect(() => {
    const reference = searchParams.get("reference");
    if (reference) {
      clearCart();
      navigate(`/order-confirmation?reference=${reference}`, { replace: true });
    }
  }, [searchParams, clearCart, navigate]);

  const orderItems = useMemo<OrderItemPreview[]>(
    () =>
      items.map((item) => {
        const unitPrice = calculateDiscountedPrice(item.price, item.discount_percentage);
        return { ...item, unitPrice, lineTotal: unitPrice * item.quantity };
      }),
    [items]
  );

  const discountValue = useMemo(() => {
    if (!appliedDiscount) return 0;
    const val = Number(appliedDiscount.value) || 0;
    return appliedDiscount.type === "percent"
      ? Math.min(total, (total * val) / 100)
      : Math.min(total, val);
  }, [appliedDiscount, total]);

  const displayedTotal = useMemo(() => Math.max(0, total - discountValue), [total, discountValue]);

  const clearFieldError = (field: keyof CheckoutFormData) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    clearFieldError(name as keyof CheckoutFormData);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegionChange = (region: string) => {
    clearFieldError("region");
    setFormData((prev) => ({ ...prev, region }));
  };

  const handleApplyDiscount = async () => {
    if (appliedDiscount) return;
    if (!discountCode.trim()) {
      setDiscountError("Enter a discount code.");
      return;
    }

    setApplyingDiscount(true);
    setDiscountError(null);
    const code = discountCode.trim().toUpperCase();

    try {
      const { data, error } = await supabase
        .from("discounts")
        .select("*")
        .eq("code", code)
        .single();

      if (error || !data) {
        setDiscountError("Invalid discount code.");
        toast.error("Discount code not found.");
        return;
      }

      if (!data.active) {
        setDiscountError("This discount code is not active.");
        toast.error("Discount inactive.");
        return;
      }

      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setDiscountError("This discount has expired.");
        toast.error("Discount expired.");
        return;
      }

      setAppliedDiscount(data);
      setDiscountCode(code);
      toast.success("Discount applied successfully.");
    } catch (error) {
      console.error("Discount validation error:", error);
      setDiscountError("Unable to validate discount right now.");
      toast.error("Could not validate discount.");
    } finally {
      setApplyingDiscount(false);
    }
  };

  const handlePreviewOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { errors } = validateCheckoutForm(formData);
    setFormErrors(errors);

    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (orderItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    setPreviewOpen(true);
  };

  const handleSubmit = async (): Promise<boolean> => {
    const { errors, normalizedPhone } = validateCheckoutForm(formData);
    setFormErrors(errors);

    if (Object.keys(errors).length) {
      toast.error("Please fix the highlighted fields.");
      return false;
    }

    if (orderItems.length === 0) {
      toast.error("Your cart is empty.");
      return false;
    }

    const payloadItems = orderItems.map((item) => ({
      id: item.id,
      name: item.name,
      image: item.image,
      quantity: item.quantity,
      size: item.size ?? null,
      color: item.color ?? null,
      unit_price: item.unitPrice,
      line_total: item.lineTotal,
      original_price: item.price,
      discount_percentage: item.discount_percentage ?? 0,
    }));

    const payload = {
      customer_name: formData.fullName.trim(),
      customer_email: formData.email.trim(),
      customer_phone: normalizedPhone,
      addressLine1: formData.addressLine1.trim(),
      addressLine2: formData.addressLine2.trim(),
      city: formData.city.trim(),
      region: formData.region.trim(),
      country: formData.country.trim(),
      postalCode: formData.postalCode.trim(),
      deliveryNotes: formData.deliveryNotes.trim(),
      items: payloadItems,
      totalAmount: displayedTotal,
      discount_code: appliedDiscount?.code ?? null,
      discount_amount: discountValue ?? 0,
    };

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("checkout-payment", {
        body: payload,
      });

      if (error) {
        throw new Error(error.message || "Unable to start Paystack payment.");
      }

      if (data?.authorization_url) {
        window.location.href = data.authorization_url;
        return true;
      }

      toast.error("Paystack did not return a payment link.");
      return false;
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error(error instanceof Error ? error.message : "Checkout failed.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    const success = await handleSubmit();
    if (success) setPreviewOpen(false);
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Your cart is empty</h2>
          <Button onClick={() => navigate("/shop")}>Continue Shopping</Button>
        </div>
      </div>
    );
  }

  const previewPhone = normalizePhoneNumber(formData.phone);

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <div className="mx-auto max-w-6xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Checkout</h1>
          <p className="text-muted-foreground mt-2">
            Enter your information, review your order, and finalize payment securely with Paystack.
          </p>
        </div>

        <form className="grid gap-8 lg:grid-cols-2" onSubmit={handlePreviewOrder}>
          <div className="space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-4">Contact</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className={formErrors.fullName ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {formErrors.fullName && (
                    <p className="text-sm text-destructive mt-1">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={formErrors.email ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {formErrors.email && (
                    <p className="text-sm text-destructive mt-1">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+233241234567"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={formErrors.phone ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {formErrors.phone && (
                    <p className="text-sm text-destructive mt-1">{formErrors.phone}</p>
                  )}
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Delivery</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="addressLine1">Address Line 1 *</Label>
                  <Input
                    id="addressLine1"
                    name="addressLine1"
                    value={formData.addressLine1}
                    onChange={handleInputChange}
                    className={
                      formErrors.addressLine1 ? "border-destructive focus-visible:ring-destructive" : ""
                    }
                  />
                  {formErrors.addressLine1 && (
                    <p className="text-sm text-destructive mt-1">{formErrors.addressLine1}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="addressLine2">Address Line 2</Label>
                  <Input
                    id="addressLine2"
                    name="addressLine2"
                    value={formData.addressLine2}
                    onChange={handleInputChange}
                  />
                </div>

                <div>
                  <Label htmlFor="city">City / Town *</Label>
                  <Input
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={formErrors.city ? "border-destructive focus-visible:ring-destructive" : ""}
                  />
                  {formErrors.city && (
                    <p className="text-sm text-destructive mt-1">{formErrors.city}</p>
                  )}
                </div>

                <div>
                  <Label>Region *</Label>
                  <Select value={formData.region} onValueChange={handleRegionChange}>
                    <SelectTrigger
                      className={formErrors.region ? "border-destructive focus-visible:ring-destructive" : ""}
                    >
                      <SelectValue placeholder="Select Region" />
                    </SelectTrigger>
                    <SelectContent>
                      {GHANA_REGIONS.map((region) => (
                        <SelectItem key={region} value={region}>
                          {region}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.region && (
                    <p className="text-sm text-destructive mt-1">{formErrors.region}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="country">Country *</Label>
                  <Input id="country" name="country" value={formData.country} readOnly className="bg-muted" />
                </div>

                <div>
                  <Label htmlFor="postalCode">Postal Code</Label>
                  <Input
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                  />
                </div>

                <div>
                  <Label htmlFor="deliveryNotes">Delivery Notes</Label>
                  <Textarea
                    id="deliveryNotes"
                    name="deliveryNotes"
                    value={formData.deliveryNotes}
                    onChange={handleInputChange}
                    rows={3}
                  />
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-semibold">Order Summary</h2>

            <div className="rounded-lg border bg-card p-6 space-y-6">
              <div className="space-y-4">
                {orderItems.map((item) => (
                  <div
                    key={`${item.id}-${item.size ?? "na"}-${item.color ?? "na"}`}
                    className="flex gap-4 border-b pb-4 last:border-0 last:pb-0"
                  >
                    <img src={item.image} alt={item.name} className="w-20 h-20 rounded object-cover" />
                    <div className="flex-1">
                      <h3 className="font-medium">{item.name}</h3>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      {(item.size || item.color) && (
                        <p className="text-sm text-muted-foreground">
                          {item.size && `Size: ${item.size}`}
                          {item.size && item.color ? " • " : ""}
                          {item.color && `Color: ${item.color}`}
                        </p>
                      )}
                    </div>
                    <div className="text-right font-semibold">{formatCurrency(item.lineTotal)}</div>
                  </div>
                ))}
              </div>

              <div>
                <Label>Discount Code</Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    placeholder="Enter code"
                    value={discountCode}
                    onChange={(event) => setDiscountCode(event.target.value)}
                    disabled={Boolean(appliedDiscount)}
                  />
                  <Button
                    type="button"
                    onClick={handleApplyDiscount}
                    disabled={applyingDiscount || !discountCode.trim() || Boolean(appliedDiscount)}
                  >
                    {applyingDiscount ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                  </Button>
                </div>

                {discountError && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span>{discountError}</span>
                  </div>
                )}

                {appliedDiscount && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {appliedDiscount.code} applied.{" "}
                      {appliedDiscount.type === "percent"
                        ? `${appliedDiscount.value}% off`
                        : `${formatCurrency(Number(appliedDiscount.value))} off`}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{formatCurrency(total)}</span>
                </div>

                {appliedDiscount && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span>-{formatCurrency(discountValue)}</span>
                  </div>
                )}

                <div className="flex justify-between text-xl font-bold pt-2">
                  <span>Total</span>
                  <span>{formatCurrency(displayedTotal)}</span>
                </div>

                {appliedDiscount && (
                  <p className="text-sm text-green-600">
                    You saved {formatCurrency(discountValue)} on this order!
                  </p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Processing…" : "Review & Pay"}
              </Button>
            </div>
          </div>
        </form>
      </div>

      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!loading) setPreviewOpen(open);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Review Order</DialogTitle>
            <DialogDescription>Confirm the details before we redirect you to Paystack.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Items</h3>
              <div className="space-y-3 rounded-lg border p-4">
                {orderItems.map((item) => (
                  <div
                    key={`${item.id}-${item.size ?? "na"}-${item.color ?? "na"}`}
                    className="flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-muted-foreground text-xs">
                        Qty {item.quantity} @ {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                    <p className="font-semibold">{formatCurrency(item.lineTotal)}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Contact & Delivery</h3>
              <div className="rounded-lg border p-4 text-sm space-y-2">
                <p>
                  <strong>Name:</strong> {formData.fullName || "—"}
                </p>
                <p>
                  <strong>Email:</strong> {formData.email || "—"}
                </p>
                <p>
                  <strong>Phone:</strong> {previewPhone || "—"}
                </p>
                <p>
                  <strong>Address:</strong>{" "}
                  {[formData.addressLine1, formData.addressLine2].filter(Boolean).join(", ") || "—"}
                </p>
                <p>
                  <strong>City:</strong> {formData.city || "—"}
                </p>
                <p>
                  <strong>Region:</strong> {formData.region || "—"}
                </p>
                <p>
                  <strong>Country:</strong> {formData.country || "—"}
                </p>
                {formData.deliveryNotes && (
                  <p>
                    <strong>Notes:</strong> {formData.deliveryNotes}
                  </p>
                )}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Totals</h3>
              <div className="rounded-lg border p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(total)}</span>
                </div>
                {appliedDiscount && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span>-{formatCurrency(discountValue)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-semibold">
                  <span>Amount payable</span>
                  <span>{formatCurrency(displayedTotal)}</span>
                </div>
              </div>
            </section>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)} disabled={loading}>
              Make Changes
            </Button>
            <Button type="button" onClick={handleConfirmPayment} disabled={loading}>
              {loading ? "Processing…" : "Proceed to Paystack"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Checkout;
