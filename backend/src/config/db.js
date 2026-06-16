const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/void_streetwear';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`📡 MongoDB Conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Error de conexión a MongoDB (${uri}): ${error.message}`);
    if (uri !== 'mongodb://127.0.0.1:27017/void_streetwear') {
      console.log('🔄 Intentando conectar a la base de datos local (fallback)...');
      try {
        const localConn = await mongoose.connect('mongodb://127.0.0.1:27017/void_streetwear');
        console.log(`📡 MongoDB Conectado (Local Fallback): ${localConn.connection.host}`);
        return;
      } catch (localErr) {
        console.error(`❌ Error de conexión a MongoDB Local: ${localErr.message}`);
      }
    }
    process.exit(1);
  }
};

module.exports = connectDB;
