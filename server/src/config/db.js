const { Pool } = require('pg');

// Եթե կա DATABASE_URL, օգտագործում ենք connectionString + SSL; հակառակ դեպքում՝ առանձին DB_* փոփոխականները
const useSsl =
    Boolean(process.env.DATABASE_URL) || process.env.NODE_ENV === 'production';

const poolConfig = process.env.DATABASE_URL
    ? {
          connectionString: process.env.DATABASE_URL,
          max: 20, // Առավելագույն կապերի քանակը
          idleTimeoutMillis: 30000, // Անգործուն կապի փակման ժամանակը (30 վայրկյան)
          connectionTimeoutMillis: 10000, // Կապ հաստատելու առավելագույն սպասման ժամանակը (2 վայրկյան)
          ssl: { rejectUnauthorized: false },
      }
    : {
          user: process.env.DB_USER,
          host: process.env.DB_HOST,
          database: process.env.DB_NAME,
          password: process.env.DB_PASSWORD,
          port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
          max: 20, // Առավելագույն կապերի քանակը
          idleTimeoutMillis: 30000, // Անգործուն կապի փակման ժամանակը (30 վայրկյան)
          connectionTimeoutMillis: 2000, // Կապ հաստատելու առավելագույն սպասման ժամանակը (2 վայրկյան)
          ssl: useSsl ? { rejectUnauthorized: false } : false,
      };

const pool = new Pool(poolConfig);

// Ֆունկցիա՝ բազայի հետ կապը թեստավորելու համար
const testConnection = async () => {
    try {
        // Կատարում ենք պարզ SELECT NOW() հարցում
        const res = await pool.query('SELECT NOW()');
        console.log('🚀 Database connected successfully at:', res.rows[0].now);
    } catch (error) {
        console.error('❌ Database connection error:', error.message);
        process.exit(1); // Դադարեցնում ենք պրոցեսը, եթե բազան անհասանելի է
    }
};

module.exports = {
    pool,
    testConnection,
};