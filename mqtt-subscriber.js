// Import library
const mqtt = require("mqtt");
const mysql = require("mysql2");

// Konfigurasi MQTT
const broker = "mqtt://broker.hivemq.com:1883";
const topic = "esp32/sensor";

// Koneksi ke database MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "utspemiot",
});

db.connect(err => {
  if (err) {
    console.error("Gagal terkoneksi ke database:", err);
  } else {
    console.log("Berhasil terkoneksi ke database MySQL");
  }
});

// Koneksi ke broker MQTT
const client = mqtt.connect(broker, {
  clientId: "mqtt_db_subscriber_satrio"
});

client.on("connect", () => {
  console.log("Terhubung ke broker MQTT");
  client.subscribe(topic, err => {
    if (!err) {
      console.log(`Subscribed ke topik: ${topic}`);
    }
  });
});

// Menerima pesan dari MQTT
client.on("message", (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log("Data diterima:", data);

    const { suhu, humidity, lux, standby } = data;

    // Validasi data
    if (suhu === undefined || humidity === undefined || lux === undefined) {
      console.warn("Data tidak lengkap. Insert dibatalkan.");
      return;
    }

    const sql = `
      INSERT INTO data_sensor (suhu, humidity, lux, standby)
      VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [suhu, humidity, lux, standby], err => {
      if (err) {
        console.error("Gagal menyimpan data:", err);
      } else {
        console.log("Data berhasil disimpan ke database");
      }
    });

  } catch (error) {
    console.error("Kesalahan parsing JSON:", error);
  }
});
