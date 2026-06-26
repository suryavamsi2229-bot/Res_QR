import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MenuScreen from './components/MenuScreen';
import OrderTracker from './components/OrderTracker';
import KitchenDashboard from './components/KitchenDashboard';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          {/* Menu Route */}
          <Route path="/menu" element={<MenuScreen />} />
          
          {/* Order Tracking Route */}
          <Route path="/track/:orderId" element={<OrderTracker />} />
          
          {/* Kitchen Dashboard Route */}
          <Route path="/kitchen" element={<KitchenDashboard />} />
          
          {/* Default Route redirects to Table 1 for testing ease */}
          <Route path="/" element={<Navigate to="/menu?table=1" replace />} />
          
          {/* Catch-all Route redirects to Table 1 */}
          <Route path="*" element={<Navigate to="/menu?table=1" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
