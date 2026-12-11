import nextEnv from "@next/env";
import mysql from "mysql2/promise";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is missing. Copy .env.example to .env.local first.",
  );
}

const databaseUrl = new URL(process.env.DATABASE_URL);
if (databaseUrl.protocol !== "mysql:") {
  throw new Error("DATABASE_URL must use the mysql:// scheme.");
}

const databaseName = decodeURIComponent(
  databaseUrl.pathname.replace(/^\//, ""),
);
if (!/^[A-Za-z0-9_]+$/.test(databaseName)) {
  throw new Error(
    "The database name in DATABASE_URL may contain only letters, numbers, and underscores.",
  );
}

const connection = await mysql.createConnection({
  host: databaseUrl.hostname,
  port: Number(databaseUrl.port || 3306),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  multipleStatements: true,
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
  );
  await connection.changeUser({ database: databaseName });
  await connection.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(60) NOT NULL UNIQUE
    ) ENGINE=InnoDB;

    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(80) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;

    CREATE TABLE IF NOT EXISTS habits (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL,
      category_id INT UNSIGNED NULL,
      name VARCHAR(100) NOT NULL,
      description VARCHAR(500) NOT NULL DEFAULT '',
      frequency ENUM('Daily', 'Weekly', 'Custom') NOT NULL DEFAULT 'Daily',
      target TINYINT UNSIGNED NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      archived_at TIMESTAMP NULL DEFAULT NULL,
      CONSTRAINT fk_habits_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_habits_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
      INDEX idx_habits_user_active (user_id, archived_at)
    ) ENGINE=InnoDB;

    CREATE TABLE IF NOT EXISTS habit_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      habit_id INT UNSIGNED NOT NULL,
      completed_on DATE NOT NULL,
      completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_habit_logs_habit FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
      UNIQUE KEY uq_habit_logs_day (habit_id, completed_on),
      INDEX idx_habit_logs_completed_on (completed_on)
    ) ENGINE=InnoDB;
  `);
  await connection.query(
    `INSERT INTO categories (name) VALUES
      ('Health'), ('Fitness'), ('Productivity'), ('Personal Development')
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
  );
  console.log(`MySQL database "${databaseName}" is ready.`);
} finally {
  await connection.end();
}
