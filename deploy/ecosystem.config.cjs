// PM2 process file for the API on AWS EC2 (see docs/DEPLOYMENT.md).
//   pm2 start deploy/ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'gojerzy-api',
      cwd: __dirname + '/../backend',
      script: 'dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '300M',
      time: true,
    },
  ],
}
