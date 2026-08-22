-- Protin Lovers Database Schema

-- 1. Create fish table
CREATE TABLE IF NOT EXISTS public.fish (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    photo_url TEXT, -- Primary photo
    additional_photos TEXT[], -- Array of additional photos (optional)
    video_url TEXT, -- Video URL (optional)
    price NUMERIC NOT NULL,
    weight TEXT NOT NULL,
    note TEXT,
    in_stock BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create orders table
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    address TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'New', -- 'New', 'Preparing', 'Delivered'
    total_price NUMERIC NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create order_items table
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    fish_id UUID REFERENCES public.fish(id) ON DELETE SET NULL,
    fish_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price_at_order NUMERIC NOT NULL
);

-- 4. Set up Row Level Security (RLS) policies

-- Enable RLS on fish table
ALTER TABLE public.fish ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on fish" ON public.fish
    FOR SELECT USING (true);

CREATE POLICY "Allow authenticated full access on fish" ON public.fish
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Enable RLS on orders table
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert access on orders" ON public.orders
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow authenticated full access on orders" ON public.orders
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Enable RLS on order_items table
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert access on order_items" ON public.order_items
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow authenticated full access on order_items" ON public.order_items
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 5. Set up Storage Bucket for fish photos
-- (Note: Create bucket manually in Supabase Storage dashboard named 'fish-photos' and set it to public. 
-- Or run the SQL below to attempt creating and enabling it)

INSERT INTO storage.buckets (id, name, public)
VALUES ('fish-photos', 'fish-photos', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for storage bucket
CREATE POLICY "Allow public read access on fish-photos bucket" ON storage.objects
    FOR SELECT USING (bucket_id = 'fish-photos');

CREATE POLICY "Allow authenticated upload/delete on fish-photos bucket" ON storage.objects
    FOR ALL USING (bucket_id = 'fish-photos' AND auth.role() = 'authenticated')
    WITH CHECK (bucket_id = 'fish-photos' AND auth.role() = 'authenticated');

-- 6. Create settings table (Optional/Future live mode sync)
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- Enable RLS on settings table
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on settings" ON public.settings
    FOR SELECT USING (true);

CREATE POLICY "Allow authenticated full access on settings" ON public.settings
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
