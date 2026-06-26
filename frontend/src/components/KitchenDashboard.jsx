import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { ChefHat, Clock, Bell, AlertCircle, Check, Play, UserCheck, UtensilsCrossed, Calendar } from 'lucide-react';

function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Audio state
  const [audioEnabled, setAudioEnabled] = useState(false);
  const socketRef = useRef(null);

  // Play browser-synthesized chime using Web Audio API
  const playNewOrderChime = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      
      // Tone 1
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      gain1.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.3);

      // Tone 2 (delayed slightly)
      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
        gain2.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.4);
      }, 150);

    } catch (e) {
      console.error('Audio synthesis failed:', e);
    }
  };

  useEffect(() => {
    // 1. Fetch initial orders list
    const fetchOrders = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/orders');
        if (!response.ok) {
          throw new Error('Failed to fetch orders.');
        }
        const data = await response.json();
        setOrders(data);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();

    // 2. Set up Socket.io for updates
    socketRef.current = io('http://localhost:5000');

    socketRef.current.on('new_order', (newOrder) => {
      console.log('New order received in kitchen:', newOrder);
      setOrders((prevOrders) => [newOrder, ...prevOrders]);
      
      // Play alert chime
      playNewOrderChime();
    });

    socketRef.current.on('order_status_updated', (updatedOrder) => {
      console.log('Order status updated in kitchen:', updatedOrder);
      setOrders((prevOrders) => 
        prevOrders.map(order => order._id === updatedOrder._id ? updatedOrder : order)
      );
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Update Status API Trigger
  const handleUpdateStatus = async (orderId, currentStatus) => {
    let nextStatus = '';
    switch (currentStatus) {
      case 'Placed': nextStatus = 'Accepted'; break;
      case 'Accepted': nextStatus = 'Preparing'; break;
      case 'Preparing': nextStatus = 'Ready'; break;
      case 'Ready': nextStatus = 'Served'; break;
      default: return; // No next status
    }

    try {
      const response = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (!response.ok) {
        throw new Error('Failed to update status.');
      }

      // Update state locally
      const updatedOrder = await response.json();
      setOrders((prevOrders) => 
        prevOrders.map(order => order._id === orderId ? updatedOrder : order)
      );
    } catch (err) {
      alert(`Error updating status: ${err.message}`);
    }
  };

  // Helper to format minutes elapsed
  const getMinutesAgo = (dateString) => {
    const elapsedMs = new Date() - new Date(dateString);
    const mins = Math.floor(elapsedMs / 60000);
    if (mins < 1) return 'Just now';
    return `${mins}m ago`;
  };

  // Separate Active orders from Served history
  const activeOrders = orders.filter(o => o.status !== 'Served');
  const completedOrders = orders.filter(o => o.status === 'Served').slice(0, 10); // Show last 10 served

  // Compute total aggregated preparation quantities (Chef Prep List)
  const computePrepList = () => {
    const prepMap = {};
    orders
      .filter(o => o.status === 'Preparing')
      .forEach(order => {
        order.items.forEach(item => {
          if (prepMap[item.name]) {
            prepMap[item.name] += item.quantity;
          } else {
            prepMap[item.name] = item.quantity;
          }
        });
      });
    return Object.entries(prepMap);
  };

  const chefPrepList = computePrepList();

  const getStatusButton = (order) => {
    switch (order.status) {
      case 'Placed':
        return (
          <button 
            onClick={() => handleUpdateStatus(order._id, 'Placed')} 
            className="btn-primary" 
            style={{ width: '100%', padding: '10px 16px', background: 'linear-gradient(135deg, hsl(260, 70%, 55%), hsl(260, 70%, 48%))', color: 'white' }}
          >
            <Check size={18} /> Accept Order
          </button>
        );
      case 'Accepted':
        return (
          <button 
            onClick={() => handleUpdateStatus(order._id, 'Accepted')} 
            className="btn-primary" 
            style={{ width: '100%', padding: '10px 16px', background: 'linear-gradient(135deg, hsl(30, 90%, 50%), hsl(30, 90%, 42%))', color: 'white' }}
          >
            <Play size={18} /> Start Preparation
          </button>
        );
      case 'Preparing':
        return (
          <button 
            onClick={() => handleUpdateStatus(order._id, 'Preparing')} 
            className="btn-primary" 
            style={{ width: '100%', padding: '10px 16px', background: 'linear-gradient(135deg, hsl(142, 70%, 45%), hsl(142, 70%, 38%))', color: 'white' }}
          >
            <Bell size={18} /> Food Ready
          </button>
        );
      case 'Ready':
        return (
          <button 
            onClick={() => handleUpdateStatus(order._id, 'Ready')} 
            className="btn-primary" 
            style={{ width: '100%', padding: '10px 16px', background: 'linear-gradient(135deg, hsl(215, 20%, 65%), hsl(215, 20%, 50%))', color: 'white' }}
          >
            <UserCheck size={18} /> Mark Served
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="main-content animate-fade-in" style={{ paddingBottom: '60px' }}>
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ChefHat size={36} style={{ color: 'var(--accent-gold)' }} />
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '800' }}>Kitchen Dashboard</h1>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Fulfillment & Status Management</span>
          </div>
        </div>
        
        {/* Audio Enable Button (Required for Chrome autoplay policies) */}
        <button 
          onClick={() => {
            setAudioEnabled(true);
            playNewOrderChime();
          }}
          className="btn-secondary"
          style={{
            borderColor: audioEnabled ? 'var(--status-ready)' : 'var(--accent-gold)',
            color: audioEnabled ? 'var(--status-ready)' : 'var(--text-primary)',
            background: audioEnabled ? 'rgba(22, 163, 74, 0.1)' : 'transparent'
          }}
        >
          <Bell size={18} className={audioEnabled ? "" : "animate-pulse-glow"} />
          {audioEnabled ? 'Sound Alerts On' : 'Enable Sound Alerts'}
        </button>
      </header>

      {/* Grid: Columns of Active Prep & Incoming Orders */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px', alignItems: 'flex-start' }}>
        
        {/* 1. Aggregated Preparation List */}
        {chefPrepList.length > 0 && (
          <div className="glass-panel animate-fade-in" style={{ padding: '20px', borderTop: '4px solid hsl(30, 90%, 50%)' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'hsl(30, 90%, 50%)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ChefHat size={20} />
              Chef Prep List (Active Quantities in Preparation)
            </h3>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {chefPrepList.map(([name, qty]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 16px', background: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontWeight: '800', color: 'var(--accent-gold)', fontSize: '1.25rem' }}>{qty}x</span>
                  <span style={{ fontWeight: '600' }}>{name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Grid split for Incoming Active Orders */}
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={24} style={{ color: 'var(--accent-gold)' }} />
            Active Orders ({activeOrders.length})
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>Loading kitchen pipeline...</div>
          ) : error ? (
            <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', color: 'hsl(0, 80%, 60%)' }}>
              Error loading: {error}
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              No active orders. Kitchen is clear! 🍽️
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
              {activeOrders.map((order) => (
                <div 
                  key={order._id} 
                  className="glass-card" 
                  style={{ 
                    borderTop: `4px solid var(--status-${order.status.toLowerCase()})`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '260px'
                  }}
                >
                  {/* Card Header */}
                  <div style={{ padding: '20px', borderBottom: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h3 style={{ fontSize: '1.35rem', fontWeight: '800' }}>Table {order.tableNo}</h3>
                      <span className={`badge-status badge-${order.status.toLowerCase()}`}>{order.status}</span>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>ID: <code>{order._id.substring(0, 8)}</code></span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} />
                        {getMinutesAgo(order.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Card Body (Items) */}
                  <div style={{ padding: '20px', flex: 1 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {order.items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                          <span>
                            <strong style={{ color: 'var(--accent-gold)', marginRight: '8px' }}>{item.quantity}x</strong>
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div style={{ padding: '20px', borderTop: '1px solid var(--border-light)', backgroundColor: 'var(--bg-secondary)' }}>
                    {getStatusButton(order)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Completed Orders History */}
        {completedOrders.length > 0 && (
          <div style={{ marginTop: '40px' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)' }}>
              <Calendar size={24} />
              Recently Served History (Last {completedOrders.length})
            </h2>
            <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '500px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px' }}>Order ID</th>
                    <th style={{ padding: '12px' }}>Table</th>
                    <th style={{ padding: '12px' }}>Items Summary</th>
                    <th style={{ padding: '12px' }}>Time</th>
                    <th style={{ padding: '12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {completedOrders.map(order => (
                    <tr key={order._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', fontSize: '0.9rem' }}>
                      <td style={{ padding: '12px' }}><code>{order._id.substring(0, 8)}...</code></td>
                      <td style={{ padding: '12px', fontWeight: '700' }}>Table {order.tableNo}</td>
                      <td style={{ padding: '12px' }}>
                        {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                      </td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                      <td style={{ padding: '12px' }}>
                        <span className="badge-status badge-served">Served</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default KitchenDashboard;
