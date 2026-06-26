import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Plus, Minus } from 'lucide-react';

function CartModal({ cart, addToCart, removeFromCart, totalAmount, tableNo, editOrderId, baselineOrder, onClose }) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const cartItemsArray = Object.values(cart);
  const isEditMode = !!editOrderId;
  const startedPreparing = baselineOrder && ['Preparing', 'Ready', 'Served'].includes(baselineOrder.status);

  // Helper to check if a cart item is at its baseline level
  const isAtBaseline = (itemId) => {
    if (!startedPreparing || !baselineOrder) return false;
    const originalItem = baselineOrder.items.find(i => i.menuItemId === itemId);
    if (!originalItem) return false; // Added during edit session, can be removed
    const cartItem = cart[itemId];
    return cartItem && cartItem.quantity <= originalItem.quantity;
  };

  const handlePlaceOrUpdateOrder = async () => {
    if (cartItemsArray.length === 0) return;

    setSubmitting(true);
    setError(null);

    const orderPayload = {
      tableNo,
      items: cartItemsArray.map(item => ({
        menuItemId: item.menuItemId,
        name: item.name,
        quantity: item.quantity,
        price: item.price
      })),
      totalAmount
    };

    try {
      const url = isEditMode 
        ? `http://localhost:5000/api/orders/${editOrderId}`
        : 'http://localhost:5000/api/orders';
      
      const method = isEditMode ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderPayload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to submit order. Please try again.');
      }

      const orderResult = await response.json();
      
      // Navigate to tracking screen
      navigate(`/track/${orderResult._id}`);
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(9, 11, 15, 0.85)',
      backdropFilter: 'blur(8px)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      {/* Click outside to close */}
      <div 
        onClick={onClose} 
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      
      {/* Modal Container */}
      <div 
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '480px',
          maxHeight: '85vh',
          borderRadius: 'var(--radius-md)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '24px 20px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag style={{ color: 'var(--accent-gold)' }} />
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>
              {isEditMode ? 'Review Order Changes' : 'Your Order'}
            </h2>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-light)'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content list */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px'
        }}>
          {cartItemsArray.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
              Your cart is empty.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {cartItemsArray.map((item) => {
                const disableMinus = isAtBaseline(item.menuItemId);
                
                return (
                  <div 
                    key={item.menuItemId} 
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '16px',
                      backgroundColor: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-light)'
                    }}
                  >
                    <div style={{ flex: 1, marginRight: '16px' }}>
                      <h4 style={{ fontWeight: '700', fontSize: '1.05rem', marginBottom: '4px' }}>{item.name}</h4>
                      <span style={{ color: 'var(--accent-gold)', fontWeight: '600' }}>
                        ₹{item.price.toFixed(2)} each
                      </span>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button 
                        onClick={() => removeFromCart(item.menuItemId)} 
                        disabled={disableMinus}
                        style={{
                          width: '32px',
                          height: '32px',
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
                        <Minus size={14} />
                      </button>
                      <span style={{ fontWeight: '700', minWidth: '20px', textAlign: 'center' }}>
                        {item.quantity}
                      </span>
                      <button 
                        onClick={() => addToCart({ menuItemId: item.menuItemId, name: item.name, price: item.price })} 
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          border: '1px solid var(--accent-gold)',
                          background: 'var(--accent-gold)',
                          color: 'black',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {error && (
            <div style={{ color: 'hsl(0, 80%, 60%)', marginTop: '16px', padding: '10px', backgroundColor: 'rgba(239, 68, 68, 0.15)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem', textAlign: 'center' }}>
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '20px',
          borderTop: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '1.1rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Table Number:</span>
            <span style={{ fontWeight: '700', color: 'var(--accent-gold)' }}>Table {tableNo}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', fontSize: '1.25rem' }}>
            <span style={{ fontWeight: '700' }}>
              {isEditMode ? 'New Total Amount:' : 'Total Amount:'}
            </span>
            <span style={{ fontWeight: '800', color: 'var(--text-primary)' }}>₹{totalAmount.toFixed(2)}</span>
          </div>
          
          <button 
            onClick={handlePlaceOrUpdateOrder}
            disabled={submitting || cartItemsArray.length === 0}
            className="btn-primary"
            style={{ width: '100%', padding: '16px' }}
          >
            {submitting ? 'Updating Order...' : isEditMode ? 'Update Order' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default CartModal;
