import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Clock, Gift } from 'lucide-react';

interface LimitedDrop {
  id: string;
  title: string;
  description: string | null;
  release_at: string | null;
  end_at: string | null;
  active: boolean;
}

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const LimitedDropsSection = () => {
  const [drops, setDrops] = useState<LimitedDrop[]>([]);
  const [countdowns, setCountdowns] = useState<Record<string, Countdown>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDrops();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdowns(prev => {
        const updated = { ...prev };
        let hasActive = false;

        drops.forEach(drop => {
          const targetDate = new Date(drop.release_at || drop.end_at || '').getTime();
          if (!targetDate) return;

          const now = new Date().getTime();
          const diff = targetDate - now;

          if (diff > 0) {
            hasActive = true;
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            updated[drop.id] = { days, hours, minutes, seconds };
          }
        });

        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [drops]);

  const fetchDrops = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('limited_drops')
        .select('*')
        .order('release_at', { ascending: true });

      if (error) throw error;
      setDrops(data || []);
    } catch (err) {
      console.error('Failed to load drops', err);
    } finally {
      setLoading(false);
    }
  };

  const generateGoogleCalendarLink = (drop: LimitedDrop) => {
    const title = `OSNW Limited Drop: ${drop.title}`;
    const description = drop.description || '';
    const startTime = new Date(drop.release_at || '').toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const endTime = new Date(drop.end_at || new Date(drop.release_at || '').getTime() + 86400000).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(description)}&dates=${startTime}/${endTime}`;
  };

  const generateICSFile = (drop: LimitedDrop) => {
    const startTime = new Date(drop.release_at || '').toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const endTime = new Date(drop.end_at || new Date(drop.release_at || '').getTime() + 86400000).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//OSNW Clothing//Limited Drops//EN
BEGIN:VEVENT
UID:${drop.id}@osnwclothing.com
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTSTART:${startTime}
DTEND:${endTime}
SUMMARY:OSNW Limited Drop - ${drop.title}
DESCRIPTION:${drop.description || ''}
END:VEVENT
END:VCALENDAR`;

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics));
    element.setAttribute('download', `osnw-drop-${drop.id}.ics`);
    element.click();
  };

  if (loading) return <div className="text-center p-8">Loading drops...</div>;

  const now = new Date();
  const preDrops = drops.filter(d => d.release_at && new Date(d.release_at) > now && !d.active);
  const activeDrop = drops.find(d => d.active);
  const pastDrops = drops.filter(d => d.end_at && new Date(d.end_at) < now);

  return (
    <div className="space-y-8">
      {/* Pre-Launch Mode */}
      {preDrops.length > 0 && (
        <div className="py-12 px-4 border-t border-border">
          <div className="container mx-auto space-y-6">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Coming Soon</p>
              <h2 className="text-3xl font-bold">Limited Edition Drops</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {preDrops.map(drop => {
                const countdown = countdowns[drop.id];
                return (
                  <Card key={drop.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Gift className="h-5 w-5" />
                        {drop.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground">{drop.description}</p>

                      {countdown && (
                        <div className="flex items-center gap-4 bg-secondary p-4 rounded">
                          <Clock className="h-5 w-5" />
                          <div className="text-sm font-mono">
                            {countdown.days}d : {countdown.hours}h : {countdown.minutes}m : {countdown.seconds}s
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(generateGoogleCalendarLink(drop), '_blank')}
                        >
                          Google Calendar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateICSFile(drop)}
                        >
                          Apple Calendar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Mode */}
      {activeDrop && (
        <div className="py-12 px-4 bg-primary/5 border-y border-primary/20">
          <div className="container mx-auto space-y-6">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-primary">Limited Drop</p>
              <h2 className="text-3xl font-bold">{activeDrop.title}</h2>
            </div>

            {activeDrop.end_at && (
              <div className="flex items-center gap-3 bg-primary text-primary-foreground p-4 rounded-lg">
                <Clock className="h-5 w-5" />
                <div>
                  <p className="text-sm font-semibold">Ends in</p>
                  {countdowns[activeDrop.id] && (
                    <p className="font-mono text-lg">
                      {countdowns[activeDrop.id].days}d : {countdowns[activeDrop.id].hours}h : {countdowns[activeDrop.id].minutes}m : {countdowns[activeDrop.id].seconds}s
                    </p>
                  )}
                </div>
              </div>
            )}

            <p className="text-muted-foreground">{activeDrop.description}</p>
            <Button size="lg">Shop Limited Drop</Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LimitedDropsSection;
