import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

type ProductRecord = {
  id: string;
  name: string;
  price: number;
  description?: string | null;
  sizes?: string[] | null;
  colors?: string[] | null;
  images?: string[] | null;
  inventory_count?: number | null;
  in_stock?: boolean | null;
};

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  price: z.number().positive('Price must be greater than 0'),
  description: z.string().nullable().optional(),
  sizes: z.array(z.string()).nullable().optional(),
  colors: z.array(z.string()).nullable().optional(),
  inventory_count: z.number().int().nonnegative().nullable().optional(),
});

const emptyForm = {
  name: '',
  price: '',
  description: '',
  sizes: '',
  colors: '',
  inventory_count: '',
};

const splitList = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

const ProductManager = () => {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to load products');
    } else {
      setProducts(data as ProductRecord[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (editingProduct) {
      setForm({
        name: editingProduct.name ?? '',
        price: editingProduct.price?.toString() ?? '',
        description: editingProduct.description ?? '',
        sizes: editingProduct.sizes?.join(', ') ?? '',
        colors: editingProduct.colors?.join(', ') ?? '',
        inventory_count: editingProduct.inventory_count?.toString() ?? '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [editingProduct]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingProduct(null);
    setImageFile(null);
  };

  const uploadImage = useCallback(async (file: File) => {
    const extension = file.name.split('.').pop();
    const uniqueSuffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
    const path = `${uniqueSuffix}.${extension}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(path, file, { cacheControl: '3600', upsert: false });

    if (error) {
      throw error;
    }

    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      const normalized = {
        name: form.name.trim(),
        price: Number(form.price),
        description: form.description.trim() || null,
        sizes: form.sizes ? splitList(form.sizes) : null,
        colors: form.colors ? splitList(form.colors) : null,
        inventory_count: form.inventory_count ? Number(form.inventory_count) : null,
      };

      const result = productSchema.safeParse(normalized);
      if (!result.success) {
        toast.error(result.error.errors[0]?.message ?? 'Invalid product details');
        setSaving(false);
        return;
      }

      const validated = result.data;
      const inventoryTotal = validated.inventory_count ?? 0;
      let images = editingProduct?.images ?? [];

      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile);
        images = editingProduct ? [uploadedUrl, ...(images ?? [])] : [uploadedUrl];
      }

      const payload = {
        ...validated,
        images,
        in_stock: inventoryTotal > 0,
      };

      if (editingProduct) {
        const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
        if (error) throw error;
        toast.success('Product updated');
      } else {
        const { error } = await supabase.from('products').insert([{ ...payload }]);
        if (error) throw error;
        toast.success('Product created');
      }

      resetForm();
      fetchProducts();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to save product';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product: ProductRecord) => {
    setEditingProduct(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Delete this product? This cannot be undone.');
    if (!confirmed) return;

    try {
      // Attempt to remove images from storage for cleanup
      const prod = products.find((p) => p.id === id);
      if (prod?.images?.length) {
        const pathsToRemove = prod.images
          .map((url) => {
            try {
              const marker = '/product-images/';
              const idx = url.indexOf(marker);
              if (idx === -1) return null;
              return decodeURIComponent(url.slice(idx + marker.length));
            } catch (e) {
              return null;
            }
          })
          .filter(Boolean) as string[];

        if (pathsToRemove.length) {
          await supabase.storage.from('product-images').remove(pathsToRemove);
        }
      }

      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;

      toast.success('Product removed');
      if (editingProduct?.id === id) {
        resetForm();
      }
      fetchProducts();
    } catch (err: unknown) {
      console.error('delete product error', err);
      const message = err instanceof Error ? err.message : 'Failed to delete product';
      toast.error(message);
    }
  };

  const handleRemoveImage = async (imageUrl: string) => {
    if (!editingProduct) return;
    const confirmed = window.confirm('Remove this image from the product?');
    if (!confirmed) return;

    try {
      // derive path
      const marker = '/product-images/';
      const idx = imageUrl.indexOf(marker);
      if (idx !== -1) {
        const path = decodeURIComponent(imageUrl.slice(idx + marker.length));
        await supabase.storage.from('product-images').remove([path]);
      }

      const updatedImages = (editingProduct.images ?? []).filter((u) => u !== imageUrl);
      const { error } = await supabase.from('products').update({ images: updatedImages }).eq('id', editingProduct.id);
      if (error) throw error;

      toast.success('Image removed');
      // refresh product state
      fetchProducts();
      // update editing product reference
      // refresh local editingProduct state from latest DB data
      const { data: refreshedArr } = await supabase.from('products').select('*').eq('id', editingProduct.id).maybeSingle();
      setEditingProduct(refreshedArr ?? null);
    } catch (err: unknown) {
      console.error('remove image error', err);
      const message = err instanceof Error ? err.message : 'Unable to remove image';
      toast.error(message);
    }
  };

  const setPrimaryImage = async (imageUrl: string) => {
    if (!editingProduct) return;
    try {
      const images = (editingProduct.images ?? []).filter((u) => u !== imageUrl);
      const newImages = [imageUrl, ...images];
      const { error } = await supabase.from('products').update({ images: newImages }).eq('id', editingProduct.id);
      if (error) throw error;
      toast.success('Primary image updated');
      const { data: refreshed } = await supabase.from('products').select('*').eq('id', editingProduct.id).maybeSingle();
      setEditingProduct(refreshed ?? null);
      fetchProducts();
    } catch (err: unknown) {
      console.error('set primary image error', err);
      const message = err instanceof Error ? err.message : 'Unable to update primary image';
      toast.error(message);
    }
  };

  return (
    <section className="space-y-8">
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <div className="mb-6 space-y-2">
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
            Catalog
          </p>
          <h2 className="text-3xl font-semibold">
            {editingProduct ? 'Update product details' : 'Add a new product'}
          </h2>
          <p className="text-muted-foreground">
            Upload imagery, manage sizing, and keep inventory accurate so shoppers always see
            what is truly available.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="product-name">Name</Label>
            <Input
              id="product-name"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-price">Price (GHS)</Label>
            <Input
              id="product-price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))}
              required
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="product-description">Short Description</Label>
            <Textarea
              id="product-description"
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder="Premium cotton tee featuring the OSNW crest…"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-sizes">Sizes (comma separated)</Label>
            <Input
              id="product-sizes"
              value={form.sizes}
              onChange={(event) => setForm((prev) => ({ ...prev, sizes: event.target.value }))}
              placeholder="S, M, L, XL"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-colors">Colors (comma separated)</Label>
            <Input
              id="product-colors"
              value={form.colors}
              onChange={(event) => setForm((prev) => ({ ...prev, colors: event.target.value }))}
              placeholder="Black, Ivory, Sage"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-inventory">Inventory Count</Label>
            <Input
              id="product-inventory"
              type="number"
              min="0"
              value={form.inventory_count}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, inventory_count: event.target.value }))
              }
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-image">Upload Image</Label>
            <Input
              id="product-image"
              type="file"
              accept="image/*"
              onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            />
            {imageFile && (
              <p className="text-xs text-muted-foreground">{imageFile.name}</p>
            )}
            {editingProduct?.images && editingProduct.images.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {editingProduct.images.map((img) => (
                  <div key={img} className="relative w-20 overflow-hidden rounded">
                    <img src={img} alt="preview" className="h-20 w-20 object-cover" />
                    <div className="absolute right-0 top-0 flex flex-col gap-1 p-1">
                      <button
                        type="button"
                        title="Set as primary"
                        onClick={() => setPrimaryImage(img)}
                        className="rounded bg-black/60 px-1 text-xs text-white"
                      >
                        Primary
                      </button>
                      <button
                        type="button"
                        title="Remove image"
                        onClick={() => handleRemoveImage(img)}
                        className="rounded bg-red-600/80 px-1 text-xs text-white"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editingProduct ? 'Update Product' : 'Create Product'}
            </Button>
            {editingProduct && (
              <Button
                type="button"
                variant="ghost"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
              Inventory
            </p>
            <h3 className="text-2xl font-semibold">Current catalog</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {products.length} item{products.length === 1 ? '' : 's'}
          </p>
        </div>

        {loading ? (
          <p className="text-muted-foreground">Loading products…</p>
        ) : products.length === 0 ? (
          <p className="text-muted-foreground">No products yet. Create your first listing above.</p>
        ) : (
          <div className="space-y-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col gap-4 rounded-2xl border bg-card/60 p-4 md:flex-row md:items-center"
              >
                <div className="flex flex-1 items-center gap-4">
                  <div className="h-20 w-20 overflow-hidden rounded-lg bg-muted">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-lg font-semibold">{product.name}</p>
                    <p className="text-sm text-muted-foreground">
                      GHS {product.price.toFixed(2)}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant={product.in_stock ? 'default' : 'secondary'}>
                        {product.in_stock ? 'In stock' : 'Out of stock'}
                      </Badge>
                      {typeof product.inventory_count === 'number' && (
                        <Badge variant="outline">
                          {product.inventory_count} pcs
                        </Badge>
                      )}
                      {product.sizes?.length ? (
                        <Badge variant="outline">Sizes: {product.sizes.join(', ')}</Badge>
                      ) : null}
                      {product.colors?.length ? (
                        <Badge variant="outline">Colors: {product.colors.join(', ')}</Badge>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => handleEdit(product)}>
                    Edit
                  </Button>
                  <Button variant="destructive" onClick={() => handleDelete(product.id)}>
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

export default ProductManager;
