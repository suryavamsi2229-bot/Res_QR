import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { ClipboardList, CheckSquare, Flame, Bell, CheckCircle, ArrowLeft, Loader, Receipt, Plus, Edit } from 'lucide-react';

const STATUS_STEPS = [
  { status: 'Placed', label: 'Order Placed', desc: 'Sent to the kitchen', icon: ClipboardList },
  { status: 'Accepted', label: 'Accepted', desc: 'Kitchen accepted order', icon: CheckSquare },
  { status: 'Preparing', label: 'Preparing', desc: 'Chef is preparing food', icon: Flame },
  { status: 'Ready', label: 'Ready', desc: 'Food is ready to serve', icon: Bell },
  { status: 'Served', label: 'Served', desc: 'Enjoy your meal!', icon: CheckCircle }
];

function OrderTracker() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // 1. Fetch initial order status
    const fetchOrder = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/orders/${orderId}`);
        if (!response.ok) {
          throw new Error('Order not found or backend issue.');
        }
        const data = await response.json();
        setOrder(data);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();

    // 2. Set up Socket.io connection for real-time status changes
    const socket = io('http://localhost:5000');

    // Join room specifically for this order
    socket.emit('join_order', orderId);

    // Listen to status updates
    socket.on('status_update', (updatedOrder) => {
      console.log('Real-time status update received:', updatedOrder);
      if (updatedOrder._id === orderId) {
        setOrder(updatedOrder);
      }
    });

    // Clean up connection on unmount
    return () => {
      socket.disconnect();
    };
  }, [orderId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px' }}>
        <Loader size={48} className="animate-pulse-glow" style={{ color: 'var(--accent-gold)', animation: 'spin 2s linear infinite' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Retrieving your order status...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '40px', maxWidth: '480px', borderTop: '4px solid hsl(0, 80%, 50%)' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '12px' }}>Order Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
            We couldn't find an order with the ID: <code style={{ color: 'var(--text-primary)' }}>{orderId}</code>.
          </p>
          <button onClick={() => navigate('/menu?table=1')} className="btn-primary">
            <ArrowLeft size={18} /> Go to Menu
          </button>
        </div>
      </div>
    );
  }

  // Find index of current status
  const currentStepIndex = STATUS_STEPS.findIndex(step => step.status === order.status);

  return (
    <div className="main-content animate-fade-in" style={{ maxWidth: '650px', paddingBottom: '60px' }}>
      {/* Back Button */}
      {/* {<button 
        onClick={() => navigate(`/menu?table=${order.tableNo}`)} 
        className="btn-secondary" 
        style={{ marginBottom: '32px' }}
      >
        <ArrowLeft size={16} /> Back to Menu
      </button>} */}

      {/* Order Info Card */}
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px', borderTop: '4px solid var(--accent-gold)' }}>
        <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--accent-gold)', fontWeight: '600', letterSpacing: '0.05em' }}>Order Status</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '4px', marginBottom: '16px' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800' }}>Table {order.tableNo}</h1>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Order ID</div>
            <code style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{order._id.substring(0, 8)}...</code>
          </div>
        </div>

        {/* Current status display */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', marginBottom: '20px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `var(--status-${order.status.toLowerCase()}-bg)`,
              color: `var(--status-${order.status.toLowerCase()})`
            }}
          >
            {React.createElement(STATUS_STEPS[currentStepIndex].icon, { size: 24 })}
          </div>
          <div>
            <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>{STATUS_STEPS[currentStepIndex].label}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{STATUS_STEPS[currentStepIndex].desc}</div>
          </div>
        </div>

        {/* Edit / Add Items Action Buttons */}
        <div style={{ display: 'flex', gap: '12px' }}>
          {['Placed', 'Accepted'].includes(order.status) ? (
            <button
              onClick={() => navigate(`/menu?table=${order.tableNo}&editOrder=${order._id}`)}
              className="btn-primary"
              style={{ width: '100%', gap: '8px' }}
            >
              <Edit size={16} /> Modify Order
            </button>
          ) : (
            <button
              onClick={() => navigate(`/menu?table=${order.tableNo}&editOrder=${order._id}`)}
              className="btn-secondary"
              style={{ width: '100%', borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)', gap: '8px' }}
            >
              <Plus size={16} /> Add More Items
            </button>
          )}
        </div>
      </div>

      {/* Stepper Progress Bar */}
      <div className="glass-panel" style={{ padding: '32px 24px', marginBottom: '32px' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '32px', fontWeight: '700' }}>Order Progress</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', position: 'relative' }}>
          {/* Vertical progress line */}
          <div style={{
            position: 'absolute',
            left: '20px',
            top: '20px',
            bottom: '20px',
            width: '2px',
            background: 'var(--bg-tertiary)',
            zIndex: 1
          }} />

          {/* Active progress color line */}
          <div style={{
            position: 'absolute',
            left: '20px',
            top: '20px',
            height: `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%`,
            width: '2px',
            background: 'linear-gradient(to bottom, var(--accent-gold), var(--status-ready))',
            zIndex: 2,
            transition: 'height 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
          }} />

          {STATUS_STEPS.map((step, index) => {
            const isCompleted = index < currentStepIndex;
            const isActive = index === currentStepIndex;
            const isPending = index > currentStepIndex;

            let iconColor = 'var(--text-muted)';
            let circleBg = 'var(--bg-secondary)';
            let borderStyle = '1px solid var(--border-light)';

            if (isCompleted) {
              iconColor = 'var(--accent-gold)';
              circleBg = 'var(--bg-tertiary)';
              borderStyle = '1px solid var(--accent-gold)';
            } else if (isActive) {
              iconColor = '#000000';
              circleBg = 'var(--accent-gold)';
              borderStyle = '1px solid var(--accent-gold)';
            }

            return (
              <div key={step.status} style={{ display: 'flex', alignItems: 'center', gap: '20px', zIndex: 3 }}>
                {/* Status Indicator Circle */}
                <div
                  className={isActive ? "animate-pulse-glow" : ""}
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: circleBg,
                    border: borderStyle,
                    color: iconColor,
                    transition: 'all 0.3s ease'
                  }}
                >
                  {React.createElement(step.icon, { size: 20 })}
                </div>

                {/* Status details */}
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontWeight: '700',
                    color: isActive ? 'var(--text-primary)' : isCompleted ? 'var(--text-secondary)' : 'var(--text-muted)',
                    fontSize: isActive ? '1.1rem' : '1rem'
                  }}>
                    {step.label}
                  </div>
                  {isActive && (
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {step.desc}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bill/Summary Panel */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <Receipt size={20} style={{ color: 'var(--accent-gold)' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Order Summary</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
              <div>
                <span style={{ color: 'var(--accent-gold)', fontWeight: '700', marginRight: '8px' }}>{item.quantity}x</span>
                <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
              </div>
              <span style={{ fontWeight: '600' }}>₹{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
          <span style={{ fontWeight: '700' }}>Total Amount</span>
          <span style={{ fontWeight: '800', color: 'var(--accent-gold)' }}>₹{order.totalAmount.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

export default OrderTracker;
