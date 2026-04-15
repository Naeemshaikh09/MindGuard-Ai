#!/usr/bin/env node

const { spawn } = require('child_process');
const net = require('net');

// Function to check if a port is available
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.listen(port, () => {
      server.once('close', () => resolve(true));
      server.close();
    });
    
    server.on('error', () => resolve(false));
  });
}

// Function to find an available port starting from a given port
async function findAvailablePort(startPort = 3001) {
  let port = startPort;
  while (port < startPort + 10) {
    if (await isPortAvailable(port)) {
      return port;
    }
    port++;
  }
  throw new Error(`No available port found between ${startPort} and ${startPort + 9}`);
}

async function startDev() {
  try {
    const port = await findAvailablePort(3001);
    console.log(`🚀 Starting MindGuard AI development server on port ${port}...`);
    
    // Use cmd on Windows for better compatibility
    const isWindows = process.platform === 'win32';
    const command = isWindows ? 'cmd' : 'npx';
    const args = isWindows 
      ? ['/c', 'npx', 'cross-env', 'NODE_OPTIONS=--max-old-space-size=4096', 'next', 'dev', '--port', port.toString()]
      : ['cross-env', 'NODE_OPTIONS=--max-old-space-size=4096', 'next', 'dev', '--port', port.toString()];
    
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: false,
      cwd: process.cwd()
    });
    
    child.on('error', (error) => {
      console.error('Failed to start development server:', error);
      process.exit(1);
    });
    
    child.on('exit', (code) => {
      process.exit(code);
    });
    
    // Handle Ctrl+C gracefully
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down development server...');
      child.kill('SIGINT');
    });
    
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

startDev();