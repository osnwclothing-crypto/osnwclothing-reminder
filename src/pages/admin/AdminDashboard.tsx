import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProductManager from './ProductManager';
import OrdersManager from './OrdersManager';
import DiscountsManager from './DiscountsManager';
import LimitedDropsManager from './LimitedDropsManager';

const AdminDashboard = () => {
  return (
    <div className="min-h-screen py-12 px-4">
      <div className="container mx-auto space-y-8">
        <div className="space-y-2 text-center md:text-left">
          <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
            Control Center
          </p>
          <h1 className="text-4xl md:text-5xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground max-w-2xl">
            Manage products, monitor customer orders, and orchestrate discount campaigns
            without leaving the OSNW experience.
          </p>
        </div>

        <Tabs defaultValue="products" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:grid-cols-5">
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="discounts">Discounts</TabsTrigger>
            <TabsTrigger value="drops">Drops</TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <ProductManager />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersManager />
          </TabsContent>

          <TabsContent value="discounts">
            <DiscountsManager />
          </TabsContent>

          <TabsContent value="drops">
            <LimitedDropsManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;

