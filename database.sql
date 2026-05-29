-- ===================================================
-- ระบบจัดการร้าน แหนมหมู / แหนมวัน / ไส้กรอกอีสาน
-- ===================================================

CREATE DATABASE IF NOT EXISTS hanem_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hanem_pos;

-- ตารางวัตถุดิบ/สต็อก
CREATE TABLE IF NOT EXISTS ingredients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL COMMENT 'ชื่อวัตถุดิบ',
  unit VARCHAR(50) NOT NULL COMMENT 'หน่วย เช่น กก., ก., ขวด',
  quantity DECIMAL(10,3) NOT NULL DEFAULT 0 COMMENT 'จำนวนคงเหลือ',
  min_quantity DECIMAL(10,3) NOT NULL DEFAULT 0 COMMENT 'จำนวนขั้นต่ำก่อนแจ้งเตือน',
  cost_per_unit DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'ต้นทุนต่อหน่วย (บาท)',
  category VARCHAR(100) DEFAULT 'ทั่วไป' COMMENT 'หมวดหมู่',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ตารางสินค้า
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL COMMENT 'ชื่อสินค้า',
  category ENUM('แหนมหมู','แหนมวัน','ไส้กรอกอีสาน','อื่นๆ') DEFAULT 'อื่นๆ',
  selling_price DECIMAL(10,2) NOT NULL COMMENT 'ราคาขาย (บาท)',
  unit VARCHAR(50) DEFAULT 'ชิ้น',
  stock INT NOT NULL DEFAULT 0 COMMENT 'จำนวนคงเหลือ',
  min_stock INT NOT NULL DEFAULT 5 COMMENT 'จำนวนขั้นต่ำก่อนแจ้งเตือน',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ตารางสูตร (สินค้า <-> วัตถุดิบ)
CREATE TABLE IF NOT EXISTS recipes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  quantity_per_unit DECIMAL(10,4) NOT NULL COMMENT 'จำนวนวัตถุดิบต่อ 1 ชิ้นสินค้า',
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
);

-- ตารางบันทึกการขาย
CREATE TABLE IF NOT EXISTS sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_date DATE NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL COMMENT 'ราคาที่ขายจริง',
  original_price DECIMAL(10,2) NOT NULL COMMENT 'ราคาปกติ',
  discount_type ENUM('none','discount','free') DEFAULT 'none' COMMENT 'ประเภทส่วนลด',
  discount_amount DECIMAL(10,2) DEFAULT 0 COMMENT 'จำนวนที่ลด (บาท) หรือจำนวนชิ้นที่แถม',
  discount_note VARCHAR(255) DEFAULT NULL COMMENT 'หมายเหตุ',
  total_revenue DECIMAL(10,2) NOT NULL COMMENT 'รายรับจริง',
  cost_of_goods DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'ต้นทุน',
  profit DECIMAL(10,2) GENERATED ALWAYS AS (total_revenue - cost_of_goods) STORED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ตารางบันทึกการใช้วัตถุดิบรายวัน
CREATE TABLE IF NOT EXISTS daily_ingredient_usage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usage_date DATE NOT NULL,
  ingredient_id INT NOT NULL,
  ingredient_name VARCHAR(255) NOT NULL,
  quantity_used DECIMAL(10,3) NOT NULL,
  unit VARCHAR(50) NOT NULL,
  cost_per_unit DECIMAL(10,2) NOT NULL,
  total_cost DECIMAL(10,2) NOT NULL,
  note VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ตารางรายจ่ายอื่นๆ
CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL COMMENT 'หมวดหมู่ เช่น ค่าแรง ค่าน้ำ ค่าไฟ',
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ตารางประวัติการรับสต็อก (ซื้อวัตถุดิบเพิ่ม)
CREATE TABLE IF NOT EXISTS stock_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ingredient_id INT NOT NULL,
  quantity DECIMAL(10,3) NOT NULL,
  cost_per_unit DECIMAL(10,2) NOT NULL,
  total_cost DECIMAL(10,2) NOT NULL,
  supplier VARCHAR(255) DEFAULT NULL,
  received_date DATE NOT NULL,
  note VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ===================================================
-- ข้อมูลตัวอย่างสำหรับร้านแหนมหมู
-- ===================================================

INSERT INTO ingredients (name, unit, quantity, min_quantity, cost_per_unit, category) VALUES
('เนื้อหมู', 'กก.', 20.000, 5.000, 150.00, 'เนื้อสัตว์'),
('หนังหมู', 'กก.', 10.000, 3.000, 60.00, 'เนื้อสัตว์'),
('ข้าวสุก', 'กก.', 15.000, 3.000, 15.00, 'ธัญพืช'),
('กระเทียม', 'กก.', 3.000, 0.500, 80.00, 'เครื่องปรุง'),
('เกลือ', 'กก.', 5.000, 1.000, 20.00, 'เครื่องปรุง'),
('พริกแดง', 'กก.', 2.000, 0.300, 60.00, 'เครื่องปรุง'),
('ใบตอง', 'มัด', 30.000, 5.000, 20.00, 'บรรจุภัณฑ์'),
('ถุงพลาสติก', 'ถุง', 500.000, 50.000, 0.50, 'บรรจุภัณฑ์'),
('เส้นไส้กรอก', 'เมตร', 50.000, 10.000, 25.00, 'บรรจุภัณฑ์'),
('น้ำตาล', 'กก.', 5.000, 1.000, 25.00, 'เครื่องปรุง');

INSERT INTO products (name, category, selling_price, unit, stock, min_stock) VALUES
('แหนมหมูห่อใบตอง (เล็ก)', 'แหนมหมู', 15.00, 'ห่อ', 50, 10),
('แหนมหมูห่อใบตอง (กลาง)', 'แหนมหมู', 25.00, 'ห่อ', 30, 8),
('แหนมหมูห่อใบตอง (ใหญ่)', 'แหนมหมู', 40.00, 'ห่อ', 20, 5),
('แหนมวันห่อใบตอง', 'แหนมวัน', 20.00, 'ห่อ', 25, 8),
('ไส้กรอกอีสาน (แพ็ค 5 ชิ้น)', 'ไส้กรอกอีสาน', 50.00, 'แพ็ค', 15, 5),
('ไส้กรอกอีสาน (แพ็ค 10 ชิ้น)', 'ไส้กรอกอีสาน', 90.00, 'แพ็ค', 10, 3);
