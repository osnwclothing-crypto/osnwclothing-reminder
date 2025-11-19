import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Trash2, Edit2 } from 'lucide-react';

interface LimitedDrop {
  id: string;
  title: string;
  description: string | null;
  release_at: string | null;
  end_at: string | null;
  active: boolean;
  created_at: string;
}

const LimitedDropsManager = () => {
  const [drops, setDrops] = useState<LimitedDrop[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    release_at: '',
    end_at: '',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchDrops();
  }, []);

  const fetchDrops = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('limited_drops')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDrops(data || []);
    } catch (err) {
      toast.error('Failed to load drops');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title) {
      toast.error('Title is required');
      return;
    }

    setCreating(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from('limited_drops')
          .update({
            title: formData.title,
            description: formData.description,
            release_at: formData.release_at || null,
            end_at: formData.end_at || null,
          })
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Drop updated');
      } else {
        const { error } = await supabase.from('limited_drops').insert([formData]);
        if (error) throw error;
        toast.success('Drop created');
      }

      setFormData({ title: '', description: '', release_at: '', end_at: '' });
      setEditingId(null);
      await fetchDrops();
    } catch (err) {
      toast.error('Failed to save drop');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this drop?')) return;

    try {
      const { error } = await supabase.from('limited_drops').delete().eq('id', id);
      if (error) throw error;
      toast.success('Drop deleted');
      await fetchDrops();
    } catch (err) {
      toast.error('Failed to delete drop');
    }
  };

  const handleEdit = (drop: LimitedDrop) => {
    setFormData({
      title: drop.title,
      description: drop.description || '',
      release_at: drop.release_at ? new Date(drop.release_at).toISOString().slice(0, 16) : '',
      end_at: drop.end_at ? new Date(drop.end_at).toISOString().slice(0, 16) : '',
    });
    setEditingId(drop.id);
  };

  if (loading) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit Drop' : 'Create New Limited Drop'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Summer Collection 2024"
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Drop details"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="release">Release Date</Label>
              <Input
                id="release"
                type="datetime-local"
                value={formData.release_at}
                onChange={(e) => setFormData({ ...formData, release_at: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="end">End Date</Label>
              <Input
                id="end"
                type="datetime-local"
                value={formData.end_at}
                onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={creating}>
              {creating ? 'Saving...' : editingId ? 'Update Drop' : 'Create Drop'}
            </Button>
            {editingId && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditingId(null);
                  setFormData({ title: '', description: '', release_at: '', end_at: '' });
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Active Drops</h3>
        {drops.length === 0 ? (
          <p className="text-muted-foreground">No drops yet</p>
        ) : (
          drops.map((drop) => (
            <Card key={drop.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold">{drop.title}</h4>
                    <p className="text-sm text-muted-foreground">{drop.description}</p>
                    {drop.release_at && (
                      <p className="text-xs text-muted-foreground">
                        Release: {new Date(drop.release_at).toLocaleString()}
                      </p>
                    )}
                    {drop.end_at && (
                      <p className="text-xs text-muted-foreground">
                        Ends: {new Date(drop.end_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(drop)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(drop.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default LimitedDropsManager;
