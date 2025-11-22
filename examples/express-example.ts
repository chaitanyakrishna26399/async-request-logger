import express from 'express';
import { requestIdMiddleware, RequestLogger } from '../src';

const app = express();
const logger = new RequestLogger({ serviceName: 'express-example' });

// Add request ID middleware
app.use(requestIdMiddleware());

// Example routes
app.get('/api/users', async (req, res) => {
  logger.info('Received request to fetch users');
  
  const users = await fetchUsersFromDatabase();
  
  logger.info('Successfully returned users', { count: users.length });
  res.json({ users });
});

app.get('/api/users/:id', async (req, res) => {
  const userId = req.params.id;
  
  logger.info('Fetching user by ID', { userId });
  
  const user = await fetchUserById(userId);
  
  if (!user) {
    logger.warn('User not found', { userId });
    return res.status(404).json({ error: 'User not found' });
  }
  
  logger.info('Successfully returned user', { userId });
  res.json({ user });
});

// Simulated database functions
async function fetchUsersFromDatabase() {
  logger.debug('Querying database for all users');
  
  // Simulate async operation
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const users = [
    { id: '1', name: 'John Doe' },
    { id: '2', name: 'Jane Smith' },
  ];
  
  logger.debug('Database query completed', { userCount: users.length });
  return users;
}

async function fetchUserById(id: string) {
  logger.debug('Querying database for user', { userId: id });
  
  await new Promise(resolve => setTimeout(resolve, 50));
  
  const user = { id, name: 'John Doe' };
  
  logger.debug('Database query completed');
  return user;
}

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Express server running on http://localhost:${PORT}`);
  console.log(`Try: curl http://localhost:${PORT}/api/users`);
});
