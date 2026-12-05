import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import Navbar from '@/components/Navbar';
import CartDrawer from '@/components/CartDrawer';

export const metadata = {
  title: 'Petal & Dew — Florist Booking Studio',
  description: 'Hand-crafted bouquets and scheduled floral delivery',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <StoreProvider>
          <Navbar />
          <CartDrawer />
          <div className="flex-1">{children}</div>
        </StoreProvider>
      </body>
    </html>
  );
}