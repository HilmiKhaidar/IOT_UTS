const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const fs = require("fs");

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Koneksi database
const dbPool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "utspemiot",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Endpoint Soal 2a
app.get("/api/data-hidroponik", async (req, res) => {
  console.log("Request diterima untuk endpoint data-hidroponik");

  let connection;
  try {
    connection = await dbPool.getConnection();
    const [rows] = await connection.query("SELECT * FROM data_sensor");

    if (rows.length === 0) {
      return res.status(404).json({ message: "Database masih kosong." });
    }

    const allSuhu = rows.map(r => r.suhu);
    const allHumid = rows.map(r => r.humidity);

    const suhumax = Math.max(...allSuhu);
    const suhumin = Math.min(...allSuhu);
    const suhurata = allSuhu.reduce((a, b) => a + b, 0) / allSuhu.length;

    const humidmax = Math.max(...allHumid);
    const humidMaxRows = rows.filter(r => r.humidity === humidmax);

    const nilai_suhu_max_humid_max = humidMaxRows.map(r => ({
      idx: r.id,
      suhun: r.suhu,
      humid: r.humidity,
      kecerahan: r.lux,
      timestamp: r.timestamp
    }));

    const month_year_max = humidMaxRows.map(r => {
      const d = new Date(r.timestamp);
      return { month_year: `${d.getMonth() + 1}-${d.getFullYear()}` };
    });

    const jsonData = {
      suhumax,
      suhumin,
      suhurata: parseFloat(suhurata.toFixed(2)),
      nilai_suhu_max_humid_max,
      month_year_max
    };

    connection.release();

    fs.writeFileSync("data_soal_2a.json", JSON.stringify(jsonData, null, 2));
    console.log("File data_soal_2a.json berhasil disimpan.");

    res.json(jsonData);

  } catch (err) {
    console.error("Gagal memproses data:", err.message);
    if (connection) connection.release();
    res.status(500).json({
      message: "Internal Server Error",
      error: err.message
    });
  }
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
  console.log(`Endpoint data: http://localhost:${port}/api/data-hidroponik`);
});
