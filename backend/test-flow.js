const BACKEND_URL = 'http://127.0.0.1:5000';

async function runTest() {
  console.log('=== Starting Real HTTP Integration & Mutability Test ===');
  console.log(`Connecting to Backend at: ${BACKEND_URL}`);

  try {
    // 1. Fetch Menu items to get a valid ID
    console.log('\n[Step 1] Fetching menu items...');
    const menuRes = await fetch(`${BACKEND_URL}/api/menu`);
    if (!menuRes.ok) {
      throw new Error(`Failed to fetch menu. Status: ${menuRes.status}`);
    }
    const menuItems = await menuRes.json();
    console.log(`[OK] Received ${menuItems.length} menu items.`);
    if (menuItems.length === 0) {
      throw new Error('Menu is empty. Please run seed script first.');
    }
    const testItem = menuItems[0];
    const testItem2 = menuItems[1] || testItem;
    console.log(`Using Test Item 1: "${testItem.name}" ($${testItem.price})`);
    console.log(`Using Test Item 2: "${testItem2.name}" ($${testItem2.price})`);

    // 2. Place an order (Status: Placed)
    console.log('\n[Step 2] Placing test order for Table 7...');
    const placeRes = await fetch(`${BACKEND_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableNo: 7,
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 1,
            price: testItem.price
          }
        ],
        totalAmount: testItem.price
      })
    });
    if (!placeRes.ok) {
      throw new Error(`Failed to place order. Status: ${placeRes.status}`);
    }
    let order = await placeRes.json();
    console.log(`[OK] Order placed. ID: ${order._id}, Status: "${order.status}"`);

    // 2b. Check active running order detection for Table 7
    console.log('Action: Querying active running order for Table 7...');
    const activeCheckRes = await fetch(`${BACKEND_URL}/api/orders/table/7/active`);
    if (!activeCheckRes.ok) {
      throw new Error(`Failed to check active order. Status: ${activeCheckRes.status}`);
    }
    const activeOrderData = await activeCheckRes.json();
    if (!activeOrderData || activeOrderData._id !== order._id) {
      throw new Error('Active order check failed: did not retrieve the placed order.');
    }
    console.log(`[OK] Running order successfully detected for Table 7. ID: ${activeOrderData._id}`);

    // 3. Test Full Mutability (Status is Placed, full edits allowed)
    console.log('\n[Step 3] Testing full edit (while status is "Placed")...');
    console.log('Action: Increasing Item 1 quantity to 2 and adding Item 2...');
    const editRes1 = await fetch(`${BACKEND_URL}/api/orders/${order._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 2,
            price: testItem.price
          },
          {
            menuItemId: testItem2._id,
            name: testItem2.name,
            quantity: 1,
            price: testItem2.price
          }
        ],
        totalAmount: (testItem.price * 2) + testItem2.price
      })
    });
    if (!editRes1.ok) {
      const errText = await editRes1.text();
      throw new Error(`Failed to edit order: ${errText}`);
    }
    order = await editRes1.json();
    console.log(`[OK] Order edited successfully. Items count: ${order.items.length}, Total: $${order.totalAmount}`);

    // Let's verify we can also reduce items when Placed
    console.log('Action: Reducing Item 1 quantity back to 1 and removing Item 2...');
    const editRes2 = await fetch(`${BACKEND_URL}/api/orders/${order._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 1,
            price: testItem.price
          }
        ],
        totalAmount: testItem.price
      })
    });
    if (!editRes2.ok) {
      const errText = await editRes2.text();
      throw new Error(`Failed to reduce order: ${errText}`);
    }
    order = await editRes2.json();
    console.log(`[OK] Order reduced successfully. Items count: ${order.items.length}, Total: $${order.totalAmount}`);

    // 4. Update order status to Preparing
    console.log('\n[Step 4] Advancing order status to "Preparing"...');
    const statusRes = await fetch(`${BACKEND_URL}/api/orders/${order._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Preparing' })
    });
    if (!statusRes.ok) {
      throw new Error(`Failed to update status. Status: ${statusRes.status}`);
    }
    order = await statusRes.json();
    console.log(`[OK] Order status updated to: "${order.status}"`);

    // 5. Test Add-Only Mutability in Preparing (Add item / Increase quantity - should be ALLOWED)
    console.log('\n[Step 5] Testing valid addition in "Preparing" status...');
    console.log('Action: Adding Item 2 and increasing Item 1 quantity to 2...');
    const editRes3 = await fetch(`${BACKEND_URL}/api/orders/${order._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 2, // increased from 1 (Allowed)
            price: testItem.price
          },
          {
            menuItemId: testItem2._id,
            name: testItem2.name,
            quantity: 1, // added item (Allowed)
            price: testItem2.price
          }
        ],
        totalAmount: (testItem.price * 2) + testItem2.price
      })
    });
    if (!editRes3.ok) {
      const errText = await editRes3.text();
      throw new Error(`Failed to add items in Preparing: ${errText}`);
    }
    order = await editRes3.json();
    console.log(`[OK] Items successfully added. Items count: ${order.items.length}, Total: $${order.totalAmount}`);

    // 6. Test Disallowed Reduction in Preparing (Reduce quantity / Remove item - should be BLOCKED)
    console.log('\n[Step 6] Testing invalid reduction in "Preparing" status...');
    console.log('Action: Trying to decrease Item 1 quantity back to 1 (Baseline is 2)...');
    const editRes4 = await fetch(`${BACKEND_URL}/api/orders/${order._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 1, // Invalid: baseline is 2!
            price: testItem.price
          },
          {
            menuItemId: testItem2._id,
            name: testItem2.name,
            quantity: 1,
            price: testItem2.price
          }
        ],
        totalAmount: testItem.price + testItem2.price
      })
    });

    if (editRes4.status === 400) {
      const errBody = await editRes4.json();
      console.log(`[OK] Server correctly blocked reduction with status 400!`);
      console.log(`      Server response: "${errBody.message}"`);
    } else {
      throw new Error(`Server should have returned 400 Bad Request, but got ${editRes4.status}`);
    }

    // Try to remove Item 2 in Preparing status (should be BLOCKED)
    console.log('Action: Trying to remove Item 2 entirely...');
    const editRes5 = await fetch(`${BACKEND_URL}/api/orders/${order._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            menuItemId: testItem._id,
            name: testItem.name,
            quantity: 2,
            price: testItem.price
          }
        ],
        totalAmount: testItem.price * 2
      })
    });

    if (editRes5.status === 400) {
      const errBody = await editRes5.json();
      console.log(`[OK] Server correctly blocked item removal with status 400!`);
      console.log(`      Server response: "${errBody.message}"`);
    } else {
      throw new Error(`Server should have returned 400 Bad Request, but got ${editRes5.status}`);
    }

    // 7. Complete the order lifecycle to Served
    console.log('\n[Step 7] Serving the order to complete lifecycle...');
    const serveRes = await fetch(`${BACKEND_URL}/api/orders/${order._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Served' })
    });
    if (!serveRes.ok) {
      throw new Error(`Failed to set status to Served. Status: ${serveRes.status}`);
    }
    console.log('[OK] Order set to Served.');

    // 7b. Check active order for Table 7 after being served (should be null)
    console.log('Action: Querying active running order for Table 7 after being served...');
    const postServeCheck = await fetch(`${BACKEND_URL}/api/orders/table/7/active`);
    if (!postServeCheck.ok) {
      throw new Error(`Failed to check post-serve active order. Status: ${postServeCheck.status}`);
    }
    const postServeData = await postServeCheck.json();
    if (postServeData !== null) {
      throw new Error('Post-serve active order check failed: served orders should not be retrieved as active.');
    }
    console.log('[OK] No running order detected for Table 7 after service completion (Active: null).');

    console.log('\n=== [SUCCESS] All backend integration and order mutability flow tests passed! ===');
    process.exit(0);
  } catch (error) {
    console.error('\n=== [FAILED] Integration test flow encountered an error: ===');
    console.error(error.message);
    process.exit(1);
  }
}

runTest();
