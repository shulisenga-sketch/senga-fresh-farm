import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Product, PurchaseType } from "@/types";
import {
  addCartItem,
  changeCartPurchaseType,
  CART_STORAGE_KEY,
  cartItemCount,
  cartSubtotal,
  hasInvalidWholesaleQuantity,
  parseStoredCart,
  removeCartItem,
  updateCartQuantity,
} from "@/lib/cart";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";

interface CartContextType {
  items: CartItem[];
  count: number;
  subtotal: number;
  hasInvalidWholesale: boolean;
  isOpen: boolean;
  addItem: (product: Product, quantity: number, purchaseType: PurchaseType) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  setPurchaseType: (key: string, type: PurchaseType) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() =>
    parseStoredCart(localStorage.getItem(CART_STORAGE_KEY)),
  );
  const [isOpen, setIsOpen] = useState(false);
  const { success, error } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback(
    (product: Product, quantity: number, purchaseType: PurchaseType) => {
      if (product.availability === "out_of_stock") {
        error(t("products.outOfStock"));
        return;
      }
      setItems((current) => addCartItem(current, product, quantity, purchaseType));
      success(`${product.name} — ${t("product.added")}`);
    },
    [error, success, t],
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) => updateCartQuantity(current, key, quantity));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => removeCartItem(current, key));
  }, []);

  const setPurchaseType = useCallback((key: string, type: PurchaseType) => {
    setItems((current) => changeCartPurchaseType(current, key, type));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const count = useMemo(() => cartItemCount(items), [items]);
  const invalid = useMemo(() => hasInvalidWholesaleQuantity(items), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        subtotal,
        hasInvalidWholesale: invalid,
        isOpen,
        addItem,
        updateQuantity,
        removeItem,
        setPurchaseType,
        clearCart,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
