# 🌶️ แหนมหมู POS — React Native Android App

ระบบจัดการร้านแบบ offline 100% | SQLite บนเครื่อง | ไม่ต้อง server

---

## 📱 หน้าจอทั้งหมด (6 แท็บ)

| แท็บ | ฟีเจอร์ |
|------|---------|
| 📊 ภาพรวม | Dashboard, กราฟ 7 วัน, สรุปรายรับ/กำไร/ต้นทุน |
| 🛒 ขาย | บันทึกขาย, ระบบลดราคา/แถมฟรี, คำนวณกำไรทันที |
| 🌶️ ส่วนผสม | วันนี้ใช้อะไรบ้าง, ใช้ไปเท่าไหร่, รวมต้นทุนวัตถุดิบ |
| 📦 สต็อก | วัตถุดิบ, แจ้งเตือนใกล้หมด, รับสต็อกใหม่ |
| 🍖 สินค้า | สินค้า 4 ประเภท, ตั้งสูตร, คำนวณต้นทุน/กำไรต่อชิ้น |
| 💸 รายจ่าย | ค่าแรง/ค่าน้ำ/ค่าไฟ ฯลฯ, สรุปแยกหมวดหมู่ |

---

## 🚀 วิธีติดตั้งและ Build APK

### ข้อกำหนด
- Node.js 18+
- Android Studio + SDK
- Java 17
- React Native CLI

### ขั้นตอน

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. ลิงก์ native modules
npx react-native-asset  # สำหรับ fonts (ถ้ามี)

# 3. รัน Metro bundler
npx react-native start

# 4. รันบนเครื่อง/emulator
npx react-native run-android

# 5. Build APK (release)
cd android
./gradlew assembleRelease

# ไฟล์ APK จะอยู่ที่:
# android/app/build/outputs/apk/release/app-release.apk
```

### ตั้งค่า android/app/build.gradle (ขั้นต่ำ)
```gradle
android {
    compileSdkVersion 34
    defaultConfig {
        minSdkVersion 24
        targetSdkVersion 34
    }
}
```

---

## 📦 Dependencies หลัก

| Package | ใช้สำหรับ |
|---------|-----------|
| `react-native-sqlite-storage` | ฐานข้อมูล SQLite offline |
| `@react-navigation/bottom-tabs` | แถบเมนูล่าง |
| `react-native-chart-kit` | กราฟแท่ง |
| `@react-native-picker/picker` | Dropdown |
| `react-native-toast-message` | แจ้งเตือน popup |

---

## 🗄️ ตารางฐานข้อมูล (SQLite)

```
ingredients          — วัตถุดิบ + สต็อก + แจ้งเตือนใกล้หมด
products             — สินค้า (แหนมหมู/แหนมวัน/ไส้กรอก)
recipes              — สูตร (สินค้า <-> วัตถุดิบ)
sales                — การขาย + ส่วนลด/แถม + ต้นทุน + กำไร
daily_ingredient_usage — วัตถุดิบที่ใช้รายวัน
expenses             — รายจ่าย (ค่าแรง/ค่าน้ำ/ค่าไฟ ฯลฯ)
stock_in             — ประวัติการรับสต็อก
```

---

## ⚙️ การตั้งค่า react-native-sqlite-storage

เพิ่มใน `android/app/build.gradle`:
```gradle
dependencies {
    implementation "io.requery:sqlite-android:3.45.0"
}
```

เพิ่มใน `android/settings.gradle`:
```gradle
include ':react-native-sqlite-storage'
project(':react-native-sqlite-storage').projectDir = 
    new File(rootProject.projectDir, '../node_modules/react-native-sqlite-storage/platforms/android')
```

---

## 💡 การใช้งาน

1. **เปิดแอปครั้งแรก** — ระบบสร้างฐานข้อมูลและใส่ข้อมูลตัวอย่างให้อัตโนมัติ
2. **ตั้งสูตรสินค้า** — ไปที่แท็บ 🍖 กด 👨‍🍳 แล้วเพิ่มวัตถุดิบ
3. **บันทึกขาย** — กด 🛒 เลือกสินค้า ใส่จำนวน เลือกส่วนลด/แถม กด "บันทึกการขาย"
4. **ดูส่วนผสมวันนี้** — แท็บ 🌶️ จะแสดงวัตถุดิบที่ถูกใช้ไปพร้อมต้นทุนรวม
5. **แจ้งเตือนสต็อก** — หากวัตถุดิบ/สินค้าต่ำกว่าขั้นต่ำ จะแสดง ⚠️ สีแดง
