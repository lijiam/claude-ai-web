module.exports = {
  apps: [
    {
      name: 'claude-ai-web-backend-prod',
      cwd: '/var/www/claude-ai-web/prod/backend',
      script: 'dist/main.js',
      env: { NODE_ENV: 'production', PORT: 3001 },
      exec_mode: 'fork',
      instances: 1,
    },
    {
      name: 'claude-ai-web-backend-dev',
      cwd: '/var/www/claude-ai-web/dev/backend',
      script: 'dist/main.js',
      env: { NODE_ENV: 'development', PORT: 3011 },
      exec_mode: 'fork',
      instances: 1,
    },
  ],
}
