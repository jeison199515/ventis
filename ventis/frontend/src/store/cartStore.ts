import { create } from 'zustand';

export interface CartItem {
    productId: string;
    nombre: string;
    precio_venta: number;
    precio_costo: number;
    qty: number;
    unidad: string;
}

interface CartState {
    items: CartItem[];
    addItem: (item: Omit<CartItem, 'qty'>) => void;
    removeItem: (productId: string) => void;
    updateQty: (productId: string, qty: number) => void;
    clear: () => void;
    total: () => number;
    itemCount: () => number;
}

export const useCartStore = create<CartState>()((set, get) => ({
    items: [],
    addItem: (product) =>
        set((s) => {
            const exists = s.items.find((i) => i.productId === product.productId);
            if (exists) {
                return { items: s.items.map((i) => i.productId === product.productId ? { ...i, qty: i.qty + 1 } : i) };
            }
            return { items: [...s.items, { ...product, qty: 1 }] };
        }),
    removeItem: (productId) => set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
    updateQty: (productId, qty) =>
        set((s) => ({
            items: qty <= 0
                ? s.items.filter((i) => i.productId !== productId)
                : s.items.map((i) => i.productId === productId ? { ...i, qty } : i),
        })),
    clear: () => set({ items: [] }),
    total: () => get().items.reduce((acc, i) => acc + i.precio_venta * i.qty, 0),
    itemCount: () => get().items.reduce((acc, i) => acc + i.qty, 0),
}));
