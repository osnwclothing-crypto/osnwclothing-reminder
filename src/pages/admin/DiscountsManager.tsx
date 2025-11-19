import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type DiscountRecord = {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  amount: number;
  expires_at?: string | null;
  usage_limit?: number | null;
  created_at?: string | null;
};

const discountSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters').max(32),
  type: z.enum(['percentage', 'fixed']),
  amount: z.number().positive('Amount must be greater than 0'),
  expires_at: z.string().nullable().optional(),
  usage_limit: z.number().int().nonnegative().nullable().optional(),
});

const emptyForm = {
  code: '',
  type: 'percentage' as 'percentage' | 'fixed',
  amount: '',
  expires_at: '',
  usage_limit: '',
};

const DiscountsManager = () => {
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<DiscountRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchDiscounts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('discounts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Unable to load discount codes.');
    } else {
      setDiscounts(data as DiscountRecord[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDiscounts();
  }, [fetchDiscounts]);

  useEffect(() => {
    if (editing) {
      setForm({
        code: editing.code,
        type: editing.type,
        amount: editing.amount.toString(),
        expires_at: editing.expires_at ? editing.expires_at.slice(0, 16) : '',
        usage_limit: editing.usage_limit?.toString() ?? '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [editing]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      const normalized = {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        amount: Number(form.amount),
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
      };

      const validation = discountSchema.safeParse(normalized);
      if (!validation.success) {
        toast.error(validation.error.errors[0]?.message ?? 'Invalid discount details');
        setSaving(false);
        return;
      }

      if (normalized.type === 'percentage' && normalized.amount > 100) {
        toast.error('Percentage discounts cannot exceed 100%.');
        setSaving(false);
        return;
      }

      const payload = validation.data;

      if (!editing) {
        const { data: existing } = await supabase
          .from('discounts')
          .select('id')
          .eq('code', payload.code)
          .maybeSingle();

        if (existing) {
          toast.error('This discount code already exists.');
          setSaving(false);
          return;
        }
      }

      if (editing) {
        const { error } = await supabase.from('discounts').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success('Discount updated');
      } else {
        const { error } = await supabase.from('discounts').insert([payload]);
        if (error) throw error;
        toast.success('Discount created');
      }

      resetForm();
      fetchDiscounts();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to save discount';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Delete this discount code?');
    if (!confirmed) return;
    const { error } = await supabase.from('discounts').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete discount');
    } else {
      toast.success('Discount removed');
      if (editing?.id === id) {
        resetForm();
      }
      fetchDiscounts();
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <div className="mb-6 space-y-2">
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Promotions</p>
          <h2 className="text-3xl font-semibold">
            {editing ? 'Edit discount' : 'Create a new discount'}
          </h2>
          <p className="text-muted-foreground">
            OSNW accepts exactly one discount per order. Codes created here are validated server-side during checkout.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="discount-code">Code</Label>
            <Input
              id="discount-code"
              value={form.code}
              onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
              placeholder="WINTER25"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount-type">Type</Label>
            <Select
              value={form.type}
              onValueChange={(value: 'percentage' | 'fixed') =>
                setForm((prev) => ({ ...prev, type: value }))
              }
            >
              <SelectTrigger id="discount-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Percentage</SelectItem>
                <SelectItem value="fixed">Fixed amount (GHS)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount-amount">Amount</Label>
            <Input
              id="discount-amount"
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
              placeholder="25"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount-usage">Usage limit</Label>
            <Input
              id="discount-usage"
              type="number"
              min="0"
              value={form.usage_limit}
              onChange={(event) => setForm((prev) => ({ ...prev, usage_limit: event.target.value }))}
              placeholder="Unlimited"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="discount-expiration">Expiration</Label>
            <Input
              id="discount-expiration"
              type="datetime-local"
              value={form.expires_at}
              onChange={(event) => setForm((prev) => ({ ...prev, expires_at: event.target.value }))}
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Discount' : 'Create Discount'}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" onClick={resetForm} disabled={saving}>
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Active codes</p>
            <h3 className="text-2xl font-semibold">Discount library</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {discounts.length} code{discounts.length === 1 ? '' : 's'}
          </p>
        </div>

        {loading ? (
          <p className="text-muted-foreground">Loading discounts…</p>
        ) : discounts.length === 0 ? (
          <p className="text-muted-foreground">No discounts yet. Launch one above.</p>
        ) : (
          <div className="space-y-3">
            {discounts.map((discount) => (
              <div
                key={discount.id}
                className="flex flex-col gap-3 rounded-2xl border bg-card/60 p-4 md:flex-row md:items-center"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-lg font-semibold">{discount.code}</p>
                    <Badge variant="outline">{discount.type}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Value:{' '}
                    {discount.type === 'percentage'
                      ? `${discount.amount}%`
                      : `GHS ${discount.amount}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Usage limit: {typeof discount.usage_limit === 'number' ? discount.usage_limit : 'Unlimited'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {discount.expires_at
                      ? `Expires ${new Date(discount.expires_at).toLocaleString()}`
                      : 'No expiration'}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditing(discount)}>
                    Edit
                  </Button>
                  <Button variant="destructive" onClick={() => handleDelete(discount.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default DiscountsManager;
