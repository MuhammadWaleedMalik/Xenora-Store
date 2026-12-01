export type Variant = { sku: string; color: string; size: string | number; price: number; available: number | boolean };
export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  images: string[];
  videoUrl?: string | null;
  fitGuide: string;
  variants: Variant[];
};

export const categories = ['Everyday', 'Trail', 'Court'] as const;

const sample = [
  { slug: 'stride-01', name: 'Stride 01', category: 'Everyday', color: 'Stone', price: 6990, image: '/images/stride.webp', description: 'Airy mesh, soft suede, and a sculpted sole. An everyday runner built for the long way home.' },
  { slug: 'field-02', name: 'Field 02', category: 'Trail', color: 'Moss', price: 7490, image: '/images/field.webp', description: 'Textured suede and ripstop in a deep moss tone, with a comfortable sole for days that take you off the pavement.' },
  { slug: 'court-03', name: 'Court 03', category: 'Court', color: 'Chalk', price: 6490, image: '/images/court.webp', description: 'Clean leather, a suede heel, and a classic gum sole. A quiet staple for whatever the day brings.' },
];

export const demoProducts: Product[] = sample.map((item) => ({
  id: item.slug,
  slug: item.slug,
  name: item.name,
  category: item.category,
  description: item.description,
  images: item.slug === 'stride-01' ? [item.image, '/images/hero-product.webp'] : [item.image],
  fitGuide: 'Start with your usual EU size. Measure both feet while standing, and use the longer foot when comparing measurements.',
  variants: [39, 40, 41, 42, 43, 44, 45].map((size) => ({
    sku: `${item.slug.toUpperCase()}-${item.color.toUpperCase()}-${size}`,
    color: item.color,
    size: String(size),
    price: item.price,
    available: 4,
  })),
}));

export const money = (value: number) => `Rs ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(value)}`;
export const picture = (item: Product) => item.images[0] || '/images/stride.webp';
export const inStock = (variant: Variant) => Number(variant.available) > 0;

export const fitSizes = [
  { size: 39, cm: '24.7' }, { size: 40, cm: '25.3' }, { size: 41, cm: '26.0' },
  { size: 42, cm: '26.7' }, { size: 43, cm: '27.3' }, { size: 44, cm: '28.0' }, { size: 45, cm: '28.7' },
];

export const displaySize = (size: string | number) => /^\d+(?:[.,]\d+)?$/.test(String(size)) ? `EU ${size}` : String(size);
