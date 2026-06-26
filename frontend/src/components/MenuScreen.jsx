import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ShoppingCart, Plus, Minus, Utensils, AlertTriangle, Flame, Coffee, Pizza, IceCream, Edit } from 'lucide-react';
import CartModal from './CartModal';

function MenuScreen() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableParam = searchParams.get('table');
  const tableNo = parseInt(tableParam, 10);
  const editOrderId = searchParams.get('editOrder'); // ID of the order being edited
  
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Cart state: object mapping menuItemId to order item details
  const [cart, setCart] = useState({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  
  // Mutability baseline states
  const [baselineOrder, setBaselineOrder] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Validate Table Number (1 - 10)
  const isTableValid = !isNaN(tableNo) && tableNo >= 1 && tableNo <= 10;

  useEffect(() => {
    if (!isTableValid) return;

    const fetchMenuAndOrder = async () => {
      try {
        setLoading(true);
        // 1. Fetch menu items
        const menuResponse = await fetch('http://localhost:5000/api/menu');
        if (!menuResponse.ok) {
          throw new Error('Failed to fetch menu items.');
        }
        const menuData = await menuResponse.json();
        setMenuItems(menuData);

        // 2. Fetch order if in edit mode
        if (editOrderId) {
          setIsEditMode(true);
          const orderResponse = await fetch(`http://localhost:5000/api/orders/${editOrderId}`);
          if (!orderResponse.ok) {
            throw new Error('Failed to fetch existing order details.');
          }
          const orderData = await orderResponse.json();
          setBaselineOrder(orderData);

          // Populate cart with existing items from the order
          const initialCart = {};
          orderData.items.forEach(item => {
            initialCart[item.menuItemId] = {
              menuItemId: item.menuItemId,
              name: item.name,
              price: item.price,
              quantity: item.quantity
            };
          });
          setCart(initialCart);
        } else {
          setIsEditMode(false);
          setBaselineOrder(null);
          setCart({});

          // Check if there is an active running order for this table
          const activeOrderRes = await fetch(`http://localhost:5000/api/orders/table/${tableNo}/active`);
          if (activeOrderRes.ok) {
            const activeOrderData = await activeOrderRes.json();
            if (activeOrderData) {
              console.log('Active running order detected for table, redirecting to tracker:', activeOrderData._id);
              navigate(`/track/${activeOrderData._id}`);
              return;
            }
          }
        }
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMenuAndOrder();
  }, [isTableValid, editOrderId]);

  // Determine if preparing/ready/served (add-only constraint active)
  const startedPreparing = baselineOrder && ['Preparing', 'Ready', 'Served'].includes(baselineOrder.status);

  // Helper to check if a cart item is at its baseline level
  const isAtBaseline = (itemId) => {
    if (!startedPreparing || !baselineOrder) return false;
    const originalItem = baselineOrder.items.find(i => i.menuItemId === itemId);
    if (!originalItem) return false; // Added during edit session, can be removed
    const cartItem = cart[itemId];
    return cartItem && cartItem.quantity <= originalItem.quantity;
  };

  // Add Item to Cart
  const addToCart = (item) => {
    setCart((prevCart) => {
      const existing = prevCart[item._id || item.menuItemId];
      const targetId = item._id || item.menuItemId;
      if (existing) {
        return {
          ...prevCart,
          [targetId]: { ...existing, quantity: existing.quantity + 1 }
        };
      } else {
        return {
          ...prevCart,
          [targetId]: {
            menuItemId: targetId,
            name: item.name,
            price: item.price,
            quantity: 1
          }
        };
      }
    });
  };

  // Remove / Decrease Item from Cart
  const removeFromCart = (itemId) => {
    // Constraint check: cannot reduce below baseline if preparing+
    if (isAtBaseline(itemId)) {
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart[itemId];
      if (!existing) return prevCart;

      if (existing.quantity === 1) {
        const updated = { ...prevCart };
        delete updated[itemId];
        return updated;
      } else {
        return {
          ...prevCart,
          [itemId]: { ...existing, quantity: existing.quantity - 1 }
        };
      }
    });
  };

  // Calculate Cart Stats
  const cartItemsArray = Object.values(cart);
  const totalItemsCount = cartItemsArray.reduce((acc, item) => acc + item.quantity, 0);
  const totalCartAmount = cartItemsArray.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // List of unique categories
  const categories = ['All', 'Burgers', 'Pizza & Pasta', 'Desserts', 'Drinks'];

  const getCategoryIcon = (category) => {
    switch(category) {
      case 'Burgers': return <Flame size={18} />;
      case 'Pizza & Pasta': return <Pizza size={18} />;
      case 'Desserts': return <IceCream size={18} />;
      case 'Drinks': return <Coffee size={18} />;
      default: return <Utensils size={18} />;
    }
  };

  if (!isTableValid) {
    return (
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '40px', maxWidth: '480px', borderTop: '4px solid hsl(38, 92%, 50%)' }}>
          <AlertTriangle size={64} style={{ color: 'hsl(38, 92%, 50%)', marginBottom: '20px' }} />
          <h2 style={{ fontSize: '2rem', marginBottom: '12px' }}>Invalid Table QR Code</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
            Please scan the QR code located on your restaurant table to view the menu and place your order.
          </p>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Example test links:<br />
            <a href="/menu?table=1" style={{ color: 'var(--accent-gold)', textDecoration: 'none' }}>Table 1 Portal</a> | <a href="/menu?table=5" style={{ color: 'var(--accent-gold)', textDecoration: 'none' }}>Table 5 Portal</a>
          </div>
        </div>
      </div>
    );
  }

  const filteredItems = activeCategory === 'All' 
    ? menuItems 
    : menuItems.filter(item => item.category === activeCategory);

  return (
    <div className="main-content animate-fade-in" style={{ paddingBottom: '100px' }}>
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span style={{ fontSize: '0.9rem', color: 'var(--accent-gold)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {isEditMode ? 'Order Modification' : 'Gourmet Bistro'}
          </span>
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800' }}>
            {isEditMode ? `Modify Order` : `Table ${tableNo}`}
          </h1>
          {isEditMode && baselineOrder && (
            <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <Edit size={14} style={{ color: 'var(--accent-gold)' }} />
              <span>Editing Order for <strong>Table {tableNo}</strong> (Status: <strong>{baselineOrder.status}</strong>)</span>
            </div>
          )}
        </div>
        <div className="glass-panel" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--status-ready)' }} className="animate-pulse-glow"></div>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {isEditMode ? 'Sync Active' : 'Ordering Open'}
          </span>
        </div>
      </header>

      {/* Edit Mode Alert Message */}
      {isEditMode && startedPreparing && (
        <div className="glass-panel" style={{ padding: '16px', marginBottom: '24px', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: 'var(--accent-gold)' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <AlertTriangle size={20} style={{ color: 'var(--accent-gold)' }} />
            <div style={{ fontSize: '0.95rem', fontWeight: '500' }}>
              <strong>Notice:</strong> Your food is already being prepared by our chefs! You can add new items or increase quantities, but existing items cannot be reduced or cancelled.
            </div>
          </div>
        </div>
      )}

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '16px', marginBottom: '32px' }}>
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            style={{
              padding: '10px 20px',
              borderRadius: 'var(--radius-full)',
              border: activeCategory === category ? '1px solid var(--accent-gold)' : '1px solid var(--border-light)',
              background: activeCategory === category ? 'linear-gradient(135deg, var(--accent-gold), hsl(38, 92%, 45%))' : 'var(--bg-secondary)',
              color: activeCategory === category ? 'hsl(220, 20%, 4%)' : 'var(--text-primary)',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease'
            }}
          >
            {getCategoryIcon(category)}
            {category}
          </button>
        ))}
      </div>

      {/* Menu List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>Loading gourmet menu...</div>
      ) : error ? (
        <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', color: 'hsl(0, 80%, 60%)' }}>
          Error loading menu: {error}
        </div>
      ) : filteredItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>No items found in this category.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
          {filteredItems.map((item) => {
            const quantityInCart = cart[item._id]?.quantity || 0;
            const disableMinus = isAtBaseline(item._id);

            return (
              <div key={item._id} className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
                  <img 
                    src={item.imageUrl} 
                    alt={item.name} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} 
                    onMouseOver={(e) => e.target.style.transform = 'scale(1.08)'}
                    onMouseOut={(e) => e.target.style.transform = 'scale(1.0)'}
                  />
                  <div style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(18, 22, 28, 0.85)', padding: '4px 10px', borderRadius: 'var(--radius-full)', fontWeight: '700', color: 'var(--accent-gold)', border: '1px solid var(--border-light)' }}>
                    ₹{item.price.toFixed(2)}
                  </div>
                </div>
                
                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--accent-gold)', fontWeight: '600', marginBottom: '4px' }}>{item.category}</span>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', fontWeight: '700' }}>{item.name}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px', flex: 1 }}>{item.description}</p>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {quantityInCart > 0 ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', justifyContent: 'space-between' }}>
                        <button 
                          onClick={() => removeFromCart(item._id)} 
                          disabled={disableMinus}
                          style={{ 
                            width: '36px', 
                            height: '36px', 
                            borderRadius: '50%', 
                            border: '1px solid var(--border-light)', 
                            background: 'var(--bg-tertiary)', 
                            color: disableMinus ? 'var(--text-muted)' : 'var(--text-primary)', 
                            cursor: disableMinus ? 'not-allowed' : 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            opacity: disableMinus ? 0.4 : 1
                          }}
                        >
                          <Minus size={16} />
                        </button>
                        <span style={{ fontWeight: '700', fontSize: '1.1rem' }}>{quantityInCart}</span>
                        <button 
                          onClick={() => addToCart(item)} 
                          style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid var(--accent-gold)', background: 'var(--accent-gold)', color: 'black', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => addToCart(item)} 
                        className="btn-primary" 
                        style={{ width: '100%', padding: '10px' }}
                      >
                        <Plus size={16} /> Add to Cart
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Cart Panel */}
      {totalItemsCount > 0 && (
        <div 
          style={{ position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', width: 'calc(100% - 32px)', maxWidth: '500px', zIndex: 100 }}
          className="glass-panel animate-pulse-glow"
        >
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: '700', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingCart size={20} style={{ color: 'var(--accent-gold)' }} />
                <span>{isEditMode ? 'Modified Order' : `${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'items'}`}</span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Updated Total: <strong style={{ color: 'var(--text-primary)' }}>₹{totalCartAmount.toFixed(2)}</strong></div>
            </div>
            <button 
              onClick={() => setIsCartOpen(true)}
              className="btn-primary"
            >
              {isEditMode ? 'Review Changes' : 'View Cart'}
            </button>
          </div>
        </div>
      )}

      {/* Cart Modal Overlay */}
      {isCartOpen && (
        <CartModal 
          cart={cart} 
          addToCart={addToCart} 
          removeFromCart={removeFromCart} 
          totalAmount={totalCartAmount} 
          tableNo={tableNo}
          editOrderId={editOrderId}
          baselineOrder={baselineOrder}
          onClose={() => setIsCartOpen(false)} 
        />
      )}
    </div>
  );
}

export default MenuScreen;
