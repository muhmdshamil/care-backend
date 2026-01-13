const app = require('./app');
const { PORT } = require('./config/prisma');
const { connect } = require('./connection');

const port = PORT || 4000;

(async () => {
  await connect();
  app.listen(port, () => {
    /* eslint-disable no-console */
    console.log(`MindCare Hub API listening on http://localhost:${port}`);
  });
})().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', err);
  process.exit(1);
});
