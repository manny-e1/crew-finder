import app from './src/app.js';
import http from 'http';
import connectDatabase from './src/config/db.js';

const PORT = process.env.PORT || 5000;

connectDatabase().then(() => {
  http.createServer(app).listen(PORT, () => console.log(`listening on port ${PORT}`));
});

