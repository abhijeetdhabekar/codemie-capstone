import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import { addToWishlist, fetchWishlist, removeFromWishlist } from '../api/wishlist';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

function toSet(ids) {
  return new Set(Array.isArray(ids) ? ids : []);
}

export function WishlistProvider({ children }) {
  const { user } = useAuth();

  const [savedIds, setSavedIds] = useState(() => new Set());
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setSavedIds(new Set());
      setProducts([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchWishlist();
      const nextProducts = data.products || [];
      setProducts(nextProducts);
      setSavedIds(toSet(nextProducts.map((p) => p._id)));
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load wishlist');
      setProducts([]);
      setSavedIds(new Set());
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isSaved = useCallback(
    (productId) => savedIds. has(productId),
    [savedIds]
  );

  const toggle = useCallback(
    async (productId) => {
      if (!user) throw new Error('Authentication required');

      const wasSaved = savedIds.has(productId);

      // optimistic update
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(productId);
        else next.add(productId);
        return next;
      });

      try {
        if (wasSaved) {
          const data = await removeFromWishlist(productId);
          setSavedIds(toSet(data.savedProductIds));
        } else {
          const data = await addToWishlist(productId);
          setSavedIds(toSet(data.savedProductIds));
        }
      } catch (err) {
        // revert optimistic update
        setSavedIds((prev) => {
          const next = new Set(prev);
          // undo toggle
          if (wasSaved) next.add(productId);
          else next.delete(productId);
          return next;
        });
        throw new Error(
          err?.response?.data?.message || 'Failed to update wishlist'
        );
      }
    },
    [user, savedIds]
  );

  const value = useMemo(
    () => ({
      savedIds,
      products,
      loading,
      error,
      refresh,
      isSaved,
      toggle
    }),
    [savedIds, products, loading, error, refresh, isSaved, toggle]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
