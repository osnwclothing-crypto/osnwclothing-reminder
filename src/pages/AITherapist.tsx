import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Send, Mic, AlertCircle, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const AITherapist = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [country, setCountry] = useState('Ghana');
  const scrollRef = useRef<HTMLDivElement>(null);

  const crisisResources: Record<string, { name: string; hotline: string; website?: string }[]> = {
    Ghana: [
      { name: 'Ghana Mental Health Emergency', hotline: '0800-999-900 (Toll-free)' },
      { name: 'Mental Health Authority Ghana', hotline: '+233 30 222 1270' }
    ],
    USA: [
      { name: '988 Suicide & Crisis Lifeline', hotline: '988', website: 'https://988lifeline.org' },
      { name: 'Crisis Text Line', hotline: 'Text HOME to 741741' }
    ],
    UK: [
      { name: 'Samaritans', hotline: '116 123', website: 'https://www.samaritans.org' },
      { name: 'Crisis Text Line UK', hotline: 'Text SHOUT to 85258' }
    ],
    Canada: [
      { name: 'Crisis Services Canada', hotline: '1-833-456-4566', website: 'https://www.crisisservicescanada.ca' },
      { name: 'Kids Help Phone', hotline: '1-800-668-6868' }
    ],
    Australia: [
      { name: 'Lifeline', hotline: '13 11 14', website: 'https://www.lifeline.org.au' },
      { name: 'Beyond Blue', hotline: '1300 22 4636' }
    ],
    International: [
      { name: 'International Association for Suicide Prevention', hotline: 'Various', website: 'https://www.iasp.info/resources/Crisis_Centres/' },
      { name: 'Find A Helpline', hotline: 'Various', website: 'https://findahelpline.com' }
    ]
  };

  useEffect(() => {
    // Load chat history from localStorage
    const saved = localStorage.getItem('ai-therapist-history');
    if (saved) {
      const parsed = JSON.parse(saved) as Array<Omit<Message, 'timestamp'> & { timestamp: string }>;
      setMessages(parsed.map((message) => ({ ...message, timestamp: new Date(message.timestamp) })));
    }
  }, []);

  useEffect(() => {
    // Save to localStorage
    if (messages.length > 0) {
      localStorage.setItem('ai-therapist-history', JSON.stringify(messages));
    }
    
    // Scroll to bottom
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_FUNCTIONS_URL || ''}/noir-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
        }),
      });

      if (!response.ok) throw new Error('Failed to get response');
      
      const data = await response.json();

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.reply || 'I\'m Noir. How can I help you today?',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (data.hotlines && data.hotlines.length > 0) {
        toast.info('Crisis resources available - check the Crisis Resources section.');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to get response. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    localStorage.removeItem('ai-therapist-history');
    toast.success('Chat history cleared');
  };

  return (
    <div className="min-h-screen py-12 px-4 bg-background">
      <div className="container mx-auto max-w-4xl">
        <div className="mb-6">
          <h1 className="text-4xl font-bold mb-2">AI Therapist</h1>
          <p className="text-muted-foreground">A supportive space for your mental wellness</p>
        </div>

        {/* Privacy Notice */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4 text-sm">
          <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Privacy Notice</p>
          <p className="text-blue-800 dark:text-blue-200">
            Your conversations are stored locally on your device only. We do not send or store your messages on our servers beyond the immediate AI response generation. You can clear your chat history at any time using the button below.
          </p>
        </div>

        {/* Disclaimer */}
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-6 flex gap-3">
          <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold mb-1">Important Disclaimer</p>
            <p>This AI provides support but is not a replacement for professional therapy. If you're experiencing a mental health crisis, please contact emergency services immediately.</p>
          </div>
        </div>

        {/* Crisis Resources */}
        <Collapsible className="mb-6">
          <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium hover:opacity-80 luxury-transition">
            <ChevronDown className="h-4 w-4" />
            Crisis Resources
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 bg-secondary rounded-lg p-4 space-y-3 text-sm">
            <div className="mb-3">
              <label className="text-xs font-semibold mb-2 block">Select Your Country:</label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ghana">Ghana</SelectItem>
                  <SelectItem value="USA">USA</SelectItem>
                  <SelectItem value="UK">UK</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="Australia">Australia</SelectItem>
                  <SelectItem value="International">International</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {crisisResources[country]?.map((resource, idx) => (
              <div key={idx}>
                <p className="font-semibold">{resource.name}</p>
                <p>Hotline: {resource.hotline}</p>
                {resource.website && (
                  <p>Visit: <a href={resource.website} target="_blank" rel="noopener noreferrer" className="underline">{resource.website}</a></p>
                )}
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {/* Chat Interface */}
        <div className="bg-card border rounded-lg overflow-hidden">
          <ScrollArea className="h-[500px] p-6" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>Start a conversation to get support...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      <p className="text-xs opacity-60 mt-1">
                        {msg.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-secondary rounded-lg px-4 py-2">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t p-4 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1"
              disabled={isLoading}
            />
            <Button onClick={sendMessage} disabled={isLoading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" disabled>
              <Mic className="h-4 w-4" />
            </Button>
          </div>

          {messages.length > 0 && (
            <div className="border-t px-4 py-2 flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearHistory}>
                Clear History
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AITherapist;
