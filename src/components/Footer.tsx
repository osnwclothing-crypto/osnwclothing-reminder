import { Link } from 'react-router-dom';
import { Facebook, Instagram, Youtube } from 'lucide-react';
import logoWhite from '@/assets/logo-white.png';

const Footer = () => {
  return (
    <footer className="bg-primary text-primary-foreground mt-20">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <img src={logoWhite} alt="OSNW" className="h-16 mb-4" />
            <p className="text-sm opacity-80">
              Timeless style. Modern edge
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/" className="text-sm opacity-80 hover:opacity-100 luxury-transition">Home</Link></li>
              <li><Link to="/shop" className="text-sm opacity-80 hover:opacity-100 luxury-transition">Shop</Link></li>
              <li><Link to="/about" className="text-sm opacity-80 hover:opacity-100 luxury-transition">About Us</Link></li>
              <li><Link to="/ai-therapist" className="text-sm opacity-80 hover:opacity-100 luxury-transition">AI Therapist</Link></li>
              <li><Link to="/contact" className="text-sm opacity-80 hover:opacity-100 luxury-transition">Contact</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <ul className="space-y-2 text-sm opacity-80">
              <li>Email: customercare@osnwclothing.com</li>
              <li>Phone: +233 50 014 1927</li>
              <li>Accra, Ghana</li>
            </ul>
          </div>

          {/* Social & Payment */}
          <div>
            <h4 className="font-semibold mb-4">Follow Us</h4>
            <div className="flex gap-4 mb-6 flex-wrap">
              <a href="https://www.facebook.com/share/1ALvwdENi3/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="Facebook">
                <Facebook className="h-6 w-6" />
              </a>
              <a href="https://www.instagram.com/osnwclothing?igsh=NWxsdGZoYjg3YjEz&utm_source=qr" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="Instagram">
                <Instagram className="h-6 w-6" />
              </a>
              <a href="https://x.com/osnwclothing?s=21" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="X (Twitter)">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a href="https://www.youtube.com/@osnwclothing" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="YouTube">
                <Youtube className="h-6 w-6" />
              </a>
              <a href="https://www.tiktok.com/@osnwclothing" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="TikTok">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                </svg>
              </a>
              <a href="https://t.snapchat.com/71EfaCCz" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 luxury-transition" aria-label="Snapchat">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"/>
                </svg>
              </a>
            </div>
            <p className="text-xs opacity-60">We accept: Visa, Mastercard, MTN, AirtelTigo, Telecel</p>
          </div>
        </div>

        <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-sm opacity-60">
          © {new Date().getFullYear()} OSNW Clothing. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
