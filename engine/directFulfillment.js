


 

const db = require('../database');
const { extractUsername, lookupUser, followUser } = require('./instagramEngine');
const { getAvailableAccounts, recordAccountUsage } = require('./accountManager');





 
async function fulfillOrderDirect(order) {
  const username = extractUsername(order.link);
  if (!username) {
    const err = 'Invalid Instagram URL or handle';
    db.prepare("UPDATE orders SET status = 'Canceled', error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(err, order.id);
    return { success: false, delivered: 0, remaining: order.quantity, error: err };
  }

  
  const availableAccounts = getAvailableAccounts('instagram', order.remains || order.quantity);
  if (!availableAccounts || availableAccounts.length === 0) {
    const notice = 'Direct Bot Farm: No active accounts in pool. Add Instagram accounts in Admin -> Bot Farm.';
    db.prepare("UPDATE orders SET error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(notice, order.id);
    return { success: false, delivered: 0, remaining: order.quantity, error: notice };
  }

  
  let targetUser;
  try {
    targetUser = await lookupUser(username, availableAccounts[0]);
  } catch (lookupErr) {
    targetUser = { id: username, follower_count: order.start_count || 0 };
  }

  const startCount = (targetUser.follower_count > 0) ? targetUser.follower_count : order.start_count;

  
  db.prepare(`
    UPDATE orders 
    SET status = 'In progress', 
        start_count = ?, 
        error_message = '[Direct Farm Fulfillment Running]',
        updated_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `).run(startCount, order.id);

  console.log(`[DirectFarm] Order #${order.id} started -> In progress for @${username} (Target ID: ${targetUser.id}, Start: ${startCount})`);

  let deliveredCount = 0;
  let remainingCount = order.remains || order.quantity;

  
  for (const account of availableAccounts) {
    if (remainingCount <= 0) break;

    try {
      console.log(`[DirectFarm] Account @${account.username} following @${username} (${targetUser.id})...`);
      const res = await followUser(account, targetUser.id);
      recordAccountUsage(account.id, res);

      if (res.success) {
        deliveredCount++;
        remainingCount--;
        db.prepare(`
          UPDATE orders 
          SET remains = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `).run(remainingCount, order.id);
      } else {
        console.warn(`[DirectFarm] Account @${account.username} follow failed:`, res.error);
      }

      
      await new Promise(r => setTimeout(r, 800 + Math.random() * 700));
    } catch (actErr) {
      console.error(`[DirectFarm] Error dispatching account @${account.username}:`, actErr.message);
    }
  }

  
  if (remainingCount === 0) {
    db.prepare(`
      UPDATE orders 
      SET status = 'Completed', remains = 0, error_message = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(order.id);
    console.log(`[DirectFarm] Order #${order.id} completely fulfilled by local bot farm!`);
  } else {
    
    const partialStatus = deliveredCount > 0 ? 'Partial' : 'In progress';
    const note = deliveredCount > 0 
      ? `Direct Farm: Delivered ${deliveredCount} follows (${remainingCount} remains - add more accounts to complete)`
      : `Direct Farm: Waiting for additional active accounts in pool`;

    db.prepare(`
      UPDATE orders 
      SET status = ?, remains = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(partialStatus, remainingCount, note, order.id);
  }

  return {
    success: deliveredCount > 0,
    delivered: deliveredCount,
    remaining: remainingCount
  };
}

module.exports = {
  fulfillOrderDirect
};
