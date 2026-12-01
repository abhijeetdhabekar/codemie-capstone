import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(product._id);

  const onToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    try {
      await toggle(product._id);
    } catch {
      // ignore (context already reverts optimistic update on failure)
    }
  };

  return (
    <Link to={`/product/${product._id}`} className="product-card" style={{ position: 'relative' }}>
      {user && (
        <button
          type="button"
          className="btn btn-sm btn-icon"
          onClick={onToggle}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 2,
            background: saved ? 'var(--lime)' : 'var(--white)'
          }}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          title={saved ? 'Saved' : 'Save for later'}
        >
          <span aria-hidden="true">{saved ? '★' : '☆'}</span>
        </button>
      )}

      <div className="product-card-img">
        <img src={product.image} alt={product.name} loading="lazy" />
      </div>
      <div className="product-card-body">
        <span className="product-card-cat">{product.category}</span>
        <h3 className="product-card-title">{product.name}</h3>
        <div className="stars">
          {'★'.repeat(Math.round(product.rating || 0))}
          {'☆'.repeat(5 - Math.round(product.rating || 0))}
          <span style={{ color: 'var(--gray)', marginLeft: 6 }}>({product.numReviews || 0})</span>
        </div>
        <span className="product-card-price">₹{product.price.toLocaleString('en-IN')}</span>
        {product.countInStock === 0 && <span className="badge badge-red">Out of stock</span>}
      </div>
    </Link>
  );
}